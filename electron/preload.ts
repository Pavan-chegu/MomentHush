import { contextBridge, ipcRenderer } from 'electron';

// Load SmartSpectra's official Electron preload bridge (exposes its scoped MessagePort bridge)
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('@smartspectra/node-sdk/preload');
} catch (err) {
  console.warn(
    '[MomentHush Preload] Could not load @smartspectra/node-sdk/preload:',
    err instanceof Error ? err.message : String(err)
  );
}

// Narrow, explicit IPC bridge for MomentHush application functionality
contextBridge.exposeInMainWorld('readyroom', {
  getSdkConfig: () => ipcRenderer.invoke('readyroom:config:get'),
  setCameraConsent: (granted: boolean) => ipcRenderer.invoke('readyroom:consent:set', granted),
  listSessions: () => ipcRenderer.invoke('readyroom:sessions:list'),
  saveSession: (session: unknown) => ipcRenderer.invoke('readyroom:sessions:save', session),
  deleteSession: (sessionId: string) => ipcRenderer.invoke('readyroom:sessions:delete', sessionId),
  clearSessions: () => ipcRenderer.invoke('readyroom:sessions:clear'),
});
