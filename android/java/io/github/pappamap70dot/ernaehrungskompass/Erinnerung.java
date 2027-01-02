package io.github.pappamap70dot.ernaehrungskompass;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

/** Stellt immer nur den nächsten Alarm. Nach jedem Alarm, Neustart und jeder Änderung wird neu geplant. */
final class Erinnerung {
    private static final String KANAL = "trinken";
    private static final int NR = 1;

    static void planen(Context c) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        LocalDateTime n = Stand.naechste(c, LocalDateTime.now());
        PendingIntent p = Empfaenger.alarm(c, Empfaenger.ALARM);
        if (n == null) a.cancel(p); else stelle(a, millis(n), p);
        // Kurz nach Mitternacht beginnt das Widget wieder bei null.
        a.set(AlarmManager.RTC, millis(LocalDate.now().plusDays(1).atStartOfDay().plusSeconds(5)), Empfaenger.alarm(c, Empfaenger.NEUER_TAG));
    }
    static void probe(Context c) { stelle(c.getSystemService(AlarmManager.class), System.currentTimeMillis() + 60000, Empfaenger.alarm(c, Empfaenger.PROBE)); }

    private static long millis(LocalDateTime t) { return t.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); }
    private static void stelle(AlarmManager a, long zeit, PendingIntent p) {
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, zeit, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, zeit, p);
    }

    static void kanal(Context c) {
        NotificationChannel k = new NotificationChannel(KANAL, "Trink-Erinnerungen", NotificationManager.IMPORTANCE_HIGH);
        k.setDescription("Erinnert dich zu deinen Uhrzeiten ans Trinken");
        c.getSystemService(NotificationManager.class).createNotificationChannel(k);
    }
    static boolean darfMelden(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel k = m.getNotificationChannel(KANAL);
        return m.areNotificationsEnabled() && (k == null || k.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }
    static void zeige(Context c) {
        kanal(c);
        Notification.Builder b = new Notification.Builder(c, KANAL).setSmallIcon(R.drawable.tropfen).setColor(c.getColor(R.color.akzent))
            .setContentTitle("Zeit für ein Glas Wasser").setContentText("Heute getrunken: " + Stand.text(c))
            .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setTimeoutAfter(2 * 3600_000L)
            .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
        String[] namen = { "+ Glas", "+ Becher", "+ Flasche" }; int[] ml = { 200, 300, 500 };
        for (int i = 0; i < 3; i++) b.addAction(new Notification.Action.Builder(null, namen[i], Empfaenger.eintragen(c, ml[i])).build());
        c.getSystemService(NotificationManager.class).notify(NR, b.build());
    }
    static void weg(Context c) { c.getSystemService(NotificationManager.class).cancel(NR); }
}
