package com.dongchimi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;

/** 업데이트·다시 부르기 같은 한 번짜리 알림. */
final class Notices {
    private Notices() {
    }

    static void notify(Context c, int id, String title, String text, PendingIntent tap) {
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm == null) return;
            nm.createNotificationChannel(new NotificationChannel("dongchimi_update", "동치미 업데이트", NotificationManager.IMPORTANCE_DEFAULT));
            nm.notify(id, new Notification.Builder(c, "dongchimi_update")
                    .setContentTitle(title)
                    .setContentText(text)
                    .setSmallIcon(R.drawable.ic_stat)
                    .setContentIntent(tap)
                    .setAutoCancel(true)
                    .build());
        } catch (Exception ignored) {
        }
    }
}
