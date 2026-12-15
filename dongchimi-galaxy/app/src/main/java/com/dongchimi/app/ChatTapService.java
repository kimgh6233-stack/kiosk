package com.dongchimi.app;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Path;
import android.graphics.Rect;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.List;

/**
 * 화면에서 말한 이름과 같은 글자나 아이콘을 찾아 눌러 주는 접근성 서비스입니다.
 * 카카오톡 채팅, 토스증권 아이콘처럼 말한 이름이면 어디든 찾아갑니다.
 * 화면 글자는 밖으로 보내지 않습니다. 자주 누르는 이름과 자리만 이 기기 안에 기억합니다.
 * 보내기·결제·삭제·송금·매수·매도 글자는 누르지 않습니다.
 * 금융 앱은 열어만 주고 잔고·거래 정보는 읽거나 말하지 않습니다.
 */
public class ChatTapService extends AccessibilityService {

    private static ChatTapService running;
    // 지금 앞에 있는 앱입니다. 딸기가 음성으로 말할지 말풍선으로 말할지 정할 때 씁니다.
    private static volatile String foregroundPackage = "";

    public static String foregroundPackage() {
        ChatTapService service = running;
        if (service != null) {
            String current = service.currentPackage();
            // 동치미 음성 화면이 앞에 떠도, 그 아래 앱(유튜브 등)을 기억합니다.
            if (current != null && !current.isEmpty()
                    && !current.equals(service.getPackageName())) {
                foregroundPackage = current;
                return current;
            }
        }
        return foregroundPackage;
    }

    public static boolean isEnabled(Context ctx) {
        String enabled = Settings.Secure.getString(ctx.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        if (enabled == null) return false;
        ComponentName me = new ComponentName(ctx, ChatTapService.class);
        for (String part : enabled.split(":")) {
            ComponentName cn = ComponentName.unflattenFromString(part);
            if (me.equals(cn)) return true;
            // 기기마다 짧은 이름으로 적히는 경우가 있어 글자로도 확인합니다.
            // 켜져 있는데도 꺼진 것으로 보고 다시 켜라고 안내하지 않기 위해서입니다.
            if (part.contains(ctx.getPackageName())
                    && part.contains("ChatTapService")) return true;
        }
        return false;
    }

    public static ChatTapService running() {
        return running;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        running = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // 화면 내용을 모으지 않습니다. 앞에 있는 앱 이름만 기억해
        // 유튜브·넷플릭스 같은 앱에서는 딸기가 말풍선으로만 말하게 합니다.
        if (event != null
                && event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            CharSequence pkg = event.getPackageName();
            if (pkg != null && pkg.length() > 0
                    && !pkg.toString().equals(getPackageName())
                    && !pkg.toString().contains("systemui")
                    && !pkg.toString().contains("inputmethod")) {
                foregroundPackage = pkg.toString();
            }
        }
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        if (running == this) running = null;
        foregroundPackage = "";
        return super.onUnbind(intent);
    }

    private static boolean isDangerous(String name) {
        if (name == null) return true;
        String lower = name.toLowerCase(java.util.Locale.US);
        return name.contains("보내기") || name.contains("결제") || name.contains("삭제")
                || name.contains("송금") || name.contains("이체") || name.contains("전송")
                || name.contains("매수") || name.contains("매도") || name.contains("주문")
                || name.contains("잔고") || name.contains("거래내역")
                || name.contains("구매") || name.contains("출금") || name.contains("환전")
                || name.contains("대출") || name.contains("비밀번호")
                || name.contains("확인") || name.contains("승인") || name.contains("동의")
                || lower.contains("send") || lower.contains("pay")
                || lower.contains("delete") || lower.contains("transfer")
                || lower.contains("buy") || lower.contains("sell")
                || lower.contains("order") || lower.contains("confirm")
                || lower.contains("approve");
    }

    // 금융 앱 안에서는 열어만 주고, 안쪽 버튼은 누르지 않습니다.
    private static boolean isFinancePackage(String pkg) {
        if (pkg == null) return false;
        String p = pkg.toLowerCase(java.util.Locale.US);
        String[] keys = {"toss", "bank", "securities", "stock", "kbstar", "shinhan",
                "woori", "hana", "nhbank", "ibk", "invest", "asset", "capital",
                "insurance", "samsungpop", "miraeasset", "kiwoom", "truefriend",
                "koreainvestment", "upbit", "dunamu", "bithumb", "coinone",
                "kakaobank", "kakaopay", "naverpay", "payco", "meritz",
                "daishin", "eugene", "nhqv", "kbsec", "crypto", "coin",
                "hanaw", "dbfi", "lssec", "sks"};
        for (String k : keys) if (p.contains(k)) return true;
        return false;
    }

    /** 자주 누르는 이름과 자리를 이 기기 안에만 기억합니다. 밖으로 보내지 않습니다. */
    private void learn(String name, String pkg, Rect bounds) {
        try {
            android.content.SharedPreferences prefs =
                    getSharedPreferences("dongchimi_tap_learn", MODE_PRIVATE);
            String old = prefs.getString(name, "");
            int count = 1;
            if (old != null && !old.isEmpty()) {
                String[] parts = old.split("\\|");
                if (parts.length == 6) {
                    try { count = Integer.parseInt(parts[5]) + 1; } catch (Exception ignored) { }
                }
            }
            prefs.edit().putString(name, pkg + "|" + bounds.left + "|" + bounds.top
                    + "|" + bounds.right + "|" + bounds.bottom + "|" + count).apply();
        } catch (Exception ignored) { }
    }

    private Rect learnedBounds(String name, String pkg) {
        try {
            String saved = getSharedPreferences("dongchimi_tap_learn", MODE_PRIVATE)
                    .getString(name, "");
            if (saved == null || saved.isEmpty()) return null;
            String[] parts = saved.split("\\|");
            if (parts.length != 6 || !parts[0].equals(pkg)) return null;
            return new Rect(Integer.parseInt(parts[1]), Integer.parseInt(parts[2]),
                    Integer.parseInt(parts[3]), Integer.parseInt(parts[4]));
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 지금 화면에서 이름과 같은 글자나 아이콘을 찾아 그 자리를 돌려줍니다.
     * 찾지 못하면 null입니다. 자주 누른 이름은 기억한 자리로 더 빨리 찾습니다.
     */
    public Rect findChatBounds(String name) {
        if (name == null || name.trim().isEmpty() || isDangerous(name)) return null;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (pkg.equals(getPackageName())) return null;
            // 금융 앱 안쪽에서는 잔고·거래를 읽거나 버튼을 누르지 않습니다.
            if (isFinancePackage(pkg)) return null;
            List<AccessibilityNodeInfo> found = root.findAccessibilityNodeInfosByText(name.trim());
            if (found == null || found.isEmpty()) {
                // 제목이 길거나 일부만 보여도, 띄어쓰기를 빼고 비슷한 글자를 찾습니다.
                // 예: "대봉산경매장라이브" ↔ 화면 제목 "대봉산 경매장 라이브 …"
                Rect fuzzy = findSimilarBounds(root, name.trim());
                if (fuzzy != null) {
                    learn(name.trim(), pkg, fuzzy);
                    return fuzzy;
                }
                // 그래도 못 찾으면, 자주 눌러 기억한 자리를 쓰되
                // 그 자리에 여전히 같은 이름이 있고 위험한 글자가 없을 때만 씁니다.
                Rect learned = learnedBounds(name.trim(), pkg);
                return learned != null && verifyLearned(root, name.trim(), learned)
                        ? learned : null;
            }
            AccessibilityNodeInfo best = null;
            int bestScore = -1;
            for (AccessibilityNodeInfo node : found) {
                CharSequence text = node.getText();
                if (text == null) text = node.getContentDescription();
                if (text == null) continue;
                String t = text.toString().trim();
                if (isDangerous(t)) continue;
                int score = t.equals(name.trim()) ? 2 : (t.contains(name.trim()) ? 1 : 0);
                if (score == 0) continue;
                Rect r = new Rect();
                node.getBoundsInScreen(r);
                if (r.width() <= 0 || r.height() <= 0) continue;
                // 채팅 목록 줄은 가로로 넓습니다. 좁은 글자보다 넓은 줄을 먼저 봅니다.
                if (r.width() > 300) score += 2;
                if (score > bestScore) {
                    bestScore = score;
                    best = node;
                }
            }
            if (best == null) return null;
            Rect bounds = new Rect();
            best.getBoundsInScreen(bounds);
            // 누를 수 있는 부모 줄이 있으면 그 줄 전체 자리를 씁니다.
            AccessibilityNodeInfo parent = best.getParent();
            int depth = 0;
            while (parent != null && depth < 6) {
                if (parent.isClickable()) {
                    Rect pr = new Rect();
                    parent.getBoundsInScreen(pr);
                    if (pr.width() > bounds.width()) bounds = pr;
                    break;
                }
                parent = parent.getParent();
                depth++;
            }
            learn(name.trim(), pkg, bounds);
            return bounds;
        } catch (Exception e) {
            return null;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /** 기억한 자리 안에 같은 이름이 보이고 위험한 글자가 없는지 확인합니다. */
    private boolean verifyLearned(AccessibilityNodeInfo root, String name, Rect bounds) {
        java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
        collect(root, nodes, 0);
        boolean sameName = false;
        for (AccessibilityNodeInfo node : nodes) {
            CharSequence cs = node.getText();
            if (cs == null) cs = node.getContentDescription();
            if (cs == null) continue;
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (!Rect.intersects(r, bounds)) continue;
            String t = cs.toString();
            if (isDangerous(t)) return false;
            if (normalize(t).contains(normalize(name))) sameName = true;
        }
        return sameName;
    }

    private static String normalize(String s) {
        return s == null ? "" : s.replaceAll("[\\s·|\\-–—_.,:;!?()\\[\\]{}'\"“”‘’]", "");
    }

    /** 화면 글자를 훑어 말한 이름과 가장 비슷한 자리를 찾습니다. 글자는 저장하지 않습니다. */
    private Rect findSimilarBounds(AccessibilityNodeInfo root, String name) {
        String target = normalize(name);
        if (target.length() < 2) return null;
        java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
        collect(root, nodes, 0);
        AccessibilityNodeInfo best = null;
        int bestScore = 0;
        for (AccessibilityNodeInfo node : nodes) {
            CharSequence cs = node.getText();
            if (cs == null) cs = node.getContentDescription();
            if (cs == null) continue;
            String text = normalize(cs.toString());
            if (text.length() < 2) continue;
            int score = 0;
            if (text.equals(target)) score = 100;
            else if (text.contains(target)) score = 85;
            else if (target.contains(text) && text.length() >= 3) score = 70;
            // 앞부분만 같은 이름은 다른 사람일 수 있어 누르지 않습니다.
            if (isDangerous(cs.toString())) continue;
            if (score <= bestScore) continue;
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() <= 0 || r.height() <= 0) continue;
            bestScore = score;
            best = node;
        }
        if (best == null || bestScore < 50) return null;
        Rect bounds = new Rect();
        best.getBoundsInScreen(bounds);
        AccessibilityNodeInfo parent = best.getParent();
        int depth = 0;
        while (parent != null && depth < 6) {
            if (parent.isClickable()) {
                Rect pr = new Rect();
                parent.getBoundsInScreen(pr);
                if (pr.width() > bounds.width()) bounds = pr;
                break;
            }
            parent = parent.getParent();
            depth++;
        }
        return bounds;
    }

    private void collect(AccessibilityNodeInfo node,
                         java.util.ArrayList<AccessibilityNodeInfo> out, int depth) {
        if (node == null || depth > 24 || out.size() > 900) return;
        out.add(node);
        for (int i = 0; i < node.getChildCount(); i++) {
            collect(node.getChild(i), out, depth + 1);
        }
    }

    public String currentPackage() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return "";
        try {
            CharSequence pkg = root.getPackageName();
            return pkg == null ? "" : pkg.toString();
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /**
     * 유튜브에서 재생 버튼이 보이면 그 자리를 돌려줍니다.
     * 이미 재생 중이라 일시중지 버튼이 보이면 누르지 않습니다.
     */
    public Rect findPlayBounds() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkg = root.getPackageName();
            if (pkg == null || !"com.google.android.youtube".contentEquals(pkg)) return null;
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            for (AccessibilityNodeInfo node : nodes) {
                CharSequence cs = node.getContentDescription();
                if (cs == null) cs = node.getText();
                if (cs == null) continue;
                String t = cs.toString().trim();
                if (t.equals("일시중지") || t.equalsIgnoreCase("Pause")) return null;
                if (t.equals("재생") || t.equalsIgnoreCase("Play")) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.width() > 0 && r.height() > 0) return r;
                }
            }
            return null;
        } catch (Exception e) {
            return null;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /** 찾은 자리 가운데를 눌러 엽니다. 누르기 직전에 화면이 바뀌지 않았는지 다시 봅니다. */
    public boolean tapBounds(Rect bounds) {
        return tapBounds(bounds, null);
    }

    public boolean tapBounds(Rect bounds, String expectedName) {
        if (bounds == null) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root != null) {
            try {
                CharSequence pkgCs = root.getPackageName();
                String pkg = pkgCs == null ? "" : pkgCs.toString();
                if (pkg.equals(getPackageName()) || isFinancePackage(pkg)) return false;
                java.util.ArrayList<AccessibilityNodeInfo> nodes =
                        new java.util.ArrayList<>();
                collect(root, nodes, 0);
                boolean sameName = expectedName == null;
                for (AccessibilityNodeInfo node : nodes) {
                    CharSequence cs = node.getText();
                    if (cs == null) cs = node.getContentDescription();
                    if (cs == null) continue;
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (!Rect.intersects(r, bounds)) continue;
                    String t = cs.toString();
                    // 화면이 바뀌어 위험한 버튼이 그 자리에 왔으면 누르지 않습니다.
                    if (isDangerous(t)) return false;
                    if (expectedName != null
                            && normalize(t).contains(normalize(expectedName))) {
                        sameName = true;
                    }
                }
                if (!sameName) return false;
            } catch (Exception ignored) {
            } finally {
                try { root.recycle(); } catch (Exception ignored) { }
            }
        }
        float x = bounds.centerX();
        float y = bounds.centerY();
        Path path = new Path();
        path.moveTo(x, y);
        GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(path, 0, 90))
                .build();
        try {
            return dispatchGesture(gesture, null, null);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 화면을 한 칸 내리거나 올립니다. 딸기가 점프해 착지할 때마다 한 번씩 부릅니다.
     * 내리기 = 아래 내용이 보이게 위로 쓸어 올리기, 올리기 = 반대입니다.
     */
    public boolean scrollScreen(boolean down) {
        String pkg = currentPackage();
        if (pkg.equals(getPackageName()) || isFinancePackage(pkg)) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root != null) {
            try {
                java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
                collect(root, nodes, 0);
                for (AccessibilityNodeInfo node : nodes) {
                    if (node.isScrollable()) {
                        int action = down
                                ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
                                : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD;
                        if (node.performAction(action)) return true;
                    }
                }
            } catch (Exception ignored) {
            } finally {
                try { root.recycle(); } catch (Exception ignored) { }
            }
        }
        // 굴릴 수 있는 칸을 못 찾으면 손가락으로 쓸어 넘기듯 움직입니다.
        android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
        float x = dm.widthPixels / 2f;
        float fromY = down ? dm.heightPixels * 0.72f : dm.heightPixels * 0.28f;
        float toY = down ? dm.heightPixels * 0.32f : dm.heightPixels * 0.68f;
        Path path = new Path();
        path.moveTo(x, fromY);
        path.lineTo(x, toY);
        GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(path, 0, 320))
                .build();
        try {
            return dispatchGesture(gesture, null, null);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 네이버 버스 검색 화면에 뜬 도착 예정 글자만 읽습니다.
     * 사용자가 버스 도착을 물었을 때만 부르고, 다른 앱 내용은 읽지 않습니다.
     * 금융 앱에서는 읽지 않습니다.
     */
    public String readBusArrivalText() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (isFinancePackage(pkg)) return null;
            boolean naverOrMap = pkg.contains("nhn") || pkg.contains("naver")
                    || pkg.contains("kakao") && pkg.contains("map")
                    || pkg.contains("daum") || pkg.contains("chrome");
            if (!naverOrMap) return null;
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            String best = null;
            for (AccessibilityNodeInfo node : nodes) {
                CharSequence cs = node.getText();
                if (cs == null) cs = node.getContentDescription();
                if (cs == null) continue;
                String t = cs.toString().trim();
                if (t.length() > 80) continue;
                boolean arrival = t.matches(".*\\d+분.*정류장.*")
                        || t.contains("곧 도착") || t.contains("곧도착")
                        || t.matches(".*\\d+분 ?(뒤|후) 도착.*")
                        || t.matches(".*\\d+분 ?(뒤|후).*");
                if (arrival && (best == null || t.length() < best.length())) best = t;
            }
            return best;
        } catch (Exception e) {
            return null;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /**
     * 카카오톡에서 이름이 안 보이면 검색창을 열어 이름을 입력합니다.
     * 보내기·결제 같은 버튼은 누르지 않고, 검색 입력만 합니다.
     */
    public boolean openSearchAndType(String name) {
        if (name == null || name.trim().isEmpty() || isDangerous(name)) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (!"com.kakao.talk".equals(pkg)) return false;
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            // 검색 입력칸임이 분명할 때만 입력합니다.
            // 채팅방 메시지 입력칸의 초안을 덮어쓰지 않기 위해서입니다.
            for (AccessibilityNodeInfo node : nodes) {
                CharSequence cls = node.getClassName();
                CharSequence hint = node.getHintText();
                CharSequence desc = node.getContentDescription();
                boolean searchField = (hint != null
                        && (hint.toString().contains("검색")
                        || hint.toString().toLowerCase(java.util.Locale.US)
                                .contains("search")))
                        || (desc != null && desc.toString().contains("검색"));
                if (cls != null && cls.toString().contains("EditText")
                        && node.isEditable() && searchField) {
                    android.os.Bundle args = new android.os.Bundle();
                    args.putCharSequence(
                            AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,
                            name.trim());
                    return node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
                }
            }
            // 검색 버튼을 눌러 입력칸을 엽니다. 다음 시도에서 입력합니다.
            for (AccessibilityNodeInfo node : nodes) {
                CharSequence cs = node.getContentDescription();
                if (cs == null) cs = node.getText();
                if (cs == null) continue;
                String t = cs.toString().trim();
                if ((t.equals("검색") || t.equalsIgnoreCase("Search"))
                        && !isDangerous(t)) {
                    AccessibilityNodeInfo target = node;
                    int depth = 0;
                    while (target != null && !target.isClickable() && depth < 5) {
                        target = target.getParent();
                        depth++;
                    }
                    if (target != null && target.isClickable()) {
                        return target.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                    }
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.width() > 0 && r.height() > 0) return tapBounds(r);
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /** 이름으로 찾아 바로 누릅니다. 딸기가 먼저 그 자리로 가는 길은 오버레이가 맡습니다. */
    public boolean findAndTap(String name) {
        Rect bounds = findChatBounds(name);
        return bounds != null && tapBounds(bounds, name);
    }
}
