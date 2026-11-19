from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import Truck, LoadingSession, OptimizationRun, utc_now
from app.schemas.optimization import OptimizationSolveRequest, OptimizationResult
from app.services.optimization_service import solve_3d_packing
from app.services import session_service

router = APIRouter()


@router.post("/solve", response_model=OptimizationResult, summary="Run Direct 3D Packing Optimization")
def solve_direct_packing(
    req: OptimizationSolveRequest,
    db: Session = Depends(get_db),
):
    truck_data = req.truck_snapshot
    if not truck_data:
        if not req.truck_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either 'truck_snapshot' or 'truck_id' must be provided."
            )
        truck = db.query(Truck).filter(Truck.id == req.truck_id, Truck.deleted_at.is_(None)).first()
        if not truck:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Truck with ID '{req.truck_id}' not found."
            )
        truck_data = session_service.build_truck_snapshot(truck)

    items_dict = [it.model_dump() for it in req.items]
    result = solve_3d_packing(
        truck=truck_data,
        items_to_pack=items_dict,
        objective=req.objective,
        allowed_rotations=req.allowed_rotations or ["R0"],
        time_limit_ms=req.time_limit_ms or 3000.0,
        stacking_strategy=req.stacking_strategy or "vertical_bundle",
        max_bundle_width_mm=req.max_bundle_width_mm or 600.0,
    )
    return result


@router.post("/sessions/{session_id}/optimization-runs", response_model=OptimizationResult, summary="Run Optimization for Session")
def run_session_optimization(
    session_id: str,
    req: OptimizationSolveRequest,
    db: Session = Depends(get_db),
):
    session = session_service.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    truck_data = session.truck_snapshot or {}
    items_dict = [it.model_dump() for it in req.items]

    result = solve_3d_packing(
        truck=truck_data,
        items_to_pack=items_dict,
        objective=req.objective,
        allowed_rotations=req.allowed_rotations or ["R0"],
        time_limit_ms=req.time_limit_ms or 3000.0,
        stacking_strategy=req.stacking_strategy or "vertical_bundle",
        max_bundle_width_mm=req.max_bundle_width_mm or 600.0,
    )

    # Persist optimization run record
    opt_run = OptimizationRun(
        session_id=session.id,
        algorithm_name=result.algorithm_name,
        algorithm_version=result.algorithm_version,
        input_snapshot={"truck": truck_data, "items": items_dict, "objective": req.objective},
        objective=req.objective,
        status=result.status,
        metrics=result.metrics.model_dump(),
        result_snapshot=[p for p in result.placements],
        warnings=result.warnings,
        finished_at=utc_now(),
    )
    db.add(opt_run)
    db.commit()

    return result


@router.post("/sessions/{session_id}/optimization-runs/{run_id}/apply", summary="Apply Optimization Plan to Session")
def apply_optimization_run(
    session_id: str,
    run_id: str,
    db: Session = Depends(get_db),
):
    session = session_service.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    run = db.query(OptimizationRun).filter(
        OptimizationRun.id == run_id,
        OptimizationRun.session_id == session_id,
    ).first()
    if not run:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Optimization run '{run_id}' not found for session '{session_id}'."
        )

    placements = run.result_snapshot or []
    # Replace session items with the optimization result
    from app.schemas.loading_session import LoadingItemCreate
    items_create = [
        LoadingItemCreate(
            product_id=p.get("product_id"),
            product_snapshot=p.get("product_snapshot", {}),
            quantity=p.get("quantity", 1),
            position_x_mm=p.get("position_x_mm", 0),
            position_y_mm=p.get("position_y_mm", 0),
            position_z_mm=p.get("position_z_mm", 0),
            rotation_code=p.get("rotation_code", "R0"),
            layer_index=p.get("layer_index", 0),
            validation=p.get("validation", {}),
        )
        for p in placements
    ]

    session_service.replace_session_items(db, session_id, items_create)
    session.mode = "automatic"
    db.commit()

    return {"message": f"Applied {len(placements)} optimized placements to session '{session.session_number}'."}
