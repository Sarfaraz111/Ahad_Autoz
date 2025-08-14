const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const Store = require('electron-store');

// Initialize electron store for settings
const store = new Store();

let mainWindow;
let flaskProcess;

// Flask server configuration
const FLASK_HOST = '127.0.0.1';
const FLASK_PORT = 5000;
const FLASK_URL = `http://${FLASK_HOST}:${FLASK_PORT}`;

function createWindow() {
    // Create the browser window
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 1000,
        minHeight: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
            webSecurity: true
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        show: false,
        titleBarStyle: 'default'
    });

    // Set window title
    mainWindow.setTitle('AHAD AUTOZ - POS & Accounting System');

    // Load the Flask app
    mainWindow.loadURL(FLASK_URL);

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        
        // Focus on window
        if (process.platform === 'darwin') {
            mainWindow.moveTop();
        }
    });

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    // Prevent navigation to external sites
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (!url.startsWith(FLASK_URL)) {
            event.preventDefault();
            shell.openExternal(url);
        }
    });

    // Development tools
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }
}

function startFlaskServer() {
    return new Promise((resolve, reject) => {
        // Determine Python executable
        const pythonExecutable = process.platform === 'win32' ? 'python.exe' : 'python3';
        
        // Start Flask server
        flaskProcess = spawn(pythonExecutable, ['app_mysql.py'], {
            cwd: path.join(__dirname, '..'),
            env: {
                ...process.env,
                FLASK_ENV: 'production',
                PYTHONPATH: path.join(__dirname, '..')
            }
        });

        flaskProcess.stdout.on('data', (data) => {
            console.log(`Flask: ${data}`);
            if (data.toString().includes('Running on')) {
                resolve();
            }
        });

        flaskProcess.stderr.on('data', (data) => {
            console.error(`Flask Error: ${data}`);
        });

        flaskProcess.on('close', (code) => {
            console.log(`Flask process exited with code ${code}`);
        });

        flaskProcess.on('error', (error) => {
            console.error('Failed to start Flask server:', error);
            reject(error);
        });

        // Timeout after 30 seconds
        setTimeout(() => {
            resolve(); // Continue anyway
        }, 30000);
    });
}

function waitForFlaskServer(retries = 30) {
    return new Promise((resolve) => {
        const checkServer = () => {
            const http = require('http');
            const req = http.get(FLASK_URL, (res) => {
                resolve();
            });

            req.on('error', () => {
                if (retries > 0) {
                    setTimeout(() => {
                        checkServer();
                        retries--;
                    }, 1000);
                } else {
                    resolve(); // Continue anyway
                }
            });

            req.setTimeout(5000, () => {
                req.abort();
            });
        };

        checkServer();
    });
}

function createMenuTemplate() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'New Sale',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/sales/new';
                        `);
                    }
                },
                {
                    label: 'New Purchase',
                    accelerator: 'CmdOrCtrl+P',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/purchases/new';
                        `);
                    }
                },
                { type: 'separator' },
                {
                    label: 'Settings',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/settings';
                        `);
                    }
                },
                { type: 'separator' },
                {
                    label: 'Exit',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: 'View',
            submenu: [
                {
                    label: 'Dashboard',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/';
                        `);
                    }
                },
                {
                    label: 'Sales',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/sales';
                        `);
                    }
                },
                {
                    label: 'Purchases',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/purchases';
                        `);
                    }
                },
                {
                    label: 'Inventory',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/inventory';
                        `);
                    }
                },
                {
                    label: 'Reports',
                    click: () => {
                        mainWindow.webContents.executeJavaScript(`
                            window.location.href = '/reports';
                        `);
                    }
                },
                { type: 'separator' },
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About AHAD AUTOZ POS',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'About AHAD AUTOZ POS',
                            message: 'AHAD AUTOZ POS & Accounting System',
                            detail: 'Version 1.0.0\nA comprehensive Point of Sale and Accounting System for automotive parts business.\n\nBuilt with Flask, JavaScript, and Electron.js'
                        });
                    }
                }
            ]
        }
    ];

    return template;
}

// App event handlers
app.whenReady().then(async () => {
    try {
        // Start Flask server
        console.log('Starting Flask server...');
        await startFlaskServer();
        
        // Wait for server to be ready
        console.log('Waiting for Flask server...');
        await waitForFlaskServer();
        
        // Create window
        console.log('Creating main window...');
        createWindow();
        
        // Set up menu
        const menu = Menu.buildFromTemplate(createMenuTemplate());
        Menu.setApplicationMenu(menu);
        
    } catch (error) {
        console.error('Failed to start application:', error);
        dialog.showErrorBox('Startup Error', 'Failed to start the application. Please check if Python is installed and try again.');
        app.quit();
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.on('before-quit', () => {
    // Kill Flask process
    if (flaskProcess) {
        flaskProcess.kill();
    }
});

// Handle certificate errors (for development)
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
    if (url.startsWith(FLASK_URL)) {
        event.preventDefault();
        callback(true);
    } else {
        callback(false);
    }
});