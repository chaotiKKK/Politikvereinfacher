package de.politikvereinfacher.bilanz;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Auto-Update für die Android-App.
 *
 * Prüft beim Start die letzte GitHub-Release auf eine neuere Version. Der Nutzer
 * bestätigt den Download, danach wird die APK in den Cache geladen und die
 * Installation über den System-Installer gestartet.
 */
public final class UpdateManager {
    private static final String API_URL = "https://api.github.com/repos/chaotiKKK/Politikvereinfacher/releases/latest";
    private static final String APK_PREFIX = "Bilanz-Android-";
    private static final String UPDATE_DIR = "updates";
    private static final String PREF = "bilanzUpdate";
    private static final String KEY_SKIPPED = "skippedVersion";
    private static final int TIMEOUT_MS = 15000;
    // Die Release-Notiz enthält die Zeile "versionCode: 10504".
    private static final Pattern VERSION_CODE_LINE = Pattern.compile("(?m)^\\s*versionCode\\s*:\\s*(\\d+)\\s*$");

    private static boolean checkedThisSession = false;
    private static boolean busy = false;
    private static File pendingApk = null;

    private UpdateManager() {}

    /** In onResume aufrufen: setzt eine offene Installation fort und prüft einmal pro Sitzung. */
    public static void onResume(final Activity activity) {
        retryPendingInstall(activity);
        if (checkedThisSession) return;
        checkedThisSession = true;
        checkForUpdate(activity);
    }

    private static void checkForUpdate(final Activity activity) {
        if (busy) return;
        busy = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                final UpdateInfo info;
                try {
                    info = fetchLatest();
                } catch (Exception e) {
                    Log.i("Bilanz", "Update-Prüfung nicht möglich: " + e.getMessage());
                    busy = false;
                    return;
                }
                busy = false;
                if (info == null) return;
                if (info.versionCode <= currentVersionCode(activity)) return;
                SharedPreferences prefs = activity.getSharedPreferences(PREF, Activity.MODE_PRIVATE);
                if (String.valueOf(info.versionCode).equals(prefs.getString(KEY_SKIPPED, ""))) return;
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (activity.isFinishing()) return;
                        showUpdateDialog(activity, info);
                    }
                });
            }
        }, "bilanz-update-check").start();
    }

    private static void showUpdateDialog(final Activity activity, final UpdateInfo info) {
        new AlertDialog.Builder(activity)
                .setTitle("Neue Version verfügbar")
                .setMessage("Version " + info.version + " ist verfügbar. Jetzt herunterladen und installieren?")
                .setPositiveButton("Herunterladen", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        downloadAndInstall(activity, info);
                    }
                })
                .setNegativeButton("Später", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        activity.getSharedPreferences(PREF, Activity.MODE_PRIVATE)
                                .edit().putString(KEY_SKIPPED, String.valueOf(info.versionCode)).apply();
                    }
                })
                .show();
    }

    private static void downloadAndInstall(final Activity activity, final UpdateInfo info) {
        Toast.makeText(activity, "Update wird heruntergeladen …", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() {
            @Override
            public void run() {
                File target = null;
                String error = null;
                HttpURLConnection conn = null;
                try {
                    File dir = new File(activity.getCacheDir(), UPDATE_DIR);
                    if (!dir.exists() && !dir.mkdirs()) throw new java.io.IOException("Cache-Ordner nicht anlegbar");
                    target = new File(dir, info.assetName);
                    conn = (HttpURLConnection) new URL(info.assetUrl).openConnection();
                    conn.setConnectTimeout(TIMEOUT_MS);
                    conn.setReadTimeout(TIMEOUT_MS);
                    conn.setRequestProperty("User-Agent", "Bilanz-Android/" + info.version);
                    conn.setInstanceFollowRedirects(true);
                    if (conn.getResponseCode() != 200) throw new java.io.IOException("HTTP " + conn.getResponseCode());
                    try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(target)) {
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    }
                    // Sicherheitsnetz: nur installieren, wenn die geladene APK wirklich neuer ist.
                    PackageInfo archive = activity.getPackageManager().getPackageArchiveInfo(target.getAbsolutePath(), 0);
                    long archiveCode = archive == null ? -1 : (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                            ? archive.getLongVersionCode() : archive.versionCode);
                    if (archiveCode <= currentVersionCode(activity)) throw new java.io.IOException("APK ist nicht neuer");
                } catch (Exception e) {
                    error = e.getMessage();
                    if (target != null && target.exists()) target.delete();
                    target = null;
                } finally {
                    if (conn != null) conn.disconnect();
                }
                final File apk = target;
                final String err = error;
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (activity.isFinishing()) return;
                        if (apk == null) {
                            Toast.makeText(activity, "Update-Download fehlgeschlagen" + (err == null ? "" : ": " + err), Toast.LENGTH_LONG).show();
                            return;
                        }
                        installApk(activity, apk);
                    }
                });
            }
        }, "bilanz-update-download").start();
    }

    /** Startet den System-Installer. Fehlt die Berechtigung, wird zuerst die Einstellung geöffnet. */
    private static void installApk(final Activity activity, final File apk) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            pendingApk = apk;
            new AlertDialog.Builder(activity)
                    .setTitle("Installation erlauben")
                    .setMessage("Die App braucht die Berechtigung „Unbekannte Apps installieren“, um das Update zu installieren. In den Einstellungen erlauben und dann zurück zur App gehen.")
                    .setPositiveButton("Einstellungen öffnen", new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int which) {
                            try {
                                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                        Uri.parse("package:" + activity.getPackageName()));
                                activity.startActivity(i);
                            } catch (Exception e) {
                                Toast.makeText(activity, "Einstellungen nicht verfügbar", Toast.LENGTH_LONG).show();
                            }
                        }
                    })
                    .setNegativeButton("Abbrechen", new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int which) {
                            pendingApk = null;
                        }
                    })
                    .show();
            return;
        }
        startInstaller(activity, apk);
    }

    private static void startInstaller(final Activity activity, final File apk) {
        try {
            Uri uri = Uri.parse("content://" + activity.getPackageName() + "." + UpdateProvider.AUTHORITY_SUFFIX + "/" + apk.getName());
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(i);
        } catch (Exception e) {
            Toast.makeText(activity, "Installation nicht möglich", Toast.LENGTH_LONG).show();
            Log.e("Bilanz", "Installation fehlgeschlagen: " + e.getMessage());
        }
    }

    private static void retryPendingInstall(final Activity activity) {
        if (pendingApk == null) return;
        if (!pendingApk.isFile()) {
            pendingApk = null;
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            return;
        }
        File apk = pendingApk;
        pendingApk = null;
        startInstaller(activity, apk);
    }

    private static UpdateInfo fetchLatest() throws Exception {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(API_URL).openConnection();
            conn.setConnectTimeout(TIMEOUT_MS);
            conn.setReadTimeout(TIMEOUT_MS);
            conn.setRequestProperty("User-Agent", "Bilanz-Android");
            conn.setRequestProperty("Accept", "application/vnd.github+json");
            if (conn.getResponseCode() != 200) return null;
            StringBuilder sb = new StringBuilder();
            try (InputStream in = conn.getInputStream()) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) sb.append(new String(buf, 0, n, StandardCharsets.UTF_8));
            }
            JSONObject json = new JSONObject(sb.toString());
            String tag = json.optString("tag_name", "");
            String version = tag.trim();
            if (version.startsWith("v") || version.startsWith("V")) version = version.substring(1);
            if (!isVersion(version)) return null;
            // Ohne versionCode in der Release-Notiz wird nichts angeboten: so kann
            // die App nie eine ältere oder unklare APK installieren.
            Matcher m = VERSION_CODE_LINE.matcher(json.optString("body", ""));
            if (!m.find()) return null;
            int versionCode;
            try {
                versionCode = Integer.parseInt(m.group(1));
            } catch (NumberFormatException e) {
                return null;
            }
            JSONArray assets = json.optJSONArray("assets");
            if (assets == null) return null;
            for (int i = 0; i < assets.length(); i++) {
                JSONObject asset = assets.optJSONObject(i);
                if (asset == null) continue;
                String name = asset.optString("name", "");
                String url = asset.optString("browser_download_url", "");
                if (name.startsWith(APK_PREFIX) && name.endsWith(".apk") && url.startsWith("https://")) {
                    return new UpdateInfo(version, versionCode, name, url);
                }
            }
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static long currentVersionCode(Activity activity) {
        try {
            PackageInfo pi = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) return pi.getLongVersionCode();
            return pi.versionCode;
        } catch (Exception e) {
            return Long.MAX_VALUE;
        }
    }

    private static boolean isVersion(String v) {
        return v.matches("^[0-9]+(\\.[0-9]+)*$");
    }

    private static final class UpdateInfo {
        final String version;
        final int versionCode;
        final String assetName;
        final String assetUrl;

        UpdateInfo(String version, int versionCode, String assetName, String assetUrl) {
            this.version = version;
            this.versionCode = versionCode;
            this.assetName = assetName;
            this.assetUrl = assetUrl;
        }
    }
}
