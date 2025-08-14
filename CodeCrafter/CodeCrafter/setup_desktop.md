# AHAD AUTOZ POS - Desktop Application Setup Guide

## Prerequisites

### 1. Python Installation
- Download and install Python 3.8+ from [python.org](https://python.org)
- Make sure to check "Add Python to PATH" during installation
- Verify installation: `python --version`

### 2. MySQL Server Installation
- Download and install MySQL Server from [mysql.com](https://mysql.com)
- During installation, remember your root password
- Create a database named `ahad_autoz`

### 3. Node.js Installation (for Desktop App)
- Download and install Node.js from [nodejs.org](https://nodejs.org)
- Verify installation: `node --version` and `npm --version`

## Setup Instructions

### Step 1: Download Project Files
1. Download and extract the project folder to your computer
2. Open Command Prompt/Terminal in the project folder

### Step 2: Install Python Dependencies
```bash
pip install Flask==2.3.3
pip install Flask-SQLAlchemy==3.0.5
pip install PyMySQL==1.1.0
pip install Werkzeug==2.3.7
pip install cryptography==41.0.4
pip install email-validator==2.0.0
```

### Step 3: Configure MySQL Database
1. Open MySQL and create database:
```sql
CREATE DATABASE ahad_autoz CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Create a `.env` file in the project root:
```env
DB_TYPE=mysql
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=ahad_autoz
SECRET_KEY=your-secret-key-here
FLASK_ENV=production
```

### Step 4: Initialize Database
```bash
python app_mysql.py
```
This will create all tables and the default admin user (admin/admin123)

### Step 5: Test Web Application
1. Run the Flask app: `python app_mysql.py`
2. Open browser and go to: `http://localhost:5000`
3. Login with: Username: `admin`, Password: `admin123`

## Desktop Application Setup

### Step 1: Install Electron Dependencies
```bash
# Copy electron_package.json to package.json
cp electron_package.json package.json

# Install Node.js dependencies
npm install
```

### Step 2: Run Desktop Application
```bash
# Development mode (with console)
npm run electron-dev

# Production mode
npm run electron
```

### Step 3: Build Desktop Installer
```bash
# Build installer for your platform
npm run dist
```

The installer will be created in the `dist` folder.

## Desktop App Features

### Built-in Features:
- **Offline Operation**: Works without internet connection
- **Auto-start Flask Server**: Automatically starts the web server
- **Native Menus**: File, View, and Help menus with keyboard shortcuts
- **Window Management**: Proper window sizing and controls
- **Security**: Prevents navigation to external sites

### Keyboard Shortcuts:
- `Ctrl+N` (Cmd+N on Mac): New Sale
- `Ctrl+P` (Cmd+P on Mac): New Purchase
- `Ctrl+Q` (Cmd+Q on Mac): Exit Application
- `F5`: Reload Page
- `F11`: Toggle Fullscreen
- `Ctrl+Plus/Minus`: Zoom In/Out

## Configuration Files

### Database Configuration (`config.py`)
- Supports both MySQL and PostgreSQL
- Environment variable based configuration
- Connection pooling and timeout settings

### Application Settings (`.env`)
```env
# Database Settings
DB_TYPE=mysql
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=ahad_autoz

# Security
SECRET_KEY=your-secret-key-change-this

# Application
FLASK_ENV=production
```

## Troubleshooting

### Common Issues:

1. **Python not found**
   - Ensure Python is in your system PATH
   - Try `python3` instead of `python`

2. **MySQL connection failed**
   - Check MySQL server is running
   - Verify credentials in `.env` file
   - Ensure database `ahad_autoz` exists

3. **Port 5000 already in use**
   - Change port in `app_mysql.py` and `electron/main.js`
   - Kill any processes using port 5000

4. **Electron app won't start**
   - Run `npm install` to install dependencies
   - Check if Flask server starts manually first

### Database Migration from PostgreSQL:
If you have existing PostgreSQL data, export it and import to MySQL:

1. Export PostgreSQL data:
```bash
pg_dump -h localhost -U username -d database_name > backup.sql
```

2. Convert and import to MySQL (manual process required due to SQL differences)

## Production Deployment

### For Business Use:
1. Change default admin password immediately
2. Set a strong SECRET_KEY in `.env`
3. Configure MySQL with proper user permissions
4. Set up regular database backups
5. Consider setting up MySQL on a dedicated server for multi-user access

### Multi-Computer Setup:
- Install MySQL on a server computer
- Update `MYSQL_HOST` in `.env` to point to server IP
- Install the desktop app on each computer
- All computers will share the same database

## System Requirements

### Minimum:
- Windows 10 / macOS 10.14 / Ubuntu 18.04
- 4GB RAM
- 2GB free disk space
- Python 3.8+
- MySQL 5.7+ or 8.0+

### Recommended:
- 8GB RAM
- SSD storage
- Dedicated MySQL server for multi-user environments

## Support

For technical support or questions:
1. Check the troubleshooting section above
2. Verify all prerequisites are installed correctly
3. Test the web application before using desktop app
4. Check console logs for error messages