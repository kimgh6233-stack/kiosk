package com.dongchimi.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;

/**
 * 업데이트가 끝나면 딸기를 다시 띄웁니다.
 * 접근성·다른 앱 위에 표시·마이크 허용은 업데이트해도 그대로 유지되므로,
 * 사용자가 설정을 매번 다시 켤 필요가 없습니다.
 */
public class UpdateReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try { onReceiveInner(context, intent); }
        catch (Throwable t) {
            OverlayService.recordCrash(context, "update-receiver", t);
        }
    }

    private void onReceiveInner(Context context, Intent intent) {
        if (intent == null
                || !(Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())
                || Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()))) {
            return;
        }
        // 교통 알림을 켜 둔 경우에만 다시 걸어 둡니다.
        try { TransitAlert.scheduleAll(context); }
        catch (Throwable t) {
            OverlayService.recordCrash(context, "transit-schedule", t);
        }
        boolean hidden = context.getSharedPreferences("dongchimi_pet",
                Context.MODE_PRIVATE).getBoolean("pet_hidden", false);
        boolean startedOnce = context.getSharedPreferences("dongchimi_pet",
                Context.MODE_PRIVATE).getBoolean("pet_started_once", false);
        if (hidden || !startedOnce || !Settings.canDrawOverlays(context)) return;
        Intent svc = new Intent(context, OverlayService.class);
        // 부팅·업데이트는 정식 시작입니다. 이름 호출을 직접 켜 둔
        // 경우에만 상시 마이크가 무장됩니다.
        svc.putExtra("formal_start", true);
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                context.startForegroundService(svc);
            } else {
                context.startService(svc);
            }
        } catch (Throwable ignored) {
            // 바로 띄우지 못하면 다음에 앱을 열 때 자동으로 다시 뜹니다.
        }
    }
}
