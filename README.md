# PT Indo Multi Jaya Steel — 3D Truck Loading Simulator

A production-grade, desktop-first 3D web application allowing warehouse administrators and loadmasters to configure custom trucks, manage steel products, interactively arrange steel cargo with millimeter-accurate collision checks in 3D, calculate live authoritative metrics, run automated 3D packing optimization, save immutable loading sessions, and generate official dispatch manifests (PDF, XLSX, CSV).

---

## 📸 Visual Showcase & Verified Screenshots

| View | Screenshot | Description |
| :--- | :--- | :--- |
| **Main 3D Simulator** | `design/m5-simulator-calculations.png` | 3D truck flatbed with procedural steel extrusion, snapping, dynamic CoG marker, and authoritative metrics dock |
| **3D Packing Optimization** | `design/m6-simulator-optimized.png` | Automated multi-objective extreme-point 3D packing with live 3D preview banner and diff metrics |
| **Optimization Solver Modal** | `design/m6-optimization-modal.png` | Configuration modal for packing objectives, candidate pieces, and rotation constraints |
| **Operations Dashboard** | `design/m8-dashboard.png` | Fleet summary, tonnages, quick access modules, and Anti-ODOL safety compliance widgets |
| **Steel Products Master** | `design/m2-products.png` | Master catalog CRUD for WF, RHS, SHS, Angle, Channel, and Round Bar |
| **Custom Truck Master** | `design/m2-trucks.png` | Truck fleet manager with 3D envelope previews and axle configurations |
| **Loading History** | `design/m7-history.png` | Immutable loading sessions with CoG balance, status filters, and instant 3D recall |
| **Official Loading Manifest** | `design/m7-reports.png` | ReportLab PDF / XLSX dispatch report preview with 3-party regulatory sign-off |
| **System & Simulation Settings** | `design/m8-settings.png` | Snapping grid tuning (10/50/100mm), AABB collision tolerance, solver timeout, and warehouse info |

---

## 🚀 Quick Start

### Option 1: Docker Compose (Production Ready)
```bash
# 1. Clone repository
git clone <repository_url> IMJ
cd IMJ

# 2. Start services (FastAPI + React/Nginx)
docker compose up -d --build

# 3. Open in browser
http://localhost/
```

### Option 2: Local Development
```powershell
# 1. Backend (FastAPI + Python 3.11/3.14)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:PYTHONPATH="backend"
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# 2. Frontend (React 18 + Vite + Three.js)
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
- Frontend UI: `http://127.0.0.1:5173`
- Backend Swagger API Docs: `http://127.0.0.1:8000/docs`
- Health Endpoint: `http://127.0.0.1:8000/api/v1/health`

---

## 🧪 Automated Test Suite (25 Tests Passing)

All functional, physical, and stress test suites are verified:
```powershell
$env:PYTHONPATH="backend"; .\backend\.venv\Scripts\pytest -v backend/tests
```
- `test_calculations.py`: AABB collision, CoG 3D weighting, payload boundary and overload rejection.
- `test_optimization.py`: Multi-objective packing solver, payload limits, feasibility checks, session apply.
- `test_performance_stress.py`: 100-piece (< 2ms) and 500-piece (< 10ms) stress benchmarks, solver budget enforcement.
- `test_products.py`: Physical parameter validation, SKU uniqueness, soft deletion.
- `test_trucks.py`: Custom dimensions, gross weight vs tare consistency, axle load fields.
- `test_reports_and_history.py`: ReportLab PDF generation, OpenPyXL XLSX multi-sheet generation, audit logs.
- `test_health.py`: Database schema and service connectivity.

Frontend typecheck and production build:
```bash
npm run typecheck --prefix frontend
npm run build --prefix frontend
```

---

## 🏛️ Architecture & Key Engineering Principles

1. **Millimeter and Kilogram Authority**: The 3D model is a visual manifestation of database values. All metrics derive deterministically from persisted placement coordinates.
2. **Anti-ODOL & Compliance**: Bound checking prevents cargo overhang past truck bed limits. Axle and safety tie-down certifications remain strictly marked `NOT_ASSESSED` until certified by a human loadmaster.
3. **Immutable Snapshots**: Modifying master product or truck specifications never corrupts historical dispatch manifests.
4. **Extreme-Point 3D Packing Heuristic**: Multi-objective automated loading heuristic (`maximize_payload`, `maximize_pieces`, `balanced_cog`, `maximize_volume`) guarantees physical feasibility without unproven claims of mathematical global optimality.

---

## 📚 Technical Documentation Directory

- `prompts/ULTIMATE_MASTER_PROMPT.md`: Project master directive and milestone guidelines.
- `docs/3D_ENGINE_SPEC.md`: Physical coordinate system, procedural extrusion profiles, and raycasting rules.
- `docs/DATA_MODEL_AND_API.md`: Database schema, immutable snapshot rules, and REST API contracts.
- `docs/OPTIMIZATION_SPEC.md`: Extreme-point bin packing algorithm, heuristics, and search constraints.
- `docs/UI_UX_DESIGN_SPEC.md`: Industrial navy color theme, layout zones, and keyboard shortcuts.
- `docs/ACCEPTANCE_TESTS.md`: Comprehensive test matrix and milestone sign-off checklist.
- `docs/DEPLOYMENT_AND_RECOVERY.md`: Docker setup, zero-downtime database backups, and disaster recovery.
- `docs/PERFORMANCE_PROFILE.md`: 100 & 500 piece benchmarks, WebGL frame budgets, and spatial indexing.
