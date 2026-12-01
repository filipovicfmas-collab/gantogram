package app.gantogram;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Okida se u zakazano vrijeme: prikazuje obavještenje i zakazuje sljedeće. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Scheduler.fire(context);
    }
}
