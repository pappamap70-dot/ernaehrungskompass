package io.github.pappamap70dot.ernaehrungskompass;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.widget.RemoteViews;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;

public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) zeige(c, m, id); Erinnerung.planen(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { zeige(c, m, id); }

    static void alle(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Widget.class))) zeige(c, m, id);
    }

    private static void zeige(Context c, AppWidgetManager m, int id) {
        RemoteViews v;
        if (Build.VERSION.SDK_INT >= 31) v = new RemoteViews(Map.of(new SizeF(110, 100), bauen(c, false), new SizeF(240, 100), bauen(c, true)));
        else v = bauen(c, m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250) >= 240);
        m.updateAppWidget(id, v);
    }

    private static RemoteViews bauen(Context c, boolean breit) {
        RemoteViews v = new RemoteViews(c.getPackageName(), breit ? R.layout.widget_breit : R.layout.widget_klein);
        int ml = Stand.getrunken(c), ziel = Stand.ziel(c);
        v.setInt(R.id.wasser, "setImageLevel", ziel > 0 ? (int) Math.min(10000, 10000L * ml / ziel) : 0);
        v.setTextViewText(R.id.stand, breit ? Stand.text(c) : Stand.liter(ml));
        v.setTextViewText(R.id.hinweis, hinweis(c, breit, ziel));
        v.setViewVisibility(R.id.weg, ml > 0 ? android.view.View.VISIBLE : breit ? android.view.View.INVISIBLE : android.view.View.GONE);
        v.setOnClickPendingIntent(R.id.oeffnen, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
        v.setOnClickPendingIntent(R.id.glas, Empfaenger.eintragen(c, 200));
        v.setOnClickPendingIntent(R.id.weg, Empfaenger.eintragen(c, 0));
        if (breit) { v.setOnClickPendingIntent(R.id.becher, Empfaenger.eintragen(c, 300)); v.setOnClickPendingIntent(R.id.flasche, Empfaenger.eintragen(c, 500)); }
        return v;
    }

    private static String hinweis(Context c, boolean breit, int ziel) {
        if (ziel == 0) return breit ? "Trinkziel in der App festlegen" : "getrunken";
        if (Stand.erreicht(c)) return "Ziel erreicht!";
        if (!breit) return "von " + Stand.liter(ziel);
        LocalDateTime jetzt = LocalDateTime.now(), n = Stand.naechste(c, jetzt);
        if (n == null) return "Heute getrunken";
        boolean heute = n.toLocalDate().equals(jetzt.toLocalDate());
        return "Nächste Erinnerung " + n.format(DateTimeFormatter.ofPattern(heute ? "HH:mm" : "EE HH:mm", Locale.GERMANY));
    }
}
