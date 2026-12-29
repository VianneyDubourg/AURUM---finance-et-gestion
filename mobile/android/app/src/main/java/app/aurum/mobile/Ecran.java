package app.aurum.mobile;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.webkit.RenderProcessGoneDetail;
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
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Une seule page, lue dans l'appli. Elle ne peut rien charger d'autre : Internet passe par le pont. */
public class Ecran extends Activity {
    static final String ICI = "https://aurum.local/";
    private static final int CHOISIR = 1;
    private WebView vue;
    private Pont pont;
    private String choix, dossierChoix;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false); else getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE); // tes montants ne s'affichent pas dans la liste des applis ouvertes
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        vue = new WebView(this);
        WebSettings r = vue.getSettings();
        r.setJavaScriptEnabled(true);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setSupportZoom(false);
        r.setTextZoom(Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100)));
        vue.setBackgroundColor(0xfff3f6fb);
        vue.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        vue.setWebViewClient(new Client());
        pont = new Pont(this, vue);
        vue.addJavascriptInterface(pont, "natif");
        setContentView(vue);
        vue.loadUrl(ICI + "ecran/index.html");
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            String chemin = u.getPath();
            if (!"https".equals(u.getScheme()) || !"aurum.local".equals(u.getHost()) || chemin == null || chemin.contains("..")) return refus();
            Map<String, String> entetes = new HashMap<>();
            entetes.put("Cache-Control", "no-store");
            entetes.put("X-Content-Type-Options", "nosniff");
            try { return new WebResourceResponse(sorte(chemin), "utf-8", 200, "OK", entetes, getAssets().open(chemin.substring(1))); }
            catch (IOException e) { return refus(); }
        }
        private WebResourceResponse refus() { return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }
        private String sorte(String c) {
            if (c.endsWith(".html")) return "text/html";
            if (c.endsWith(".js")) return "text/javascript";
            if (c.endsWith(".css")) return "text/css";
            if (c.endsWith(".svg")) return "image/svg+xml";
            if (c.endsWith(".png")) return "image/png";
            if (c.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return !q.getUrl().toString().startsWith(ICI + "ecran/index.html"); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; } // Android manquait de mémoire
    }

    /** Ouvre le choix de fichiers d'Android, puis copie ce qui est choisi dans l'appli. */
    void choisir(String demande, String dossier) {
        choix = demande;
        dossierChoix = dossier;
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(i, CHOISIR); } catch (RuntimeException e) { choix = null; pont.repondre(demande, Pont.objet("erreur", "Ce téléphone n’a pas de quoi choisir un fichier.")); }
    }

    @Override protected void onActivityResult(int code, int resultat, Intent d) {
        super.onActivityResult(code, resultat, d);
        if (code != CHOISIR || choix == null) return;
        final String demande = choix, dossier = dossierChoix;
        choix = null;
        final java.util.List<Uri> l = new java.util.ArrayList<>();
        if (resultat == RESULT_OK && d != null) {
            if (d.getClipData() != null) for (int i = 0; i < d.getClipData().getItemCount() && i < 40; i++) l.add(d.getClipData().getItemAt(i).getUri());
            else if (d.getData() != null) l.add(d.getData());
        }
        new Thread(() -> {
            JSONArray r = new JSONArray();
            try {
                for (int i = 0; i < l.size(); i++) r.put(copier(l.get(i), dossier + "/" + i));
                pont.repondre(demande, Pont.objet("fichiers", r));
            } catch (Exception e) { pont.repondre(demande, Pont.objet("erreur", "Ce fichier ne se laisse pas lire.")); }
        }).start();
    }

    private String copier(Uri u, String dossier) throws IOException {
        String nom = "releve";
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) nom = c.getString(0); }
        nom = nom.replaceAll("[/\\\\\\x00-\\x1f]", " ").trim();
        if (nom.isEmpty() || nom.startsWith(".")) nom = "releve";
        File f = pont.fichier(dossier + "/" + nom);
        f.getParentFile().mkdirs();
        try (InputStream e = getContentResolver().openInputStream(u); OutputStream s = new FileOutputStream(f)) {
            if (e == null) throw new IOException();
            byte[] b = new byte[65536];
            long total = 0;
            for (int n; (n = e.read(b)) > 0; ) { total += n; if (total > 31_000_000) break; s.write(b, 0, n); }
        }
        return dossier + "/" + nom;
    }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() {
        vue.evaluateJavascript("window.retourAndroid?retourAndroid():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    @Override protected void onPause() { super.onPause(); vue.onPause(); }
    @Override protected void onResume() { super.onResume(); vue.onResume(); }
    @Override protected void onDestroy() { pont.fermer(); vue.destroy(); super.onDestroy(); }
}
