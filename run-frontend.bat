@echo off
title IMJ Frontend Server (Vite + React)
echo ========================================================
echo   PT INDO MULTI JAYA STEEL - 3D LOADING SIMULATOR
echo   Menjalankan Frontend Server (Vite + React 18)
echo ========================================================
cd /d "%~dp0frontend"
npm run dev -- --host 127.0.0.1 --port 5173
pause
