package com.dongchimi.app;

import android.app.Application;
import android.content.SharedPreferences;

/** 앱이 어떤 이유로든 중단돼도 다음 실행 때 이유를 보여 주기 위해
 *  처리되지 않은 오류를 기기 안에만 기록합니다. 민감 정보는 적지 않습니다. */
public class DongchimiApp extends Application {
    @Override public void onCreate() {
        super.onCreate();
        try {
            SharedPreferences prefs = getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
            long prevStart = prefs.getLong("process_start_at", 0L);
            long prevShown = prefs.getLong("main_shown_at", 0L);
            long prevCrash = prefs.getLong("last_crash_at", 0L);
            // 지난 실행이 설정 화면을 보여 주지 못하고 사라졌고 기록된
            // 이유도 없으면, 시스템이 앱을 멈춘 것으로 보고 그 사실을 남깁니다.
            if (prevStart > 0 && prevShown < prevStart && prevCrash < prevStart) {
                prefs.edit()
                    .putString("last_crash_where", "설정 화면이 뜨기 전에 시스템이 앱을 멈춤")
                    .putString("last_crash_type", "이유 기록 없음(시스템 중단으로 추정)")
                    .putLong("last_crash_at", prevStart)
                    .commit();
            }
            prefs.edit().putLong("process_start_at", System.currentTimeMillis()).commit();
        } catch (Throwable ignored) { }
        final Thread.UncaughtExceptionHandler prev =
                Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, error) -> {
            try {
                getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putString("last_crash_where", "uncaught")
                    .putString("last_crash_type",
                        error == null ? "알 수 없음"
                                : OverlayService.describeCrash(error))
                    .putLong("last_crash_at", System.currentTimeMillis())
                    .commit();
            } catch (Throwable ignored) { }
            if (prev != null) prev.uncaughtException(thread, error);
        });
    }
}
