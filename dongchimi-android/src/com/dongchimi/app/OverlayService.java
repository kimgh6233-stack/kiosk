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
import java.util.HashSet;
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

    private static final long DOUBLE_TAP_MS = 320;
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

    private final String[] mutters = {"여기 있어요.", "무엇을 열어 드릴까요?", "두 번 누르면 들을게요.", "오늘도 같이 있어요.", "앱 이름을 말해 주세요.", "살랑살랑 다닐게요."};
    private final String[] tapMutters = {"헤헤, 신나요.", "살랑살랑 춤춰요.", "여기 있어요.", "두 번 누르면 들을게요.", "같이 놀아요."};
    private final String[] bonkWords = {"톡톡!", "콩!", "똑똑, 계세요?", "여기도 톡!"};

    // ───────── 밖에서 부르는 기능 ─────────

    public static boolean isRunning() {
        return running != null && !running.destroyed && running.root != null;
    }

    /** 설정 화면·듣기 창이 떠 있는 동안 딸기를 숨겨 창을 가리지 않게 한다. */
    public static void setCovered(String who, boolean on) {
        if (on) COVERS.add(who);
        else COVERS.remove(who);
        if (isRunning()) running.applyCover();
    }

    public static int[] currentPosition() {
        if (!isRunning() || running.params == null) return null;
        return new int[]{running.params.x, running.params.y};
    }

    /** 딸기가 말풍선으로 말한다. 지금 숨어 있으면 다시 나타날 때 말한다. */
    public static void sayLater(String text, boolean speak) {
        if (text == null || text.isEmpty()) return;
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
        if (ch != null) {
            s.pet.setContentDescription("딸기 · " + ch.name);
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
        try {
            buildOverlay();
            applyCover();
            scheduleWander(1800);
            scheduleMutter();
            CharacterStore.Character ch = CharacterStore.saved(this);
            say(ch == null ? "딸기가 왔어요. 두 번 누르면 들을게요." : "딸기 · " + ch.name + "가 왔어요. 두 번 누르면 들을게요.", false);
        } catch (Exception e) {
            stopSelf();
        }
    }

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
                .setContentText("딸기가 화면 위에 있어요. 누르면 설정이 열려요.")
                .setSmallIcon(R.drawable.ic_launcher)
                .setContentIntent(open)
                .addAction(new Notification.Action.Builder(null, "딸기 숨기기",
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
        pet.setContentDescription(ch == null ? "딸기" : "딸기 · " + ch.name);
        setPetImage(R.drawable.idle);
        root.addView(pet, new LinearLayout.LayoutParams(dp(PET_W_DP), dp(PET_H_DP)));

        int flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS;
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
                        restUntil = System.currentTimeMillis() + REST_AFTER_DRAG_MS;
                        savePosition();
                        breathe();
                        return true;
                    }
                    if (longPressed || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                        breathe();
                        return true;
                    }
                    long now = System.currentTimeMillis();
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
                                if (!destroyed && !touching) danceAndMutter();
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
                long next = 1600 + random.nextInt(2400);
                if (!busy() && System.currentTimeMillis() >= restUntil) {
                    next = chooseFreeAction();
                }
                scheduleWander(next);
            }
        }, delay);
    }

    /** 다음 행동을 고르고, 다음 행동까지 쉴 시간을 돌려준다. */
    private long chooseFreeAction() {
        int r = random.nextInt(100);
        if (r < 30) {
            wanderTo(randomSpot(), false);
        } else if (r < 44) {
            wanderTo(randomSpot(), true);
        } else if (r < 80) {
            comboLeft = random.nextInt(100) < 45 ? 1 + random.nextInt(2) : 0;
            goTapAppIcon();
        } else if (r < 90) {
            sitForAWhile();
        } else {
            lookAround();
        }
        return 1400 + random.nextInt(2200);
    }

    private int[] randomSpot() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int maxX = Math.max(1, dm.widthPixels - dp(PET_W_DP) - dp(12));
        int top = dp(40);
        int maxY = Math.max(top + 1, dm.heightPixels - dp(PET_H_DP) - dp(30));
        int x = dp(6) + random.nextInt(maxX);
        int y = top + random.nextInt(maxY - top);
        if (Math.abs(x - params.x) < dp(110) && Math.abs(y - params.y) < dp(90)) {
            x = clampX(dm.widthPixels - dp(PET_W_DP) - params.x);
        }
        return new int[]{x, y};
    }

    private void wanderTo(int[] spot, boolean run) {
        int dist = Math.round((float) Math.hypot(spot[0] - params.x, spot[1] - params.y) / getResources().getDisplayMetrics().density);
        long ms = run ? Math.max(650, Math.min(1500, dist * 2L + 520)) : Math.max(1400, Math.min(3400, dist * 5L + 1100));
        animateTo(spot[0], spot[1], ms, dp(run ? 30 : 15), null);
    }

    /**
     * 홈 화면 아이콘 칸(가로 4~6, 세로 5~6, 아래 독 한 줄) 중 하나로 걸어가 톡톡 친다.
     * 실제 앱은 누르지도 열지도 않는다: 딸기 창은 딸기 몸 크기만 하고, 터치를 만들어 내지 않는다.
     */
    private void goTapAppIcon() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int w = dm.widthPixels, h = dm.heightPixels;
        boolean wide = w > dp(700);
        int cols = wide ? 6 : 4;
        int rows = wide ? 5 : 6;
        int col = random.nextInt(cols);
        boolean dock = random.nextInt(100) < 22;
        int cell = w / cols;
        int iconX = col * cell + cell / 2;
        int iconY;
        if (dock) {
            iconY = Math.round(h * 0.90f);
        } else {
            int top = Math.round(h * 0.13f);
            int rowH = Math.max(dp(72), (Math.round(h * 0.80f) - top) / rows);
            iconY = top + random.nextInt(rows) * rowH + rowH / 2;
        }
        final boolean iconOnRight = iconX > w / 2 ? random.nextInt(100) < 80 : random.nextInt(100) < 20;
        int petX = iconOnRight ? iconX - dp(PET_W_DP) + dp(18) : iconX - dp(18);
        int petY = iconY - dp(PET_H_DP) + dp(40);
        animateTo(clampX(petX), clampY(petY), 0, dp(18), new Runnable() {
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

    private void sitForAWhile() {
        acting = true;
        final int my = ++actionGen;
        breatheGen++;
        final float face = facingLeft ? -1f : 1f;
        setPetImage(R.drawable.idle);
        pet.animate().scaleX(1.1f * face).scaleY(0.8f).translationY(dp(13)).rotation(0).setDuration(420).withEndAction(new Runnable() {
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
                }, 1100 + random.nextInt(1400));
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

    /** 통통 뛰며 목표 지점으로 간다. ms 가 0 이면 거리로 시간을 정한다. */
    private void animateTo(final int tx, final int ty, long ms, final int hop, final Runnable onDone) {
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
        final long start = System.currentTimeMillis();
        final int hops = Math.max(2, Math.min(7, Math.abs(tx - fx) / Math.max(1, dp(62))));
        handler.post(new Runnable() {
            @Override
            public void run() {
                if (destroyed || my != moveGen || touching) return;
                float t = Math.min(1f, (System.currentTimeMillis() - start) / (float) dur);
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
