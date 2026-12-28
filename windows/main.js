const { app, BrowserWindow, shell, nativeTheme, dialog } = require("electron");
const { autoUpdater } = require("electron-updater");
const http = require("http");
const fs = require("fs");
const path = require("path");

const isPackaged = app.isPackaged;
const WEB_ROOT = isPackaged
  ? path.join(process.resourcesPath, "web")
  : path.join(__dirname, "..");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let urlPath = decodeURIComponent(req.url.split("?")[0]);
      if (urlPath === "/") urlPath = "/deutschland-bilanz-optimiert.html";
      const filePath = path.join(WEB_ROOT, path.normalize(urlPath));
      if (!filePath.startsWith(WEB_ROOT)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(data);
      });
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

let updateChecked = false;

function checkForUpdate(win) {
  // Auto-Update für die installierte NSIS-Version (nicht für die portable EXE).
  if (!app.isPackaged || updateChecked || process.env.PORTABLE_EXECUTABLE_DIR) return;
  updateChecked = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("error", () => {
    // Offline oder portable Version: still bleiben, die App läuft weiter.
  });
  autoUpdater.on("update-downloaded", (info) => {
    dialog.showMessageBox(win, {
      type: "info",
      title: "Update bereit",
      message: "Version " + info.version + " wurde heruntergeladen.",
      detail: "Jetzt neu starten und installieren?",
      buttons: ["Jetzt neu starten", "Später"],
      defaultId: 0,
      cancelId: 1,
    }).then((r) => {
      if (r.response === 0) autoUpdater.quitAndInstall();
    });
  });
  autoUpdater.checkForUpdates().catch(() => {});
}

async function createWindow() {
  const server = await startServer();
  const port = server.address().port;

  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 390,
    minHeight: 600,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#171b28" : "#faf8f2",
    icon: path.join(WEB_ROOT, "icons", "icon-512.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL("http://127.0.0.1:" + port + "/deutschland-bilanz-optimiert.html");
  win.webContents.on("did-finish-load", () => checkForUpdate(win));

  // Open external links in the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http://127.0.0.1:" + port)) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });

  app.on("before-quit", () => server.close());
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  app.quit();
});
