const { app, BrowserWindow, ipcMain, dialog, session, shell, Tray, Menu, nativeImage, webContents } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');
const { createDefaultTab } = require('../data/gameData');

const CONFIG_FILENAME = 'vlm-pc-config.json';
const CHROME_WIN_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

let mainWindow = null;
let appTray = null;
let isQuitting = false;

const MAX_TAB_COUNT = 4;

function getConfigPath() {
  return path.join(app.getPath('userData'), CONFIG_FILENAME);
}

function createDefaultConfig() {
  return {
    tabCount: 4,
    layout: 'grid-2x2', // 'single' | 'grid-2x2' | 'grid-4col'
    fpsLimit: 30,       // 30 | 60
    viewMode: 'normal', // 'normal' | 'compact' | 'hide-map' | 'ultra-light'
    disableGpu: false,
    tabs: Array.from({ length: MAX_TAB_COUNT }, (_, i) => createDefaultTab(i))
  };
}

function loadConfig() {
  const cfgPath = getConfigPath();
  const fallback = createDefaultConfig();
  try {
    if (!fs.existsSync(cfgPath)) return fallback;
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    const parsed = JSON.parse(raw);
    const merged = { ...fallback, ...parsed };
    const tabs = Array.from({ length: MAX_TAB_COUNT }, (_, i) => {
      const def = createDefaultTab(i);
      const saved = Array.isArray(parsed.tabs) ? parsed.tabs[i] : null;
      if (!saved) return def;
      return {
        ...def,
        ...saved,
        index: i,
        id: `tab_${i}`,
        characterSlot: [0, 1, 2].includes(Number(saved.characterSlot)) ? Number(saved.characterSlot) : 0,
        ultraLight: Boolean(saved.ultraLight),
        muted: Boolean(saved.muted),
        zoomPercent: Math.min(150, Math.max(30, Number(saved.zoomPercent) || 100)),
        autopilot: {
          ...def.autopilot,
          ...(saved.autopilot || {})
        }
      };
    });
    merged.tabs = tabs;
    merged.tabCount = Math.min(MAX_TAB_COUNT, Math.max(1, Number(merged.tabCount) || 4));
    merged.fpsLimit = Number(merged.fpsLimit) === 60 ? 60 : 30;
    merged.disableGpu = Boolean(parsed.disableGpu);
    return merged;
  } catch (err) {
    console.error('[Config] Lỗi đọc cấu hình, dùng mặc định:', err);
    return fallback;
  }
}

function saveConfig(cfg) {
  const cfgPath = getConfigPath();
  try {
    const safeCfg = {
      ...cfg,
      tabCount: Math.min(MAX_TAB_COUNT, Math.max(1, Number(cfg?.tabCount) || 4)),
      tabs: Array.isArray(cfg?.tabs) ? cfg.tabs.slice(0, MAX_TAB_COUNT) : []
    };
    fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
    fs.writeFileSync(cfgPath, JSON.stringify(safeCfg, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

function configurePartitions() {
  for (let i = 0; i < MAX_TAB_COUNT; i++) {
    const part = session.fromPartition(`persist:tab_${i}`);
    part.setUserAgent(CHROME_WIN_UA);
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0E1412',
    title: 'Đông Sơn Tái Khởi',
    icon: path.join(__dirname, '../../assets/icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupTray() {
  if (appTray) return;
  try {
    const iconPath = path.join(__dirname, '../../assets/icon.png');
    const img = nativeImage.createFromPath(iconPath);
    if (img.isEmpty()) return;
    appTray = new Tray(img.resize({ width: 16, height: 16 }));
    appTray.setToolTip('Đông Sơn Tái Khởi');
    const showApp = () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    };
    appTray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Mở Đông Sơn Tái Khởi', click: showApp },
      {
        label: 'Thu gọn xuống khay',
        click: () => {
          if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
        }
      },
      { type: 'separator' },
      {
        label: 'Thoát hẳn',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]));
    appTray.on('click', showApp);
    appTray.on('double-click', showApp);
  } catch (_) {}
}

function sendUpdaterEvent(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', payload);
  }
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdaterEvent({ state: 'checking', message: 'Đang kiểm tra phiên bản mới từ GitHub Releases...' });
  });
  autoUpdater.on('update-available', (info) => {
    sendUpdaterEvent({
      state: 'available',
      version: info.version,
      message: `Có phiên bản mới v${info.version}. Bấm "Tải cập nhật" để nâng cấp.`
    });
  });
  autoUpdater.on('update-not-available', (info) => {
    sendUpdaterEvent({
      state: 'not-available',
      version: info?.version || app.getVersion(),
      message: `Bạn đang dùng bản mới nhất (v${app.getVersion()}).`
    });
  });
  autoUpdater.on('download-progress', (p) => {
    sendUpdaterEvent({
      state: 'downloading',
      percent: Math.round(p.percent || 0),
      message: `Đang tải bản cập nhật: ${Math.round(p.percent || 0)}%`
    });
  });
  autoUpdater.on('update-downloaded', (info) => {
    sendUpdaterEvent({
      state: 'downloaded',
      version: info.version,
      message: `Đã tải xong v${info.version}. Bấm "Cài đặt & Khởi động lại" để áp dụng.`
    });
  });
  autoUpdater.on('error', (err) => {
    sendUpdaterEvent({
      state: 'error',
      message: `Không kiểm tra được cập nhật: ${err?.message || String(err)}`
    });
  });
}

function registerIpc() {
  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('config:load', () => loadConfig());
  ipcMain.handle('config:save', (_e, cfg) => saveConfig(cfg));

  ipcMain.handle('inject:getBundle', () => {
    const gameDataSrc = fs.readFileSync(path.join(__dirname, '../data/gameData.js'), 'utf-8');
    const autopilotSrc = fs.readFileSync(path.join(__dirname, '../inject/autopilot-v622.js'), 'utf-8');
    return `${gameDataSrc}\n;\n${autopilotSrc}`;
  });
  ipcMain.handle('inject:getPreloadUrl', () => {
    return pathToFileURL(path.join(__dirname, '../inject/webview-preload.js')).toString();
  });

  ipcMain.handle('session:clearTab', async (_e, tabIndex) => {
    const idx = Number(tabIndex);
    if (Number.isNaN(idx) || idx < 0 || idx >= MAX_TAB_COUNT) return { ok: false, error: 'Tab không hợp lệ' };
    try {
      const part = session.fromPartition(`persist:tab_${idx}`);
      await part.clearStorageData();
      await part.clearCache();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('session:clearWebCache', async () => {
    try {
      const targets = [session.defaultSession];
      for (let i = 0; i < MAX_TAB_COUNT; i++) {
        targets.push(session.fromPartition(`persist:tab_${i}`));
      }
      for (const s of targets) {
        await s.clearCache();
        if (typeof s.clearCodeCaches === 'function') {
          await s.clearCodeCaches({});
        }
        if (typeof s.clearHostResolverCache === 'function') {
          await s.clearHostResolverCache();
        }
        await s.clearStorageData({
          storages: ['cachestorage', 'shadercache', 'serviceworkers', 'websql', 'filesystem']
        });
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        const wc = mainWindow.webContents;
        if (wc.navigationHistory && typeof wc.navigationHistory.clear === 'function') {
          wc.navigationHistory.clear();
        } else if (typeof wc.clearHistory === 'function') {
          wc.clearHistory();
        }
      }
      return { ok: true, clearedTabs: MAX_TAB_COUNT };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('accounts:exportJson', async (_e, accountsPayload) => {
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Xuất danh sách tài khoản',
      defaultPath: 'dong-son-tai-khoi-tai-khoan.json',
      filters: [{ name: 'Tệp danh sách tài khoản', extensions: ['json'] }]
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    try {
      fs.writeFileSync(res.filePath, JSON.stringify(accountsPayload, null, 2), 'utf-8');
      return { ok: true, filePath: res.filePath };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('accounts:importJson', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Nhập danh sách tài khoản',
      properties: ['openFile'],
      filters: [{ name: 'Tệp danh sách tài khoản', extensions: ['json'] }]
    });
    if (res.canceled || !res.filePaths || !res.filePaths.length) {
      return { ok: false, canceled: true };
    }
    try {
      const raw = fs.readFileSync(res.filePaths[0], 'utf-8');
      const parsed = JSON.parse(raw);
      return { ok: true, data: parsed, filePath: res.filePaths[0] };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('updater:check', async () => {
    if (!app.isPackaged) {
      sendUpdaterEvent({
        state: 'not-available',
        message: `Chế độ dev (v${app.getVersion()}). Tự cập nhật hoạt động trên bản đóng gói .exe.`
      });
      return { ok: true, dev: true };
    }
    try {
      await autoUpdater.checkForUpdates();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('updater:download', async () => {
    try {
      await autoUpdater.downloadUpdate();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('window:minimizeToTray', () => {
    setupTray();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    }
    return { ok: true };
  });

  ipcMain.handle('updater:install', () => {
    autoUpdater.quitAndInstall();
    return { ok: true };
  });

  const gameJsCache = new Map();
  const GAME_JS_CACHE_TTL_MS = 3 * 60 * 1000;
  ipcMain.handle('cache:fetchGameJs', async (_ev, rawUrl) => {
    try {
      const urlStr = String(rawUrl || '');
      if (!/^https:\/\/([a-z0-9-]+\.)?volamidle\.vn\/app\/game\.js(\?|$)/i.test(urlStr)) {
        return { ok: false, error: 'unsupported_url' };
      }
      const now = Date.now();
      const cached = gameJsCache.get(urlStr);
      if (cached && now - cached.at < GAME_JS_CACHE_TTL_MS) {
        return { ok: true, code: cached.code, cached: true };
      }
      const res = await fetch(urlStr, { cache: 'no-store' });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const code = await res.text();
      if (code.length < 10000) return { ok: false, error: 'short_body' };
      if (gameJsCache.size >= 2) {
        const oldestKey = gameJsCache.keys().next().value;
        if (oldestKey) gameJsCache.delete(oldestKey);
      }
      gameJsCache.set(urlStr, { code, at: now });
      return { ok: true, code, cached: false };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });
}

function readEarlyDisableGpu() {
  try {
    const cfgPath = getConfigPath();
    if (!fs.existsSync(cfgPath)) return false;
    return Boolean(JSON.parse(fs.readFileSync(cfgPath, 'utf-8')).disableGpu);
  } catch (_) {
    return false;
  }
}

app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('force-webrtc-ip-handling-policy', 'disable_non_proxied_udp');
app.commandLine.appendSwitch('disable-features', 'Translate');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=768');
app.commandLine.appendSwitch('disk-cache-size', '67108864');
app.commandLine.appendSwitch('media-cache-size', '33554432');
if (readEarlyDisableGpu()) {
  app.disableHardwareAcceleration();
} else {
  app.commandLine.appendSwitch('force-gpu-mem-available-mb', '256');
}

let flushOnQuitDone = false;
app.on('before-quit', (event) => {
  isQuitting = true;
  if (appTray) {
    try { appTray.destroy(); } catch (_) {}
    appTray = null;
  }
  if (flushOnQuitDone) return;
  const targets = webContents.getAllWebContents().filter((wc) => {
    try {
      return !wc.isDestroyed() && /^https?:\/\/([a-z0-9-]+\.)?volamidle\.vn\//i.test(wc.getURL() || '');
    } catch (_) {
      return false;
    }
  });
  if (!targets.length) {
    flushOnQuitDone = true;
    return;
  }
  event.preventDefault();
  flushOnQuitDone = true;
  const flushPromises = targets.map((wc) =>
    wc.executeJavaScript('window.localGameStorage && typeof window.localGameStorage.flush === "function" ? window.localGameStorage.flush() : null').catch(() => null)
  );
  Promise.race([
    Promise.allSettled(flushPromises),
    new Promise((resolve) => setTimeout(resolve, 1800))
  ]).finally(() => {
    app.quit();
  });
});

app.whenReady().then(() => {
  configurePartitions();
  registerIpc();
  setupAutoUpdater();
  createMainWindow();
  setupTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) app.quit();
  else if (process.platform !== 'darwin') app.quit();
});
