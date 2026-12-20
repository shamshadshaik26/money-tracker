'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Fixed data folder, the same in development and in the installed app.
app.setPath('userData', path.join(app.getPath('appData'), 'money-tracker'));

const MAX_BYTES = 50 * 1024 * 1024;
const dataFile = () => path.join(app.getPath('userData'), 'money-data.json');
const backupDir = () => path.join(app.getPath('userData'), 'auto-backups');
let win = null;

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Keep one copy of the data file per day, 14 days back, so a bad edit is recoverable.
function dailyBackup() {
  try {
    if (!fs.existsSync(dataFile())) return;
    fs.mkdirSync(backupDir(), { recursive: true });
    const target = path.join(backupDir(), `money-data-${today()}.json`);
    if (!fs.existsSync(target)) fs.copyFileSync(dataFile(), target);
    const files = fs.readdirSync(backupDir()).filter((f) => /^money-data-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    files.slice(0, Math.max(files.length - 14, 0)).forEach((f) => fs.unlinkSync(path.join(backupDir(), f)));
  } catch (e) { /* a failed backup must never stop the app */ }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1240,
    height: 860,
    minWidth: 380,
    minHeight: 560,
    title: 'Money Tracker',
    backgroundColor: '#F4F5F7',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

ipcMain.handle('data:load', () => {
  try { return fs.readFileSync(dataFile(), 'utf8'); } catch (e) { return null; }
});

ipcMain.handle('data:save', (_e, text) => {
  if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('Invalid data');
  fs.mkdirSync(path.dirname(dataFile()), { recursive: true });
  const tmp = dataFile() + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, dataFile());
  return true;
});

ipcMain.handle('data:export', async (_e, text, name) => {
  if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('Invalid data');
  const safe = typeof name === 'string' && /^[\w.-]{1,80}$/.test(name) ? name : 'money-backup.json';
  const r = await dialog.showSaveDialog(win, {
    title: 'Save backup',
    defaultPath: path.join(app.getPath('documents'), safe),
    filters: [{ name: 'Backup', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, text, 'utf8');
  return r.filePath;
});

ipcMain.handle('data:show', () => {
  shell.showItemInFolder(fs.existsSync(dataFile()) ? dataFile() : app.getPath('userData'));
});

const lock = app.requestSingleInstanceLock();
if (!lock) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    dailyBackup();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
