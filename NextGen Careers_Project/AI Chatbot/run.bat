@echo off
echo ========================================
echo 🚀 Starting AI Career Genius - Simplified Edition
echo ========================================

echo [1/2] Installing dependencies...
pip install -r requirements.txt

echo [2/2] Starting server...
echo.
echo 🌐 Server will start at: http://localhost:5000
echo 💡 Open this URL in your browser
echo ========================================
echo.
python app.py
pause