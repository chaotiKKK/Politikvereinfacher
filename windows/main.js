const { app, BrowserWindow, shell, nativeTheme, dialog } = require("electron");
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

function compareVersions(a, b) {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

function checkForUpdate(win) {
  if (!app.isPackaged || updateChecked) return;
  updateChecked = true;
  const https = require("https");
  const req = https.get(
    "https://api.github.com/repos/chaotiKKK/Politikvereinfacher/releases/latest",
    { headers: { "User-Agent": "bilanz-windows/" + app.getVersion() } },
    (res) => {
      let data = "";
      res.on("data", (c) => { data += c; });
      res.on("end", () => {
        try {
          const rel = JSON.parse(data);
          const tag = String(rel.tag_name || "").replace(/^v/i, "");
          if (tag && compareVersions(tag, app.getVersion()) > 0) {
            dialog.showMessageBox(win, {
              type: "info",
              title: "Update verfügbar",
              message: "Neue Version " + tag + " ist verfügbar.",
              detail: "Jetzt die neue Version herunterladen?",
              buttons: ["Herunterladen", "Später"],
              defaultId: 0,
              cancelId: 1,
            }).then((r) => {
              if (r.response === 0) shell.openExternal(rel.html_url || "https://github.com/chaotiKKK/Politikvereinfacher/releases/latest");
            });
          }
        } catch (e) {}
      });
    }
  );
  req.on("error", () => {});
  req.setTimeout(5000, () => req.destroy());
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
