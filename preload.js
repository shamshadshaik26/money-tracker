'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('data:load'),
  save: (text) => ipcRenderer.invoke('data:save', text),
  exportBackup: (text, name) => ipcRenderer.invoke('data:export', text, name),
  showDataFile: () => ipcRenderer.invoke('data:show')
});
