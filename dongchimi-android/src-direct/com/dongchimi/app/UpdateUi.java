package com.dongchimi.app;

import android.app.Activity;
import android.content.Context;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/** 바로 받는 판(direct): 고정 주소에서 새 버전을 확인하고 알아서 바꾼다. */
final class UpdateUi {
    private static TextView line;
    private static Button button;
    private static Updater.Info newer;

    private UpdateUi() {
    }

    static String privacyLine() {
        return "· 인터넷과 앱 설치: 새 버전 확인과 업데이트에만 써요. 업데이트 파일은 정해진 한 주소에서만 받아요.\n";
    }

    static void addSection(final MainActivity a, LinearLayout col) {
        col.addView(a.heading("업데이트"));
        line = a.text("동치미 " + Updater.currentName(a) + " · 새 버전을 확인하는 중이에요.", 16, MainActivity.SUB, false);
        col.addView(line);
        col.addView(a.body("· 새 버전이 나오면 캐릭터가 떠 있는 동안 알아서 받아 바꿔요. 링크를 다시 받을 필요가 없어요.\n"
                + "· 처음 한 번만 “이 출처 허용”을 켜 주세요. 바뀐 뒤에는 캐릭터가 다시 나타나요."));
        button = a.button("새 버전 확인", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (newer != null) Updater.offer(a, newer);
                else check(a, true);
            }
        });
        col.addView(button);
    }

    static void onCreated(MainActivity a) {
        check(a, false);
    }

    static void onResume(Activity a) {
        Updater.resume(a);
    }

    static void tick(Context c) {
        if (!Updater.checkedRecently(c, 3L * 60 * 60 * 1000)) Updater.autoUpdate(c);
    }

    private static void check(final MainActivity a, final boolean manual) {
        if (button == null) return;
        button.setEnabled(false);
        Updater.check(a, new Updater.Listener() {
            @Override
            public void onChecked(Updater.Info info, String message) {
                if (a.isFinishing()) return;
                button.setEnabled(true);
                newer = info;
                line.setText("동치미 " + Updater.currentName(a) + " · " + message);
                button.setText(info != null ? "지금 업데이트 (" + info.versionName + ")" : "새 버전 확인");
                if (info != null) {
                    Updater.start(a, info);      // 묻지 않고 바로 받는다(허용이 꺼져 있으면 처음 한 번 안내)
                } else if (manual) {
                    Toast.makeText(a, message, Toast.LENGTH_SHORT).show();
                }
            }
        });
    }
}
