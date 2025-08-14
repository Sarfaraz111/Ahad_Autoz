@echo off
echo ================================================
echo AHAD AUTOZ POS - Dependency Installation Script
echo ================================================
echo.

echo Installing Python dependencies...
echo.

pip install Flask==2.3.3
if %errorlevel% neq 0 (
    echo Failed to install Flask
    pause
    exit /b 1
)

pip install Flask-SQLAlchemy==3.0.5
if %errorlevel% neq 0 (
    echo Failed to install Flask-SQLAlchemy
    pause
    exit /b 1
)

pip install PyMySQL==1.1.0
if %errorlevel% neq 0 (
    echo Failed to install PyMySQL
    pause
    exit /b 1
)

pip install Werkzeug==2.3.7
if %errorlevel% neq 0 (
    echo Failed to install Werkzeug
    pause
    exit /b 1
)

pip install cryptography==41.0.4
if %errorlevel% neq 0 (
    echo Failed to install cryptography
    pause
    exit /b 1
)

pip install email-validator==2.0.0
if %errorlevel% neq 0 (
    echo Failed to install email-validator
    pause
    exit /b 1
)

echo.
echo ✓ All Python dependencies installed successfully!
echo.
echo Next steps:
echo 1. Install MySQL Server if not already installed
echo 2. Copy .env.example to .env and configure your database settings
echo 3. Run the application with: python run_desktop.py
echo.
pause