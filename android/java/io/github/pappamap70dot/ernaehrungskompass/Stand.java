package io.github.pappamap70dot.ernaehrungskompass;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.NumberFormat;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Gemeinsamer Stand von App, Widget und Erinnerung. Die Web-App bleibt die Hauptquelle: Sie meldet die heutige Trinkliste.
 * Widget und Benachrichtigung hängen nur Schritte an ("offen"), die die Web-App beim nächsten Öffnen übernimmt.
 * Ein Schritt mit ml > 0 fügt ein Getränk hinzu, ml = 0 nimmt das letzte zurück.
 */
final class Stand {
    static final int MAX = 60;
    private static final Object SPERRE = new Object();

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("stand", Context.MODE_PRIVATE); }
    private static JSONObject web(Context c) { try { return new JSONObject(p(c).getString("web", "{}")); } catch (JSONException e) { return new JSONObject(); } }
    private static JSONArray schritte(Context c) { try { return new JSONArray(p(c).getString("offen", "[]")); } catch (JSONException e) { return new JSONArray(); } }

    static String offen(Context c) { synchronized (SPERRE) { return schritte(c).toString(); } }

    /** Neuer Stand aus der Web-App. Die ersten n offenen Schritte sind dort schon gespeichert. */
    static void vonWeb(Context c, String json, int n) throws JSONException {
        synchronized (SPERRE) {
            JSONObject neu = new JSONObject(json);
            JSONArray alt = schritte(c), rest = new JSONArray();
            for (int i = Math.max(0, n); i < alt.length(); i++) rest.put(alt.get(i));
            p(c).edit().putString("web", neu.toString()).putString("offen", rest.toString()).commit();
        }
    }

    static boolean schritt(Context c, int ml) {
        synchronized (SPERRE) {
            int anzahl = liste(c).size();
            if (ml > 0 ? anzahl >= MAX : anzahl == 0) return false;
            try {
                JSONArray a = schritte(c);
                a.put(new JSONObject().put("tag", LocalDate.now().toString()).put("ml", ml));
                return p(c).edit().putString("offen", a.toString()).commit();
            } catch (JSONException e) { return false; }
        }
    }

    static List<Integer> liste(Context c) {
        synchronized (SPERRE) {
            String heute = LocalDate.now().toString();
            List<Integer> l = new ArrayList<>();
            JSONObject w = web(c);
            JSONArray b = w.optJSONArray("liste"), a = schritte(c);
            if (b != null && heute.equals(w.optString("tag"))) for (int i = 0; i < b.length(); i++) l.add(b.optInt(i));
            for (int i = 0; i < a.length(); i++) {
                JSONObject s = a.optJSONObject(i);
                if (s == null || !heute.equals(s.optString("tag"))) continue;
                int ml = s.optInt("ml");
                if (ml > 0) l.add(ml); else if (!l.isEmpty()) l.remove(l.size() - 1);
            }
            return l;
        }
    }

    static int getrunken(Context c) { int s = 0; for (int ml : liste(c)) s += ml; return s; }
    static int ziel(Context c) { return web(c).optInt("ziel", 0); }
    static boolean erreicht(Context c) { int z = ziel(c); return z > 0 && getrunken(c) >= z; }
    static boolean aktiv(Context c) { return web(c).optBoolean("aktiv", false); }
    static boolean werktags(Context c) { return web(c).optBoolean("werktags", false); }

    /** Nächste Erinnerung nach dem angegebenen Zeitpunkt, oder null. */
    static LocalDateTime naechste(Context c, LocalDateTime ab) {
        if (!aktiv(c)) return null;
        JSONArray z = web(c).optJSONArray("zeiten");
        if (z == null) return null;
        for (int t = 0; t <= 7; t++) {
            LocalDate tag = ab.toLocalDate().plusDays(t);
            if (!erlaubt(c, tag)) continue;
            LocalDateTime beste = null;
            for (int i = 0; i < z.length(); i++) {
                try {
                    LocalDateTime x = tag.atTime(LocalTime.parse(z.optString(i)));
                    if (x.isAfter(ab) && (beste == null || x.isBefore(beste))) beste = x;
                } catch (java.time.DateTimeException e) { /* ungültige Uhrzeit überspringen */ }
            }
            if (beste != null) return beste;
        }
        return null;
    }
    static boolean erlaubt(Context c, LocalDate tag) {
        return !werktags(c) || (tag.getDayOfWeek() != DayOfWeek.SATURDAY && tag.getDayOfWeek() != DayOfWeek.SUNDAY);
    }

    static String liter(int ml) {
        NumberFormat f = NumberFormat.getInstance(Locale.GERMANY);
        f.setMinimumFractionDigits(1); f.setMaximumFractionDigits(2);
        return f.format(ml / 1000.0) + " l";
    }
    static String text(Context c) { int z = ziel(c); return liter(getrunken(c)) + (z > 0 ? " von " + liter(z) : ""); }
}
