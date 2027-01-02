package io.github.pappamap70dot.ernaehrungskompass;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.time.LocalDate;

public class Empfaenger extends BroadcastReceiver {
    static final String ALARM = "alarm", PROBE = "probe", NEUER_TAG = "neuer_tag", TRINKEN = "trinken";

    static PendingIntent alarm(Context c, String was) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Empfaenger.class).setAction(was), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
    /** ml = 0 nimmt das letzte Getränk zurück. */
    static PendingIntent eintragen(Context c, int ml) {
        return PendingIntent.getBroadcast(c, 1000 + ml, new Intent(c, Empfaenger.class).setAction(TRINKEN).putExtra("ml", ml), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @Override public void onReceive(Context c, Intent i) {
        String was = String.valueOf(i.getAction());
        switch (was) {
            case TRINKEN:
                Stand.schritt(c, i.getIntExtra("ml", 0));
                Erinnerung.weg(c);
                MainActivity.abgleichen();
                break;
            case ALARM:
                if (Stand.aktiv(c) && Stand.erlaubt(c, LocalDate.now()) && !Stand.erreicht(c)) Erinnerung.zeige(c);
                break;
            case PROBE: Erinnerung.zeige(c); break;
            default: break; // Neustart, Update, Uhr umgestellt, neuer Tag: unten neu planen
        }
        Erinnerung.planen(c);
        Widget.alle(c);
    }
}
