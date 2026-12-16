package com.dongchimi.app;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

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
    // 금융·결제·비밀번호 화면에서는 캐릭터와 음성, 화면 읽기와 누르기를 모두 멈춥니다.
    private static volatile boolean sensitiveScreen = false;
    private long lastSensitiveCheckAt = 0L;
    // 마지막으로 본 창 앱입니다. 창 상태 변화 없이 내용 변화만으로
    // 다른 앱으로 옮긴 경우에도 직접 듣기를 끊기 위해 봅니다.
    private String lastSeenPackage = "";
    // 방금 검사가 실제로 화면을 훑었는지입니다. 간격 때문에 건너뛴 검사는
    // 옛 결과를 돌려주므로, 그때는 다시 검사할 약속을 걸어 둡니다.
    private boolean sensitiveCheckFresh = false;
    private final Runnable sensitiveRecheck = () -> {
        if (evaluateSensitiveScreen(true)) clearBlocks();
    };
    private long lastKeyboardCheckAt = 0L;
    private boolean keyboardCheckPending = false;
    // 키보드 위쪽 자리입니다. 딸기가 키보드를 가리지 않게 비켜날 때 씁니다.
    private static volatile int keyboardTop = -1;
    private static volatile long foregroundAt = 0L;
    // 보안 창이라 내용을 못 읽는 상태가 이어진 시간입니다.
    private long rootNullSince = 0L;
    // 분할 화면 옆 창이 보안 창이라 내용을 못 읽는 상태가 이어진
    // 시간입니다. 옆 창을 확인할 수 없으면 숨김을 풀지 않습니다.
    private long otherRootNullSince = 0L;
    // 확인 불가 창 때문에 마이크를 미리 끈 상태입니다. 일반 창으로
    // 밝혀지면 이름 호출만 다시 잇고 직접 듣기는 되살리지 않습니다.
    private boolean unverifiableMicStopped = false;
    // 지금 붙어 있는 인스턴스인지입니다. 떨어진 옛 인스턴스의
    // 늦은 검사가 확인 불가 표시를 내리거나 마이크를 잇지 않게 합니다.
    private volatile boolean bound = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    // 투명 블록 상태입니다. 화면이 2.5초 이상 안정될 때만 확정합니다.
    private java.util.List<TransparentBlocks.Block> candidateBlocks =
            new java.util.ArrayList<>();
    private java.util.List<TransparentBlocks.Block> confirmedBlocks =
            new java.util.ArrayList<>();
    private String candidateSignature = "";
    private String candidatePackage = "";
    private long candidateSince = 0L;
    private long lastBlockChangeAt = 0L;
    private long lastBlockRefreshAt = 0L;
    private long lastBlockNotifyAt = 0L;
    private int lastFootOffsetPx = 0;
    private final Runnable scrollSettleRefresh = () -> {
        lastBlockRefreshAt = 0L;
        refreshBlocks(false, false);
    };

    public static long foregroundAt() {
        return foregroundAt;
    }

    public static int keyboardTop() {
        return keyboardTop;
    }

    /** 화면을 돌리거나 접으면 옛 키보드 자리는 버립니다. 새 창이 다시 알려 줍니다. */
    public static void clearKeyboardTop() {
        keyboardTop = -1;
    }

    /** 마지막으로 본 앞에 있는 앱입니다. 화면을 다시 읽지 않습니다. */
    public static String lastForegroundPackage() {
        return foregroundPackage;
    }

    /** 동치미 설정 화면이 앞에 왔으면 옛 금융 앱 기록과 숨김을 풉니다. */
    public static void noteOwnMainForeground(String ownPackage) {
        noteOwnMainForeground(ownPackage, false);
    }

    public static void noteOwnMainForeground(String ownPackage,
                                             boolean multiWindow) {
        ChatTapService service = running;
        if (service == null && multiWindow) {
            // 분할 화면인데 접근성이 죽어 옆 창을 확인할 수 없으면
            // 금융 숨김과 앞 앱 기록을 풀지 않습니다. 옆에 금융
            // 창이 있는데 동치미를 열었다는 이유만으로 무파와
            // 마이크가 되살아나면 안 됩니다. 전체 화면으로
            // 돌아오면 그때 풉니다.
            return;
        }
        foregroundPackage = ownPackage == null ? "" : ownPackage;
        foregroundAt = System.currentTimeMillis();
        if (service != null) {
            // 분할 화면 옆에 금융 창이 보이면 숨김을 풀지 않습니다.
            service.clearSensitiveUnlessOtherWindow();
        } else {
            sensitiveScreen = false;
            OverlayService.setSensitiveHidden(false);
        }
    }

    /** 키보드 창이 떠 있으면 그 위쪽 자리를 재서 오버레이에 알립니다. */
    private void updateKeyboardTop() {
        long now = System.currentTimeMillis();
        if (now - lastKeyboardCheckAt < 300L) {
            // 창이 뜨는 중이라 자리가 아직 안 잡혔을 수 있어 한 번 더 봅니다.
            if (!keyboardCheckPending) {
                keyboardCheckPending = true;
                handler.postDelayed(() -> {
                    keyboardCheckPending = false;
                    updateKeyboardTop();
                }, 320L);
            }
            return;
        }
        lastKeyboardCheckAt = now;
        int top = -1;
        try {
            java.util.List<AccessibilityWindowInfo> windows = getWindows();
            if (windows != null) {
                android.util.DisplayMetrics dm =
                        getResources().getDisplayMetrics();
                for (AccessibilityWindowInfo w : windows) {
                    if (w != null
                            && w.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD) {
                        Rect r = new Rect();
                        w.getBoundsInScreen(r);
                        // 아래에 붙은 진짜 키보드만 봅니다. 떠다니는 키보드,
                        // 클립보드·이모티콘 작은 창, 화면 전체를 덮는 투명 창에
                        // 딸기가 화면 위쪽으로 튀어 오르지 않게 하기 위해서입니다.
                        boolean docked = r.top > dm.heightPixels * 0.20f
                                && r.height() > dm.heightPixels * 0.12f
                                && r.height() < dm.heightPixels * 0.65f
                                && r.width() > dm.widthPixels * 0.45f
                                && r.bottom > dm.heightPixels * 0.80f;
                        // 떠다니는 키보드도 비켜납니다. 클립보드·작은
                        // 이모티콘 창은 높이·너비 기준으로 제외합니다.
                        boolean floating = r.top > dm.heightPixels * 0.15f
                                && r.height() > dm.heightPixels * 0.18f
                                && r.height() < dm.heightPixels * 0.65f
                                && r.width() > dm.widthPixels * 0.40f;
                        if ((docked || floating)
                                && (top < 0 || r.top < top)) {
                            top = r.top;
                        }
                    }
                    if (w != null) {
                        try { w.recycle(); } catch (Exception ignored) { }
                    }
                }
            }
        } catch (Exception ignored) {
        }
        if (top != keyboardTop) {
            keyboardTop = top;
            // 키보드가 뜨거나 닫히면 옛 블록은 버립니다.
            markScreenChanged();
            OverlayService.refreshForKeyboard();
            if (top > 0) {
                clearBlocks();
                OverlayService.dodgeKeyboard(top);
            }
        }
    }

    public static boolean isSensitiveScreen() {
        return sensitiveScreen;
    }

    private void setSensitiveScreen(boolean sensitive) {
        if (sensitiveScreen == sensitive) return;
        sensitiveScreen = sensitive;
        OverlayService.setSensitiveHidden(sensitive);
    }

    public static String foregroundPackage() {
        ChatTapService service = running;
        if (service != null) {
            String current = service.currentPackage();
            // 동치미 음성 화면이 앞에 떠도, 그 아래 앱(유튜브 등)을 기억합니다.
            if (current != null && !current.isEmpty()
                    && !current.equals(service.getPackageName())) {
                foregroundPackage = current;
                foregroundAt = System.currentTimeMillis();
                return current;
            }
        }
        return foregroundPackage;
    }

    public static boolean isEnabled(Context ctx) {
        // 실제로 붙어 있으면 켜진 것입니다. 단축키 메뉴 표시가 늦어도
        // 켜져 있는데 꺼졌다고 다시 안내하지 않습니다.
        if (running != null && running.bound) return true;
        try {
            android.view.accessibility.AccessibilityManager am =
                    (android.view.accessibility.AccessibilityManager)
                            ctx.getSystemService(Context.ACCESSIBILITY_SERVICE);
            if (am != null) {
                for (android.accessibilityservice.AccessibilityServiceInfo info
                        : am.getEnabledAccessibilityServiceList(
                                android.accessibilityservice
                                        .AccessibilityServiceInfo.FEEDBACK_ALL_MASK)) {
                    if (info != null && info.getResolveInfo() != null
                            && info.getResolveInfo().serviceInfo != null
                            && ctx.getPackageName().equals(
                                    info.getResolveInfo().serviceInfo.packageName)
                            && info.getResolveInfo().serviceInfo.name
                                    .contains("ChatTapService")) return true;
                }
            }
        } catch (Exception ignored) { }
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
        try { onServiceConnectedInner(); }
        catch (Throwable t) {
            // 접근성 연결 오류가 앱 중단과 접근성 해제로 이어지지 않게 합니다.
            OverlayService.recordCrash(this, "accessibility-connect", t);
        }
    }

    private void onServiceConnectedInner() {
        bound = true;
        running = this;
        // 옛 인스턴스가 남긴 확인 불가 표시를 이어받습니다. 그래야
        // 아래 창 검사가 일반 창으로 밝혀낼 때 표시를 내리고
        // 이름 호출만 다시 이을 수 있습니다. 이어받지 않으면
        // 표시가 영원히 남아 마이크가 다시 켜지지 않습니다.
        unverifiableMicStopped = OverlayService.unverifiableHold();
        // 금융 화면 감지가 살아 있음을 알려, 직접 켜 둔 이름 부르기만
        // 다시 시작할 수 있게 합니다.
        OverlayService.onAccessibilityOn();
        clearBlocks();
        evaluateSensitiveScreen(true);
        refreshBlocks(false, false);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        try { onAccessibilityEventInner(event); }
        catch (Throwable t) {
            // 화면 검사 오류 하나로 앱이 중단되고 접근성이 꺼진 것처럼
            // 보이지 않게 합니다. 다음 화면 변화에서 다시 검사합니다.
            OverlayService.recordCrash(this, "accessibility-event", t);
        }
    }

    private void onAccessibilityEventInner(AccessibilityEvent event) {
        if (event == null) return;
        int type = event.getEventType();
        if (type == AccessibilityEvent.TYPE_WINDOWS_CHANGED) {
            updateKeyboardTop();
            // 창 목록 변화만으로 앞 앱이 바뀌는 경우(분할 화면
            // 초점 이동·팝업 전환)에도 직접 듣기를 바로 끊습니다.
            // 창 상태·내용 변화만 기다리면 다른 앱 위에 마이크가
            // 남을 수 있습니다. 키보드 창만 뜬 경우는 앞 앱이
            // 그대로라 끊지 않습니다.
            String activePkg = currentPackage();
            if (!activePkg.isEmpty()
                    && !activePkg.equals(lastSeenPackage)
                    && !activePkg.equals(getPackageName())
                    && !activePkg.contains("inputmethod")) {
                lastSeenPackage = activePkg;
                if (!activePkg.contains("systemui")) {
                    foregroundPackage = activePkg;
                    foregroundAt = System.currentTimeMillis();
                }
                OverlayService.onForegroundAppChanged(activePkg);
            }
            // 창 목록이 바뀐 순간에도 민감 검사를 다시 합니다.
            // 분할·팝업으로 금융 창이 옆에 뜨거나 닫히는 경우입니다.
            evaluateSensitiveScreen(true);
            return;
        }
        if (type == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
            // 스크롤하면 블록 자리를 믿을 수 없어 바로 버립니다.
            markScreenChanged();
            clearBlocks();
            // 스크롤이 멈춘 뒤에야 새 후보를 읽고 안정 시간을 셉니다.
            handler.removeCallbacks(scrollSettleRefresh);
            handler.postDelayed(scrollSettleRefresh, 700L);
            return;
        }
        if (type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                && type != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) return;
        // 키보드 자리는 창이 바뀌거나 새로 뜰 때만 잽니다. 글자가 바뀔 때마다
        // 창 목록을 읽으면 영상 자막·스크롤에서 배터리를 많이 씁니다.
        if (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            updateKeyboardTop();
        }
        CharSequence pkgCs = event.getPackageName();
        String pkg = pkgCs == null ? "" : pkgCs.toString();
        boolean pkgChanged = !pkg.isEmpty()
                && !pkg.equals(lastSeenPackage);
        if (!pkg.isEmpty()) lastSeenPackage = pkg;
        // 키보드와 시스템 창이 떠도 그 아래 금융·결제 화면 상태는 유지합니다.
        // 다만 블록은 화면이 바뀐 것으로 보고 버립니다.
        if (pkg.contains("systemui") || pkg.contains("inputmethod")) {
            markScreenChanged();
            if (keyboardTop > 0) clearBlocks();
            // 최근 앱·알림창(systemui)으로 옮기면 직접 듣기는 즉시
            // 끕니다. 키보드(inputmethod)는 같은 앱 안이라 그대로 둡니다.
            // 금융·민감 숨김 상태는 여기서 풀지 않습니다.
            // 알림창·최근 앱은 내용 변화로만 알려 오는 기기도 있어,
            // 앱이 바뀐 신호면 종류와 상관없이 직접 듣기를 끊습니다.
            if (pkg.contains("systemui")
                    && (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                            || pkgChanged)) {
                OverlayService.onForegroundAppChanged(pkg);
            }
            return;
        }
        if (pkg.equals(getPackageName())) {
            // 동치미 창·말풍선 움직임은 아래 화면 변화가 아닙니다.
            // 오버레이 창이 떴다는 이유만으로 금융 화면 숨김을 풀지 않습니다.
            // 설정·음성 화면이 실제로 앞에 왔을 때만 풉니다.
            CharSequence clsCs = event.getClassName();
            String cls = clsCs == null ? "" : clsCs.toString();
            if (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                    && (cls.contains("MainActivity")
                            || cls.contains("VoiceActivity"))) {
                clearBlocks();
                clearSensitiveUnlessOtherWindow();
            }
            return;
        }
        if (!pkg.isEmpty()) {
            foregroundPackage = pkg;
            foregroundAt = System.currentTimeMillis();
            // 분할 화면·일부 앱은 내용 변화만으로 앞 앱이 바뀝니다.
            // 그때도 직접 듣는 마이크가 다른 앱 위에 남지 않게 끊습니다.
            if (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                    || pkgChanged) {
                OverlayService.onForegroundAppChanged(pkg);
            }
        }
        // 화면이 바뀌었으니 확정 블록은 버리고 안정 시간을 다시 셉니다.
        markScreenChanged();
        // 화면 글자를 모으거나 저장하지 않고, 민감한 화면인지 여부만 판정합니다.
        boolean sensitive = evaluateSensitiveScreen(
                type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED);
        if (sensitive) {
            clearBlocks();
        } else {
            // 검사가 간격 때문에 건너뛰어졌으면 옛 결과만 믿지 않습니다.
            // 잠시 뒤 다시 검사하고, 블록 후보를 읽을 때도 직접 확인합니다.
            // 결제 화면이 내용 변화만으로 뜨는 경우가 있기 때문입니다.
            if (!sensitiveCheckFresh) {
                handler.removeCallbacks(sensitiveRecheck);
                handler.postDelayed(sensitiveRecheck, 650L);
            }
            refreshBlocks(false, sensitiveCheckFresh);
        }
    }

    /** 화면 변화 시각을 적고, 확정 블록이 있었으면 오버레이에 알립니다. */
    private void markScreenChanged() {
        long now = System.currentTimeMillis();
        lastBlockChangeAt = now;
        // 화면이 바뀌면 옛 후보를 그대로 확정하지 않습니다.
        // 다시 읽어 같은 배치임이 확인될 때부터 안정 시간을 셉니다.
        candidateSince = 0L;
        boolean hadConfirmed = !confirmedBlocks.isEmpty();
        confirmedBlocks = new java.util.ArrayList<>();
        if (hadConfirmed) {
            // 짧은 간격으로 화면이 또 바뀌어도 옛 블록으로 가는 행동은
            // 매번 끊어야 합니다. 알림을 건너뛰지 않습니다.
            lastBlockNotifyAt = now;
            OverlayService.onBlocksInvalidated();
        }
    }

    private void clearBlocks() {
        boolean had = !confirmedBlocks.isEmpty()
                || !candidateBlocks.isEmpty();
        candidateBlocks = new java.util.ArrayList<>();
        confirmedBlocks = new java.util.ArrayList<>();
        candidateSignature = "";
        candidatePackage = "";
        candidateSince = 0L;
        if (had) OverlayService.onBlocksInvalidated();
    }

    /**
     * 지금 화면의 아이콘·큰 텍스트 자리를 후보로 다시 읽습니다.
     * 배치가 그대로이고 화면 변화 없이 2.5초가 지났을 때만 확정합니다.
     * 금융·결제·비밀번호 화면과 키보드 위에서는 블록을 만들지 않습니다.
     */
    public java.util.List<TransparentBlocks.Block> refreshBlocksNow(
            int footOffsetPx) {
        if (footOffsetPx > 0) lastFootOffsetPx = footOffsetPx;
        refreshBlocks(true, false);
        return confirmedBlocks();
    }

    /** 확정된 블록만 돌려줍니다. 접근성이 꺼져 있으면 빈 목록입니다. */
    public java.util.List<TransparentBlocks.Block> confirmedBlocks() {
        if (sensitiveScreen || keyboardTop > 0) {
            return new java.util.ArrayList<>();
        }
        long now = System.currentTimeMillis();
        if (confirmedBlocks.isEmpty()
                && !candidateBlocks.isEmpty()
                && candidatePackage.equals(foregroundPackage)
                && TransparentBlocks.isStable(candidateSince,
                        lastBlockChangeAt, now)) {
            confirmedBlocks = new java.util.ArrayList<>(candidateBlocks);
        }
        return new java.util.ArrayList<>(confirmedBlocks);
    }

    private void refreshBlocks(boolean force, boolean alreadyChecked) {
        if (sensitiveScreen || keyboardTop > 0
                || !OverlayService.isRunning()) {
            if (sensitiveScreen || keyboardTop > 0) clearBlocks();
            return;
        }
        long now = System.currentTimeMillis();
        if (!force && now - lastBlockRefreshAt < 450L) return;
        lastBlockRefreshAt = now;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) {
            // 내용을 못 읽는 창에서는 블록을 만들지 않습니다.
            clearBlocks();
            return;
        }
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? foregroundPackage
                    : pkgCs.toString();
            if (pkg.equals(getPackageName())
                    || pkg.contains("systemui")
                    || pkg.contains("inputmethod")
                    || isFinancePackage(pkg)
                    || (!alreadyChecked
                            && detectSensitiveScreen(root, pkg))) {
                if (!pkg.equals(getPackageName())
                        && !pkg.contains("systemui")
                        && !pkg.contains("inputmethod")) {
                    setSensitiveScreen(true);
                }
                clearBlocks();
                return;
            }
            java.util.ArrayList<AccessibilityNodeInfo> nodes =
                    new java.util.ArrayList<>();
            collect(root, nodes, 0);
            java.util.List<TransparentBlocks.Candidate> candidates =
                    new java.util.ArrayList<>();
            for (AccessibilityNodeInfo node : nodes) {
                if (node.isPassword()) continue;
                Rect r = new Rect();
                node.getBoundsInScreen(r);
                if (r.width() <= 0 || r.height() <= 0) continue;
                TransparentBlocks.Candidate c =
                        new TransparentBlocks.Candidate(
                                r.left, r.top, r.right, r.bottom);
                CharSequence cls = node.getClassName();
                c.className = cls == null ? "" : cls.toString();
                CharSequence text = node.getText();
                CharSequence desc = node.getContentDescription();
                // 이름은 발판 판정에만 쓰고 저장하지 않습니다.
                // 글자와 설명 한쪽에만 광고·검색 이름이 있어도 놓치지 않습니다.
                c.text = ((text == null ? "" : text.toString()) + " "
                        + (desc == null ? "" : desc.toString())).trim();
                c.clickable = node.isClickable();
                c.editable = node.isEditable();
                c.password = node.isPassword();
                c.checkable = node.isCheckable();
                c.scrollable = node.isScrollable();
                c.visible = node.isVisibleToUser();
                candidates.add(c);
            }
            recycleCollected(nodes, root);
            android.util.DisplayMetrics dm =
                    getResources().getDisplayMetrics();
            int footOffset = lastFootOffsetPx > 0 ? lastFootOffsetPx
                    : Math.round(232 * dm.density);
            // "homework" 같은 일반 패키지를 바탕화면으로 보지 않습니다.
            boolean launcher = pkg.contains("launcher")
                    || pkg.endsWith(".home")
                    || pkg.contains(".home.");
            java.util.List<TransparentBlocks.Block> blocks =
                    TransparentBlocks.filter(candidates, dm.widthPixels,
                            dm.heightPixels, dm.density, launcher,
                            footOffset);
            String signature = TransparentBlocks.signature(pkg, blocks);
            if (signature.equals(candidateSignature) && candidateSince == 0L) {
                // 화면 변화 뒤 다시 읽었는데 배치가 그대로입니다.
                // 지금부터 안정 시간을 새로 셉니다.
                candidatePackage = pkg;
                candidateBlocks = blocks;
                candidateSince = now;
            } else if (!signature.equals(candidateSignature)) {
                // 배치가 바뀌면 안정 시간을 처음부터 다시 셉니다.
                candidateSignature = signature;
                candidatePackage = pkg;
                candidateBlocks = blocks;
                candidateSince = now;
                boolean hadConfirmed = !confirmedBlocks.isEmpty();
                confirmedBlocks = new java.util.ArrayList<>();
                if (hadConfirmed) OverlayService.onBlocksInvalidated();
            } else if (TransparentBlocks.isStable(candidateSince,
                    lastBlockChangeAt, now)) {
                confirmedBlocks = new java.util.ArrayList<>(blocks);
            }
        } catch (Exception ignored) {
            clearBlocks();
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /** 현재 창이 금융·결제·비밀번호 화면인지 판정해 오버레이에 알립니다. */
    private boolean evaluateSensitiveScreen(boolean force) {
        // 떨어진 옛 인스턴스의 늦은 검사는 표시를 내리지도,
        // 이름 호출을 잇지도 않습니다.
        if (!bound || running != this) return sensitiveScreen;
        long now = System.currentTimeMillis();
        // 화면 전체를 훑는 검사는 너무 자주 하지 않습니다. 새 창이 뜨면
        // force로 바로 검사하므로 결제 화면 진입은 늦지 않습니다.
        if (!force && now - lastSensitiveCheckAt < 600L) {
            sensitiveCheckFresh = false;
            return sensitiveScreen;
        }
        sensitiveCheckFresh = true;
        lastSensitiveCheckAt = now;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) {
            // 보안 창으로 내용을 못 읽는 금융 앱에서는 숨긴 상태를 유지합니다.
            if (isFinancePackageName(foregroundPackage)) {
                setSensitiveScreen(true);
                return true;
            }
            String fg = foregroundPackage == null ? "" : foregroundPackage;
            // 앞 앱 기록이 비어 있으면 무엇이 앞에 있는지 모르는
            // 것입니다. 업데이트·재시작 직후 보안 창이 앞에 있어도
            // 일반 창으로 보고 표시를 내리면 안 됩니다.
            boolean ordinary = fg.equals(getPackageName())
                    || fg.contains("launcher") || fg.contains("systemui")
                    || fg.contains("inputmethod");
            if (ordinary) {
                // 앞 창을 못 읽는 동안 옆 창에 금융·보안 창이
                // 있는지도 함께 봅니다. 옆 창 확인이 끝나기 전에는
                // 확인 불가 표시를 내리지 않습니다.
                if (otherSensitiveWindowVisible()) {
                    setSensitiveScreen(true);
                    return true;
                }
                if (OverlayService.unverifiableHold()) {
                    return sensitiveScreen;
                }
                rootNullSince = 0L;
                if (unverifiableMicStopped && !sensitiveScreen) {
                    unverifiableMicStopped = false;
                    OverlayService.resumeWakeAfterUnverifiableClear();
                }
            } else {
                // 내용을 못 읽는 보안 창이 이어지면 결제·인증 창으로 보고
                // 숨습니다. 화면 글자에 기대지 않는 판정입니다.
                if (rootNullSince == 0L) {
                    rootNullSince = now;
                    // 숨김 판정이 확정될 때까지 마이크를 켜 두지
                    // 않습니다. 확인 불가 창이 뜬 순간 바로 끕니다.
                    unverifiableMicStopped = true;
                    OverlayService.stopListeningForUnverifiableWindow();
                    handler.postDelayed(
                            () -> evaluateSensitiveScreen(true), 900L);
                } else if (now - rootNullSince > 800L) {
                    setSensitiveScreen(true);
                    return true;
                }
            }
            return sensitiveScreen;
        }
        rootNullSince = 0L;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? foregroundPackage : pkgCs.toString();
            if (pkg.contains("systemui") || pkg.contains("inputmethod")) {
                return sensitiveScreen;
            }
            if (pkg.equals(getPackageName())) {
                boolean other = otherSensitiveWindowVisible();
                setSensitiveScreen(other);
                if (!other && unverifiableMicStopped) {
                    unverifiableMicStopped = false;
                    OverlayService.resumeWakeAfterUnverifiableClear();
                }
                return other;
            }
            boolean sensitive = detectSensitiveScreen(root, pkg);
            if (!sensitive) sensitive = otherSensitiveWindowVisible(pkg);
            setSensitiveScreen(sensitive);
            if (!sensitive && unverifiableMicStopped) {
                unverifiableMicStopped = false;
                OverlayService.resumeWakeAfterUnverifiableClear();
            }
            return sensitive;
        } catch (Exception e) {
            // 판정에 실패하면 기존 숨김 상태를 풀지 않고, 확인할
            // 수 없는 창으로 보고 마이크도 바로 끕니다.
            unverifiableMicStopped = true;
            OverlayService.stopListeningForUnverifiableWindow();
            return sensitiveScreen;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }

    /** 옆 창에 금융·결제·비밀번호 화면이 보이는지 봅니다. */
    private boolean otherSensitiveWindowVisible() {
        return otherSensitiveWindowVisible(null);
    }

    private boolean otherSensitiveWindowVisible(String excludePkg) {
        if (!bound || running != this) return sensitiveScreen;
        boolean unverifiableWindow = false;
        try {
            java.util.List<AccessibilityWindowInfo> windows = getWindows();
            if (windows == null) {
                // 창 목록을 못 읽으면 확인할 수 없는 상태입니다.
                // 숨김을 풀지 않을 뿐 아니라 마이크도 바로 끕니다.
                if (!unverifiableMicStopped) {
                    unverifiableMicStopped = true;
                    OverlayService.stopListeningForUnverifiableWindow();
                }
                return sensitiveScreen;
            }
            for (AccessibilityWindowInfo w : windows) {
                if (w == null) continue;
                try {
                    if (w.getType()
                            == AccessibilityWindowInfo.TYPE_INPUT_METHOD) {
                        continue;
                    }
                    AccessibilityNodeInfo root = w.getRoot();
                    if (root == null) {
                        // 분할 화면 옆의 보안 창(금융 앱 등)은 내용을
                        // 못 읽어 뿌리가 없을 수 있습니다. 확인할 수
                        // 없는 앱 창이 있으면 숨김을 풀지 않습니다.
                        // 키보드·시스템·구분선 창은 앱 창이 아닙니다.
                        if (w.getType()
                                == AccessibilityWindowInfo.TYPE_APPLICATION) {
                            unverifiableWindow = true;
                        }
                        continue;
                    }
                    try {
                        CharSequence pkgCs = root.getPackageName();
                        String pkg = pkgCs == null ? ""
                                : pkgCs.toString();
                        if (pkg.isEmpty()) {
                            if (w.getType()
                                    == AccessibilityWindowInfo
                                            .TYPE_APPLICATION) {
                                unverifiableWindow = true;
                            }
                            continue;
                        }
                        if (pkg.equals(getPackageName())
                                || pkg.equals(excludePkg)
                                || pkg.contains("systemui")
                                || pkg.contains("inputmethod")) {
                            continue;
                        }
                        if (isFinancePackage(pkg)
                                || detectSensitiveScreen(root, pkg)) {
                            otherRootNullSince = 0L;
                            return true;
                        }
                    } finally {
                        try { root.recycle(); } catch (Exception ignored) { }
                    }
                } finally {
                    try { w.recycle(); } catch (Exception ignored) { }
                }
            }
        } catch (Exception ignored) {
            // 판정에 실패하면 기존 숨김 상태를 풀지 않고, 확인할
            // 수 없는 창으로 보고 마이크도 바로 끕니다.
            unverifiableMicStopped = true;
            OverlayService.stopListeningForUnverifiableWindow();
            return sensitiveScreen;
        }
        if (!unverifiableWindow) {
            otherRootNullSince = 0L;
            if (unverifiableMicStopped && !sensitiveScreen) {
                unverifiableMicStopped = false;
                OverlayService.resumeWakeAfterUnverifiableClear();
            }
            return false;
        }
        // 창이 뜨는 순간의 일시적인 빈 뿌리로 바로 숨지는 않되,
        // 확인할 수 없는 옆 창이 이어지면 보안 창으로 보고 숨습니다.
        // 그 사이에는 기존 숨김 상태를 풀지 않고 다시 검사합니다.
        long now = System.currentTimeMillis();
        if (otherRootNullSince == 0L) {
            otherRootNullSince = now;
            // 옆 보안 창일 수 있는 확인 불가 창이 뜬 순간, 숨김
            // 판정이 확정될 때까지 기다리지 않고 마이크를 끕니다.
            unverifiableMicStopped = true;
            OverlayService.stopListeningForUnverifiableWindow();
            handler.postDelayed(
                    () -> evaluateSensitiveScreen(true), 900L);
            return sensitiveScreen;
        }
        if (now - otherRootNullSince > 800L) return true;
        return sensitiveScreen;
    }

    /** 옆 창이 민감하지 않을 때만 숨김을 풉니다. */
    private void clearSensitiveUnlessOtherWindow() {
        setSensitiveScreen(otherSensitiveWindowVisible());
    }

    private boolean detectSensitiveScreen(AccessibilityNodeInfo root, String pkg) {
        if (isFinancePackage(pkg)) return true;
        java.util.ArrayList<AccessibilityNodeInfo> nodes =
                new java.util.ArrayList<>();
        collect(root, nodes, 0);
        try {
            java.util.Set<String> weakLabels = new java.util.HashSet<>();
            java.util.Set<String> digitKeys = new java.util.HashSet<>();
            boolean hasDeleteKey = false;
            boolean hasOperatorKey = false;
            boolean hasCallKey = false;
            boolean hasWebView = false;
            int editableCount = 0;
            for (AccessibilityNodeInfo node : nodes) {
                if (node.isPassword()) return true;
                if (node.isEditable()) editableCount++;
                CharSequence clsCs = node.getClassName();
                String cls = clsCs == null ? "" : clsCs.toString();
                if (cls.contains("WebView")) hasWebView = true;
                // 비밀번호·핀패드 전용 부품 이름은 글자 없이도 민감 화면입니다.
                if (cls.contains("Password") || cls.contains("PinPad")
                        || cls.contains("SecureKeypad")
                        || cls.contains("SecureKeyboard")) {
                    return true;
                }
                CharSequence hint = node.getHintText();
                CharSequence desc = node.getContentDescription();
                CharSequence viewId = node.getViewIdResourceName();
                if (isSensitiveViewId(viewId == null ? null
                        : viewId.toString())) {
                    return true;
                }
                String[] labels = {
                        hint == null ? null : hint.toString(),
                        desc == null ? null : desc.toString(),
                        viewId == null ? null : viewId.toString()};
                for (String label : labels) {
                    if (SensitiveGuard.isSensitiveScreenLabel(label)) {
                        return true;
                    }
                    weakLabels.addAll(
                            SensitiveGuard.weakSensitiveScreenLabels(label));
                }
                // 입력칸 이름이 카드·계좌·인증·비밀번호면 바로 숨습니다.
                if (node.isEditable()
                        && (SensitiveGuard.isSensitiveInputLabel(
                                hint == null ? null : hint.toString())
                        || SensitiveGuard.isSensitiveInputLabel(
                                desc == null ? null : desc.toString()))) {
                    return true;
                }
                CharSequence rawText = node.getText();
                String raw = rawText == null ? "" : rawText.toString().trim();
                // 가려진 비밀번호 점(●●●)이 보이면 입력 중인 민감 화면입니다.
                if (raw.matches("[●•\\*]{3,}")) return true;
                if (node.isClickable()) {
                    String key = raw.isEmpty()
                            ? (desc == null ? "" : desc.toString().trim())
                            : raw;
                    if (key.matches("\\d(번)?")) {
                        digitKeys.add(key.substring(0, 1));
                    }
                    String flatKey = key.replace(" ", "");
                    if (flatKey.contains("전체삭제") || flatKey.contains("지우기")
                            || flatKey.contains("전체지우기")
                            || flatKey.equals("⌫") || flatKey.equals("←")
                            || flatKey.equalsIgnoreCase("delete")
                            || flatKey.equalsIgnoreCase("backspace")) {
                        hasDeleteKey = true;
                    }
                    if (key.equals("+") || key.equals("-") || key.equals("×")
                            || key.equals("÷") || key.equals("=")
                            || key.equals("*") || key.equals("/")) {
                        hasOperatorKey = true;
                    }
                    if (flatKey.contains("통화") || flatKey.contains("전화걸기")
                            || key.equalsIgnoreCase("call")) {
                        hasCallKey = true;
                    }
                }
                // 입력칸이 아닌 짧은 제목·버튼 이름만 봅니다. 값은 저장하거나 말하지 않습니다.
                // 카카오톡 메시지처럼 긴 글 속 "인증번호" 같은 말만으로는 숨지 않습니다.
                // 누를 수 있거나 아주 짧은 제목일 때만 화면 이름으로 봅니다.
                if (!node.isEditable()) {
                    CharSequence text = node.getText();
                    if (text != null && text.length() <= 80
                            && (node.isClickable() || text.length() <= 24)) {
                        if (SensitiveGuard.isSensitiveScreenLabel(
                                text.toString())) {
                            return true;
                        }
                        weakLabels.addAll(SensitiveGuard
                                .weakSensitiveScreenLabels(text.toString()));
                    }
                }
                // 약한 결제 이름이 두 가지 이상 같이 보이면 결제 화면입니다.
                if (weakLabels.size() >= 2) return true;
            }
            // 숫자 키패드 모양입니다. 계산기(연산자)와 전화 걸기(통화 버튼)는
            // 빼고, 지우기만 있는 숫자판은 비밀번호 키패드로 봅니다.
            if (digitKeys.size() >= 8 && !hasOperatorKey && !hasCallKey
                    && hasDeleteKey) {
                return true;
            }
            // 결제 이름 하나와 입력칸이 함께 있는 웹 결제창입니다.
            if (!weakLabels.isEmpty() && editableCount >= 1 && hasWebView) {
                return true;
            }
            if (!weakLabels.isEmpty() && editableCount >= 2) return true;
            return false;
        } finally {
            recycleCollected(nodes, root);
        }
    }

    /** 부품 이름(id)이 비밀번호·인증 입력임을 가리키는지 낱말 단위로 봅니다. */
    private static boolean isSensitiveViewId(String viewId) {
        if (viewId == null || viewId.isEmpty()) return false;
        String id = viewId.toLowerCase(java.util.Locale.US);
        String[] contains = {"password", "passwd",
                "cardnumber", "card_number", "accountnumber",
                "account_number", "securekeypad", "pinpad", "authcode",
                "auth_code", "certification", "billingpassword"};
        for (String key : contains) {
            if (id.contains(key)) return true;
        }
        // otp·cvv·cvc·pin·pwd는 낱말로만 봅니다. "hotpot" 속 otp,
        // 운동 앱 "cardio" 같은 일반 이름으로 숨지 않게 하기 위해서입니다.
        for (String token : id.split("[^a-z0-9]+")) {
            if (token.equals("pin") || token.equals("pwd")
                    || token.equals("otp") || token.equals("cvv")
                    || token.equals("cvc")
                    || token.matches("(otp|cvv|cvc)\\d+")) return true;
        }
        return false;
    }

    /** collect로 얻은 자식 노드를 돌려줍니다. 뿌리는 부른 쪽이 돌려줍니다. */
    private static void recycleCollected(
            java.util.List<AccessibilityNodeInfo> nodes,
            AccessibilityNodeInfo keep) {
        if (nodes == null) return;
        for (AccessibilityNodeInfo node : nodes) {
            if (node != null && node != keep) {
                try { node.recycle(); } catch (Exception ignored) { }
            }
        }
    }

    @Override
    public void onInterrupt() {
        keyboardTop = -1;
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        bound = false;
        // 예약된 재검사·늦은 약속이 떨어진 뒤에 실행돼 확인 불가
        // 표시를 내리지 않게 모두 취소합니다.
        handler.removeCallbacksAndMessages(null);
        if (running == this) {
            // 금융 화면을 알아채지 못하는 상태에서는 상시 마이크를 바로
            // 끄고, 접근성이 다시 켜질 때까지 되살리지 않습니다.
            // 새 인스턴스가 이미 붙어 있으면 옛 인스턴스의 종료로
            // 무장을 풀지 않습니다.
            OverlayService.onAccessibilityOff();
            running = null;
            keyboardTop = -1;
            // 접근성이 꺼지면 블록은 없습니다.
            clearBlocks();
            // 금융 화면에서 접근성이 꺼졌으면 숨김을 풀지 않습니다.
            // 동치미 설정을 열면 noteOwnMainForeground가 풉니다.
            if (!sensitiveScreen) {
                foregroundPackage = "";
            }
        }
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        bound = false;
        handler.removeCallbacksAndMessages(null);
        if (running == this) {
            OverlayService.onAccessibilityOff();
            running = null;
            keyboardTop = -1;
            clearBlocks();
            if (!sensitiveScreen) {
                foregroundPackage = "";
            }
        }
        super.onDestroy();
    }

    private static boolean isDangerous(String name) {
        if (name == null) return true;
        // "결 제하기", "매 수"처럼 띄어 쓴 위험 단어도 잡습니다.
        String flat = normalize(name).toLowerCase(java.util.Locale.US);
        String[] danger = {"보내기", "결제", "삭제", "송금", "이체", "전송", "매수", "매도",
                "주문", "잔고", "거래내역", "구매", "출금", "환전", "대출", "비밀번호",
                "확인", "승인", "동의", "완료", "신청", "가입", "해지", "제거", "지우기",
                "납부", "체결", "매매", "인출", "충전", "구독", "입금", "상환", "인증번호"};
        for (String d : danger) if (flat.contains(d)) return true;
        // 영문은 낱말 단위로 봅니다. "border" 속 order, "sender" 속 send,
        // "seller" 속 sell 같은 일반 이름은 위험한 버튼이 아닙니다.
        String[] dangerWords = {"send", "pay", "payment", "delete", "transfer",
                "buy", "sell", "order", "confirm", "approve", "checkout",
                "purchase", "submit", "withdraw", "remove", "trade",
                "cancel", "unsubscribe", "verify", "authorize",
                "authenticate", "agree", "subscribe", "register",
                "charge", "deposit", "loan", "password", "passcode",
                "otp", "pin"};
        for (String token : name.toLowerCase(java.util.Locale.US)
                .split("[^a-z]+")) {
            for (String d : dangerWords) if (token.equals(d)) return true;
        }
        return false;
    }

    /** 글자와 설명을 모두 봅니다. 한쪽에만 위험 단어가 있어도 잡기 위해서입니다. */
    private static String nodeText(AccessibilityNodeInfo node) {
        if (node == null || node.isPassword()) return null;
        CharSequence t = node.getText();
        CharSequence d = node.getContentDescription();
        if (t == null && d == null) return null;
        String text = (t == null ? "" : t.toString()) + " "
                + (d == null ? "" : d.toString());
        return SensitiveGuard.containsSensitiveValue(text) ? null : text;
    }

    private static boolean nodeHasSensitiveValue(AccessibilityNodeInfo node) {
        if (node == null) return false;
        if (node.isPassword()) return true;
        CharSequence t = node.getText();
        CharSequence d = node.getContentDescription();
        return SensitiveGuard.containsSensitiveValue(
                t == null ? null : t.toString())
                || SensitiveGuard.containsSensitiveValue(
                        d == null ? null : d.toString());
    }

    /** 패키지 이름만으로 금융·결제 앱인지 봅니다. 오버레이도 같은 기준을 씁니다. */
    public static boolean isFinancePackageName(String pkg) {
        if (pkg == null) return false;
        String p = pkg.toLowerCase(java.util.Locale.US);
        // 패키지 조각 단위로 봅니다. "hanabi"(불꽃) 속 hana, "coingame" 속 coin,
        // "stockphoto" 속 stock 같은 일반 앱에서 사라지지 않게 하기 위해서입니다.
        String[] segments = p.split("\\.");
        String[] exact = {"toss", "bank", "securities", "stock", "stocks",
                "invest", "investment", "asset", "capital", "insurance",
                "crypto", "coin", "hana", "woori", "ibk", "sks", "nhqv",
                "kbsec", "dbfi", "lssec", "hanaw", "spay", "samsungpay",
                "lpay", "cu", "mg", "kfcc"};
        String[] prefix = {"kbstar", "shinhan", "nhbank", "samsungpop",
                "miraeasset", "kiwoom", "truefriend", "koreainvestment",
                "upbit", "dunamu", "bithumb", "coinone", "kakaobank",
                "kakaopay", "naverpay", "payco", "meritz", "daishin",
                "eugenefn", "hanabank", "hanacard", "hanainsure",
                "wooribank", "wooricard", "tossbank", "tosspay",
                "tossinvest", "tosssecurities", "shcard", "kbcard",
                "samsungcard", "hyundaicard", "lottecard", "bccard",
                "nhcard", "citibank", "scbank", "suhyup", "shinhyup",
                "sksec", "shinyoung", "ibks", "samsunglife",
                "hanwhalife", "kyobolife", "tongyanglife", "epostbank"};
        String[] contains = {"bank", "securities", "insurance",
                "investment", "card", "payment", "wallet", "banking"};
        for (String segment : segments) {
            for (String k : exact) if (segment.equals(k)) return true;
            for (String k : prefix) if (segment.startsWith(k)) return true;
            for (String k : contains) {
                if (segment.contains(k)
                        && !segment.contains("game")
                        && !segment.contains("photo")
                        && !segment.contains("piggy")
                        && !segment.contains("riverbank")
                        && !segment.contains("foodbank")
                        && !segment.contains("embank")
                        && !segment.contains("flashcard")
                        && !segment.contains("postcard")
                        && !segment.contains("greetingcard")
                        && !segment.contains("businesscard")
                        && !segment.contains("giftcard")
                        && !segment.contains("scorecard")
                        && !segment.contains("wildcard")
                        && !segment.contains("discard")
                        && !segment.contains("cardio")
                        && !segment.contains("cardnews")
                        && !segment.contains("banknote")
                        && !segment.contains("bankrupt")
                        && !segment.contains("cardgame")) return true;
            }
        }
        return false;
    }

    // 금융 앱 안에서는 열어만 주고, 안쪽 버튼은 누르지 않습니다.
    private boolean isFinancePackage(String pkg) {
        return isFinanceApp(this, pkg);
    }

    /**
     * 패키지 이름과 앱 이름으로 금융·결제 앱인지 봅니다.
     * 직접 열어 달라고 할 때 오버레이가 먼저 숨을지 정할 때도 씁니다.
     */
    public static boolean isFinanceApp(Context ctx, String pkg) {
        if (isFinancePackageName(pkg)) return true;
        if (pkg == null || ctx == null) return false;
        // 패키지명으로 못 잡는 금융 앱은 앱 이름으로 한 번 더 봅니다.
        try {
            CharSequence label = ctx.getPackageManager()
                    .getApplicationLabel(ctx.getPackageManager()
                            .getApplicationInfo(pkg, 0));
            String name = label == null ? "" : label.toString();
            return isFinanceName(name);
        } catch (Exception ignored) { }
        return false;
    }

    /** 앱 이름·말한 이름이 금융 앱을 가리키는지 봅니다. */
    public static boolean isFinanceName(String name) {
        if (name == null) return false;
        String flat = name.replace(" ", "");
        if (flat.isEmpty() || flat.contains("페이스북")) return false;
        // "토스트"는 토스가 아닙니다.
        String cleaned = flat.replace("토스트", "");
        String[] keys = {"은행", "뱅크", "증권", "보험", "캐피탈", "저축",
                "자산운용", "거래소", "토스", "업비트", "빗썸", "코인원",
                "키움", "미래에셋", "카카오페이", "네이버페이", "삼성페이",
                "페이코", "엘페이", "신용협동조합", "새마을금고"};
        for (String k : keys) if (cleaned.contains(k)) return true;
        if (flat.endsWith("페이") || flat.contains("페이·")) return true;
        if (flat.contains("카드") && !flat.contains("게임")
                && !flat.contains("카드뉴스") && !flat.contains("포토카드")
                && !flat.contains("명함") && !flat.contains("기프트카드")) {
            return true;
        }
        if (flat.contains("투자") && !flat.contains("게임")) return true;
        return false;
    }

    /** 자주 누르는 이름과 자리를 이 기기 안에만 기억합니다. 밖으로 보내지 않습니다. */
    private void learn(String name, String pkg, Rect bounds) {
        if (name == null || isDangerous(name)
                || SensitiveGuard.containsSensitiveValue(name)
                || sensitiveScreen || isFinancePackage(pkg)) return;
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
        if (name == null || name.trim().isEmpty() || isDangerous(name)
                || SensitiveGuard.containsSensitiveValue(name)
                || SensitiveGuard.longestDigitRun(name) >= 6
                || evaluateSensitiveScreen(false)) return null;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (pkg.equals(getPackageName())) return null;
            // 금융 앱 안쪽에서는 잔고·거래를 읽거나 버튼을 누르지 않습니다.
            if (isFinancePackage(pkg) || detectSensitiveScreen(root, pkg)) {
                setSensitiveScreen(true);
                return null;
            }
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
                String text = nodeText(node);
                if (text == null) continue;
                String t = text.trim();
                if (isDangerous(t)) continue;
                int score = t.equals(name.trim()) ? 4 : (t.contains(name.trim()) ? 1 : 0);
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
            if (best == null) {
                recycleCollected(found, null);
                return null;
            }
            Rect bounds = new Rect();
            best.getBoundsInScreen(bounds);
            // 누를 수 있는 부모 줄이 있으면 그 줄 전체 자리를 씁니다.
            java.util.ArrayList<AccessibilityNodeInfo> parents =
                    new java.util.ArrayList<>();
            AccessibilityNodeInfo parent = best.getParent();
            int depth = 0;
            while (parent != null && depth < 6) {
                parents.add(parent);
                if (parent.isClickable()) {
                    Rect pr = new Rect();
                    parent.getBoundsInScreen(pr);
                    if (pr.width() > bounds.width()) bounds = pr;
                    break;
                }
                parent = parent.getParent();
                depth++;
            }
            recycleCollected(parents, null);
            recycleCollected(found, null);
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
            String cs = nodeText(node);
            if (cs == null) continue;
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (!Rect.intersects(r, bounds)) continue;
            String t = cs.toString();
            if (isDangerous(t)) {
                recycleCollected(nodes, root);
                return false;
            }
            if (normalize(t).contains(normalize(name))) sameName = true;
        }
        recycleCollected(nodes, root);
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
            String cs = nodeText(node);
            if (cs == null) continue;
            String text = normalize(cs.toString());
            if (text.length() < 2) continue;
            int score = 0;
            if (text.equals(target)) score = 100;
            else if (text.contains(target)) score = 85;
            // 화면 글자가 말한 이름보다 많이 짧으면 다른 사람일 수 있어 누르지 않습니다.
            else if (target.contains(text) && text.length() >= 3
                    && text.length() >= target.length() - 1) score = 70;
            // 앞부분만 같은 이름은 다른 사람일 수 있어 누르지 않습니다.
            if (isDangerous(cs.toString())) continue;
            if (score <= bestScore) continue;
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() <= 0 || r.height() <= 0) continue;
            bestScore = score;
            best = node;
        }
        if (best == null || bestScore < 50) {
            recycleCollected(nodes, root);
            return null;
        }
        Rect bounds = new Rect();
        best.getBoundsInScreen(bounds);
        java.util.ArrayList<AccessibilityNodeInfo> parents =
                new java.util.ArrayList<>();
        AccessibilityNodeInfo parent = best.getParent();
        int depth = 0;
        while (parent != null && depth < 6) {
            parents.add(parent);
            if (parent.isClickable()) {
                Rect pr = new Rect();
                parent.getBoundsInScreen(pr);
                if (pr.width() > bounds.width()) bounds = pr;
                break;
            }
            parent = parent.getParent();
            depth++;
        }
        recycleCollected(parents, null);
        recycleCollected(nodes, root);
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
        if (evaluateSensitiveScreen(false)) return null;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkg = root.getPackageName();
            if (pkg == null || !"com.google.android.youtube".contentEquals(pkg)) return null;
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            Rect play = null;
            for (AccessibilityNodeInfo node : nodes) {
                if (nodeHasSensitiveValue(node)) {
                    recycleCollected(nodes, root);
                    return null;
                }
                String cs = nodeText(node);
                if (cs == null) continue;
                String t = cs.trim();
                // 일시중지가 재생보다 뒤에 있어도 이미 재생 중이면 누르지 않습니다.
                if (t.equals("일시중지") || t.equalsIgnoreCase("Pause")) {
                    recycleCollected(nodes, root);
                    return null;
                }
                if (play == null
                        && (t.equals("재생") || t.equalsIgnoreCase("Play"))) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.width() > 0 && r.height() > 0) play = r;
                }
            }
            recycleCollected(nodes, root);
            return play;
        } catch (Exception e) {
            return null;
        } finally {
            try { root.recycle(); } catch (Exception ignored) { }
        }
    }


    /**
     * 합성 터치가 닿을 자리가 동치미 창이나 금융 창에 덮여 있는지 봅니다.
     * 분할·팝업으로 설정 창이 옆에 떠 있으면, 다른 앱 자리로 보낸
     * 터치가 이름 호출 켜기·다시 말하기 버튼에 닿아 마이크를
     * 켜면 안 됩니다. 창 목록을 못 읽으면 덮인 것으로 봅니다.
     */
    private boolean pointCoveredByOwnOrFinance(float x, float y) {
        try {
            java.util.List<AccessibilityWindowInfo> windows = getWindows();
            if (windows == null) return true;
            for (AccessibilityWindowInfo w : windows) {
                if (w == null) continue;
                try {
                    if (w.getType()
                            != AccessibilityWindowInfo.TYPE_APPLICATION) {
                        continue;
                    }
                    Rect r = new Rect();
                    w.getBoundsInScreen(r);
                    if (!r.contains(Math.round(x), Math.round(y))) {
                        continue;
                    }
                    AccessibilityNodeInfo root = w.getRoot();
                    if (root == null) {
                        // 덮인 창이 무엇인지 모르면 터치를 보내지 않습니다.
                        return true;
                    }
                    try {
                        CharSequence pkgCs = root.getPackageName();
                        String pkg = pkgCs == null ? ""
                                : pkgCs.toString();
                        if (isFinancePackage(pkg)) return true;
                        if (pkg.equals(getPackageName())) {
                            // 무파 오버레이 창은 합성 터치 때 터치
                            // 통과로 바뀌므로 제외합니다. 설정·음성
                            // 화면은 팝업으로 작게 떠도 막습니다.
                            // 화면 창 뿌리는 DecorView(FrameLayout의
                            // 자손)라 오버레이 뿌리(LinearLayout·
                            // TextView)와 구분됩니다. 뿌리 이름이
                            // DecorView로 오는 기기에서도 팝업으로
                            // 작게 뜬 설정·음성 창을 막습니다.
                            CharSequence clsCs = root.getClassName();
                            String cls = clsCs == null ? ""
                                    : clsCs.toString();
                            if (cls.contains("FrameLayout")
                                    || cls.contains("DecorView")) {
                                return true;
                            }
                            android.util.DisplayMetrics dm =
                                    getResources()
                                            .getDisplayMetrics();
                            if (r.width() > dm.widthPixels * 0.55f
                                    || r.height()
                                            > dm.heightPixels * 0.55f) {
                                return true;
                            }
                        }
                    } finally {
                        try { root.recycle(); } catch (Exception ignored) { }
                    }
                } finally {
                    try { w.recycle(); } catch (Exception ignored) { }
                }
            }
            return false;
        } catch (Exception e) {
            return true;
        }
    }

    /** 찾은 자리 가운데를 눌러 엽니다. 누르기 직전에 화면이 바뀌지 않았는지 다시 봅니다. */
    public boolean tapBounds(Rect bounds) {
        return tapBounds(bounds, null);
    }

    public boolean tapBounds(Rect bounds, String expectedName) {
        // 확인할 수 없는 옆 창이 있으면 합성 터치를 보내지
        // 않습니다. 옆 창이 보안 창인지 모르는 채 누르면 안 됩니다.
        if (bounds == null || evaluateSensitiveScreen(true)
                || OverlayService.unverifiableHold()) return false;
        // 키보드 아래에 가려진 자리는 누르지 않습니다. 키보드 글자가 눌리면 안 됩니다.
        if (keyboardTop > 0 && bounds.centerY() >= keyboardTop) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        // 현재 화면을 확인하지 못하면 누르지 않습니다.
        if (root == null) return false;
        {
            try {
                CharSequence pkgCs = root.getPackageName();
                String pkg = pkgCs == null ? "" : pkgCs.toString();
                if (pkg.equals(getPackageName()) || isFinancePackage(pkg)
                        || detectSensitiveScreen(root, pkg)) {
                    if (!pkg.equals(getPackageName())) setSensitiveScreen(true);
                    return false;
                }
                java.util.ArrayList<AccessibilityNodeInfo> nodes =
                        new java.util.ArrayList<>();
                collect(root, nodes, 0);
                boolean sameName = expectedName == null;
                for (AccessibilityNodeInfo node : nodes) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (!Rect.intersects(r, bounds)) continue;
                    if (nodeHasSensitiveValue(node)) {
                        recycleCollected(nodes, root);
                        return false;
                    }
                    String cs = nodeText(node);
                    if (cs == null) continue;
                    String t = cs;
                    // 화면이 바뀌어 위험한 버튼이 그 자리에 왔으면 누르지 않습니다.
                    if (isDangerous(t)) {
                        recycleCollected(nodes, root);
                        return false;
                    }
                    if (expectedName != null
                            && (normalize(t).contains(normalize(expectedName))
                            || ("재생".equals(expectedName)
                                && t.trim().equalsIgnoreCase("Play")))) {
                        sameName = true;
                    }
                }
                recycleCollected(nodes, root);
                if (!sameName) return false;
            } catch (Exception e) {
                return false;
            } finally {
                try { root.recycle(); } catch (Exception ignored) { }
            }
        }
        float x = bounds.centerX();
        float y = bounds.centerY();
        if (pointCoveredByOwnOrFinance(x, y)) return false;
        Path path = new Path();
        path.moveTo(x, y);
        GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(path, 0, 90))
                .build();
        // 합성 터치가 무파 창에 닿아 두 번 누르기로 세어지거나
        // 아래 앱 대신 무파가 눌리지 않게, 잠깐 터치를 통과시킵니다.
        OverlayService.beginSyntheticTap();
        try {
            return dispatchGesture(gesture, null, null);
        } catch (Exception e) {
            return false;
        } finally {
            OverlayService.endSyntheticTap();
        }
    }

    /**
     * 화면을 한 칸 내리거나 올립니다. 딸기가 점프해 착지할 때마다 한 번씩 부릅니다.
     * 내리기 = 아래 내용이 보이게 위로 쓸어 올리기, 올리기 = 반대입니다.
     */
    public boolean scrollScreen(boolean down) {
        // 플레이판은 접근성을 이미 열린 화면에서 한 번 눌러 주기로 축소합니다.
        if (Flavor.PLAY || evaluateSensitiveScreen(true)
                || OverlayService.unverifiableHold()) return false;
        String pkg = currentPackage();
        if (pkg.equals(getPackageName()) || isFinancePackage(pkg)) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        // 내용을 못 읽는 보안·확인 불가 창에서는 손가락 쓸기
        // 흉내도 보내지 않습니다. 금융·결제 화면 위에서 쓸기가
        // 닿으면 안 되고, 앞 앱 기록이 옛 값일 수 있습니다.
        if (root == null) return false;
        {
            try {
                CharSequence rootPkgCs = root.getPackageName();
                String rootPkg = rootPkgCs == null ? ""
                        : rootPkgCs.toString();
                if (rootPkg.equals(getPackageName())
                        || isFinancePackage(rootPkg)
                        || detectSensitiveScreen(root, rootPkg)) {
                    if (!rootPkg.equals(getPackageName())) {
                        setSensitiveScreen(true);
                    }
                    try { root.recycle(); } catch (Exception ignored) { }
                    return false;
                }
            } catch (Exception e) {
                try { root.recycle(); } catch (Exception ignored) { }
                return false;
            }
        }
        if (root != null) {
            try {
                java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
                collect(root, nodes, 0);
                for (AccessibilityNodeInfo node : nodes) {
                    CharSequence cls = node.getClassName();
                    String clsName = cls == null ? "" : cls.toString();
                    // 금액·날짜 휠 선택기는 굴리지 않습니다. 값이 바뀌면 안 됩니다.
                    boolean listLike = clsName.contains("ScrollView")
                            || clsName.contains("ListView")
                            || clsName.contains("RecyclerView")
                            || clsName.contains("WebView");
                    if (node.isScrollable() && listLike) {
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
        // 키보드가 떠 있으면 쓸어 넘기지 않습니다. 키보드가 눌릴 수 있습니다.
        if (keyboardTop > 0) return false;
        // 굴릴 수 있는 칸을 못 찾으면 손가락으로 쓸어 넘기듯 움직입니다.
        android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
        float x = dm.widthPixels / 2f;
        float fromY = down ? dm.heightPixels * 0.72f : dm.heightPixels * 0.28f;
        float toY = down ? dm.heightPixels * 0.32f : dm.heightPixels * 0.68f;
        // 쓸기 길이 동치미 설정·음성 창이나 금융 창을 지나면
        // 합성 쓸기를 보내지 않습니다.
        if (pointCoveredByOwnOrFinance(x, fromY)
                || pointCoveredByOwnOrFinance(x,
                        (fromY + toY) / 2f)
                || pointCoveredByOwnOrFinance(x, toY)) {
            return false;
        }
        Path path = new Path();
        path.moveTo(x, fromY);
        path.lineTo(x, toY);
        GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(path, 0, 320))
                .build();
        // 합성 쓸기가 무파를 끌거나 누름으로 세어지지 않게 합니다.
        OverlayService.beginSyntheticTap();
        try {
            return dispatchGesture(gesture, null, null);
        } catch (Exception e) {
            return false;
        } finally {
            OverlayService.endSyntheticTap();
        }
    }

    /**
     * 네이버 버스 검색 화면에 뜬 도착 예정 글자만 읽습니다.
     * 사용자가 버스 도착을 물었을 때만 부르고, 다른 앱 내용은 읽지 않습니다.
     * 금융 앱에서는 읽지 않습니다.
     */
    public String readBusArrivalText() {
        return readBusArrivalText(null);
    }

    /** 요청한 버스 번호가 같은 화면에 보일 때만 도착 분을 읽습니다. */
    public String readBusArrivalText(String bus) {
        if (evaluateSensitiveScreen(false)
                || OverlayService.unverifiableHold()) return null;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (isFinancePackage(pkg) || detectSensitiveScreen(root, pkg)) {
                setSensitiveScreen(true);
                return null;
            }
            boolean naverOrMap = pkg.contains("nhn") || pkg.contains("naver")
                    || pkg.contains("kakao") && pkg.contains("map")
                    || pkg.contains("daum") || pkg.contains("chrome");
            if (!naverOrMap) return null;
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            // 버스 번호가 화면에 안 보이면 다른 버스 시간을 읽을 수 있어 읽지 않습니다.
            if (bus != null && !bus.isEmpty() && !"버스".equals(bus)) {
                String digits = bus.replaceAll("[^0-9]", "");
                boolean seen = false;
                for (AccessibilityNodeInfo node : nodes) {
                    String cs = nodeText(node);
                    // 15627 속 5627처럼 다른 번호의 일부면 같은 버스가 아닙니다.
                    if (cs != null && (cs.contains(bus)
                            || (!digits.isEmpty() && cs.matches(
                                    "(?s).*(?<!\\d)" + digits + "(?!\\d).*")))) {
                        seen = true;
                        break;
                    }
                }
                if (!seen) {
                    recycleCollected(nodes, root);
                    return null;
                }
            }
            String best = null;
            int bestScore = -1;
            for (AccessibilityNodeInfo node : nodes) {
                String cs = nodeText(node);
                if (cs == null) continue;
                String t = cs.toString().trim();
                if (t.length() > 80) continue;
                // 반대 방향 정류장 시간은 읽지 않습니다.
                if (t.contains("반대") || t.contains("건너편")) continue;
                boolean arrival = t.matches(".*\\d+분.*정류장.*")
                        || t.contains("곧 도착") || t.contains("곧도착")
                        || t.matches(".*\\d+분 ?(뒤|후) 도착.*")
                        || t.matches(".*\\d+분 ?(뒤|후).*");
                if (!arrival) continue;
                // 가까운 정류장·가까운 역 방향이 함께 적힌 시간을 먼저 읽습니다.
                int score = 0;
                if (t.contains("금천평생") || t.contains("독산초")) score += 4;
                if (t.contains("구로디지털")) score += 3;
                if (t.contains("금천구청")) score += 3;
                if (bus != null && t.contains(bus)) score += 2;
                if (score > bestScore
                        || (score == bestScore && best != null
                            && t.length() < best.length())) {
                    bestScore = score;
                    best = t;
                }
            }
            recycleCollected(nodes, root);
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
        // 플레이판에서는 검색·입력 연쇄를 하지 않습니다.
        if (Flavor.PLAY || evaluateSensitiveScreen(true)
                || OverlayService.unverifiableHold()) return false;
        if (name == null || name.trim().isEmpty() || isDangerous(name)
                || SensitiveGuard.containsSensitiveValue(name)
                || SensitiveGuard.longestDigitRun(name) >= 6) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            CharSequence pkgCs = root.getPackageName();
            String pkg = pkgCs == null ? "" : pkgCs.toString();
            if (!"com.kakao.talk".equals(pkg)
                    || detectSensitiveScreen(root, pkg)) {
                if ("com.kakao.talk".equals(pkg)) setSensitiveScreen(true);
                return false;
            }
            java.util.ArrayList<AccessibilityNodeInfo> nodes = new java.util.ArrayList<>();
            collect(root, nodes, 0);
            // 검색 입력칸임이 분명할 때만 입력합니다.
            // 채팅방 메시지 입력칸의 초안을 덮어쓰지 않기 위해서입니다.
            for (AccessibilityNodeInfo node : nodes) {
                if (nodeHasSensitiveValue(node)) continue;
                CharSequence cls = node.getClassName();
                CharSequence hint = node.getHintText();
                CharSequence desc = node.getContentDescription();
                if (SensitiveGuard.isSensitiveScreenLabel(
                        hint == null ? null : hint.toString())
                        || SensitiveGuard.isSensitiveScreenLabel(
                                desc == null ? null : desc.toString())) continue;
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
                if (nodeHasSensitiveValue(node)) continue;
                String cs = nodeText(node);
                if (cs == null) continue;
                String t = cs.trim();
                if ((t.equals("검색") || t.equalsIgnoreCase("Search"))
                        && !isDangerous(t)) {
                    AccessibilityNodeInfo target = node;
                    int depth = 0;
                    while (target != null && !target.isClickable() && depth < 5) {
                        target = target.getParent();
                        depth++;
                    }
                    // 부모 칸을 바로 누르지 않습니다. 부모 이름에 위험한
                    // 글자가 있거나 키보드 아래에 있으면 tapBounds가 막습니다.
                    Rect r = new Rect();
                    if (target != null && target.isClickable()) {
                        target.getBoundsInScreen(r);
                    } else {
                        node.getBoundsInScreen(r);
                    }
                    if (r.width() > 0 && r.height() > 0) {
                        return tapBounds(r, "검색");
                    }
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
