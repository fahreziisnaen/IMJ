@echo off
title IMJ Backend Server (FastAPI)
echo ========================================================
echo   PT INDO MULTI JAYA STEEL - 3D LOADING SIMULATOR
echo   Menjalankan Backend Server (FastAPI + Uvicorn)
echo ========================================================
cd /d "%~dp0"
set PYTHONPATH=backend
if exist backend\.venv\Scripts\python.exe (
    backend\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
) else (
    echo [ERROR] Virtual environment tidak ditemukan di backend\.venv!
    echo Silakan buat venv terlebih dahulu: python -m venv backend\.venv
    pause
)
