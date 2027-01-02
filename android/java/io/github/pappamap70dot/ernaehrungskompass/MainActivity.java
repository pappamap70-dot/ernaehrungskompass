package io.github.pappamap70dot.ernaehrungskompass;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;

/** Zeigt die Web-App in einem eigenen Fenster und verbindet sie mit Widget, Erinnerungen, Kamera und Dateien. */
public class MainActivity extends Activity {
    private static final int FOTO = 1, WAHL = 2, SICHERN = 3, ERLAUBNIS = 4;
    private static WeakReference<MainActivity> offen = new WeakReference<>(null);
    private String start, sichern;
    private WebView web;
    private FrameLayout rahmen;
    private ValueCallback<Uri[]> wartet;

    /** Nach einem Tipp im Widget: Ist die App geladen, übernimmt sie den Eintrag sofort. */
    static void abgleichen() {
        MainActivity a = offen.get();
        if (a != null) a.runOnUiThread(() -> { if (a.web != null) a.web.evaluateJavascript("window.ekAbgleich&&ekAbgleich()", null); });
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        start = getString(R.string.start_url);
        offen = new WeakReference<>(this);
        Erinnerung.kanal(this);
        rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(getColor(R.color.grund));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.grund));
        rahmen.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(rahmen);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            rahmen.setOnApplyWindowInsetsListener((v, i) -> {
                Insets r = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(r.left, r.top, r.right, r.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true);
        web.addJavascriptInterface(new Bruecke(), "EKAndroid");
        web.setWebViewClient(new WebViewClient() {
            // Nur die eigene App darf in diesem Fenster laufen, denn sie hat Zugriff auf die Brücke.
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith(start) || u.equals("ek:neu")) { if (u.equals("ek:neu")) { v.loadUrl(start); return true; } return false; }
                if ("https".equals(r.getUrl().getScheme())) oeffne(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:18px sans-serif;padding:34px 21px;background:#e3ebf3;color:#22344b'><h2>Keine Verbindung</h2><p>Beim ersten Start braucht die App einmal Internet. Danach funktioniert sie auch offline.</p><p><a style='display:block;background:#2f5f94;color:#fff;padding:16px;border-radius:13px;text-align:center;text-decoration:none' href='ek:neu'>Noch einmal versuchen</a>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> ziel, FileChooserParams p) {
                fertig(null); wartet = ziel;
                if (p.isCaptureEnabled()) {
                    Intent k = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, FotoProvider.ORT).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    k.setClipData(ClipData.newRawUri("", FotoProvider.ORT));
                    FotoProvider.datei(MainActivity.this).delete();
                    if (starte(k, FOTO)) return true;
                }
                String[] art = p.getAcceptTypes();
                boolean bild = art != null && art.length > 0 && art[0].startsWith("image/");
                if (!starte(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(bild ? "image/*" : "*/*"), WAHL)) fertig(null);
                return true;
            }
        });
        web.loadUrl(start);
    }

    private void oeffne(Intent i) { try { startActivity(i); } catch (ActivityNotFoundException e) { meldung("Dafür ist keine App installiert."); } }
    private boolean starte(Intent i, int nr) { try { startActivityForResult(i, nr); return true; } catch (ActivityNotFoundException | SecurityException e) { meldung("Dafür ist keine App installiert."); return false; } }
    private void meldung(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }
    private void fertig(Uri u) { if (wartet != null) { wartet.onReceiveValue(u == null ? null : new Uri[] { u }); wartet = null; } }

    @Override protected void onActivityResult(int nr, int ergebnis, Intent daten) {
        super.onActivityResult(nr, ergebnis, daten);
        Uri u = daten == null ? null : daten.getData();
        if (nr == FOTO) {
            fertig(ergebnis == RESULT_OK && FotoProvider.datei(this).length() > 0 ? FotoProvider.ORT : null);
            new Handler(Looper.getMainLooper()).postDelayed(() -> FotoProvider.datei(getApplicationContext()).delete(), 60000);
        } else if (nr == WAHL) fertig(ergebnis == RESULT_OK ? u : null);
        else if (nr == SICHERN) {
            if (ergebnis == RESULT_OK && u != null && sichern != null) {
                try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(sichern.getBytes(StandardCharsets.UTF_8)); meldung("Datei gespeichert."); }
                catch (Exception e) { meldung("Speichern hat nicht geklappt."); }
            }
            sichern = null;
        }
    }
    @Override public void onRequestPermissionsResult(int nr, String[] p, int[] r) {
        // Nach zweimaligem Ablehnen fragt Android nicht mehr, dann helfen nur die Einstellungen.
        if (nr == ERLAUBNIS && (r.length == 0 || r[0] != PackageManager.PERMISSION_GRANTED) && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) mitteilungen();
        abgleichen();
    }
    private void mitteilungen() { oeffne(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }

    @Override protected void onResume() { super.onResume(); web.onResume(); abgleichen(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if (offen.get() == this) offen.clear(); rahmen.removeView(web); web.destroy(); web = null; super.onDestroy(); }
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.ekZurueck&&ekZurueck())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    /** Was die Web-App aufrufen darf. Läuft nicht im Hauptthread. */
    private final class Bruecke {
        @JavascriptInterface public String offen() { return Stand.offen(MainActivity.this); }
        @JavascriptInterface public void stand(String json, int uebernommen) {
            try { Stand.vonWeb(MainActivity.this, json, uebernommen); } catch (JSONException e) { return; }
            Erinnerung.planen(MainActivity.this); Widget.alle(MainActivity.this);
        }
        @JavascriptInterface public boolean darfMelden() { return Erinnerung.darfMelden(MainActivity.this); }
        @JavascriptInterface public void erlauben() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, ERLAUBNIS);
                else if (!Erinnerung.darfMelden(MainActivity.this)) mitteilungen();
            });
        }
        @JavascriptInterface public boolean widget() {
            AppWidgetManager m = getSystemService(AppWidgetManager.class);
            return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(MainActivity.this, Widget.class), null, null);
        }
        @JavascriptInterface public void probe() { Erinnerung.probe(MainActivity.this); }
        @JavascriptInterface public void appInfo() { runOnUiThread(() -> oeffne(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)))); }
        @JavascriptInterface public void datei(String name, String art, String text) {
            runOnUiThread(() -> { sichern = text; starte(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(art).putExtra(Intent.EXTRA_TITLE, name), SICHERN); });
        }
        @JavascriptInterface public void farbe(boolean dunkel) {
            runOnUiThread(() -> {
                rahmen.setBackgroundColor(dunkel ? 0xFF16202E : 0xFFE3EBF3);
                if (Build.VERSION.SDK_INT >= 30) {
                    int hell = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance(dunkel ? 0 : hell, hell);
                } else {
                    int farbe = dunkel ? 0xFF16202E : 0xFFE3EBF3;
                    getWindow().setStatusBarColor(farbe); getWindow().setNavigationBarColor(farbe);
                    getWindow().getDecorView().setSystemUiVisibility(dunkel ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                }
            });
        }
    }
}
