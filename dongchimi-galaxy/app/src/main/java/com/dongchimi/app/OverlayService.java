package com.dongchimi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.Manifest;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Locale;
import java.util.Random;

/** 원래 바탕화면과 다른 앱 위에 딸기를 띄웁니다. */
public class OverlayService extends Service {
    /** 대파 AI 개성별 목소리 {높이, 속도}. 17살 여자 목소리 느낌. 무파는 토끼 망토 디자인이라 17살 토끼 목소리를 씁니다. */
    private float[] daepaVoiceProfile() {
        String n = "";
        try { n = NameStore.name(this); } catch (Exception ignored) { }
        if ("루나".equals(n)) return new float[]{1.22f, 0.96f};
        if ("토끼".equals(n) || "무파".equals(n)) return new float[]{1.35f, 1.00f};
        if ("딸기".equals(n)) return new float[]{1.40f, 1.05f};
        if ("햇결".equals(n)) return new float[]{1.32f, 1.00f};
        if ("별결".equals(n)) return new float[]{1.25f, 0.95f};
        if ("흙결".equals(n)) return new float[]{1.20f, 0.94f};
        return new float[]{1.35f, 1.00f};   // 기본(무파 토끼 망토): 17살 토끼 목소리
    }

    public static final String ACTION_SAY = "com.dongchimi.app.SAY";
    public static final String ACTION_OPEN = "com.dongchimi.app.OPEN";
    public static final String ACTION_STOP = "com.dongchimi.app.STOP";
    public static final String ACTION_TAP_CHAT = "com.dongchimi.app.TAP_CHAT";
    public static final String ACTION_SCROLL = "com.dongchimi.app.SCROLL";
    public static final String EXTRA_TEXT = "text";
    public static final String EXTRA_PACKAGE = "package";

    private static final int PET_W_DP = 192;
    private static final int PET_H_DP = 240;
    // 4.89: 투명 여백이 큰 창은 그 범위 안의 폴더·아이콘 터치를
    // 통째로 가로챕니다(창 안 터치는 아래 앱으로 넘어가지 않음).
    // 그림 자체의 투명 여백(VIS_INSET)이 기울기·흔들림을 받아 주므로
    // 창 여백은 최소만 남겨 터치 차단 범위를 줄입니다.
    private static final int PAD_X_DP = 12;
    private static final int PAD_TOP_DP = 12;
    private static final int PAD_BOTTOM_DP = 8;
    // 그림 투명 여백이 칸 안에서 차지하는 크기입니다. 실제 몸 위치 계산에 씁니다.
    private static final int VIS_INSET_X_DP = 52;
    private static final int VIS_INSET_BOTTOM_DP = 23;
    private static final int WIN_W_DP = PET_W_DP + PAD_X_DP * 2;
    // +52는 알약(최소 48dp)이 창 아래에서 잘리지 않을 자리입니다.
    private static final int WIN_H_DP = PET_H_DP + PAD_TOP_DP + PAD_BOTTOM_DP + 52;
    // 꾹 누르기는 4초 이상 눌렀을 때만입니다. 두 번 누르면 앱 화면이 나오지 않고 바로 듣습니다.
    private static final long LONG_PRESS_MS = 4000;
    // 사용자가 옮긴 자리에서는 한동안 돌아다니지 않습니다.
    private static final long REST_AFTER_DRAG_MS = 15000;
    private static final long DOUBLE_TAP_MS = 900;
    // 쉬는 시간에도 표정·작은 움직임이 이어지는 간격입니다.
    // 대파 AI 공통 모델이라 무파도 5~8초마다 표정이나 자율 모션을
    // 바꿔, 오래 무표정으로 서 있지 않습니다.
    private static final long IDLE_LIFE_MIN_MS = 5000L;
    private static final long IDLE_LIFE_MAX_MS = 8000L;

    private WindowManager wm;
    private Notification foregroundNotification;
    private boolean micTypeUpgraded = false;
    private LinearLayout root;
    private ImageView pet;
    private TextView bubble;
    private TextView nameFootPill;
    private boolean pillHiddenOutside = false;
    private LinearLayout choiceBox;
    private WindowManager.LayoutParams choiceParams;
    private TextView listenBadge;
    private WindowManager.LayoutParams badgeParams;
    private boolean ownTtsSpeaking = false;
    private String ownTtsId = "";
    private android.content.BroadcastReceiver screenReceiver;
    private Boolean bubbleAbove;
    private int bubbleSide = 0;
    private WindowManager.LayoutParams params;
    private final Handler handler = new SafeHandler();

    /** 예약 작업 하나가 죽어도 앱 전체가 중단되지 않게 합니다. */
    private static class SafeHandler extends Handler {
        SafeHandler() { super(Looper.getMainLooper()); }
        @Override public void dispatchMessage(Message msg) {
            try { super.dispatchMessage(msg); }
            catch (Throwable t) {
                OverlayService s = running;
                if (s != null) recordCrash(s, "overlay-handler", t);
            }
        }
    }
    private SensorManager sensorManager;
    private SensorEventListener tiltListener;
    private float tiltX = 0f;
    private float tiltY = 0f;
    private long lastSlideAt = 0;
    private final Random random = new Random();
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean destroyed = false;
    private boolean touching = false;
    // 4.92: 텍스트 카드가 열려 있는 동안에는 옛 4초 예약이
    // 설정창을 뒤늦게 열지 못하게 막습니다.
    private static volatile boolean textCardOpen = false;

    public static void setTextCardOpen(boolean open) {
        textCardOpen = open;
    }
    private long restUntil = 0;
    // 마지막 사용자 터치 시각. 1분 이상 터치가 없으면 왼쪽 발바닥을 들고 하품합니다.
    private long lastUserTouchAt = System.currentTimeMillis();
    private long lastSoleYawnAt = 0;
    private WindowManager.LayoutParams bubbleParams;
    private int lookGeneration = 0;
    private int danceGeneration = 0;
    private int sayGeneration = 0;
    private int moveGeneration = 0;
    private long lastTapUpAt = 0;
    private long lastDoubleTapAt = 0;
    private long lastMicGuideAt = 0;
    private long lastMicShortGuideAt = 0;
    // 작은 화면·가로·분할 화면에서는 창만 줄이지 않고 그림과 여백을 같이 줄입니다.
    // 창만 줄이면 몸통과 귀가 창 경계에서 잘립니다.
    private float petScale = 1f;
    private Runnable pendingSingleTap;
    private boolean dancing = false;
    private boolean moving = false;
    private boolean acting = false;
    private int actionGeneration = 0;
    private double facingAngleDeg = 90.0; // 지금 바라보는 방향, 90도=앞(아래쪽)
    private int breatheGeneration = 0;
    private boolean foregroundHidden = false;
    // 금융·결제·비밀번호 화면에서는 캐릭터·말풍선·음성·듣기를 모두 멈춥니다.
    private boolean sensitiveHidden = false;
    private SpeechRecognizer inlineRecognizer;
    private boolean inlineListening = false;
    private boolean inlinePending = false;
    private boolean inlineHandled = false;
    private int inlineMissCount = 0;
    private int inlineRetryCount = 0;
    // 직접 듣기 시도 횟수입니다. 접근성이 꺼져 있으면 다른 앱으로
    // 옮겼는지 알 수 없어, 자동 재시도로 마이크를 다시 켜지 않습니다.
    private int inlineAttempt = 0;
    // 마이크가 켜져 있는 동안만 짧게 도는 감시입니다. 화면 꺼짐
    // 신호를 놓치거나 잠금만 걸린 경우에도 마이크를 바로 끕니다.
    private boolean micGuardOn = false;
    private int listenGeneration = 0;
    private String inlineStartPackage = "";
    private SpeechRecognizer wakeRecognizer;
    private boolean wakeListening = false;
    private int wakeGeneration = 0;
    private int wakeFailCount = 0;
    private boolean wakeWatchdogOn = false;
    // 숨기기·종료가 정해지면 이 서비스 인스턴스에서는 마이크를 다시 켜지 않습니다.
    // 재시작 타이머·주기 감시·늦은 콜백이 숨은 뒤에 마이크를 되살리지 못하게 합니다.
    private volatile boolean micSuppressed = false;
    // 이름 부르기 상시 듣기는 금융·결제·비밀번호 화면을 알아채는
    // 접근성이 살아 있을 때만 켭니다. 접근성이 꺼지면 상시 마이크를
    // 바로 끄고, 다시 켜질 때까지 재시작 약속도 걸지 않습니다.
    // 두 번 눌러 직접 듣는 것은 사용자가 그때 직접 켠 것이라 그대로 둡니다.
    private static volatile boolean accessibilityAlive = false;
    // 정식 시작(사용자 실행·이름 호출 직접 켜기·부팅·업데이트)으로 뜬
    // 서비스에서만 이름 호출 상시 마이크를 무장합니다. 종료 뒤 늦게 온
    // 알림 말풍선·앱 열기·채팅 누르기·스크롤 신호가 서비스를 새로
    // 만들어도 상시 마이크는 켜지지 않습니다.
    private volatile boolean wakeArmedThisInstance = false;
    // 확인할 수 없는 옆 창(보안 창일 수 있음)이 있는 동안은 마이크를
    // 새로 켜지 않습니다. 끄는 신호만으로는 부족합니다. 그 뒤에
    // 예약된 재시작·감시·다시 말하기·두 번 누르기가 확인이 끝나기
    // 전에 마이크를 다시 켤 수 있기 때문입니다. 일반 창으로
    // 밝혀졌다는 신호나 민감 숨김이 실제로 풀릴 때만 내립니다.
    private static volatile boolean unverifiableHold = false;

    static boolean unverifiableHold() {
        return unverifiableHold;
    }
    private long touchDownAt = 0L;
    private long placeChoiceSnoozeUntil = 0;
    private long choiceShownAt = 0;
    // 투명 블록 상태입니다. 접근성으로 확인해 2.5초 이상 안정된
    // 아이콘·큰 텍스트 자리만 발판으로 씁니다. 접근성이 꺼지면 블록은 없습니다.
    private TransparentBlocks.Block onBlock;
    private boolean blockMoving = false;
    private int blockGeneration = 0;
    private long sensitiveHiddenAt = 0L;
    // 키보드 때문에 작아진 상태와 영상 모서리에서 작아진 상태를 구분합니다.
    private boolean keyboardScaled = false;
    // 행동 상태가 오래 그대로면 자율 이동이 멈춘 것으로 보고 풉니다.
    private long watchdogStateKey = -1L;
    private long watchdogStateSince = 0L;
    private long lastExpressionAt = 0L;
    private int lastExpressionRes = 0;
    private int lastScreenW = 0;
    private int lastScreenH = 0;
    private String contextMode = "";
    private int lastFreeCategory = -1;
    // 클릭한 자리처럼 머물러야 할 때입니다. 이 시간 전에는 원래 자리로
    // 돌아가지 않고 그 자리에서 둘러보고 앉고 표정을 짓습니다.
    private long stayUntil = 0L;
    // 블록 넘기·제자리 점프처럼 높이 차이가 없어도 점프인 이동 표시입니다.
    private boolean nextMoveJump = false;
    // 급히 눌러 줘야 하는 업무라 날아가는 이동 표시입니다.
    private boolean nextMoveFly = false;
    private int bubbleTailCenterPx = 0;
    private String contextPackage = "";
    private final Runnable wakeRetry = () -> startWakeListening();
    // 직접 듣기 시작 약속입니다. 이름이 있는 약속이라 숨김·종료 때
    // removeCallbacks로 확실히 취소할 수 있습니다.
    private final Runnable inlineStart = () -> listenInlineOnce();
    // 접근성 합성 터치가 무파 창에 닿아도 사용자의 두 번 누르기로
    // 세지 않는 시간입니다. 합성 터치가 마이크를 되살리지 않게 합니다.
    private volatile long syntheticTapUntil = 0L;
    private final Runnable restoreTouchAfterSyntheticTap = () -> {
        if (destroyed || wm == null) return;
        if (params != null) {
            params.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try { wm.updateViewLayout(root, params); }
            catch (Exception ignored) { }
        }
        if (choiceParams != null && choiceBox != null) {
            choiceParams.flags &=
                    ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try { wm.updateViewLayout(choiceBox, choiceParams); }
            catch (Exception ignored) { }
        }
    };

    /**
     * 접근성 합성 터치를 보내기 직전에 부릅니다. 무파 창을 잠깐
     * 터치 통과로 바꿔 합성 터치가 아래 앱에 닿게 하고, 그래도
     * 무파에 닿으면 두 번 누르기로 세지 않게 표시를 남깁니다.
     * 사용자의 한 번 누름과 합성 터치가 합쳐져 마이크가 켜지는
     * 일을 막기 위해서입니다.
     */
    public static void beginSyntheticTap() {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.syntheticTapUntil = System.currentTimeMillis() + 1200L;
        service.lastTapUpAt = 0L;
        if (service.pendingSingleTap != null) {
            service.handler.removeCallbacks(service.pendingSingleTap);
            service.pendingSingleTap = null;
        }
        service.handler.removeCallbacks(
                service.restoreTouchAfterSyntheticTap);
        // 끝 신호가 오지 않아도 터치가 영원히 막히지 않게 되돌립니다.
        service.handler.postDelayed(
                service.restoreTouchAfterSyntheticTap, 1600L);
        if (service.wm != null && service.params != null
                && service.root != null) {
            service.params.flags |=
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try {
                service.wm.updateViewLayout(service.root, service.params);
            } catch (Exception ignored) { }
        }
        if (service.wm != null && service.choiceParams != null
                && service.choiceBox != null) {
            service.choiceParams.flags |=
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try {
                service.wm.updateViewLayout(service.choiceBox,
                        service.choiceParams);
            } catch (Exception ignored) { }
        }
    }

    /** 합성 터치를 보낸 뒤 무파 창의 터치를 되돌립니다. */
    public static void endSyntheticTap() {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.removeCallbacks(
                service.restoreTouchAfterSyntheticTap);
        service.handler.postDelayed(
                service.restoreTouchAfterSyntheticTap, 400L);
    }

    private boolean syntheticTapGuard() {
        return System.currentTimeMillis() < syntheticTapUntil;
    }

    /** 중단 원인을 다음 실행에서 보여 주기 위해 오류 종류만 기기 안에 남깁니다. */
    static void recordCrash(android.content.Context ctx, String where, Throwable t) {
        try {
            // 스택까지 남깁니다(작은 CrashKeeper만 씁니다).
            CrashKeeper.save(ctx, where, t);
        } catch (Throwable ignored) { }
    }

    /** 감싸진 오류는 속 원인과 우리 코드 위치까지 적어, 다음 실행 때
     *  이유만 보고도 어디서 꺼졌는지 알 수 있게 합니다. 민감 정보는
     *  적지 않고 오류 이름·짧은 메시지·코드 위치만 남깁니다. */
    static String describeCrash(Throwable t) {
        // 기록기와 같은 문구를 씁니다(한 곳에서만 관리).
        try {
            return CrashKeeper.describe(t);
        } catch (Throwable ignored) {
            return t == null ? "" : t.getClass().getSimpleName();
        }
    }

    /** 예약 작업 하나가 죽어도 앱 전체가 중단되지 않게 감쌉니다. */
    private void safePostDelayed(Runnable r, long delayMs) {
        handler.postDelayed(() -> {
            try { r.run(); }
            catch (Throwable t) { recordCrash(this, "overlay-task", t); }
        }, delayMs);
    }

    /** 합성 터치가 지나가는 중인지입니다. 설정·음성 화면 버튼이
     *  합성 터치로 눌려 마이크·명령이 켜지지 않게 함께 봅니다. */
    public static boolean syntheticTapActive() {
        OverlayService service = running;
        return service != null && !service.destroyed
                && service.syntheticTapGuard();
    }
    private static OverlayService running;

    /**
     * 동치미 설정·음성 화면이 앞에 있을 때는 오버레이 딸기와 말풍선을 숨깁니다.
     * 화면 위 창과 겹쳐 보이지 않게 하기 위해서입니다.
     */
    private static final java.util.Set<String> hiddenOwners =
            new java.util.HashSet<>();

    public static void setForegroundHidden(boolean hidden) {
        setForegroundHidden(hidden, "app");
    }

    /** 설정·음성 화면이 각각 숨김을 요청해도 서로 덮어쓰지 않습니다. */
    public static void setForegroundHidden(boolean hidden, String owner) {
        final boolean effectiveHidden;
        synchronized (hiddenOwners) {
            if (hidden) hiddenOwners.add(owner); else hiddenOwners.remove(owner);
            effectiveHidden = !hiddenOwners.isEmpty();
        }
        hidden = effectiveHidden;
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.foregroundHidden = hidden;
        if (effectiveHidden) {
            // 설정·음성 화면 뒤에서 오버레이 마이크가 게시된 약속을
            // 기다리며 켜져 있지 않게 그 자리에서 끕니다.
            runMicStopNow(service, () -> {
                service.handler.removeCallbacks(service.wakeRetry);
                service.stopWakeListening();
                service.cancelInlineListening();
            });
        }
        service.handler.post(() -> {
            if (service.destroyed) return;
            // 설정·음성 화면이 뜨는 동안 터치 종료 신호를 놓치면
            // touching이 남아 자율 이동이 영원히 멈춥니다. 여기서 풉니다.
            service.touching = false;
            if (effectiveHidden) {
                // 화면 뒤에서 이동이 끝나 채팅·재생·스크롤을 누르지 않게
                // 진행 중 이동과 행동을 끊고, 말하던 음성도 멈춥니다.
                service.moveGeneration++;
                service.actionGeneration++;
                service.danceGeneration++;
                service.blockGeneration++;
                service.moving = false;
                service.dancing = false;
                service.acting = false;
                service.blockMoving = false;
                service.onBlock = null;
                if (service.pet != null) {
                    service.pet.animate().cancel();
                    service.pet.setRotation(0f);
                    service.pet.setTranslationX(0f);
                    service.pet.setTranslationY(0f);
                    service.pet.setScaleX(1f);
                    service.pet.setScaleY(1f);
                }
                CraftedVoice.stop();
                if (service.tts != null) {
                    try { service.tts.stop(); } catch (Exception ignored) { }
                }
                service.ownTtsSpeaking = false;
                service.resetRootScale();
                if (service.pet != null) {
                    service.setPetImage(R.drawable.idle);
                }
            } else if (service.restUntil
                    > System.currentTimeMillis() + 8000L) {
                // 설정에서 돌아온 뒤 긴 쉼이 남아 자율 이동이 한참
                // 멈춰 보이지 않게 쉼을 줄입니다.
                service.restUntil = System.currentTimeMillis() + 3000L;
            }
            service.applyOverlayVisibility();
            if (!effectiveHidden && !service.sensitiveHidden) {
                service.breathe();
                // 설정·음성 화면에서 돌아왔을 때 뒷모습으로
                // 서 있으면 바로 앞쪽으로 돌아옵니다.
                if (PetMotion.directionSector(
                        service.facingAngleDeg) >= 5) {
                    service.turnFacingToFront(service.moveGeneration);
                }
            }
            // 설정·음성 화면을 닫고 돌아오면 이름 부르기 듣기를 다시 시작합니다.
            // 이게 없으면 두 번 터치해야만 음성이 켜집니다.
            if (effectiveHidden || service.sensitiveHidden) {
                service.stopWakeListening();
                // 설정·음성 화면 뒤에서 듣기가 계속돼 명령이 실행되지 않게 합니다.
                service.cancelInlineListening();
            } else {
                service.scheduleWakeRetry(800);
            }
        });
    }

    /** 접근성 서비스가 금융·결제·비밀번호 화면을 감지하면 즉시 숨고 조용해집니다. */
    public static void setSensitiveHidden(boolean hidden) {
        // 금융·결제·비밀번호 화면이 뜨는 순간 음성 화면
        // 마이크도 바로 끕니다. 오버레이 숨김 약속이 실행될
        // 때까지 기다리지 않습니다.
        if (hidden) VoiceActivity.finishFromSensitive();
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        if (hidden) {
            // 오버레이 마이크도 게시된 숨김 약속을 기다리지 않고
            // 그 자리에서 끕니다. 상태 반영은 아래 약속이 마저 합니다.
            runMicStopNow(service, () -> {
                service.handler.removeCallbacks(service.wakeRetry);
                service.stopWakeListening();
                service.cancelInlineListening();
            });
        }
        service.handler.post(() -> {
            if (service.destroyed) return;
            boolean wasHidden = service.sensitiveHidden;
            service.sensitiveHidden = hidden;
            if (hidden) service.touching = false;
            if (hidden) {
                service.sensitiveHiddenAt = System.currentTimeMillis();
                service.sayGeneration++;
                service.moveGeneration++;
                service.actionGeneration++;
                service.blockGeneration++;
                service.onBlock = null;
                service.blockMoving = false;
                if (service.pendingSingleTap != null) {
                    service.handler.removeCallbacks(service.pendingSingleTap);
                    service.pendingSingleTap = null;
                }
                service.moving = false;
                service.dancing = false;
                service.acting = false;
                service.resetRootScale();
                service.stopWakeListening();
                service.cancelInlineListening();
                CraftedVoice.stop();
                if (service.tts != null) {
                    try { service.tts.stop(); } catch (Exception ignored) { }
                }
                service.ownTtsSpeaking = false;
            }
            service.applyOverlayVisibility();
            if (wasHidden && !hidden) {
                // 민감 숨김이 실제로 풀린 경우에만 확인 불가 표시를
                // 내립니다. 숨김이 없던 상태에서 온 풀림 신호로는
                // 옆 보안 창 확인을 건너뛰지 않습니다.
                unverifiableHold = false;
            }
            if (wasHidden && !hidden && !service.foregroundHidden) {
                service.breathe();
                if (PetMotion.directionSector(
                        service.facingAngleDeg) >= 5) {
                    service.turnFacingToFront(service.moveGeneration);
                }
                service.scheduleWakeRetry(800);
            }
        });
    }

    /**
     * 금융 앱을 직접 열어 달라고 했을 때, 앱이 뜨기 전에 먼저 숨습니다.
     * 접근성이 꺼져 있어도 오버레이가 금융 화면 위에 남지 않습니다.
     * 다시 나타나는 것은 접근성이 다른 앱으로 옮긴 것을 확인했을 때나,
     * 사용자가 동치미 앱을 열었을 때입니다.
     */
    public static void hideForFinanceLaunch() {
        setSensitiveHidden(true);
    }

    /** 사용자가 동치미 앱을 열면 금융 화면을 떠난 것으로 보고 다시 나타납니다. */
    public static void clearFinanceGuard() {
        if (!ChatTapService.isSensitiveScreen()) {
            setSensitiveHidden(false);
        }
    }

    /**
     * 화면이 바뀌어 블록을 버렸다는 알림입니다.
     * 블록 위에 있거나 블록으로 점프 중이면 안전한 자리로 내려옵니다.
     */
    public static void onBlocksInvalidated() {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.post(() -> {
            if (service.destroyed || service.touching) return;
            // 블록을 향해 가던 행동이 옛 자리를 계속 쓰지 않게 세대를 올립니다.
            service.blockGeneration++;
            if (service.dancing || service.inlineListening
                    || service.inlinePending) {
                service.onBlock = null;
                service.blockMoving = false;
                return;
            }
            if (service.blockMoving) {
                service.moveGeneration++;
                service.moving = false;
                service.blockMoving = false;
                service.onBlock = null;
                service.acting = false;
                if (service.pet != null) {
                    service.pet.animate().cancel();
                    service.pet.setRotation(0f);
                    service.pet.setTranslationX(0f);
                    service.pet.setTranslationY(0f);
                    service.pet.setScaleX(1f);
                    service.pet.setScaleY(1f);
                    service.autonomousExpression(R.drawable.surprised);
                }
                service.breathe();
            } else if (service.onBlock != null) {
                service.descendFromBlock(service.blockGeneration);
            }
        });
    }

    /** 사용자가 숨기기로 정한 상태입니다. 서비스가 아직 살아 있어도 마이크를 켜지 않습니다. */
    private boolean petHidden() {
        return getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("pet_hidden", false);
    }

    private boolean overlayBlocked() {
        // 금융 앱이 앞에 있는 동안은 시간이 지나도 풀지 않습니다.
        // 다른 앱으로 옮기면 접근성이 앞 앱을 바꾸고, 동치미 설정을 열면
        // MainActivity가 옛 금융 앱 기록을 지웁니다.
        return foregroundHidden || sensitiveHidden || petHidden()
                || ChatTapService.isSensitiveScreen()
                || ChatTapService.isFinancePackageName(
                        ChatTapService.lastForegroundPackage());
    }

    /**
     * 마이크 끄기는 게시된 약속 뒤로 미루지 않습니다. 메인 스레드에서
     * 온 신호(숨김·금융 화면·접근성 꺼짐·이름 호출 끄기)는 그 자리에서
     * 인식기를 취소·파괴하고, 다른 스레드에서 온 신호만 게시합니다.
     * 화면 전체를 훑는 검사가 메인 큐 앞에 쌓여 있어도 마이크가
     * 그 검사가 끝날 때까지 켜져 있지 않게 하기 위해서입니다.
     */
    private static void runMicStopNow(OverlayService service,
                                      Runnable stop) {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            stop.run();
        } else {
            service.handler.post(stop);
        }
    }

    /** 숨기기·종료가 정해진 순간 이름 부르기와 직접 듣기를 모두 끕니다. */
    private void stopAllListeningNow() {
        wakeArmedThisInstance = false;
        micSuppressed = true;
        handler.removeCallbacks(wakeRetry);
        stopWakeListening();
        cancelInlineListening();
    }

    /** 설정·음성 화면에서 숨기기를 누른 순간 바로 마이크를 끕니다. */
    public static void stopListeningNow() {
        // 음성 화면 듣는 중 숨기면 그 화면 마이크도 바로 끄고 닫습니다.
        VoiceActivity.finishFromHide();
        OverlayService service = running;
        if (service == null) return;
        // 재시작 타이머가 먼저 실행돼도 막히도록 표시를 먼저 세웁니다.
        service.wakeArmedThisInstance = false;
        service.micSuppressed = true;
        runMicStopNow(service, service::stopAllListeningNow);
    }

    /** 접근성이 켜지면 상시 듣기 자격을 돌려주고, 직접 켜 둔 경우에만 다시 시작합니다. */
    public static void onAccessibilityOn() {
        accessibilityAlive = true;
        // 접근성이 새로 붙으면 곧바로 창 검사가 이어집니다. 확인
        // 불가 표시는 여기서 내리지 않습니다. 검사가 일반 창으로
        // 밝혀낼 때만 내립니다. 표시를 먼저 내리면 검사가 끝나기
        // 전에 예약된 재시작이 보안 창 옆에서 마이크를 켤 수
        // 있습니다. 새 접근성 인스턴스가 옛 표시를 이어받아
        // 일반 창이면 그 검사가 표시를 내리고 이름 호출만 잇습니다.
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.post(() -> {
            // 접근성을 다시 켜도 저절로 켜지지 않습니다. 정식 시작에서
            // 무장됐고 사용자가 이름 호출을 직접 켜 둔 경우에만 잇습니다.
            if (!service.destroyed && !service.micSuppressed
                    && service.wakeArmedThisInstance
                    && !service.overlayBlocked() && service.screenOn()) {
                service.scheduleWakeRetry(800);
            }
        });
    }

    /** 접근성이 꺼지는 순간 상시 듣기와 직접 듣기를 모두 바로 끕니다. */
    public static void onAccessibilityOff() {
        accessibilityAlive = false;
        OverlayService service = running;
        if (service == null) return;
        // 접근성이 꺼진 것이 확인되면 무장도 풉니다. 접근성을 다시
        // 켠 것만으로 상시 마이크가 되살아나지 않게 하기 위해서입니다.
        // 다시 켜려면 동치미를 직접 열거나 이름 호출을 다시 켜야 합니다.
        // 다만 이름 호출을 켤 때부터 접근성이 꺼져 있던 경우는 이
        // 신호가 오지 않으므로, 접근성을 처음 켜면 그대로 이어집니다.
        service.wakeArmedThisInstance = false;
        runMicStopNow(service, () -> {
            service.handler.removeCallbacks(service.wakeRetry);
            service.stopWakeListening();
            service.cancelInlineListening();
        });
    }

    /** 설정에서 이름 부르기를 끈 순간 바로 마이크를 끕니다. */
    public static void stopWakeListeningNow() {
        OverlayService service = running;
        if (service == null) return;
        // 이름 호출을 끈 순간 무장까지 바로 풉니다. 게시된 약속이
        // 실행되기 전에 감시·재시작 약속이 마이크를 되살리지
        // 않게 하기 위해서입니다. 다시 켜려면 설정 버튼으로
        // 직접 켜야 합니다.
        service.wakeArmedThisInstance = false;
        runMicStopNow(service, () -> {
            service.handler.removeCallbacks(service.wakeRetry);
            service.stopWakeListening();
        });
    }

    private void applyOverlayVisibility() {
        boolean hidden = overlayBlocked();
        if (root != null) root.setVisibility(hidden ? View.GONE : View.VISIBLE);
        if (hidden) {
            if (bubble != null) bubble.setVisibility(View.GONE);
            if (choiceBox != null) choiceBox.setVisibility(View.GONE);
            if (listenBadge != null) listenBadge.setVisibility(View.GONE);
        } else {
            refreshListenBadge();
        }
    }

    private void cancelInlineListening() {
        // 아직 시작하지 않은 직접 듣기 약속도 함께 취소합니다.
        handler.removeCallbacks(inlineStart);
        listenGeneration++;
        inlineListening = false;
        inlinePending = false;
        inlineHandled = true;
        refreshListenBadge();
        if (inlineRecognizer != null) {
            try { inlineRecognizer.cancel(); } catch (Exception ignored) { }
            try { inlineRecognizer.destroy(); } catch (Exception ignored) { }
            inlineRecognizer = null;
        }
    }

    /** 마이크가 켜진 동안 1.2초마다 종료 조건을 다시 봅니다. */
    private void scheduleMicGuard() {
        if (micGuardOn || destroyed) return;
        micGuardOn = true;
        handler.postDelayed(new Runnable() {
            @Override public void run() {
                if (destroyed) { micGuardOn = false; return; }
                if (!wakeListening && !inlineListening
                        && !inlinePending) {
                    micGuardOn = false;
                    return;
                }
                // 잠금만 걸리고 화면은 켜진 경우, 금융·비밀번호
                // 화면으로 바뀐 신호를 놓친 경우에도 여기서 끕니다.
                // 이름 호출을 껐거나 접근성이 죽었거나 정식 시작이 아닌데
                // 상시 듣기가 남아 있으면 그것만 바로 끕니다.
                // 마이크 권한·다른 앱 위에 표시 권한을 거둔 경우도
                // 신호가 오지 않으므로 여기서 바로 끕니다. 권한을 다시
                // 허용해도 이 감시가 마이크를 다시 켜지는 않습니다.
                // 접근성 서비스가 종료 신호 없이 죽으면 살아 있다는
                // 옛 표시만으로 상시 마이크를 이어 켜지 않습니다.
                if (accessibilityAlive
                        && ChatTapService.running() == null) {
                    onAccessibilityOff();
                    micGuardOn = false;
                    return;
                }
                boolean permissionGone =
                        OverlayService.this.checkSelfPermission(
                                Manifest.permission.RECORD_AUDIO)
                                != PackageManager.PERMISSION_GRANTED
                        || !Settings.canDrawOverlays(OverlayService.this);
                if (permissionGone) {
                    // 권한을 거둔 것이 확인되면 무장도 풉니다. 권한을
                    // 다시 허용한 것만으로 주기 감시가 상시 마이크를
                    // 되살리지 않게 하기 위해서입니다. 다시 켜려면
                    // 동치미를 직접 열거나 이름 호출을 다시 켜야 합니다.
                    wakeArmedThisInstance = false;
                }
                if (micSuppressed || petHidden() || overlayBlocked()
                        || unverifiableHold
                        || !screenOn() || permissionGone) {
                    stopWakeListening();
                    cancelInlineListening();
                    micGuardOn = false;
                    return;
                }
                if (wakeListening && (!wakeEnabled()
                        || !accessibilityAlive
                        || !wakeArmedThisInstance)) {
                    // 이름 호출을 껐거나 접근성이 죽은 것이 확인되면
                    // 무장도 풉니다. 다시 켠 것만으로 되살리지 않습니다.
                    wakeArmedThisInstance = false;
                    stopWakeListening();
                }
                if (!wakeListening && !inlineListening
                        && !inlinePending) {
                    micGuardOn = false;
                    return;
                }
                handler.postDelayed(this, 1200);
            }
        }, 1200);
    }

    private final String[] mutters = {
            "여기 있어요.", "무엇을 열어 드릴까요?", "두 번 누르면 들을게요.",
            "오늘도 같이 있어요.", "앱 이름을 말해 주세요.", "깡충깡충 다닐게요.",
            "저 블록 위에 올라가 볼까요?", "오늘 기분은 어때요?",
            "심심하면 같이 놀아요.", "궁금한 게 생겼어요."
    };
    private final String[] tapMutters = {
            "헤헤, 신나요.", "살랑살랑 춤춰요.", "여기 있어요.",
            "두 번 누르면 들을게요.", "같이 놀아요."
    };

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    /** 캐릭터 크기 비율을 반영한 dp입니다. 보통 화면에서는 dp와 같습니다. */
    private int sdp(float v) {
        return Math.round(v * petScale
                * getResources().getDisplayMetrics().density);
    }

    private void computePetScale() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        float density = Math.max(0.1f, dm.density);
        float availW = (dm.widthPixels - dp(16)) / density;
        float availH = (dm.heightPixels - dp(16)) / density;
        // 아주 작은 창에서도 창 전체가 화면 안에 들어오게 하한을 낮춥니다.
        // 하한이 높으면 창이 화면 밖으로 나가 몸통과 귀가 잘립니다.
        petScale = PetMotion.petScale(availW, availH, WIN_W_DP, WIN_H_DP);
    }

    /** 화면 크기에 맞춰 창·그림·여백을 같은 비율로 맞춥니다. */
    private void applyWindowSize() {
        computePetScale();
        if (root != null) {
            root.setPadding(sdp(PAD_X_DP), sdp(PAD_TOP_DP),
                    sdp(PAD_X_DP), sdp(PAD_BOTTOM_DP));
        }
        if (pet != null) {
            pet.setPivotX(sdp(PET_W_DP / 2f));
            pet.setPivotY(sdp(PET_H_DP - 23));
            android.view.ViewGroup.LayoutParams lp = pet.getLayoutParams();
            if (lp != null) {
                lp.width = sdp(PET_W_DP);
                lp.height = sdp(PET_H_DP);
                pet.setLayoutParams(lp);
            }
        }
        if (params != null) {
            params.width = sdp(WIN_W_DP);
            params.height = sdp(WIN_H_DP);
            params.x = clampX(params.x);
            params.y = clampY(params.y);
        }
        if (bubble != null) {
            bubble.setMaxWidth(Math.max(dp(40), Math.min(dp(220),
                    getResources().getDisplayMetrics().widthPixels - dp(16))));
            // 화면을 돌리거나 접으면 줄 수도 새 높이에 맞춥니다.
            bubble.setMaxLines(getResources().getDisplayMetrics().heightPixels
                    < dp(440) ? 4 : 7);
        }
    }

    /** 영상 앱 모서리에서 작아진 크기를 원래대로 돌립니다. */
    private void resetRootScale() {
        keyboardScaled = false;
        if (root != null && (root.getScaleX() != 1f
                || root.getScaleY() != 1f)) {
            root.animate().cancel();
            root.setScaleX(1f);
            root.setScaleY(1f);
            if (params != null) {
                root.setPivotX(params.width / 2f);
                root.setPivotY(params.height / 2f);
            }
            // 크기가 돌아오면 말풍선도 머리 자리에 다시 붙입니다.
            if (bubble != null && bubble.getVisibility() == View.VISIBLE) {
                positionBubble();
            }
        }
    }

    /** 작아진 상태에서도 머리·발의 실제 화면 자리를 구합니다. */
    private int visualY(int dpValue) {
        if (root == null || params == null) return sdp(dpValue);
        float pivot = root.getPivotY();
        return Math.round(pivot + (sdp(dpValue) - pivot)
                * root.getScaleY());
    }

    private int visualX(int dpValue) {
        if (root == null || params == null) return sdp(dpValue);
        float pivot = root.getPivotX();
        return Math.round(pivot + (sdp(dpValue) - pivot)
                * root.getScaleX());
    }

    /** 키보드가 뜨면 그 위로 비켜나 키보드를 가리지 않습니다. */
    public static void dodgeKeyboard(int keyboardTop) {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.post(() -> {
            if (service.destroyed || service.params == null
                    || service.overlayBlocked() || service.touching) return;
            if (service.moving || service.acting
                    || service.inlineListening) {
                // 행동이 끝난 뒤 다시 비켜납니다. 키보드가 닫혔으면 그만둡니다.
                service.handler.postDelayed(() -> {
                    if (ChatTapService.keyboardTop() == keyboardTop) {
                        dodgeKeyboard(keyboardTop);
                    }
                }, 800);
                return;
            }
            int bottom = service.params.y + service.params.height;
            if (bottom <= keyboardTop - service.dp(4)) return;
            int availH = keyboardTop - service.dp(16);
            service.restUntil = System.currentTimeMillis() + 20000;
            if (service.params.height > availH && availH > service.dp(24)) {
                // 작은 화면·분할 화면에서는 키보드 위 공간에 맞게 작아져 비켜납니다.
                // 그대로 두면 키보드 글자를 가립니다.
                final float scale = Math.max(0.18f, Math.min(1f,
                        availH / (float) service.params.height));
                service.animateTo(service.params.x, service.dp(8), 450,
                        service.sdp(18), () -> {
                            if (service.root != null
                                    && ChatTapService.keyboardTop() > 0) {
                                service.root.setPivotX(
                                        service.params.width / 2f);
                                service.root.setPivotY(0f);
                                service.keyboardScaled = true;
                                service.root.animate().scaleX(scale)
                                        .scaleY(scale).setDuration(250).start();
                                // 작아진 뒤 말풍선이 머리에 다시 붙게 합니다.
                                service.handler.postDelayed(
                                        service::safeUpdate, 300);
                            }
                        });
                return;
            }
            int targetY = service.clampY(keyboardTop - service.params.height
                    - service.dp(8));
            if (targetY == service.params.y) return;
            service.animateTo(service.params.x, targetY, 450,
                    service.sdp(18), null);
        });
    }

    /**
     * 직접 듣는 중 다른 앱으로 옮기면 마이크를 끊습니다.
     * 이름 부르기 듣기는 다른 앱 위에서도 이어지는 기본 동작이라 그대로 둡니다.
     * 금융·민감 화면에서는 이름 부르기도 따로 멈춥니다.
     */
    public static void onForegroundAppChanged(String pkg) {
        OverlayService service = running;
        if (service == null || service.destroyed || pkg == null
                || pkg.isEmpty()) return;
        // 다른 앱으로 옮긴 순간 직접 듣기 마이크를 게시된 약속 뒤로
        // 미루지 않고 그 자리에서 끕니다. 화면 전체를 훑는 접근성
        // 검사가 메인 큐 앞에 쌓여 있어도 그 검사가 끝날 때까지
        // 마이크가 다른 앱 위에 켜져 있지 않게 하기 위해서입니다.
        // 듣기 시작 앱을 모르는 경우(접근성이 꺼져 있던 경우)에도
        // 같은 앱인지 증명할 수 없으면 마이크를 이어 켜지 않습니다.
        boolean mustStop = (service.inlineListening
                || service.inlinePending)
                && !pkg.equals(service.inlineStartPackage)
                && !pkg.equals(service.getPackageName());
        if (!mustStop) return;
        runMicStopNow(service, service::cancelInlineListening);
        service.handler.post(() -> {
            if (service.destroyed) return;
            service.acting = false;
            service.inlineStartPackage = "";
            if (!service.overlayBlocked()) {
                service.setPetImage(R.drawable.idle);
                service.breathe();
                service.scheduleWakeRetry(1200);
            }
        });
    }

    /**
     * 확인할 수 없는 창(보안 창으로 내용을 못 읽는 옆 창 등)이 뜬
     * 순간입니다. 숨김 판정이 확정될 때까지 기다리지 않고 직접
     * 듣기와 이름 호출 마이크를 그 자리에서 끕니다. 무장은 풀지
     * 않아, 창이 확인 가능한 일반 창으로 밝혀지면 이름 호출만
     * 다시 이어지고 직접 듣기는 저절로 다시 켜지지 않습니다.
     */
    public static void stopListeningForUnverifiableWindow() {
        // 끄는 것만으로는 부족합니다. 확인이 끝나기 전에 예약된
        // 재시작·감시·다시 말하기가 마이크를 되살리지 않게
        // 표시를 먼저 세웁니다.
        unverifiableHold = true;
        VoiceActivity.stopMicForUnverifiableWindow();
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        runMicStopNow(service, () -> {
            service.handler.removeCallbacks(service.wakeRetry);
            service.stopWakeListening();
            service.cancelInlineListening();
        });
    }

    /** 확인 불가 창이 일반 창으로 밝혀진 뒤 이름 호출만 잇습니다. */
    public static void resumeWakeAfterUnverifiableClear() {
        unverifiableHold = false;
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.post(() -> {
            if (!service.destroyed && !service.micSuppressed
                    && service.wakeArmedThisInstance
                    && !service.overlayBlocked() && service.screenOn()) {
                service.scheduleWakeRetry(800);
            }
        });
    }

    /** 키보드가 뜨거나 닫히면 말풍선·선택지 자리도 다시 맞춥니다. */
    public static void refreshForKeyboard() {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        service.handler.post(() -> {
            if (service.destroyed || service.overlayBlocked()) return;
            if (service.bubble != null
                    && service.bubble.getVisibility() == View.VISIBLE) {
                service.positionBubble();
            }
            if (service.choiceBox != null
                    && service.choiceBox.getVisibility() == View.VISIBLE) {
                service.positionChoice();
            }
            service.refreshListenBadge();
        });
    }

    public static boolean isRunning() {
        OverlayService service = running;
        return service != null && !service.destroyed && service.root != null;
    }

    /** 캐릭터가 실제로 화면에 보이는지 확인합니다. 떴다고 말하기 전 검사입니다. */
    public static boolean isVisibleOnScreen() {
        OverlayService service = running;
        if (service == null || service.destroyed || service.root == null
                || service.pet == null || service.params == null) return false;
        if (!Settings.canDrawOverlays(service) || service.overlayBlocked()) return false;
        if (!service.root.isAttachedToWindow()
                || service.root.getVisibility() != View.VISIBLE
                || service.pet.getVisibility() != View.VISIBLE
                || service.pet.getAlpha() <= 0.05f
                || service.pet.getDrawable() == null) return false;
        android.util.DisplayMetrics dm =
                service.getResources().getDisplayMetrics();
        return service.params.x + service.params.width > 0
                && service.params.y + service.params.height > 0
                && service.params.x < dm.widthPixels
                && service.params.y < dm.heightPixels;
    }

    /** 보이지 않는 이유를 짧게 돌려줍니다. */
    public static String visibilityReason() {
        OverlayService service = running;
        if (service == null || service.destroyed) return "아직 시작되지 않았어요";
        if (!Settings.canDrawOverlays(service)) return "다른 앱 위에 표시가 꺼져 있어요";
        if (service.petHidden()) return "숨김 상태예요";
        if (service.sensitiveHidden) return "금융·결제·비밀번호 화면이라 숨었어요";
        if (service.foregroundHidden) return "설정 화면 뒤에 숨었어요";
        if (service.root == null || service.pet == null
                || service.pet.getDrawable() == null) return "캐릭터 그림을 불러오지 못했어요";
        return "화면 표시를 확인하지 못했어요";
    }

    /** 표시 실패 시 숨김을 풀고 화면 안쪽 자리로 되돌립니다. */
    public static void recoverVisibility() {
        OverlayService service = running;
        if (service == null || service.destroyed) return;
        synchronized (hiddenOwners) { hiddenOwners.remove("main"); }
        service.handler.post(() -> {
            if (service.destroyed || service.root == null) return;
            synchronized (hiddenOwners) {
                service.foregroundHidden = !hiddenOwners.isEmpty();
            }
            if (service.pet != null) {
                service.pet.setVisibility(View.VISIBLE);
                service.pet.setAlpha(1f);
                service.pet.setScaleX(1f);
                service.pet.setScaleY(1f);
                service.pet.setTranslationX(0f);
                service.pet.setTranslationY(0f);
                if (service.pet.getDrawable() == null) {
                    service.setPetImage(R.drawable.idle);
                }
            }
            if (service.params != null) {
                android.util.DisplayMetrics dm =
                        service.getResources().getDisplayMetrics();
                service.params.x = service.clampX(
                        dm.widthPixels - service.params.width - service.dp(32));
                service.params.y = service.clampY(
                        dm.heightPixels - service.params.height - service.dp(96));
                try {
                    service.wm.updateViewLayout(service.root, service.params);
                } catch (Exception ignored) { }
            }
            service.applyOverlayVisibility();
        });
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        try { onCreateInner(); }
        catch (Throwable t) { recordCrash(this, "overlay-onCreate", t); try { stopSelf(); } catch (Throwable ignored) {} }
    }
    private void onCreateInner() {
        try { CharacterStore.registerPadRabbit(this); }
        catch (Throwable t) { recordCrash(this, "overlay-register", t); }
        // 알림을 먼저 띄웁니다. 실패해도 앱이 중단되지 않게
        // 이유를 기록하고 조용히 멈춥니다. 설정 화면이 이유를 보여 줍니다.
        if (!startForegroundWithNotification()) {
            stopSelf();
            return;
        }
        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return;
        }
        if (petHidden()) {
            // 숨긴 뒤 늦게 도착한 알림·교통 말풍선 명령이 딸기와
            // 마이크를 되살리지 않게 바로 멈춥니다.
            micSuppressed = true;
            stopSelf();
            return;
        }
        // 기기 TTS 기계음은 켜지 않습니다. 목소리는 제작 음성(CraftedVoice)만 씁니다.
        synchronized (hiddenOwners) {
            foregroundHidden = !hiddenOwners.isEmpty();
        }
        running = this;
        try {
            buildOverlay();
            sensitiveHidden = ChatTapService.isSensitiveScreen();
            applyOverlayVisibility();
        } catch (Throwable t) {
            // 다른 앱 위에 띄우지 못하면 이유를 기록하고 조용히 멈춥니다.
            recordCrash(this, "overlay-build", t);
            stopSelf();
            return;
        }
        // 시작 뒤 예약·인사 단계에서 오류가 나도 캐릭터 창과 접근성이
        // 함께 죽어 '계속 중단됨'이 반복되지 않게 감쌉니다.
        try {
            registerScreenReceiver();
            startTiltSensor();
            scheduleWander();
            scheduleMutter();
            scheduleLookAround();
            scheduleIdleLife();
            scheduleWakeRetry(1200);
            startWakeWatchdog();
            CharacterStore.Character character = CharacterStore.saved(this);
            say(character == null
                    ? NameStore.name(this) + "가 왔어요. 두 번 누르면 들을게요."
                    : NameStore.name(this) + " · " + character.name + "가 왔어요. 두 번 누르면 들을게요.", false);
        } catch (Throwable t) {
            recordCrash(this, "overlay-onCreate-tail", t);
        }
        safePostDelayed(this::checkPlaceChoice, 1600);
        safePostDelayed(this::checkUploadAd, 120000);
        safePostDelayed(this::checkUpdateDaily, 5000);
    }

    /**
     * "뭐 하고 계세요? 지하철이나 공공장소이면 말풍선으로 말할게요!"라고 묻고
     * 텍스트 선택지 두 개를 띄웁니다. 고른 대로 딸기가 응대합니다.
     * 묻는 말 자체는 소리 내지 않고 글자로만 보여 줍니다.
     */
    /** 앱이 바뀔 때마다, 소리 안 나는 앱이면 말하기 방식을 물어봅니다. */
    /** 하루에 한 번만 새 버전이 있는지 조용히 확인합니다. */
    private void checkUpdateDaily() {
        if (destroyed || Flavor.PLAY) return;
        SharedPreferences prefs = getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
        long last = prefs.getLong("update_checked_at", 0);
        if (System.currentTimeMillis() - last < 86400000L) return;
        prefs.edit().putLong("update_checked_at", System.currentTimeMillis()).apply();
        new Thread(() -> {
            try {
                java.net.HttpURLConnection conn = (java.net.HttpURLConnection)
                        new java.net.URL(UpdateManager.UPDATE_JSON_URL
                                + "?t=" + System.currentTimeMillis()).openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setUseCaches(false);
                StringBuilder sb = new StringBuilder();
                try (java.io.BufferedReader reader = new java.io.BufferedReader(
                        new java.io.InputStreamReader(conn.getInputStream(),
                                java.nio.charset.StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                } finally {
                    conn.disconnect();
                }
                int latest = new org.json.JSONObject(sb.toString())
                        .optInt("versionCode", 0);
                int current = getPackageManager()
                        .getPackageInfo(getPackageName(), 0).versionCode;
                if (latest > current) {
                    handler.post(() -> say(
                            "새 버전이 있어요. 동치미를 열면 업데이트할 수 있어요.",
                            false, 6000));
                }
            } catch (Throwable ignored) {
            }
        }).start();
    }

    /**
     * 업로드 시간 광고 말풍선: 오늘의 타로 아침 7시 전, 인스타그램·유튜브
     * 밤 10시 전 저녁에만 가끔 띄웁니다. 아침 7시·밤 10시가 지나면 그날
     * 광고는 멈춥니다. 듣는 중·금융/결제/비밀번호 화면·직접 터치 직후에는
     * 띄우지 않고, 알람음 없이 말풍선만 보여 줍니다.
     */
    private void checkUploadAd() {
        if (destroyed) return;
        handler.postDelayed(this::checkUploadAd, 60000L);
        Calendar cal = Calendar.getInstance();
        int mins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        String text = null;
        if (mins >= 5 * 60 && mins < 7 * 60) {
            text = "오늘의 타로는 아침 7시에 올라와요. 조금만 기다려 주세요.";
        } else if (mins >= 17 * 60 && mins < 22 * 60) {
            text = "오늘 밤 10시, 인스타그램과 유튜브에서 카드 리딩이 올라와요.";
        }
        if (text == null) return;
        if (sensitiveHidden || ChatTapService.isSensitiveScreen()) return;
        if (inlineListening || inlinePending || wakeListening || touching) return;
        if (overlayBlocked() || !screenOn()) return;
        if (System.currentTimeMillis() - lastUserTouchAt < 60000L) return;
        SharedPreferences prefs = getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
        long last = prefs.getLong("upload_ad_last_at", 0L);
        if (System.currentTimeMillis() - last < 30L * 60L * 1000L) return;
        prefs.edit().putLong("upload_ad_last_at", System.currentTimeMillis()).apply();
        say(text, false, 8000L);
    }

    private void checkPlaceChoice() {
        if (destroyed) return;
        if (!overlayBlocked() && !inlineListening
                && System.currentTimeMillis() >= placeChoiceSnoozeUntil
                && SpeechGate.needsPlaceChoice(this)) {
            showPlaceChoice();
        }
        if (SpeechGate.placeMode(this).isEmpty()) {
            // 이미 물어보고 하루를 기다리는 중이면 자주 깨지 않습니다.
            long delay = SpeechGate.placeChoiceAsked(this)
                    && !SpeechGate.placeChoiceDueAgain(this)
                    ? 3600000L : 15000L;
            handler.postDelayed(this::checkPlaceChoice, delay);
        }
    }

    public void showPlaceChoice() {
        if (destroyed || choiceBox == null || overlayBlocked()
                || !screenOn()) return;
        if (SpeechGate.placeChoiceAsked(this)
                && !SpeechGate.placeChoiceDueAgain(this)) return;
        if (choiceBox.getVisibility() == View.VISIBLE) return;
        bubble.setVisibility(View.GONE);
        choiceBox.removeAllViews();

        // 공공장소인지 묻는 선택지입니다. 글자로만 묻고, 두 개 중 하나를 고르면
        // 그에 따라 음성으로 말할지 말풍선으로 말할지 정합니다.
        choiceBox.setPadding(dp(16), dp(14), dp(16), dp(16));
        GradientDrawable choiceBg = new GradientDrawable();
        choiceBg.setColor(Color.rgb(255, 250, 244));
        choiceBg.setCornerRadius(dp(24));
        choiceBg.setStroke(dp(2), Color.rgb(238, 180, 165));
        choiceBox.setBackground(choiceBg);
        choiceBox.setElevation(0f);
        choiceBox.setOutlineProvider(null);
        boolean compactChoice = getResources().getDisplayMetrics()
                .heightPixels < dp(440);
        TextView choiceQuestion = new TextView(this);
        choiceQuestion.setTextIsSelectable(false);
        choiceQuestion.setLongClickable(false);
        choiceQuestion.setText("뭐 하고 계세요?\n지하철이나 공공장소이면 말풍선으로 말할게요!");
        choiceQuestion.setTextSize(compactChoice ? 16 : 19);
        choiceQuestion.setTextColor(Color.rgb(60, 40, 35));
        choiceQuestion.setGravity(Gravity.CENTER);
        choiceQuestion.setMaxWidth(Math.min(dp(300),
                getResources().getDisplayMetrics().widthPixels - dp(48)));
        choiceQuestion.setLineSpacing(dp(4), 1f);
        choiceBox.addView(choiceQuestion);
        choiceBox.addView(choiceButton("말풍선으로 해 줄까?", "public"));
        choiceBox.addView(choiceButton("음성으로 말해 줄까?", "voice"));
        Button later = new Button(this);
        later.setLongClickable(false);
        later.setText("나중에 정할게요");
        later.setTextSize(compactChoice ? 15 : 17);
        later.setMinHeight(dp(compactChoice ? 44 : 52));
        later.setAllCaps(false);
        later.setOnClickListener(v -> {
            // 합성 터치·늦은 누름이 선택지를 닫고 하루 미루기로
            // 기록하지 않게 합니다.
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            dismissPlaceChoice();
        });
        choiceBox.addView(later);
        choiceBox.setVisibility(View.VISIBLE);
        choiceShownAt = System.currentTimeMillis();
        positionChoice();
        // 고르지 않아도 화면을 계속 막지 않게 45초 뒤 자동으로 닫습니다.
        // 그 사이에 교통 방향·음성 폴백 선택지가 떴으면 그쪽을 닫지 않습니다.
        final long placeShownAt = choiceShownAt;
        handler.postDelayed(() -> {
            if (choiceBox != null && placeShownAt == choiceShownAt
                    && choiceBox.getVisibility() == View.VISIBLE
                    && SpeechGate.placeMode(this).isEmpty()) {
                dismissPlaceChoice();
            }
        }, 45000);
        // 실제로 보여 준 뒤에만 물어봤다고 기록합니다.
        SpeechGate.markPlaceChoiceAsked(this);
        setPetImage(R.drawable.listen);
    }

    private void dismissPlaceChoice() {
        if (choiceBox != null) choiceBox.setVisibility(View.GONE);
        if (!destroyed && !touching && !moving && !acting) {
            setPetImage(R.drawable.idle);
            breathe();
        }
        // "나중에"나 자동 닫힘도 물어본 것으로 기록해 하루 뒤에 다시 묻습니다.
        SpeechGate.markPlaceChoiceAsked(this);
        placeChoiceSnoozeUntil = System.currentTimeMillis() + 86400000L;
    }

    private void choosePlace(String mode) {
        SpeechGate.setPlaceMode(this, mode);
        if (choiceBox != null) choiceBox.setVisibility(View.GONE);
        if ("public".equals(mode)) {
            // 공공장소에서는 말풍선으로만 말합니다.
            say("알겠어요. 말풍선으로 해 줄게요. 기억할게요.", false, 4200);
        } else {
            // 음성으로 말해도 되는 곳이어도, 영상 앱을 쓰거나 소리가 꺼져 있으면
            // 말풍선으로만 말합니다. 그 판단은 say()가 매번 합니다.
            say("알겠어요. 음성으로 말해 줄게요. 기억할게요.", true, 4200);
        }
    }

    private Button choiceButton(String text, String mode) {
        boolean compact = getResources().getDisplayMetrics()
                .heightPixels < dp(440);
        Button b = new Button(this);
        b.setLongClickable(false);
        b.setText(text);
        b.setTextSize(compact ? 16 : 19);
        b.setTextColor(Color.WHITE);
        b.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(240, 110, 95));
        bg.setCornerRadius(dp(20));
        b.setBackground(bg);
        b.setMinHeight(dp(compact ? 44 : 56));
        b.setOnClickListener(v -> {
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            choosePlace(mode);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        b.setLayoutParams(lp);
        return b;
    }

    /** 아이폰 루나와 같은 쓰담 메뉴입니다. 한 번 누르면 고를 수 있습니다. */
    private void showCareMenu() {
        if (destroyed || choiceBox == null || overlayBlocked()
                || inlineListening || inlinePending || !screenOn()) return;
        bubble.setVisibility(View.GONE);
        choiceBox.removeAllViews();
        choiceBox.setPadding(dp(14), dp(12), dp(14), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(255, 250, 244));
        bg.setCornerRadius(dp(24));
        bg.setStroke(dp(2), Color.rgb(238, 180, 165));
        choiceBox.setBackground(bg);
        TextView q = new TextView(this);
        q.setText("쓰담쓰담해 주실래요?");
        q.setTextSize(17);
        q.setTextColor(Color.rgb(60, 40, 35));
        q.setGravity(Gravity.CENTER);
        choiceBox.addView(q);
        choiceBox.addView(careButton("쓰담쓰담", "stroke"));
        choiceBox.addView(careButton("🍚 밥 주기", "feed"));
        choiceBox.addView(careButton("피곤/휴식", "rest"));
        choiceBox.addView(careButton("오늘의 한마디", "line"));
        choiceBox.setVisibility(View.VISIBLE);
        choiceShownAt = System.currentTimeMillis();
        positionChoice();
        final long shownAt = choiceShownAt;
        handler.postDelayed(() -> {
            if (choiceBox != null && shownAt == choiceShownAt
                    && choiceBox.getVisibility() == View.VISIBLE) {
                choiceBox.setVisibility(View.GONE);
            }
        }, 6000);
    }

    private Button careButton(String text, String kind) {
        Button b = new Button(this);
        b.setLongClickable(false);
        b.setText(text);
        b.setTextSize(16);
        b.setTextColor(Color.WHITE);
        b.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(240, 110, 95));
        bg.setCornerRadius(dp(20));
        b.setBackground(bg);
        b.setMinHeight(dp(48));
        b.setOnClickListener(v -> {
            if (destroyed || overlayBlocked() || !screenOn()
                    || syntheticTapGuard()) return;
            if (choiceBox != null) choiceBox.setVisibility(View.GONE);
            carePet(kind);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(8);
        b.setLayoutParams(lp);
        return b;
    }

    private void carePet(String kind) {
        restUntil = System.currentTimeMillis() + 4200;
        if ("stroke".equals(kind)) {
            setPetImage(R.drawable.happy);
            say("쓰담쓰담 고마워요. 💛", false, 2600);
        } else if ("feed".equals(kind)) {
            setPetImage(R.drawable.happy);
            say("냠냠, 밥 고마워요.", false, 3400);
        } else if ("rest".equals(kind)) {
            setPetImage(R.drawable.sad);
            say("조금 피곤해요. zZ", false, 4200);
        } else {
            String[] lines = {
                    "오늘도 한 걸음이면 충분해요. 옆에서 같이 걸을게요.",
                    "작은 걸음이 모이면 내일도 반짝반짝해요.",
                    "쉬어 가는 것도 앞으로 가는 거예요. 천천히 해요.",
                    "오늘의 달빛은 조용히 응원하는 빛이에요.",
                    "밥 잘 먹고, 물 한 모금 마시고, 어깨 한 번 펴 볼까요?"};
            int day = (int) (System.currentTimeMillis() / 86400000L);
            setPetImage(R.drawable.happy);
            say("오늘의 한마디예요. " + lines[Math.abs(day) % lines.length],
                    false, 5200);
        }
    }

    /** 듣는 중 표시를 딸기 창 오른쪽 위에 붙입니다. */
    private void refreshListenBadge() {
        if (listenBadge == null || badgeParams == null || wm == null) return;
        // 듣기 시작 약속·재시도 사이처럼 마이크가 실제로 꺼진
        // 동안에는 주황 듣는 중 표시를 띄우지 않습니다.
        boolean listening = (wakeListening || inlineListening)
                && !overlayBlocked() && !destroyed;
        listenBadge.setVisibility(listening ? View.VISIBLE : View.GONE);
        if (!listening || params == null) return;
        listenBadge.measure(
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int bw = listenBadge.getMeasuredWidth();
        // 배지는 귀 옆에 붙입니다. 창 투명 여백 위에 떨어져 보이지 않게요.
        badgeParams.x = Math.max(0, Math.min(
                params.x + visualX(WIN_W_DP / 2 + 16),
                Math.max(0, dm.widthPixels - bw)));
        badgeParams.y = Math.max(0, Math.min(
                params.y + visualY(PAD_TOP_DP + 36),
                Math.max(0, dm.heightPixels - dp(28))));
        try {
            wm.updateViewLayout(listenBadge, badgeParams);
        } catch (Exception ignored) {
        }
    }

    private void positionChoice() {
        if (choiceBox == null || choiceParams == null || wm == null) return;
        choiceBox.measure(
                View.MeasureSpec.makeMeasureSpec(
                        Math.max(dp(120), Math.min(dp(300),
                                getResources().getDisplayMetrics().widthPixels
                                        - dp(16))),
                        View.MeasureSpec.AT_MOST),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        int cw = choiceBox.getMeasuredWidth();
        int ch = choiceBox.getMeasuredHeight();
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int x = params.x + params.width / 2 - cw / 2;
        choiceParams.x = Math.max(dp(8), Math.min(x, Math.max(dp(8), dm.widthPixels - cw - dp(8))));
        // 선택지는 머리 바로 위에 붙입니다. 창 여백만큼 떨어지지 않게요.
        int y = params.y + visualY(PAD_TOP_DP + 50) - ch;
        if (y < dp(8)) y = params.y + visualY(WIN_H_DP + 6);
        // 독·검색 띠를 가리지 않게, 아래에 붙을 때는 띠 위에서 끝냅니다.
        int dockLimit = dm.heightPixels - dp(132);
        int kbTop = ChatTapService.keyboardTop();
        if (kbTop > 0) dockLimit = Math.min(dockLimit, kbTop - dp(8));
        if (y + ch > dockLimit && dockLimit - ch >= dp(8)) {
            y = dockLimit - ch;
        }
        if (y + ch > dockLimit) {
            // 선택지가 길어도 독·검색 띠 위에서 끝나게 합니다.
            // 위쪽 검색 띠 아래 자리가 모자랄 때만 맨 위를 씁니다.
            int topLimit = dm.heightPixels >= dp(560) ? dp(64) : dp(8);
            y = Math.max(topLimit, dockLimit - ch);
        }
        if (y < dp(8)) y = dp(8);
        choiceParams.y = y;
        try {
            wm.updateViewLayout(choiceBox, choiceParams);
        } catch (Exception ignored) {
        }
    }

    private boolean startForegroundWithNotification() {
        try { return startForegroundInner(); }
        catch (Throwable t) { recordCrash(this, "startForeground-all", t); return false; }
    }
    private boolean startForegroundInner() {
        String channelId = "dongchimi";
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            nm.createNotificationChannel(new NotificationChannel(
                    channelId, "동치미", NotificationManager.IMPORTANCE_LOW));
        }
        Intent open = new Intent(this, MainActivity.class);
        open.putExtra("open_settings", true);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(this, OverlayService.class);
        stop.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, channelId)
                : new Notification.Builder(this);
        Notification n;
        try {
            n = b.setContentTitle("동치미")
                .setContentText(NameStore.name(this) + "가 화면 위에 있어요. 누르면 설정이 열려요.")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentIntent(pi)
                .setOngoing(true)
                .build();
        } catch (Throwable t) {
            recordCrash(this, "overlay-notification", t);
            try {
                Notification.Builder fb = Build.VERSION.SDK_INT >= 26
                        ? new Notification.Builder(this, channelId)
                        : new Notification.Builder(this);
                n = fb.setContentTitle("동치미")
                        .setContentText("화면 위에 있어요.")
                        .setSmallIcon(android.R.drawable.ic_dialog_info)
                        .setOngoing(true).build();
            } catch (Throwable t2) {
                recordCrash(this, "overlay-notification-fallback", t2);
                return false;
            }
        }
        // "앱 사용 중에만 허용"으로 마이크를 허용하면, 다른 앱 위에
        // 떠 있는 동안 마이크를 쓰려면 microphone 타입 포그라운드
        // 서비스여야 합니다. 타입이 없으면 두 번 터치해 듣는 순간
        // 시스템이 앱을 멈출 수 있어, 마이크 권한이 있을 때는
        // microphone 타입을 함께 선언해 시작합니다.
        // 부팅 직후처럼 마이크 타입 시작이 막히는 자리에서는
        // specialUse 타입만으로 다시 시도해 앱이 중단되지 않게 합니다.
        foregroundNotification = n;
        boolean micGranted = false;
        try {
            // specialUse 타입은 안드로이드 14(API 34)에서 생긴 타입입니다.
            // 그 아래 기기에서 타입을 넘기면 매번 실패로 기록되어,
            // 설정 화면에 엉뚱한 "지난번 중단 이유"가 남습니다.
            if (Build.VERSION.SDK_INT >= 34) {
                // 처음 뜰 때는 마이크 타입으로 시작하지 않습니다.
                // "앱 사용 중에만 허용" 상태에서 마이크 타입 시작이
                // 삼성 패드에서 앱을 멈추게 할 수 있어, 두 번 터치해
                // 실제로 들을 때만 마이크 타입으로 올립니다.
                startForeground(1, n, android.content.pm.ServiceInfo
                        .FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(1, n);
            }
            return true;
        } catch (Throwable t) {
            // 마이크 타입 시작이 막힌 자리(부팅 등)에서는 이유를
            // 중단으로 남기지 않고 specialUse만으로 이어 갑니다.
            // 두 번 터치 듣기는 그때 다시 확인합니다.
            recordCrash(this, "startForeground-typed", t);
        }
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(1, n,
                        android.content.pm.ServiceInfo
                                .FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(1, n);
            }
            return true;
        } catch (Throwable t) {
            recordCrash(this, "startForeground-untyped", t);
            return false;
        }
    }

    /** 두 번 터치해 실제로 들을 때만 마이크 타입으로 올립니다. 실패해도 앱은 멈추지 않습니다. */
    private void upgradeForegroundForMic() {
        if (micTypeUpgraded || foregroundNotification == null) return;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) return;
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(1, foregroundNotification,
                        android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                        | android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            } else if (Build.VERSION.SDK_INT >= 29) {
                startForeground(1, foregroundNotification,
                        android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            }
            micTypeUpgraded = true;
        } catch (Throwable t) {
            recordCrash(this, "startForeground-mic-upgrade", t);
        }
    }

    // 4.82: 폴더를 열면 알약은 보이지 않아도 됩니다. 사용자가 폴더를 열었다는 것은
    // 하고자 하는 일이 있다는 뜻이기 때문입니다. 갤럭시는 접근성이 꺼져 있어 런처
    // 폴더 열림을 직접 알 수 없으므로, 무파 창 밖을 누르면 알약을 접고
    // 다음 바깥 누름이나 무파를 누르면 다시 보여 줍니다.
    private final Runnable pillReshow = () -> setPillHiddenOutside(false);

    private void setPillHiddenOutside(boolean hidden) {
        pillHiddenOutside = hidden;
        if (nameFootPill != null) {
            nameFootPill.setVisibility(hidden ? View.GONE : View.VISIBLE);
        }
        // 4.89: 바깥을 누를 때마다 숨김/보임을 뒤집으면 텍스트로
        // 말하기가 어디 갔는지 알 수 없습니다. 폴더를 열 때만 접고,
        // 20초 뒤나 무파를 누르면 반드시 다시 보여 줍니다.
        handler.removeCallbacks(pillReshow);
        if (hidden && !destroyed) handler.postDelayed(pillReshow, 20000L);
    }

    private void buildOverlay() {
        computePetScale();
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);

        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackground(null);
        root.setPadding(sdp(PAD_X_DP), sdp(PAD_TOP_DP), sdp(PAD_X_DP), sdp(PAD_BOTTOM_DP));
        root.setClipChildren(false);
        root.setClipToPadding(false);
        root.setElevation(0f);
        root.setOutlineProvider(null);

        // 말풍선은 딸기와 따로 띄웁니다. 나타나도 딸기 자리가 밀리지 않고,
        // 말풍선이 아래 앱의 터치를 막지도 않습니다.
        bubble = new TextView(this);
        bubble.setTextColor(Color.rgb(60, 40, 35));
        bubble.setTextSize(15);
        bubble.setLineSpacing(dp(2), 1.12f);
        bubble.setMaxWidth(Math.max(dp(40), Math.min(dp(220),
                getResources().getDisplayMetrics().widthPixels - dp(16))));
        bubble.setPadding(dp(14), dp(10), dp(14), dp(10));
        // 긴 문장이 화면을 가득 덮어 폴더·독·검색을 오래 가리지 않게 합니다.
        bubble.setMaxLines(getResources().getDisplayMetrics().heightPixels
                < dp(440) ? 4 : 7);
        // 꾹 눌러도 텍스트 선택·돋보기가 뜨지 않게 합니다.
        bubble.setTextIsSelectable(false);
        bubble.setLongClickable(false);
        bubble.setEllipsize(android.text.TextUtils.TruncateAt.END);
        bubble.setBackground(bubbleBackground());
        bubble.setElevation(0f);
        bubble.setOutlineProvider(null);
        bubble.setVisibility(View.GONE);

        // 말하기 방식 선택지는 처음부터 창에 붙여 둡니다.
        // 붙이지 않으면 선택지가 화면에 나오지 않습니다.
        choiceBox = new LinearLayout(this);
        choiceBox.setOrientation(LinearLayout.VERTICAL);
        choiceBox.setVisibility(View.GONE);

        pet = new ImageView(this);
        // 꾹 누르기는 4초 설정 열기만 합니다. 돋보기·텍스트 선택은 뜨지 않습니다.
        pet.setLongClickable(false);
        root.setLongClickable(false);
        pet.setBackground(null);
        pet.setClipToOutline(false);
        pet.setScaleType(ImageView.ScaleType.FIT_CENTER);
        pet.setElevation(0f);
        pet.setOutlineProvider(null);
        setPetImage(R.drawable.idle);
        pet.setPivotX(sdp(PET_W_DP / 2));
        pet.setPivotY(sdp(PET_H_DP - 23));
        pet.setCameraDistance(dp(900));
        CharacterStore.Character savedCharacter = CharacterStore.saved(this);
        pet.setContentDescription(savedCharacter == null
                ? NameStore.name(this) : NameStore.name(this) + " · " + savedCharacter.name);
        CharacterStore.applyCharacter(pet, savedCharacter, R.drawable.idle);
        root.addView(pet, new LinearLayout.LayoutParams(sdp(PET_W_DP), sdp(PET_H_DP)));

        // 무파 몸 중심 아래에 붙어 따라다니는 텍스트 말하기 알약입니다.
        // 고유번호는 발바닥에 숨겨 두고 알약에 보여 주지 않습니다.
        try {
            TextView nameFoot = new TextView(this);
            nameFootPill = nameFoot;
            nameFoot.setText("• 바로가기, 텍스트로 말하기");
            nameFoot.setContentDescription(NameStore.name(this)
                    + " 바로가기, 텍스트로 말하기");
            nameFoot.setTextSize(14);
            nameFoot.setTextColor(Color.WHITE);
            nameFoot.setGravity(Gravity.CENTER);
            nameFoot.setTextIsSelectable(false);
            nameFoot.setLongClickable(false);
            GradientDrawable footBg = new GradientDrawable();
            footBg.setColor(Color.argb(235, 24, 38, 64));
            footBg.setCornerRadius(dp(24));
            nameFoot.setBackground(footBg);
            nameFoot.setPadding(dp(18), dp(10), dp(18), dp(10));
            nameFoot.setMinHeight(dp(48));
            nameFoot.setClickable(true);
            nameFoot.setOnClickListener(v -> {
                if (destroyed || overlayBlocked() || !screenOn()
                        || syntheticTapGuard()) return;
                // 텍스트 알약은 설정이 아니라 입력 카드만 엽니다.
                setTextCardOpen(true);
                Intent i = new Intent(OverlayService.this,
                        VoiceActivity.class);
                i.putExtra("text_fallback", true);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(i); }
                catch (Exception ignored) { setTextCardOpen(false); }
            });
            LinearLayout.LayoutParams footLp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT);
            footLp.gravity = Gravity.CENTER_HORIZONTAL;
            root.addView(nameFoot, footLp);
        } catch (Throwable ignored) { }

        int type = Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        params = new WindowManager.LayoutParams(
                sdp(WIN_W_DP),
                sdp(WIN_H_DP),
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.START;
        params.dimAmount = 0f;
        bubbleParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        bubbleParams.dimAmount = 0f;
        choiceParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        choiceParams.gravity = Gravity.TOP | Gravity.START;
        choiceParams.dimAmount = 0f;
        // 듣는 중이라는 것을 눈에 보이게 알립니다. 몰래 듣는 것처럼 보이지 않게요.
        listenBadge = new TextView(this);
        listenBadge.setText("● 듣는 중");
        listenBadge.setTextIsSelectable(false);
        listenBadge.setLongClickable(false);
        listenBadge.setTextSize(11);
        listenBadge.setTextColor(Color.WHITE);
        listenBadge.setPadding(dp(8), dp(3), dp(8), dp(3));
        GradientDrawable badgeBg = new GradientDrawable();
        badgeBg.setColor(Color.argb(200, 220, 90, 80));
        badgeBg.setCornerRadius(dp(12));
        listenBadge.setBackground(badgeBg);
        listenBadge.setVisibility(View.GONE);
        badgeParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        badgeParams.gravity = Gravity.TOP | Gravity.START;
        badgeParams.dimAmount = 0f;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        lastScreenW = dm.widthPixels;
        lastScreenH = dm.heightPixels;
        // 아주 작은 화면·분할 화면에서도 그림과 여백이 같이 줄어 잘리지 않습니다.
        params.width = sdp(WIN_W_DP);
        params.height = sdp(WIN_H_DP);
        SharedPreferences prefs = getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
        float ratioX = prefs.getFloat("pet_x_ratio", -1f);
        float ratioY = prefs.getFloat("pet_y_ratio", -1f);
        int savedX = prefs.getInt("pet_x", -1);
        int savedY = prefs.getInt("pet_y", -1);
        params.x = clampX(ratioX >= 0 ? Math.round(ratioX * dm.widthPixels)
                : savedX >= 0 ? savedX : dm.widthPixels - params.width - dp(64));
        params.y = clampY(ratioY >= 0 ? Math.round(ratioY * dm.heightPixels)
                : savedY >= 0 ? savedY : dm.heightPixels - params.height - dp(96));
        // 투명한 여백은 터치가 아래 앱으로 통과하게 하던 보조 장치를 냈습니다.
        // 화면을 그릴 때 시스템이 부르는 콜백 안에서 반사 호출을 했는데,
        // 삼성 패드에서 그 호출이 막히면 UndeclaredThrowableException으로
        // 앱이 꺼졌습니다(4.75 실기기). 지금은 창 전체가 터치를 받습니다.
        // 캐릭터 그림이 있는 자리만 보이므로 큰 불편은 없습니다.
        wm.addView(root, params);
        wm.addView(bubble, bubbleParams);
        wm.addView(choiceBox, choiceParams);
        wm.addView(listenBadge, badgeParams);

        // 빈 공간을 터치하면 딸기가 옆모습으로 그 자리로 달려옵니다.
        // 창 밖 터치는 막지 않고 자리만 받아 옵니다.
        root.setOnTouchListener((v, e) -> {
            try {
            // 합성 터치는 빈 공간 누름으로도 세지 않습니다.
            if (syntheticTapGuard()) return false;
            // 직접 듣는 중에 창 밖을 누르면 다른 앱으로 옮기는
            // 것으로 보고 마이크를 바로 끕니다. 접근성이 꺼져
            // 있어 앞 앱 변화를 못 받는 경우에도, 금융 앱
            // 아이콘을 눌러 옮긴 뒤 마이크가 남지 않습니다.
            // 이름 부르기 듣기는 다른 앱 위에서도 이어지는
            // 기본 동작이라 그대로 둡니다.
            if (e.getActionMasked() == MotionEvent.ACTION_OUTSIDE
                    && (inlineListening || inlinePending)) {
                cancelInlineListening();
                acting = false;
                inlineStartPackage = "";
                if (!overlayBlocked()) scheduleWakeRetry(1200);
                return false;
            }
            if (e.getActionMasked() == MotionEvent.ACTION_OUTSIDE) {
                // 폴더·다른 앱을 여는 누름입니다. 알약·말풍선·선택지를
                // 접어 방해하지 않습니다(알약은 20초 뒤 다시 나옵니다).
                setPillHiddenOutside(true);
                if (bubble != null) bubble.setVisibility(View.GONE);
                if (choiceBox != null) choiceBox.setVisibility(View.GONE);
            }
            if (e.getActionMasked() == MotionEvent.ACTION_OUTSIDE
                    || e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                float rawX = e.getRawX();
                float rawY = e.getRawY();
                if (rawX > 0 && rawY > 0) runToTouch(rawX, rawY);
                return e.getActionMasked() == MotionEvent.ACTION_DOWN;
            }
            return false;
            } catch (Throwable t) {
                recordCrash(this, "overlay-root-touch", t);
                return false;
            }
        });

        pet.setOnTouchListener(new View.OnTouchListener() {
            private int startX, startY;
            private float downRawX, downRawY;
            private boolean moved;
            private boolean longPressed;
            private boolean secondTap;
            private boolean downDuringListening;
            private boolean multiTouch;
            private long lastDragUpdateAt = 0L;
            private final Runnable longPressHint = () -> {
                if (!destroyed && !moved && !longPressed) {
                    say("조금만 더 꾹 눌러 주세요.", false, 1600);
                }
            };
            private final Runnable longPress = () -> {
                // 4초를 채워도 그 사이에 숨거나 화면이 꺼졌으면 열지 않습니다.
                // 누르는 중에 합성 터치가 끼어든 경우도 열지 않습니다.
                if (destroyed || moved || !touching || overlayBlocked()
                        || textCardOpen
                        || !screenOn() || syntheticTapGuard()) return;
                longPressed = true;
                touching = false;
                pet.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                say("설정 화면을 열게요.", false);
                Intent i = new Intent(OverlayService.this, MainActivity.class);
                i.putExtra("open_settings", true);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(i);
                } catch (Exception ignored) {
                }
            };

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                // 터치 처리 중 오류가 나도 앱 전체가 꺼지지 않게 합니다.
                // 두 번 터치 듣기·4초 설정 같은 핵심 조작이라 이유를 남깁니다.
                try { return onTouchInner(v, e); }
                catch (Throwable t) {
                    recordCrash(OverlayService.this, "overlay-pet-touch", t);
                    touching = false;
                    return true;
                }
            }

            private boolean onTouchInner(View v, MotionEvent e) {
                // 합성 터치가 무파에 닿아도 누름으로 세지 않습니다.
                // 한 번 누름과 합쳐져 두 번 누르기 듣기가 켜지면 안 됩니다.
                if (syntheticTapGuard()) {
                    touching = false;
                    secondTap = false;
                    lastTapUpAt = 0L;
                    // 사용자가 누르는 중에 합성 터치가 끼어들면
                    // 4초 설정·힌트 약속도 함께 취소합니다.
                    handler.removeCallbacks(longPress);
                    handler.removeCallbacks(longPressHint);
                    return true;
                }
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        setPillHiddenOutside(false);
                        touching = true;
                        touchDownAt = System.currentTimeMillis();
                        lastUserTouchAt = touchDownAt; // 하품 모션 즉시 중단
                        multiTouch = false;
                        downDuringListening = inlineListening || inlinePending;
                        resetRootScale();
                        // 첫 번째 터치 뒤 0.9초 안에 다시 누르면 두 번째 터치입니다.
                        // 대기 중인 한 번 터치 동작만 취소하고, 두 번 터치인지는 기억합니다.
                        secondTap = lastTapUpAt > 0
                                && System.currentTimeMillis() - lastTapUpAt <= DOUBLE_TAP_MS;
                        if (pendingSingleTap != null) {
                            handler.removeCallbacks(pendingSingleTap);
                            pendingSingleTap = null;
                        }
                        moving = false;
                        // 앞모습으로 돌아왔으니 바라보는 방향도 앞입니다.
                        // 옛 방향에서 갑자기 뒷모습으로 바뀌지 않게요.
                        facingAngleDeg = 90.0;
                        if (pet != null) pet.animate().cancel();
                        dancing = false;
                        acting = false;
                        actionGeneration++;
                        blockGeneration++;
                        onBlock = null;
                        blockMoving = false;
                        moveGeneration++;   // 돌아다니던 움직임을 멈춥니다.
                        lookGeneration++;
                        danceGeneration++;
                        stopBreathing();
                        // 360도 축 회전 금지: 모습은 8방향 그림으로만 바꿉니다.
                        pet.setRotation(0f);
                        pet.setRotationX(0f);
                        pet.setRotationY(0f);
                        pet.setAlpha(1f);
                        pet.setTranslationX(0f);
                        pet.setTranslationY(0f);
                        // 방향 그림을 좌우로 뒤집으면 뒤로 걷는 것처럼 보입니다.
                        pet.setScaleX(1f);
                        pet.setScaleY(1f);
                        startX = params.x;
                        startY = params.y;
                        downRawX = e.getRawX();
                        downRawY = e.getRawY();
                        moved = false;
                        longPressed = false;
                        setPetImage(R.drawable.surprised);
                        // 4.83: 찌르면 바로 반응합니다. 짧은 말풍선만, 몸 비틀림 없이.
                        if (!secondTap && !downDuringListening && !overlayBlocked()) {
                            String[] pokeLines = {"앗, 간지러워요!", "왜 찔러요?",
                                    "건들지 마세요…", "히히, 그만요!"};
                            say(pokeLines[(int) (System.currentTimeMillis() / 1000)
                                    % pokeLines.length], false, 1400);
                        }
                        // 한 번 누른 직후 다시 눌러 꾹 눌러도 4초면 설정이 열립니다.
                        // 짧게 떼면 두 번 터치 듣기로 동작합니다.
                        handler.postDelayed(longPressHint, 2500);
                        handler.postDelayed(longPress, LONG_PRESS_MS);
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = Math.round(e.getRawX() - downRawX);
                        int dy = Math.round(e.getRawY() - downRawY);
                        if (Math.abs(dx) > dp(18) || Math.abs(dy) > dp(18)) {
                            if (!moved) {
                                moved = true;
                                secondTap = false;
                                handler.removeCallbacks(longPress); handler.removeCallbacks(longPressHint);
                                // 4.83: 들어 올리면 바로 놔 달라고 합니다.
                                setPetImage(R.drawable.surprised);
                                say("놔주세요! 놔!", false, 1600);
                            }
                        }
                        if (moved && !longPressed) {
                            int adjX = dx - (dx > 0 ? dp(18) : dx < 0 ? -dp(18) : 0);
                            int adjY = dy - (dy > 0 ? dp(18) : dy < 0 ? -dp(18) : 0);
                            params.x = clampX(startX + adjX);
                            params.y = clampY(startY + adjY);
                            // 이동 이벤트마다 창을 다시 그리면 폴더를
                            // 끌 때 렉이 생깁니다. 프레임당 한 번만 갱신하고
                            // 손을 뗄 때 마지막 자리를 확실히 그립니다.
                            long nowMs = System.currentTimeMillis();
                            if (nowMs - lastDragUpdateAt >= 16L) {
                                lastDragUpdateAt = nowMs;
                                safeUpdate();
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        touching = false;
                        handler.removeCallbacks(longPress); handler.removeCallbacks(longPressHint);
                        // 0.8초 넘게 눌렀다 뗀 것은 한 번·두 번 누르기로 세지 않습니다.
                        // 4초 꾹 눌러 설정을 연 뒤 뗀 것도 마찬가지입니다.
                        boolean heldLong = System.currentTimeMillis()
                                - touchDownAt > 800L;
                        if (heldLong && !moved) {
                            secondTap = false;
                            lastTapUpAt = 0;
                            if (pendingSingleTap != null) {
                                handler.removeCallbacks(pendingSingleTap);
                                pendingSingleTap = null;
                            }
                            setPetImage(inlineListening || inlinePending
                                    ? R.drawable.listen : R.drawable.idle);
                            if (!inlineListening && !inlinePending) breathe();
                            return true;
                        }
                        // 듣는 중에 한 번 더 눌러도 창이 열리거나 듣기가 끊기지 않습니다.
                        setPetImage(inlineListening || inlinePending
                                ? R.drawable.listen : R.drawable.idle);
                        if (multiTouch && !moved && !longPressed) {
                            // 두 손가락이 닿은 것은 두 번 누르기가 아닙니다.
                            multiTouch = false;
                            lastTapUpAt = 0;
                        } else if (downDuringListening && !moved && !longPressed) {
                            downDuringListening = false;
                            lastTapUpAt = 0;
                        } else if (moved) {
                            safeUpdate();
                            // 4.83: 놓으면 짧게 떨어지고 어질어질해합니다. 비틀림 없이 낙하만.
                            restUntil = System.currentTimeMillis() + REST_AFTER_DRAG_MS;
                            savePosition();
                            setPetImage(R.drawable.surprised);
                            say("어질어질해요… ✦", false, 1900);
                            pet.setTranslationY(-dp(14));
                            pet.animate().translationY(0f).rotation(0f)
                                    .setDuration(380).start();
                            // 키보드 위에 옮겨 놓았으면 손을 뗀 뒤 바로 비켜납니다.
                            int kb = ChatTapService.keyboardTop();
                            if (kb > 0) dodgeKeyboard(kb);
                        } else if (!longPressed) {
                            long now = System.currentTimeMillis();
                            if (secondTap) {
                                secondTap = false;
                                lastTapUpAt = 0;
                                lastDoubleTapAt = now;
                                // 두 번 누르면 큰 창 없이 그 자리에서 바로 듣습니다.
                                // 4초 이상 꾹 누를 때만 설정 창이 나옵니다.
                                startInlineListening(true);
                            } else if (now - lastDoubleTapAt < 1500) {
                                // 세 번 눌러도 창을 열거나 춤을 끼워 넣지 않습니다.
                                lastTapUpAt = 0;
                                restUntil = now + DOUBLE_TAP_MS + 400;
                            } else {
                                lastTapUpAt = now;
                                restUntil = now + DOUBLE_TAP_MS + 400;
                                pendingSingleTap = () -> {
                                    pendingSingleTap = null;
                                    lastTapUpAt = 0;
                                    // 두 번·세 번 눌러도 창은 열리지 않고,
                                    // 듣는 중이면 춤이 끼어들지 않습니다.
                                    if (!destroyed && !touching && !inlineListening
                                            && !inlinePending
                                            && !overlayBlocked()) showCareMenu();   // 아이폰처럼 한 번 누르면 쓰담 메뉴
                                };
                                handler.postDelayed(pendingSingleTap, DOUBLE_TAP_MS);
                            }
                        }
                        // 눌렀다 뗀 뒤에도 숨쉬기가 멈춘 채 남지 않게 합니다.
                        if (!inlineListening && !inlinePending
                                && !dancing && !moving) breathe();
                        return true;
                    case MotionEvent.ACTION_POINTER_DOWN:
                        multiTouch = true;
                        secondTap = false;
                        handler.removeCallbacks(longPress);
                        handler.removeCallbacks(longPressHint);
                        return true;
                    case MotionEvent.ACTION_CANCEL:
                        // 시스템이 터치를 가져간 경우입니다. 누른 것으로 치지 않습니다.
                        touching = false;
                        secondTap = false;
                        lastTapUpAt = 0;
                        if (pendingSingleTap != null) {
                            handler.removeCallbacks(pendingSingleTap);
                            pendingSingleTap = null;
                        }
                        handler.removeCallbacks(longPress); handler.removeCallbacks(longPressHint);
                        setPetImage(R.drawable.idle);
                        if (moved) {
                            restUntil = System.currentTimeMillis() + REST_AFTER_DRAG_MS;
                            savePosition();
                        }
                        if (!inlineListening && !inlinePending) breathe();
                        return true;
                    default:
                        return false;
                }
            }
        });

        breathe();
    }

    /** 빈 공간을 터치한 자리로 옆모습으로 달려갑니다. */
    private void runToTouch(float rawX, float rawY) {
        if (destroyed || pet == null || params == null || touching
                || overlayBlocked()
                || ChatTapService.keyboardTop() > 0) return;
        // 다른 앱(카카오톡 검색·키보드 등) 사용 중에는 달려가 가리지 않습니다.
        // 접근성이 꺼져 앞 앱을 모르면 홈으로 보고 움직입니다.
        // 앞 앱을 아는데 홈이 아닐 때만 달려가지 않습니다.
        if (!isHomeOrUnknown()) return;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        // 독과 검색 알약이 있는 위·아래 띠를 눌렀을 때는 달려가 가리지 않습니다.
        if (rawY < dp(104) || rawY > dm.heightPixels - dp(132)) return;
        // 누른 자리(폴더·아이콘) 위에 서지 않고 옆에 섭니다.
        // 그래야 폴더와 아이콘을 가리거나 다음 누름을 막지 않습니다.
        int sideOffset = rawX < dm.widthPixels / 2 ? dp(108) : -dp(108);
        int targetX = clampX(Math.round(rawX) + sideOffset
                - sdp(WIN_W_DP) / 2);
        int targetY = clampY(Math.round(rawY) - sdp(PAD_TOP_DP + PET_H_DP / 2));
        boolean alreadyNear = Math.abs(targetX - params.x) < dp(24)
                && Math.abs(targetY - params.y) < dp(24);
        dancing = false;
        acting = false;
        actionGeneration++;
        blockGeneration++;
        onBlock = null;
        blockMoving = false;
        lookGeneration++;
        restUntil = System.currentTimeMillis() + 35000;
        stayUntil = System.currentTimeMillis() + 35000;
        int distanceDp = Math.round((float) Math.hypot(targetX - params.x, targetY - params.y)
                / getResources().getDisplayMetrics().density);
        int dyDp = Math.round((targetY - params.y)
                / getResources().getDisplayMetrics().density);
        // 대파 AI 공통 이동입니다. 가까우면 걷고, 보통 거리면 뛰고,
        // 아주 멀 때만 날아갑니다. 도착 전 감속은 animateTo의
        // 부드러운 곡선이 맡고, 방향은 8방향으로 45도씩 돕니다.
        String mode = PetMotion.moveMode(distanceDp, dyDp, false);
        nextMoveFly = "fly".equals(mode);
        final boolean towardRight = rawX >= params.x + params.width / 2f;
        Runnable arrived = () -> {
            // 터치한 곳을 톡 치고, 바로 아래로 내려가지 않고
            // 그 자리에서 둘러보고 앉으며 한동안 머뭅니다.
            // 실제 터치는 보내지 않으므로 폴더·앱이 열리지 않습니다.
            savePosition();
            tapTouchedPoint(towardRight);
        };
        if (alreadyNear) {
            arrived.run();
            return;
        }
        long duration = PetMotion.durationMs(distanceDp);
        animateTo(targetX, targetY, duration,
                PetMotion.hopPx(distanceDp,
                        getResources().getDisplayMetrics().density), arrived);
    }

    /**
     * 터치한 곳으로 몸을 기울여 손으로 톡톡 치는 흉내입니다.
     * 실제 합성 터치는 보내지 않아 폴더·독·검색·앱 누름을
     * 방해하지 않고, 위험 버튼을 대신 누르는 일도 없습니다.
     */
    private void tapTouchedPoint(boolean towardRight) {
        if (destroyed || pet == null || touching || overlayBlocked()
                || !screenOn()) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        autonomousExpression(random.nextBoolean()
                ? R.drawable.happy : R.drawable.surprised);
        if (random.nextInt(100) < 45) say("톡!", false, 900);
        float reach = towardRight ? dp(7) : -dp(7);
        float lean = towardRight ? 7f : -7f;
        pet.animate().rotation(lean).translationX(reach)
                .translationY(-dp(6)).scaleX(1.05f).scaleY(0.95f)
                .setDuration(160)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(lean * 0.35f)
                            .translationX(reach * 0.35f).translationY(0f)
                            .scaleX(1f).scaleY(1f).setDuration(140)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().rotation(lean)
                                        .translationX(reach)
                                        .translationY(-dp(8))
                                        .scaleX(1.06f).scaleY(0.94f)
                                        .setDuration(160)
                                        .withEndAction(() -> {
                                            if (generation
                                                    != actionGeneration) {
                                                return;
                                            }
                                            pet.animate().rotation(0f)
                                                    .translationX(0f)
                                                    .translationY(0f)
                                                    .scaleX(1f).scaleY(1f)
                                                    .setDuration(280)
                                                    .withEndAction(() -> {
                                                        acting = false;
                                                        handler.postDelayed(
                                                                () -> {
                                                                    if (destroyed
                                                                            || touching
                                                                            || acting
                                                                            || moving
                                                                            || overlayBlocked()
                                                                            || !screenOn()) {
                                                                        return;
                                                                    }
                                                                    if (random.nextBoolean()) {
                                                                        lookAroundNow();
                                                                    } else {
                                                                        sitForAWhile();
                                                                    }
                                                                },
                                                                500 + random.nextInt(600));
                                                    }).start();
                                        }).start();
                            }).start();
                }).start();
    }

    /**
     * 행동과 함께 스스로 바뀌는 표정입니다.
     * 너무 자주 바뀌지 않게 짧은 간격의 중복 변경은 건너뜁니다.
     * 이동 방향 그림은 이 제한 없이 바로 바뀝니다.
     */
    private void autonomousExpression(int res) {
        // 표정 그림은 앞모습입니다. 이동 중이 아닐 때 표정을 바꾸면
        // 바라보는 방향도 앞쪽으로 맞춰, 뒷모습으로 오래 서 있거나
        // 다음 이동이 뒷모습에서 시작하지 않게 합니다.
        if (!moving && !touching) facingAngleDeg = 90.0;
        long now = System.currentTimeMillis();
        if (now - lastExpressionAt < 900L && res != R.drawable.surprised) {
            return;
        }
        boolean changed = res != lastExpressionRes;
        lastExpressionAt = now;
        lastExpressionRes = res;
        if (changed && pet != null && !moving && !touching
                && !acting && !dancing) {
            // 표정이 뚝 바뀌지 않게 아주 짧게 흐려졌다가 새 표정으로 옵니다.
            pet.animate().alpha(0.82f).setDuration(90)
                    .withEndAction(() -> {
                        setPetImage(res);
                        pet.animate().alpha(1f).setDuration(150).start();
                    }).start();
        } else {
            setPetImage(res);
        }
    }

    private void setPetImage(int fallbackRes) {
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), fallbackRes);
    }

    private void savePosition() {
        if (params == null) return;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                .putInt("pet_x", params.x)
                .putInt("pet_y", params.y)
                .putFloat("pet_x_ratio", dm.widthPixels > 0
                        ? params.x / (float) dm.widthPixels : 0f)
                .putFloat("pet_y_ratio", dm.heightPixels > 0
                        ? params.y / (float) dm.heightPixels : 0f)
                .apply();
    }

    /**
     * 말풍선은 따뜻한 크림색에 캐릭터 망토 색 테두리를 두릅니다.
     * 딸기 쪽 모서리만 작게 둥글려 꼬리처럼 보이게 합니다.
     * above가 참이면 말풍선이 딸기 위에 있어 아래쪽 모서리가 꼬리입니다.
     */
    private Drawable bubbleBackground(boolean above) {
        return bubbleBackground(above, 0);
    }

    /** side: 1=말풍선이 머리 오른쪽(꼬리 왼쪽), -1=머리 왼쪽(꼬리 오른쪽), 0=위·아래 */
    private Drawable bubbleBackground(boolean above, int side) {
        CharacterStore.Character character = CharacterStore.saved(this);
        int stroke = character == null
                ? Color.rgb(240, 180, 165) : character.color;
        return new BubbleDrawable(above, stroke, side);
    }

    private Drawable bubbleBackground() {
        return bubbleBackground(true);
    }

    /**
     * 말풍선 본체와 딸기 쪽으로 뾰족하게 나온 꼬리를 한 그림으로 그립니다.
     * 꼬리 중심은 딸기 몸 가운데를 따라 움직여, 말풍선이 화면 가장자리로
     * 밀려도 누구를 가리키는지 분명합니다.
     */
    private class BubbleDrawable extends Drawable {
        private final boolean above;
        private final int side;
        private final int strokeColor;
        private int alpha = 255;

        BubbleDrawable(boolean above, int strokeColor, int side) {
            this.above = above;
            this.strokeColor = strokeColor;
            this.side = side;
        }

        @Override
        public void draw(Canvas canvas) {
            android.graphics.Rect b = getBounds();
            if (b.width() <= 0 || b.height() <= 0) return;
            float tailH = dp(8);
            float r = dp(18);
            float left = b.left + dp(1) + (side > 0 ? tailH : 0);
            float right = b.right - dp(1) - (side < 0 ? tailH : 0);
            float top = b.top + (side != 0 || above ? dp(1) : tailH);
            float bottom = b.bottom - (side == 0 && above ? tailH : dp(1));
            if (bottom - top < r * 2) {
                top = b.top + dp(1);
                bottom = b.bottom - dp(1);
            }
            float tailCx = Math.max(left + dp(24),
                    Math.min(right - dp(24), b.left + bubbleTailCenterPx));
            float tailHalf = dp(9);
            Path path = new Path();
            path.moveTo(left + r, top);
            path.lineTo(right - r, top);
            path.arcTo(new RectF(right - 2 * r, top, right, top + 2 * r),
                    -90f, 90f);
            path.lineTo(right, bottom - r);
            path.arcTo(new RectF(right - 2 * r, bottom - 2 * r,
                    right, bottom), 0f, 90f);
            if (side == 0 && above) {
                path.lineTo(tailCx + tailHalf, bottom);
                path.lineTo(tailCx, b.bottom - dp(1));
                path.lineTo(tailCx - tailHalf, bottom);
            }
            path.lineTo(left + r, bottom);
            path.arcTo(new RectF(left, bottom - 2 * r,
                    left + 2 * r, bottom), 90f, 90f);
            path.lineTo(left, top + r);
            path.arcTo(new RectF(left, top, left + 2 * r, top + 2 * r),
                    180f, 90f);
            path.close();
            if (side != 0) {
                Path tail = new Path();
                float tailCy = Math.max(top + dp(22),
                        Math.min(bottom - dp(22), b.top + bubbleTailCenterPx));
                if (side > 0) {
                    tail.moveTo(left, tailCy - tailHalf);
                    tail.lineTo(b.left + dp(1), tailCy);
                    tail.lineTo(left, tailCy + tailHalf);
                } else {
                    tail.moveTo(right, tailCy - tailHalf);
                    tail.lineTo(b.right - dp(1), tailCy);
                    tail.lineTo(right, tailCy + tailHalf);
                }
                tail.close();
                path.addPath(tail);
            } else if (!above) {
                Path tail = new Path();
                tail.moveTo(tailCx - tailHalf, top);
                tail.lineTo(tailCx, b.top + dp(1));
                tail.lineTo(tailCx + tailHalf, top);
                tail.close();
                path.addPath(tail);
            }
            Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
            fill.setStyle(Paint.Style.FILL);
            fill.setColor(Color.rgb(255, 249, 242));
            fill.setAlpha(alpha);
            canvas.drawPath(path, fill);
            Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
            stroke.setStyle(Paint.Style.STROKE);
            stroke.setStrokeWidth(Math.max(1f, dp(1)));
            stroke.setStrokeJoin(Paint.Join.ROUND);
            stroke.setColor(Color.argb(200, Color.red(strokeColor),
                    Color.green(strokeColor), Color.blue(strokeColor)));
            stroke.setAlpha(alpha);
            canvas.drawPath(path, stroke);
        }

        @Override public void setAlpha(int alpha) { this.alpha = alpha; }
        @Override public void setColorFilter(ColorFilter colorFilter) { }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    /** 설정에서 캐릭터를 바꾸면 떠 있는 딸기의 말풍선 색도 바로 바꿉니다. */
    public static void refreshCharacter() {
        OverlayService service = running;
        if (service != null && !service.destroyed && service.bubble != null) {
            service.bubbleAbove = null;
            service.bubble.setBackground(service.bubbleBackground());
            CharacterStore.Character character = CharacterStore.saved(service);
            CharacterStore.applyCharacter(service.pet, character, R.drawable.happy);
            if (character != null) {
                service.pet.setContentDescription(NameStore.name(service) + " · " + character.name);
                service.say(NameStore.name(service) + " · " + character.name + "예요. "
                        + character.trait + "이에요.", false);
            }
        }
    }

    private int clampX(int x) {
        int w = getResources().getDisplayMetrics().widthPixels;
        // 창 전체가 화면 안에 남게 합니다. 창 일부라도 화면 밖으로 나가면
        // 흔들릴 때 몸통 양옆과 귀가 잘려 보이기 때문입니다.
        int min = dp(8);
        int winW = params != null && params.width > 0 ? params.width : sdp(WIN_W_DP);
        int max = w - winW - dp(8);
        return Math.max(min, Math.min(x, Math.max(min, max)));
    }

    private int clampY(int y) {
        int h = getResources().getDisplayMetrics().heightPixels;
        int min = dp(8);
        int winH = params != null && params.height > 0 ? params.height : sdp(WIN_H_DP);
        int max = h - winH - dp(8);
        // 발과 발밑 번호가 아래 독·검색 띠를 가리거나 화면 아래에서
        // 잘리지 않게, 창 전체가 아니라 보이는 몸 기준으로 가장
        // 아래 자리를 정합니다. 끌어서 내려놓아도, 옛 저장 위치를
        // 되살려도, 클릭 자리로 가도 독·검색 위에 서지 않습니다.
        // 높이가 아주 작은 분할·가로 화면에서는 독 띠를 빼면 설
        // 자리가 없어 창 전체가 화면 안에 드는 기준만 씁니다.
        if (h >= dp(560)) {
            max = Math.min(max, dockSafeY());
        }
        return Math.max(min, Math.min(y, Math.max(min, max)));
    }

    /** 발과 발 밑 번호가 아래 독·검색 띠를 가리지 않는 가장 아래 창 자리입니다. */
    private int dockSafeY() {
        int h = getResources().getDisplayMetrics().heightPixels;
        return Math.max(dp(8), h - dp(132) - sdp(WIN_H_DP - 2));
    }

    private void safeUpdate() {
        if (destroyed || root == null || wm == null) return;
        try {
            wm.updateViewLayout(root, params);
        } catch (Exception ignored) {
        }
        if (bubble != null && bubble.getVisibility() == View.VISIBLE) {
            positionBubble();
        }
        if (choiceBox != null && choiceBox.getVisibility() == View.VISIBLE) {
            positionChoice();
        }
        refreshListenBadge();
    }

    /**
     * 말풍선은 머리 옆에 붙이고, 화면 가장자리 안쪽에만 둡니다.
     * 옆자리가 모자란 작은 화면에서만 머리 위·발 아래로 붙입니다.
     */
    private void positionBubble() {
        if (bubble == null || bubbleParams == null || wm == null
                || params == null) return;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int kbTop = ChatTapService.keyboardTop();
        int bottomMargin = kbTop > 0
                ? Math.max(dp(132), dm.heightPixels - kbTop + dp(8))
                : dp(132);
        int topLimitY = dm.heightPixels >= dp(560) ? dp(64) : dp(8);
        // 몸이 보이는 가로 범위입니다. 말풍선은 이 옆에 붙습니다.
        int bodyLeft = params.x + visualX(PAD_X_DP + VIS_INSET_X_DP);
        int bodyRight = params.x + visualX(
                PAD_X_DP + PET_W_DP - VIS_INSET_X_DP);
        int headCenterY = params.y + visualY(PAD_TOP_DP + 78);
        int roomRight = dm.widthPixels - dp(8) - (bodyRight + dp(6));
        int roomLeft = bodyLeft - dp(6) - dp(8);
        int side = 0;
        if (roomRight >= dp(120) && roomRight >= roomLeft) side = 1;
        else if (roomLeft >= dp(120)) side = -1;
        else if (roomRight >= dp(96)) side = 1;
        else if (roomLeft >= dp(96)) side = -1;
        int maxBubbleW = side != 0
                ? Math.min(dp(220), side > 0 ? roomRight : roomLeft)
                : Math.max(dp(40),
                        Math.min(dp(220), dm.widthPixels - dp(16)));
        maxBubbleW = Math.max(dp(40), maxBubbleW);
        bubble.setMaxWidth(maxBubbleW);
        if (side > 0) bubble.setPadding(dp(23), dp(10), dp(15), dp(10));
        else if (side < 0) bubble.setPadding(dp(15), dp(10), dp(23), dp(10));
        else bubble.setPadding(dp(15), dp(10), dp(15), dp(18));
        int maxBubbleH = Math.max(dp(60), Math.min(
                Math.round(dm.heightPixels * 0.45f),
                dm.heightPixels - dp(168)));
        bubble.measure(
                View.MeasureSpec.makeMeasureSpec(maxBubbleW,
                        View.MeasureSpec.AT_MOST),
                View.MeasureSpec.makeMeasureSpec(maxBubbleH,
                        View.MeasureSpec.AT_MOST));
        int bw = bubble.getMeasuredWidth();
        int bh = bubble.getMeasuredHeight();
        boolean above = true;
        if (side > 0) {
            bubbleParams.x = Math.min(bodyRight + dp(6),
                    Math.max(dp(8), dm.widthPixels - bw - dp(8)));
        } else if (side < 0) {
            bubbleParams.x = Math.max(dp(8), bodyLeft - dp(6) - bw);
        } else {
            int x = params.x + params.width / 2 - bw / 2;
            bubbleParams.x = Math.max(dp(8), Math.min(x,
                    Math.max(dp(8), dm.widthPixels - bw - dp(8))));
        }
        int y;
        if (side != 0) {
            // 머리 높이에 맞추되 위쪽 띠와 아래 독·검색 띠를 가리지 않습니다.
            y = headCenterY - bh / 2;
        } else {
            int aboveY = params.y + visualY(PAD_TOP_DP + 22) - bh;
            int belowY = params.y + visualY(WIN_H_DP + 6); // 알약 아래, 겹치지 않게
            above = PetMotion.bubbleAbove(aboveY, belowY, bh,
                    dm.heightPixels, dp(64), bottomMargin);
            y = above ? aboveY : belowY;
            bubble.setPadding(dp(15), above ? dp(10) : dp(18),
                    dp(15), above ? dp(18) : dp(10));
        }
        if (y < topLimitY) y = topLimitY;
        int dockLimitY = dm.heightPixels - bottomMargin - bh;
        if (y > dockLimitY) y = Math.max(topLimitY, dockLimitY);
        bubbleParams.y = y;
        // 옆 말풍선 꼬리는 머리 높이를, 위·아래 말풍선 꼬리는 몸 가운데를 가리킵니다.
        bubbleTailCenterPx = side != 0
                ? headCenterY - bubbleParams.y
                : params.x + params.width / 2 - bubbleParams.x;
        if (bubbleAbove == null || bubbleAbove != above
                || bubbleSide != side) {
            bubbleAbove = above;
            bubbleSide = side;
            bubble.setBackground(bubbleBackground(above, side));
        } else if (bubble.getBackground() != null) {
            bubble.getBackground().invalidateSelf();
        }
        try {
            wm.updateViewLayout(bubble, bubbleParams);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // 화면을 돌리거나 접었다 펴도 딸기가 화면 밖에 남지 않게 합니다.
        // 옛 방향의 키보드 자리와 진행 중 이동은 버립니다. 새 창이 다시 알려 줍니다.
        ChatTapService.clearKeyboardTop();
        moveGeneration++;
        actionGeneration++;
        danceGeneration++;
        lookGeneration++;
        moving = false;
        acting = false;
        dancing = false;
        touching = false;
        contextMode = "";
        contextPackage = "";
        blockGeneration++;
        onBlock = null;
        blockMoving = false;
        resetRootScale();
        if (pet != null) {
            pet.animate().cancel();
            pet.setRotation(0f);
            pet.setTranslationX(0f);
            pet.setTranslationY(0f);
            pet.setScaleX(1f);
            pet.setScaleY(1f);
            setPetImage(R.drawable.idle);
        }
        if (params != null) {
            // 화면을 돌리거나 접어도 같은 비율 자리에 남습니다.
            // 가장자리로 튀었다가 돌아올 때 자리가 바뀌지 않게요.
            DisplayMetrics dm = getResources().getDisplayMetrics();
            // 창 왼쪽 위가 아니라 발 가운데 비율을 지킵니다.
            // 화면을 돌리거나 접어 창 크기가 바뀌어도 몸이
            // 갑자기 옆으로 튀지 않게 하기 위해서입니다.
            float ratioX = lastScreenW > 0
                    ? (params.x + params.width / 2f) / lastScreenW : -1f;
            float ratioY = lastScreenH > 0
                    ? (params.y + footOffsetPx()) / (float) lastScreenH
                    : -1f;
            applyWindowSize();
            if (ratioX >= 0) params.x = clampX(
                    Math.round(ratioX * dm.widthPixels)
                            - params.width / 2);
            if (ratioY >= 0) params.y = clampY(
                    Math.round(ratioY * dm.heightPixels)
                            - footOffsetPx());
            lastScreenW = dm.widthPixels;
            lastScreenH = dm.heightPixels;
            safeUpdate();
            savePosition();
            breathe();
        }
    }

    private void stopBreathing() {
        breatheGeneration++;
        if (pet != null) pet.animate().cancel();
    }

    private void breathe() {
        if (destroyed || pet == null || dancing || moving || acting || touching
                || overlayBlocked() || !screenOn()) return;
        final int generation = ++breatheGeneration;
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        pet.animate().scaleX(face * 1.018f).scaleY(0.988f)
                .translationY(-dp(1)).rotation(0f).setDuration(1700)
                .withEndAction(() -> {
                    if (destroyed || generation != breatheGeneration || dancing || moving
                            || acting || touching || overlayBlocked()
                            || !screenOn()) return;
                    pet.animate().scaleX(face).scaleY(1f)
                            .translationY(0f).rotation(0f).setDuration(2100)
                            .withEndAction(() -> {
                                if (generation == breatheGeneration) breathe();
                            }).start();
                }).start();
    }

    /** 멈춰 있을 때 가끔 둘러보고 눈을 깜빡이는 것처럼 몸을 살짝 움직입니다. */
    private boolean screenOn() {
        PowerManager pm = getSystemService(PowerManager.class);
        if (pm != null && !pm.isInteractive()) return false;
        // 잠금 화면에서는 화면이 켜져 있어도 마이크를 켜지 않습니다.
        android.app.KeyguardManager km =
                getSystemService(android.app.KeyguardManager.class);
        return km == null || !km.isKeyguardLocked();
    }

    private void scheduleLookAround() {
        handler.postDelayed(() -> {
            if (!destroyed && pet != null && !touching && !dancing && !moving && !acting
                    && !inlineListening && !overlayBlocked() && screenOn()) {
                float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
                float dir = random.nextBoolean() ? 1f : -1f;
                final int generation = ++lookGeneration;
                stopBreathing();
                int[] faces = {R.drawable.happy, R.drawable.think, R.drawable.idle};
                setPetImage(faces[random.nextInt(faces.length)]);
                pet.animate().rotation(dir * 1.1f).translationX(dir * dp(2))
                        .scaleX(face * 0.99f).scaleY(0.965f).setDuration(260)
                        .withEndAction(() -> {
                            if (destroyed || generation != lookGeneration
                                    || moving || dancing || touching) return;
                            pet.animate().rotation(0f).translationX(0f)
                                .scaleX(face).scaleY(1f).setDuration(340)
                                .withEndAction(() -> {
                                    if (destroyed || generation != lookGeneration
                                            || moving || dancing || touching) return;
                                    setPetImage(R.drawable.idle);
                                    breathe();
                                }).start();
                        }).start();
            }
            scheduleLookAround();
        }, 7000 + random.nextInt(5000));
    }

    /**
     * 쉬는 시간에도 살아 있게 합니다. 5~8초마다 표정을 바꾸고,
     * 가만히 있을 때는 공통 자율 모션과 작은 기울임을 이어서
     * 무표정으로 오래 서 있지 않게 합니다. 영상·집중·키보드 상황에서는
     * 소리 없이 표정과 작은 기울임만 합니다.
     */
    private void scheduleIdleLife() {
        handler.postDelayed(() -> {
            if (destroyed) return;
            if (pet != null && !touching && !moving && !dancing
                    && !inlineListening && !inlinePending
                    && !overlayBlocked() && screenOn()) {
                // 뒷모습·대각선 뒷모습으로 서 있으면 표정보다 먼저
                // 45도씩 앞쪽으로 돌아옵니다. 뒷모습으로 오래 서
                // 있지 않게 하기 위해서입니다.
                int sector = PetMotion.directionSector(facingAngleDeg);
                if (sector >= 5) {
                    turnFacingToFront(moveGeneration);
                    scheduleIdleLife();
                    return;
                }
                int faceRoll = random.nextInt(100);
                autonomousExpression(faceRoll < 40 ? R.drawable.happy
                        : faceRoll < 65 ? R.drawable.think
                        : faceRoll < 85 ? R.drawable.idle
                        : R.drawable.surprised);
                boolean quiet = "video".equals(contextMode)
                        || "focus".equals(contextMode)
                        || "keyboard".equals(contextMode)
                        || "other".equals(contextMode)
                        || "sleepy".equals(contextMode);
                if (!acting) {
                    int roll = random.nextInt(100);
                    if (!quiet && roll < 42) {
                        // 만세·손 핥기·앉기·점프·두리번거리기·하품·
                        // 기지개·손 흔들기를 공통 모델로 자율 실행합니다.
                        playCommonIdleMotion();
                    } else {
                        // 작은 기울임과 호흡으로 제자리에서도 움직입니다.
                        stopBreathing();
                        float dir = random.nextBoolean() ? 1f : -1f;
                        final int generation = ++lookGeneration;
                        pet.animate().rotation(dir * 2.2f)
                                .translationX(dir * dp(2))
                                .scaleX(1.015f).scaleY(0.99f)
                                .setDuration(380)
                                .withEndAction(() -> {
                                    if (destroyed
                                            || generation != lookGeneration
                                            || moving || dancing || touching) {
                                        return;
                                    }
                                    pet.animate().rotation(0f)
                                            .translationX(0f)
                                            .scaleX(1f).scaleY(1f)
                                            .setDuration(460)
                                            .withEndAction(() -> {
                                                if (generation
                                                        == lookGeneration) {
                                                    breathe();
                                                }
                                            }).start();
                                }).start();
                    }
                }
            }
            scheduleIdleLife();
        }, PetMotion.directionSector(facingAngleDeg) >= 5
                ? 2500L
                : IDLE_LIFE_MIN_MS
                        + random.nextInt((int) (IDLE_LIFE_MAX_MS
                                - IDLE_LIFE_MIN_MS)));
    }

    private boolean isHomeOrUnknown() {
        String fg = ChatTapService.foregroundPackage();
        return fg == null || fg.isEmpty() || fg.contains("launcher")
                || fg.endsWith(".home") || fg.contains(".home.")
                || fg.equals(getPackageName());
    }

    private void scheduleWander() {
        handler.postDelayed(() -> {
            if (destroyed) return;
            // 꾹 누른 뒤 창이 숨으며 터치 종료를 놓치면 touching이 남습니다.
            // 8초 넘게 눌린 상태면 풀어 자율 이동이 다시 시작되게 합니다.
            if (touching && System.currentTimeMillis() - touchDownAt > 8000L) {
                touching = false;
                if (pet != null) {
                    pet.animate().cancel();
                    pet.setRotation(0f);
                    pet.setTranslationX(0f);
                    pet.setTranslationY(0f);
                    pet.setScaleX(1f);
                    pet.setScaleY(1f);
                    setPetImage(R.drawable.idle);
                }
                breathe();
            }
            // 행동이 중간에 끊겨 상태가 남으면 스스로 풀어 다시 움직입니다.
            if (!touching && !inlineListening && !inlinePending
                    && System.currentTimeMillis() > restUntil + 12000L
                    && (acting || moving || dancing)) {
                acting = false;
                moving = false;
                dancing = false;
                actionGeneration++;
                moveGeneration++;
                danceGeneration++;
                if (pet != null) {
                    pet.animate().cancel();
                    pet.setRotation(0f);
                    pet.setTranslationX(0f);
                    pet.setTranslationY(0f);
                    pet.setScaleX(1f);
                    pet.setScaleY(1f);
                    setPetImage(R.drawable.idle);
                }
                resetRootScale();
                breathe();
            }
            if (sensitiveHidden && !ChatTapService.isSensitiveScreen()) {
                // 시간이 지났다는 이유만으로 풀지 않습니다. 금융 앱에 오래
                // 머물러도 오버레이가 다시 나타나면 안 되기 때문입니다.
                // 접근성이 금융이 아닌 앱으로 옮긴 것을 확인했을 때만 풉니다.
                String fg = ChatTapService.lastForegroundPackage();
                boolean leftSensitive = fg != null && !fg.isEmpty()
                        && !ChatTapService.isFinancePackageName(fg)
                        && ChatTapService.foregroundAt() > sensitiveHiddenAt;
                if (leftSensitive) setSensitiveHidden(false);
            }
            // 키보드 때문에 작아진 경우에만 키보드가 닫히면 원래 크기로 돌립니다.
            // 영상 앱 모서리에서 작아진 크기는 여기서 풀지 않습니다.
            if (keyboardScaled && ChatTapService.keyboardTop() <= 0) {
                resetRootScale();
            }
            // 행동·이동·춤 상태가 세대 변화 없이 15초 넘게 그대로면
            // 중간에 끊겨 남은 상태로 보고 풀어 자율 이동을 다시 시작합니다.
            long stateKey = ((long) moveGeneration << 42)
                    ^ ((long) actionGeneration << 21) ^ danceGeneration
                    ^ (acting ? 1L : 0L) ^ (moving ? 2L : 0L)
                    ^ (dancing ? 4L : 0L);
            if ((acting || moving || dancing) && !touching
                    && !inlineListening && !inlinePending) {
                if (stateKey != watchdogStateKey) {
                    watchdogStateKey = stateKey;
                    watchdogStateSince = System.currentTimeMillis();
                } else if (System.currentTimeMillis()
                        - watchdogStateSince > 15000L) {
                    acting = false;
                    moving = false;
                    dancing = false;
                    actionGeneration++;
                    moveGeneration++;
                    danceGeneration++;
                    blockGeneration++;
                    blockMoving = false;
                    onBlock = null;
                    if (pet != null) {
                        pet.animate().cancel();
                        pet.setRotation(0f);
                        pet.setTranslationX(0f);
                        pet.setTranslationY(0f);
                        pet.setScaleX(1f);
                        pet.setScaleY(1f);
                        setPetImage(R.drawable.idle);
                    }
                    watchdogStateKey = -1L;
                    breathe();
                }
            } else {
                watchdogStateKey = -1L;
            }
            if (overlayBlocked()) {
                applyOverlayVisibility();
            } else if (!touching && !dancing && !moving && !acting
                    && screenOn() && System.currentTimeMillis() >= restUntil) {
                int kb = ChatTapService.keyboardTop();
                if (kb <= 0 && keyboardScaled) resetRootScale();
                if (kb > 0 && params != null
                        && params.y + params.height > kb - dp(4)) {
                    dodgeKeyboard(kb);
                } else if (System.currentTimeMillis() - lastUserTouchAt >= 60000L
                        && System.currentTimeMillis() - lastSoleYawnAt >= 60000L
                        && !sensitiveHidden && !inlineListening && !inlinePending) {
                    soleYawn();
                } else {
                    chooseContextAction();
                }
            }
            scheduleWander();
        }, 4000 + random.nextInt(3500));
    }

    /**
     * 상황별 자율 동행 모드입니다.
     * 영상 앱에서는 자막을 가리지 않는 모서리에 작게 앉아 조용히 같이 보고,
     * 지도·게임·웹툰 같은 집중 앱에서는 구석으로 비켜 대기하고,
     * 밤·충전 중에는 졸린 표정으로 쉬고, 홈에서는 지정 블록을 탐험합니다.
     * 법·보안·개인정보·사용자 방해 금지 안에서는 자유롭게 움직입니다.
     */
    private void chooseContextAction() {
        if (overlayBlocked()) {
            applyOverlayVisibility();
            return;
        }
        String fg = ChatTapService.foregroundPackage();
        if (ChatTapService.isFinancePackageName(fg)) {
            setSensitiveHidden(true);
            return;
        }
        String pkg = fg == null ? "" : fg.toLowerCase(Locale.US);
        boolean home = isHomeOrUnknown();
        if (ChatTapService.keyboardTop() > 0) {
            // 키보드가 떠 있으면 돌아다니며 글자를 가리지 않고
            // 제자리에서 작게 반응만 합니다.
            contextMode = "keyboard";
            contextPackage = pkg;
            restUntil = System.currentTimeMillis() + 12000
                    + random.nextInt(8000);
            if (random.nextInt(100) < 45) lookAroundNow();
            else sitForAWhile();
            return;
        }
        if (!home && isVideoPackage(pkg)) {
            settleInCorner("video", pkg, "조용히 같이 볼게요.");
            return;
        }
        if (!home && isFocusPackage(pkg)) {
            settleInCorner("focus", pkg, "방해 안 할게요. 구석에서 기다릴게요.");
            return;
        }
        if (isNightOrCharging()) {
            if (root != null) root.animate().scaleX(1f).scaleY(1f).setDuration(300).start();
            contextMode = "sleepy";
            contextPackage = pkg;
            restUntil = System.currentTimeMillis() + 25000 + random.nextInt(20000);
            sleepyRest();
            return;
        }
        if (!home) {
            onBlock = null;
            blockMoving = false;
            // 영상 앱 모서리에서 작아진 크기가 다른 앱까지 남지 않게 합니다.
            if (root != null) root.animate().scaleX(1f).scaleY(1f).setDuration(300).start();
            // 그 밖의 앱에서는 본문을 가리지 않게 제자리에서 작게 반응만 합니다.
            contextMode = "other";
            contextPackage = pkg;
            restUntil = System.currentTimeMillis() + 15000 + random.nextInt(15000);
            if (random.nextInt(100) < 45) lookAroundNow();
            else sitForAWhile();
            return;
        }
        contextMode = "home";
        contextPackage = pkg;
        if (root != null) root.animate().scaleX(1f).scaleY(1f).setDuration(300).start();
        chooseFreeAction();
    }

    private boolean isVideoPackage(String pkg) {
        String[] keys = {"youtube", "netflix", "disney", "wavve", "tving",
                "coupang.play", "watcha", "twitch", "primevideo", "hbo",
                "instagram", "tiktok", "musically", "spotify"};
        for (String k : keys) if (pkg.contains(k)) return true;
        return false;
    }

    private boolean isFocusPackage(String pkg) {
        String[] keys = {"nmap", "maps", "tmap", "kakaonavi", "locnall",
                "game", "webtoon", "comic", "naver.webtoon"};
        for (String k : keys) if (pkg.contains(k)) return true;
        return false;
    }

    private boolean isNightOrCharging() {
        // 충전 중이라는 이유만으로 낮에도 계속 졸지 않습니다.
        // 밤에만 졸린 표정으로 쉬고, 낮에는 블록 탐험을 이어 갑니다.
        int hour = java.util.Calendar.getInstance()
                .get(java.util.Calendar.HOUR_OF_DAY);
        return hour >= 23 || hour < 6;
    }

    /** 자막·본문을 가리지 않게 오른쪽 아래 모서리에 작게 앉아 기다립니다. */
    private void settleInCorner(String mode, String pkg, String message) {
        boolean already = mode.equals(contextMode) && pkg.equals(contextPackage);
        contextMode = mode;
        contextPackage = pkg;
        restUntil = System.currentTimeMillis() + 45000 + random.nextInt(30000);
        if (already) {
            // 이미 모서리에 있으면 가끔 표정만 바꾸고 조용히 앉아 있습니다.
            if (random.nextInt(100) < 35) {
                setPetImage(random.nextBoolean()
                        ? R.drawable.happy : R.drawable.think);
            }
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int targetX = clampX(dm.widthPixels - sdp(WIN_W_DP) - dp(4));
        // 아래 자막 줄·독·검색 띠와 내비게이션 바를 피해 앉습니다.
        int targetY = dockSafeY();
        say(message, false, 2600);
        animateTo(targetX, targetY, 1100, dp(18), () -> {
            if (root != null && params != null) {
                // 발이 닿은 자리를 축으로 작아져 자리가 튀지 않게 합니다.
                root.setPivotX(params.width / 2f);
                root.setPivotY(params.height);
                root.animate().scaleX(0.78f).scaleY(0.78f)
                        .setDuration(350).start();
                // 작아진 뒤 말풍선이 머리에 다시 붙게 합니다.
                handler.postDelayed(this::safeUpdate, 400);
            }
            sitForAWhile();
        });
    }

    /** 밤·충전 중에는 하품하듯 천천히 쉬는 표정과 움직임입니다. */
    private void sleepyRest() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.think);
        if (random.nextInt(100) < 18) {
            say(random.nextBoolean() ? "졸려요. 조금 쉴게요." : "하암, 쉬는 중이에요.",
                    false, 3000);
        }
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        pet.animate().scaleX(face * 1.04f).scaleY(0.92f)
                .translationY(dp(6)).rotation(-2f).setDuration(900)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != actionGeneration || touching) return;
                    pet.animate().scaleX(face).scaleY(1f).translationY(0f)
                            .rotation(0f).setDuration(700)
                            .withEndAction(() -> finishFreeAction(generation))
                            .start();
                }, 3500 + random.nextInt(3000))).start();
    }


    /** 1분 이상 터치가 없으면 왼쪽 발바닥을 들고 하품하는 기본 모션입니다.
     *  고유번호는 왼쪽 발바닥 이미지에 새겨져 있어 들었을 때 보입니다.
     *  사용자가 터치하면 ACTION_DOWN에서 애니메이션을 취소해 즉시 멈춥니다. */
    private void soleYawn() {
        if (destroyed || pet == null || touching || sensitiveHidden) return;
        acting = true;
        lastSoleYawnAt = System.currentTimeMillis();
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.yawn);
        say("하암…", false, 2200);
        // 왼쪽 발바닥이 보이도록 몸을 왼쪽으로 기울이고 살짝 들어 올립니다.
        pet.animate().rotation(-9f).translationY(-dp(7)).scaleX(1.03f).scaleY(0.97f)
                .setDuration(900)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != actionGeneration || touching) return;
                    pet.animate().rotation(0f).translationY(0f).scaleX(1f).scaleY(1f)
                            .setDuration(700)
                            .withEndAction(() -> finishFreeAction(generation))
                            .start();
                }, 2600)).start();
        restUntil = System.currentTimeMillis() + 9000;
    }


    /**
     * 대파 AI 공통 자율 모션입니다. 루나·딸기와 같은 움직임·표정을
     * 무파도 그대로 씁니다. 스프라이트가 없는 동작은 몸 기울기·튐·
     * 늘어남과 표정 교체로 게임 캐릭터처럼 표현합니다.
     * 금융·결제·비밀번호·키보드·영상 상황에서는 호출 쪽이 막습니다.
     */
    private void playCommonIdleMotion() {
        if (destroyed || pet == null || touching || overlayBlocked()
                || !screenOn() || inlineListening || inlinePending) return;
        String motion = PetMotion.commonIdleMotion(random.nextInt(100));
        if ("manse".equals(motion)) cheerManse();
        else if ("lick".equals(motion)) lickHand();
        else if ("sit".equals(motion)) sitForAWhile();
        else if ("jump".equals(motion)) jumpInPlace();
        else if ("look".equals(motion)) lookAroundNow();
        else if ("yawn".equals(motion)) yawnNow();
        else if ("stretch".equals(motion)) stretchBody();
        else waveHand();
    }

    /** 만세: 몸을 쭉 늘려 폴짝 뛰며 기뻐합니다. */
    private void cheerManse() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        if (random.nextInt(100) < 30) say("만세!", false, 1100);
        pet.animate().scaleX(0.94f).scaleY(1.12f)
                .translationY(-dp(16)).rotation(-2f).setDuration(240)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().scaleX(0.96f).scaleY(1.1f)
                            .translationY(-dp(12)).rotation(2f)
                            .setDuration(200)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().scaleX(1.05f).scaleY(0.93f)
                                        .translationY(dp(3)).rotation(0f)
                                        .setDuration(200)
                                        .withEndAction(() -> {
                                            if (generation
                                                    != actionGeneration) {
                                                return;
                                            }
                                            pet.animate().scaleX(1f)
                                                    .scaleY(1f)
                                                    .translationY(0f)
                                                    .setDuration(240)
                                                    .withEndAction(() ->
                                                            finishFreeAction(
                                                                    generation))
                                                    .start();
                                        }).start();
                            }).start();
                }).start();
    }

    /** 손 핥기: 고개를 숙여 작게 세 번 끄덕입니다. */
    private void lickHand() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.think);
        float dir = random.nextBoolean() ? 1f : -1f;
        pet.animate().rotation(dir * 5f).translationX(dir * dp(3))
                .translationY(dp(5)).scaleX(0.98f).scaleY(0.96f)
                .setDuration(260)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(dir * 2f)
                            .translationY(dp(2)).setDuration(180)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().rotation(dir * 5f)
                                        .translationY(dp(5))
                                        .setDuration(220)
                                        .withEndAction(() -> {
                                            if (generation
                                                    != actionGeneration) {
                                                return;
                                            }
                                            setPetImage(R.drawable.happy);
                                            pet.animate().rotation(0f)
                                                    .translationX(0f)
                                                    .translationY(0f)
                                                    .scaleX(1f).scaleY(1f)
                                                    .setDuration(320)
                                                    .withEndAction(() ->
                                                            finishFreeAction(
                                                                    generation))
                                                    .start();
                                        }).start();
                            }).start();
                }).start();
    }

    /** 기지개: 천천히 쭉 늘었다가 풀립니다. */
    private void stretchBody() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(random.nextBoolean()
                ? R.drawable.yawn : R.drawable.think);
        pet.animate().scaleX(0.93f).scaleY(1.11f)
                .translationY(-dp(10)).rotation(-3f).setDuration(700)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != actionGeneration
                            || touching) return;
                    setPetImage(R.drawable.happy);
                    pet.animate().scaleX(1.04f).scaleY(0.95f)
                            .translationY(dp(3)).rotation(0f)
                            .setDuration(420)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().scaleX(1f).scaleY(1f)
                                        .translationY(0f).setDuration(300)
                                        .withEndAction(() ->
                                                finishFreeAction(generation))
                                        .start();
                            }).start();
                }, 450)).start();
    }

    /** 하품: 발바닥 모션과 별개로 가볍게 하품합니다. */
    private void yawnNow() {
        if (destroyed || pet == null || touching || sensitiveHidden) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.yawn);
        if (random.nextInt(100) < 40) say("하암…", false, 1600);
        pet.animate().scaleX(1.04f).scaleY(0.94f)
                .translationY(dp(4)).rotation(-2f).setDuration(650)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != actionGeneration
                            || touching) return;
                    pet.animate().scaleX(1f).scaleY(1f)
                            .translationY(0f).rotation(0f).setDuration(500)
                            .withEndAction(() ->
                                    finishFreeAction(generation)).start();
                }, 700)).start();
    }

    /** 손 흔들기: 몸을 좌우로 흔들며 인사합니다. */
    private void waveHand() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        if (random.nextInt(100) < 35) say("안녕!", false, 1100);
        pet.animate().rotation(-8f).translationX(-dp(5))
                .translationY(-dp(4)).setDuration(200)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(8f).translationX(dp(5))
                            .setDuration(220)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().rotation(-6f)
                                        .translationX(-dp(4))
                                        .setDuration(200)
                                        .withEndAction(() -> {
                                            if (generation
                                                    != actionGeneration) {
                                                return;
                                            }
                                            pet.animate().rotation(0f)
                                                    .translationX(0f)
                                                    .translationY(0f)
                                                    .setDuration(260)
                                                    .withEndAction(() ->
                                                            finishFreeAction(
                                                                    generation))
                                                    .start();
                                        }).start();
                            }).start();
                }).start();
    }

    /** 제자리 점프: 웅크렸다가 뛰고 착지에서 눌립니다. */
    private void jumpInPlace() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(random.nextBoolean()
                ? R.drawable.happy : R.drawable.surprised);
        if (random.nextInt(100) < 30) say("폴짝!", false, 900);
        pet.animate().scaleX(1.06f).scaleY(0.9f)
                .translationY(dp(5)).setDuration(180)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().scaleX(0.94f).scaleY(1.09f)
                            .translationY(-dp(30)).rotation(-2f)
                            .setDuration(260)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().scaleX(1.07f)
                                        .scaleY(0.92f).translationY(dp(3))
                                        .rotation(0f).setDuration(220)
                                        .withEndAction(() -> {
                                            if (generation
                                                    != actionGeneration) {
                                                return;
                                            }
                                            pet.animate().scaleX(1f)
                                                    .scaleY(1f)
                                                    .translationY(0f)
                                                    .setDuration(240)
                                                    .withEndAction(() ->
                                                            finishFreeAction(
                                                                    generation))
                                                    .start();
                                        }).start();
                            }).start();
                }).start();
    }

    /** 빙글 돌기와 손 흔들기처럼 살아 있는 모션을 더합니다. */
    private void spinAndWave() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        if (random.nextInt(100) < 45) {
            say(random.nextBoolean() ? "빙글!" : "안녕!", false, 1400);
        }
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        boolean spin = random.nextBoolean();
        if (spin) {
            // 평면 그림을 축으로 돌리지 않고 8방향 그림을 차례로 바꿔
            // 모습을 유지하면서 한 바퀴 돕니다.
            final double[] angles = {45, 0, -45, -90, -135, 180, 135, 90};
            final int[] step = {0};
            Runnable turn = new Runnable() {
                @Override public void run() {
                    if (generation != actionGeneration || destroyed
                            || pet == null || touching) return;
                    if (step[0] >= angles.length) {
                        facingAngleDeg = 90.0;
                        setPetImage(R.drawable.happy);
                        pet.animate().translationY(0f).setDuration(180)
                                .withEndAction(
                                        () -> finishFreeAction(generation))
                                .start();
                        return;
                    }
                    facingAngleDeg = angles[step[0]++];
                    setPetImage(directionImageFromAngle(facingAngleDeg));
                    pet.setTranslationY(-dp(8));
                    handler.postDelayed(this, 95);
                }
            };
            handler.post(turn);
        } else {
            pet.animate().rotation(face * -7f).translationX(face * dp(5))
                    .setDuration(220)
                    .withEndAction(() -> pet.animate().rotation(face * 7f)
                            .translationX(face * -dp(5)).setDuration(220)
                            .withEndAction(() -> pet.animate().rotation(0f)
                                    .translationX(0f).setDuration(220)
                                    .withEndAction(() -> finishFreeAction(generation))
                                    .start()).start()).start();
        }
    }

    /** 바탕화면을 자유롭게 돌아다니며 걷기·뛰기·앉기·돌아보기·앱 톡 때리기를 합니다. */
    private void chooseFreeAction() {
        // 행동 뒤에는 쉬는 시간을 넉넉히 둡니다. 같은 행동을 연달아
        // 반복하지 않고, 가끔은 아무것도 하지 않고 숨만 쉬며 딴짓합니다.
        // 살아 있지만 방해하지 않는 리듬입니다.
        if (System.currentTimeMillis() < stayUntil) {
            // 머무는 동안에는 제자리 행동만 합니다. 오래 쉴 때만
            // 천천히 바닥으로 복귀합니다.
            restUntil = System.currentTimeMillis() + 9000
                    + random.nextInt(6000);
            int stayRoll = random.nextInt(100);
            if (stayRoll < 70) playCommonIdleMotion();
            else {
                autonomousExpression(random.nextBoolean()
                        ? R.drawable.happy : R.drawable.think);
                breathe();
            }
            return;
        }
        int roll = random.nextInt(100);
        int category = roll < 10 ? 0 : roll < 22 ? 1 : roll < 28 ? 2
                : roll < 40 ? 3 : roll < 56 ? 4 : roll < 60 ? 5
                : roll < 63 ? 6 : roll < 74 ? 7 : roll < 79 ? 8
                : roll < 84 ? 9 : roll < 91 ? 10 : roll < 95 ? 11
                : roll < 97 ? 12 : roll < 99 ? 13 : 14;
        if (category == lastFreeCategory && category != 0
                && random.nextInt(100) < 80) {
            // 같은 행동이 또 나오면 한 번만 다시 뽑습니다.
            roll = random.nextInt(100);
            category = roll < 10 ? 0 : roll < 22 ? 1 : roll < 28 ? 2
                    : roll < 40 ? 3 : roll < 56 ? 4 : roll < 60 ? 5
                    : roll < 63 ? 6 : roll < 74 ? 7 : roll < 79 ? 8
                    : roll < 84 ? 9 : roll < 91 ? 10 : roll < 95 ? 11
                    : roll < 97 ? 12 : roll < 99 ? 13 : 14;
        }
        lastFreeCategory = category;
        long now = System.currentTimeMillis();
        switch (category) {
            case 0:
                // 딴짓: 숨 쉬며 표정만 바꾸거나, 공통 자율 모션을 합니다.
                restUntil = now + 11000 + random.nextInt(7000);
                if (random.nextInt(100) < 55) {
                    playCommonIdleMotion();
                } else {
                    autonomousExpression(random.nextBoolean()
                            ? R.drawable.happy : R.drawable.think);
                    breathe();
                }
                break;
            case 1:
                restUntil = now + 12000 + random.nextInt(8000);
                sitForAWhile();
                break;
            case 2:
                restUntil = now + 16000 + random.nextInt(10000);
                sleepyRest();
                break;
            case 3:
                restUntil = now + 7000 + random.nextInt(5000);
                lookAroundNow();
                break;
            case 4:
                restUntil = now + 6500 + random.nextInt(5500);
                wanderFreely(false);
                break;
            case 5:
                restUntil = now + 7500 + random.nextInt(5500);
                wanderFreely(true);
                break;
            case 6:
                restUntil = now + 7500 + random.nextInt(5500);
                runToEdgeAndBump();
                break;
            case 7:
                restUntil = now + 8500 + random.nextInt(6500);
                goSitOnObject();
                break;
            case 8:
                restUntil = now + 6500 + random.nextInt(5500);
                goDodgeObject();
                break;
            case 9:
                restUntil = now + 6500 + random.nextInt(5500);
                goTapAppIcon();
                break;
            case 10:
                restUntil = now + 8000 + random.nextInt(6000);
                goStairs();
                break;
            case 11:
                restUntil = now + 7500 + random.nextInt(5500);
                goJumpOverBlock();
                break;
            case 12:
                restUntil = now + 6500 + random.nextInt(5000);
                if (random.nextBoolean()) playCommonIdleMotion();
                else spinAndWave();
                break;
            case 13:
                restUntil = now + 7500 + random.nextInt(5500);
                surprisedHop();
                break;
            default:
                restUntil = now + 6500 + random.nextInt(5000);
                goPushPullBlock();
                break;
        }
    }

    /** 깜짝 놀라 폴짝 뛰었다가 앞모습으로 돌아옵니다. */
    private void surprisedHop() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.surprised);
        if (random.nextInt(100) < 40) say("깜짝이야!", false, 1100);
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        pet.animate().scaleX(face * 0.94f).scaleY(1.08f)
                .translationY(-dp(20)).rotation(-2f).setDuration(180)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().scaleX(face * 1.05f).scaleY(0.94f)
                            .translationY(dp(3)).rotation(0f)
                            .setDuration(170)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                setPetImage(R.drawable.happy);
                                pet.animate().scaleX(face).scaleY(1f)
                                        .translationY(0f).setDuration(240)
                                        .withEndAction(() ->
                                                finishFreeAction(generation))
                                        .start();
                            }).start();
                }).start();
    }

    /** 창 위쪽에서 발이 닿는 자리까지의 거리입니다. */
    private int footOffsetPx() {
        return sdp(PAD_TOP_DP + PET_H_DP - VIS_INSET_BOTTOM_DP);
    }

    private int footX() {
        return params == null ? 0 : params.x + params.width / 2;
    }

    private int footY() {
        return params == null ? 0 : params.y + footOffsetPx();
    }

    /**
     * 지금 확정된 투명 블록입니다.
     * 접근성이 꺼져 있거나 화면이 아직 안정되지 않았으면 빈 목록이고,
     * 그때는 기존 오버레이 이동만 합니다.
     */
    private java.util.List<TransparentBlocks.Block> currentBlocks() {
        if (overlayBlocked() || ChatTapService.keyboardTop() > 0) {
            return new java.util.ArrayList<>();
        }
        ChatTapService tapper = ChatTapService.running();
        if (tapper == null) return new java.util.ArrayList<>();
        return tapper.refreshBlocksNow(footOffsetPx());
    }

    private TransparentBlocks.Block pickBlock() {
        java.util.List<TransparentBlocks.Block> blocks = currentBlocks();
        if (blocks.isEmpty()) return null;
        return blocks.get(random.nextInt(blocks.size()));
    }

    private int blockTargetX(TransparentBlocks.Block block) {
        return clampX(block.centerX() - sdp(WIN_W_DP) / 2);
    }

    private int blockTargetY(TransparentBlocks.Block block) {
        // 발이 블록 윗면에 닿는 자리입니다. 살짝 겹쳐 앉은 느낌을 줍니다.
        return clampY(block.top - footOffsetPx() + dp(4));
    }

    /**
     * 확정 블록으로 점프해 올라갑니다.
     * 낮은 블록은 한 번에, 높은 블록은 중간 블록을 거쳐 점프점프합니다.
     * 갈 수 있는 블록이 없으면 무리하지 않고 false를 돌려줍니다.
     */
    private boolean goBlockPath() {
        if (destroyed || pet == null || params == null || touching
                || overlayBlocked()) {
            return false;
        }
        java.util.List<TransparentBlocks.Block> blocks = currentBlocks();
        java.util.List<TransparentBlocks.Block> path =
                TransparentBlocks.planPath(footX(), footY(), blocks,
                        getResources().getDisplayMetrics().density);
        if (path.isEmpty()) return false;
        blockMoving = true;
        final int generation = ++blockGeneration;
        hopAlongPath(path, 0, generation);
        return true;
    }

    private void hopAlongPath(
            java.util.List<TransparentBlocks.Block> path, int index,
            int generation) {
        if (destroyed || generation != blockGeneration || touching
                || overlayBlocked()) {
            blockMoving = false;
            return;
        }
        TransparentBlocks.Block block = path.get(index);
        int targetX = blockTargetX(block);
        int targetY = blockTargetY(block);
        int distanceDp = Math.round((float) Math.hypot(
                targetX - params.x, targetY - params.y)
                / getResources().getDisplayMetrics().density);
        long duration = PetMotion.durationMs(distanceDp);
        int rise = footY() - block.top;
        int hop = rise > dp(140) ? dp(56)
                : rise > dp(24) ? dp(42) : dp(28);
        // 점프할 땐 기쁘거나 놀란 표정입니다. 방향 그림은 이동이 맡습니다.
        autonomousExpression(random.nextBoolean()
                ? R.drawable.happy : R.drawable.surprised);
        animateJumpTo(targetX, targetY, duration, hop, () -> {
            if (destroyed || generation != blockGeneration || touching
                    || overlayBlocked()) {
                blockMoving = false;
                onBlock = null;
                return;
            }
            onBlock = block;
            if (index + 1 < path.size()) {
                // 중간 블록에서 잠깐 눌렸다가 다음 블록으로 점프점프합니다.
                acting = true;
                autonomousExpression(R.drawable.think);
                pet.animate().scaleX(1.06f).scaleY(0.92f)
                        .translationY(dp(5)).setDuration(150)
                        .withEndAction(() -> {
                            if (generation != blockGeneration) return;
                            pet.animate().scaleX(1f).scaleY(1f)
                                    .translationY(0f).setDuration(160)
                                    .withEndAction(() -> {
                                        acting = false;
                                        handler.postDelayed(() ->
                                                hopAlongPath(path,
                                                        index + 1,
                                                        generation),
                                                260 + random.nextInt(220));
                                    }).start();
                        }).start();
            } else {
                blockMoving = false;
                sitOnBlock(generation);
            }
        });
    }

    /** 블록 위에 앉아 쉬고, 둘러보거나 작은 점프를 한 뒤 내려옵니다. */
    private void sitOnBlock(int generation) {
        if (destroyed || pet == null || touching
                || generation != blockGeneration) {
            return;
        }
        acting = true;
        stopBreathing();
        autonomousExpression(R.drawable.happy);
        if (random.nextInt(100) < 30) {
            say("여기 앉을게요.", false, 1400);
        }
        pet.animate().scaleX(1.05f).scaleY(0.9f).translationY(dp(7))
                .rotation(0f).setDuration(420)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != blockGeneration
                            || touching) {
                        return;
                    }
                    int roll = random.nextInt(100);
                    if (roll < 35) {
                        lookOnBlock(generation);
                    } else if (roll < 60) {
                        smallJumpOnBlock(generation);
                    } else {
                        descendFromBlock(generation);
                    }
                }, 2300 + random.nextInt(2600))).start();
    }

    /** 높은 곳에서 둘러봅니다. 생각 표정과 몸 기울임으로 표현합니다. */
    private void lookOnBlock(int generation) {
        if (destroyed || pet == null || generation != blockGeneration) {
            return;
        }
        autonomousExpression(R.drawable.think);
        pet.animate().scaleX(1f).scaleY(1f).translationY(0f)
                .rotation(-3.5f).translationX(-dp(4)).setDuration(320)
                .withEndAction(() -> {
                    if (generation != blockGeneration) return;
                    pet.animate().rotation(3.5f).translationX(dp(4))
                            .setDuration(440)
                            .withEndAction(() -> {
                                if (generation != blockGeneration) return;
                                pet.animate().rotation(0f).translationX(0f)
                                        .setDuration(300)
                                        .withEndAction(() ->
                                                descendFromBlock(generation))
                                        .start();
                            }).start();
                }).start();
    }

    /** 블록 위에서 작은 점프를 하고 내려옵니다. */
    private void smallJumpOnBlock(int generation) {
        if (destroyed || pet == null || params == null
                || generation != blockGeneration) {
            return;
        }
        autonomousExpression(R.drawable.happy);
        if (random.nextInt(100) < 35) say("폴짝!", false, 900);
        acting = false;
        animateJumpTo(params.x, params.y, 460, dp(24), () -> {
            if (generation != blockGeneration) return;
            descendFromBlock(generation);
        });
    }

    /**
     * 앉았다가 점프해서 아래 빈자리로 내려옵니다.
     * 독과 검색이 있는 아래 띠 위에는 서지 않습니다.
     */
    private void descendFromBlock(int generation) {
        if (destroyed || pet == null || params == null) return;
        onBlock = null;
        blockMoving = false;
        acting = true;
        stopBreathing();
        autonomousExpression(R.drawable.surprised);
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int side = params.x + params.width / 2 < dm.widthPixels / 2
                ? dp(130) : -dp(130);
        int targetX = clampX(params.x + side);
        int dockLimitY = dm.heightPixels - dp(132) - footOffsetPx();
        // 낮은 블록에서는 독 위로 올라가지 않고 옆으로만 내려옵니다.
        int targetY = clampY(Math.min(
                Math.max(params.y + dp(110), dp(120)),
                Math.max(params.y, dockLimitY)));
        // 앉았다가 점프해 내려옵니다.
        pet.animate().scaleX(1.06f).scaleY(0.9f).translationY(dp(6))
                .rotation(0f).setDuration(300)
                .withEndAction(() -> {
                    if (destroyed || generation != blockGeneration
                            || touching) {
                        acting = false;
                        return;
                    }
                    acting = false;
                    animateJumpTo(targetX, targetY, 680, dp(38), () -> {
                        if (generation != blockGeneration) return;
                        autonomousExpression(R.drawable.happy);
                        facingAngleDeg = 90.0;
                        setPetImage(R.drawable.idle);
                        breathe();
                        savePosition();
                    });
                }).start();
    }

    /** 확정 블록 위에 올라앉습니다. 블록이 없으면 걷기로 바꿉니다. */
    private void goSitOnObject() {
        if (!goBlockPath()) wanderFreely(false);
    }

    /** 블록을 계단처럼 밟고 오릅니다. 블록이 없으면 제자리에서 쉽니다. */
    private void goStairs() {
        if (!goBlockPath()) sitForAWhile();
    }

    /**
     * 기기 기울기를 읽어 화면을 눕힌 각도대로 중력이 바뀌는 것처럼 반응합니다.
     * 0도에서는 버티고, 45도쯤에서는 기울며 미끄러지고, 90도쯤에서는 크게 기울어집니다.
     */
    private void startTiltSensor() {
        // 기기 기울기 미끄러짐은 끕니다. 패드를 45도로 들어도 딸기는
        // 평면 화면 위를 다니는 것처럼 움직입니다. "미끄러졌어요" 말풍선도 없습니다.
        if (pet != null) pet.setRotation(0f);
    }

    private void stopTiltSensor() {
        try {
            if (sensorManager != null && tiltListener != null) {
                sensorManager.unregisterListener(tiltListener);
            }
        } catch (Exception ignored) {
        }
    }

    /** 확정 블록을 점프해 넘습니다. 블록이 없으면 둘러보기로 바꿉니다. */
    private void goJumpOverBlock() {
        TransparentBlocks.Block block = pickBlock();
        if (block == null) {
            lookAroundNow();
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        boolean toRight = block.centerX() < dm.widthPixels / 2;
        int leftX = clampX(block.left - sdp(WIN_W_DP) - dp(8));
        int rightX = clampX(block.right + dp(8));
        final int startX = toRight ? leftX : rightX;
        final int landX = toRight ? rightX : leftX;
        final int startY = Math.min(dockSafeY(),
                clampY(block.top - footOffsetPx() + dp(70)));
        final int generation = blockGeneration;
        animateTo(startX, startY, 800 + random.nextInt(500), dp(18), () -> {
            if (generation != blockGeneration || overlayBlocked()) return;
            autonomousExpression(R.drawable.happy);
            if (random.nextInt(100) < 35) say("폴짝!", false, 900);
            animateJumpTo(landX, startY, 650, dp(72), () -> {
                acting = false;
                autonomousExpression(R.drawable.happy);
                facingAngleDeg = 90.0;
                setPetImage(R.drawable.idle);
                breathe();
            });
        });
    }

    /** 블록을 밀었다가 당기는 흉내를 냅니다. 실제 아이콘은 움직이지 않습니다. */
    private void goPushPullBlock() {
        TransparentBlocks.Block block = pickBlock();
        if (block == null) {
            spinAndWave();
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        boolean pushRight = block.centerX() < dm.widthPixels / 2;
        int nearX = clampX(pushRight
                ? block.left - sdp(WIN_W_DP) + dp(30)
                : block.right - dp(30));
        int nearY = Math.min(dockSafeY(),
                clampY(block.top - footOffsetPx() + dp(60)));
        final int blockGen = blockGeneration;
        animateTo(nearX, nearY, 900 + random.nextInt(600), dp(18), () -> {
            if (destroyed || pet == null || touching
                    || blockGen != blockGeneration
                    || overlayBlocked()) return;
            acting = true;
            final int generation = ++actionGeneration;
            stopBreathing();
            float dir = pushRight ? 1f : -1f;
            if (random.nextInt(100) < 40) {
                say(random.nextBoolean() ? "밀어요, 끙!" : "당겨요, 끙!",
                        false, 1200);
            }
            autonomousExpression(R.drawable.think);
            pet.animate().rotation(dir * 7f).translationX(dir * dp(6))
                    .scaleX(0.96f).scaleY(1.04f).setDuration(360)
                    .withEndAction(() -> {
                        if (generation != actionGeneration) return;
                        pet.animate().rotation(dir * -6f)
                                .translationX(dir * -dp(5))
                                .scaleX(1.04f).scaleY(0.96f).setDuration(360)
                                .withEndAction(() -> {
                                    if (generation != actionGeneration) return;
                                    pet.animate().rotation(dir * 7f)
                                            .translationX(dir * dp(6))
                                            .setDuration(320)
                                            .withEndAction(() -> {
                                                if (generation
                                                        != actionGeneration) {
                                                    return;
                                                }
                                                pet.animate().rotation(0f)
                                                        .translationX(0f)
                                                        .translationY(0f)
                                                        .scaleX(1f).scaleY(1f)
                                                        .setDuration(280)
                                                        .withEndAction(() ->
                                                                finishFreeAction(
                                                                        generation))
                                                        .start();
                                            }).start();
                                }).start();
                    }).start();
        });
    }

    /** 확정 블록 앞까지 갔다가 옆으로 비켜 지나갑니다. */
    private void goDodgeObject() {
        TransparentBlocks.Block block = pickBlock();
        if (block == null) {
            wanderFreely(false);
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        boolean passLeft = block.centerX() > dm.widthPixels / 2;
        int nearX = clampX(passLeft
                ? block.left - sdp(WIN_W_DP) - dp(24)
                : block.right + dp(24));
        int nearY = Math.min(dockSafeY(),
                clampY(block.top - footOffsetPx() + dp(60)));
        final int blockGen = blockGeneration;
        animateTo(nearX, nearY, 900 + random.nextInt(700), dp(18), () -> {
            if (blockGen != blockGeneration || overlayBlocked()) return;
            if (random.nextInt(100) < 5) {
                // 부딪힌 반응과 비켜 가기를 동시에 하지 않습니다.
                bumpPain(passLeft);
                return;
            }
            int awayX = clampX(nearX + (passLeft ? -dp(90) : dp(90)));
            int awayY = clampY(nearY - dp(70)
                    + random.nextInt(Math.max(1, dp(140))));
            animateTo(awayX, awayY, 700 + random.nextInt(500), dp(26),
                    null);
        });
    }

    private void wanderFreely(boolean run) {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int w = dm.widthPixels;
        int margin = w < dp(500) ? dp(8) : dp(42);
        int spanX = Math.max(1, w - sdp(WIN_W_DP) - margin * 2);
        // 날아다니지 않습니다. 높이 차이는 점프로 오르내립니다.
        onBlock = null;
        blockMoving = false;
        int floorY = dockSafeY();
        int targetX = margin + random.nextInt(spanX);
        // 아래쪽에만 머물지 않게 자율 이동 높이를 바꿉니다. 바닥
        // 띠(독·검색 위)만이 아니라 한두 줄 위 높이까지 점프해
        // 오르내리며, 높은 곳에서는 블록·클릭 자리처럼 머뭅니다.
        // 위쪽 검색 띠를 가리지 않게 가장 높은 자리도 몸이 띠
        // 아래에 남는 범위로 제한합니다(clampY와 머리 자리 기준).
        int heightRoll = random.nextInt(100);
        int targetY;
        boolean idleLong = System.currentTimeMillis() - lastUserTouchAt
                >= 60000L;
        if (heightRoll < 30) {
            targetY = floorY;
        } else if (heightRoll < 55) {
            targetY = clampY(floorY - dp(140));
        } else if (heightRoll < 80) {
            targetY = clampY(floorY - dp(280));
        } else {
            // 가끔은 위쪽까지 올라가 화면 곳곳을 다닙니다.
            // 머리·귀가 위쪽 검색 띠를 가리지 않는 범위에서만요.
            int highY = clampY(dp(16));
            int spanY = Math.max(1, floorY - dp(320) - highY);
            targetY = clampY(highY + random.nextInt(spanY));
        }
        // 터치한 지 1분이 안 됐으면 아래로 내려가지 않습니다.
        // 아래 이동은 1분 이상 터치가 없을 때만 합니다.
        if (!idleLong && targetY > params.y) targetY = params.y;
        if (Math.abs(targetX - params.x) < dp(110)) {
            targetX = clampX(w - sdp(WIN_W_DP) - params.x);
        }
        int distanceDp = Math.round((float) Math.hypot(targetX - params.x, targetY - params.y)
                / getResources().getDisplayMetrics().density);
        long duration = PetMotion.durationMs(distanceDp);
        final boolean hitsEdge = targetX <= margin + dp(4)
                || targetX >= w - sdp(WIN_W_DP) - margin - dp(4);
        // 높이 차이가 크면 날아가지 않고 점프로 오르내립니다.
        Runnable wanderDone = () -> {
            // 도착하면 바로 다시 떠나지 않고 그 자리에서 한동안 머뭅니다.
            restUntil = System.currentTimeMillis()
                    + 10000L + random.nextInt(8000);
            if (hitsEdge && random.nextInt(100) < 5) {
                bumpPain(params.x > w / 2);
            } else if (random.nextInt(100) < 55) {
                // 걷고 나서 바로 굳지 않고 앉거나 둘러보는 동작으로 잇습니다.
                handler.postDelayed(() -> {
                    if (destroyed || touching || acting || moving
                            || overlayBlocked() || !screenOn()) return;
                    if (random.nextBoolean()) sitForAWhile();
                    else lookAroundNow();
                }, 450 + random.nextInt(500));
            }
        };
        if (Math.abs(targetY - params.y) > dp(70)) {
            animateJumpTo(targetX, targetY, duration, dp(38), wanderDone);
        } else {
            animateTo(targetX, targetY, duration,
                    PetMotion.hopPx(distanceDp,
                            getResources().getDisplayMetrics().density),
                    wanderDone);
        }
    }

    /**
     * 확정된 아이콘·큰 텍스트 블록 가장자리로 가서 톡톡 때리는 흉내를 냅니다.
     * 실제 터치를 보내지 않으므로 앱이 실행되거나 폴더·독·검색 누름이
     * 방해받지 않습니다. 블록이 없으면 걷기로 바꿉니다.
     */
    private void goTapAppIcon() {
        TransparentBlocks.Block block = pickBlock();
        if (block == null) {
            wanderFreely(false);
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int iconCenterX = block.centerX();
        int iconCenterY = (block.top + block.bottom) / 2;
        boolean fromLeft = iconCenterX > dm.widthPixels / 2;
        int petVisualRight = sdp(PAD_X_DP + PET_W_DP - VIS_INSET_X_DP);
        int petVisualLeft = sdp(PAD_X_DP + VIS_INSET_X_DP);
        int targetX = clampX(fromLeft
                ? block.left - petVisualRight - dp(10)
                : block.right - petVisualLeft + dp(10));
        int targetY = Math.min(dockSafeY(), clampY(iconCenterY
                - sdp(PAD_TOP_DP) - sdp(PET_H_DP) / 2));
        int distanceDp = Math.round((float) Math.hypot(
                targetX - params.x, targetY - params.y)
                / getResources().getDisplayMetrics().density);
        animateTo(targetX, targetY, PetMotion.durationMs(distanceDp),
                PetMotion.hopPx(distanceDp,
                        getResources().getDisplayMetrics().density),
                () -> tapAppIconPlay(fromLeft));
    }

    private void tapAppIconPlay(boolean towardRight) {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        if (random.nextInt(100) < 45) say("톡톡!", false, 850);
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        float reach = towardRight ? dp(6) : -dp(6);
        float lean = towardRight ? 6f : -6f;
        // 손을 뻗어 두세 번 톡톡 때리는 몸짓입니다. 실제 앱 터치는 보내지 않습니다.
        pet.animate().rotation(lean).translationX(reach).translationY(-dp(7))
                .scaleX(face * 1.05f).scaleY(0.95f).setDuration(150)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(lean * 0.35f).translationX(reach * 0.35f).translationY(0f)
                            .scaleX(face).scaleY(1f).setDuration(130)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().rotation(lean).translationX(reach).translationY(-dp(9))
                                        .scaleX(face * 1.06f).scaleY(0.94f).setDuration(150)
                                        .withEndAction(() -> {
                                            if (generation != actionGeneration) return;
                                            pet.animate().rotation(0f).translationX(0f).translationY(0f)
                                                    .scaleX(face).scaleY(1f).setDuration(260)
                                                    .withEndAction(() -> finishFreeAction(generation)).start();
                                        }).start();
                            }).start();
                }).start();
    }


    /**
     * 카카오톡 채팅 목록에서 말한 이름을 찾아, 딸기가 그 자리로 가서
     * "이거?" 하고 손으로 톡 누른 뒤 실제로 그 채팅창을 눌러 엽니다.
     */
    private void goTapChat(String name) {
        goTapChat(name, 0);
    }

    private void goTapChat(String name, int attempt) {
        if (destroyed || pet == null || name == null || name.trim().isEmpty()
                || micSuppressed || overlayBlocked() || unverifiableHold
                || !screenOn()) return;
        ChatTapService tapper = ChatTapService.running();
        if (tapper == null) {
            say("화면 눌러 주기를 먼저 켜 주세요. 설정에서 접근성을 켜면 돼요.", true, 4200);
            return;
        }
        android.graphics.Rect bounds = tapper.findChatBounds(name.trim());
        if (bounds == null) {
            // 음성 창이 닫히는 중이면 카카오톡 화면이 아직 안 보일 수 있어 다시 찾습니다.
            if (attempt < 3) {
                handler.postDelayed(() -> goTapChat(name, attempt + 1), 700);
                return;
            }
            if ((attempt == 3 || attempt == 4)
                    && tapper.openSearchAndType(name.trim())) {
                // 3번째에 검색 버튼만 눌렀다면 4번째에 열린 검색칸에 입력합니다.
                if (attempt == 3) {
                    say(name.trim() + " 검색해 드릴게요.", true, 3000);
                }
                handler.postDelayed(() -> goTapChat(name, attempt + 1), 1600);
                return;
            }
            if (attempt > 3 && attempt < 8) {
                handler.postDelayed(() -> goTapChat(name, attempt + 1), 900);
                return;
            }
            say(name.trim() + " 찾지 못했어요. 그 이름이 보이는 화면을 열어 주세요.", true, 4200);
            return;
        }
        // 딸기 손이 채팅 줄 가운데에 닿는 자리에 섭니다.
        int targetX = clampX(bounds.centerX() - sdp(WIN_W_DP) / 2);
        int targetY = clampY(bounds.centerY() - sdp(PAD_TOP_DP) - sdp(PET_H_DP) / 2);
        int distanceDp = Math.round((float) Math.hypot(targetX - params.x, targetY - params.y)
                / getResources().getDisplayMetrics().density);
        long duration = PetMotion.durationMs(distanceDp);
        say(name.trim() + ", 찾았어요!", true, duration + 400);
        // 급히 눌러 줘야 하는 업무라 멀면 날아갑니다.
        nextMoveFly = true;
        // 찾은 앱을 붙잡아 둡니다. 가는 동안 다른 앱으로 옮기면
        // 그 앱에서 같은 이름을 눌러 버리지 않습니다.
        final String foundPackage = ChatTapService.foregroundPackage();
        animateTo(targetX, targetY, duration,
                PetMotion.hopPx(distanceDp,
                        getResources().getDisplayMetrics().density),
                () -> tapChatPlay(name.trim(), bounds, foundPackage));
    }

    private void tapChatPlay(String name, android.graphics.Rect bounds,
                             String foundPackage) {
        if (destroyed || pet == null) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        say("이거?", true, 1400);
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        // 팔을 높이 들어 올렸다가, 톡 치는 바로 그 순간 실제로 채팅창을 누릅니다.
        handler.postDelayed(() -> {
            if (destroyed || generation != actionGeneration) return;
            // 1) 팔 들어 올리기: 몸을 쭉 펴고 위로 솟으며 한쪽으로 기울입니다.
            pet.animate().rotation(-8f).translationY(-dp(10))
                    .scaleX(face * 0.94f).scaleY(1.09f).setDuration(340)
                    .withEndAction(() -> {
                        if (generation != actionGeneration) return;
                        // 2) 잠깐 멈춰 들어 올린 팔을 보여 줍니다.
                        handler.postDelayed(() -> {
                            if (destroyed || generation != actionGeneration) return;
                            // 3) 톡 치기: 빠르게 내려치며 눌리는 순간 채팅창을 엽니다.
                            pet.animate().rotation(7f).translationY(dp(7))
                                    .scaleX(face * 1.08f).scaleY(0.91f).setDuration(130)
                                    .withEndAction(() -> {
                                        if (generation != actionGeneration
                                                || micSuppressed
                                                || overlayBlocked()
                                                || !screenOn()
                                                || appChangedSince(
                                                        foundPackage)) {
                                            acting = false;
                                            return;
                                        }
                                        ChatTapService tapper = ChatTapService.running();
                                        boolean tapped = tapper != null
                                                && tapper.tapBounds(bounds, name.trim());
                                        if (tapped && ChatTapService
                                                .isFinanceName(name)) {
                                            // 금융 앱 아이콘을 눌렀으면
                                            // 말풍선 없이 바로 숨습니다.
                                            hideForFinanceLaunch();
                                            acting = false;
                                            return;
                                        }
                                        say(tapped ? "톡! 열었어요."
                                                        : "누르지 못했어요. 다시 말해 주세요.",
                                                true, 2200);
                                        if (tapped) schedulePlayTap();
                                        pet.animate().rotation(0f).translationY(0f)
                                                .scaleX(face).scaleY(1f).setDuration(300)
                                                .withEndAction(() -> finishFreeAction(generation))
                                                .start();
                                    }).start();
                        }, 260);
                    }).start();
        }, 750);
    }

    /** 유튜브 영상을 연 뒤, 재생 버튼이 보이면 딸기가 톡 쳐서 재생합니다. */
    private void schedulePlayTap() {
        handler.postDelayed(() -> {
            if (destroyed || pet == null || touching
                    || overlayBlocked()) return;
            ChatTapService tapper = ChatTapService.running();
            if (tapper == null) return;
            if (!"com.google.android.youtube".equals(tapper.currentPackage())) return;
            android.graphics.Rect play = tapper.findPlayBounds();
            if (play == null) {
                say("재생하고 있어요.", false, 1800);
                return;
            }
            int targetX = clampX(play.centerX() - sdp(WIN_W_DP) / 2);
            int targetY = clampY(play.centerY() - sdp(PAD_TOP_DP) - sdp(PET_H_DP) / 2);
            nextMoveFly = true;
            animateTo(targetX, targetY, 800, dp(22), () -> {
                if (destroyed || pet == null || micSuppressed
                        || overlayBlocked() || !screenOn()) return;
                float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
                pet.animate().rotation(-8f).translationY(-dp(10))
                        .scaleX(face * 0.94f).scaleY(1.09f).setDuration(300)
                        .withEndAction(() -> pet.animate().rotation(7f).translationY(dp(7))
                                .scaleX(face * 1.08f).scaleY(0.91f).setDuration(130)
                                .withEndAction(() -> {
                                    if (micSuppressed || overlayBlocked()
                                            || !screenOn()) return;
                                    ChatTapService t2 = ChatTapService.running();
                                    android.graphics.Rect playNow = t2 == null ? null : t2.findPlayBounds();
                                    boolean ok = playNow != null
                                            && android.graphics.Rect.intersects(playNow, play)
                                            && t2.tapBounds(playNow, "재생");
                                    say(ok ? "톡! 재생해요." : "재생 버튼을 누르지 못했어요.",
                                            true, 2200);
                                    pet.animate().rotation(0f).translationY(0f)
                                            .scaleX(face).scaleY(1f).setDuration(300).start();
                                }).start()).start();
            });
        }, 1900);
    }

    /**
     * "스크린 내려줘": 딸기가 화면 아래쪽으로 가서 점프점프 하고,
     * 착지할 때마다 화면이 한 칸씩 내려갑니다. 올려줘는 반대입니다.
     */
    private void goScroll(boolean down) {
        if (destroyed || pet == null || micSuppressed || overlayBlocked()
                || unverifiableHold || !screenOn()) return;
        if (ChatTapService.running() == null) {
            say("화면 눌러 주기를 먼저 켜 주세요. 설정에서 접근성을 켜면 돼요.", true, 4200);
            return;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int targetX = clampX(dm.widthPixels / 2 - sdp(WIN_W_DP) / 2);
        int targetY = clampY(down
                ? dm.heightPixels - sdp(WIN_H_DP) - dp(30)
                : dp(30));
        say(down ? "아래로 가서 점프점프 할게요!" : "위로 가서 점프점프 할게요!", true, 2600);
        // 스크롤을 부탁한 앱을 붙잡아 둡니다. 점프하는 동안 다른
        // 앱으로 옮기면 그 앱 화면을 굴리지 않습니다.
        final String scrollPackage = ChatTapService.foregroundPackage();
        animateTo(targetX, targetY, 900, dp(26),
                () -> jumpScroll(down, 4, scrollPackage));
    }

    private void jumpScroll(boolean down, int jumpsLeft,
                            String scrollPackage) {
        if (destroyed || pet == null || jumpsLeft <= 0) {
            if (!destroyed && pet != null) {
                setPetImage(R.drawable.idle);
                breathe();
            }
            return;
        }
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        // 웅크렸다가 점프하고, 착지하는 순간 화면이 한 칸 움직입니다.
        pet.animate().scaleX(face * 1.1f).scaleY(0.86f).translationY(dp(8))
                .setDuration(160)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().scaleX(face * 0.94f).scaleY(1.1f).translationY(-dp(46))
                            .setDuration(240)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().scaleX(face * 1.08f).scaleY(0.9f)
                                        .translationY(0f).setDuration(190)
                                        .withEndAction(() -> {
                                            if (generation != actionGeneration) return;
                                            ChatTapService tapper = ChatTapService.running();
                                            if (tapper != null && !micSuppressed
                                                    && !overlayBlocked()
                                                    && screenOn()
                                                    && !appChangedSince(
                                                            scrollPackage)) {
                                                tapper.scrollScreen(down);
                                            }
                                            say(down ? "점프! 내려가요." : "점프! 올라가요.",
                                                    false, 900);
                                            pet.animate().scaleX(face).scaleY(1f)
                                                    .setDuration(170)
                                                    .withEndAction(() -> handler.postDelayed(
                                                            () -> {
                                                                if (generation == actionGeneration
                                                                        && !overlayBlocked()
                                                                        && !touching) {
                                                                    jumpScroll(down, jumpsLeft - 1,
                                                                            scrollPackage);
                                                                }
                                                            },
                                                            260))
                                                    .start();
                                        }).start();
                            }).start();
                }).start();
    }


    /** 화면 끝이나 모서리로 달려가다 부딪히는 자율 행동입니다. */
    private void runToEdgeAndBump() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int w = dm.widthPixels;
        int h = dm.heightPixels;
        boolean toRight = random.nextBoolean();
        boolean corner = random.nextInt(100) < 40;
        int targetX = toRight ? clampX(w) : clampX(0);
        // 모서리에 부딪혀도 아래 독·검색 띠 위에 서서 가리지는 않습니다.
        int dockSafeY = Math.max(dp(8), h - dp(132) - sdp(WIN_H_DP - 2));
        // 모서리 부딪히기도 아래쪽에서만 하지 않고 높이를 바꿉니다.
        int edgeRoll = random.nextInt(100);
        int targetY = edgeRoll < 50 ? dockSafeY
                : edgeRoll < 80 ? clampY(dockSafeY - dp(140))
                : clampY(dockSafeY - dp(280));
        animateTo(targetX, targetY, 800 + random.nextInt(600), dp(28),
                () -> bumpPain(toRight));
    }

    /** 물체나 화면 가장자리에 부딪히면 잠깐 아파하는 반응입니다. */
    private void bumpPain(boolean bumpedRight) {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        float recoil = bumpedRight ? -dp(6) : dp(6);
        float tilt = bumpedRight ? -7f : 7f;
        setPetImage(R.drawable.surprised);
        say(random.nextBoolean() ? "아야!" : "앗, 부딪혔어요.", false, 1100);
        pet.animate().rotation(tilt).translationX(recoil).translationY(-dp(6))
                .scaleX(face * 0.94f).scaleY(1.05f).setDuration(140)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(tilt * 0.4f).translationX(recoil * 0.4f).translationY(0f)
                            .scaleX(face * 1.03f).scaleY(0.97f).setDuration(180)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                handler.postDelayed(() -> {
                                    if (generation != actionGeneration) return;
                                    setPetImage(R.drawable.idle);
                                    pet.animate().rotation(0f).translationX(0f).translationY(0f)
                                            .scaleX(face).scaleY(1f).setDuration(260)
                                            .withEndAction(() -> finishFreeAction(generation)).start();
                                }, 650);
                            }).start();
                }).start();
    }

    private void sitForAWhile() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        // 앉아 있을 때 표정은 상황에 따라 자유롭게 바뀝니다.
        int sitFace = random.nextInt(100);
        autonomousExpression(sitFace < 55 ? R.drawable.happy
                : sitFace < 80 ? R.drawable.think : R.drawable.idle);
        // 천천히 눌리며 앉았다가 잠시 쉬고 일어납니다.
        pet.animate().scaleX(face * 1.05f).scaleY(0.9f).translationY(dp(7)).rotation(0f)
                .setDuration(420)
                .withEndAction(() -> handler.postDelayed(() -> {
                    if (destroyed || generation != actionGeneration || touching) return;
                    pet.animate().scaleX(face * 0.96f).scaleY(1.06f).translationY(-dp(8))
                            .setDuration(300)
                            .withEndAction(() -> pet.animate().scaleX(face).scaleY(1f).translationY(0f)
                                    .setDuration(220)
                                    .withEndAction(() -> finishFreeAction(generation)).start()).start();
                }, 2500 + random.nextInt(3000))).start();
    }

    private void lookAroundNow() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        // 둘러볼 때 표정은 생각·기쁨·놀람으로 자유롭게 바뀝니다.
        // 듣기 표정은 들을 때만 씁니다.
        int lookFace = random.nextInt(100);
        autonomousExpression(lookFace < 50 ? R.drawable.think
                : lookFace < 80 ? R.drawable.happy
                : R.drawable.surprised);
        // 왼쪽, 오른쪽을 차례로 돌아봅니다.
        pet.animate().rotation(-3.5f).translationX(-dp(4)).scaleX(face * 0.98f).scaleY(0.97f)
                .setDuration(300)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().rotation(3.5f).translationX(dp(4)).scaleX(face * 0.98f).scaleY(0.97f)
                            .setDuration(420)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().rotation(0f).translationX(0f).scaleX(face).scaleY(1f)
                                        .setDuration(300)
                                        .withEndAction(() -> {
                                            if (generation != actionGeneration) return;
                                            // 둘러본 뒤 가끔 그대로 걸어갑니다.
                                            // 쉬기->둘러보기->걷기가 끊기지 않게요.
                                            if (isHomeOrUnknown()
                                                    && System.currentTimeMillis()
                                                            >= stayUntil
                                                    && random.nextInt(100) < 30) {
                                                acting = false;
                                                wanderFreely(false);
                                            } else {
                                                finishFreeAction(generation);
                                            }
                                        }).start();
                            }).start();
                }).start();
    }

    private void finishFreeAction(int generation) {
        if (generation != actionGeneration) return;
        acting = false;
        if (!destroyed && !touching && !dancing && !moving) {
            facingAngleDeg = 90.0;
            setPetImage(R.drawable.idle);
            // 앞모습이 좌우 반전된 채 남지 않게 합니다.
            pet.setScaleX(1f);
            pet.setScaleY(1f);
            pet.setAlpha(1f);
            pet.setRotation(0f);
            pet.setTranslationX(0f);
            pet.setTranslationY(0f);
            breathe();
        }
    }

    /** 한 번 누르면 춤추듯 움직이고 혼잣말을 합니다. */
    private void danceAndMutter() {
        if (destroyed || pet == null || inlineListening || inlinePending) return;
        dancing = true;
        moving = false;
        acting = false;
        actionGeneration++;
        moveGeneration++;
        lookGeneration++;
        final int generation = ++danceGeneration;
        stopBreathing();
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        setPetImage(R.drawable.happy);
        say(tapMutters[random.nextInt(tapMutters.length)], false, 2600);
        pet.animate().rotation(-3f).translationY(-dp(8)).translationX(-dp(2))
                .scaleX(face * 1.07f).scaleY(0.94f).setDuration(170)
                .withEndAction(() -> pet.animate().rotation(3f).translationY(0f).translationX(dp(2))
                        .scaleX(face * 0.95f).scaleY(1.07f).setDuration(190)
                        .withEndAction(() -> pet.animate().rotation(-2.5f).translationY(-dp(7)).translationX(-dp(2))
                                .scaleX(face * 1.06f).scaleY(0.95f).setDuration(170)
                                .withEndAction(() -> pet.animate().rotation(2f).translationY(0f).translationX(dp(1))
                                        .scaleX(face * 0.97f).scaleY(1.05f).setDuration(180)
                                        .withEndAction(() -> pet.animate().rotation(0f).translationY(0f).translationX(0f)
                                                .scaleX(face).scaleY(1f).setDuration(240)
                                                .withEndAction(() -> {
                                                    if (generation != danceGeneration) return;
                                                    dancing = false;
                                                    if (!destroyed && !touching) {
                                                        setPetImage(R.drawable.idle);
                                                        breathe();
                                                    }
                                                }).start()).start()).start()).start()).start();
    }

    private void scheduleMutter() {
        handler.postDelayed(() -> {
            if (destroyed) return;
            if (!touching && !dancing && !overlayBlocked() && screenOn()
                    && bubble.getVisibility() != View.VISIBLE
                    && (choiceBox == null
                            || choiceBox.getVisibility() != View.VISIBLE)
                    && isHomeOrUnknown() && !isNightOrCharging()) {
                say(mutters[random.nextInt(mutters.length)], false, 2600);
            }
            scheduleMutter();
        }, 70000 + random.nextInt(50000));
    }

    /**
     * 이동 방향을 8방향 그림으로 바꿉니다.
     * 화면 아래쪽으로 오면 앞모습, 위쪽으로 가면 뒷모습입니다.
     * 빈 공간을 터치해 달려올 때는 옆모습을 유지합니다.
     */
    /** 각도를 8방향 그림으로 바꿉니다. 0도=오른쪽, 90도=앞(아래), -90도=뒤(위)입니다. */
    private int directionImageFromAngle(double angle) {
        switch (PetMotion.directionSector(angle)) {
            case 0: return R.drawable.side_right;
            case 1: return R.drawable.diag_front_right;
            case 2: return R.drawable.front;
            case 3: return R.drawable.diag_front_left;
            case 4: return R.drawable.side_left;
            case 5: return R.drawable.diag_back_left;
            case 6: return R.drawable.back;
            default: return R.drawable.diag_back_right;
        }
    }

    /**
     * 도착한 방향에서 앞모습으로 45도씩 돌아옵니다.
     * 새 이동·터치·숨김이 생기면 그만둡니다.
     */
    private void turnFacingToFront(int generation) {
        if (destroyed || pet == null || generation != moveGeneration
                || moving || touching || overlayBlocked()
                || !screenOn()) return;
        double diff = 90.0 - facingAngleDeg;
        while (diff >= 180) diff -= 360;
        while (diff < -180) diff += 360;
        if (Math.abs(diff) <= 22.5) {
            facingAngleDeg = 90.0;
            setPetImage(R.drawable.idle);
            pet.setAlpha(1f);
            return;
        }
        facingAngleDeg += Math.signum(diff) * 45.0;
        while (facingAngleDeg >= 180) facingAngleDeg -= 360;
        while (facingAngleDeg < -180) facingAngleDeg += 360;
        setPetImage(directionImageFromAngle(facingAngleDeg));
        pet.setAlpha(0.86f);
        handler.postDelayed(() -> {
            if (pet != null && !destroyed) pet.setAlpha(1f);
            turnFacingToFront(generation);
        }, 90);
    }

    private void animateTo(int targetX, int targetY, long durationMs) {
        animateTo(targetX, targetY, durationMs, dp(16), null);
    }

    /** 블록 넘기처럼 명시적으로 점프하는 이동입니다. */
    private void animateJumpTo(int targetX, int targetY, long durationMs,
                               int hopHeightPx, Runnable onDone) {
        nextMoveJump = true;
        animateTo(targetX, targetY, durationMs, hopHeightPx, onDone);
    }

    private void animateTo(int targetX, int targetY, long durationMs, int hopHeightPx, Runnable onDone) {
        // 움직이기 시작하면 모서리 축소 크기는 원래대로 돌아옵니다.
        resetRootScale();
        // 화면 밖 목표는 먼저 화면 안으로 줄여야 이동 방향과
        // 바라보는 방향이 어긋나 뒤로 걷는 것처럼 보이지 않습니다.
        targetX = clampX(targetX);
        targetY = clampY(targetY);
        final int fromX = params.x;
        final int fromY = params.y;
        final long start = System.currentTimeMillis();
        final int generation = ++moveGeneration;
        moving = true;
        lookGeneration++;
        stopBreathing();
        final int dx = targetX - fromX;
        final int dy = targetY - fromY;
        // 가까우면 걸어가고 보통 거리는 뛰어가며, 너무 멀거나 급히
        // 눌러 줘야 하는 업무일 때만 날아갑니다. 높이 차이는 점프로
        // 오르내립니다. 방향은 먼저 돌리고(아래 turnMs), 도착 감속은
        // easeInOut이 맡습니다.
        final boolean explicitJump = nextMoveJump;
        nextMoveJump = false;
        int distanceDp = Math.round((float) Math.hypot(dx, dy)
                / getResources().getDisplayMetrics().density);
        final boolean fly = nextMoveFly
                || distanceDp > PetMotion.FLY_DISTANCE_DP;
        nextMoveFly = false;
        int distanceDpForHop = Math.round((float) Math.hypot(dx, dy)
                / getResources().getDisplayMetrics().density);
        // 평지에서도 토끼 두 발로 깡충깡충 갑니다. 가까우면 작게,
        // 빠르게 걷거나 뛸 때는 조금 더 높이 뜁니다.
        final int effectiveHopPx = Math.max(
                PetMotion.hopForMove(dy, hopHeightPx,
                        getResources().getDisplayMetrics().density,
                        explicitJump, fly),
                dp(PetMotion.rabbitHopDp(distanceDpForHop)));
        final double distance = Math.hypot(dx, dy);
        // 이동 방향이 곧 바라보는 방향입니다. 짧은 이동도 예외 없이 맞춥니다.
        final double targetAngle = distance > 1
                ? Math.toDegrees(Math.atan2(dy, dx)) : facingAngleDeg;
        if (pet != null) {
            pet.animate().cancel();
            // 이전 표정 그림의 좌우 뒤집기가 남아 있으면 방향 그림이 거꾸로 보입니다.
            pet.setScaleX(1f);
            pet.setScaleY(1f);
            pet.setRotation(0f);
            pet.setRotationX(0f);
            pet.setRotationY(0f);
            pet.setTranslationX(0f);
            pet.setTranslationY(0f);
            setPetImage(directionImageFromAngle(facingAngleDeg));
        }
        final int[] lastImage = {directionImageFromAngle(facingAngleDeg)};
        final long[] lastStepAt = {System.currentTimeMillis()};
        // 돌리는 시간은 출발할 때 한 번만 정합니다. 매 프레임 다시 계산하면
        // 얼굴이 돌수록 남은 시간이 줄어들어, 다 돌기 전에 몸이 먼저 움직입니다.
        double startTurnDiff = Math.abs(targetAngle - facingAngleDeg);
        // 정확히 180도(앞에서 뒤로)일 때 무한 반복하지 않게 합니다.
        while (startTurnDiff > 180) startTurnDiff = Math.abs(startTurnDiff - 360);
        // 45도씩 빠르게 돌립니다. 한 칸이 약 85ms씩 보입니다.
        final long turnMs = Math.min(340L,
                Math.round(startTurnDiff / 45.0 * 85.0));
        Runnable step = new Runnable() {
            @Override
            public void run() {
                if (destroyed || generation != moveGeneration || touching) return;
                if (overlayBlocked() || !screenOn()) {
                    // 숨은 뒤에 도착해 채팅·재생·스크롤을 누르지 않습니다.
                    moving = false;
                    return;
                }
                long elapsed = System.currentTimeMillis() - start;
                // 방향 차이가 크면 먼저 돌고 이동합니다. 뒤로 걷는 것처럼 보이지 않게 합니다.
                float t = Math.min(1f, Math.max(0L, elapsed - turnMs)
                        / (float) Math.max(1, durationMs));
                // 천천히 출발해 천천히 멈추는 부드러운 가속·감속입니다.
                float eased = PetMotion.easeInOut(t);
                // 몸은 한 번에 휙 돌지 않고, 가까운 쪽으로 45도씩 자연스럽게 돌아갑니다.
                double diff = targetAngle - facingAngleDeg;
                while (diff >= 180) diff -= 360;
                while (diff < -180) diff += 360;
                long nowMs = System.currentTimeMillis();
                long frameMs = Math.max(1L, Math.min(80L, nowMs - lastStepAt[0]));
                lastStepAt[0] = nowMs;
                double maxTurn = 540.0 * frameMs / 1000.0;
                if (Math.abs(diff) <= maxTurn) facingAngleDeg = targetAngle;
                else facingAngleDeg += Math.signum(diff) * maxTurn;
                int image = directionImageFromAngle(facingAngleDeg);
                if (pet != null && image != lastImage[0]) {
                    lastImage[0] = image;
                    setPetImage(image);
                    // 45도 그림이 바뀔 때 몸 너비가 갑자기 튀지 않게
                    // 아주 짧게 흐려졌다가 돌아옵니다.
                    pet.setAlpha(0.86f);
                    handler.postDelayed(() -> {
                        if (pet != null && !destroyed) pet.setAlpha(1f);
                    }, 70);
                }
                int hops = Math.max(2, Math.min(7, (int) (distance / Math.max(1, dp(62)))));
                float phase = (t * hops) % 1f;
                double hopWave = Math.sin(Math.PI * phase);
                params.x = clampX(Math.round(fromX + dx * eased));
                params.y = clampY(Math.round(fromY + dy * eased
                        - (float) Math.pow(hopWave, 0.82) * effectiveHopPx
                                * PetMotion.hopEnvelope(t)
                                * (effectiveHopPx > 0 ? 1f : 0f)));
                if (pet != null && !dancing) {
                    // 걷는 박자에 맞춰 몸이 살짝 눌렸다 펴집니다. 좌우 뒤집기는 없습니다.
                    double squash = Math.cos(2 * Math.PI * phase)
                            * PetMotion.squashAmount(t);
                    pet.setScaleX(1f + (float) squash * 0.03f);
                    pet.setScaleY(1f - (float) squash * 0.038f);
                    double lean = Math.max(-1.5, Math.min(1.5, dx / (double) dp(90)));
                    pet.setRotation((float) (Math.sin(2 * Math.PI * phase) * 1.0 + lean * 0.4));
                    pet.setTranslationX((float) Math.sin(2 * Math.PI * phase) * dp(1));
                    pet.setTranslationY(0f);
                }
                safeUpdate();
                if (t < 1f) {
                    handler.postDelayed(this, 16);
                } else if (pet != null) {
                    moving = false;
                    facingAngleDeg = targetAngle;
                    // 착지할 때 한 번 눌렸다가 숨 쉬는 움직임으로 돌아갑니다.
                    pet.animate().rotation(0f).translationX(0f).translationY(0f)
                            .scaleX(1.08f).scaleY(0.9f).setDuration(110)
                            .withEndAction(() -> pet.animate()
                                    .scaleX(1f).scaleY(1f).setDuration(190)
                                    .withEndAction(() -> {
                                        // 착지 애니메이션 사이에 숨거나 금융·설정
                                        // 화면으로 가면 도착 동작을 실행하지 않습니다.
                                        if (!destroyed && !dancing && !touching
                                                && !micSuppressed
                                                && !overlayBlocked()
                                                && screenOn()) {
                                            if (onDone != null) {
                                                onDone.run();
                                                // 도착 동작이 표정을 바꾸지
                                                // 않으면 뒷모습으로 오래 서
                                                // 있지 않게 곧 앞쪽으로
                                                // 45도씩 돌아옵니다. 앉기·
                                                // 둘러보기처럼 행동이 시작된
                                                // 경우에만 그 행동이 맡습니다.
                                                if (PetMotion.directionSector(
                                                        facingAngleDeg) >= 5) {
                                                    handler.postDelayed(() -> {
                                                        if (generation
                                                                == moveGeneration
                                                                && !moving
                                                                && !acting
                                                                && !dancing
                                                                && !touching
                                                                && !inlineListening
                                                                && !inlinePending
                                                                && !overlayBlocked()
                                                                && screenOn()) {
                                                            turnFacingToFront(
                                                                    generation);
                                                        }
                                                    }, 900L);
                                                }
                                            } else {
                                                // 뒷모습·옆모습에서 앞모습으로
                                                // 갑자기 튀지 않게 45도씩
                                                // 돌아온 뒤 표정으로 갑니다.
                                                pet.setScaleX(1f);
                                                pet.setAlpha(1f);
                                                breathe();
                                                turnFacingToFront(generation);
                                            }
                                        }
                                    }).start()).start();
                    savePosition();
                }
            }
        };
        handler.post(step);
    }

    /** 두 번 누르면 큰 창 없이 그 자리에서 "네! 말씀하세요" 대답하고 바로 듣습니다.
     *  greet가 거짓이면 이름 호출에서 이미 대답한 경우라 또 말하지 않습니다. */
    private void startInlineListening(boolean greet) {
        if (destroyed || pet == null || micSuppressed || overlayBlocked()
                || !screenOn()) return;
        if (unverifiableHold) {
            // 옆 창이 보안 창인지 확인 중이면 두 번 눌러도
            // 마이크를 켜지 않습니다. 확인이 끝나면 다시 눌러
            // 주세요.
            say("옆 창을 확인 중이에요. 잠깐만 기다려 주세요.", false, 2600);
            return;
        }
        resetRootScale();
        moving = false;
        dancing = false;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            long now = System.currentTimeMillis();
            // 마이크 안내는 반복하지 않습니다. 긴 안내와 선택지는
            // 10분에 한 번만, 짧은 말풍선도 2분에 한 번만 보여
            // 주고, 그 사이 두 번 눌러도 같은 안내를 다시 말하지
            // 않습니다. 표정으로만 반응합니다.
            if (now - lastMicShortGuideAt < 120000L
                    && now - lastMicGuideAt < 600000L) {
                autonomousExpression(R.drawable.think);
            } else if (now - lastMicGuideAt < 600000L) {
                lastMicShortGuideAt = now;
                say("마이크가 꺼져 있어요.", false, 2600);
            } else {
                lastMicGuideAt = now;
                lastMicShortGuideAt = now;
                say("이거 켜 주세요. 마이크예요. 꾹 눌러 설정에서 켜 주세요.", true, 5000);
                showVoiceFallbackChoice();
            }
            return;
        }
        if (!Settings.canDrawOverlays(this)) {
            // 다른 앱 위에 표시 권한을 거둔 뒤에는 무파가 보이지
            // 않으므로, 이름만 부른 뒤 이어지는 듣기도 열지 않고
            // 무장까지 풉니다. 다시 허용한 것만으로 되살아나지
            // 않고 동치미를 직접 열어야 합니다.
            wakeArmedThisInstance = false;
            return;
        }
        upgradeForegroundForMic();
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            say("이 기기에서는 음성 인식을 열지 못했어요. 글로 써 주세요.", true, 4000);
            showVoiceFallbackChoice();
            return;
        }
        stopWakeListening();
        // 다시 두 번 눌렀으면 앞 인식기의 늦은 결과가 끼어들지 않게 끊습니다.
        listenGeneration++;
        if (inlineRecognizer != null) {
            try { inlineRecognizer.cancel(); } catch (Exception ignored) { }
            try { inlineRecognizer.destroy(); } catch (Exception ignored) { }
            inlineRecognizer = null;
        }
        inlineListening = false;
        inlinePending = true;
        inlineHandled = false;
        inlineMissCount = 0;
        inlineRetryCount = 0;
        inlineAttempt = 0;
        String fg = ChatTapService.foregroundPackage();
        // 접근성이 꺼져 있으면 앞 앱 기록은 옛 값일 수 있어
        // 시작 앱을 모르는 것으로 둡니다.
        inlineStartPackage = accessibilityAlive && fg != null ? fg : "";
        scheduleMicGuard();
        // 두 번 터치하면 17살 목소리로 "네! 말씀하세요" 대답한 뒤 바로 듣습니다.
        // 공공장소·소리 나는 앱·무음에서는 말풍선으로만 대답합니다(SpeechGate).
        // 목소리가 마이크에 녹음되지 않게 대답이 끝날 만큼 기다린 뒤 엽니다.
        boolean willSpeak = greet
                && SpeechGate.shouldSpeak(this, ownTtsSpeaking)
                && !SpeechGate.needsPlaceChoice(this);
        if (greet) {
            setPetImage(R.drawable.listen);
            say("네! 말씀하세요", true, 12000);
        }
        // 이름 부르기 인식기가 완전히 멈춘 뒤에 듣기 시작해야
        // 인식기가 바쁘다는 오류로 음성 인식이 실패하지 않습니다.
        handler.removeCallbacks(inlineStart);
        handler.postDelayed(inlineStart, willSpeak ? 1600 : 450);
    }

    private void listenInlineOnce() {
        if (destroyed || inlineHandled || micSuppressed || overlayBlocked()
                || unverifiableHold || !screenOn()) {
            // 듣기 표시와 대기 상태가 영원히 남지 않게 풉니다.
            inlinePending = false;
            inlineListening = false;
            refreshListenBadge();
            if (!destroyed && !micSuppressed) scheduleWakeRetry(1200);
            return;
        }
        // "네! 말씀하세요" 대답이 아직 나오는 중이면 마이크를 바로 열지 않고
        // 대답이 끝난 뒤로 미립니다. 인식기가 제 목소리를 명령으로
        // 알아듣는 일이 없게 하기 위해서입니다.
        if (ownTtsSpeaking) {
            handler.removeCallbacks(inlineStart);
            handler.postDelayed(inlineStart, 700);
            return;
        }
        // 듣기 시작 약속 뒤 다른 앱으로 옮겼으면 그 앱 위에서 마이크를
        // 새로 켜지 않습니다. 접근성이 꺼져 있어 이동 알림을 못 받았을 때도요.
        inlineAttempt++;
        if (inlineAttempt > 1 && !accessibilityAlive) {
            // 접근성이 꺼져 있으면 다른 앱으로 옮겼는지 확인할 수
            // 없어 자동 재시도로 마이크를 다시 켜지 않습니다.
            // 다시 두 번 누르면 그 자리에서 바로 듣습니다.
            inlinePending = false;
            inlineListening = false;
            inlineHandled = true;
            inlineStartPackage = "";
            refreshListenBadge();
            say("다시 두 번 눌러 주세요.", true, 4000);
            scheduleWakeRetry(1200);
            return;
        }
        // 듣기 시작 약속(450ms·재시도) 사이에 마이크 권한이나
        // 다른 앱 위에 표시 권한을 거뒀으면, 접근성이 꺼져 앞 앱
        // 변화를 못 받았어도 그 자리에서 마이크를 새로 켜지
        // 않습니다. 권한을 거둔 것이 확인되면 무장도 풀어, 다시
        // 허용한 것만으로 상시 마이크가 되살아나지 않게 합니다.
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED
                || !Settings.canDrawOverlays(this)) {
            wakeArmedThisInstance = false;
            inlinePending = false;
            inlineListening = false;
            inlineHandled = true;
            inlineStartPackage = "";
            refreshListenBadge();
            long nowGuide = System.currentTimeMillis();
            if (nowGuide - lastMicShortGuideAt >= 120000L) {
                lastMicShortGuideAt = nowGuide;
                say("마이크가 꺼져 있어요.", false, 2600);
            }
            return;
        }
        String fgNow = ChatTapService.foregroundPackage();
        // 듣기 시작 앱을 몰랐는데 지금 앱이 보이면, 그 사이 옮긴
        // 것인지 알 수 없어 새 앱 위에서 마이크를 켜지 않습니다.
        // 다시 두 번 누르면 그 앱에서 바로 듣습니다. 접근성이
        // 꺼져 있으면 앞 앱 기록이 옛 값이라 이 비교를 하지 않고,
        // 위의 자동 재시도 차단으로 대신 막습니다.
        if (accessibilityAlive && fgNow != null
                && !fgNow.isEmpty() && !fgNow.equals(inlineStartPackage)
                && !fgNow.equals(getPackageName())) {
            inlinePending = false;
            inlineListening = false;
            inlineHandled = true;
            inlineStartPackage = "";
            refreshListenBadge();
            scheduleWakeRetry(1200);
            return;
        }
        final int generation = ++listenGeneration;
        moving = false;
        dancing = false;
        acting = true;
        actionGeneration++;
        moveGeneration++;
        restUntil = System.currentTimeMillis() + 30000;
        setPetImage(R.drawable.listen);
        say("네! 듣고 있어요", false, 12000);
        if (inlineRecognizer != null) {
            try { inlineRecognizer.cancel(); } catch (Exception ignored) { }
            try { inlineRecognizer.destroy(); } catch (Exception ignored) { }
            inlineRecognizer = null;
        }
        try {
            inlineRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        } catch (Exception e) {
            inlineRecognizer = null;
        }
        if (inlineRecognizer == null) {
            say("음성 인식을 열지 못했어요. 글로 써 주세요.", true, 4000);
            finishInlineListening();
            showVoiceFallbackChoice();
            return;
        }
        inlineRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) { }
            @Override public void onBeginningOfSpeech() {
                if (generation == listenGeneration) say("듣고 있어요…", false, 12000);
            }
            @Override public void onRmsChanged(float rmsdB) { }
            @Override public void onBufferReceived(byte[] buffer) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onError(int error) {
                if (generation != listenGeneration || inlineHandled) return;
                inlineListening = false;
                refreshListenBadge();
                if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    // 권한 오류가 이어져도 마이크 안내를 반복하지
                    // 않습니다. 긴 안내는 10분에 한 번만 말합니다.
                    long nowGuide = System.currentTimeMillis();
                    if (nowGuide - lastMicGuideAt >= 600000L) {
                        lastMicGuideAt = nowGuide;
                        say("이거 켜 주세요. 마이크예요. 꾹 눌러 설정에서 켜 주세요.", true, 5000);
                    }
                    finishInlineListening();
                } else if ((error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY
                        || error == SpeechRecognizer.ERROR_CLIENT
                        || error == SpeechRecognizer.ERROR_AUDIO
                        || error == SpeechRecognizer.ERROR_NETWORK
                        || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT
                        || error == SpeechRecognizer.ERROR_SERVER)
                        && inlineRetryCount < 2) {
                    // 기기 쪽 일시 오류는 못 들은 것으로 세지 않고 새 인식기로 다시 듣습니다.
                    inlineRetryCount++;
                    handler.postDelayed(() -> {
                        if (generation == listenGeneration && !inlineHandled) {
                            listenInlineOnce();
                        }
                    }, 700);
                } else {
                    inlineMissed();
                }
            }
            @Override public void onResults(Bundle results) {
                if (generation != listenGeneration || inlineHandled) return;
                ArrayList<String> heard = results.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION);
                if (heard == null || heard.isEmpty()) inlineMissed();
                else handleInlineHeard(heard);
            }
            @Override public void onPartialResults(Bundle partial) {
                if (generation != listenGeneration || inlineHandled) return;
                ArrayList<String> heard = partial.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION);
                if (heard != null && !heard.isEmpty() && heard.get(0) != null
                        && !heard.get(0).trim().isEmpty()) {
                    String text = heard.get(0).trim();
                    String flat = text.replace(" ", "");
                    if (isWakeWord(flat,
                            NameStore.name(OverlayService.this).replace(" ", ""))) {
                        say("네! 듣고 있어요", false, 12000);
                    } else if (!SensitiveGuard.containsSensitiveValue(text)) {
                        say("“" + SensitiveGuard.safeEcho(text) + "”",
                                false, 12000);
                    } else {
                        say("민감한 내용은 표시하지 않아요.", false, 12000);
                    }
                    // 버스 번호도 최종 결과에서만 확정합니다.
                }
            }
            @Override public void onEvent(int eventType, Bundle params) { }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR");
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ko-KR");
        i.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        // 일반 명령 듣기는 오프라인을 강제하지 않습니다.
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2500);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1200);
        try {
            inlineListening = true;
            refreshListenBadge();
            scheduleMicGuard();
            inlineRecognizer.startListening(i);
            // 인식기가 응답 없이 멈추면 듣는 중 상태가 영원히 남지 않게 합니다.
            handler.postDelayed(() -> {
                if (generation == listenGeneration && inlineListening
                        && !inlineHandled && !destroyed) {
                    inlineListening = false;
                    inlineMissed();
                }
            }, accessibilityAlive ? 15000 : 8000);
        } catch (Throwable e) {
            recordCrash(this, "inline-listen-start", e);
            inlineListening = false;
            refreshListenBadge();
            say("음성 인식을 열지 못했어요. 다시 두 번 눌러 주세요.", true, 4000);
            finishInlineListening();
        }
    }

    /**
     * "동치미", "동치아!", 지은 이름에 아·야를 붙여 부르면 "네!" 대답하고 듣습니다.
     * 기기 안 음성 인식을 먼저 쓰고, 화면이 꺼져 있거나 앱을 끄면 마이크도 꺼집니다.
     * 계속 듣는 방식이라 배터리를 쓸 수 있어, 설정에서 끌 수 있게 했습니다.
     */
    private boolean wakeEnabled() {
        // 이름 호출 듣기는 기본이 꺼짐입니다. 사용자가 설정에서 직접
        // 켠 경우에만 마이크가 켜집니다. 앱 시작·부팅·업데이트·
        // 화면 켜짐만으로는 마이크가 저절로 켜지지 않습니다.
        return getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("wake_listening", false);
    }

    /** 이름 부르기 듣기가 멈춰 있으면 주기적으로 다시 켭니다. */
    private void startWakeWatchdog() {
        if (wakeWatchdogOn) return;
        wakeWatchdogOn = true;
        Runnable tick = new Runnable() {
            @Override public void run() {
                if (destroyed) { wakeWatchdogOn = false; return; }
                boolean permissionGone =
                        !Settings.canDrawOverlays(OverlayService.this)
                        || OverlayService.this.checkSelfPermission(
                                Manifest.permission.RECORD_AUDIO)
                                != PackageManager.PERMISSION_GRANTED;
                if (permissionGone && wakeArmedThisInstance) {
                    // 권한을 거둔 것이 확인되면 무장도 풉니다. 권한을
                    // 다시 허용한 것만으로 이 감시가 상시 마이크를
                    // 되살리지 않게 하기 위해서입니다.
                    wakeArmedThisInstance = false;
                }
                if (!wakeListening && !inlineListening && !micSuppressed
                        && !unverifiableHold
                        && wakeArmedThisInstance && accessibilityAlive
                        && !permissionGone
                        && wakeEnabled() && !overlayBlocked() && screenOn()) {
                    startWakeListening();
                }
                handler.postDelayed(this, 60000);
            }
        };
        handler.postDelayed(tick, 60000);
    }

    private void scheduleWakeRetry(long delayMs) {
        handler.removeCallbacks(wakeRetry);
        // 숨긴 뒤와 이름 부르기를 끈 뒤에는 재시작 약속 자체를 걸지 않습니다.
        if (destroyed || micSuppressed || petHidden() || !wakeEnabled()
                || unverifiableHold
                || !accessibilityAlive || !wakeArmedThisInstance) return;
        if (!Settings.canDrawOverlays(this)
                || checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) {
            // 권한을 거둔 것이 확인되면 무장도 풉니다. 다시 허용한
            // 것만으로 재시작 약속이 마이크를 되살리지 않게 합니다.
            wakeArmedThisInstance = false;
            return;
        }
        handler.postDelayed(wakeRetry, delayMs);
    }

    private void startWakeListening() {
        if (destroyed || micSuppressed || wakeListening || inlineListening
                || inlinePending || overlayBlocked()
                || unverifiableHold) return;
        if (ownTtsSpeaking) {
            scheduleWakeRetry(1000);
            return;
        }
        if (!wakeEnabled()) return;
        if (!wakeArmedThisInstance) return;
        // 접근성이 붙은 적이 있는데 지금 서비스가 없으면 종료
        // 신호를 놓친 것으로 보고 무장까지 풀어 마이크를 켜지
        // 않습니다. 부팅 직후 아직 붙지 않은 경우는 그대로 둡니다.
        if (accessibilityAlive && ChatTapService.running() == null) {
            onAccessibilityOff();
            return;
        }
        if (!Settings.canDrawOverlays(this)
                || checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) {
            // 권한을 거둔 것이 확인되면 무장도 풉니다. 다시 허용한
            // 것만으로 상시 마이크가 되살아나지 않게 합니다.
            wakeArmedThisInstance = false;
            return;
        }
        // 금융 화면 감지가 죽은 상태에서는 상시 마이크를 켜지 않습니다.
        // 부팅 직후처럼 접근성이 아직 붙지 않은 경우도 있어, 여기서
        // 무장까지 풀지는 않습니다. 꺼진 것이 확인되는 신호는
        // onAccessibilityOff가 따로 받아 무장을 풉니다.
        if (!accessibilityAlive) return;
        PowerManager pm = getSystemService(PowerManager.class);
        if (pm != null && !pm.isInteractive()) {
            // 화면이 꺼진 동안 재시작 약속을 이어 걸지 않습니다.
            // 화면이 켜지면 화면 수신기가 다시 시작합니다.
            return;
        }
        android.app.KeyguardManager km =
                getSystemService(android.app.KeyguardManager.class);
        if (km != null && km.isKeyguardLocked()) {
            // 잠금 화면에서는 마이크를 켜지 않습니다. 잠금이 풀리면
            // USER_PRESENT 수신기가 다시 시작합니다.
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) return;
        final int generation = ++wakeGeneration;
        if (wakeRecognizer != null) {
            try { wakeRecognizer.cancel(); } catch (Exception ignored) { }
            try { wakeRecognizer.destroy(); } catch (Exception ignored) { }
            wakeRecognizer = null;
        }
        // 이름 부르기 상시 듣기는 기기 안에서만 합니다.
        // 주변 대화가 서버로 가지 않게, 일반 인식기로는 바꾸지 않습니다.
        // 기기 안 인식이 안 되는 기기에서는 두 번 누르기 듣기만 씁니다.
        if (Build.VERSION.SDK_INT < 31
                || !SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
            scheduleWakeRetry(60000);
            return;
        }
        try {
            wakeRecognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
        } catch (Exception e) {
            wakeFailCount++;
            scheduleWakeRetry(10000);
            return;
        }
        if (wakeRecognizer == null) {
            scheduleWakeRetry(10000);
            return;
        }
        wakeRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) { }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float rmsdB) { }
            @Override public void onBufferReceived(byte[] buffer) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onError(int error) {
                if (generation != wakeGeneration) return;
                wakeListening = false;
                refreshListenBadge();
                if (destroyed || micSuppressed || overlayBlocked()
                        || !screenOn() || !wakeEnabled()
                        || !accessibilityAlive || !wakeArmedThisInstance
                        || !Settings.canDrawOverlays(OverlayService.this)
                        || checkSelfPermission(
                                Manifest.permission.RECORD_AUDIO)
                                != PackageManager.PERMISSION_GRANTED) return;
                if (error != SpeechRecognizer.ERROR_NO_MATCH
                        && error != SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    wakeFailCount++;
                }
                // 실패가 이어지면 쉬는 시간을 늘려 마이크 점멸과 배터리를 아낍니다.
                long delay = error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? 8000
                        : Math.max(4000L, Math.min(120000L,
                                2000L << Math.min(6, wakeFailCount)));
                // 익명 타이머로 쌓지 않고, 숨김·끄기 때 취소되는
                // 재시도 약속 하나로만 다시 켭니다.
                scheduleWakeRetry(delay);
            }
            @Override public void onResults(Bundle results) {
                if (generation != wakeGeneration) return;
                wakeListening = false;
                refreshListenBadge();
                ArrayList<String> heard = results.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION);
                wakeFailCount = 0;
                if (heard != null && wakeHeard(heard, true)) return;
                scheduleWakeRetry(500);
            }
            @Override public void onPartialResults(Bundle partial) {
                if (generation != wakeGeneration) return;
                ArrayList<String> heard = partial.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION);
                if (heard != null) wakeHeard(heard, false);
            }
            @Override public void onEvent(int eventType, Bundle params) { }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR");
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ko-KR");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4000);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 4000);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 800);
        try {
            wakeListening = true;
            refreshListenBadge();
            scheduleMicGuard();
            wakeRecognizer.startListening(i);
            handler.postDelayed(() -> {
                if (generation == wakeGeneration && wakeListening && !destroyed) {
                    stopWakeListening();
                    scheduleWakeRetry(2000);
                }
            }, 25000);
        } catch (Exception e) {
            wakeListening = false;
            refreshListenBadge();
            scheduleWakeRetry(5000);
        }
    }

    /**
     * 부르는 말입니다. 동치미, 동치아, 몽글아와
     * 사용자가 지은 이름 뒤에 아·야를 붙인 형태(예: 딸기야, OO아)까지 알아듣습니다.
     * 이름을 시리라고 지으면 시리야라고 불러도 대답합니다.
     */
    static boolean isWakeWord(String flat, String name) {
        return WakeWords.isWakeWord(flat, name);
    }

    /** 아·야를 붙여 부른 형태인지 봅니다. 부분 인식은 이 형태만 바로 인정합니다. */
    private static boolean isVocativeCall(String flat, String name) {
        return WakeWords.isVocativeCall(flat, name);
    }

    /** 두 번 터치나 이름 부르기 없이도 바로 알아듣는 명령인지 봅니다. */
    private boolean isDirectCommand(String flat) {
        // 이름 없이 듣는 명령은 주변 대화·영상 소리에 반응하지 않게 좁게 봅니다.
        if (flat.contains("애교부려") || flat.contains("애교해")
                || flat.contains("꿀꿀해")) return true;
        if ((flat.contains("노래") || flat.contains("음악"))
                && (flat.contains("찾아줘") || flat.contains("틀어줘")
                || flat.contains("들려줘") || flat.contains("불러줘"))) {
            return true;
        }
        if ((flat.contains("손전등")
                && (flat.contains("켜") || flat.contains("꺼")))
                || flat.contains("교통알림켜")
                || flat.contains("교통알림꺼")) return true;
        if ((flat.contains("금천08") || flat.contains("금천팔")
                || flat.contains("08번") || flat.contains("공팔번"))
                && (flat.contains("언제") || flat.contains("도착")
                || flat.contains("버스"))) return true;
        String norm = Commands.normalizeNumbers(flat);
        if (norm.matches(".*\\d{3,5}.*") && !flat.contains("년")
                && !flat.contains("원")
                && (norm.contains("언제") || norm.contains("도착")
                || norm.contains("어디까지") || norm.contains("몇분"))) return true;
        // 버스 이름만 말해도 검색·안내합니다. 이름만 정확히 말했을 때만입니다.
        if (norm.matches("\\d{3,5}번?") || flat.equals("버스")
                || flat.equals("금천08") || flat.equals("금천08번")) return true;
        // 역에 도착했다고 말하면 어느 방향인지 묻습니다.
        if (TransitAlert.isStationArrivalCommand(flat)) return true;
        if ((flat.contains("카카오톡") || flat.contains("카톡")
                || flat.contains("유튜브") || flat.contains("네이버")
                || flat.contains("인스타") || flat.contains("넷플릭스")
                || flat.contains("지도") || flat.contains("크롬"))
                && flat.contains("열어줘")) return true;
        if (flat.contains("날씨") && (flat.contains("어때")
                || flat.contains("알려줘"))) return true;
        if (flat.contains("전화") && flat.contains("걸어줘")) return true;
        if ((flat.contains("스크린") || flat.contains("화면"))
                && (flat.contains("내려줘") || flat.contains("올려줘"))) {
            return true;
        }
        if (flat.contains("발바닥보여")) return true;
        if (flat.contains("춤춰줘") || flat.contains("춤춰봐")) return true;
        if (flat.contains("몇시야") || flat.contains("오늘며칠")) return true;
        if (flat.contains("주차") && flat.contains("어디")) return true;
        return false;
    }

    /** 들은 뒤 앞 앱이 바뀌었는지 봅니다. 접근성이 꺼져 있으면 이름
     * 호출 자체가 켜지지 않으므로, 모르는 경우는 바뀐 것으로 보지 않습니다. */
    private boolean appChangedSince(String heardPackage) {
        if (!accessibilityAlive || heardPackage == null
                || heardPackage.isEmpty()) return false;
        String now = ChatTapService.foregroundPackage();
        return now != null && !now.isEmpty()
                && !now.equals(heardPackage)
                && !now.equals(getPackageName());
    }

    private boolean wakeHeard(ArrayList<String> heard, boolean isFinal) {
        // 늦게 온 결과는 숨김·종료·이름 호출 끔·접근성 죽음·권한
        // 거둠 뒤에 명령을 실행하거나 마이크를 되살리지 않습니다.
        if (destroyed || micSuppressed || overlayBlocked() || !screenOn()
                || unverifiableHold
                || !wakeEnabled() || !accessibilityAlive
                || !wakeArmedThisInstance
                || !Settings.canDrawOverlays(this)
                || checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) return false;
        // 이름 호출을 들은 앱을 붙잡아 둡니다. 늦게 실행되는 명령·듣기가
        // 그 사이 옮긴 다른 앱 위에서 마이크를 켜거나 실행되지 않게 합니다.
        final String heardPackage = ChatTapService.foregroundPackage();
        String name = NameStore.name(this).replace(" ", "");
        for (int hi = 0; hi < heard.size(); hi++) {
            String text = heard.get(hi);
            if (text == null) continue;
            String flat = text.replace(" ", "");
            // 부분 인식에서 이름만 먼저 들린 경우("딸기 아이스크림"의 딸기)는
            // 문장이 끝날 때까지 기다립니다. 아·야 호출만 바로 인정합니다.
            // 뒤 순위 후보는 아·야 호출일 때만 봅니다.
            if ((!isFinal || hi > 0) && !isVocativeCall(flat, name)
                    && isWakeWord(flat, name)) {
                continue;
            }
            if (!isWakeWord(flat, name)) {
                // "애교 부려", "기분 꿀꿀해"처럼 이름 없이 말해도 듣고 해 줍니다.
                if (isFinal && isDirectCommand(flat)) {
                    stopWakeListening();
                    ArrayList<String> command = new ArrayList<>();
                    command.add(text);
                    handler.postDelayed(() -> {
                        // 늦게 온 명령은 숨김·종료·금융·화면 꺼짐 뒤에
                        // 실행하지 않습니다. 마이크도 되살리지 않습니다.
                        // 그 사이 이름 호출을 껐거나 권한·접근성이
                        // 사라졌어도 실행하지 않습니다.
                        if (destroyed || micSuppressed || overlayBlocked()
                                || unverifiableHold
                                || !screenOn() || !wakeEnabled()
                                || !wakeArmedThisInstance
                                || !accessibilityAlive
                                || ChatTapService.running() == null
                                || checkSelfPermission(
                                        Manifest.permission.RECORD_AUDIO)
                                        != PackageManager.PERMISSION_GRANTED
                                || !Settings.canDrawOverlays(
                                        OverlayService.this)
                                || appChangedSince(heardPackage)) return;
                        inlineHandled = false;
                        inlineMissCount = 0;
                        handleInlineHeard(command);
                    }, 300);
                    return true;
                }
                continue;
            }
            // 호출 뒤에 명령이 붙어 있으면 버리지 않고 바로 실행합니다.
            String rest = WakeWords.restAfterWake(flat, name);
            if (rest == null) continue;
            if (!isFinal) {
                // 부분 인식에서는 문장이 끝날 때까지 기다립니다.
                // "무파야카"처럼 명령 앞부분만 듣고 듣기를 새로 열면
                // 뒤 명령을 놓치고, "무파야채"에도 반응할 수 있습니다.
                return false;
            }
            if (rest.length() >= 2 || "춤".equals(rest)) {
                stopWakeListening();
                say("네! 말씀하세요", true, 1800);
                setPetImage(R.drawable.listen);
                ArrayList<String> command = new ArrayList<>();
                command.add(rest);
                handler.postDelayed(() -> {
                    // 늦게 온 명령은 숨김·종료·금융·화면 꺼짐 뒤에
                    // 실행하지 않습니다. 마이크도 되살리지 않습니다.
                    // 그 사이 이름 호출을 껐거나 권한·접근성이
                    // 사라졌어도 실행하지 않습니다.
                    if (destroyed || micSuppressed || overlayBlocked()
                            || unverifiableHold
                            || !screenOn() || !wakeEnabled()
                            || !wakeArmedThisInstance
                            || !accessibilityAlive
                            || ChatTapService.running() == null
                            || checkSelfPermission(
                                    Manifest.permission.RECORD_AUDIO)
                                    != PackageManager.PERMISSION_GRANTED
                            || !Settings.canDrawOverlays(
                                    OverlayService.this)
                            || appChangedSince(heardPackage)) return;
                    inlineHandled = false;
                    inlineMissCount = 0;
                    handleInlineHeard(command);
                }, 500);
                return true;
            }
            stopWakeListening();
            say("네! 말씀하세요", true, 1800);
            setPetImage(R.drawable.listen);
            handler.postDelayed(() -> {
                // 이름만 부른 뒤 다른 앱으로 옮겼으면 그 앱 위에서
                // 직접 듣기 마이크를 새로 켜지 않습니다. 그 사이
                // 이름 호출을 껐어도 이어 듣지 않습니다.
                if (destroyed || micSuppressed || overlayBlocked()
                        || unverifiableHold
                        || !screenOn() || !wakeEnabled()
                        || !wakeArmedThisInstance
                        || !accessibilityAlive
                        || ChatTapService.running() == null
                        || appChangedSince(heardPackage)) {
                    scheduleWakeRetry(1200);
                    return;
                }
                startInlineListening(false);
            }, 900);
            return true;
        }
        return false;
    }

    private void stopWakeListening() {
        handler.removeCallbacks(wakeRetry);
        wakeGeneration++;
        wakeListening = false;
        refreshListenBadge();
        if (wakeRecognizer != null) {
            try { wakeRecognizer.cancel(); } catch (Exception ignored) { }
            try { wakeRecognizer.destroy(); } catch (Exception ignored) { }
            wakeRecognizer = null;
        }
    }


    private void inlineMissed() {
        if (inlineHandled || micSuppressed || overlayBlocked()
                || !screenOn()) {
            inlineListening = false;
            inlinePending = false;
            refreshListenBadge();
            return;
        }
        inlineListening = false;
        inlineMissCount++;
        if (inlineMissCount == 1) {
            say("못 들었어요. 다시 말해 주세요.", false, 6000);
            final int retryGeneration = listenGeneration;
            handler.postDelayed(() -> {
                // 숨김·종료·다른 앱 이동 뒤 늦게 온 재시도는 듣기를
                // 다시 켜지 않습니다.
                if (retryGeneration == listenGeneration && !inlineHandled
                        && !micSuppressed && !overlayBlocked()
                        && !unverifiableHold && screenOn()) {
                    listenInlineOnce();
                }
            }, 450);
        } else {
            // 두 번 이상 못 들으면 큰 글 창을 띄우지 않고
            // 자주 묻는 질문 선택지와 텍스트 입력으로 넘어갑니다.
            inlineHandled = true;
            finishInlineListening();
            showVoiceFallbackChoice();
        }
    }

    /** 음성을 못 알아들으면 자주 묻는 질문 버튼과 텍스트 입력을 보여 줍니다. */
    private void showVoiceFallbackChoice() {
        if (destroyed || choiceBox == null || overlayBlocked()
                || !screenOn()) return;
        bubble.setVisibility(View.GONE);
        choiceBox.removeAllViews();
        choiceBox.setPadding(dp(16), dp(14), dp(16), dp(16));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(255, 250, 244));
        bg.setCornerRadius(dp(24));
        bg.setStroke(dp(2), Color.rgb(238, 180, 165));
        choiceBox.setBackground(bg);
        choiceBox.setElevation(0f);
        choiceBox.setOutlineProvider(null);
        TextView q = new TextView(this);
        q.setTextIsSelectable(false);
        q.setLongClickable(false);
        q.setText("잘 못 들었어요.\n아래에서 골라 주시거나 글로 써 주세요.");
        q.setTextSize(18);
        q.setTextColor(Color.rgb(60, 40, 35));
        q.setGravity(Gravity.CENTER);
        q.setMaxWidth(Math.min(dp(300),
                getResources().getDisplayMetrics().widthPixels - dp(48)));
        choiceBox.addView(q);
        choiceBox.addView(fallbackButton("카카오톡 열어 줘"));
        choiceBox.addView(fallbackButton("네이버 검색해 줘"));
        choiceBox.addView(fallbackButton("오늘 날씨 알려 줘"));
        Button textBtn = fallbackButton("텍스트로 쓸게요");
        textBtn.setOnClickListener(v -> {
            // 숨김·금융·화면 꺼짐 뒤 늦게 닿은 누름이나 합성 터치는
            // 음성 화면을 열지 않습니다.
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            choiceBox.setVisibility(View.GONE);
            Intent i = new Intent(this, VoiceActivity.class);
            i.putExtra("text_fallback", true);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { startActivity(i); } catch (Exception ignored) { }
        });
        choiceBox.addView(textBtn);
        Button closeBtn = fallbackButton("닫기");
        closeBtn.setOnClickListener(v -> choiceBox.setVisibility(View.GONE));
        choiceBox.addView(closeBtn);
        choiceBox.setVisibility(View.VISIBLE);
        choiceShownAt = System.currentTimeMillis();
        final long shownAt = choiceShownAt;
        positionChoice();
        setPetImage(R.drawable.think);
        handler.postDelayed(() -> {
            // 말풍선이 새로 떠도 선택지가 영원히 남지 않게 합니다.
            // 더 새로운 선택지가 떴으면 그쪽 타이머가 닫습니다.
            if (choiceBox != null && shownAt == choiceShownAt) {
                choiceBox.setVisibility(View.GONE);
            }
        }, 60000);
    }

    private Button fallbackButton(String text) {
        boolean compact = getResources().getDisplayMetrics()
                .heightPixels < dp(440);
        Button b = new Button(this);
        b.setLongClickable(false);
        b.setText(text);
        b.setTextSize(compact ? 15 : 18);
        b.setTextColor(Color.WHITE);
        b.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(240, 110, 95));
        bg.setCornerRadius(dp(20));
        b.setBackground(bg);
        b.setMinHeight(dp(compact ? 42 : 52));
        b.setOnClickListener(v -> {
            // 숨김·금융·화면 꺼짐 뒤 늦게 닿은 누름은 명령을 실행하지
            // 않고 마이크도 되살리지 않습니다.
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            choiceBox.setVisibility(View.GONE);
            java.util.ArrayList<String> list = new java.util.ArrayList<>();
            list.add(text);
            inlineHandled = false;
            inlineMissCount = 0;
            handleInlineHeard(list);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(8);
        b.setLayoutParams(lp);
        return b;
    }

    private void finishInlineListening() {
        inlineListening = false;
        inlinePending = false;
        refreshListenBadge();
        acting = false;
        moving = false;
        dancing = false;
        restUntil = System.currentTimeMillis() + 8000;
        if (inlineRecognizer != null) {
            try { inlineRecognizer.cancel(); } catch (Exception ignored) { }
            try { inlineRecognizer.destroy(); } catch (Exception ignored) { }
            inlineRecognizer = null;
        }
        if (!destroyed && !touching) {
            setPetImage(R.drawable.idle);
            breathe();
        }
        scheduleWakeRetry(1200);
    }

    private int scoreInlineHeard(String text, Commands.Result r) {
        String flat = text == null ? "" : text.replace(" ", "");
        int score = 0;
        if (r.launchIntent != null) score += 50;
        if (r.needsConfirm) score += 30;
        if (r.appName != null && !r.appName.isEmpty()) score += 20;
        String[] keys = {"카카오톡", "카톡", "열어", "전화", "유튜브", "네이버",
                "날씨", "알람", "노래", "눌러", "스크린", "버스"};
        for (String k : keys) if (flat.contains(k)) score += 10;
        return score;
    }

    private void handleInlineHeard(ArrayList<String> heard) {
        if (destroyed || micSuppressed || inlineHandled
                || heard == null || heard.isEmpty()
                || unverifiableHold
                || overlayBlocked() || !screenOn()) return;
        inlineHandled = true;
        listenGeneration++;
        // 들은 앱을 붙잡아 둡니다. 늦게 실행되는 열기·누르기·스크롤이
        // 그 사이 옮긴 다른 앱 위에서 실행되지 않게 합니다.
        final String heardPackage = ChatTapService.foregroundPackage();
        // 후보를 모두 실행하면 기록이 중복 저장됩니다.
        // 인식 순서대로 보다가 처음 맞는 후보 하나만 실행합니다.
        String text = heard.get(0);
        Commands.Result r = null;
        for (int i = 0; i < heard.size(); i++) {
            // 4.95: 음성인식이 자주 틀리는 앱 이름을 바로잡아 앱 열기가 되게 합니다.
            String fixedHeard = heard.get(i)
                    .replace("유투브", "유튜브")
                    .replace("인스타그람", "인스타그램")
                    .replace("카카옥", "카카오톡")
                    .replace("넷플릭쓰", "넷플릭스");
            Commands.Result alt = Commands.handle(this, fixedHeard);
            if (alt == null) continue;
            text = heard.get(i);
            r = alt;
            boolean understood = alt.action != null || alt.launchIntent != null
                    || alt.needsConfirm
                    || (alt.reply != null && !alt.reply.startsWith("들었어요."));
            if (understood) break;
        }
        if (r == null) {
            r = new Commands.Result();
            r.reply = "못 들었어요. 다시 말해 주세요.";
        }
        say(r.reply, true, 4200);
        finishInlineListening();
        if (r.action != null) {
            final String act = r.action;
            handler.postDelayed(() -> {
                if (!destroyed && !micSuppressed && !overlayBlocked()
                        && !unverifiableHold && screenOn()
                        && !appChangedSince(heardPackage)) {
                    performCharacterAction(act);
                }
            }, 350);
        }
        if (r.appName != null && r.appName.startsWith("__transit")) {
            handleTransitResult(r);
            return;
        }
        if (r.appName != null && r.appName.startsWith("__bus__:")) {
            final String bus = r.appName.substring("__bus__:".length());
            final Commands.Result launch = r;
            handler.postDelayed(() -> {
                if (destroyed || micSuppressed || overlayBlocked()
                        || unverifiableHold || !screenOn()
                        || appChangedSince(heardPackage)) return;
                launch.launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(launch.launchIntent);
                } catch (Exception e) {
                    try {
                        Intent web = new Intent(Intent.ACTION_VIEW,
                                launch.launchIntent.getData());
                        web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(web);
                    } catch (Exception ignored) { }
                }
            }, 700);
            // 검색 화면이 뜨면 도착 예정 분을 읽어 음성으로 안내합니다.
            // 화면이 늦게 뜨면 한 번 더 읽어 보고, 그래도 없으면 솔직히 안내합니다.
            handler.postDelayed(() -> readBusArrival(bus, 0), 4200);
            return;
        }
        if (r.needsConfirm) {
            boolean isCall = r.appName != null && r.appName.startsWith("__call__:");
            String[] parts = isCall ? r.appName.split(":", 3) : new String[0];
            if (isCall && parts.length == 3 && !parts[2].isEmpty()) {
                // 전화는 걸지 않고 전화 앱만 열어, 마지막 누르기는 사용자가 합니다.
                Intent dial = new Intent(Intent.ACTION_DIAL,
                        android.net.Uri.parse("tel:" + parts[2]));
                dial.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                handler.postDelayed(() -> {
                    if (destroyed || micSuppressed || overlayBlocked()
                            || unverifiableHold || !screenOn()
                        || appChangedSince(heardPackage)) return;
                    try { startActivity(dial); } catch (Exception ignored) { }
                }, 900);
            } else if (isCall) {
                // 플로팅(상시 듣기) 경로에서도 연락처 권한 요청·재조회·연락처
                // 선택으로 이어지게 음성 화면을 엽니다. 말만 하고 끝내지 않습니다.
                String who = parts.length > 1 && !parts[1].isEmpty()
                        ? parts[1] : "엄마";
                Intent voice = new Intent(this, VoiceActivity.class);
                voice.putExtra("pending_call_who", who);
                voice.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                handler.postDelayed(() -> {
                    if (destroyed || micSuppressed || overlayBlocked()
                            || unverifiableHold || !screenOn()
                        || appChangedSince(heardPackage)) return;
                    try { startActivity(voice); } catch (Exception ignored) { }
                }, 700);
            }
            return;
        }
        if (r.appName != null && r.appName.startsWith("__chat_tap__:")) {
            if (!ChatTapService.isEnabled(this)) {
                say("화면 눌러 주기를 먼저 켜 주세요. 꾹 눌러 설정에서 안내를 봐 주세요.", true, 6000);
                return;
            }
            final String who = r.appName.substring("__chat_tap__:".length());
            handler.postDelayed(() -> {
                if (!destroyed && !micSuppressed && !overlayBlocked()
                        && !unverifiableHold && screenOn()
                        && !appChangedSince(heardPackage)) {
                    goTapChat(who);
                }
            }, 500);
            return;
        }
        if (r.appName != null && r.appName.startsWith("__scroll__:")) {
            final boolean down = r.appName.endsWith("down");
            handler.postDelayed(() -> {
                if (!destroyed && !micSuppressed && !overlayBlocked()
                        && !unverifiableHold && screenOn()
                        && !appChangedSince(heardPackage)) {
                    goScroll(down);
                }
            }, 500);
            return;
        }
        if ("__hide__".equals(r.appName)) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("pet_hidden", true).commit();
            // 작별 말풍선이 보이는 동안에도 마이크는 바로 끕니다.
            stopAllListeningNow();
            handler.postDelayed(this::stopSelf, 900);
            return;
        }
        if (r.launchIntent != null) {
            final Commands.Result launch = r;
            handler.postDelayed(() -> {
                // 그 사이에 숨겼거나 금융·설정 화면으로 갔으면 열지 않습니다.
                // 확인할 수 없는 옆 창이 뜬 경우도 열지 않습니다.
                if (destroyed || micSuppressed || overlayBlocked()
                        || unverifiableHold || !screenOn()
                        || appChangedSince(heardPackage)) return;
                // 4.89: 현재 위치 기준 지도(geo:0,0 등)는 위치 허용이
                // 있고 최근 위치 오차가 작을 때만 엽니다. 허용이 없거나
                // 오차가 크면 엉뚱한 동네 지도를 열지 않고 확인 안 됨
                // 이라고 말합니다. 특정 장소 좌표가 있는 지도는 그대로 엽니다.
                String geoBlock = geoLaunchBlockReason(
                        launch.launchIntent.getData());
                if (geoBlock != null) {
                    say(geoBlock, true, 6000);
                    return;
                }
                // 금융 앱은 뜨기 전에 오버레이·말풍선·듣기를 먼저 멈춥니다.
                String launchPkg = launch.launchPackage;
                if (launchPkg == null
                        && launch.launchIntent.getComponent() != null) {
                    launchPkg = launch.launchIntent.getComponent()
                            .getPackageName();
                }
                if (launchPkg == null) {
                    launchPkg = launch.launchIntent.getPackage();
                }
                if (launch.financeLaunch
                        || ChatTapService.isFinanceApp(this, launchPkg)) {
                    hideForFinanceLaunch();
                }
                launch.launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(launch.launchIntent);
                } catch (Exception e) {
                    if (launch.launchIntent.getPackage() != null
                            && launch.launchIntent.getData() != null) {
                        try {
                            Intent web = new Intent(Intent.ACTION_VIEW,
                                    launch.launchIntent.getData());
                            web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(web);
                        } catch (Exception ignored) { }
                    } else {
                        say("그 앱을 열지 못했어요. 다시 말해 주세요.", true, 4000);
                    }
                }
            }, 700);
        }
    }


    /**
     * 현재 위치 기준 지도 열기를 막아야 하면 이유 문구를, 열어도 되면
     * null을 돌려줍니다. 위치는 읽기만 하고 저장하지 않습니다.
     */
    private String geoLaunchBlockReason(android.net.Uri data) {
        if (data == null || !"geo".equals(data.getScheme())) return null;
        String ssp = data.getSchemeSpecificPart();
        String coords = ssp == null ? "" : ssp.split("[?;]")[0];
        String[] parts = coords.split(",");
        boolean hasPlaceCoords = false;
        if (parts.length >= 2) {
            try {
                double lat = Double.parseDouble(parts[0].trim());
                double lng = Double.parseDouble(parts[1].trim());
                hasPlaceCoords = Math.abs(lat) > 0.0001
                        || Math.abs(lng) > 0.0001;
            } catch (NumberFormatException ignored) { }
        }
        if (hasPlaceCoords) return null;
        boolean permitted =
                checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(
                        Manifest.permission.ACCESS_COARSE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED;
        if (!permitted) {
            return "현재 위치를 확인할 수 없어요. 확인 안 됨이에요. "
                    + "꾹 눌러 설정에서 위치를 허용해 주세요. "
                    + "엉뚱한 지도는 열지 않을게요.";
        }
        try {
            android.location.LocationManager lm =
                    (android.location.LocationManager)
                            getSystemService(LOCATION_SERVICE);
            android.location.Location best = null;
            if (lm != null) {
                String[] providers = {
                        android.location.LocationManager.GPS_PROVIDER,
                        android.location.LocationManager.NETWORK_PROVIDER};
                for (String provider : providers) {
                    try {
                        android.location.Location loc =
                                lm.getLastKnownLocation(provider);
                        if (loc != null && (best == null
                                || loc.getTime() > best.getTime())) {
                            best = loc;
                        }
                    } catch (Exception ignored) { }
                }
            }
            long ageMs = best == null ? Long.MAX_VALUE
                    : System.currentTimeMillis() - best.getTime();
            if (best == null || !best.hasAccuracy()
                    || best.getAccuracy() > 100f || ageMs > 300000L) {
                return "현재 위치 오차가 커서 확인 안 됨이에요. "
                        + "엉뚱한 지도는 열지 않을게요. "
                        + "잠시 뒤 다시 말해 주세요.";
            }
        } catch (Exception ignored) {
            return "현재 위치를 확인할 수 없어요. 확인 안 됨이에요. "
                    + "엉뚱한 지도는 열지 않을게요.";
        }
        return null;
    }

    /** 교통 안내 흐름입니다. 1단계 버스, 역 도착 뒤 방향 고르기, 2단계 지하철입니다. */
    private void handleTransitResult(Commands.Result r) {
        if ("__transit_station__".equals(r.appName)) {
            // 역 도착 뒤에는 방향을 먼저 묻고, 누른 방향만 안내합니다.
            handler.postDelayed(this::showTransitDirectionChoice, 500);
            return;
        }
        if ("__transit_bus__".equals(r.appName)) {
            TransitAlert.askBus(this, message -> say(message, true, 9000));
            if (!TransitAlert.hasBusKey(this) && r.launchIntent != null) {
                openTransitSearch(r.launchIntent);
                handler.postDelayed(
                        () -> readBusArrival(TransitAlert.BUS_NUMBER, 0), 4200);
            }
            return;
        }
        if (r.appName != null
                && r.appName.startsWith("__transit_subway__:")) {
            String direction = r.appName.substring(
                    "__transit_subway__:".length());
            answerSubwayDirection(direction);
        }
    }

    private void openTransitSearch(Intent intent) {
        if (intent == null) return;
        handler.postDelayed(() -> {
            if (destroyed || micSuppressed || overlayBlocked()
                    || unverifiableHold || !screenOn()) return;
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { startActivity(intent); }
            catch (Exception e) {
                try {
                    Intent web = new Intent(Intent.ACTION_VIEW,
                            intent.getData());
                    web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(web);
                } catch (Exception ignored) { }
            }
        }, 900);
    }

    /** 고른 방향 지하철 도착을 알려 줍니다. 열쇠가 없으면 검색을 엽니다. */
    private void answerSubwayDirection(String direction) {
        TransitAlert.askSubway(this, direction,
                message -> say(message, true, 9000));
        if (!TransitAlert.hasSubwayKey(this)) {
            openTransitSearch(TransitAlert.naverSubwayIntent(direction));
        }
    }

    /** 역에서 어느 방향으로 갈지 누를 수 있게 보여 줍니다. */
    private void showTransitDirectionChoice() {
        if (destroyed || choiceBox == null || overlayBlocked()
                || unverifiableHold || !screenOn()) return;
        bubble.setVisibility(View.GONE);
        choiceBox.removeAllViews();
        choiceBox.setPadding(dp(16), dp(14), dp(16), dp(16));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(255, 250, 244));
        bg.setCornerRadius(dp(24));
        bg.setStroke(dp(2), Color.rgb(238, 180, 165));
        choiceBox.setBackground(bg);
        choiceBox.setElevation(0f);
        choiceBox.setOutlineProvider(null);
        TextView q = new TextView(this);
        q.setTextIsSelectable(false);
        q.setLongClickable(false);
        q.setText("구로디지털단지역이에요.\n어느 방향으로 가세요?");
        q.setTextSize(18);
        q.setTextColor(Color.rgb(60, 40, 35));
        q.setGravity(Gravity.CENTER);
        q.setMaxWidth(Math.min(dp(300),
                getResources().getDisplayMetrics().widthPixels - dp(48)));
        choiceBox.addView(q);
        Button jamsil = fallbackButton("잠실 방향 (신림 방면)");
        jamsil.setOnClickListener(v -> {
            // 숨김·금융·화면 꺼짐 뒤 늦게 닿은 누름이나 합성 터치는
            // 방향 선택으로 실행하지 않습니다.
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            choiceBox.setVisibility(View.GONE);
            answerSubwayDirection(TransitAlert.DIR_JAMSIL);
        });
        choiceBox.addView(jamsil);
        Button hongdae = fallbackButton("홍대입구 방향 (대림 방면)");
        hongdae.setOnClickListener(v -> {
            if (destroyed || micSuppressed || overlayBlocked()
                    || !screenOn() || syntheticTapGuard()) return;
            choiceBox.setVisibility(View.GONE);
            answerSubwayDirection(TransitAlert.DIR_HONGDAE);
        });
        choiceBox.addView(hongdae);
        Button close = fallbackButton("닫기");
        close.setOnClickListener(v -> choiceBox.setVisibility(View.GONE));
        choiceBox.addView(close);
        choiceBox.setVisibility(View.VISIBLE);
        choiceShownAt = System.currentTimeMillis();
        final long shownAt = choiceShownAt;
        positionChoice();
        setPetImage(R.drawable.listen);
        handler.postDelayed(() -> {
            if (choiceBox != null && shownAt == choiceShownAt) {
                choiceBox.setVisibility(View.GONE);
            }
        }, 60000);
    }

    private void readBusArrival(String bus, int attempt) {
        if (destroyed || micSuppressed || overlayBlocked()
                || unverifiableHold || !screenOn()) return;
        ChatTapService svc = ChatTapService.running();
        String arrival = svc == null ? null : svc.readBusArrivalText(bus);
        if (arrival != null) {
            say(bus + " 버스 도착 예정이에요. " + arrival, true, 6000);
        } else if (attempt < 4) {
            handler.postDelayed(() -> readBusArrival(bus, attempt + 1), 2500);
        } else {
            say(bus + " 버스 도착 예정은 화면에서 확인해 주세요. "
                    + "가까운 정류장 시간이 보여요.", true, 6000);
        }
    }

    /** 기쁠 때 통통 뛰는 동작입니다. 아파하는 반응과 섞지 않습니다. */
    private void happyBounce() {
        if (destroyed || pet == null || touching) return;
        acting = true;
        final int generation = ++actionGeneration;
        stopBreathing();
        setPetImage(R.drawable.happy);
        float face = 1f; // 방향 그림이 방향을 나타내므로 뒤집지 않습니다.
        pet.animate().scaleX(face * 1.08f).scaleY(0.9f).translationY(dp(5))
                .setDuration(140)
                .withEndAction(() -> {
                    if (generation != actionGeneration) return;
                    pet.animate().scaleX(face * 0.95f).scaleY(1.08f)
                            .translationY(-dp(22)).rotation(-2f).setDuration(220)
                            .withEndAction(() -> {
                                if (generation != actionGeneration) return;
                                pet.animate().scaleX(face).scaleY(1f).translationY(0f)
                                        .rotation(0f).setDuration(220)
                                        .withEndAction(() -> finishFreeAction(generation))
                                        .start();
                            }).start();
                }).start();
    }

    /** 캐릭터 행동·움직임형 기능을 딸기가 직접 몸으로 보여 줍니다. */
    private void performCharacterAction(String act) {
        if (destroyed || pet == null) return;
        if ("sole".equals(act)) {
            // 음성 "발바닥 보여 줘": 금융·결제·비밀번호 화면에서는 실행하지 않습니다.
            if (!sensitiveHidden && !overlayBlocked()) soleYawn();
            return;
        }
        if ("dance".equals(act) || "sing".equals(act) || "play".equals(act)) {
            danceAndMutter();
        } else if ("walk".equals(act)) {
            setPetImage(R.drawable.happy);
            wanderFreely(false);
        } else if ("sleep".equals(act)) {
            setPetImage(R.drawable.idle);
            restUntil = System.currentTimeMillis() + 60000;
            sitForAWhile();
        } else if ("wake".equals(act)) {
            setPetImage(R.drawable.surprised);
            happyBounce();
        } else if ("bath".equals(act) || "clothes".equals(act)) {
            setPetImage(R.drawable.happy);
            lookAroundNow();
        } else if ("voice".equals(act)) {
            // 목소리 높낮이를 바꿉니다. 다시 부르면 원래대로 돌아옵니다.
            boolean high = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                    .getBoolean("voice_high", false);
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("voice_high", !high).apply();
            if (tts != null) tts.setPitch(high ? 1.35f : 1.65f);
            happyBounce();
        } else if ("size".equals(act)) {
            happyBounce();
        } else if ("hide".equals(act)) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("pet_hidden", true).commit();
            stopAllListeningNow();
            handler.postDelayed(this::stopSelf, 1200);
        } else if ("answer".equals(act) || "greet".equals(act)
                || "cheer".equals(act) || "comfort".equals(act)
                || "joke".equals(act) || "praise".equals(act)
                || "mission".equals(act)) {
            happyBounce();
        } else {
            // 밥 주기·사진·재롱 등은 기쁘게 통통 뜁니다.
            happyBounce();
        }
    }

    /** 말 내용에 맞는 표정입니다. 행동 중이면 행동 표정을 덮지 않습니다. */
    private int expressionForSay(String text) {
        if (text.contains("듣고 있어") || text.contains("말해 주세요")
                || text.contains("말씀하세요")
                || text.equals("네!")) return R.drawable.listen;
        if (text.contains("아야") || text.contains("앗,")
                || text.contains("깜짝")) return R.drawable.surprised;
        if (text.contains("못 들") || text.contains("찾지 못")
                || text.contains("누르지 못") || text.contains("열지 못")
                || text.contains("꺼져 있어")) return R.drawable.sad;
        if (text.contains("졸") || text.contains("하암")
                || text.contains("쉴게") || text.contains("검색해")
                || text.contains("생각") || text.contains("확인해 주세요")) {
            return R.drawable.think;
        }
        return R.drawable.happy;
    }

    public void say(String text, boolean speak) {
        say(text, speak, 3600);
    }

    public void say(String text, boolean speak, long durationMs) {
        // 화면이 꺼진 뒤 늦게 온 교통·알림 답이 목소리로 이어지지 않습니다.
        if (overlayBlocked() || !screenOn()) return;
        if (bubble == null || pet == null || text == null || text.isEmpty()) return;
        if (SensitiveGuard.containsSensitiveValue(text)) {
            text = SensitiveGuard.refusalReply();
            speak = false;
        }
        final int generation = ++sayGeneration;
        // 긴 문장은 읽을 수 있게 조금 더 오래 보여 줍니다.
        if (text.length() > 40) {
            durationMs = Math.max(durationMs,
                    Math.min(12000L, 2600L + text.length() * 90L));
        }
        bubble.setText(text);
        // 짧은 말은 조금 크게, 긴 말은 화면을 덜 덮게 조금 작게 보여 줍니다.
        bubble.setTextSize(text.length() <= 18 ? 16f
                : text.length() <= 60 ? 15f : 14.5f);
        bubble.setLineSpacing(dp(3), 1.15f);
        bubble.setGravity(text.length() <= 18
                ? Gravity.CENTER : Gravity.START);
        boolean wasVisible = bubble.getVisibility() == View.VISIBLE;
        bubble.animate().cancel();
        if (!wasVisible) {
            bubble.setAlpha(0f);
            bubble.setTranslationY(dp(6));
        }
        bubble.setVisibility(View.VISIBLE);
        if (nameFootPill != null) nameFootPill.setVisibility(View.GONE); // 4.95: 말풍선과 알약 겹침 방지
        positionBubble();
        bubble.animate().alpha(1f).translationY(0f)
                .setDuration(wasVisible ? 90 : 190).start();
        if (!moving && !dancing && !touching && !inlineListening) {
            setPetImage(expressionForSay(text));
        }
        handler.postDelayed(() -> {
            if (destroyed || generation != sayGeneration) return;
            bubble.animate().alpha(0f).translationY(dp(4)).setDuration(170)
                    .withEndAction(() -> {
                        if (generation == sayGeneration) {
                            bubble.setVisibility(View.GONE);
                            if (nameFootPill != null && !pillHiddenOutside) {
                                nameFootPill.setVisibility(View.VISIBLE);
                            }
                            bubble.setAlpha(1f);
                            bubble.setTranslationY(0f);
                        }
                    }).start();
            if (!moving && !dancing && !touching && !inlineListening
                    && !acting) {
                setPetImage(R.drawable.idle);
            }
        }, durationMs);
        // 말하기 방식 선택지는 명령을 실행할 때마다 띄우지 않습니다.
        // 처음 한 번만, 시작할 때 checkPlaceChoice가 물어봅니다.
        // 유튜브·넷플릭스·인스타 같은 소리 나는 앱을 쓰거나, 소리가 꺼져 있거나,
        // 말풍선으로 골랐으면 음성으로 말하지 않고 말풍선으로만 말합니다.
        // 기기 TTS 기계음은 쓰지 않습니다. 제작된 17살 느낌 목소리가
        // 있는 짧은 안내만 목소리로 말하고, 나머지는 말풍선으로만
        // 보여 줍니다.
        if (speak && CraftedVoice.hasVoice(text)
                && SpeechGate.shouldSpeak(this, ownTtsSpeaking)
                && !SpeechGate.needsPlaceChoice(this)) {
            ownTtsSpeaking = true;
            boolean started = CraftedVoice.play(this, text,
                    () -> ownTtsSpeaking = false);
            if (!started) ownTtsSpeaking = false;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            return onStartCommandInner(intent, flags, startId);
        } catch (Throwable t) {
            // 명령 하나가 죽어도 서비스와 접근성이 함께 중단되지 않게 합니다.
            recordCrash(this, "overlay-onStartCommand", t);
            return START_NOT_STICKY;
        }
    }

    private int onStartCommandInner(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                        .putBoolean("pet_hidden", true).commit();
                // 알림에서 숨기기를 누른 순간 마이크부터 끕니다.
                // 음성 화면 듣는 중이어도 함께 닫습니다.
                VoiceActivity.finishFromHide();
                stopAllListeningNow();
                stopSelf();
                return START_NOT_STICKY;
            }
            boolean formalStart = intent.getBooleanExtra("user_launch", false)
                    || intent.getBooleanExtra("formal_start", false);
            boolean lateSignal = !ACTION_SAY.equals(action)
                    && !ACTION_OPEN.equals(action)
                    && !ACTION_TAP_CHAT.equals(action)
                    && !ACTION_SCROLL.equals(action)
                    ? false
                    : true;
            boolean sensitiveNow = sensitiveHidden
                    || unverifiableHold
                    || ChatTapService.isSensitiveScreen()
                    || ChatTapService.isFinancePackageName(
                            ChatTapService.lastForegroundPackage());
            if (!petHidden() && action == null && formalStart
                    && sensitiveNow) {
                // 금융·결제·비밀번호 창이나 확인할 수 없는 옆 창이
                // 옆에 있거나 앞에 있는 동안 직접 열거나 이름 호출을 켜도 무장하지
                // 않습니다. 그 창이 닫힌 뒤 예약된 재시작이
                // 저절로 상시 마이크를 켜면 안 됩니다. 창이
                // 사라진 뒤 동치미를 다시 열거나 이름 호출을
                // 다시 켜야 합니다.
                micSuppressed = false;
                wakeArmedThisInstance = false;
            } else if (!petHidden() && action == null && formalStart) {
                // 사용자가 직접 다시 띄운 경우에만 억제를 풉니다.
                // 알림 말풍선·교통 안내·부팅·업데이트 같은 늦은 신호가
                // 숨김·종료 뒤 마이크를 되살리지 않습니다.
                // 부팅·업데이트는 formal_start 표시가 있을 때만 정식
                // 시작입니다.
                micSuppressed = false;
                wakeArmedThisInstance = true;
            } else if (lateSignal && root == null) {
                // 늦은 신호로 새로 만들어진 서비스는 무장하지 않습니다.
                wakeArmedThisInstance = false;
            } else if (petHidden()) {
                stopAllListeningNow();
                stopSelf();
                return START_NOT_STICKY;
            }
            if (root == null || pet == null) {
                // 딸기를 띄우지 못한 상태에서는 명령을 받지 않습니다.
                return START_NOT_STICKY;
            }
            if (overlayBlocked() || unverifiableHold) {
                // 민감 화면이나 확인할 수 없는 옆 창이 있는 동안 받은
                // 늦은 명령(알림 말풍선·앱 열기·채팅 누르기·스크롤)은
                // 실행하지 않습니다. 재시작 성질도 바뀌지 않게 합니다.
                return START_STICKY;
            }
            if (ACTION_SCROLL.equals(action)) {
                goScroll("down".equals(intent.getStringExtra(EXTRA_TEXT)));
            } else if (ACTION_TAP_CHAT.equals(action)) {
                goTapChat(intent.getStringExtra(EXTRA_TEXT));
            } else if (ACTION_SAY.equals(action)) {
                // 듣는 중에는 알림 말풍선이 들은 말을 가리지 않게 합니다.
                if (intent.getBooleanExtra("notification", false)
                        && (inlineListening || inlinePending)) {
                    return START_STICKY;
                }
                // 금융 내용이 섞인 알림은 말풍선에 띄우지 않습니다.
                if (intent.getBooleanExtra("notification", false)
                        && SensitiveGuard.isFinanceNotification("",
                                intent.getStringExtra(EXTRA_TEXT))) {
                    return START_STICKY;
                }
                say(intent.getStringExtra(EXTRA_TEXT),
                        !intent.getBooleanExtra("bubble_only", false), 7000);
            } else if (ACTION_OPEN.equals(action)) {
                String pkg = intent.getStringExtra(EXTRA_PACKAGE);
                String name = intent.getStringExtra(EXTRA_TEXT);
                if (ChatTapService.isFinanceApp(this, pkg)
                        || ChatTapService.isFinanceName(name)) {
                    // 금융 앱이 뜨기 전에 먼저 숨습니다.
                    hideForFinanceLaunch();
                    return START_STICKY;
                }
                setPetImage(R.drawable.think);
                say((name == null ? "앱" : name) + " 열어 드릴게요.", true);
                // 딸기가 통통 뛰며 가운데로 가서 앱을 엽니다.
                int w = getResources().getDisplayMetrics().widthPixels;
                int h = getResources().getDisplayMetrics().heightPixels;
                animateTo(clampX(w / 2 - sdp(WIN_W_DP) / 2), clampY(h / 2 - sdp(WIN_H_DP) / 2), 650);
                // 실제 앱 열기는 앞에 있는 음성 화면이 합니다.
                // 뒤에서 앱을 여는 제한에 걸리지 않게 하기 위해서입니다.
            }
        }
        if (!wakeEnabled() || micSuppressed || root == null || pet == null
                || petHidden() || !Settings.canDrawOverlays(this)) {
            stopWakeListening();
        } else {
            scheduleWakeRetry(800);
        }
        // 시스템이 잠깐 멈춰도 딸기가 다시 뜨게 합니다.
        // 숨기기(ACTION_STOP)와 최근 앱에서 지우기는 명시 종료라 되살아나지 않습니다.
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // 최근 앱 목록에서 지운 것은 숨김으로 기록하지 않습니다.
        // 업데이트·재실행 뒤에도 딸기가 다시 뜰 수 있게 하기 위해서입니다.
        // 최근 앱에서 지운 순간 이름 부르기와 직접 듣기를 바로 끕니다.
        wakeArmedThisInstance = false;
        // 최근 앱에서 지우는 것은 앱 종료입니다. 음성 화면이
        // 따로 떠서 듣고 있어도 마이크까지 함께 끄고 닫습니다.
        VoiceActivity.finishFromHide();
        stopAllListeningNow();
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    /** 화면이 꺼지면 마이크를 바로 끄고, 켜지면 이름 부르기를 다시 시작합니다. */
    private void registerScreenReceiver() {
        if (screenReceiver != null) return;
        screenReceiver = new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(android.content.Context context,
                                  Intent intent) {
                try { onReceiveInner(context, intent); }
                catch (Throwable t) { recordCrash(OverlayService.this, "overlay-screen", t); }
            }
            private void onReceiveInner(android.content.Context context,
                                  Intent intent) {
                if (destroyed || intent == null) return;
                if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                    // 음성 화면 마이크도 화면 꺼짐 신호에서 바로 끕니다.
                    VoiceActivity.stopMicForScreenOff();
                    touching = false;
                    moveGeneration++;
                    actionGeneration++;
                    danceGeneration++;
                    blockGeneration++;
                    moving = false;
                    dancing = false;
                    acting = false;
                    blockMoving = false;
                    handler.removeCallbacks(wakeRetry);
                    stopWakeListening();
                    cancelInlineListening();
                    // 화면이 꺼진 뒤에도 목소리가 이어지지 않게 합니다.
                    sayGeneration++;
                    CraftedVoice.stop();
                    if (tts != null) {
                        try { tts.stop(); } catch (Exception ignored) { }
                    }
                    ownTtsSpeaking = false;
                    if (bubble != null) bubble.setVisibility(View.GONE);
                } else if (Intent.ACTION_SCREEN_ON.equals(
                        intent.getAction())
                        || Intent.ACTION_USER_PRESENT.equals(
                                intent.getAction())) {
                    if (PetMotion.directionSector(facingAngleDeg) >= 5
                            && !overlayBlocked()) {
                        turnFacingToFront(moveGeneration);
                    }
                    scheduleWakeRetry(1200);
                }
            }
        };
        android.content.IntentFilter filter =
                new android.content.IntentFilter();
        filter.addAction(Intent.ACTION_SCREEN_OFF);
        filter.addAction(Intent.ACTION_SCREEN_ON);
        filter.addAction(Intent.ACTION_USER_PRESENT);
        try {
            registerReceiver(screenReceiver, filter);
        } catch (Exception ignored) {
            screenReceiver = null;
        }
    }

    @Override
    public void onDestroy() {
        try { onDestroyInner(); }
        catch (Throwable t) { recordCrash(this, "overlay-onDestroy", t); }
    }

    private void onDestroyInner() {
        wakeArmedThisInstance = false;
        micSuppressed = true;
        destroyed = true;
        // 서비스가 종료되면 음성 화면 마이크도 남기지 않습니다.
        VoiceActivity.finishFromHide();
        handler.removeCallbacks(wakeRetry);
        if (screenReceiver != null) {
            try { unregisterReceiver(screenReceiver); }
            catch (Exception ignored) { }
            screenReceiver = null;
        }
        stopTiltSensor();
        stopWakeListening();
        if (inlineRecognizer != null) {
            try { inlineRecognizer.cancel(); } catch (Exception ignored) { }
            try { inlineRecognizer.destroy(); } catch (Exception ignored) { }
            inlineRecognizer = null;
        }
        if (running == this) running = null;
        handler.removeCallbacksAndMessages(null);
        savePosition();
        if (pet != null) { pet.animate().cancel(); pet.setRotation(0f); pet.setTranslationX(0f); pet.setTranslationY(0f); pet.setScaleX(1f); pet.setScaleY(1f); }
        if (bubble != null && wm != null) {
            try {
                wm.removeView(bubble);
            } catch (Exception ignored) {
            }
        }
        if (choiceBox != null && wm != null) {
            try {
                wm.removeView(choiceBox);
            } catch (Exception ignored) {
            }
        }
        if (listenBadge != null && wm != null) {
            try {
                wm.removeView(listenBadge);
            } catch (Exception ignored) {
            }
        }
        if (root != null && wm != null) {
            try {
                wm.removeView(root);
            } catch (Exception ignored) {
            }
        }
        CraftedVoice.stop();
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }
}
