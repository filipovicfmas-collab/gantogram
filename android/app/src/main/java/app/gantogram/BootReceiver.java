package app.gantogram;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Poslije restarta telefona, ažuriranja aplikacije ili promjene vremena ponovo zakaži alarm. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Scheduler.scheduleNext(context);
    }
}
