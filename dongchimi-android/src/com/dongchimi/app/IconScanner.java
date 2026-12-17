package com.dongchimi.app;

import android.accessibilityservice.AccessibilityService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 홈 화면에 보이는 앱 아이콘의 "자리(사각형)"만 읽어서 딸기가 블록처럼 쓰게 한다.
 * - 홈 화면(런처)일 때만 읽는다. 다른 앱 화면의 내용은 읽지 않는다.
 * - 아무것도 누르지 않는다: 누르기·제스처 기능을 설정 파일에서 켜지 않았고, 코드에서도 쓰지 않는다.
 * - 읽은 자리는 메모리에만 두고 저장하거나 밖으로 보내지 않는다.
 */
public class IconScanner extends AccessibilityService {

    // ───────── 동의 ─────────
    private static volatile boolean consented;

    static boolean hasConsent(Context c) {
        return c.getSharedPreferences("dongchimi_pet", 0).getBoolean("a11y_consent", false);
    }

    static void setConsent(Context c, boolean yes) {
        c.getSharedPreferences("dongchimi_pet", 0).edit().putBoolean("a11y_consent", yes).apply();
        consented = yes;
        if (!yes) clearBlocks();
    }


    private static volatile List<Rect> blocks = Collections.emptyList();
    private static volatile long updatedAt = 0;
    private static volatile boolean onHome = false;
    private static IconScanner instance;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Set<String> launchers;
    private boolean scanQueued = false;

    /** 최근 4초 안에 읽은 아이콘 자리. 홈 화면이 아니거나 오래됐으면 빈 목록. */
    public static List<Rect> blocks() {
        if (simBlocks != null) return simBlocks;
        if (!onHome || android.os.SystemClock.uptimeMillis() - updatedAt > 4000) return Collections.emptyList();
        return blocks;
    }

    public static boolean isOnHome() {
        return onHome && android.os.SystemClock.uptimeMillis() - updatedAt < 4000;
    }

    public static boolean isConnected() {
        return simBlocks != null || (instance != null && consented);
    }

    static void clearBlocks() {
        blocks = Collections.emptyList();
        onHome = false;
    }

    /** 시뮬레이션 전용: 실제 홈 화면 대신 정해 둔 아이콘 자리를 쓴다. 앱에서는 늘 null. */
    static volatile List<Rect> simBlocks = null;

    /** 설정에서 켜져 있는지 (서비스가 아직 연결 전이어도 알 수 있게). */
    public static boolean isEnabled(Context c) {
        if (instance != null) return true;
        String on = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        if (on == null) return false;
        String me = new ComponentName(c, IconScanner.class).flattenToString();
        String shortMe = c.getPackageName() + "/.IconScanner";
        for (String s : on.split(":")) {
            if (s.equalsIgnoreCase(me) || s.equalsIgnoreCase(shortMe)) return true;
        }
        return false;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        consented = hasConsent(this);
        instance = this;
        launchers = findLaunchers();
        queueScan();
        PackageReplacedReceiver.restartPet(this, false);   // 업데이트 뒤 다시 연결될 때 딸기도 다시 띄운다
    }

    private Set<String> findLaunchers() {
        Set<String> s = new HashSet<String>();
        try {
            Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
            for (ResolveInfo ri : getPackageManager().queryIntentActivities(home, 0)) {
                s.add(ri.activityInfo.packageName);
            }
        } catch (Exception ignored) {
        }
        s.add("com.sec.android.app.launcher");     // 삼성 One UI 홈
        return s;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null || !consented) return;           // 앱 안에서 동의하지 않았으면 아무것도 읽지 않는다
        CharSequence pkg = e.getPackageName();
        if (pkg != null && pkg.toString().equals(getPackageName())) return;   // 딸기 자신의 움직임은 무시
        if (pkg != null && launchers != null && !launchers.contains(pkg.toString())
                && e.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            onHome = false;
            blocks = Collections.emptyList();
            return;
        }
        queueScan();
    }

    private void queueScan() {
        if (scanQueued) return;
        scanQueued = true;
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                scanQueued = false;
                scan();
            }
        }, 350);
    }

    private void scan() {
        AccessibilityNodeInfo root = null;
        try {
            root = getRootInActiveWindow();
        } catch (Exception ignored) {
        }
        if (root == null) {
            return;
        }
        CharSequence pkg = root.getPackageName();
        boolean home = pkg != null && launchers != null && launchers.contains(pkg.toString());
        if (!home) {
            onHome = false;
            blocks = Collections.emptyList();
            updatedAt = android.os.SystemClock.uptimeMillis();
            return;
        }
        float d = getResources().getDisplayMetrics().density;
        List<Rect> found = new ArrayList<Rect>();
        collect(root, found, d, 0);
        blocks = Collections.unmodifiableList(found);
        onHome = true;
        updatedAt = android.os.SystemClock.uptimeMillis();
        // 홈 화면에 가만히 있어도 자리가 낡지 않도록 2.5초마다 다시 읽는다
        handler.removeCallbacks(rescan);
        handler.postDelayed(rescan, 2500);
    }

    private final Runnable rescan = new Runnable() {
        @Override
        public void run() {
            if (instance != null && onHome) queueScan();
        }
    };

    /** 아이콘 하나 크기(가로·세로 40~170dp)이고 이름표가 있는 칸만 블록으로 본다. 위젯·검색창은 크기로 빠진다. */
    private void collect(AccessibilityNodeInfo n, List<Rect> out, float d, int depth) {
        if (n == null || depth > 25 || out.size() > 80) return;
        if (!n.isVisibleToUser()) return;
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        CharSequence label = n.getContentDescription() != null ? n.getContentDescription() : n.getText();
        float w = r.width() / d, h = r.height() / d;
        boolean iconSized = w >= 40 && w <= 170 && h >= 40 && h <= 170;
        if (iconSized && label != null && label.length() > 0 && (n.isClickable() || n.isLongClickable())) {
            boolean dup = false;
            for (Rect o : out) {
                if (Rect.intersects(o, r) && Math.abs(o.centerX() - r.centerX()) < 12 * d && Math.abs(o.centerY() - r.centerY()) < 12 * d) {
                    dup = true;
                    break;
                }
            }
            if (!dup) out.add(r);
            return;                     // 아이콘 안쪽은 더 볼 필요 없다
        }
        for (int i = 0; i < n.getChildCount(); i++) {
            AccessibilityNodeInfo c = null;
            try {
                c = n.getChild(i);
            } catch (Exception ignored) {
            }
            if (c != null) collect(c, out, d, depth + 1);
        }
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public boolean onUnbind(Intent intent) {
        handler.removeCallbacksAndMessages(null);
        instance = null;
        onHome = false;
        blocks = Collections.emptyList();
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        instance = null;
        onHome = false;
        blocks = Collections.emptyList();
        super.onDestroy();
    }
}
