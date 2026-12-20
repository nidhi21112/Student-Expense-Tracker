@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv
  if errorlevel 1 python -m venv .venv
)
if not exist ".venv\Scripts\python.exe" (
  echo Python 3.10 or newer is required. Install Python and try again.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  echo Installation failed. Check your internet connection and Python installation.
  pause
  exit /b 1
)
echo Starting Expense Tracker. Keep this window open.
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:5000/"
".venv\Scripts\python.exe" app.py
pause
