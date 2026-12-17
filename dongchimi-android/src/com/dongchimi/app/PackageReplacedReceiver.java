package com.dongchimi.app;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.widget.Toast;

/**
 * 새 버전으로 바뀐 직후 안드로이드가 알려 준다(MY_PACKAGE_REPLACED).
 * 바뀌기 전에 딸기가 떠 있었으면 다시 띄운다. 기기가 막으면 "눌러서 딸기 부르기" 알림을 남긴다.
 */
public class PackageReplacedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
        SharedPreferences up = context.getSharedPreferences("dongchimi_update", 0);
        up.edit().remove("installing").apply();
        try {
            Toast.makeText(context, "동치미가 " + versionName(context) + " 버전으로 바뀌었어요.", Toast.LENGTH_LONG).show();
        } catch (Exception ignored) {
        }
        restartPet(context, true);
    }

    static String versionName(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    /** 다시 띄울 차례면 띄운다. IconScanner 가 다시 연결될 때도 한 번 더 부른다. */
    static void restartPet(Context c, boolean leaveNotice) {
        SharedPreferences up = c.getSharedPreferences("dongchimi_update", 0);
        // 업데이트 직전에 떠 있었으면(스토어 업데이트 포함) 다시 띄운다
        boolean wasShowing = c.getSharedPreferences("dongchimi_pet", 0).getBoolean("pet_running", false);
        if (!up.getBoolean("restart_pet", false) && !wasShowing) return;
        boolean hidden = c.getSharedPreferences("dongchimi_pet", 0).getBoolean("pet_hidden", false);
        if (hidden || !Settings.canDrawOverlays(c) || OverlayService.isRunning()) {
            up.edit().putBoolean("restart_pet", false).apply();
            return;
        }
        Intent svc = new Intent(c, OverlayService.class);
        try {
            c.startForegroundService(svc);
            up.edit().putBoolean("restart_pet", false).apply();
        } catch (Exception e) {
            if (leaveNotice) {
                Notices.notify(c, 4, "동치미가 새 버전으로 바뀌었어요", "눌러서 " + Names.reul(c) + " 다시 불러 주세요.",
                        PendingIntent.getForegroundService(c, 4, svc,
                                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
        }
    }
}
