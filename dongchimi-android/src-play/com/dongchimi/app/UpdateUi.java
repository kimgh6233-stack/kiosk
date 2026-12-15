package com.dongchimi.app;

import android.app.Activity;
import android.content.Context;
import android.widget.LinearLayout;

/** 플레이 스토어 판: 업데이트는 스토어가 한다. 앱은 스스로 내려받거나 설치하지 않는다. */
final class UpdateUi {
    private UpdateUi() {
    }

    static String privacyLine() {
        return "";
    }

    static void addSection(MainActivity a, LinearLayout col) {
        col.addView(a.heading("앱 정보"));
        col.addView(a.body("동치미 " + PackageReplacedReceiver.versionName(a) + " · 새 버전은 플레이 스토어에서 받아요."));
    }

    static void onCreated(MainActivity a) {
    }

    static void onResume(Activity a) {
    }

    static void tick(Context c) {
    }
}
