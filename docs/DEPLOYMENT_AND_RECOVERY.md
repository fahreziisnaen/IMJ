# Deployment and Disaster Recovery Guide
## PT Indo Multi Jaya Steel — 3D Truck Loading Simulator

This document provides authoritative operational guidance for deploying, maintaining, backing up, and recovering the IMJ Steel Loading Simulator in local, edge, and production environments.

---

## 1. Production Architecture Overview

The system consists of two primary runtime tiers:
1. **Frontend Tier**: React 18 + Three.js + Tailwind CSS, packaged as an optimized static build served through Nginx. Provides sub-second client-side rendering with zero server-side rendering latency.
2. **Backend Engine Tier**: FastAPI (Python 3.11/3.14) serving authoritative calculations, 3D boundary collision validations, ReportLab vector PDF generation, and OpenPyXL dispatch loadsheets.
3. **Storage Tier**: SQLite by default for lightweight on-premise edge deployments at weighbridges, or PostgreSQL for centralized enterprise multi-terminal deployments.

---

## 2. Docker Compose Deployment (Recommended)

### Prerequisites
- Docker Engine 24.0+
- Docker Compose v2.20+

### Step-by-Step Deployment
1. **Clone and configure environment**:
   ```bash
   git clone <repository_url> IMJ
   cd IMJ
   cp .env.example .env
   ```

2. **Build and launch containers**:
   ```bash
   docker compose up -d --build
   ```

3. **Verify running services**:
   ```bash
   docker compose ps
   ```
   Expected status:
   - `imj-backend`: `Up (healthy)` on port `8000`
   - `imj-frontend`: `Up` on port `80`

4. **Verify health endpoint**:
   ```bash
   curl -f http://localhost:8000/api/v1/health
   ```

5. **Access Application**:
   Open browser at `http://<server-ip>/`.

---

## 3. Bare-Metal / Local Development Deployment

### Backend Setup (Windows PowerShell / Linux)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:PYTHONPATH="backend"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

---

## 4. Environment Variables Reference

| Variable | Default Value | Purpose |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | Runtime environment (`development`, `production`, `test`) |
| `PROJECT_NAME` | `IMJ Steel Loading Simulator` | Service identification |
| `PORT` | `8000` | Port for FastAPI backend service |
| `HOST` | `0.0.0.0` | Bind host address |
| `DATABASE_URL` | `sqlite:///./imj_simulator.db` | SQLAlchemy connection string |
| `LOG_LEVEL` | `INFO` | Logging verbosity (`DEBUG`, `INFO`, `WARNING`, `ERROR`) |
| `VITE_API_URL` | `http://127.0.0.1:8000` | Backend API base URL for frontend client |

---

## 5. Database Backup and Restore Procedures

### A. SQLite Backup (Zero Downtime)
SQLite supports atomic online backups via the sqlite3 CLI or file copy when WAL (Write-Ahead Logging) is enabled:

```bash
# Automated daily backup script
BACKUP_DIR="/var/backups/imj"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

# Execute atomic backup
sqlite3 backend/imj_simulator.db ".backup '$BACKUP_DIR/imj_backup_$TIMESTAMP.db'"

# Prune backups older than 30 days
find "$BACKUP_DIR" -type f -name "*.db" -mtime +30 -delete
```

### B. SQLite Restore
```bash
# Stop backend service
docker compose stop backend

# Replace database file with verified snapshot
cp /var/backups/imj/imj_backup_20261118_120000.db backend/imj_simulator.db

# Restart backend service
docker compose start backend
```

---

## 6. Disaster Recovery Protocols

### Scenario 1: Database Corruption
- **Indicator**: Backend returns HTTP 500 on database access with SQLite disk I/O or malformed error.
- **Recovery**:
  1. Halt backend: `docker compose stop backend`
  2. Run integrity check: `sqlite3 imj_simulator.db "PRAGMA integrity_check;"`
  3. If unrecoverable, restore latest verified backup from `/var/backups/imj/`.
  4. If no backup exists, restart backend with a new filename in `DATABASE_URL`; default products and trucks will automatically re-seed on startup.

### Scenario 2: High Memory / Three.js Canvas Crash
- **Indicator**: WebGL context lost or browser tab unresponsive during heavy 500+ piece manual simulations.
- **Recovery**:
  1. Reload browser tab (`F5` or `Ctrl+Shift+R`).
  2. The application maintains placement state via Zustand and auto-saves to backend loading sessions.
  3. On reload, the active session is cleanly rehydrated from database coordinates.
