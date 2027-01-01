package app.aurum.mobile;

import android.app.Dialog;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import org.json.JSONObject;
import org.json.JSONTokener;

/**
 * Ouvre une annonce à la demande de l'utilisateur et lit ce qu'elle montre. Cette page n'a aucun lien avec Aurum : pas de pont, pas de fichiers.
 * Si le site demande une vérification, l'utilisateur y répond lui-même : Aurum ne la contourne jamais.
 */
final class Annonce {
    private final Pont pont;
    private final String demande, script;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final Dialog d;
    private final WebView v;
    private final TextView dit;
    private final Button lire;
    private final long debut = System.currentTimeMillis();
    private String dernier = "";
    private int suite;
    private boolean fini, panne;

    Annonce(Ecran e, Pont pont, String demande, String url, String script) {
        this.pont = pont;
        this.demande = demande;
        this.script = script;
        d = new Dialog(e, android.R.style.Theme_Material_Light_NoActionBar);
        int m = Math.round(16 * e.getResources().getDisplayMetrics().density);
        LinearLayout tout = new LinearLayout(e), barre = new LinearLayout(e);
        tout.setOrientation(LinearLayout.VERTICAL);
        tout.setFitsSystemWindows(true);
        tout.setBackgroundColor(0xfff3f6fb);
        barre.setGravity(Gravity.CENTER_VERTICAL);
        barre.setPadding(m, m / 2, m / 2, m / 2);
        dit = new TextView(e);
        dit.setText("Je lis l’annonce…");
        dit.setTextSize(16);
        dit.setTextColor(0xff0e1a2f);
        lire = bouton(e, "Lire", () -> finir(dernier));
        lire.setVisibility(View.GONE);
        barre.addView(dit, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        barre.addView(lire);
        barre.addView(bouton(e, "Annuler", () -> finir("")));
        v = new WebView(e);
        WebSettings r = v.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true); // beaucoup de sites ne s'affichent pas sans
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        r.setGeolocationEnabled(false);
        v.setWebChromeClient(new WebChromeClient() { @Override public void onPermissionRequest(PermissionRequest q) { q.deny(); } });
        v.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest q) { return !"https".equals(q.getUrl().getScheme()); } // jamais une autre appli
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest q) { String s = q.getUrl().getScheme(), h = q.getUrl().getHost(); return "data".equals(s) || "blob".equals(s) || ("https".equals(s) && dehors(h)) ? null : new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0])); } // rien ne touche le réseau de la maison
            @Override public void onReceivedError(WebView w, WebResourceRequest q, WebResourceError x) { if (q.isForMainFrame()) panne = true; }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail x) { finir(dernier); return true; }
        });
        tout.addView(barre);
        tout.addView(v, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        d.setContentView(tout);
        d.setOnCancelListener(x -> finir(""));
        d.show();
        v.loadUrl(url);
        fil.postDelayed(this::voir, 900);
        fil.postDelayed(() -> lire.setVisibility(View.VISIBLE), 20_000);
        fil.postDelayed(() -> finir(dernier), 200_000); // même si la page ne répond plus
    }
    private Button bouton(Ecran e, String t, Runnable f) { Button b = new Button(e, null, android.R.attr.borderlessButtonStyle); b.setText(t); b.setAllCaps(false); b.setTextSize(16); b.setTextColor(0xff1f63e0); b.setOnClickListener(x -> f.run()); return b; }

    private static boolean dehors(String h) { return h != null && h.matches("(?i).*\\.[a-z]{2,}") && !h.matches("(?i)(.*\\.)?(local|localhost|lan|internal|home|arpa)"); }
    private void voir() {
        if (fini) return;
        if (panne) { finir(""); return; }
        v.evaluateJavascript(script, x -> {
            if (fini) return;
            boolean pret = false;
            try { Object o = new JSONTokener(x).nextValue(); if (o instanceof String && !((String) o).isEmpty()) { pret = new JSONObject((String) o).optBoolean("pret"); dernier = (String) o; } } catch (org.json.JSONException e) { /* page en train de changer */ }
            suite = pret ? suite + 1 : 0;
            if (suite >= 3) { finir(dernier); return; }
            long t = System.currentTimeMillis() - debut;
            if (t > 6000 && !pret) { dit.setText("Si le site demande une vérification, réponds-y."); lire.setVisibility(View.VISIBLE); }
            if (t > 180_000) { finir(dernier); return; }
            fil.postDelayed(this::voir, 700);
        });
    }
    void finir(String page) {
        if (fini) return;
        fini = true;
        fil.removeCallbacksAndMessages(null);
        try { d.dismiss(); } catch (RuntimeException e) { /* l'écran n'est plus là */ }
        v.stopLoading();
        ((ViewGroup) v.getParent()).removeView(v);
        v.destroy();
        pont.repondre(demande, panne && page.isEmpty() ? Pont.objet("erreur", "reseau") : Pont.objet("page", page));
    }
}
