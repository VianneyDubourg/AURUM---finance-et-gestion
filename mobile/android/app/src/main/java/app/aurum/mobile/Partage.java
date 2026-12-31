package app.aurum.mobile;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.Locale;

/** Prête un seul document à une autre appli, le temps de l'ouvrir ou de l'envoyer. Rien n'est ouvert à tous : Android vérifie la permission donnée pour ce fichier-là. */
public final class Partage extends ContentProvider {
    static final String LIRE = "documents", PHOTO = "import"; // le seul dossier où l'appareil photo peut écrire
    static File racine(Context c) { return new File(c.getFilesDir(), "aurum"); }
    static Uri adresse(Context c, String chemin, String nom) { // chemin commence par /documents/ ou /import/
        Uri.Builder b = new Uri.Builder().scheme("content").authority(c.getPackageName() + ".partage");
        for (String x : chemin.split("/")) if (!x.isEmpty()) b.appendPath(x);
        if (nom != null && !nom.isEmpty()) b.appendQueryParameter("nom", nom);
        return b.build();
    }
    private File fichier(Uri u, String dossier) throws FileNotFoundException {
        try {
            File d = new File(racine(getContext()), dossier).getCanonicalFile(), f = new File(racine(getContext()), String.valueOf(u.getPath())).getCanonicalFile();
            if (f.getPath().startsWith(d.getPath() + File.separator)) return f;
        } catch (IOException e) { /* refusé */ }
        throw new FileNotFoundException("refusé");
    }
    private static String dossier(Uri u) { return !u.getPathSegments().isEmpty() && PHOTO.equals(u.getPathSegments().get(0)) ? PHOTO : LIRE; }
    static String sorte(String nom) { int p = nom.lastIndexOf('.'); String t = p < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(nom.substring(p + 1).toLowerCase(Locale.ROOT)); return t == null ? "application/octet-stream" : t; }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return sorte(String.valueOf(u.getLastPathSegment())); }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if ("r".equals(mode)) return ParcelFileDescriptor.open(fichier(u, dossier(u)), ParcelFileDescriptor.MODE_READ_ONLY);
        return ParcelFileDescriptor.open(fichier(u, PHOTO), ParcelFileDescriptor.parseMode(mode));
    }
    @Override public Cursor query(Uri u, String[] colonnes, String s, String[] a, String o) {
        String nom = u.getQueryParameter("nom");
        long taille = 0;
        try { taille = fichier(u, dossier(u)).length(); } catch (FileNotFoundException e) { return null; }
        String[] c = colonnes == null ? new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : colonnes;
        Object[] v = new Object[c.length];
        for (int i = 0; i < c.length; i++) v[i] = OpenableColumns.DISPLAY_NAME.equals(c[i]) ? nom == null ? u.getLastPathSegment() : nom : OpenableColumns.SIZE.equals(c[i]) ? (Object) taille : null;
        MatrixCursor r = new MatrixCursor(c, 1);
        r.addRow(v);
        return r;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
