const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shell', {
  closeWindow: () => {
    console.log('closeWindow called from renderer');
    ipcRenderer.send('shell:close-window');
  },
  resizeWindow: dimensions => ipcRenderer.send('shell:resize-window', dimensions),
  notifyApiCall: () => ipcRenderer.send('update-debug-api-call'),
  notifyApiStatus: (connected) => ipcRenderer.send('update-debug-api-status', { connected }),
  showPermissionDialog: () => ipcRenderer.send('show-permission-dialog'),
  openCameraSettings: () => ipcRenderer.send('open-camera-settings'),
  // For debug window - listen to API updates
  onApiCallUpdate: (callback) => {
    ipcRenderer.on('api-call-update', () => {
      callback();
    });
  },
  onApiStatusUpdate: (callback) => {
    ipcRenderer.on('api-status-update', (event, data) => {
      callback(data);
    });
  }
});

