package app.aurum.mobile;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.PersistableBundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Ce que la page peut demander à Android : ses fichiers à elle, Internet, l'empreinte, et rien d'autre. */
final class Pont {
    private static final String COFFRE = "AndroidKeyStore", CLE_SECRETS = "aurum-secrets", CLE_EMPREINTE = "aurum-empreinte";
    private final Ecran ecran;
    private final WebView vue;
    private final File racine;
    private final SharedPreferences prefs;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final ConcurrentHashMap<String, String> reponses = new ConcurrentHashMap<>();
    private final OkHttpClient internet = new OkHttpClient.Builder().followRedirects(false).followSslRedirects(false).connectTimeout(15, TimeUnit.SECONDS).build();
    private volatile boolean ferme;

    Pont(Ecran e, WebView v) {
        ecran = e;
        vue = v;
        racine = new File(e.getFilesDir(), "aurum");
        racine.mkdirs();
        prefs = e.getSharedPreferences("coffre", Context.MODE_PRIVATE);
    }
    void fermer() { ferme = true; internet.dispatcher().cancelAll(); }
    static JSONObject objet(String k, Object v) { try { return new JSONObject().put(k, v); } catch (JSONException e) { throw new IllegalStateException(e); } }

    // --- Fichiers : jamais en dehors du dossier privé de l'appli ---
    File fichier(String p) throws IOException {
        File f = new File(racine, p).getCanonicalFile();
        String r = racine.getCanonicalPath();
        if (!f.getPath().equals(r) && !f.getPath().startsWith(r + File.separator)) throw new IOException("hors du dossier");
        return f;
    }
    @JavascriptInterface public String sorte(String p) { try { File f = fichier(p); return f.isDirectory() ? "d" : f.isFile() ? "f" : ""; } catch (IOException e) { return ""; } }
    @JavascriptInterface public String taille(String p) { try { return String.valueOf(fichier(p).length()); } catch (IOException e) { return "0"; } }
    @JavascriptInterface public String lire(String p) {
        try {
            File f = fichier(p);
            if (!f.isFile()) return null;
            byte[] b = new byte[(int) f.length()];
            try (FileInputStream e = new FileInputStream(f)) { int n = 0; while (n < b.length) { int k = e.read(b, n, b.length - n); if (k < 0) throw new IOException(); n += k; } }
            return Base64.encodeToString(b, Base64.NO_WRAP);
        } catch (IOException e) { return null; }
    }
    @JavascriptInterface public String ecrire(String p, String t) {
        try {
            File f = fichier(p);
            File d = f.getParentFile();
            if (d != null) d.mkdirs();
            try (FileOutputStream s = new FileOutputStream(f)) { s.write(Base64.decode(t, Base64.NO_WRAP)); s.getFD().sync(); }
            return "";
        } catch (IOException e) { return "ENOSPC"; }
    }
    @JavascriptInterface public String dupliquer(String a, String b, boolean seul) {
        try {
            File x = fichier(a), y = fichier(b);
            if (!x.isFile()) return "ENOENT";
            if (seul && y.exists()) return "EEXIST";
            if (y.getParentFile() != null) y.getParentFile().mkdirs();
            try (FileInputStream e = new FileInputStream(x); FileOutputStream s = new FileOutputStream(y)) { byte[] t = new byte[65536]; for (int n; (n = e.read(t)) > 0; ) s.write(t, 0, n); s.getFD().sync(); }
            catch (IOException e) { y.delete(); return "ENOSPC"; }
            return "";
        } catch (IOException e) { return "EIO"; }
    }
    @JavascriptInterface public String debut(String p, int n) {
        try (FileInputStream e = new FileInputStream(fichier(p))) { byte[] b = new byte[Math.min(n, 4096)]; int k = Math.max(0, e.read(b)); return Base64.encodeToString(b, 0, k, Base64.NO_WRAP); } catch (IOException e) { return null; }
    }
    @JavascriptInterface public String renommer(String a, String b) { try { File f = fichier(a); return !f.exists() ? "ENOENT" : f.renameTo(fichier(b)) ? "" : "EIO"; } catch (IOException e) { return "EIO"; } }
    @JavascriptInterface public void oter(String p) { try { File f = fichier(p); if (!f.equals(racine.getCanonicalFile())) effacer(f); } catch (IOException e) { /* rien à enlever */ } }
    private void effacer(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) effacer(x); f.delete(); }
    @JavascriptInterface public String dossier(String p) { try { File f = fichier(p); return f.isDirectory() || f.mkdirs() ? "" : "EIO"; } catch (IOException e) { return "EIO"; } }
    @JavascriptInterface public String liste(String p) { JSONArray r = new JSONArray(); try { String[] l = fichier(p).list(); if (l != null) for (String x : l) r.put(x); } catch (IOException e) { /* vide */ } return r.toString(); }

    // --- Petits services ---
    @JavascriptInterface public boolean essai() { return BuildConfig.DEBUG; }
    @JavascriptInterface public String version() { return BuildConfig.VERSION_NAME; }
    @JavascriptInterface public void copier(String t) { 
        ClipData c = ClipData.newPlainText("Aurum", t);
        PersistableBundle b = new PersistableBundle();
        b.putBoolean("android.content.extra.IS_SENSITIVE", true); // Android n'affiche pas la clé de secours dans l'aperçu
        c.getDescription().setExtras(b);
        fil.post(() -> ecran.getSystemService(ClipboardManager.class).setPrimaryClip(c));
    }
    @JavascriptInterface public void ouvrir(String u) {
        Uri x = Uri.parse(u);
        if (!"https".equals(x.getScheme()) && !(BuildConfig.DEBUG && "http".equals(x.getScheme()))) return;
        fil.post(() -> { try { ecran.startActivity(new Intent(Intent.ACTION_VIEW, x).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (RuntimeException e) { /* pas de navigateur */ } });
    }

    // --- Demandes longues : la réponse est rangée, puis la page vient la chercher ---
    void repondre(String n, JSONObject r) { reponses.put(n, r.toString()); fil.post(() -> { if (!ferme) vue.evaluateJavascript("natifFini(" + JSONObject.quote(n) + ")", null); }); }
    @JavascriptInterface public String prendre(String n) { return reponses.remove(n); }
    @JavascriptInterface public void demander(String n, String action, String x) {
        try {
            JSONObject o = new JSONObject(x);
            switch (action) {
                case "http": http(n, o); break;
                case "envoyer": envoyer(n, o); break;
                case "prendre": recevoir(n, o); break;
                case "choisir": fil.post(() -> ecran.choisir(n, o)); break;
                case "voir": fil.post(() -> voir(n, o)); break;
                case "mail": fil.post(() -> mail(n, o)); break;
                case "appeler": fil.post(() -> { try { ecran.startActivity(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", o.optString("a"), null))); repondre(n, objet("fait", true)); } catch (RuntimeException e) { repondre(n, new JSONObject()); } }); break; // montre le numéro, n'appelle pas
                case "pdf": pdf(n, o); break;
                case "empreinteGarder": case "empreinteRendre": fil.post(() -> empreinte(n, o, action.endsWith("Garder"))); break;
                default: repondre(n, objet("erreur", "inconnu"));
            }
        } catch (JSONException | IllegalArgumentException e) { repondre(n, objet("erreur", "demande")); }
    }
    private Request.Builder requete(JSONObject o) throws JSONException {
        Request.Builder q = new Request.Builder().url(o.getString("url")).header("User-Agent", "Aurum (Android)"); // le nom que Nextcloud montre dans sa liste d'appareils
        JSONObject e = o.optJSONObject("entetes");
        if (e != null) for (Iterator<String> i = e.keys(); i.hasNext(); ) { String k = i.next(); if (!"Content-Type".equalsIgnoreCase(k)) q.header(k, e.getString(k)); }
        return q;
    }
    private static JSONObject entetes(Response r) throws JSONException { JSONObject h = new JSONObject(); for (String k : r.headers().names()) h.put(k.toLowerCase(java.util.Locale.ROOT), r.header(k)); return h; }
    private void http(String n, JSONObject o) throws JSONException {
        String m = o.optString("methode", "GET");
        Request.Builder q = requete(o);
        JSONObject e = o.optJSONObject("entetes");
        String sorte = e == null ? null : e.optString("Content-Type", null);
        RequestBody corps = o.has("corps") ? RequestBody.create(o.getString("corps").getBytes(StandardCharsets.UTF_8), sorte == null ? null : MediaType.parse(sorte)) : null;
        q.method(m, corps);
        int delai = o.optInt("delai", 30);
        internet.newBuilder().readTimeout(delai, TimeUnit.SECONDS).writeTimeout(delai, TimeUnit.SECONDS).callTimeout(delai * 3L, TimeUnit.SECONDS).build().newCall(q.build()).enqueue(new Callback() {
            @Override public void onFailure(Call c, IOException x) { repondre(n, objet("erreur", "reseau")); }
            @Override public void onResponse(Call c, Response r) {
                try (Response s = r) {
                    repondre(n, new JSONObject().put("statut", s.code()).put("entetes", entetes(s)).put("corps", new String(s.body().bytes(), StandardCharsets.UTF_8)));
                } catch (IOException | JSONException x) { repondre(n, objet("erreur", "reseau")); }
            }
        });
    }

    // Un fichier entier vers Nextcloud, ou dans l'autre sens, sans jamais le garder en mémoire.
    private void envoyer(String n, JSONObject o) throws JSONException {
        File f;
        try { f = fichier(o.getString("de")); } catch (IOException x) { repondre(n, objet("erreur", "demande")); return; }
        internet.newBuilder().readTimeout(120, TimeUnit.SECONDS).writeTimeout(60, TimeUnit.SECONDS).build().newCall(requete(o).put(RequestBody.create(f, MediaType.parse("application/octet-stream"))).build()).enqueue(new Callback() {
            @Override public void onFailure(Call c, IOException x) { repondre(n, objet("erreur", "reseau")); }
            @Override public void onResponse(Call c, Response r) { try (Response s = r) { repondre(n, new JSONObject().put("statut", s.code()).put("entetes", entetes(s))); } catch (JSONException x) { repondre(n, objet("erreur", "reseau")); } }
        });
    }
    private void recevoir(String n, JSONObject o) throws JSONException {
        File f;
        try { f = fichier(o.getString("vers")); } catch (IOException x) { repondre(n, objet("erreur", "demande")); return; }
        boolean suivre = o.optBoolean("suivre");
        int delai = o.optInt("delai", 60);
        OkHttpClient.Builder b = internet.newBuilder().followRedirects(suivre).readTimeout(delai, TimeUnit.SECONDS);
        if (suivre) b.callTimeout(delai * 2L, TimeUnit.SECONDS); // une page de site : pas plus longtemps
        b.build().newCall(requete(o).build()).enqueue(new Callback() {
            @Override public void onFailure(Call c, IOException x) { repondre(n, objet("erreur", "reseau")); }
            @Override public void onResponse(Call c, Response r) {
                File t = new File(f.getPath() + ".recu" + n); // le fichier n'apparaît que complet
                boolean ecrit = true;
                try (Response s = r) {
                    if (s.code() == 200) {
                        File d = f.getParentFile();
                        if (d != null) d.mkdirs();
                        try (InputStream e = s.body().byteStream(); FileOutputStream w = new FileOutputStream(t)) {
                            byte[] p = new byte[65536];
                            long total = 0;
                            for (int k; (k = e.read(p)) > 0; ) { total += k; if (suivre && total > 5_000_000) throw new IOException(); ecrit = false; w.write(p, 0, k); ecrit = true; }
                            ecrit = false;
                            w.getFD().sync();
                        }
                        if (!t.renameTo(f)) throw new IOException();
                    }
                    repondre(n, new JSONObject().put("statut", s.code()).put("entetes", entetes(s)).put("url", s.request().url().toString()));
                } catch (IOException | JSONException x) { t.delete(); repondre(n, objet("erreur", ecrit ? "reseau" : "place")); }
            }
        });
    }

    // --- Documents : les montrer, les joindre à un mail, en fabriquer ---
    private Uri preter(JSONObject o) { return Partage.adresse(ecran, o.optString("fichier"), o.optString("nom")); }
    private void voir(String n, JSONObject o) {
        Uri u = preter(o);
        try { ecran.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, Partage.sorte(o.optString("fichier"))).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); repondre(n, objet("fait", true)); }
        catch (RuntimeException e) { repondre(n, new JSONObject()); }
    }
    private void mail(String n, JSONObject o) { // un brouillon dans l'appli de mail : rien ne part tout seul
        String a = o.optString("a"), sujet = o.optString("sujet"), corps = o.optString("corps");
        Uri vers = Uri.parse("mailto:" + Uri.encode(a, "@") + "?subject=" + Uri.encode(sujet) + "&body=" + Uri.encode(corps));
        Intent i;
        if (o.has("fichier")) {
            Uri u = preter(o);
            i = new Intent(Intent.ACTION_SEND).setType(Partage.sorte(o.optString("fichier"))).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri("Aurum", u));
            i.setSelector(new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"))); // seulement les applis de mail
        } else i = new Intent(Intent.ACTION_SENDTO, vers);
        if (!a.isEmpty()) i.putExtra(Intent.EXTRA_EMAIL, new String[] { a });
        i.putExtra(Intent.EXTRA_SUBJECT, sujet).putExtra(Intent.EXTRA_TEXT, corps);
        try { ecran.startActivity(i); repondre(n, objet("fait", true)); } catch (RuntimeException e) { repondre(n, new JSONObject()); }
    }
    private void pdf(String n, JSONObject o) throws JSONException {
        try {
            byte[] b = Base64.decode(String.valueOf(lire(o.getString("page"))), Base64.NO_WRAP);
            File vers = fichier(o.getString("vers"));
            Map<String, File> photos = new HashMap<>();
            JSONObject p = o.optJSONObject("photos");
            if (p != null) for (Iterator<String> i = p.keys(); i.hasNext(); ) { String k = i.next(); photos.put(k, fichier(p.getString(k))); }
            fil.post(() -> { try { new Pdf(ecran, new String(b, StandardCharsets.UTF_8), vers, photos, bien -> repondre(n, objet("fait", bien))); } catch (IOException | RuntimeException e) { repondre(n, new JSONObject()); } });
        } catch (IOException e) { repondre(n, new JSONObject()); }
    }

    // --- Secrets : chiffrés par une clé que le téléphone ne laisse jamais sortir ---
    private SecretKey cle(String alias, boolean doigt) throws Exception {
        KeyStore k = KeyStore.getInstance(COFFRE);
        k.load(null);
        SecretKey c = (SecretKey) k.getKey(alias, null);
        if (c != null) return c;
        KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256);
        if (doigt) b.setUserAuthenticationRequired(true).setInvalidatedByBiometricEnrollment(true);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, COFFRE);
        g.init(b.build());
        return g.generateKey();
    }
    private static String b64(byte[] b) { return Base64.encodeToString(b, Base64.NO_WRAP); }
    private void ranger(String nom, Cipher c, String v) throws Exception { prefs.edit().putString(nom, b64(c.getIV()) + "|" + b64(c.doFinal(v.getBytes(StandardCharsets.UTF_8)))).commit(); }
    private static Cipher chiffre() throws Exception { return Cipher.getInstance("AES/GCM/NoPadding"); }
    private GCMParameterSpec iv(String nom) { return new GCMParameterSpec(128, Base64.decode(prefs.getString(nom, "").split("\\|")[0], Base64.NO_WRAP)); }
    private byte[] texte(String nom) { return Base64.decode(prefs.getString(nom, "").split("\\|")[1], Base64.NO_WRAP); }
    @JavascriptInterface public void secretPoser(String nom, String v) {
        try { if (v.isEmpty()) { prefs.edit().remove("s:" + nom).commit(); return; } Cipher c = chiffre(); c.init(Cipher.ENCRYPT_MODE, cle(CLE_SECRETS, false)); ranger("s:" + nom, c, v); }
        catch (Exception e) { prefs.edit().remove("s:" + nom).commit(); }
    }
    @JavascriptInterface public String secretLire(String nom) {
        String n = "s:" + nom;
        if (!prefs.contains(n)) return "";
        try { Cipher c = chiffre(); c.init(Cipher.DECRYPT_MODE, cle(CLE_SECRETS, false), iv(n)); return new String(c.doFinal(texte(n)), StandardCharsets.UTF_8); } catch (Exception e) { return ""; }
    }

    // --- Empreinte : la clé du fichier ne se déchiffre qu'après le doigt (ou le visage, si le téléphone le juge assez sûr) ---
    @JavascriptInterface public boolean empreinteDispo() {
        return Build.VERSION.SDK_INT >= 30 && ecran.getSystemService(BiometricManager.class).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }
    @JavascriptInterface public void empreinteOublier() {
        SharedPreferences.Editor e = prefs.edit();
        for (String k : prefs.getAll().keySet()) if (k.startsWith("e:")) e.remove(k);
        e.commit();
        try { KeyStore k = KeyStore.getInstance(COFFRE); k.load(null); k.deleteEntry(CLE_EMPREINTE); } catch (Exception x) { /* déjà partie */ }
    }
    private void empreinte(String n, JSONObject o, boolean garder) {
        String nom = "e:" + o.optString("nom");
        try {
            if (!empreinteDispo() || (!garder && !prefs.contains(nom))) { repondre(n, new JSONObject()); return; }
            Cipher c = chiffre();
            try { if (garder) c.init(Cipher.ENCRYPT_MODE, cle(CLE_EMPREINTE, true)); else c.init(Cipher.DECRYPT_MODE, cle(CLE_EMPREINTE, true), iv(nom)); }
            catch (KeyPermanentlyInvalidatedException e) { empreinteOublier(); if (!garder) { repondre(n, objet("perdue", true)); return; } c.init(Cipher.ENCRYPT_MODE, cle(CLE_EMPREINTE, true)); }
            new BiometricPrompt.Builder(ecran).setTitle(o.optString("titre", "Aurum")).setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .setNegativeButton(garder ? "Annuler" : "Mot de passe", ecran.getMainExecutor(), (d, w) -> repondre(n, new JSONObject())).build()
                .authenticate(new BiometricPrompt.CryptoObject(c), new CancellationSignal(), ecran.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationError(int code, CharSequence m) { repondre(n, new JSONObject()); }
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                        try {
                            Cipher k = r.getCryptoObject().getCipher();
                            if (garder) { ranger(nom, k, o.getString("valeur")); repondre(n, objet("fait", true)); }
                            else repondre(n, objet("valeur", new String(k.doFinal(texte(nom)), StandardCharsets.UTF_8)));
                        } catch (Exception e) { repondre(n, new JSONObject()); }
                    }
                });
        } catch (Exception e) { repondre(n, new JSONObject()); }
    }
}
