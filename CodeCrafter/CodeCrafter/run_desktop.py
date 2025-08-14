#!/usr/bin/env python3
"""
Desktop Application Launcher for AHAD AUTOZ POS
This script starts the Flask application for desktop use with MySQL
"""

import os
import sys
import subprocess
import time
import webbrowser
import socket
from pathlib import Path

def check_port(host, port):
    """Check if a port is available"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex((host, port)) != 0

def check_dependencies():
    """Check if required dependencies are installed"""
    try:
        import flask
        import flask_sqlalchemy
        import pymysql
        print("✓ Python dependencies found")
        return True
    except ImportError as e:
        print(f"✗ Missing dependency: {e}")
        print("Please install required packages:")
        print("pip install Flask Flask-SQLAlchemy PyMySQL cryptography")
        return False

def check_mysql_connection():
    """Check MySQL connection"""
    try:
        import pymysql
        
        # Get database config from environment or defaults
        host = os.environ.get('MYSQL_HOST', 'localhost')
        port = int(os.environ.get('MYSQL_PORT', '3306'))
        user = os.environ.get('MYSQL_USER', 'root')
        password = os.environ.get('MYSQL_PASSWORD', '')
        database = os.environ.get('MYSQL_DATABASE', 'ahad_autoz')
        
        # Test connection
        connection = pymysql.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            charset='utf8mb4'
        )
        
        with connection.cursor() as cursor:
            # Create database if it doesn't exist
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        
        connection.close()
        print("✓ MySQL connection successful")
        return True
        
    except Exception as e:
        print(f"✗ MySQL connection failed: {e}")
        print("Please check:")
        print("1. MySQL server is running")
        print("2. Credentials in .env file are correct")
        print("3. Database permissions are set up properly")
        return False

def load_environment():
    """Load environment variables from .env file"""
    env_file = Path('.env')
    if env_file.exists():
        with open(env_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    os.environ[key.strip()] = value.strip()
        print("✓ Environment variables loaded from .env")
    else:
        print("⚠ No .env file found - using defaults")
        print("Consider creating a .env file with your MySQL credentials")

def main():
    """Main application launcher"""
    print("=" * 50)
    print("AHAD AUTOZ POS - Desktop Application Launcher")
    print("=" * 50)
    
    # Load environment variables
    load_environment()
    
    # Check dependencies
    if not check_dependencies():
        input("Press Enter to exit...")
        sys.exit(1)
    
    # Check MySQL connection
    if not check_mysql_connection():
        input("Press Enter to exit...")
        sys.exit(1)
    
    # Check if port is available
    port = 5000
    if not check_port('127.0.0.1', port):
        print(f"✗ Port {port} is already in use")
        print("Please close any applications using port 5000 or change the port in app_mysql.py")
        input("Press Enter to exit...")
        sys.exit(1)
    
    print("✓ Port 5000 is available")
    
    # Set environment for production
    os.environ['FLASK_ENV'] = 'production'
    os.environ['PYTHONPATH'] = str(Path.cwd())
    
    print("\nStarting AHAD AUTOZ POS...")
    print(f"Access the application at: http://localhost:{port}")
    print("Default login: admin / admin123")
    print("\nPress Ctrl+C to stop the application")
    print("-" * 50)
    
    try:
        # Start Flask application
        subprocess.run([sys.executable, 'app_mysql.py'], check=True)
        
    except KeyboardInterrupt:
        print("\n\nApplication stopped by user")
        
    except subprocess.CalledProcessError as e:
        print(f"\n✗ Application failed to start: {e}")
        print("Check the error messages above for details")
        
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
    
    finally:
        print("\nThank you for using AHAD AUTOZ POS!")
        input("Press Enter to exit...")

if __name__ == '__main__':
    main()