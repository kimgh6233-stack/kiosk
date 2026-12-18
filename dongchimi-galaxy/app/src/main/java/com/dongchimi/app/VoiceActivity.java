package com.dongchimi.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.provider.Settings;
import android.net.Uri;
import java.util.Locale;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;

/** 딸기를 두 번 누르면 바로 듣습니다. 앱 열기는 확인 없이 바로 실행합니다. */
public class VoiceActivity extends Activity {

    private TextView status;
    private ImageView pet;
    private Button retryButton;
    private Button closeButton;
    private Button micSettingsButton;
    private EditText textInput;
    private Button textSubmitButton;
    private LinearLayout quickRow;
    private TextView heardView;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingSpeech = null;
    private boolean aliveAnimating = false;
    private int aliveStep = 0;
    private SpeechRecognizer recognizer;
    private boolean listening = false;
    private boolean handled = false;
    private int missCount = 0;
    private int busyRetryCount = 0;
    private int listenToken = 0;
    private boolean retryShown = false;
    // 4.92: 텍스트로 연 카드는 다시 앞에 와도 설정·다시 말하기로
    // 바뀌지 않고 입력 카드로 남습니다.
    private boolean textMode = false;
    private boolean foreground = false;
    private boolean resumeListening = false;
    // 사용자가 직접 음성 화면을 연 경우에만 처음 한 번 듣기를 시작합니다.
    // 다른 앱으로 나갔다가 돌아온 것만으로는 마이크가 다시 켜지지 않습니다.
    private boolean explicitListenArmed = false;
    private long explicitListenArmedAt = 0L;
    private boolean wentToMicSettings = false;
    private long micPermissionRequestedAt = 0L;
    private long wentToMicSettingsAt = 0L;
    private boolean micGuideSpoken = false;
    // 음성 화면을 다시 열어도 마이크 안내 목소리를 반복하지
    // 않게, 마지막 안내 시각을 화면 인스턴스와 상관없이 둡니다.
    private static long lastMicGuideSpokenAt = 0L;
    private android.content.BroadcastReceiver screenOffReceiver;
    private static final int REQ_MIC = 21;
    private static VoiceActivity runningVoice;

    /**
     * 마이크 끄기는 게시된 약속 뒤로 미루지 않습니다. 메인 스레드에서
     * 온 숨김·금융 신호는 그 자리에서 인식기를 취소·파괴합니다.
     * 화면 닫기만 게시해, 접근성 검사 도중에 화면이 닫히지 않게 합니다.
     */
    private static void stopMicNow(VoiceActivity v) {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            v.explicitListenArmed = false;
            v.stopRecognizerNow();
            v.stopAlive();
        } else {
            v.handler.post(() -> {
                v.explicitListenArmed = false;
                v.stopRecognizerNow();
                v.stopAlive();
            });
        }
    }

    /** 숨기기가 정해지면 듣는 중 음성 화면을 바로 닫습니다. */
    public static void finishFromHide() {
        VoiceActivity v = runningVoice;
        if (v == null) return;
        stopMicNow(v);
        v.handler.post(() -> {
            if (!v.isFinishing()) v.finish();
        });
    }

    /**
     * 금융·결제·비밀번호 화면이 옆 창에 뜨는 순간 음성 화면
     * 마이크를 바로 끕니다. 살아 있음 검사의 다음 차례(최대
     * 1.25초 뒤)를 기다리지 않습니다. 명령을 이미 받아 실행
     * 중인 경우(handled)는 마이크가 이미 꺼져 있으므로, 사용자가
     * 시킨 앱 열기까지 취소하지 않게 화면은 닫지 않습니다.
     */
    public static void finishFromSensitive() {
        VoiceActivity v = runningVoice;
        if (v == null) return;
        stopMicNow(v);
        v.handler.post(() -> {
            if (!v.handled && !v.isFinishing()) v.finish();
        });
    }

    /**
     * 확인할 수 없는 창이 옆에 뜬 순간 음성 화면 마이크를 바로
     * 끕니다. 화면은 닫지 않고 다시 말하기 버튼을 보여 주며,
     * 돌아와도 저절로 다시 켜지지 않습니다.
     */
    public static void stopMicForUnverifiableWindow() {
        VoiceActivity v = runningVoice;
        if (v == null) return;
        stopMicNow(v);
        v.handler.post(() -> {
            if (!v.handled && !v.isFinishing()) {
                v.showRetry("다시 말하려면 아래 버튼을 눌러 주세요.");
            }
        });
    }

    /** 화면이 꺼진 순간 음성 화면 마이크를 바로 끕니다. */
    public static void stopMicForScreenOff() {
        VoiceActivity v = runningVoice;
        if (v == null) return;
        stopMicNow(v);
    }

    private boolean petHidden() {
        return getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("pet_hidden", false);
    }
    private String pendingCallWho;
    private final Handler handler = new Handler(Looper.getMainLooper()) {
        @Override public void dispatchMessage(android.os.Message msg) {
            try { super.dispatchMessage(msg); }
            catch (Throwable t) {
                OverlayService.recordCrash(VoiceActivity.this, "voice-handler", t);
            }
        }
    };

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try { onCreateInner(savedInstanceState); }
        catch (Throwable t) {
            OverlayService.recordCrash(this, "voice-onCreate", t);
            try {
                Toast.makeText(this, "음성 화면을 열지 못했어요. 이유: "
                        + t.getClass().getSimpleName(), Toast.LENGTH_LONG).show();
            } catch (Throwable ignored) { }
            finish();
        }
    }

    private void onCreateInner(Bundle savedInstanceState) {
        runningVoice = this;
        // 오버레이가 떠 있지 않아도 화면 꺼짐·잠금에서 음성 화면
        // 마이크가 바로 꺼지게, 이 화면이 직접 신호를 받습니다.
        // 화면이 다시 켜지거나 잠금이 풀려도 저절로 다시 켜지지
        // 않고 다시 말하기 버튼을 눌러야 듣습니다.
        screenOffReceiver = new android.content.BroadcastReceiver() {
            @Override public void onReceive(
                    android.content.Context context, Intent intent) {
                if (intent != null && Intent.ACTION_SCREEN_OFF
                        .equals(intent.getAction())) {
                    explicitListenArmed = false;
                    stopRecognizerNow();
                    stopAlive();
                }
            }
        };
        try {
            registerReceiver(screenOffReceiver,
                    new android.content.IntentFilter(
                            Intent.ACTION_SCREEN_OFF));
        } catch (Exception ignored) {
            screenOffReceiver = null;
        }
        // 숨긴 뒤 늦게 온 음성 화면 요청은 닫습니다.
        if (petHidden()) {
            finish();
            return;
        }
        // 금융·결제·비밀번호 화면에서는 음성 창도 열지 않습니다.
        if (ChatTapService.isSensitiveScreen()) {
            finish();
            return;
        }
        // 음성 창이 떠 있는 동안 오버레이 딸기와 말풍선은 숨깁니다. 겹쳐 보이지 않게요.
        OverlayService.setForegroundHidden(true, "voice");
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(12), dp(12), dp(12), dp(16));
        // 4.91: 뒤 시작 화면 글자가 비쳐 겹치지 않게 어둡게 가립니다.
        root.setBackgroundColor(Color.argb(178, 18, 24, 34));
        root.setOnClickListener(v -> finish());

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(10), dp(8), dp(12), dp(8));
        CharacterStore.Character character = CharacterStore.saved(this);
        // 뒤 글자와 겹쳐 보이지 않게 카드 배경을 또렷하게 깝니다.
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.rgb(255, 250, 244));
        cardBg.setCornerRadius(dp(24));
        cardBg.setStroke(dp(2), Color.rgb(238, 180, 165));
        card.setBackground(cardBg);
        card.setElevation(0f);
        card.setOutlineProvider(null);
        card.setOnClickListener(v -> { });

        pet = new ImageView(this);
        CharacterStore.applyCharacter(pet, character, R.drawable.listen);
        pet.setContentDescription(character == null
                ? NameStore.name(this) : NameStore.name(this) + " · " + character.name);
        card.addView(pet, new LinearLayout.LayoutParams(dp(40), dp(64)));

        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding(dp(14), 0, 0, 0);
        status = new TextView(this);
        status.setTextIsSelectable(false);
        status.setLongClickable(false);
        status.setText("듣고 있어요. 말해 주세요.");
        status.setTextSize(16);
        status.setTextColor(Color.rgb(60, 40, 35));
        status.setBackground(null);
        texts.addView(status);
        heardView = new TextView(this);
        heardView.setTextIsSelectable(false);
        heardView.setLongClickable(false);
        heardView.setTextSize(15);
        heardView.setTextColor(Color.rgb(200, 90, 80));
        heardView.setPadding(0, dp(6), 0, 0);
        heardView.setVisibility(View.GONE);
        texts.addView(heardView);
        retryButton = bigButton("다시 말하기", v -> {
            // 합성 터치가 닿아도 마이크를 켜지 않습니다.
            if (OverlayService.syntheticTapActive()) return;
            missCount = 0;
            busyRetryCount = 0;
            startListening();
        });
        closeButton = bigButton("✕ 닫기", v -> finish());
        retryButton.setVisibility(View.GONE);
        closeButton.setVisibility(View.GONE);
        micSettingsButton = bigButton("마이크 켜는 화면으로 가기", v -> {
            wentToMicSettings = true;
            wentToMicSettingsAt = System.currentTimeMillis();
            try {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getPackageName()));
                startActivity(i);
            } catch (Exception ignored) { }
        });
        micSettingsButton.setVisibility(View.GONE);
        textInput = new EditText(this);
        textInput.setHint("여기에 써서 말해 주세요");
        textInput.setTextSize(17);
        textInput.setMinHeight(dp(52));
        textInput.setPadding(dp(14), dp(8), dp(14), dp(8));
        GradientDrawable inputBg = new GradientDrawable();
        inputBg.setColor(Color.WHITE);
        inputBg.setCornerRadius(dp(26));
        inputBg.setStroke(dp(1), Color.rgb(190, 205, 190));
        textInput.setBackground(inputBg);
        textInput.setSingleLine(true);
        textInput.setFocusable(true);
        textInput.setFocusableInTouchMode(true);
        textInput.setInputType(android.text.InputType.TYPE_CLASS_TEXT
                | android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        textInput.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEND);
        textInput.setVisibility(View.GONE);
        // 4.90: 아이폰과 같은 빠른 버튼을 입력창 바로 위에 둡니다.
        quickRow = new LinearLayout(this);
        quickRow.setOrientation(LinearLayout.HORIZONTAL);
        quickRow.setGravity(Gravity.CENTER);
        String[] quickLabels = {"교통", "날씨", "5분 타이머", "검색", "도움말"};
        for (String label : quickLabels) {
            Button q = new Button(this);
            q.setText(label);
            q.setAllCaps(false);
            q.setLongClickable(false);
            q.setTextSize(12);
            q.setTextColor(Color.WHITE);
            GradientDrawable qbg = new GradientDrawable();
            qbg.setColor(Color.rgb(24, 38, 64));
            qbg.setCornerRadius(dp(24));
            q.setBackground(qbg);
            q.setMinHeight(dp(40));
            q.setPadding(dp(8), 0, dp(8), 0);
            LinearLayout.LayoutParams qlp = new LinearLayout.LayoutParams(
                    0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
            qlp.setMargins(dp(2), dp(8), dp(2), dp(8));
            q.setLayoutParams(qlp);
            q.setOnClickListener(v -> {
                if (OverlayService.syntheticTapActive()) return;
                java.util.ArrayList<String> list = new java.util.ArrayList<>();
                list.add(label);
                handled = false;
                retryShown = false;
                quickRow.setVisibility(View.GONE);
                textInput.setVisibility(View.GONE);
                textSubmitButton.setVisibility(View.GONE);
                handleHeard(list);
            });
            quickRow.addView(q);
        }
        quickRow.setVisibility(View.GONE);
        texts.addView(quickRow);
        texts.addView(textInput);
        textSubmitButton = bigButton("보내기", v -> {
            // 합성 터치가 닿아도 명령을 실행하지 않습니다.
            if (OverlayService.syntheticTapActive()) return;
            String typed = textInput.getText().toString().trim();
            textInput.setText("");
            if (typed.isEmpty()) return;
            java.util.ArrayList<String> list = new java.util.ArrayList<>();
            list.add(typed);
            handled = false;
            retryShown = false;
            if (quickRow != null) quickRow.setVisibility(View.GONE);
            textInput.setVisibility(View.GONE);
            textSubmitButton.setVisibility(View.GONE);
            handleHeard(list);
        });
        textSubmitButton.setVisibility(View.GONE);
        // 4.91: 큰 버튼을 세로로 쌓지 않고 한 줄로 줄여 키보드에 덮이지 않게 합니다.
        LinearLayout actionRow = new LinearLayout(this);
        actionRow.setOrientation(LinearLayout.HORIZONTAL);
        actionRow.setGravity(Gravity.CENTER);
        for (Button action : new Button[]{textSubmitButton, retryButton, closeButton}) {
            action.setTextSize(15);
            action.setMinHeight(dp(48));
            LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(
                    0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
            alp.setMargins(dp(2), dp(8), dp(2), 0);
            action.setLayoutParams(alp);
            actionRow.addView(action);
        }
        texts.addView(actionRow);
        texts.addView(micSettingsButton);
        card.addView(texts, new LinearLayout.LayoutParams(
                0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        int screenW = getResources().getDisplayMetrics().widthPixels;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                Math.max(dp(120), Math.min(screenW - dp(24), dp(560))),
                LinearLayout.LayoutParams.WRAP_CONTENT);
        root.addView(card, lp);
        setContentView(root);

        // 기기 TTS 기계음은 켜지 않습니다. 제작 음성만 씁니다.
        String pendingWho = getIntent() == null ? null
                : getIntent().getStringExtra("pending_call_who");
        if (savedInstanceState != null) {
            // 분할 화면 진입·접기 펴기·글자 크기 변경으로 화면이
            // 재생성된 경우입니다. 사용자가 직접 다시 연 것이
            // 아니므로 마이크 권한 창을 새로 띄우거나, 옛 전화
            // 요청을 다시 실행하거나, 마이크를 저절로 켜지
            // 않습니다. 옆 창에 금융 화면이 있어도 옛 상태로
            // 되살아나지 않게, 다시 말하기 버튼을 눌러야 듣습니다.
            explicitListenArmed = false;
        } else if (pendingWho != null && !pendingWho.isEmpty()) {
            // 플로팅에서 "엄마한테 전화 걸어줘"를 듣고 넘어온 경우입니다.
            // 연락처 허용을 물어보고, 허용하면 바로 다시 찾아 전화 앱을 엽니다.
            handled = true;
            pendingCallWho = pendingWho;
            status.setText(pendingWho + " 연락처를 찾을게요.");
            if (checkSelfPermission(Manifest.permission.READ_CONTACTS)
                    != PackageManager.PERMISSION_GRANTED) {
                new AlertDialog.Builder(this)
                        .setTitle("연락처 허용이 필요해요")
                        .setMessage(pendingWho + " 번호를 찾아 전화 앱을 열려면 "
                                + "연락처 허용이 필요해요. 연락처는 밖으로 보내지 않아요.")
                        .setPositiveButton("허용 물어보기", (d, w) ->
                                requestPermissions(new String[]{
                                        Manifest.permission.READ_CONTACTS}, 22))
                        .setNegativeButton("연락처에서 고르기", (d, w) -> {
                            try {
                                startActivity(new Intent(Intent.ACTION_PICK,
                                        android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI));
                            } catch (Exception ignored) { }
                            finish();
                        })
                        .setOnCancelListener(d -> finish())
                        .show();
            } else {
                String number = Commands.findContactNumber(this, pendingWho);
                if (number != null && !number.isEmpty()) {
                    Intent dial = new Intent(Intent.ACTION_DIAL,
                            android.net.Uri.parse("tel:" + number));
                    dial.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try { startActivity(dial); } catch (Exception ignored) { }
                } else {
                    try {
                        startActivity(new Intent(Intent.ACTION_PICK,
                                android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI));
                    } catch (Exception ignored) { }
                }
                finish();
            }
        } else if (getIntent() != null && getIntent().getBooleanExtra("text_fallback", false)) {
            // 음성을 못 알아들어 글로 쓰는 화면으로 바로 넘어온 경우입니다.
            showTextFallback();
        } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            showMicGuide();
            micPermissionRequestedAt =
                        System.currentTimeMillis();
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
        } else {
            // 사용자가 직접 연 음성 화면이라 처음 한 번만 듣기를 무장합니다.
            armExplicitListen();
            startListening();
        }
    }

    /** 듣는 동안에도 표정을 바꾸고 고개를 기울이며 살아 있게 움직입니다. */
    private void startAliveWhileListening() {
        if (aliveAnimating) return;
        aliveAnimating = true;
        Runnable step = new Runnable() {
            @Override public void run() {
                if (!aliveAnimating || handled || isFinishing()) return;
                // 듣는 중에 금융·결제·비밀번호 화면이 옆에 뜨거나
                // 잠금이 걸리면 마이크를 바로 끕니다.
                if (ChatTapService.isSensitiveScreen()) {
                    stopRecognizerNow();
                    stopAlive();
                    finish();
                    return;
                }
                // 확인할 수 없는 옆 창이 뜨면 신호를 놓쳐도 이
                // 검사에서 마이크를 바로 끕니다. 돌아와도 저절로
                // 다시 켜지지 않고 다시 말하기를 눌러야 합니다.
                if (OverlayService.unverifiableHold()) {
                    explicitListenArmed = false;
                    stopRecognizerNow();
                    stopAlive();
                    showRetry("옆 창을 확인 중이에요. 잠깐 뒤 다시 말하기를 눌러 주세요.");
                    return;
                }
                // 듣는 중 숨기거나 마이크 권한을 거두면 신호를
                // 놓쳐도 이 검사에서 마이크를 바로 끕니다.
                if (petHidden()) {
                    explicitListenArmed = false;
                    stopRecognizerNow();
                    stopAlive();
                    finish();
                    return;
                }
                if (checkSelfPermission(
                        Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) {
                    explicitListenArmed = false;
                    stopAlive();
                    showMicGuide();
                    return;
                }
                android.os.PowerManager pm = getSystemService(
                        android.os.PowerManager.class);
                android.app.KeyguardManager km = getSystemService(
                        android.app.KeyguardManager.class);
                if ((pm != null && !pm.isInteractive())
                        || (km != null && km.isKeyguardLocked())) {
                    stopAlive();
                    showRetry("화면 잠금을 풀고 다시 말하기를 "
                            + "눌러 주세요.");
                    return;
                }
                aliveStep++;
                int[] faces = {R.drawable.listen, R.drawable.listen,
                        R.drawable.think, R.drawable.listen, R.drawable.happy};
                CharacterStore.applyCharacter(pet, CharacterStore.saved(VoiceActivity.this),
                        faces[aliveStep % faces.length]);
                float tilt = (aliveStep % 2 == 0) ? -3.5f : 3.5f;
                pet.animate().rotation(tilt).translationY(aliveStep % 3 == 0 ? -dp(5) : 0f)
                        .scaleX(1.02f).scaleY(0.985f).setDuration(520)
                        .withEndAction(() -> pet.animate().rotation(0f).translationY(0f)
                                .scaleX(1f).scaleY(1f).setDuration(520).start())
                        .start();
                handler.postDelayed(this, 1250);
            }
        };
        handler.post(step);
    }

    private void stopAlive() {
        aliveAnimating = false;
        if (pet != null) pet.animate().cancel();
    }

    private void speak(String text) {
        if (text == null || text.isEmpty()) return;
        if (ChatTapService.isSensitiveScreen()
                || SensitiveGuard.containsSensitiveValue(text)) return;
        // 공공장소이거나 소리가 꺼져 있으면 음성으로 말하지 않고 글자로만 보여 줍니다.
        // 유튜브·넷플릭스·인스타 같은 영상 앱에서 온 경우도 말풍선(글자)으로만 말합니다.
        if (!SpeechGate.shouldSpeak(this, false)
                || SpeechGate.needsPlaceChoice(this)) {
            // 아직 말하기 방식을 안 골랐으면 공공장소일 수 있어 글자로만 보여 주고,
            // 돌아가면 딸기가 말풍선으로 할지 음성으로 할지 물어봅니다.
            pendingSpeech = null;
            return;
        }
        // 제작 음성이 있는 짧은 안내만 목소리로 말합니다.
        CraftedVoice.play(this, text, null);
    }

    /** 마이크가 꺼져 있으면 말풍선과 음성으로 알려 주고 켜는 화면으로 데려갑니다. */
    private void showMicGuide() {
        // 안내를 보여 주는 순간 인식기를 취소·파괴해 마이크를
        // 잡고 있지 않게 합니다.
        stopRecognizerNow();
        stopAlive();
        retryShown = true;
        listening = false;
        status.setText("이거 켜 주세요. 마이크예요.");
        heardView.setText("마이크를 허용해야 말을 들을 수 있어요.\n아래 버튼을 누르면 켜는 화면으로 가요. 권한 → 마이크 → 허용을 눌러 주세요.");
        heardView.setTextSize(20);
        heardView.setVisibility(View.VISIBLE);
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.listen);
        retryButton.setVisibility(View.GONE);
        micSettingsButton.setVisibility(View.VISIBLE);
        closeButton.setVisibility(View.VISIBLE);
        // 권한 창에서 거부해 돌아와도, 음성 화면을 다시 열어도
        // 같은 안내를 소리로 반복하지 않습니다. 안내 글자와 버튼은
        // 사용자가 직접 연 화면이라 그대로 보여 줍니다.
        long nowGuide = System.currentTimeMillis();
        if (!micGuideSpoken
                && nowGuide - lastMicGuideSpokenAt >= 600000L) {
            micGuideSpoken = true;
            lastMicGuideSpokenAt = nowGuide;
            speak("이거 켜 주세요. 마이크예요. 아래 버튼을 누르면 켜는 화면으로 가요.");
        }
    }

    /**
     * 이미 만들어진 음성 화면을 사용자가 다시 직접 연 경우입니다.
     * singleTop이라 onCreate가 다시 오지 않으므로, 여기서 새 요청을
     * 받아 처음 한 번만 듣기를 무장합니다. 그냥 돌아온 것과는 다릅니다.
     * 글로 쓰는 화면으로 넘어온 요청이면 마이크를 켜지 않습니다.
     */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (petHidden()) {
            // 숨긴 뒤 늦게 온 음성 화면 요청은 닫습니다.
            explicitListenArmed = false;
            stopRecognizerNow();
            finish();
            return;
        }
        if (ChatTapService.isSensitiveScreen()) {
            explicitListenArmed = false;
            stopRecognizerNow();
            stopAlive();
            finish();
            return;
        }
        String pendingWho = intent == null ? null
                : intent.getStringExtra("pending_call_who");
        if (pendingWho != null && !pendingWho.isEmpty()) {
            // 전화 요청으로 다시 열린 화면입니다. 일반 듣기로 취급해
            // 마이크부터 켜지 않고, 새 화면으로 열어 연락처 흐름을
            // 처음부터 타게 합니다.
            explicitListenArmed = false;
            stopRecognizerNow();
            stopAlive();
            Intent fresh = new Intent(this, VoiceActivity.class);
            fresh.putExtra("pending_call_who", pendingWho);
            finish();
            try { startActivity(fresh); } catch (Exception ignored) { }
            return;
        }
        if (intent != null
                && intent.getBooleanExtra("text_fallback", false)) {
            explicitListenArmed = false;
            // 글로 쓰는 화면으로 넘어오면 듣던 마이크를 먼저 끕니다.
            // 앞에 없을 때도 인식기가 남지 않게 합니다.
            stopRecognizerNow();
            stopAlive();
            handled = false;
            retryShown = false;
            textMode = true;
            OverlayService.setTextCardOpen(true);
            if (foreground) showTextFallback();
            return;
        }
        if (listening) return;
        handled = false;
        retryShown = false;
        missCount = 0;
        busyRetryCount = 0;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            explicitListenArmed = false;
            if (foreground) {
                showMicGuide();
                micPermissionRequestedAt =
                        System.currentTimeMillis();
                requestPermissions(
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        REQ_MIC);
            }
            return;
        }
        armExplicitListen();
        // 분할 화면 옆 창에 초점이 있으면 그 창 위에서 마이크를
        // 켜지 않습니다. 초점이 이 화면으로 오면 그때 시작하고,
        // 옆 창을 눌러 초점을 잃으면 무장도 풀립니다.
        if (foreground && hasWindowFocus()) {
            explicitListenArmed = false;
            startListening();
        }
    }

    /** 직접 연 표시를 남깁니다. 오래된 표시는 마이크를 켜지 않습니다. */
    private void armExplicitListen() {
        // 확인할 수 없는 옆 창이 있는 동안 직접 열거나 권한을
        // 허용해도 무장하지 않습니다. 무장해 두면 확인이 끝난
        // 뒤 초점이 오는 것만으로 마이크가 저절로 켜집니다.
        // 확인이 끝나면 다시 말하기를 직접 눌러야 합니다.
        if (OverlayService.unverifiableHold()
                || ChatTapService.isSensitiveScreen() || petHidden()) {
            explicitListenArmed = false;
            return;
        }
        explicitListenArmed = true;
        explicitListenArmedAt = System.currentTimeMillis();
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { onResumeInner(); }
        catch (Throwable t) {
            OverlayService.recordCrash(this, "voice-onResume", t);
            try { stopRecognizerNow(); } catch (Throwable ignored) { }
            finish();
        }
    }

    private void onResumeInner() {
        foreground = true;
        if (petHidden()) {
            explicitListenArmed = false;
            stopRecognizerNow();
            finish();
            return;
        }
        if (ChatTapService.isSensitiveScreen()) {
            explicitListenArmed = false;
            stopRecognizerNow();
            stopAlive();
            finish();
            return;
        }
        OverlayService.setForegroundHidden(true, "voice");
        if (textMode && !handled && textInput != null
                && textInput.getVisibility() != View.VISIBLE) {
            showTextFallback();
        }
        // 처음 열렸을 때도 여기서 듣기 시작합니다. onCreate에서는 아직
        // foreground가 아니라 startListening이 막히므로, onResume에서
        // 시작해야 마이크가 켜집니다. 다만 사용자가 직접 연 처음 한
        // 번만입니다. 다른 앱으로 나갔다가 돌아온 것만으로는 마이크가
        // 다시 켜지지 않고, 다시 말하기 버튼을 눌러야 듣습니다.
        // 직접 연 표시가 오래됐으면 저절로 켜지 않고 다시 말하기 버튼을
        // 보여 줍니다. 직접 연 화면은 곧바로
        // 앞에 오므로 15초면 충분하고, 다른 앱을 거쳐 한참
        // 뒤 돌아온 경우에는 마이크가 저절로 켜지지 않습니다.
        if (explicitListenArmed
                && System.currentTimeMillis() - explicitListenArmedAt
                        > 15000L) {
            explicitListenArmed = false;
        }
        if (explicitListenArmed && !handled && !listening && !retryShown
                && hasWindowFocus()
                && checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        == PackageManager.PERMISSION_GRANTED) {
            explicitListenArmed = false;
            resumeListening = false;
            startListening();
        }
        // 초점이 아직 오지 않았으면 무장을 남겨 초점이 오는
        // 순간 시작합니다. 분할 화면 옆 창에 초점이 있는 동안은
        // 마이크를 켜지 않습니다.
        // 마이크 켜는 화면에 다녀와도 돌아온 것만으로 마이크를
        // 저절로 켜지 않습니다. 다른 앱을 거쳐 돌아온 것과 바로
        // 돌아온 것을 구분할 수 없기 때문입니다. 켜졌으면 다시
        // 말하기 버튼을 보여 줘서 직접 눌러 듣게 합니다.
        if (wentToMicSettings && !handled && !listening
                && checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        == PackageManager.PERMISSION_GRANTED
                && micSettingsButton != null
                && micSettingsButton.getVisibility() == View.VISIBLE) {
            wentToMicSettings = false;
            micSettingsButton.setVisibility(View.GONE);
            heardView.setVisibility(View.GONE);
            retryShown = false;
            showRetry("마이크가 켜졌어요. 다시 말하기를 눌러 주세요.");
        } else if (!wentToMicSettings && !handled && !listening
                && !retryShown && !textMode
                && !explicitListenArmed) {
            // 다른 앱에서 돌아온 것만으로 마이크를 켜지 않는 대신,
            // 다시 말하기 버튼을 보여 줘서 직접 눌러 듣게 합니다.
            showRetry("다시 말하려면 아래 버튼을 눌러 주세요.");
        }
    }

    private Button bigButton(String text, View.OnClickListener click) {
        Button b = new Button(this);
        // 꾹 눌러도 돋보기·텍스트 선택이 뜨지 않게 합니다.
        b.setLongClickable(false);
        b.setText(text);
        b.setTextSize(20);
        b.setAllCaps(false);
        b.setMinHeight(dp(60));
        b.setTextColor(Color.WHITE);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(238, 110, 95));
        bg.setCornerRadius(dp(16));
        b.setBackground(bg);
        b.setOnClickListener(v -> {
            try { if (click != null) click.onClick(v); }
            catch (Throwable t) {
                OverlayService.recordCrash(this, "voice-button", t);
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        b.setLayoutParams(lp);
        return b;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        try {
            onRequestPermissionsResultInner(requestCode, permissions, grantResults);
        } catch (Throwable t) {
            // 허용 직후 오류가 나도 앱이 튕겨나가지 않게 이유를 남기고
            // 다시 말하기 버튼을 보여 줍니다.
            OverlayService.recordCrash(this, "voice-permission-result", t);
            try {
                explicitListenArmed = false;
                stopRecognizerNow();
                if (!isFinishing()) {
                    showRetry("마이크를 여는 중에 문제가 생겼어요. 다시 말하기를 눌러 주세요.");
                }
            } catch (Throwable ignored) { }
        }
    }

    private void onRequestPermissionsResultInner(int requestCode, String[] permissions,
                                           int[] grantResults) {
        if (requestCode == REQ_MIC
                && grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            // 사용자가 방금 허용한 경우에만 이어서 듣습니다.
            // 허용 창을 오래 띄워 둔 채 다른 앱을 거쳐 한참 뒤
            // 돌아온 경우, 돌아온 것만으로 마이크를 켜지 않고
            // 다시 말하기 버튼을 보여 줍니다.
            if (petHidden() || ChatTapService.isSensitiveScreen()
                    || OverlayService.unverifiableHold()) {
                // 숨긴 뒤 늦게 허용돼도 마이크를 켜지 않습니다.
                // 금융·결제·비밀번호 화면이나 확인할 수 없는 옆
                // 창이 뜬 뒤도 같습니다. 확인이 끝나면 다시
                // 말하기를 직접 눌러야 합니다.
                explicitListenArmed = false;
                stopRecognizerNow();
                finish();
                return;
            }
            boolean staleGrant = micPermissionRequestedAt > 0
                    && System.currentTimeMillis()
                            - micPermissionRequestedAt > 180000L;
            if (staleGrant) {
                explicitListenArmed = false;
                retryShown = false;
                showRetry("마이크가 켜졌어요. 다시 말하기를 "
                        + "눌러 주세요.");
            } else if (foreground && hasWindowFocus()) {
                // 허용 창이 닫히고 화면 초점이 돌아온 뒤에 듣기를
                // 시작합니다. 허용 직후 바로 인식기를 열면 삼성
                // 패드에서 튕겨나가는 일이 있어 잠깐 기다립니다.
                handler.postDelayed(() -> {
                    if (foreground && hasWindowFocus() && !handled
                            && !isFinishing() && !listening) {
                        startListening();
                    }
                }, 450);
            } else armExplicitListen();
        } else if (requestCode == REQ_MIC) {
            showMicGuide();
        } else if (requestCode == 22) {
            if (petHidden() || ChatTapService.isSensitiveScreen()
                    || OverlayService.unverifiableHold()) {
                // 숨긴 뒤나 금융 화면이 뜬 뒤 늦게 허용돼도
                // 전화 앱이나 연락처를 열지 않습니다.
                explicitListenArmed = false;
                stopRecognizerNow();
                finish();
                return;
            }
            // 연락처 허용 뒤 바로 다시 찾아 전화 앱을 엽니다.
            String who = pendingCallWho == null ? "엄마" : pendingCallWho;
            String number = grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED
                    ? Commands.findContactNumber(this, who) : null;
            if (number != null && !number.isEmpty()) {
                Intent dial = new Intent(Intent.ACTION_DIAL,
                        android.net.Uri.parse("tel:" + number));
                dial.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(dial); } catch (Exception ignored) { }
                finish();
            } else {
                // 못 찾으면 연락처에서 직접 고르게 합니다.
                try {
                    startActivity(new Intent(Intent.ACTION_PICK,
                            android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI));
                } catch (Exception ignored) { }
                finish();
            }
        }
    }

    /** 두 번 이상 못 들으면 텍스트로 써 달라고 창을 띄웁니다. */
    private void showTextFallback() {
        if (handled || isFinishing() || ChatTapService.isSensitiveScreen()) return;
        textMode = true;
        OverlayService.setTextCardOpen(true);
        retryShown = true;
        listening = false;
        stopAlive();
        stopRecognizerNow();
        boolean directText = getIntent() != null
                && getIntent().getBooleanExtra("text_fallback", false);
        status.setText("텍스트로 말하기");
        heardView.setTextSize(16);
        heardView.setText(directText
                ? "여기에 써서 말해 주세요."
                : "말을 잘 못 들었어요. 아래에 써 주세요.");
        heardView.setVisibility(View.VISIBLE);
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.think);
        if (quickRow != null) quickRow.setVisibility(View.VISIBLE);
        textInput.setVisibility(View.VISIBLE);
        textSubmitButton.setVisibility(View.VISIBLE);
        retryButton.setVisibility(View.VISIBLE);
        retryButton.setText("다시 말하기");
        closeButton.setVisibility(View.VISIBLE);
        if (!directText) speak("텍스트로 써 주실래요?");
        textInput.requestFocus();
        textInput.postDelayed(() -> {
            android.view.inputmethod.InputMethodManager imm =
                    (android.view.inputmethod.InputMethodManager)
                            getSystemService(INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.showSoftInput(textInput,
                        android.view.inputmethod.InputMethodManager.SHOW_FORCED);
            }
        }, 250);
    }

    private void showRetry(String message) {
        if (handled || retryShown || isFinishing()) return;
        retryShown = true;
        stopAlive();
        listening = false;
        stopRecognizerNow();
        status.setText(message);
        if (heardView != null) heardView.setVisibility(View.GONE);
        if (micSettingsButton != null) micSettingsButton.setVisibility(View.GONE);
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.sad);
        retryButton.setVisibility(View.VISIBLE);
        closeButton.setVisibility(View.VISIBLE);
    }

    /** 못 들었을 때 창을 겹쳐 띄우지 않고, 한 번은 바로 다시 듣습니다. */
    private void onMissed() {
        if (handled || retryShown || isFinishing()) return;
        listening = false;
        missCount++;
        if (missCount == 1) {
            status.setText("못 들었어요. 다시 말해 주세요.");
            CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.listen);
            if (recognizer != null) {
                try { recognizer.cancel(); } catch (Exception ignored) { }
            }
            final int retryToken = listenToken;
            handler.postDelayed(() -> {
                // 나갔다가 돌아온 뒤 늦게 온 재시도는 마이크를 켜지 않습니다.
                if (retryToken == listenToken && foreground && !handled
                        && !isFinishing()) startListening();
            }, 450);
        } else {
            showTextFallback();
        }
    }

    private void startListening() {
        // 숨긴 뒤에는 다시 말하기를 눌러도 마이크를 켜지 않습니다.
        // 숨긴 뒤에는 다시 말하기 버튼도 듣기를 시작하지 않고
        // 숨김 안내만 보여 줍니다.
        if (petHidden()) {
            explicitListenArmed = false;
            stopRecognizerNow();
            if (status != null) {
                status.setText("숨긴 상태예요. 설정에서 다시 띄워 주세요.");
            }
            return;
        }
        // 화면 뒤에서는 재시도 타이머가 와도 마이크를 켜지 않습니다.
        // 분할 화면 옆 창(금융 앱 등)에 초점이 있어도 켜지 않고
        // 다시 말하기 버튼을 보여 줍니다.
        if (!foreground || isFinishing() || isDestroyed()
                || listening || handled
                || OverlayService.unverifiableHold()
                || ChatTapService.isSensitiveScreen()) {
            // 옆 창이 보안 창인지 확인 중이면 다시 말하기를
            // 눌러도 마이크를 켜지 않습니다.
            if (OverlayService.unverifiableHold() && foreground
                    && !handled && !isFinishing()) {
                retryShown = false;
                showRetry("옆 창을 확인 중이에요. 잠깐 뒤 다시 말하기를 눌러 주세요.");
            }
            return;
        }
        if (!hasWindowFocus()) {
            showRetry("다시 말하려면 아래 버튼을 눌러 주세요.");
            return;
        }
        // 권한 없이 인식기를 만들지 않습니다. 권한을 거뒀다가 다시
        // 허용해도 이 자리에서 저절로 켜지지 않고 안내만 보여 줍니다.
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            showMicGuide();
            return;
        }
        // 화면이 꺼졌거나 잠긴 상태에서는 늦은 신호로도 켜지 않습니다.
        android.os.PowerManager pm =
                getSystemService(android.os.PowerManager.class);
        android.app.KeyguardManager km =
                getSystemService(android.app.KeyguardManager.class);
        if ((pm != null && !pm.isInteractive())
                || (km != null && km.isKeyguardLocked())) {
            showRetry("화면 잠금을 풀고 다시 말하기를 눌러 주세요.");
            return;
        }
        retryShown = false;
        retryButton.setVisibility(View.GONE);
        closeButton.setVisibility(View.GONE);
        if (micSettingsButton != null) micSettingsButton.setVisibility(View.GONE);
        if (heardView != null) heardView.setVisibility(View.GONE);
        if (textInput != null) textInput.setVisibility(View.GONE);
        if (textSubmitButton != null) textSubmitButton.setVisibility(View.GONE);
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.listen);
        status.setText("듣고 있어요. 말해 주세요.");
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            showRetry("이 기기에서는 음성 인식을 열지 못했어요.");
            return;
        }
        {
            // 구글 음성 화면을 띄우지 않고 동치미 안에서 바로 듣습니다.
            // 두 번 누를 때마다 인식기를 새로 만들어, 앞 인식기가 남아 막히는 일을 없앱니다.
            if (recognizer != null) {
                try { recognizer.cancel(); } catch (Exception ignored) { }
                try { recognizer.destroy(); } catch (Exception ignored) { }
                recognizer = null;
            }
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            // 옛 인식기의 늦은 오류·결과가 새 듣기를 건드리지 않게
            // 이 인식기의 세대 번호를 붙잡아 둡니다.
            final int myToken = ++listenToken;
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) { }
                @Override public void onBeginningOfSpeech() {
                    status.setText("듣고 있어요…");
                }
                @Override public void onRmsChanged(float rmsdB) { }
                @Override public void onBufferReceived(byte[] buffer) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onError(int error) {
                    // 다른 앱으로 나간 뒤 늦게 온 오류로 안내 창이나
                    // 목소리가 뒤에서 뜨지 않게 합니다.
                    if (myToken != listenToken || handled || !foreground
                            || isFinishing()) return;
                    listening = false;
                    if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                        showMicGuide();
                    } else if ((error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY
                            || error == SpeechRecognizer.ERROR_CLIENT
                            || error == SpeechRecognizer.ERROR_AUDIO
                            || error == SpeechRecognizer.ERROR_NETWORK
                            || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT
                            || error == SpeechRecognizer.ERROR_SERVER)
                            && busyRetryCount < 3) {
                        busyRetryCount++;
                        final int retryToken = listenToken;
                        handler.postDelayed(() -> {
                            if (retryToken == listenToken && foreground
                                    && !handled && !isFinishing()) {
                                startListening();
                            }
                        }, 900);
                    } else {
                        onMissed();
                    }
                }
                @Override public void onResults(Bundle results) {
                    // 다른 앱으로 나간 뒤 늦게 온 결과로 앱을 열지 않습니다.
                    if (myToken != listenToken || !foreground || handled
                            || isFinishing()) return;
                    ArrayList<String> heard = results.getStringArrayList(
                            SpeechRecognizer.RESULTS_RECOGNITION);
                    if (heard == null || heard.isEmpty()) {
                        onMissed();
                        return;
                    }
                    handleHeard(heard);
                }
                @Override public void onPartialResults(Bundle partial) {
                    if (myToken != listenToken || !foreground || handled
                            || isFinishing()) return;
                    ArrayList<String> heard = partial.getStringArrayList(
                            SpeechRecognizer.RESULTS_RECOGNITION);
                    if (heard != null && !heard.isEmpty()
                            && heard.get(0) != null && !heard.get(0).trim().isEmpty()) {
                        String partialText = heard.get(0).trim();
                        String wakeName = NameStore.name(VoiceActivity.this);
                        if (OverlayService.isWakeWord(
                                partialText.replace(" ", ""),
                                wakeName.replace(" ", ""))) {
                            status.setText("네! 말해 주세요.");
                        } else {
                            status.setText("듣고 있어요…");
                            heardView.setTextSize(18);
                            heardView.setText("“"
                                    + SensitiveGuard.safeEcho(partialText) + "”");
                            heardView.setVisibility(View.VISIBLE);
                        }
                        // 버스 번호도 최종 결과에서만 확정합니다.
                        // 부분 인식이 숫자를 잘못 읽으면 엉뚱한 버스를 찾기 때문입니다.
                    }
                }
                @Override public void onEvent(int eventType, Bundle params) { }
            });
        }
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
            listening = true;
            startAliveWhileListening();
            recognizer.startListening(i);
            // 인식기가 응답하지 않으면 닫기·텍스트 입력으로 넘어갑니다.
            final int token = listenToken;
            handler.postDelayed(() -> {
                if (token == listenToken && listening && !handled
                        && foreground && !isFinishing()) {
                    listening = false;
                    showTextFallback();
                }
            }, 15000);
        } catch (Throwable e) {
            OverlayService.recordCrash(this, "voice-listen-start", e);
            listening = false;
            showRetry("음성 인식을 열지 못했어요. 다시 말하기를 눌러 주세요.");
        }
    }

    private int scoreHeard(String text, Commands.Result r) {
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

    private void handleHeard(ArrayList<String> heard) {
        if (handled || !foreground
                || OverlayService.unverifiableHold()
                || ChatTapService.isSensitiveScreen()) return;
        listening = false;
        stopAlive();
        // 명령을 실행하는 동안에도 인식기가 마이크를 잡고 있지 않게 합니다.
        stopRecognizerNow();
        // 들린 후보 중 명령으로 맞는 것을 고릅니다. 앱 이름이 있는 후보를 먼저 봅니다.
        // 후보를 모두 실행하면 기록이 중복 저장됩니다.
        // 인식 순서대로 보다가 처음 맞는 후보 하나만 실행합니다.
        String text = heard.get(0);
        Commands.Result r = null;
        for (int i = 0; i < heard.size(); i++) {
            Commands.Result alt = Commands.handle(this, heard.get(i));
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
        handled = true;
        status.setText(r.reply);
        // 금융 앱을 열 때는 목소리가 금융 화면까지 이어지지 않게 말하지 않습니다.
        if (!r.financeLaunch) speak(r.reply);
        pet.animate().translationY(-dp(10)).scaleX(1.06f).scaleY(0.94f).setDuration(180)
                .withEndAction(() -> pet.animate().translationY(0f).scaleX(1f).scaleY(1f)
                        .setDuration(220).start()).start();
        heardView.setTextSize(18);
        heardView.setText("“" + SensitiveGuard.safeEcho(text) + "”");
        heardView.setVisibility(View.VISIBLE);
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), R.drawable.happy);

        if (r.needsConfirm) {
            // 보내기·결제·삭제·송금만 확인합니다. 확인해도 자동 실행하지 않습니다.
            boolean isCall = r.appName != null && r.appName.startsWith("__call__:");
            String[] callParts = isCall ? r.appName.split(":", 3) : new String[0];
            new AlertDialog.Builder(this)
                    .setTitle("확인이 필요해요")
                    .setMessage(isCall ? r.reply : "“"
                            + SensitiveGuard.safeEcho(text)
                            + "”\n보내기, 결제, 삭제, 송금은 딸기가 혼자 실행하지 않아요. 내용을 직접 확인해 주세요.")
                    .setPositiveButton(isCall ? "전화 앱 열기" : "알겠어요", (d, w) -> {
                        if (isCall && callParts.length == 3 && !callParts[2].isEmpty()) {
                            Intent dial = new Intent(Intent.ACTION_DIAL,
                                    android.net.Uri.parse("tel:" + callParts[2]));
                            dial.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            try { startActivity(dial); } catch (Exception ignored) { }
                        } else if (isCall) {
                            // 연락처 허용을 왜 필요한지 설명하고 동의를 받습니다.
                            if (checkSelfPermission(Manifest.permission.READ_CONTACTS)
                                    != PackageManager.PERMISSION_GRANTED) {
                                pendingCallWho = callParts.length > 1 ? callParts[1] : "엄마";
                                requestPermissions(new String[]{Manifest.permission.READ_CONTACTS}, 22);
                                return;
                            }
                            String who2 = callParts.length > 1 ? callParts[1] : "엄마";
                            String number2 = Commands.findContactNumber(this, who2);
                            if (number2 != null && !number2.isEmpty()) {
                                Intent dial2 = new Intent(Intent.ACTION_DIAL,
                                        android.net.Uri.parse("tel:" + number2));
                                dial2.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                try { startActivity(dial2); } catch (Exception ignored) { }
                            } else {
                                try {
                                    startActivity(new Intent(Intent.ACTION_PICK,
                                            android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI));
                                } catch (Exception ignored) { }
                            }
                        }
                        finish();
                    })
                    .setNegativeButton("취소", (d, w) -> finish())
                    .setOnCancelListener(d -> finish())
                    .show();
            return;
        }
        if (r.appName != null && (r.appName.startsWith("__chat_tap__:")
                || r.appName.startsWith("__scroll__:"))) {
            boolean isScroll = r.appName.startsWith("__scroll__:");
            String who = isScroll ? "스크린"
                    : r.appName.substring("__chat_tap__:".length());
            if (!ChatTapService.isEnabled(this)) {
                // 접근성이 왜 필요한지 설명하고 동의를 받은 뒤 설정으로 보냅니다.
                new AlertDialog.Builder(this)
                        .setTitle("화면 눌러 주기를 켜 주세요")
                        .setMessage("딸기가 화면에서 “" + who + "” 글자나 아이콘을 찾아 "
                                + "그 자리로 가서 눌러 주려면 접근성 허용이 필요해요.\n\n"
                                + "자주 누르는 이름과 자리만 이 기기 안에 기억하고 밖으로 보내지 않아요. "
                                + "보내기, 결제, 삭제, 매수, 매도는 누르지 않아요.\n\n"
                                + "처음 한 번만 순서대로 해 주세요.\n"
                                + "1. 설정 → 애플리케이션 → 동치미\n"
                                + "2. 오른쪽 위 점 세 개 ⋮ 누르기\n"
                                + "3. 제한된 설정 허용 누르기\n"
                                + "4. 접근성 → 설치된 앱\n"
                                + "5. 동치미 채팅 눌러 주기 → 켜기\n\n"
                                + "처음 한 번만 하면 업데이트해도 그대로 유지돼요.")
                        .setPositiveButton("접근성 설정 열기", (d, w) -> {
                            try {
                                startActivity(new Intent(
                                        android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS));
                            } catch (Exception ignored) { }
                            finish();
                        })
                        .setNegativeButton("취소", (d, w) -> finish())
                        .setOnCancelListener(d -> finish())
                        .show();
                return;
            }
            // 음성 창을 닫아 카카오톡이 보이게 한 뒤, 딸기가 가서 눌러 줍니다.
            // 예약은 음성 창 핸들러에 묶지 않습니다. 창이 닫혀도 취소되지 않게요.
            android.content.Context appCtx = getApplicationContext();
            android.os.Handler mainHandler =
                    new android.os.Handler(android.os.Looper.getMainLooper());
            if (OverlayService.isRunning()) {
                Intent svc = new Intent(appCtx, OverlayService.class);
                svc.setAction(isScroll ? OverlayService.ACTION_SCROLL
                        : OverlayService.ACTION_TAP_CHAT);
                svc.putExtra(OverlayService.EXTRA_TEXT,
                        isScroll ? r.appName.substring("__scroll__:".length()) : who);
                mainHandler.postDelayed(() -> {
                    // 그 사이 숨기거나 종료했으면 서비스를 새로 만들어
                    // 마이크를 되살리지 않습니다. 살아 있을 때만 보냅니다.
                    // 금융·확인 불가 창이 옆에 뜬 경우도 보내지 않습니다.
                    if (!OverlayService.isRunning()
                            || ChatTapService.isSensitiveScreen()
                            || OverlayService.unverifiableHold()) return;
                    try { appCtx.startService(svc); } catch (Exception ignored) { }
                }, 900);
            } else {
                final boolean scrollDown = r.appName.endsWith("down");
                mainHandler.postDelayed(() -> {
                    boolean hidden = getSharedPreferences("dongchimi_pet",
                            MODE_PRIVATE).getBoolean("pet_hidden", false);
                    // 음성 창이 닫힌 뒤 실행되므로 foreground로 막으면
                    // 영원히 눌러 주지 못합니다. 대신 숨김·금융·확인
                    // 불가 창인지만 실행 직전에 다시 봅니다. 누를
                    // 자리 자체의 위험 검사는 ChatTapService가 합니다.
                    if (hidden
                            || ChatTapService.isSensitiveScreen()
                            || OverlayService.unverifiableHold()) return;
                    ChatTapService tapper = ChatTapService.running();
                    if (tapper != null) {
                        if (isScroll) tapper.scrollScreen(scrollDown);
                        else tapper.findAndTap(who);
                    }
                }, 900);
            }
            handler.postDelayed(this::finish, 350);
            return;
        }
        if ("__hide__".equals(r.appName)) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("pet_hidden", true).apply();
            OverlayService.stopListeningNow();
            stopService(new Intent(this, OverlayService.class));
            handler.postDelayed(this::finish, 700);
            return;
        }
        if (r.appName != null && r.appName.startsWith("__transit")) {
            handleTransitResult(r);
            return;
        }
        if (r.launchIntent != null) {
            // 앱 열기는 묻지 않고 바로 실행합니다.
            if (OverlayService.isRunning()) {
                Intent svc = new Intent(this, OverlayService.class);
                svc.setAction(OverlayService.ACTION_OPEN);
                svc.putExtra(OverlayService.EXTRA_TEXT, r.appName);
                svc.putExtra(OverlayService.EXTRA_PACKAGE, r.launchPackage);
                try { startService(svc); } catch (Exception ignored) { }
            }
            final Commands.Result launchResult = r;
            handler.postDelayed(() -> {
                if (foreground && !isFinishing() && openDirectly(launchResult)) {
                    // 버스 검색이면 화면이 뜬 뒤 도착 예정 분을 읽어 음성으로 안내합니다.
                    if (launchResult.appName != null
                            && launchResult.appName.startsWith("__bus__:")) {
                        String bus = launchResult.appName.substring("__bus__:".length());
                        android.content.Context appCtx = getApplicationContext();
                        new android.os.Handler(android.os.Looper.getMainLooper())
                                .postDelayed(() -> {
                                    // 금융·확인 불가 창이 뜬 뒤에는
                                    // 화면 글자를 읽지 않습니다.
                                    if (ChatTapService.isSensitiveScreen()
                                            || OverlayService
                                                    .unverifiableHold()) {
                                        return;
                                    }
                                    ChatTapService svc = ChatTapService.running();
                                    String arrival = svc == null ? null
                                            : svc.readBusArrivalText(bus);
                                    Intent say = new Intent(appCtx, OverlayService.class);
                                    say.setAction(OverlayService.ACTION_SAY);
                                    say.putExtra(OverlayService.EXTRA_TEXT, arrival != null
                                            ? bus + " 버스 도착 예정이에요. " + arrival
                                            : bus + " 버스 도착 예정은 화면에서 확인해 주세요. 가까운 정류장 시간이 보여요.");
                                    if (OverlayService.isRunning()) {
                                        try { appCtx.startService(say); } catch (Exception ignored) { }
                                    }
                                }, 4200);
                    }
                    finish();
                } else if (!foreground || petHidden()
                        || ChatTapService.isSensitiveScreen()
                        || OverlayService.unverifiableHold()) {
                    // 다른 앱으로 나갔거나 금융·확인 불가 창이 떴으면
                    // 늦게 앱을 열지 않고 창을 닫습니다.
                    finish();
                }
            }, 250);
            return;
        }
        if (OverlayService.isRunning()) {
            Intent svc = new Intent(this, OverlayService.class);
            svc.setAction(OverlayService.ACTION_SAY);
            svc.putExtra(OverlayService.EXTRA_TEXT, r.reply);
            try { startService(svc); } catch (Exception ignored) { }
        }
        handler.postDelayed(this::finish, 1600);
    }

    /** 교통 안내 흐름입니다. 1단계 버스, 역 도착 뒤 방향 고르기, 2단계 지하철입니다. */
    private void handleTransitResult(Commands.Result r) {
        if ("__transit_station__".equals(r.appName)) {
            // 역 도착 뒤에는 방향을 먼저 묻고, 누른 방향만 안내합니다.
            new AlertDialog.Builder(this)
                    .setTitle("어느 방향으로 가세요?")
                    .setMessage("구로디지털단지역이에요. 방향을 눌러 주세요.")
                    .setPositiveButton("잠실 방향 (신림 방면)",
                            (d, w) -> answerSubwayDirection(
                                    TransitAlert.DIR_JAMSIL))
                    .setNegativeButton("홍대입구 방향 (대림 방면)",
                            (d, w) -> answerSubwayDirection(
                                    TransitAlert.DIR_HONGDAE))
                    .setNeutralButton("닫기", (d, w) -> finish())
                    .setOnCancelListener(d -> finish())
                    .show();
            return;
        }
        if ("__transit_bus__".equals(r.appName)) {
            TransitAlert.askBus(this, message -> {
                if (isFinishing() || !foreground || petHidden()
                        || OverlayService.unverifiableHold()
                        || ChatTapService.isSensitiveScreen()) return;
                status.setText(message);
                speak(message);
            });
            if (!TransitAlert.hasBusKey(this) && r.launchIntent != null) {
                final Commands.Result launch = r;
                handler.postDelayed(() -> {
                    if (foreground && openDirectly(launch)) {
                        android.content.Context appCtx =
                                getApplicationContext();
                        new android.os.Handler(
                                android.os.Looper.getMainLooper())
                                .postDelayed(() -> {
                                    if (ChatTapService.isSensitiveScreen()
                                            || OverlayService
                                                    .unverifiableHold()) {
                                        return;
                                    }
                                    ChatTapService svc =
                                            ChatTapService.running();
                                    String arrival = svc == null ? null
                                            : svc.readBusArrivalText(
                                                    TransitAlert.BUS_NUMBER);
                                    Intent say = new Intent(appCtx,
                                            OverlayService.class);
                                    say.setAction(OverlayService.ACTION_SAY);
                                    say.putExtra(OverlayService.EXTRA_TEXT,
                                            arrival != null
                                                    ? TransitAlert.BUS_NUMBER
                                                            + " 버스 도착 예정이에요. "
                                                            + arrival
                                                    : TransitAlert.BUS_NUMBER
                                                            + " 버스 도착 예정은 화면에서 확인해 주세요. 가까운 정류장 시간이 보여요.");
                                    if (OverlayService.isRunning()) {
                                        try { appCtx.startService(say); }
                                        catch (Exception ignored) { }
                                    }
                                }, 4200);
                        finish();
                    } else if (!foreground) {
                        finish();
                    }
                }, 900);
            } else {
                handler.postDelayed(this::finish, 8000);
            }
            return;
        }
        if (r.appName != null
                && r.appName.startsWith("__transit_subway__:")) {
            answerSubwayDirection(r.appName.substring(
                    "__transit_subway__:".length()));
        }
    }

    private void answerSubwayDirection(String direction) {
        TransitAlert.askSubway(this, direction, message -> {
            if (isFinishing() || !foreground || petHidden()
                    || OverlayService.unverifiableHold()
                    || ChatTapService.isSensitiveScreen()) return;
            status.setText(message);
            speak(message);
        });
        if (!TransitAlert.hasSubwayKey(this)) {
            Commands.Result launch = new Commands.Result();
            launch.appName = "__transit_subway__:" + direction;
            launch.launchIntent = TransitAlert.naverSubwayIntent(direction);
            handler.postDelayed(() -> {
                if (foreground) { openDirectly(launch); finish(); }
                else finish();
            }, 900);
        } else {
            handler.postDelayed(this::finish, 8000);
        }
    }

    private boolean openDirectly(Commands.Result r) {
        // 명령을 받은 뒤 금융·확인 불가 창이 옆에 떴거나 숨겼으면
        // 늦게 앱을 열지 않습니다.
        if (petHidden() || ChatTapService.isSensitiveScreen()
                || OverlayService.unverifiableHold()) return false;
        // 금융 앱이 뜨기 전에 오버레이·말풍선·듣기를 먼저 멈춥니다.
        if (r.financeLaunch) OverlayService.hideForFinanceLaunch();
        r.launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(r.launchIntent);
            return true;
        } catch (Exception e) {
            // 네이버 앱이 없으면 같은 검색 주소를 브라우저로 엽니다.
            if (r.launchIntent.getPackage() != null
                    && r.launchIntent.getData() != null) {
                try {
                    Intent web = new Intent(Intent.ACTION_VIEW, r.launchIntent.getData());
                    web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(web);
                    return true;
                } catch (Exception ignored) { }
            }
            handled = false;
            showRetry("그 앱을 열지 못했어요. 다시 말해 주세요.");
            return false;
        }
    }

    /** 인식기를 취소·파괴해 마이크를 바로 끕니다. */
    private void stopRecognizerNow() {
        listenToken++;
        listening = false;
        if (recognizer != null) {
            try { recognizer.cancel(); } catch (Exception ignored) { }
            try { recognizer.destroy(); } catch (Exception ignored) { }
            recognizer = null;
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            // 직접 연 화면에 초점이 도착한 순간에만 처음 듣기를
            // 시작합니다. 무장이 오래됐으면 저절로 켜지 않습니다.
            if (explicitListenArmed && foreground && !handled
                    && !listening && !retryShown && !isFinishing()) {
                boolean fresh = System.currentTimeMillis()
                        - explicitListenArmedAt <= 15000L;
                explicitListenArmed = false;
                if (fresh && !petHidden()
                        && !ChatTapService.isSensitiveScreen()
                        && checkSelfPermission(
                                Manifest.permission.RECORD_AUDIO)
                                == PackageManager.PERMISSION_GRANTED) {
                    resumeListening = false;
                    startListening();
                } else if (!handled && !listening) {
                    showRetry("다시 말하려면 아래 버튼을 눌러 주세요.");
                }
            }
            return;
        }
        // 분할 화면에서 다른 앱을 누르거나 알림창을 내리면
        // onPause가 오지 않을 수 있어, 초점을 잃는 순간
        // 마이크를 끕니다. 돌아와도 저절로 켜지지 않고
        // 다시 말하기 버튼을 눌러야 듣습니다.
        if (!hasFocus && !handled && !isFinishing()) {
            explicitListenArmed = false;
            // 듣는 중이 아니어도 못 들음·일시 오류 재시도 타이머가
            // 기다리고 있을 수 있습니다. 세대를 올려 그 타이머가
            // 분할 화면 다른 앱·알림창 위에서 마이크를 되살리지
            // 못하게 합니다. 글로 쓰는 화면(retryShown)은 건드리지
            // 않습니다.
            listenToken++;
            // 다시 말하기 안내가 이미 떠 있어 showRetry가 그냥
            // 돌아가는 경우에도 인식기는 반드시 끕니다.
            stopRecognizerNow();
            if (listening || !retryShown) {
                stopAlive();
                showRetry("다시 말하려면 아래 버튼을 눌러 주세요.");
            }
        }
    }

    @Override
    protected void onPause() {
        try { onPauseInner(); }
        catch (Throwable t) { OverlayService.recordCrash(this, "voice-onPause", t); }
    }

    private void onPauseInner() {
        // 홈·다른 앱으로 이동하는 순간 마이크를 바로 끕니다.
        // 재시도 타이머가 뒤에서 다시 켜지 못하게 foreground도 내립니다.
        resumeListening = !handled && !retryShown
                && (listening || recognizer != null);
        explicitListenArmed = false;
        foreground = false;
        stopRecognizerNow();
        stopAlive();
        super.onPause();
        // 홈으로 나가도 딸기가 사라진 채 남지 않게 합니다.
        OverlayService.setForegroundHidden(false, "voice");
    }

    @Override
    protected void onDestroy() {
        if (screenOffReceiver != null) {
            try { unregisterReceiver(screenOffReceiver); }
            catch (Exception ignored) { }
            screenOffReceiver = null;
        }
        if (runningVoice == this) runningVoice = null;
        OverlayService.setTextCardOpen(false);
        stopAlive();
        // 음성 창이 닫히면 딸기가 다시 바탕화면 위에 나타납니다.
        OverlayService.setForegroundHidden(false, "voice");
        handler.removeCallbacksAndMessages(null);
        CraftedVoice.stop();
        stopRecognizerNow();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        super.onDestroy();
    }
}
