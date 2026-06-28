const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
      devTools: isDev // Only enable DevTools in development
    },
    icon: path.join(__dirname, '../public/icon.ico'),
    autoHideMenuBar: true, // Hide menu bar in production
    backgroundColor: '#ffffff',
    show: false
  });

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools(); // Only in development
  } else {
    const indexPath = path.join(__dirname, '../dist/index.html');
    console.log('Loading file:', indexPath);
    console.log('File exists:', fs.existsSync(indexPath));
    
    mainWindow.loadFile(indexPath);
    // DevTools disabled in production
  }

  // Log console messages
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    const levels = ['verbose', 'info', 'warning', 'error'];
    console.log(`[${levels[level]}] ${message}`);
    if (sourceId) console.log(`  at ${sourceId}:${line}`);
  });

  // Log loading errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Failed to load:', validatedURL);
    console.error('Error:', errorCode, errorDescription);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('✓ Page loaded');
    
    // Check if React rendered
    setTimeout(() => {
      mainWindow.webContents.executeJavaScript('document.getElementById("root").innerHTML')
        .then(html => {
          if (html && html.trim().length > 0) {
            console.log('✓ React app rendered successfully');
          } else {
            console.error('✗ React app NOT rendered - root is empty!');
            console.error('Check DevTools console for errors');
          }
        })
        .catch(err => console.error('Error checking root:', err));
    }, 2000);
  });

  // Handle window events
  mainWindow.on('closed', () => {
    app.quit();
  });
}

// App lifecycle
app.whenReady().then(() => {
  console.log('='.repeat(50));
  console.log('Messem Electron App Starting...');
  console.log('App path:', app.getAppPath());
  console.log('__dirname:', __dirname);
  console.log('isDev:', isDev);
  console.log('='.repeat(50));
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security - Allow Firebase domains
app.on('web-contents-created', (event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    
    const allowedDomains = [
      'localhost',
      'firebaseapp.com',
      'googleapis.com',
      'identitytoolkit.googleapis.com',
      'firestore.googleapis.com',
      'firebasestorage.app'
    ];
    
    const isAllowed = allowedDomains.some(domain => 
      parsedUrl.hostname === domain || parsedUrl.hostname.endsWith('.' + domain)
    );
    
    if (!isAllowed && parsedUrl.protocol !== 'file:' && parsedUrl.protocol !== 'devtools:') {
      console.log('⚠ Blocked navigation to:', navigationUrl);
      event.preventDefault();
    }
  });
});
