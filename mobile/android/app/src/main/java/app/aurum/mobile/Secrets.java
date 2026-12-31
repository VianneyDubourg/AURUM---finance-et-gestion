package app.aurum.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** De petits textes chiffrés par une clé que le téléphone ne laisse jamais sortir. */
final class Secrets {
    static final String COFFRE = "AndroidKeyStore";
    private static final String CLE = "aurum-secrets";
    private Secrets() { }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("coffre", Context.MODE_PRIVATE); }
    static synchronized SecretKey cle(String alias, boolean doigt) throws Exception {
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
    static Cipher chiffre() throws Exception { return Cipher.getInstance("AES/GCM/NoPadding"); }
    private static String b64(byte[] b) { return Base64.encodeToString(b, Base64.NO_WRAP); }
    static void ranger(SharedPreferences p, String nom, Cipher c, String v) throws Exception { p.edit().putString(nom, b64(c.getIV()) + "|" + b64(c.doFinal(v.getBytes(StandardCharsets.UTF_8)))).commit(); }
    static GCMParameterSpec iv(SharedPreferences p, String nom) { return new GCMParameterSpec(128, Base64.decode(p.getString(nom, "").split("\\|")[0], Base64.NO_WRAP)); }
    static byte[] texte(SharedPreferences p, String nom) { return Base64.decode(p.getString(nom, "").split("\\|")[1], Base64.NO_WRAP); }
    static void poser(Context x, String nom, String v) {
        SharedPreferences p = prefs(x);
        try { if (v.isEmpty()) { p.edit().remove("s:" + nom).commit(); return; } Cipher c = chiffre(); c.init(Cipher.ENCRYPT_MODE, cle(CLE, false)); ranger(p, "s:" + nom, c, v); }
        catch (Exception e) { p.edit().remove("s:" + nom).commit(); }
    }
    static String lire(Context x, String nom) {
        SharedPreferences p = prefs(x);
        String n = "s:" + nom;
        if (!p.contains(n)) return "";
        try { Cipher c = chiffre(); c.init(Cipher.DECRYPT_MODE, cle(CLE, false), iv(p, n)); return new String(c.doFinal(texte(p, n)), StandardCharsets.UTF_8); } catch (Exception e) { return ""; }
    }
}
