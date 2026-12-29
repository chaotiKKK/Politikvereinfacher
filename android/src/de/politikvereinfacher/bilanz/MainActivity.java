package de.politikvereinfacher.bilanz;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.util.Log;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * WebView-Hülle für "Die Bilanz der Republik".
 *
 * Die Web-App liegt in assets/www. Sie wird über eine virtuelle HTTPS-Adresse
 * (appassets.androidplatform.net) ausgeliefert, damit fetch(), localStorage und
 * der Service Worker wie im Browser funktionieren. Externe Links öffnen den
 * System-Browser. Der PDF-Knopf der Seite öffnet den Android-Druckdialog.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_PATH = "/deutschland-bilanz-optimiert.html";
    private static final String ASSET_ROOT = "www";
    private static final int INK = Color.rgb(28, 38, 64);
    private static final int PAPER = Color.rgb(250, 248, 242);

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("htm", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("mjs", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("webmanifest", "application/manifest+json");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("svg", "image/svg+xml");
        MIME.put("ico", "image/x-icon");
        MIME.put("txt", "text/plain");
        MIME.put("xml", "application/xml");
        MIME.put("woff2", "font/woff2");
    }

    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(INK);
        window.setNavigationBarColor(INK);

        webView = new WebView(this);
        webView.setBackgroundColor(PAPER);
        webView.setOverScrollMode(WebView.OVER_SCROLL_IF_CONTENT_SCROLLS);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        try {
            float fontScale = getResources().getConfiguration().fontScale;
            settings.setTextZoom(Math.round(100 * Math.min(1.3f, Math.max(0.85f, fontScale))));
        } catch (Exception ignored) {
            // Systemschriftgröße nicht lesbar: Standardgröße behalten.
        }

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new AssetClient());
        webView.addJavascriptInterface(new PrintBridge(), "BilanzAndroid");

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            ServiceWorkerController swc = ServiceWorkerController.getInstance();
            swc.setServiceWorkerClient(new ServiceWorkerClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    if (uri != null && HOST.equalsIgnoreCase(uri.getHost())) {
                        return serveAsset(uri);
                    }
                    return null;
                }
            });
        }

        setContentView(webView);
        if (savedInstanceState == null) {
            webView.loadUrl("https://" + HOST + START_PATH);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Auto-Update: offene Installation fortsetzen und einmal pro Sitzung prüfen.
        UpdateManager.onResume(this);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    public void onBackPressed() {
        final WebView view = webView;
        if (view == null) {
            super.onBackPressed();
            return;
        }
        // Erst einen offenen Dialog (Kapitelmenü oder Diagramm) schließen.
        view.evaluateJavascript(
                "(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return 'closed';}return 'none';})();",
                new android.webkit.ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (value != null && value.contains("closed")) return;
                        if (webView != null && webView.canGoBack()) {
                            webView.goBack();
                        } else {
                            MainActivity.super.onBackPressed();
                        }
                    }
                });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("BilanzAndroid");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** JS-Brücke: Druck und Bild-Teilen für die Seite. */
    private class PrintBridge {
        @JavascriptInterface
        public void sharePng(final String base64, final String filename, final String title) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        String safeName = filename == null ? "bilanz-diagramm.png" : filename.replaceAll("[^A-Za-z0-9._-]", "-");
                        if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) safeName += ".png";
                        byte[] data = Base64.decode(base64, Base64.DEFAULT);
                        File dir = new File(getCacheDir(), "share");
                        if (!dir.exists() && !dir.mkdirs()) throw new IOException("Cache-Ordner nicht anlegbar");
                        File file = new File(dir, safeName);
                        try (FileOutputStream out = new FileOutputStream(file)) {
                            out.write(data);
                        }
                        Uri uri = Uri.parse("content://" + getPackageName() + ".share/" + safeName);
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("image/png");
                        send.putExtra(Intent.EXTRA_STREAM, uri);
                        send.putExtra(Intent.EXTRA_SUBJECT, title == null ? "Diagramm" : title);
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send, "Bild teilen"));
                    } catch (Exception e) {
                        Log.e("Bilanz", "Bild teilen fehlgeschlagen: " + e.getMessage());
                    }
                }
            });
        }

        @JavascriptInterface
        public void printPage() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (printManager == null || webView == null) return;
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("Bilanz der Republik");
                        PrintAttributes attributes = new PrintAttributes.Builder()
                                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                .build();
                        printManager.print("Bilanz der Republik", adapter, attributes);
                    } catch (Exception ignored) {
                        // Druck nicht verfügbar: Knopf bleibt wirkungslos, App läuft weiter.
                    }
                }
            });
        }
    }

    private class AssetClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && HOST.equalsIgnoreCase(uri.getHost())) {
                return serveAsset(uri);
            }
            return super.shouldInterceptRequest(view, request);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            Log.e("Bilanz", "Fehler " + request.getUrl() + ": " + error.getDescription());
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
            Log.e("Bilanz", "HTTP " + errorResponse.getStatusCode() + " für " + request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null) return false;
            if (HOST.equalsIgnoreCase(uri.getHost())) return false;
            String scheme = uri.getScheme();
            if ("http".equals(scheme) || "https".equals(scheme) || "mailto".equals(scheme)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    // Kein Browser vorhanden.
                }
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            // PDF-Knopf der Seite mit dem Android-Druckdialog verbinden.
            String hook = "(function(){if(window.__bilanzPrintHooked||!window.BilanzAndroid)return;"
                    + "window.__bilanzPrintHooked=true;var original=window.print;"
                    + "window.print=function(){try{window.BilanzAndroid.printPage();}catch(e){if(original)original.call(window);}};"
                    + "})();";
            view.evaluateJavascript(hook, null);
        }
    }

    private WebResourceResponse serveAsset(Uri uri) {
        String path = uri.getPath();
        if (path == null || path.isEmpty() || "/".equals(path)) {
            path = START_PATH;
        }
        String rel = path.replace('\\', '/');
        while (rel.startsWith("/")) {
            rel = rel.substring(1);
        }
        if (rel.isEmpty() || rel.contains("..")) {
            return notFound();
        }
        String assetPath = ASSET_ROOT + "/" + rel;
        try {
            InputStream in = getAssets().open(assetPath);
            String ext = "";
            int dot = rel.lastIndexOf('.');
            if (dot >= 0) {
                ext = rel.substring(dot + 1).toLowerCase(Locale.ROOT);
            }
            String mime = MIME.get(ext);
            if (mime == null) {
                mime = "application/octet-stream";
            }
            String encoding = (mime.startsWith("text/")
                    || "application/json".equals(mime)
                    || "application/manifest+json".equals(mime)
                    || "image/svg+xml".equals(mime)) ? "utf-8" : null;
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("X-Content-Type-Options", "nosniff");
            WebResourceResponse response = new WebResourceResponse(mime, encoding, in);
            response.setStatusCodeAndReasonPhrase(200, "OK");
            response.setResponseHeaders(headers);
            return response;
        } catch (IOException e) {
            Log.e("Bilanz", "fehlt " + assetPath + ": " + e.getMessage());
            return notFound();
        }
    }

    private WebResourceResponse notFound() {
        WebResourceResponse response = new WebResourceResponse(
                "text/plain", "utf-8",
                new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
        response.setStatusCodeAndReasonPhrase(404, "Not Found");
        return response;
    }
}
