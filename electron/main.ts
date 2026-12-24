import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';
import { getAppEnvConfig } from './env';
import { configureMediaPermissions, setCameraConsentGranted } from './permissions';
import { registerMomentHushIpc } from './ipc/sessions';

const isDev = !app.isPackaged && Boolean(process.env.VITE_DEV_SERVER_URL || process.argv.includes('--dev') || !require('node:fs').existsSync(path.join(__dirname, '../dist/index.html')));
const DEV_SERVER_URL = 'http://localhost:5173';

app.setName('MomentHush');
// Preserve the profile used by ReadyRoom so existing settings and sessions stay accessible.
app.setPath('userData', path.join(app.getPath('appData'), 'readyroom'));

let mainWindow: BrowserWindow | null = null;

function resolveSmartSpectraVersion(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pkg = require('@smartspectra/node-sdk/package.json');
    if (pkg?.version) return String(pkg.version);
  } catch {
    // fallback if package not present
  }
  return 'unavailable';
}

function tryBindSmartSpectraIpc(win: BrowserWindow): void {
  try {
    // Official SmartSpectra Electron main-process IPC bridge
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { bindSmartSpectraIpc } = require('@smartspectra/node-sdk/main');
    if (typeof bindSmartSpectraIpc === 'function') {
      bindSmartSpectraIpc(win, {
        logger: (level: 'info' | 'warn' | 'error', msg: string) => {
          console[level](`[SmartSpectra] ${msg}`);
        },
      });
    }
  } catch (err) {
    console.warn(
      '[MomentHush] SmartSpectra native IPC binding unavailable. Camera timer-only mode remains usable:',
      err instanceof Error ? err.message : String(err)
    );
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: '#0A0F1E',
    title: 'MomentHush',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // Preload script loads @smartspectra/node-sdk/preload via CommonJS require
      sandbox: false,
    },
  });

  // Bind SmartSpectra IPC per window (auto-cleans up on window 'closed')
  tryBindSmartSpectraIpc(mainWindow);

  // Open external documentation links in the user's system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2 || isDev) {
      const tag = level === 3 ? 'error' : level === 2 ? 'warn' : 'log';
      console[tag](`[Renderer] ${message} (${sourceId}:${line})`);
    }
  });

  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error(`[MomentHush] Preload error in ${preloadPath}:`, error);
  });

  mainWindow.on('closed', () => {
    // Always revoke in-memory camera consent when window closes
    setCameraConsentGranted(false);
    mainWindow = null;
  });

  if (isDev) {
    console.log(`[MomentHush] Loading dev URL: ${DEV_SERVER_URL}`);
    void mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    const filePath = path.join(__dirname, '../dist/index.html');
    console.log(`[MomentHush] Loading production file: ${filePath}`);
    void mainWindow.loadFile(filePath);
  }
}

app.whenReady().then(() => {
  const appRoot = app.isPackaged ? path.dirname(app.getPath('exe')) : path.resolve(__dirname, '..');
  const envConfig = getAppEnvConfig(appRoot);

  // Also check workspace root during development
  if (!envConfig.apiKey && !app.isPackaged) {
    const cwdEnv = getAppEnvConfig(process.cwd());
    if (cwdEnv.apiKey) {
      envConfig.apiKey = cwdEnv.apiKey;
      envConfig.enableTelemetry = cwdEnv.enableTelemetry;
    }
  }

  const sdkVersion = resolveSmartSpectraVersion();
  console.log(
    `[MomentHush] Starting (isDev=${isDev}, appRoot=${appRoot}, hasApiKey=${envConfig.apiKey.length > 0}, enableTelemetry=${envConfig.enableTelemetry}, sdkVersion=${sdkVersion})`
  );

  configureMediaPermissions(isDev ? DEV_SERVER_URL : undefined);
  registerMomentHushIpc(envConfig, sdkVersion);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  setCameraConsentGranted(false);
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
