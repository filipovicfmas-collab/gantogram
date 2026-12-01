package app.gantogram;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Raspored obavještenja. Čuva cijeli plan, a kod Androida drži zakazan samo SLJEDEĆI alarm;
 * kad on okine, prikažu se dospjela obavještenja i zakaže se sljedeći (lanac).
 */
final class Scheduler {
    /** Obavještenja propuštena duže od ovoga (npr. telefon bio ugašen) se ne prikazuju naknadno. */
    private static final long LATE_LIMIT_MS = 36L * 3600 * 1000;

    private Scheduler() {
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("gantogram", Context.MODE_PRIVATE);
    }

    static synchronized void setPlan(Context c, String json) {
        prefs(c).edit()
                .putString("plan", json)
                .putLong("shownUntil", System.currentTimeMillis())
                .commit();
        scheduleNext(c);
    }

    private static JSONArray plan(Context c) {
        try {
            return new JSONArray(prefs(c).getString("plan", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static synchronized void scheduleNext(Context c) {
        long shown = prefs(c).getLong("shownUntil", 0);
        long next = Long.MAX_VALUE;
        JSONArray a = plan(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at");
            if (at > shown && at < next) next = at;
        }

        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, new Intent(c, AlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (next == Long.MAX_VALUE) return;

        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
        }
    }

    /** Alarm je okinuo: prikaži sva dospjela obavještenja i zakaži sljedeće. */
    static synchronized void fire(Context c) {
        long now = System.currentTimeMillis();
        long shown = prefs(c).getLong("shownUntil", 0);
        long until = now + 60_000;
        JSONArray a = plan(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at");
            if (at > shown && at <= until && now - at < LATE_LIMIT_MS) {
                String title = o.optString("title");
                Notifier.show(c, (int) (at / 60_000) ^ title.hashCode(), title, o.optString("body"));
            }
        }
        prefs(c).edit().putLong("shownUntil", Math.max(shown, until)).commit();
        scheduleNext(c);
    }
}
