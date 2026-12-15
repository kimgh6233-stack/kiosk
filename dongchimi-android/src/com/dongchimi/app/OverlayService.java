package com.dongchimi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.Set;

/**
 * 바탕화면과 다른 앱 위에 사는 딸기.
 * 혼자 돌아다니고, 앱 아이콘 근처에 가서 톡톡 치는 시늉만 한다(실제 앱은 열지 않는다).
 * 한 번 누르면 춤, 두 번 누르면 듣기, 꾹 누르면 설정, 끌면 옮기기.
 */
public class OverlayService extends Service {
    public static final String ACTION_OPEN = "com.dongchimi.app.OPEN";
    public static final String ACTION_SAY = "com.dongchimi.app.SAY";
    public static final String ACTION_STOP = "com.dongchimi.app.STOP";
    public static final String EXTRA_TEXT = "text";

    private static final long DOUBLE_TAP_MS = 380;   // 천천히 두 번 눌러도 알아듣게
    private static final long LONG_PRESS_MS = 550;
    private static final int PET_W_DP = 96;
    private static final int PET_H_DP = 166;
    private static final long REST_AFTER_DRAG_MS = 15000;

    private static OverlayService running;
    private static final Set<String> COVERS = new HashSet<String>();
    private static String pendingSay;
    private static boolean pendingSpeak;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Random random = new Random();
    private WindowManager wm;
    private WindowManager.LayoutParams params;
    private WindowManager.LayoutParams bubbleParams;
    private LinearLayout root;
    private ImageView pet;
    private TextView bubble;
    private TextToSpeech tts;
    private boolean ttsReady;

    private boolean destroyed, touching, moving, dancing, acting, facingLeft;
    private long restUntil;
    private int moveGen, actionGen, breatheGen, sayGen;
    private long lastTapUpAt;
    private Runnable pendingSingleTap;
    private int comboLeft;
    private Rect perch;          // 지금 올라가 있는 아이콘
    private Rect perchNext;      // 떨어지며 내려앉을 아이콘

    private final String[] mutters = {"여기 있어요.", "무엇을 열어 드릴까요?", "두 번 누르면 들을게요.", "오늘도 같이 있어요.", "앱 이름을 말해 주세요.", "살랑살랑 다닐게요."};
    private final String[] tapMutters = {"헤헤, 신나요.", "살랑살랑 춤춰요.", "여기 있어요.", "두 번 누르면 들을게요.", "같이 놀아요."};
    private final String[] bonkWords = {"톡톡!", "콩!", "똑똑, 계세요?", "여기도 톡!"};

    // ───────── 밖에서 부르는 기능 ─────────

    public static boolean isRunning() {
        return running != null && !running.destroyed && running.root != null;
    }

    /** 설정 화면·듣기 창이 떠 있는 동안 딸기를 숨겨 창을 가리지 않게 한다. */
    public static void setCovered(final String who, final boolean on) {
        if (Looper.myLooper() != Looper.getMainLooper()) {      // 창은 화면 스레드에서만 바꿀 수 있다
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    setCovered(who, on);
                }
            });
            return;
        }
        if (on) COVERS.add(who);
        else COVERS.remove(who);
        if (isRunning()) running.applyCover();
    }

    public static int[] currentPosition() {
        if (!isRunning() || running.params == null) return null;
        return new int[]{running.params.x, running.params.y};
    }

    /** 딸기가 말풍선으로 말한다. 지금 숨어 있으면 다시 나타날 때 말한다. */
    public static void sayLater(final String text, final boolean speak) {
        if (text == null || text.isEmpty()) return;
        if (Looper.myLooper() != Looper.getMainLooper()) {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    sayLater(text, speak);
                }
            });
            return;
        }
        if (isRunning() && COVERS.isEmpty()) {
            running.say(text, speak);
        } else {
            pendingSay = text;
            pendingSpeak = speak;
        }
    }

    public static void refreshCharacter() {
        if (!isRunning()) return;
        OverlayService s = running;
        s.bubble.setBackground(s.bubbleBackground());
        CharacterStore.Character ch = CharacterStore.saved(s);
        s.setPetImage(R.drawable.happy);
        s.pet.setContentDescription(ch == null ? Names.get(s) : Names.get(s) + " · " + ch.name);
        try {
            s.startForegroundWithNotification();      // 알림 글자에도 바뀐 이름을 쓴다
        } catch (Exception ignored) {
        }
    }

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ───────── 시작과 끝 ─────────

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            startForegroundWithNotification();
        } catch (Exception ignored) {
        }
        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return;
        }
        try {
            tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && tts != null) {
                        tts.setLanguage(Locale.KOREAN);
                        ttsReady = true;
                    }
                }
            });
        } catch (Exception e) {
            tts = null;
        }
        running = this;
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_running", true).apply();
        try {
            buildOverlay();
            applyCover();
            scheduleWander(1800);
            scheduleMutter();
            handler.postDelayed(updateTick, 20000);      // 켜진 뒤 20초, 그 뒤로는 한 시간마다 확인
            CharacterStore.Character ch = CharacterStore.saved(this);
            say(Names.ga(this) + " 왔어요. 두 번 누르면 들을게요.", false);
        } catch (Exception e) {
            stopSelf();
        }
    }

    /** 마지막 확인이 3시간 넘었으면 새 버전을 확인하고, 있으면 알아서 바꾼다. */
    private final Runnable updateTick = new Runnable() {
        @Override
        public void run() {
            if (destroyed) return;
            UpdateUi.tick(OverlayService.this);
            handler.postDelayed(this, 60L * 60 * 1000);
        }
    };

    private void startForegroundWithNotification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) {
            nm.createNotificationChannel(new NotificationChannel("dongchimi", "동치미", NotificationManager.IMPORTANCE_LOW));
        }
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(this, OverlayService.class).setAction(ACTION_STOP);
        Notification n = new Notification.Builder(this, "dongchimi")
                .setContentTitle("동치미")
                .setContentText(Names.ga(this) + " 화면 위에 있어요. 누르면 설정이 열려요.")
                .setSmallIcon(R.drawable.ic_stat)
                .setContentIntent(open)
                .addAction(new Notification.Action.Builder(null, Names.get(this) + " 숨기기",
                        PendingIntent.getService(this, 1, stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build())
                .setOngoing(true)
                .build();
        startForeground(1, n);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", true).apply();
                stopSelf();
                return START_NOT_STICKY;
            }
            if (root == null) return START_NOT_STICKY;
            if (ACTION_SAY.equals(action)) {
                say(intent.getStringExtra(EXTRA_TEXT), true);
            } else if (ACTION_OPEN.equals(action)) {
                String name = intent.getStringExtra(EXTRA_TEXT);
                say((name == null ? "앱" : name) + " 열어 드릴게요.", true);
            }
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        destroyed = true;
        // 사용자가 숨기거나 앱이 정상으로 닫힐 때만 여기로 온다(업데이트로 끝날 때는 오지 않음)
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_running", false).apply();
        if (running == this) running = null;
        handler.removeCallbacksAndMessages(null);
        savePosition();
        if (pet != null) pet.animate().cancel();
        if (wm != null) {
            try {
                if (bubble != null) wm.removeView(bubble);
            } catch (Exception ignored) {
            }
            try {
                if (root != null) wm.removeView(root);
            } catch (Exception ignored) {
            }
        }
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }

    // ───────── 화면 만들기 ─────────

    private void buildOverlay() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackground(null);

        bubble = new TextView(this);
        bubble.setTextColor(Color.rgb(46, 40, 36));
        bubble.setTextSize(16);
        Ui.phrase(bubble);
        bubble.setMaxWidth(dp(210));
        bubble.setPadding(dp(14), dp(9), dp(14), dp(9));
        bubble.setBackground(bubbleBackground());
        bubble.setVisibility(View.GONE);

        pet = new ImageView(this);
        pet.setBackground(null);
        pet.setScaleType(ImageView.ScaleType.FIT_CENTER);
        pet.setPivotX(dp(PET_W_DP / 2f));
        pet.setPivotY(dp(PET_H_DP - 6));
        CharacterStore.Character ch = CharacterStore.saved(this);
        pet.setContentDescription(ch == null ? Names.get(this) : Names.get(this) + " · " + ch.name);
        setPetImage(R.drawable.idle);
        root.addView(pet, new LinearLayout.LayoutParams(dp(PET_W_DP), dp(PET_H_DP)));

        int flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
        params = new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags, PixelFormat.TRANSLUCENT);
        params.gravity = Gravity.TOP | Gravity.START;
        bubbleParams = new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                PixelFormat.TRANSLUCENT);
        bubbleParams.gravity = Gravity.TOP | Gravity.START;

        DisplayMetrics dm = getResources().getDisplayMetrics();
        int x = getSharedPreferences("dongchimi_pet", MODE_PRIVATE).getInt("pet_x", -1);
        int y = getSharedPreferences("dongchimi_pet", MODE_PRIVATE).getInt("pet_y", -1);
        params.x = clampX(x < 0 ? dm.widthPixels - dp(140) : x);
        params.y = clampY(y < 0 ? dm.heightPixels - dp(320) : y);
        wm.addView(root, params);
        wm.addView(bubble, bubbleParams);
        pet.setOnTouchListener(new PetTouch());
        breathe();
    }

    private GradientDrawable bubbleBackground() {
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        g.setCornerRadius(dp(16));
        CharacterStore.Character ch = CharacterStore.saved(this);
        g.setStroke(dp(2), ch == null ? Color.rgb(240, 200, 190) : ch.color);
        return g;
    }

    void setPetImage(int res) {
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), res);
    }

    /** 가려야 할 창이 있으면 딸기와 말풍선을 숨기고 터치도 통과시킨다. */
    private void applyCover() {
        if (root == null || wm == null) return;
        boolean hide = !COVERS.isEmpty();
        root.setVisibility(hide ? View.INVISIBLE : View.VISIBLE);
        if (hide) {
            params.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            bubble.setVisibility(View.GONE);
            stopAll();
        } else {
            params.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        }
        try {
            wm.updateViewLayout(root, params);
        } catch (Exception ignored) {
        }
        if (!hide) {
            resetPose();
            breathe();
            if (pendingSay != null) {
                String t = pendingSay;
                pendingSay = null;
                say(t, pendingSpeak);
            }
        }
    }

    private boolean covered() {
        return !COVERS.isEmpty();
    }

    private class PetTouch implements View.OnTouchListener {
        private float downX, downY;
        private int startX, startY;
        private boolean moved, longPressed;
        private final Runnable longPress = new Runnable() {
            @Override
            public void run() {
                if (destroyed || moved) return;
                longPressed = true;
                pet.performHapticFeedback(0);
                Intent i = new Intent(OverlayService.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                try {
                    startActivity(i);
                } catch (Exception ignored) {
                }
            }
        };

        @Override
        public boolean onTouch(View v, MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    touching = true;
                    stopAll();
                    startX = params.x;
                    startY = params.y;
                    downX = e.getRawX();
                    downY = e.getRawY();
                    moved = false;
                    longPressed = false;
                    setPetImage(R.drawable.surprised);
                    handler.postDelayed(longPress, LONG_PRESS_MS);
                    return true;
                case MotionEvent.ACTION_MOVE: {
                    int dx = Math.round(e.getRawX() - downX);
                    int dy = Math.round(e.getRawY() - downY);
                    if (!moved && (Math.abs(dx) > dp(8) || Math.abs(dy) > dp(8))) {
                        moved = true;
                        handler.removeCallbacks(longPress);
                    }
                    if (moved && !longPressed) {
                        params.x = clampX(startX + dx);
                        params.y = clampY(startY + dy);
                        safeUpdate();
                    }
                    return true;
                }
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    touching = false;
                    handler.removeCallbacks(longPress);
                    setPetImage(R.drawable.idle);
                    if (moved) {
                        restUntil = android.os.SystemClock.uptimeMillis() + REST_AFTER_DRAG_MS;
                        snapOntoBlock();
                        savePosition();
                        breathe();
                        return true;
                    }
                    if (longPressed || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                        breathe();
                        return true;
                    }
                    long now = android.os.SystemClock.uptimeMillis();
                    if (pendingSingleTap != null && now - lastTapUpAt <= DOUBLE_TAP_MS) {
                        // 두 번 누름: 바로 듣기
                        handler.removeCallbacks(pendingSingleTap);
                        pendingSingleTap = null;
                        lastTapUpAt = 0;
                        setPetImage(R.drawable.listen);
                        Intent i = new Intent(OverlayService.this, VoiceActivity.class);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                        try {
                            startActivity(i);
                        } catch (Exception ignored) {
                        }
                    } else {
                        lastTapUpAt = now;
                        pendingSingleTap = new Runnable() {
                            @Override
                            public void run() {
                                pendingSingleTap = null;
                                lastTapUpAt = 0;
                                if (destroyed || touching) return;
                                // 아이콘을 가리고 있을 때 한 번 누르면 아이콘을 누를 수 있게 옆으로 비켜 준다
                                if (perch == null && coversIcon(params.x, params.y, null) && stepAside(true)) return;
                                if (IconScanner.blocks().isEmpty() && hopSideways()) return;   // 아이콘 자리를 모를 때는 옆으로 한 칸
                                danceAndMutter();
                            }
                        };
                        handler.postDelayed(pendingSingleTap, DOUBLE_TAP_MS);
                    }
                    return true;
                default:
                    return false;
            }
        }
    }

    /** 끌어다 놓은 곳이 아이콘 바로 위면 그 아이콘 위에 올려 앉힌다. */
    private void snapOntoBlock() {
        perch = null;
        int feet = params.y + dp(PET_H_DP);
        int cx = params.x + dp(PET_W_DP) / 2;
        for (Rect b : blocks()) {
            if (Math.abs(b.centerX() - cx) < b.width() / 2 + dp(10) && Math.abs(feet - b.top) < dp(40) && canPerch(b)) {
                int[] p = perchSpot(b);
                params.x = clampX(p[0]);
                params.y = clampY(p[1]);
                safeUpdate();
                perch = new Rect(b);
                say("여기 좋아요.", false, 1000);
                return;
            }
        }
    }

    // ───────── 위치 ─────────

    int clampX(int x) {
        return Math.max(0, Math.min(x, Math.max(0, getResources().getDisplayMetrics().widthPixels - dp(PET_W_DP))));
    }

    int clampY(int y) {
        return Math.max(0, Math.min(y, Math.max(0, getResources().getDisplayMetrics().heightPixels - dp(PET_H_DP))));
    }

    void safeUpdate() {
        if (destroyed || root == null || wm == null) return;
        try {
            wm.updateViewLayout(root, params);
        } catch (Exception ignored) {
        }
        if (bubble != null && bubble.getVisibility() == View.VISIBLE) positionBubble();
    }

    private void savePosition() {
        if (params == null) return;
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putInt("pet_x", params.x).putInt("pet_y", params.y).apply();
    }

    private void positionBubble() {
        if (bubble == null || bubbleParams == null || wm == null) return;
        bubble.measure(View.MeasureSpec.makeMeasureSpec(dp(210), View.MeasureSpec.AT_MOST), View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        int bw = bubble.getMeasuredWidth(), bh = bubble.getMeasuredHeight();
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int x = params.x + dp(PET_W_DP) / 2 - bw / 2;
        bubbleParams.x = Math.max(dp(4), Math.min(x, dm.widthPixels - bw - dp(4)));
        int y = params.y - bh - dp(2);
        if (y < dp(24)) y = params.y + dp(PET_H_DP) + dp(4);
        bubbleParams.y = y;
        try {
            wm.updateViewLayout(bubble, bubbleParams);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (params != null) {
            params.x = clampX(params.x);
            params.y = clampY(params.y);
            safeUpdate();
        }
    }

    // ───────── 말하기 ─────────

    void say(String text, boolean speak) {
        say(text, speak, 3600);
    }

    void say(String text, boolean speak, long ms) {
        if (bubble == null || text == null || text.isEmpty() || destroyed) return;
        if (covered()) {
            pendingSay = text;
            pendingSpeak = speak;
            return;
        }
        final int my = ++sayGen;
        bubble.setText(text);
        bubble.setVisibility(View.VISIBLE);
        positionBubble();
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (!destroyed && my == sayGen) bubble.setVisibility(View.GONE);
            }
        }, ms);
        if (speak && ttsReady && tts != null) {
            try {
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "dongchimi");
            } catch (Exception ignored) {
            }
        }
    }

    private void scheduleMutter() {
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (destroyed) return;
                if (!touching && !dancing && !covered() && bubble.getVisibility() != View.VISIBLE) {
                    say(mutters[random.nextInt(mutters.length)], false, 2600);
                }
                scheduleMutter();
            }
        }, 38000 + random.nextInt(22000));
    }

    // ───────── 혼자 놀기 ─────────

    private void stopAll() {
        moveGen++;
        actionGen++;
        breatheGen++;
        moving = false;
        dancing = false;
        acting = false;
        comboLeft = 0;
        if (pet != null) {
            pet.animate().cancel();
            resetPose();
        }
    }

    private void resetPose() {
        if (pet == null) return;
        pet.setRotation(0);
        pet.setTranslationX(0);
        pet.setTranslationY(0);
        pet.setScaleX(facingLeft ? -1f : 1f);
        pet.setScaleY(1f);
    }

    private boolean busy() {
        return destroyed || touching || moving || dancing || acting || covered();
    }

    private void scheduleWander(long delay) {
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (destroyed) return;
                checkPerch();
                long next = 1600 + random.nextInt(2400);
                if (!busy() && android.os.SystemClock.uptimeMillis() >= restUntil) {
                    next = chooseFreeAction();
                }
                scheduleWander(next);
            }
        }, delay);
    }

    /** 다음 행동을 고르고, 다음 행동까지 쉴 시간을 돌려준다. */
    private long chooseFreeAction() {
        List<Rect> bl = blocks();
        int r = random.nextInt(100);
        if (perch == null && coversIcon(params.x, params.y, null) && stepAside(false)) {   // 아이콘 위에 서 있으면 먼저 비킨다
            return 1600 + random.nextInt(1600);
        }
        if (perch != null) {                          // 아이콘 위에 올라가 있을 때
            if (r < 38) hopToNeighbor(bl);
            else if (r < 58) sitForAWhile(true);
            else if (r < 72) lookAround();
            else if (r < 84) danceOnPerch();
            else jumpDown(bl);
            return 1200 + random.nextInt(2000);
        }
        if (bl.isEmpty()) {
            if (r < 55) wanderTo(randomSpot(), r < 18);
            else if (r < 80) sitForAWhile(false);
            else lookAround();
            return 1400 + random.nextInt(2200);
        }
        if (r < 18) {
            wanderTo(randomSpot(), false);
        } else if (r < 26) {
            wanderTo(randomSpot(), true);
        } else if (r < 44) {
            comboLeft = random.nextInt(100) < 45 ? 1 + random.nextInt(2) : 0;
            goTapAppIcon();
        } else if (r < 64) {
            hopOnto(pickBlock(bl, true));
        } else if (r < 76) {
            pushBlock(pickBlock(bl, false));
        } else if (r < 85) {
            leanOnBlock(pickBlock(bl, false));
        } else if (r < 93) {
            sitForAWhile(false);
        } else {
            lookAround();
        }
        return 1400 + random.nextInt(2200);
    }

    // ───────── 앱 아이콘 = 블록 ─────────

    /** 홈 화면 아이콘 자리. 아이콘 읽기를 켜면 실제 자리, 꺼져 있으면 흔한 배치(가로 4~6칸)로 짐작한다. */
    private List<Rect> blocks() {
        List<Rect> real = IconScanner.blocks();
        if (!real.isEmpty()) return real;
        if (IconScanner.isConnected()) return real;   // 읽기는 켜졌는데 홈 화면이 아니면 블록 없음
        return estimatedBlocks();
    }

    private List<Rect> estimatedBlocks() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int w = dm.widthPixels, h = dm.heightPixels;
        boolean wide = w > dp(700);
        int cols = wide ? 6 : 4, rows = wide ? 5 : 6;
        int cell = w / cols;
        int top = Math.round(h * 0.13f);
        int rowH = Math.max(dp(72), (Math.round(h * 0.80f) - top) / rows);
        int bw = Math.min(cell - dp(8), dp(84));
        int bh = Math.min(rowH - dp(6), dp(90));
        List<Rect> out = new ArrayList<Rect>();
        for (int rr = 0; rr <= rows; rr++) {
            int cy = rr == rows ? Math.round(h * 0.90f) : top + rr * rowH + rowH / 2;   // 마지막 줄은 아래 독
            for (int c = 0; c < cols; c++) {
                int cx = c * cell + cell / 2;
                out.add(new Rect(cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2));
            }
        }
        return out;
    }

    /** 아이콘 위에 섰을 때 딸기 창의 위치 (발이 아이콘 윗변에 닿게). */
    private int[] perchSpot(Rect b) {
        int x = b.centerX() - dp(PET_W_DP) / 2;
        int y = b.top + dp(6) - dp(PET_H_DP) + dp(6);
        return new int[]{x, y};
    }

    /** 아이콘 옆에 설 때 딸기가 아이콘 왼쪽에 설지(true) 오른쪽에 설지. 화면 밖으로 나가는 쪽은 고르지 않는다. */
    private boolean standLeftOf(Rect b, boolean prefer) {
        int w = getResources().getDisplayMetrics().widthPixels;
        boolean leftOk = b.left - dp(PET_W_DP) + dp(10) >= 0;
        boolean rightOk = b.right - dp(10) + dp(PET_W_DP) <= w;
        if (leftOk && rightOk) return prefer;
        return leftOk;
    }

    /**
     * 아이콘 옆 어느 쪽에 설지. 다른 아이콘을 가리지 않는 쪽을 먼저 고르고,
     * 양쪽 다 가리면(칸이 촘촘한 폰) 원래대로 고른다. 이때는 노는 동안만 잠깐 겹치고 끝나면 비킨다.
     */
    private boolean pickSide(Rect b, boolean prefer, int overlap) {
        int w = getResources().getDisplayMetrics().widthPixels;
        boolean[] order = {prefer, !prefer};
        for (boolean left : order) {
            boolean fits = left ? b.left - dp(PET_W_DP) + dp(10) >= 0 : b.right - dp(10) + dp(PET_W_DP) <= w;
            if (!fits) continue;
            int[] p = besideSpot(b, left, overlap);
            if (!coversIcon(p[0], p[1], b)) return left;
        }
        return standLeftOf(b, prefer);
    }

    /** 아이콘 옆, 손끝이 아이콘 가장자리에 닿는 자리. overlap 은 겹치는 정도(dp). 발은 아이콘 칸 바닥에. */
    private int[] besideSpot(Rect b, boolean leftSide, int overlap) {
        int x = leftSide ? b.left - dp(PET_W_DP) + dp(overlap) : b.right - dp(overlap);
        int y = b.bottom - dp(PET_H_DP) + dp(4);
        return new int[]{clampX(x), clampY(y)};
    }

    private boolean canPerch(Rect b) {
        if (b == null) return false;
        int[] p = perchSpot(b);
        if (p[1] < dp(24) || p[0] < 0 || p[0] + dp(PET_W_DP) > getResources().getDisplayMetrics().widthPixels) return false;
        return !coversIcon(p[0], p[1], b);           // 위 칸 아이콘이나 이름을 가리면 올라가지 않는다
    }

    // ───────── 아이콘 가리지 않기 ─────────

    /** 캐릭터가 실제로 보이는 부분(투명한 가장자리는 뺌). */
    private Rect petRect(int x, int y) {
        return new Rect(x + dp(14), y + dp(24), x + dp(PET_W_DP) - dp(14), y + dp(PET_H_DP) - dp(6));
    }

    /** 아이콘과 그 아래 이름 글자까지. */
    private Rect withLabel(Rect b) {
        return new Rect(b.left, b.top, b.right, b.bottom + dp(22));
    }

    /** (x, y)에 서면 아이콘이나 이름을 가리는지. except 아이콘(올라앉은 아이콘)은 빼고 본다. */
    private boolean coversIcon(int x, int y, Rect except) {
        Rect me = petRect(x, y);
        for (Rect b : IconScanner.blocks()) {          // 짐작한 자리가 아니라 실제로 읽은 아이콘만 본다
            if (except != null && b.equals(except)) continue;
            Rect c = withLabel(b);
            Rect hit = new Rect();
            // 옆에서 기대거나 미는 정도(가장자리 살짝)는 가린 것으로 보지 않는다
            if (hit.setIntersect(me, c) && hit.width() > dp(12) && hit.height() > dp(12)) return true;
        }
        return false;
    }

    /** 지금 자리에서 가장 가까운, 아무 아이콘도 가리지 않는 자리. 없으면 null. */
    private int[] freeSpotNear() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int step = dp(24);
        int best = Integer.MAX_VALUE;
        int[] out = null;
        int maxX = Math.max(0, dm.widthPixels - dp(PET_W_DP));
        int maxY = Math.max(0, dm.heightPixels - dp(PET_H_DP));
        for (int y = dp(24); y <= maxY; y += step) {
            for (int x = 0; x <= maxX; x += step) {
                int d = Math.abs(x - params.x) + Math.abs(y - params.y);
                if (d >= best || coversIcon(x, y, null)) continue;
                best = d;
                out = new int[]{x, y};
            }
        }
        return out;
    }

    /** 아이콘 자리를 모를 때: 넓은 쪽으로 한 칸(캐릭터 폭 + 여유) 비킨다. */
    private boolean hopSideways() {
        int w = getResources().getDisplayMetrics().widthPixels;
        int shift = dp(PET_W_DP + 24);
        boolean toLeft = params.x + dp(PET_W_DP) / 2 > w / 2;
        int tx = clampX(params.x + (toLeft ? -shift : shift));
        if (Math.abs(tx - params.x) < dp(40)) return false;
        perch = null;
        stopAll();
        say("비켜 드릴게요.", false, 1000);
        facingLeft = toLeft;
        animateTo(tx, params.y, 0, dp(30), 1, new Runnable() {
            @Override
            public void run() {
                savePosition();
                breathe();
            }
        });
        return true;
    }

    /** 아이콘을 가리지 않는 가까운 자리로 폴짝 비킨다. 비킬 자리가 없으면 false. */
    private boolean stepAside(final boolean tellUser) {
        final int[] to = freeSpotNear();
        if (to == null) return false;
        perch = null;
        stopAll();
        if (tellUser) say("비켜 드릴게요.", false, 1000);
        facingLeft = to[0] < params.x;
        animateTo(to[0], to[1], 0, dp(30), 1, new Runnable() {
            @Override
            public void run() {
                savePosition();
                breathe();
            }
        });
        return true;
    }

    private Rect pickBlock(List<Rect> bl, boolean forPerch) {
        if (bl.isEmpty()) return null;
        for (int tries = 0; tries < 8; tries++) {
            Rect b = bl.get(random.nextInt(bl.size()));
            if (!forPerch || canPerch(b)) return b;
        }
        return null;
    }

    /** 아이콘 위로 폴짝 뛰어올라 앉는다. */
    private void hopOnto(final Rect b) {
        if (b == null || !canPerch(b)) {
            wanderTo(randomSpot(), false);
            return;
        }
        int[] p = perchSpot(b);
        int arc = dp(46) + Math.max(0, params.y - p[1]) / 5;
        animateTo(p[0], p[1], 0, arc, 1, new Runnable() {
            @Override
            public void run() {
                perch = new Rect(b);
                if (random.nextInt(100) < 40) say(random.nextBoolean() ? "여기 앉을래요." : "폴짝!", false, 1200);
                sitForAWhile(true);
            }
        });
    }

    /** 앉아 있는 아이콘 옆이나 위아래 아이콘으로 건너뛴다. */
    private void hopToNeighbor(List<Rect> bl) {
        if (perch == null) return;
        Rect best = null;
        double bestScore = 0;
        for (Rect b : bl) {
            if (Math.abs(b.centerX() - perch.centerX()) < dp(8) && Math.abs(b.centerY() - perch.centerY()) < dp(8)) continue;
            if (!canPerch(b)) continue;
            double d = Math.hypot(b.centerX() - perch.centerX(), (b.centerY() - perch.centerY()) * 1.4);
            if (d > dp(260)) continue;
            double score = d + random.nextInt(dp(90));
            if (best == null || score < bestScore) {
                best = b;
                bestScore = score;
            }
        }
        if (best == null) {
            jumpDown(bl);
            return;
        }
        final Rect target = best;
        perch = null;
        int[] p = perchSpot(target);
        animateTo(p[0], p[1], 520 + random.nextInt(260), dp(52), 1, new Runnable() {
            @Override
            public void run() {
                perch = new Rect(target);
                if (random.nextInt(100) < 25) say("다음 칸!", false, 900);
                breathe();
            }
        });
    }

    /** 아이콘에서 뛰어내린다. 아래에 다른 아이콘이 있으면 그 위로, 없으면 바닥 쪽으로. */
    private void jumpDown(List<Rect> bl) {
        perch = null;
        int[] spot = landingBelow(bl);
        animateTo(spot[0], spot[1], 0, dp(36), 1, new Runnable() {
            @Override
            public void run() {
                if (perchNext != null) perch = perchNext;   // 아래 아이콘에 내려앉았으면 거기 올라간 것으로
                perchNext = null;
                breathe();
            }
        });
    }

    private int[] landingBelow(List<Rect> bl) {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int feet = params.y + dp(PET_H_DP);
        int cx = params.x + dp(PET_W_DP) / 2;
        Rect under = null;
        for (Rect b : bl) {
            if (b.top > feet - dp(10) && Math.abs(b.centerX() - cx) < b.width() && canPerch(b)) {
                if (under == null || b.top < under.top) under = b;
            }
        }
        if (under != null) {
            perchNext = new Rect(under);
            return perchSpot(under);
        }
        perchNext = null;
        return new int[]{clampX(params.x + (random.nextBoolean() ? 1 : -1) * dp(30)), clampY(dm.heightPixels - dp(PET_H_DP) - dp(40))};
    }

    /** 올라가 있던 아이콘이 사라지면(페이지를 넘기거나 다른 앱을 열면) 떨어진다. */
    private void checkPerch() {
        if (perch == null || busy()) return;
        if (!IconScanner.isConnected()) return;          // 짐작한 자리는 사라질 일이 없다
        List<Rect> bl = IconScanner.blocks();
        for (Rect b : bl) {
            if (Math.abs(b.centerX() - perch.centerX()) < dp(14) && Math.abs(b.top - perch.top) < dp(14)) return;
        }
        perch = null;
        stopAll();
        setPetImage(R.drawable.surprised);
        say("어이쿠!", false, 1100);
        final int[] spot = landingBelow(bl);
        animateTo(spot[0], spot[1], 520, 0, 1, new Runnable() {
            @Override
            public void run() {
                if (perchNext != null) perch = perchNext;
                perchNext = null;
                breathe();
            }
        });
    }

    /** 아이콘 옆에서 밀어 본다. 실제 아이콘은 움직이지 않는다. */
    private void pushBlock(final Rect b) {
        if (b == null) return;
        perch = null;
        final boolean fromLeft = pickSide(b, b.centerX() > params.x + dp(PET_W_DP) / 2, 10);
        int[] p = besideSpot(b, fromLeft, 10);
        animateTo(p[0], p[1], 0, dp(16), 0, new Runnable() {
            @Override
            public void run() {
                shove(fromLeft, 3);
            }
        });
    }

    private void shove(final boolean right, final int left) {
        if (busy() && !acting) return;
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        facingLeft = !right;
        final float face = facingLeft ? -1f : 1f;
        setPetImage(R.drawable.think);
        if (left == 3) say("영차!", false, 1000);
        pet.animate().rotation(right ? 11 : -11).translationX(dp(right ? 6 : -6)).scaleX(1.04f * face).scaleY(0.96f).setDuration(220)
                .withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        if (my != actionGen) return;
                        pet.animate().rotation(right ? 4 : -4).translationX(0).scaleX(face).scaleY(1f).setDuration(200).withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                if (my != actionGen) return;
                                if (left > 1) {
                                    acting = false;
                                    shove(right, left - 1);
                                    return;
                                }
                                acting = false;
                                resetPose();
                                setPetImage(R.drawable.sad);
                                say(random.nextBoolean() ? "꿈쩍도 안 해요." : "너무 무거워요.", false, 1500);
                                handler.postDelayed(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (my == actionGen && !busy()) {
                                            setPetImage(R.drawable.idle);
                                            breathe();
                                        }
                                    }
                                }, 1200);
                            }
                        }).start();
                    }
                }).start();
    }

    /** 아이콘에 등을 기대고 앉아 쉰다. */
    private void leanOnBlock(final Rect b) {
        if (b == null) return;
        perch = null;
        final boolean blockOnRight = pickSide(b, random.nextBoolean(), 16);
        int[] p = besideSpot(b, blockOnRight, 16);
        animateTo(p[0], p[1], 0, dp(14), 0, new Runnable() {
            @Override
            public void run() {
                facingLeft = blockOnRight;          // 아이콘 반대쪽을 보며 기댄다
                pet.setRotation(blockOnRight ? 6 : -6);
                sitForAWhile(false);
            }
        });
    }

    private void danceOnPerch() {
        setPetImage(R.drawable.happy);
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        final float face = facingLeft ? -1f : 1f;
        pet.animate().translationY(-dp(16)).scaleY(1.05f).setDuration(180).withEndAction(new Runnable() {
            @Override
            public void run() {
                pet.animate().translationY(0).scaleY(0.94f).scaleX(1.05f * face).setDuration(160).withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        pet.animate().scaleY(1f).scaleX(face).setDuration(140).withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                if (my != actionGen) return;
                                acting = false;
                                setPetImage(R.drawable.idle);
                                breathe();
                            }
                        }).start();
                    }
                }).start();
            }
        }).start();
    }

    private int[] randomSpot() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int maxX = Math.max(1, dm.widthPixels - dp(PET_W_DP) - dp(12));
        int top = dp(40);
        int maxY = Math.max(top + 1, dm.heightPixels - dp(PET_H_DP) - dp(30));
        int x = 0, y = 0;
        for (int tries = 0; tries < 12; tries++) {     // 아이콘을 가리지 않는 빈자리를 먼저 찾는다
            x = dp(6) + random.nextInt(maxX);
            y = top + random.nextInt(maxY - top);
            if (Math.abs(x - params.x) < dp(110) && Math.abs(y - params.y) < dp(90)) {
                x = clampX(dm.widthPixels - dp(PET_W_DP) - params.x);
            }
            if (!coversIcon(x, y, null)) break;
        }
        return new int[]{x, y};
    }

    private void wanderTo(int[] spot, boolean run) {
        perch = null;
        int dist = Math.round((float) Math.hypot(spot[0] - params.x, spot[1] - params.y) / getResources().getDisplayMetrics().density);
        long ms = run ? Math.max(650, Math.min(1500, dist * 2L + 520)) : Math.max(1400, Math.min(3400, dist * 5L + 1100));
        animateTo(spot[0], spot[1], ms, dp(run ? 30 : 15), 0, null);
    }

    /**
     * 아이콘 옆으로 걸어가 톡톡 친다.
     * 실제 앱은 누르지도 열지도 않는다: 딸기 창은 딸기 몸 크기만 하고, 터치를 만들어 내지 않는다.
     */
    private void goTapAppIcon() {
        perch = null;
        Rect b = pickBlock(blocks(), false);
        if (b == null) {
            wanderTo(randomSpot(), false);
            return;
        }
        final boolean iconOnRight = pickSide(b, random.nextInt(100) < 50, 6);
        int[] p = besideSpot(b, iconOnRight, 6);
        animateTo(p[0], p[1], 0, dp(18), 0, new Runnable() {
            @Override
            public void run() {
                tapPlay(iconOnRight);
            }
        });
    }

    private void tapPlay(final boolean right) {
        if (destroyed || touching || covered()) return;
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        setPetImage(R.drawable.happy);
        if (random.nextInt(100) < 45) say(bonkWords[random.nextInt(bonkWords.length)], false, 900);
        final float face = facingLeft ? -1f : 1f;
        final float lean = right ? 13f : -13f;
        final float push = dp(right ? 13 : -13);
        final boolean headBonk = random.nextInt(100) < 35;
        pet.animate().rotation(lean * (headBonk ? 1.4f : 1f)).translationX(push).translationY(-dp(7)).scaleX(1.05f * face).scaleY(0.95f).setDuration(150)
                .withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        if (my != actionGen) return;
                        pet.animate().rotation(lean * 0.35f).translationX(push * 0.35f).translationY(0).scaleX(face).scaleY(1f).setDuration(130)
                                .withEndAction(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (my != actionGen) return;
                                        pet.animate().rotation(lean).translationX(push).translationY(-dp(9)).scaleX(1.06f * face).scaleY(0.94f).setDuration(150)
                                                .withEndAction(new Runnable() {
                                                    @Override
                                                    public void run() {
                                                        if (my != actionGen) return;
                                                        pet.animate().rotation(0).translationX(0).translationY(0).scaleX(face).scaleY(1f).setDuration(260)
                                                                .withEndAction(new Runnable() {
                                                                    @Override
                                                                    public void run() {
                                                                        if (my != actionGen) return;
                                                                        acting = false;
                                                                        setPetImage(R.drawable.idle);
                                                                        if (comboLeft > 0 && !busy()) {
                                                                            comboLeft--;
                                                                            handler.postDelayed(new Runnable() {
                                                                                @Override
                                                                                public void run() {
                                                                                    if (!busy()) goTapAppIcon();
                                                                                }
                                                                            }, 350 + random.nextInt(500));
                                                                        } else {
                                                                            breathe();
                                                                        }
                                                                    }
                                                                }).start();
                                                    }
                                                }).start();
                                    }
                                }).start();
                    }
                }).start();
    }

    private void sitForAWhile(final boolean perched) {
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        final float face = facingLeft ? -1f : 1f;
        setPetImage(R.drawable.idle);
        // 아이콘 위에서는 살짝만 앉아 아이콘 속으로 파묻히지 않게
        pet.animate().scaleX((perched ? 1.05f : 1.1f) * face).scaleY(perched ? 0.9f : 0.8f).translationY(dp(perched ? 3 : 13)).setDuration(420).withEndAction(new Runnable() {
            @Override
            public void run() {
                handler.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (destroyed || my != actionGen || touching) return;
                        pet.animate().scaleX(0.96f * face).scaleY(1.06f).translationY(-dp(8)).setDuration(300).withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                pet.animate().scaleX(face).scaleY(1f).translationY(0).setDuration(220).withEndAction(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (my != actionGen) return;
                                        acting = false;
                                        breathe();
                                    }
                                }).start();
                            }
                        }).start();
                    }
                }, perched ? 2600 + random.nextInt(4000) : 1100 + random.nextInt(1400));
            }
        }).start();
    }

    private void lookAround() {
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        final float face = facingLeft ? -1f : 1f;
        setPetImage(random.nextBoolean() ? R.drawable.listen : R.drawable.think);
        pet.animate().rotation(-7).translationX(-dp(8)).scaleX(0.98f * face).scaleY(0.97f).setDuration(300).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (my != actionGen) return;
                pet.animate().rotation(7).translationX(dp(8)).setDuration(420).withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        if (my != actionGen) return;
                        pet.animate().rotation(0).translationX(0).scaleX(face).scaleY(1f).setDuration(300).withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                if (my != actionGen) return;
                                acting = false;
                                setPetImage(R.drawable.idle);
                                breathe();
                            }
                        }).start();
                    }
                }).start();
            }
        }).start();
    }

    void danceAndMutter() {
        stopAll();
        dancing = true;
        final int my = ++actionGen;
        final float face = facingLeft ? -1f : 1f;
        setPetImage(R.drawable.happy);
        say(tapMutters[random.nextInt(tapMutters.length)], false, 2600);
        final float[][] steps = {{-12, -22, -6, 1.07f, 0.94f, 170}, {12, 0, 6, 0.95f, 1.07f, 190}, {-10, -19, -5, 1.06f, 0.95f, 170},
                {8, 0, 4, 0.97f, 1.05f, 180}, {0, 0, 0, 1f, 1f, 240}};
        danceStep(steps, 0, my, face);
    }

    private void danceStep(final float[][] steps, final int i, final int my, final float face) {
        if (my != actionGen || destroyed) return;
        if (i >= steps.length) {
            dancing = false;
            if (!touching) {
                setPetImage(R.drawable.idle);
                breathe();
            }
            return;
        }
        float[] s = steps[i];
        pet.animate().rotation(s[0]).translationY(dp(s[1])).translationX(dp(s[2])).scaleX(s[3] * face).scaleY(s[4]).setDuration((long) s[5])
                .withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        danceStep(steps, i + 1, my, face);
                    }
                }).start();
    }

    private void breathe() {
        if (pet == null || busy()) return;
        final int my = ++breatheGen;
        final float face = facingLeft ? -1f : 1f;
        pet.animate().scaleX(1.025f * face).scaleY(0.982f).translationY(-dp(2)).rotation(0.8f).setDuration(1500).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (my != breatheGen || busy()) return;
                pet.animate().scaleX(face).scaleY(1f).translationY(0).rotation(-0.8f).setDuration(1500).withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        if (my == breatheGen) breathe();
                    }
                }).start();
            }
        }).start();
    }

    /**
     * 통통 뛰며 목표 지점으로 간다. ms 가 0 이면 거리로 시간을 정한다.
     * hopsWanted 가 1 이면 한 번에 크게 뛰어오르는 점프(아이콘 위로 오를 때), 0 이면 거리만큼 여러 번 통통.
     */
    private void animateTo(final int tx, final int ty, long ms, final int hop, final int hopsWanted, final Runnable onDone) {
        final int fx = params.x, fy = params.y;
        if (ms <= 0) {
            int dist = Math.round((float) Math.hypot(tx - fx, ty - fy) / getResources().getDisplayMetrics().density);
            ms = Math.max(700, Math.min(2600, dist * 4L + 600));
        }
        final long dur = ms;
        final int my = ++moveGen;
        breatheGen++;
        pet.animate().cancel();
        moving = true;
        boolean side = Math.abs(tx - fx) > Math.abs(ty - fy) * 0.55f;
        boolean up = !side && ty < fy - dp(24);
        if (tx < fx - dp(6)) facingLeft = true;
        else if (tx > fx + dp(6)) facingLeft = false;
        setPetImage(side ? (tx < fx ? R.drawable.side_left : R.drawable.side_right) : (up ? R.drawable.back : R.drawable.idle));
        final boolean turnedImage = side || up;
        final long start = android.os.SystemClock.uptimeMillis();
        final int hops = hopsWanted > 0 ? hopsWanted : Math.max(2, Math.min(7, Math.abs(tx - fx) / Math.max(1, dp(62))));
        handler.post(new Runnable() {
            @Override
            public void run() {
                if (destroyed || my != moveGen || touching) return;
                float t = Math.min(1f, (android.os.SystemClock.uptimeMillis() - start) / (float) dur);
                float e = t < 0.5f ? 2f * t * t : 1f - (float) Math.pow(-2f * t + 2f, 2) / 2f;
                double phase = (hops * t) % 1f;
                double lift = Math.pow(Math.sin(phase * Math.PI), 0.82);
                params.x = clampX(Math.round(fx + (tx - fx) * e));
                params.y = clampY(Math.round(fy + (ty - fy) * e - (float) lift * hop));
                float face = turnedImage ? 1f : (facingLeft ? -1f : 1f);
                double a = phase * Math.PI * 2;
                float cos = (float) Math.cos(a);
                pet.setScaleX(face * (1f + 0.062f * cos));
                pet.setScaleY(1f - 0.075f * cos);
                pet.setRotation((float) Math.sin(a) * 4.6f);
                pet.setTranslationX((float) Math.sin(a) * dp(2));
                safeUpdate();
                if (t < 1f) {
                    handler.postDelayed(this, 16);
                    return;
                }
                moving = false;
                savePosition();
                pet.animate().rotation(0).translationX(0).translationY(0).scaleX((facingLeft ? -1f : 1f) * 1.08f).scaleY(0.9f).setDuration(110)
                        .withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                pet.animate().scaleX(facingLeft ? -1f : 1f).scaleY(1f).setDuration(190).withEndAction(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (destroyed || touching || dancing || my != moveGen) return;
                                        setPetImage(R.drawable.idle);
                                        if (onDone != null) onDone.run();
                                        else breathe();
                                    }
                                }).start();
                            }
                        }).start();
            }
        });
    }
}
