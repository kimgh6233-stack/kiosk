package com.dongchimi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/**
 * 정해진 시간에 교통 알림을 받는 곳입니다.
 *
 * 평일 06:35 버스, 평일 06:55 지하철, 일요일 12:20 버스에 울립니다.
 * 열쇠가 있으면 실시간 도착을 조회해서 알리고,
 * 열쇠가 없으면 타는 곳·방향 안내만 알립니다. 시간을 지어내지 않습니다.
 *
 * AndroidManifest.xml에 아래를 넣어 주세요.
 *   <receiver android:name=".TransitReceiver" android:exported="false" />
 * 딸기 말풍선·음성으로도 알리고 싶으면 notify() 대신
 * OverlayService의 say()를 부르는 쪽으로 바꿔 주세요.
 */
public class TransitReceiver extends BroadcastReceiver {

    private static final String CHANNEL_ID = "dongchimi_transit";

    @Override
    public void onReceive(final Context ctx, Intent intent) {
        try { onReceiveInner(ctx, intent); }
        catch (Throwable t) {
            OverlayService.recordCrash(ctx, "transit-receiver", t);
        }
    }

    private void onReceiveInner(final Context ctx, Intent intent) {
        // 다음 알림을 먼저 걸어 둡니다. 한 번 울리고 끝나지 않게요.
        try { TransitAlert.scheduleAll(ctx); }
        catch (Throwable t) {
            OverlayService.recordCrash(ctx, "transit-schedule", t);
        }

        final PendingResult pending = goAsync();
        TransitAlert.Callback callback = new TransitAlert.Callback() {
            @Override
            public void onMessage(String message) {
                try {
                    showNotification(ctx, message);
                } finally {
                    pending.finish();
                }
            }
        };
        // 버스 알림은 버스만, 지하철 알림은 잠실 방향 지하철만 알려 줍니다.
        String kind = intent == null ? null : intent.getStringExtra("kind");
        if ("subway".equals(kind)) {
            TransitAlert.askSubway(ctx, TransitAlert.DIR_JAMSIL, callback);
        } else {
            TransitAlert.askBus(ctx, callback);
        }
    }

    private void showNotification(Context ctx, String message) {
        NotificationManager nm = (NotificationManager)
                ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "교통 알림", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("버스와 지하철 도착을 알려 드려요.");
            nm.createNotificationChannel(channel);
        }
        Intent open = new Intent(ctx, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(ctx, 10, open, flags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(ctx, CHANNEL_ID)
                : new Notification.Builder(ctx);
        Notification notification = builder
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("동치미 교통 알림")
                .setContentText(message)
                .setStyle(new Notification.BigTextStyle().bigText(message))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        nm.notify(5627, notification);
    }
}
