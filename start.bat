@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python not found on PATH. Install Python 3.9+ and re-run.
  pause
  exit /b 1
)

python -c "import fastapi, uvicorn, edge_tts" >nul 2>nul
if errorlevel 1 (
  echo Installing dependencies from requirements.txt ...
  python -m pip install -r requirements.txt
  if errorlevel 1 (
    echo [ERROR] Dependency install failed.
    pause
    exit /b 1
  )
)

echo ==============================================================
echo  SpotiRead Studio starting on http://localhost:8000
echo  Press Ctrl+C to stop.
echo ==============================================================
python server.py
pause
