package app.aurum.mobile;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Une seule page, lue dans l'appli. Elle ne peut rien charger d'autre : Internet passe par le pont. */
public class Ecran extends Activity {
    static final String ICI = "https://aurum.local/";
    private static final int CHOISIR = 1, FILMER = 2, PREVENIR = 3;
    private WebView vue;
    private Pont pont;
    private String choix, cliche, permission;
    private volatile String ou = "";
    private JSONObject options;
    private PermissionRequest video;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false); // les captures d'écran sont permises, mais rien ne se voit dans la liste des applis ouvertes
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
        r.setMediaPlaybackRequiresUserGesture(false); // l'image de la caméra s'affiche dès qu'elle arrive
        vue.setWebViewClient(new Client());
        vue.setWebChromeClient(new Chrome());
        pont = new Pont(this, vue);
        vue.addJavascriptInterface(pont, "natif");
        setContentView(vue);
        if (b == null) { ou = page(getIntent()); if (!recevoir(getIntent()) && partage == null) pont.oter(PARTAGE); } // après une rotation ou un arrêt, la notification a déjà servi
        Alertes.canaux(this);
        new Thread(() -> Alertes.passer(getApplicationContext())).start(); // un arrêt forcé efface le réveil : on le repose
        if (b != null) cliche = b.getString("cliche");
        vue.loadUrl(ICI + "ecran/index.html");
    }

    private static String page(Intent i) { String t = i == null || i.getAction() == null || !i.getAction().startsWith("app.aurum.mobile.OUVRIR.") || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 ? null : i.getStringExtra("ou"); return t == null ? "" : t; }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (recevoir(i)) return; String t = page(i); if (!t.isEmpty()) { ou = t; vue.evaluateJavascript("window.departAndroid&&departAndroid()", null); } }
    /** Un fichier partagé depuis une autre appli : copié tout de suite, car Android ne laisse le lire qu'un moment. Il attend ici que la page, une fois ouverte, demande où le ranger. */
    static final String PARTAGE = "/partage";
    private static volatile String partage, numero = "";
    private static long tour = System.currentTimeMillis();
    private boolean recevoir(Intent i) {
        String a = i == null ? null : i.getAction();
        if (!Intent.ACTION_SEND.equals(a) && !Intent.ACTION_SEND_MULTIPLE.equals(a) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        final List<Uri> l = lus(i, a);
        final String texte = l.isEmpty() ? i.getStringExtra(Intent.EXTRA_TEXT) : null; // le lien d'une annonce
        final String n = String.valueOf(++tour), dossier = PARTAGE + "/" + n, genre = String.valueOf(i.getType());
        numero = n;
        new Thread(() -> {
            JSONObject r;
            try {
                JSONArray f = new JSONArray();
                if (texte != null) { r = Pont.objet("texte", texte.length() > 4000 ? texte.substring(0, 4000) : texte); } else {
                for (int k = 0; k < l.size(); k++) { String t = getContentResolver().getType(l.get(k)); f.put(copier(l.get(k), dossier + "/" + k, (t == null ? genre : t).startsWith("image/"), 200_000_000)); }
                r = f.length() > 0 ? Pont.objet("fichiers", f) : Pont.objet("erreur", "Aurum range des fichiers. Il n’y en avait pas dans ce partage.");
                }
            } catch (TropGros e) { r = Pont.objet("erreur", "« " + e.getMessage() + " » est trop gros."); }
            catch (Exception | OutOfMemoryError e) { if (BuildConfig.DEBUG) android.util.Log.w("Aurum", "partage", e); r = Pont.objet("erreur", "Ce fichier ne se laisse pas lire."); }
            if (!n.equals(numero)) { pont.oter(dossier); return; } // un autre partage est arrivé entre-temps
            try { r.put("n", n); } catch (org.json.JSONException e) { /* impossible */ }
            partage = r.toString();
            runOnUiThread(() -> { if (!isDestroyed()) vue.evaluateJavascript("window.departAndroid&&departAndroid()", null); });
        }).start();
        return true;
    }
    @SuppressWarnings("deprecation") private static List<Uri> lus(Intent i, String a) {
        List<Uri> l = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND.equals(a)) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) l.add(u); }
            else { List<Uri> x = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (x != null) for (Uri u : x) if (u != null && l.size() < 40) l.add(u); }
        } catch (RuntimeException e) { l.clear(); } // contenu mal formé
        return l;
    }
    String partage() { String t = partage; return t == null ? "" : t; }
    void partageFini(String n) { String t = partage; if (n == null || !n.matches("\\d{1,20}")) return; if (t != null && t.contains("\"n\":\"" + n + "\"")) partage = null; pont.oter(PARTAGE + "/" + n); }
    private Annonce annonce;
    void annonceArreter() { if (annonce != null) annonce.finir(""); annonce = null; }
    void annonce(String n, String url, String script) {
        annonceArreter();
        if (!url.startsWith("https://") || isFinishing() || isDestroyed()) { pont.repondre(n, Pont.objet("page", "")); return; }
        try { annonce = new Annonce(this, pont, n, url, script); } catch (RuntimeException e) { pont.repondre(n, Pont.objet("page", "")); }
    }
    String depart() { String t = ou; ou = ""; return t; }
    /** Demande le droit d'afficher des notifications ; si Android ne le demande plus, ouvre ses réglages. */
    void permettre(String demande) {
        if (Alertes.permis(this)) { pont.repondre(demande, Pont.objet("fait", true)); return; }
        if (permission != null) pont.repondre(permission, new JSONObject());
        permission = demande;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, PREVENIR);
        else reglages();
    }
    private void reglages() {
        String d = permission;
        permission = null;
        try { startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (RuntimeException e) { /* absents */ }
        pont.repondre(d, Pont.objet("reglages", true));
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
            if (c.endsWith(".webp")) return "image/webp";
            if (c.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return !q.getUrl().toString().startsWith(ICI + "ecran/index.html"); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; } // Android manquait de mémoire
    }

    /** Ouvre le choix de fichiers d'Android, avec l'appareil photo si la page le propose, puis copie ce qui est choisi dans l'appli. */
    void choisir(String demande, JSONObject o) {
        if (choix != null) pont.repondre(choix, new JSONObject()); // un choix resté sans réponse
        choix = demande;
        options = o;
        if (o.optBoolean("camera") && aCamera() && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { Manifest.permission.CAMERA }, CHOISIR);
        else ouvrirChoix();
    }
    private boolean aCamera() { return getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY); }
    private void ouvrirChoix() {
        boolean photos = options.optBoolean("photo");
        cliche = null;
        Intent i = new Intent(photos ? Intent.ACTION_GET_CONTENT : Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(photos ? "image/*" : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        if (options.optBoolean("camera") && aCamera() && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) try {
            cliche = options.optString("dossier") + "/Photo " + new java.text.SimpleDateFormat("yyyy-MM-dd HH-mm-ss", java.util.Locale.ROOT).format(new java.util.Date()) + ".jpg";
            pont.fichier(cliche).getParentFile().mkdirs();
            Uri u = Partage.adresse(this, cliche, null);
            Intent c = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            c.setClipData(ClipData.newRawUri("Aurum", u));
            i = Intent.createChooser(i, photos ? "Ajouter une photo" : "Ajouter un document").putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { c });
        } catch (IOException e) { cliche = null; }
        try { startActivityForResult(i, CHOISIR); } catch (RuntimeException e) { String d = choix; choix = null; pont.repondre(d, Pont.objet("erreur", "Ce téléphone n’a pas de quoi choisir un fichier.")); }
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        if (code == PREVENIR && permission != null) {
            if (Alertes.permis(this)) { String d = permission; permission = null; pont.repondre(d, Pont.objet("fait", true)); }
            else {
                boolean encore = shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS), dejaNon = Secrets.prefs(this).getBoolean("nonAlertes", false);
                if (encore) Secrets.prefs(this).edit().putBoolean("nonAlertes", true).apply();
                if (!encore && dejaNon) reglages(); // refusée pour de bon ; fermer la fenêtre sans répondre n'est pas un refus
                else { String d = permission; permission = null; pont.repondre(d, new JSONObject()); }
            }
        }
        if (code == CHOISIR && choix != null) ouvrirChoix(); // refusée : on peut toujours choisir un fichier
        if (code == FILMER && video != null) { PermissionRequest q = video; video = null; if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) q.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else q.deny(); }
    }
    /** La caméra de l'état des lieux guidé : l'image seulement, jamais le son. */
    private final class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest q) {
            boolean image = false;
            for (String x : q.getResources()) image |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x);
            if (!image || !"aurum.local".equals(q.getOrigin().getHost())) { q.deny(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { q.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); return; }
            if (video != null) video.deny();
            video = q;
            requestPermissions(new String[] { Manifest.permission.CAMERA }, FILMER);
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest q) { if (video == q) video = null; }
    }

    @Override protected void onActivityResult(int code, int resultat, Intent d) {
        super.onActivityResult(code, resultat, d);
        if (code == CHOISIR && choix == null && resultat == RESULT_OK) sauver(cliche); // Android a arrêté l'appli pendant la photo
        if (code != CHOISIR || choix == null) { cliche = null; return; }
        final String demande = choix, prise = cliche;
        final JSONObject o = options;
        choix = null;
        cliche = null;
        final List<Uri> l = new ArrayList<>();
        if (resultat == RESULT_OK && d != null) {
            if (d.getClipData() != null) for (int i = 0; i < d.getClipData().getItemCount() && i < 40; i++) l.add(d.getClipData().getItemAt(i).getUri());
            else if (d.getData() != null) l.add(d.getData());
        }
        final boolean photographiee = resultat == RESULT_OK && prise != null;
        new Thread(() -> {
            JSONArray r = new JSONArray();
            try {
                if (photographiee && pont.fichier(prise).length() > 0) r.put(prise);
                else for (int i = 0; i < l.size(); i++) if (l.get(i) != null) r.put(copier(l.get(i), o.optString("dossier", "/import") + "/" + i, o.optBoolean("photo"), o.optLong("max", 30_000_000)));
                pont.repondre(demande, Pont.objet("fichiers", r));
            } catch (TropGros e) { pont.repondre(demande, Pont.objet("erreur", "« " + e.getMessage() + " » est trop gros.")); }
            catch (Exception | OutOfMemoryError e) { if (BuildConfig.DEBUG) android.util.Log.w("Aurum", "copie", e); pont.repondre(demande, Pont.objet("erreur", "Ce fichier ne se laisse pas lire.")); }
        }).start();
    }
    /** La page est repartie de zéro : la photo va dans la galerie, avant que le dossier provisoire soit vidé. */
    private void sauver(String prise) {
        File f = new File(getCacheDir(), "sauvee" + System.currentTimeMillis() + ".jpg");
        boolean la = false;
        try { File p = prise == null ? null : pont.fichier(prise); la = p != null && p.length() > 0 && p.renameTo(f); } catch (IOException e) { /* rien à sauver */ }
        final boolean photo = la;
        new Thread(() -> {
            boolean ok = false;
            if (photo && Build.VERSION.SDK_INT >= 29) try {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, new File(prise).getName());
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Aurum");
                Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (u != null) try (InputStream e = new java.io.FileInputStream(f); OutputStream s = getContentResolver().openOutputStream(u)) { byte[] b = new byte[65536]; for (int n; (n = e.read(b)) > 0; ) s.write(b, 0, n); ok = true; }
            } catch (IOException | RuntimeException e) { /* dit plus bas */ }
            f.delete();
            final String t = ok ? "Android a fermé Aurum pendant la photo. Elle est dans ta galerie : ajoute-la depuis là." : "Android a fermé Aurum pendant ton choix. Recommence l’ajout.";
            runOnUiThread(() -> android.widget.Toast.makeText(getApplicationContext(), t, android.widget.Toast.LENGTH_LONG).show());
        }).start();
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); if (choix != null) b.putString("cliche", cliche); }
    private static final class TropGros extends IOException { TropGros(String nom) { super(nom); } }

    private String copier(Uri u, String dossier, boolean photo, long max) throws IOException {
        if (!"content".equals(u.getScheme()) || (getPackageName() + ".partage").equals(u.getAuthority())) throw new IOException(); // jamais un fichier de l'appli désigné par une autre
        String nom = photo ? "Photo" : "Document";
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) nom = c.getString(0); }
        nom = nom.replaceAll("[/\\\\\\x00-\\x1f]", " ").trim();
        if (nom.isEmpty() || nom.startsWith(".")) nom = photo ? "Photo" : "Document";
        if (nom.length() > 120) nom = nom.substring(0, 80) + nom.substring(nom.length() - 40);
        String sorte = String.valueOf(getContentResolver().getType(u)), bas = nom.toLowerCase(java.util.Locale.ROOT);
        boolean heic = photo && (sorte.contains("heic") || sorte.contains("heif") || bas.endsWith(".heic") || bas.endsWith(".heif")); // aucun écran d'Aurum n'affiche ce format : la photo devient un JPEG
        if (nom.lastIndexOf('.') < 1 && !heic) { String e = MimeTypeMap.getSingleton().getExtensionFromMimeType(sorte); if (e != null) nom += "." + e; }
        if (heic) nom = (nom.lastIndexOf('.') > 0 ? nom.substring(0, nom.lastIndexOf('.')) : nom) + ".jpg";
        File f = pont.fichier(dossier + "/" + nom);
        f.getParentFile().mkdirs();
        if (heic) {
            Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), u), (d, i, s) -> { d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE); int g = Math.max(i.getSize().getWidth(), i.getSize().getHeight()); if (g > 4096) d.setTargetSize(Math.max(1, i.getSize().getWidth() * 4096 / g), Math.max(1, i.getSize().getHeight() * 4096 / g)); });
            try (OutputStream s = new FileOutputStream(f)) { if (!b.compress(Bitmap.CompressFormat.JPEG, 92, s)) throw new IOException(); } finally { b.recycle(); }
            return dossier + "/" + nom;
        }
        try (InputStream e = getContentResolver().openInputStream(u); OutputStream s = new FileOutputStream(f)) {
            if (e == null) throw new IOException();
            byte[] b = new byte[65536];
            long total = 0;
            for (int n; (n = e.read(b)) > 0; ) { total += n; if (total > max) throw new TropGros(nom); s.write(b, 0, n); }
        }
        return dossier + "/" + nom;
    }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() {
        vue.evaluateJavascript("window.retourAndroid?retourAndroid():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    // Avant Android 13 : protégé seulement quand on quitte Aurum, pour que les captures d'écran marchent.
    @Override protected void onPause() { if (Build.VERSION.SDK_INT < 33) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE); super.onPause(); vue.onPause(); }
    @Override protected void onResume() { super.onResume(); if (Build.VERSION.SDK_INT < 33) getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE); vue.onResume(); }
    @Override protected void onDestroy() { annonceArreter(); pont.fermer(); vue.destroy(); super.onDestroy(); }
}
