@echo off
:: Navigate to the backend directory
cd /d "M:\mEPA\mEpaAdmin\backend"

:: Verify virtual environment exists and activate it
if exist "venv\Scripts\activate.bat" (
    echo Activating Python virtual environment...
    call venv\Scripts\activate.bat
) else (
    echo [WARNING] Virtual environment not found at M:\mEPA\mEpaAdmin\backend\venv
    echo Running python directly...
)

:: Start the backend server
echo Starting backend server on port 8000...
python run.py

pause
