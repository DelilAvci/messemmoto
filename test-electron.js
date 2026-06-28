// Test script to check if Electron loads correctly
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false
    }
  });

  const indexPath = path.join(__dirname, 'dist', 'index.html');
  console.log('Loading:', indexPath);
  
  win.loadFile(indexPath);
  win.webContents.openDevTools();

  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`Console [${level}]:`, message);
  });

  win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Load failed:', errorCode, errorDescription);
  });

  win.webContents.on('did-finish-load', () => {
    console.log('✓ Page loaded successfully');
    
    // Check if React rendered
    win.webContents.executeJavaScript('document.getElementById("root").innerHTML')
      .then(html => {
        if (html && html.length > 0) {
          console.log('✓ React app rendered');
        } else {
          console.error('✗ React app NOT rendered - root is empty');
        }
      });
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
