from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services import session_service, report_service

router = APIRouter()


@router.get("/{session_id}/report", summary="Download Loading Session Report (PDF, XLSX, CSV)")
def get_session_report(
    session_id: str,
    format: str = Query("pdf", description="Format: pdf, xlsx, or csv"),
    db: Session = Depends(get_db),
):
    session = session_service.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session '{session_id}' not found."
        )

    fmt = format.lower().strip()
    session_number = session.session_number

    if fmt == "pdf":
        pdf_bytes = report_service.generate_pdf_manifest(session)
        headers = {
            "Content-Disposition": f"attachment; filename=IMJ_Manifest_{session_number}.pdf",
            "Content-Type": "application/pdf",
        }
        return Response(content=pdf_bytes, media_type="application/pdf", headers=headers)

    elif fmt in ["xlsx", "excel"]:
        xlsx_bytes = report_service.generate_xlsx_loadsheet(session)
        headers = {
            "Content-Disposition": f"attachment; filename=IMJ_LoadSheet_{session_number}.xlsx",
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }
        return Response(
            content=xlsx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers=headers,
        )

    elif fmt == "csv":
        csv_str = report_service.generate_csv_loadsheet(session)
        headers = {
            "Content-Disposition": f"attachment; filename=IMJ_LoadSheet_{session_number}.csv",
            "Content-Type": "text/csv; charset=utf-8",
        }
        return Response(content=csv_str, media_type="text/csv", headers=headers)

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{format}'. Supported formats: pdf, xlsx, csv."
        )
