@echo off
:: Navigate to the frontend project directory
cd /d "M:\mEPA\mEpaAdmin"

:: Start the frontend server
echo Starting frontend server on port 3001 (http://localhost:3001)...
npm run dev

pause
