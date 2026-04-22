@echo off
TITLE NextGen Careers Launcher
color 0b

echo ===================================================
echo   NEXTGEN CAREERS - STARTING ALL SERVICES
echo ===================================================

:: 1. Start Main Backend
echo [1/3] Starting Main Backend (Node.js)...
cd /d "%~dp0backend"
start "NextGen Backend" cmd /c "node server.js"

:: 2. Start AI Career Genius
echo [2/3] Starting AI Career Genius (Python)...
cd /d "%~dp0"
echo Installing Python dependencies...
pip install -r requirements.txt
cd /d "%~dp0api\python"
start "AI Career Genius" cmd /c "python index.py"

:: 3. Open Website
echo [3/3] Launching Website in Chrome Guest Mode...
timeout /t 5 > nul
start chrome --guest "http://localhost:3001"

echo.
echo ===================================================
echo   SERVICES ARE RUNNING IN THE BACKGROUND
echo   Keep the terminal windows open to keep the site active.
echo ===================================================
timeout /t 5
exit
