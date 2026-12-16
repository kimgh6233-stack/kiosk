package com.dongchimi.app;

import android.app.Notification;
import android.content.Intent;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * 사용자가 직접 허용한 경우에만, 카카오톡 같은 주요 알림을 딸기 옆 작은
 * 말풍선으로 짧게 알려 줍니다.
 * 알림 내용은 저장하지 않고 밖으로 보내지 않으며, 금융 앱 알림은 읽지 않습니다.
 * 소리 내어 읽지 않고 말풍선으로만 보여 줍니다.
 */
public class NotificationBubbleService extends NotificationListenerService {

    private long lastShownAt = 0;
    private String lastKey = "";

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || !OverlayService.isRunning()) return;
        String pkg = sbn.getPackageName() == null ? "" : sbn.getPackageName();
        if (!isWanted(pkg)) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle extras = n.extras;
        if (extras == null) return;
        // 금융·결제·비밀번호 화면에서는 알림 말풍선도 띄우지 않습니다.
        if (ChatTapService.isSensitiveScreen()) return;
        CharSequence title = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence text = extras.getCharSequence(Notification.EXTRA_TEXT);
        if (text == null) text = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence sub = extras.getCharSequence(Notification.EXTRA_SUB_TEXT);
        String body = text == null ? "" : text.toString().trim();
        String head = title == null ? "" : title.toString().trim();
        String subText = sub == null ? "" : sub.toString().trim();
        if (body.isEmpty() && head.isEmpty()) return;
        // 카카오톡 채널로 온 은행·카드 알림처럼 금융 내용이 섞이면
        // 말풍선에도 띄우지 않습니다. 보낸 곳 이름까지 함께 봅니다.
        if (SensitiveGuard.isFinanceNotification(head, body)
                || SensitiveGuard.isFinanceNotification(subText, body)
                || SensitiveGuard.isFinanceNotification(head, subText)
                || SensitiveGuard.longestDigitRun(head + " " + body) >= 6
                || SensitiveGuard.containsSensitiveValue(head + " " + body)) {
            return;
        }
        String key = pkg + "|" + head + "|" + body;
        long now = System.currentTimeMillis();
        if (key.equals(lastKey) && now - lastShownAt < 60000) return;
        // 알림이 몰려도 딸기가 계속 말하지 않게 간격을 둡니다.
        if (now - lastShownAt < 8000) return;
        lastKey = key;
        lastShownAt = now;
        if (body.length() > 60) body = body.substring(0, 60) + "…";
        // 보낸 사람 이름이 길어도 말풍선이 화면을 가득 덮지 않게 합니다.
        if (head.length() > 24) head = head.substring(0, 24) + "…";
        String app = pkg.contains("kakao") ? "카카오톡" : "알림";
        String message = app + " 알림이에요. "
                + (head.isEmpty() ? ""
                        : SensitiveGuard.safeEcho(head) + ": ")
                + SensitiveGuard.safeEcho(body);
        Intent say = new Intent(this, OverlayService.class);
        say.setAction(OverlayService.ACTION_SAY);
        say.putExtra(OverlayService.EXTRA_TEXT, message);
        // 말풍선으로만 보여 줍니다. 소리 내어 읽지 않습니다.
        say.putExtra("bubble_only", true);
        say.putExtra("notification", true);
        try {
            startService(say);
        } catch (Exception ignored) {
        }
    }

    private boolean isWanted(String pkg) {
        String p = pkg.toLowerCase(java.util.Locale.US);
        // 금융·은행·증권·카드 알림은 읽지 않습니다.
        String[] finance = {"bank", "securities", "stock", "toss", "kbstar",
                "shinhan", "woori", "hana", "ibk", "kakaobank", "kakaopay",
                "naverpay", "payco", "upbit", "bithumb", "insurance",
                "capital", "invest"};
        for (String f : finance) if (p.contains(f)) return false;
        return p.contains("kakao.talk")
                || p.contains("messaging")
                || p.contains("mms")
                || p.contains("telegram")
                || p.contains("whatsapp")
                || p.contains("line.android");
    }
}
