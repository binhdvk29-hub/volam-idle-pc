const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vlmAPI', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  loadConfig: () => ipcRenderer.invoke('config:load'),
  saveConfig: (cfg) => ipcRenderer.invoke('config:save', cfg),
  getInjectBundle: () => ipcRenderer.invoke('inject:getBundle'),
  getWebviewPreloadUrl: () => ipcRenderer.invoke('inject:getPreloadUrl'),
  clearTabSession: (tabIndex) => ipcRenderer.invoke('session:clearTab', tabIndex),
  clearWebCache: () => ipcRenderer.invoke('session:clearWebCache'),
  exportAccountsJson: (payload) => ipcRenderer.invoke('accounts:exportJson', payload),
  importAccountsJson: () => ipcRenderer.invoke('accounts:importJson'),
  checkUpdate: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  minimizeToTray: () => ipcRenderer.invoke('window:minimizeToTray'),
  onUpdaterStatus: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('updater:status', listener);
    return () => ipcRenderer.removeListener('updater:status', listener);
  }
});
