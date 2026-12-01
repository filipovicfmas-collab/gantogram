package app.gantogram;

import android.app.NotificationManager;
import android.content.Context;
import android.webkit.JavascriptInterface;

/** Funkcije koje web dio poziva preko window.Android. */
public class Bridge {
    private final MainActivity activity;
    private final Context app;

    Bridge(MainActivity activity) {
        this.activity = activity;
        this.app = activity.getApplicationContext();
    }

    /** Sačuvani podaci aplikacije (gantogram, urađeni zadaci, podešavanja) kao JSON. */
    @JavascriptInterface
    public String load() {
        return Scheduler.prefs(app).getString("state", "");
    }

    @JavascriptInterface
    public void save(String json) {
        Scheduler.prefs(app).edit().putString("state", json).apply();
    }

    /** Novi raspored obavještenja: JSON niz [{at: ms, title, body}]. */
    @JavascriptInterface
    public void setPlan(String json) {
        Scheduler.setPlan(app, json);
    }

    @JavascriptInterface
    public void test(String title, String body) {
        Notifier.show(app, 1, title, body);
    }

    @JavascriptInterface
    public boolean notificationsEnabled() {
        return app.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    @JavascriptInterface
    public void enableNotifications() {
        activity.requestNotificationsFromUser();
    }
}
