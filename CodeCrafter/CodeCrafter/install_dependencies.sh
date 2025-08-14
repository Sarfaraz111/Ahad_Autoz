#!/bin/bash

echo "================================================"
echo "AHAD AUTOZ POS - Dependency Installation Script"
echo "================================================"
echo

echo "Installing Python dependencies..."
echo

# Check if pip3 exists, otherwise use pip
if command -v pip3 &> /dev/null; then
    PIP_CMD=pip3
elif command -v pip &> /dev/null; then
    PIP_CMD=pip
else
    echo "Error: pip not found. Please install Python and pip first."
    exit 1
fi

# Install dependencies
$PIP_CMD install Flask==2.3.3 || { echo "Failed to install Flask"; exit 1; }
$PIP_CMD install Flask-SQLAlchemy==3.0.5 || { echo "Failed to install Flask-SQLAlchemy"; exit 1; }
$PIP_CMD install PyMySQL==1.1.0 || { echo "Failed to install PyMySQL"; exit 1; }
$PIP_CMD install Werkzeug==2.3.7 || { echo "Failed to install Werkzeug"; exit 1; }
$PIP_CMD install cryptography==41.0.4 || { echo "Failed to install cryptography"; exit 1; }
$PIP_CMD install email-validator==2.0.0 || { echo "Failed to install email-validator"; exit 1; }

echo
echo "✓ All Python dependencies installed successfully!"
echo
echo "Next steps:"
echo "1. Install MySQL Server if not already installed"
echo "2. Copy .env.example to .env and configure your database settings"
echo "3. Run the application with: python3 run_desktop.py"
echo

read -p "Press Enter to continue..."