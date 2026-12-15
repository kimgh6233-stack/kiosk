package com.dongchimi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

/** 설치 결과를 받는다. 안드로이드가 확인을 요구하면 설치 화면을 띄우고, 못 띄우면 알림으로 남긴다. */
public class UpdateReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    context.startActivity(confirm);
                } catch (Exception e) {
                    notify(context, 3, "동치미 새 버전 준비됐어요", "눌러서 업데이트를 마쳐 주세요.",
                            PendingIntent.getActivity(context, 3, confirm,
                                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
                }
            }
            return;
        }
        OverlayService.setCovered("update", false);
        if (status == PackageInstaller.STATUS_SUCCESS) {
            return;   // 새 버전으로 바뀌면 PackageReplacedReceiver 가 딸기를 다시 띄운다
        }
        Updater.noteFailure(context);
        String msg;
        if (status == PackageInstaller.STATUS_FAILURE_CONFLICT || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) {
            msg = "지금 깔린 동치미와 서명이 달라 바꿀 수 없어요. 한 번만 지우고 새로 설치해 주세요.";
        } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
            msg = "업데이트를 취소했어요.";
        } else if (status == PackageInstaller.STATUS_FAILURE_STORAGE) {
            msg = "저장 공간이 부족해 업데이트하지 못했어요.";
        } else {
            msg = "업데이트하지 못했어요. 잠시 뒤에 다시 해 주세요.";
        }
        Toast.makeText(context, msg, Toast.LENGTH_LONG).show();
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
