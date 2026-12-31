package app.aurum.mobile;

import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.print.PdfAurum;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Map;

/** Fabrique un PDF dans une page à part : aucun script, aucun Internet, et seulement les photos prévues. */
final class Pdf {
    private static final String ICI = "https://aurum.local/";
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final PdfAurum.Fin fin;
    private final ParcelFileDescriptor vers;
    private WebView page;
    private boolean lancee, finie;

    Pdf(Ecran e, String html, File sortie, Map<String, File> photos, PdfAurum.Fin f) throws IOException {
        fin = f;
        vers = ParcelFileDescriptor.open(sortie, ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE | ParcelFileDescriptor.MODE_READ_WRITE);
        page = new WebView(e);
        WebSettings r = page.getSettings();
        r.setJavaScriptEnabled(false);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setTextZoom(100); // le PDF ne dépend pas de la taille du texte choisie sur le téléphone
        page.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                String u = q.getUrl().toString();
                if (u.startsWith("data:")) return null;
                File p = u.startsWith(ICI + "photo/") ? photos.get(q.getUrl().getLastPathSegment()) : null;
                try { if (p != null) return new WebResourceResponse("image/jpeg", null, new FileInputStream(p)); } catch (IOException x) { /* absente */ }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return true; }
            @Override public void onPageFinished(WebView v, String u) { if (lancee) return; lancee = true; fil.postDelayed(() -> imprimer(), 150); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { finir(false); return true; }
        });
        fil.postDelayed(() -> finir(false), 90_000);
        page.loadDataWithBaseURL(ICI, html, "text/html", "utf-8", null);
    }
    private void imprimer() {
        if (finie) return;
        try { PdfAurum.ecrire(page.createPrintDocumentAdapter("Aurum"), vers, this::finir); } catch (RuntimeException | LinkageError e) { finir(false); }
    }
    private void finir(boolean bien) {
        if (Looper.myLooper() != Looper.getMainLooper()) { fil.post(() -> finir(bien)); return; }
        if (finie) return;
        finie = true;
        fil.removeCallbacksAndMessages(null);
        try { vers.close(); } catch (IOException e) { /* déjà fermé */ }
        WebView p = page;
        page = null;
        fil.post(p::destroy);
        fin.fini(bien);
    }
}
