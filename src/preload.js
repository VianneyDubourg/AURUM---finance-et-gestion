const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('aurum', {
  appel: (nom, ...x) => ipcRenderer.invoke('aurum', nom, ...x),
  sur: f => ipcRenderer.on('aurum', (_, nom, x) => f(nom, x)),
  chemin: fichier => webUtils.getPathForFile(fichier) });
