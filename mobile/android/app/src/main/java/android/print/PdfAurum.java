package android.print;

import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;

/** Écrit une page dans un fichier PDF sans ouvrir la fenêtre d'impression. Android ne laisse créer ces deux réponses que depuis ce paquet. */
public final class PdfAurum {
    public interface Fin { void fini(boolean bien); }
    private PdfAurum() {}
    public static void ecrire(PrintDocumentAdapter a, ParcelFileDescriptor vers, Fin fin) {
        PrintAttributes q = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).setResolution(new PrintAttributes.Resolution("pdf", "pdf", 600, 600)).setColorMode(PrintAttributes.COLOR_MODE_COLOR).setMinMargins(PrintAttributes.Margins.NO_MARGINS).build();
        a.onStart();
        a.onLayout(null, q, new CancellationSignal(), new PrintDocumentAdapter.LayoutResultCallback() {
            @Override public void onLayoutFinished(PrintDocumentInfo i, boolean change) {
                a.onWrite(new PageRange[] { PageRange.ALL_PAGES }, vers, new CancellationSignal(), new PrintDocumentAdapter.WriteResultCallback() {
                    @Override public void onWriteFinished(PageRange[] p) { a.onFinish(); fin.fini(p != null && p.length > 0); }
                    @Override public void onWriteFailed(CharSequence e) { fin.fini(false); }
                    @Override public void onWriteCancelled() { fin.fini(false); }
                });
            }
            @Override public void onLayoutFailed(CharSequence e) { fin.fini(false); }
            @Override public void onLayoutCancelled() { fin.fini(false); }
        }, null);
    }
}
