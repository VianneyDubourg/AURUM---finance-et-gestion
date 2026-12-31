package app.aurum.mobile;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Les notifications prévues d'avance par la page. Le plan est chiffré ; un seul réveil est posé, pour la prochaine. L'heure suit le pays où se trouve le téléphone. */
public final class Alertes extends BroadcastReceiver {
    private static final String PLAN = "alertes", SONNER = "app.aurum.mobile.SONNER";
    private static final String[][] CANAUX = { { "rappels", "Rappels" }, { "loyers", "Loyers" }, { "biens", "Baux et diagnostics" }, { "comptes", "Soldes à mettre à jour" }, { "projets", "Projets" }, { "envoi", "Envois en attente" } };

    @Override public void onReceive(Context c, Intent i) { // sonnerie, téléphone redémarré, appli mise à jour, heure ou pays changés
        PendingResult fin = goAsync();
        new Thread(() -> { try { passer(c.getApplicationContext()); } finally { fin.finish(); } }).start();
    }
    /** Remplace tout ce qui était prévu, après avoir montré ce qui aurait déjà dû l'être. Vide : plus rien, même à l'écran. */
    static synchronized void planifier(Context c, String plan) {
        boolean vide = "[]".equals(plan);
        if (vide) c.getSystemService(NotificationManager.class).cancelAll(); else passer(c);
        Secrets.poser(c, PLAN, vide ? "" : plan);
        reveiller(c, lire(c));
    }
    static synchronized void oter(Context c, String id) {
        JSONArray l = lire(c), reste = new JSONArray();
        for (int n = 0; n < l.length(); n++) { JSONObject o = l.optJSONObject(n); if (o != null && !id.equals(o.optString("id"))) reste.put(o); }
        c.getSystemService(NotificationManager.class).cancel(id, 1);
        if (reste.length() == l.length()) return;
        Secrets.poser(c, PLAN, reste.length() == 0 ? "" : reste.toString());
        reveiller(c, reste);
    }
    static synchronized void passer(Context c) {
        JSONArray l = lire(c), reste = new JSONArray();
        long ici = System.currentTimeMillis();
        List<JSONObject> dues = new ArrayList<>(); Map<String, String> jours = new HashMap<>(); // téléphone éteint longtemps : le dernier jour de chaque sorte suffit, à toutes ses heures. Le reste se voit dans Aurum
        for (int n = 0; n < l.length(); n++) { JSONObject o = l.optJSONObject(n); if (o == null) continue; if (quand(o) > ici) reste.put(o); else { dues.add(o); String s = o.optString("sorte"), j = jours.get(s); if (j == null || o.optString("jour").compareTo(j) > 0) jours.put(s, o.optString("jour")); } }
        for (JSONObject o : dues) if (!o.has("jour") || o.optString("jour").equals(jours.get(o.optString("sorte")))) montrer(c, o);
        if (reste.length() != l.length()) Secrets.poser(c, PLAN, reste.length() == 0 ? "" : reste.toString());
        reveiller(c, reste);
    }
    private static JSONArray lire(Context c) { try { String t = Secrets.lire(c, PLAN); return t.isEmpty() ? new JSONArray() : new JSONArray(t); } catch (JSONException e) { return new JSONArray(); } }
    private static long quand(JSONObject o) {
        if (o.has("ms")) return o.optLong("ms");
        try { return LocalDate.parse(o.optString("jour")).atTime(LocalTime.parse(o.optString("heure"))).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); } catch (RuntimeException e) { return Long.MAX_VALUE; }
    }
    private static void reveiller(Context c, JSONArray l) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Alertes.class).setAction(SONNER), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long m = Long.MAX_VALUE;
        for (int n = 0; n < l.length(); n++) { JSONObject o = l.optJSONObject(n); if (o != null) m = Math.min(m, quand(o)); }
        if (m == Long.MAX_VALUE) a.cancel(p); else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, m, p); // Android choisit le bon moment, parfois un peu plus tard : pas besoin d'une permission de plus
    }
    static boolean permis(Context c) { return (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) && c.getSystemService(NotificationManager.class).areNotificationsEnabled(); }
    static void canaux(Context c) { for (String[] x : CANAUX) c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(x[0], x[1], NotificationManager.IMPORTANCE_DEFAULT)); }
    private static Notification.Builder base(Context c, String sorte) { return new Notification.Builder(c, sorte).setSmallIcon(R.drawable.cloche).setColor(0xff1f63e0); }
    private static void montrer(Context c, JSONObject o) {
        if (!permis(c)) return;
        canaux(c);
        String id = o.optString("id"), sorte = o.optString("sorte"), texte = o.optString("texte");
        Intent i = new Intent(c, Ecran.class).setAction("app.aurum.mobile.OUVRIR." + id).putExtra("ou", o.optString("ou")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent p = PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = base(c, sorte).setContentTitle(o.optString("titre")).setContentText(texte.replace("\n", ", ")).setStyle(new Notification.BigTextStyle().bigText(texte)).setContentIntent(p).setAutoCancel(true).setWhen(quand(o)).setShowWhen(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(base(c, sorte).setContentTitle("Aurum").setContentText("Il y a quelque chose à voir.").build()).build(); // écran verrouillé : rien de précis, si Android cache le contenu sensible
        try { c.getSystemService(NotificationManager.class).notify(id, 1, n); } catch (RuntimeException e) { /* une notification perdue ne doit pas arrêter les suivantes */ }
    }
}
