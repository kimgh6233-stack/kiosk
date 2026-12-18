package com.dongchimi.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.Gravity;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Calendar;
import java.util.Locale;

/** 동치미 설정 화면입니다. 패드에서도 크게 보이게 했습니다. */
public class MainActivity extends Activity {

    private TextView status;
    private TextView characterLine;
    private TextView characterTrait;
    private TextView characterState;
    private Button changeCharacterButton;
    private Button clearBirthButton;
    private Button hideButton;
    private Button nameButton;
    private TextView nameLine;
    private ImageView petPreview;
    private ImageView characterPreview;
    private String selectedBirth = "";
    private static final int REQ_OVERLAY = 11;
    private boolean pendingStart = false;
    private UpdateManager updateManager;
    private TextView updateStatus;
    private TextView chatTapStatus;
    private TextToSpeech guideTts;
    private boolean guideTtsReady = false;
    private String pendingGuideSpeech = null;
    private boolean awaitingGuideReturn = false;
    // 설정 화면이 앞에 있을 때만 늦은 자동 시작 약속을 실행합니다.
    // 다른 앱으로 나간 뒤 늦게 실행돼 숨김·종료 억제를 풀지 않게 합니다.
    private boolean mainForeground = false;
    // 글자 크기·화면 밀도·다크 모드·언어 변경으로 화면이 재생성된
    // 첫 복귀입니다. 사용자가 동치미를 새로 연 것이 아니므로, 이
    // 복귀만으로 딸기를 띄우거나 이름 호출 무장을 되돌리지 않습니다.
    private boolean recreatedFirstResume = false;
    private boolean micAskedInGuide = false;
    private boolean locAskedInGuide = false;
    private boolean accessibilitySkipped = false;
    private int accessibilityStage = 0; // 1=앱 정보(제한된 설정), 2=접근성 화면
    // 4.67부터 설치 차단을 피하려고 접근성(화면 눌러 주기)과
    // 알림 접근(알림 말풍선) 서비스를 앱에 넣지 않았습니다.
    // 서비스가 없는 설정 항목은 화면에 내지 않아, 켜려다 막히지 않게 합니다.
    private static final boolean ACCESSIBILITY_BUILT_IN = false;
    private static final boolean NOTIFICATION_LISTENER_BUILT_IN = false;
    private static final int REQ_MIC_GUIDE = 4;
    private static final int REQ_LOC_GUIDE = 5;

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    /** 화면이 이미 닫혔는지 봅니다. 닫힌 화면에 창을 띄우면
     *  BadTokenException으로 앱이 꺼지기 때문에 먼저 확인합니다. */
    private boolean alive() {
        try {
            if (isFinishing()) return false;
            if (Build.VERSION.SDK_INT >= 17 && isDestroyed()) return false;
        } catch (Throwable ignored) { }
        return true;
    }

    /** 닫힌 화면에 창을 띄우다 나는 오류로 앱이 꺼지지 않게 합니다.
     *  오류 기록기는 작은 CrashKeeper만 씁니다. 오버레이 서비스 클래스를
     *  부르면 그 클래스가 기기에서 안 열릴 때 오류 처리 자체가 또 터집니다. */
    private AlertDialog showSafely(AlertDialog.Builder builder) {
        if (builder == null || !alive()) return null;
        try {
            return builder.show();
        } catch (Throwable t) {
            CrashKeeper.save(this, "main-dialog", t);
            if (status != null) status.setText("창을 띄우지 못했어요. 이유: "
                    + t.getClass().getSimpleName());
            return null;
        }
    }

    /** 화면이 닫힌 뒤 늦게 도착한 약속이 앱을 꺼뜨리지 않게 감쌉니다. */
    private void safePost(android.view.View anchor, Runnable work, long delayMs) {
        if (anchor == null || work == null) return;
        anchor.postDelayed(() -> {
            if (!alive()) return;
            try {
                work.run();
            } catch (Throwable t) {
                CrashKeeper.save(this, "main-delayed", t);
            }
        }, delayMs);
    }

    /** 오류 기록에서 우리 코드 위치 한 줄만 뽑습니다. */
    private static String firstCodeLine(String stack) {
        if (stack == null) return "";
        for (String line : stack.split("\n")) {
            String s = line.trim();
            if (s.contains("com.dongchimi")) return s;
        }
        return "";
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            onCreateInner(savedInstanceState);
        } catch (Throwable t) {
            // 오류 기록은 작은 CrashKeeper에만 맡깁니다. 여기서 오버레이
            // 서비스를 부르면, 그 클래스가 기기에서 안 열릴 때 이 처리
            // 자체가 또 터져 아무 안내도 없이 앱이 꺼집니다.
            CrashKeeper.save(this, "main-onCreate", t);
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            TextView err = new TextView(this);
            err.setText("동치미를 여는 중에 문제가 생겼어요.\n이유: "
                    + CrashKeeper.describe(t)
                    + "\n앱을 다시 열어 주세요. 계속 이러면 이 이유를 알려 주세요.");
            err.setTextSize(22);
            err.setPadding(dp(28), dp(40), dp(28), dp(16));
            box.addView(err);
            Button again = new Button(this);
            again.setAllCaps(false);
            again.setText("동치미 다시 열기");
            again.setTextSize(22);
            again.setMinHeight(dp(76));
            again.setOnClickListener(v -> {
                try {
                    startActivity(new Intent(this, MainActivity.class));
                    finish();
                } catch (Throwable ignored) { }
            });
            box.addView(again);
            try {
                setContentView(box);
            } catch (Throwable ignored) { }
        }
    }

    private void onCreateInner(Bundle savedInstanceState) {
        CharacterStore.registerPadRabbit(this);
        recreatedFirstResume = savedInstanceState != null;

        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(28), dp(32), dp(28), dp(40));
        // 패드에서는 글과 버튼이 너무 넓어지지 않게 가운데로 모읍니다.
        int screenW = getResources().getDisplayMetrics().widthPixels;
        android.widget.FrameLayout.LayoutParams rootLp =
                new android.widget.FrameLayout.LayoutParams(
                        Math.min(screenW, dp(680)),
                        android.widget.FrameLayout.LayoutParams.WRAP_CONTENT);
        rootLp.gravity = Gravity.CENTER_HORIZONTAL;
        scroll.addView(root, rootLp);

        petPreview = new ImageView(this);
        try { petPreview.setImageResource(R.drawable.idle); } catch (Throwable ignored) { }
        petPreview.setScaleType(ImageView.ScaleType.FIT_CENTER);
        int previewW = Math.min(dp(150),
                Math.max(dp(80), screenW - dp(72)));
        root.addView(petPreview, new LinearLayout.LayoutParams(
                previewW, Math.round(previewW * 640f / 512f)));

        TextView title = new TextView(this);
        title.setText("동치미");
        title.setTextSize(38);
        title.setTextColor(Color.rgb(60, 40, 35));
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, dp(10), 0, 0);
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText(NameStore.name(this) + "가 원래 바탕화면 위에 살아요. 갤럭시 폰과 패드에서 돼요.");
        sub.setTextSize(24);
        sub.setTextColor(Color.rgb(130, 100, 95));
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, dp(6), 0, dp(18));
        root.addView(sub);

        status = new TextView(this);
        status.setTextSize(20);
        status.setTextColor(Color.rgb(90, 60, 55));
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, 0, 0, dp(16));
        root.addView(status);

        // 지난번 중단 이유가 있으면 맨 위에 실제로 보여 주고 복사할 수 있게 합니다.
        try {
            android.content.SharedPreferences cp =
                    getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
            long crashAt = cp.getLong("last_crash_at", 0L);
            String crashWhere = cp.getString("last_crash_where", "");
            String crashType = cp.getString("last_crash_type", "");
            String crashCode = firstCodeLine(cp.getString("last_crash_stack", ""));
            if (crashAt > 0 && crashWhere != null && !crashWhere.isEmpty()) {
                final String reasonText = "지난번에 동치미가 꺼진 이유: " + crashWhere
                        + (crashType == null || crashType.isEmpty() ? "" : " / " + crashType)
                        + (crashCode.isEmpty() ? "" : "\n" + crashCode);
                TextView crashView = new TextView(this);
                crashView.setText(reasonText);
                crashView.setTextSize(19);
                crashView.setTextColor(Color.rgb(170, 50, 40));
                crashView.setGravity(Gravity.CENTER);
                crashView.setPadding(dp(12), dp(10), dp(12), dp(4));
                root.addView(crashView);
                root.addView(bigButton("꺼진 이유 복사", false, v -> {
                    try {
                        android.content.ClipboardManager cm =
                            (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                        // 복사에는 스택과 시스템 종료 이유까지 넣습니다.
                        String full = reasonText;
                        try {
                            String report = CrashKeeper.fullReport(this);
                            if (report != null && !report.isEmpty()) full = report;
                        } catch (Throwable ignored) { }
                        if (cm == null) {
                            Toast.makeText(this, "복사하지 못했어요. 다시 눌러 주세요.",
                                    Toast.LENGTH_SHORT).show();
                            return;
                        }
                        cm.setPrimaryClip(
                            android.content.ClipData.newPlainText("동치미 꺼진 이유", full));
                        Toast.makeText(this, "꺼진 이유를 복사했어요.", Toast.LENGTH_SHORT).show();
                    } catch (Throwable ignored) { }
                }));
            }
        } catch (Throwable ignored) { }

        TextView steps = new TextView(this);
        steps.setText("1. 아래 시작하기 버튼을 눌러요.\n2. 켜야 할 게 있으면 " + petName() + "가 말풍선과 음성으로 알려 주고, 켜는 화면으로 바로 데려가요.\n3. 마지막 켜기만 눌러 주세요. 다 켜지면 " + petName() + "가 바로 뜨고 이 화면은 자동으로 내려가요.");
        steps.setTextSize(20);
        steps.setTextColor(Color.rgb(90, 60, 55));
        steps.setLineSpacing(dp(6), 1f);
        steps.setPadding(dp(16), dp(14), dp(16), dp(14));
        root.addView(steps);
        root.addView(bigButton("시작하기", true, v -> startPet()));
        hideButton = bigButton(NameStore.name(this) + " 숨기기", false, v -> {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", true).commit();
            OverlayService.stopListeningNow();
            stopService(new Intent(this, OverlayService.class));
            // 서비스가 실제로 멈춘 뒤에 상태를 다시 봅니다.
            safePost(status, this::refreshStatus, 300);
            Toast.makeText(this, NameStore.name(this) + "를 숨겼어요.", Toast.LENGTH_SHORT).show();
        });
        root.addView(hideButton);
        root.addView(bigButton(NameStore.name(this) + "에게 말하기", false, v ->
                startActivity(new Intent(this, VoiceActivity.class))));
        // 이름 부르면 대답하기: 계속 듣는 방식이라 배터리를 쓸 수 있어 끌 수 있게 합니다.
        final Button[] wakeButton = new Button[1];
        wakeButton[0] = bigButton(wakeLabel(), false, v -> {
            // 합성 터치가 닿아도 이름 호출을 켜지 않습니다.
            if (OverlayService.syntheticTapActive()) return;
            boolean now = !getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                    .getBoolean("wake_listening", false);
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("wake_listening", now).commit();
            if (!now) OverlayService.stopWakeListeningNow();
            if (OverlayService.isRunning()) {
                try {
                    Intent wakeSvc = new Intent(this, OverlayService.class);
                    // 켤 때만 사용자가 직접 띄운 것으로 봅니다. 끌 때
                    // user_launch를 보내면 숨김·종료 억제가 풀려 늦은
                    // 신호가 마이크를 되살릴 수 있습니다.
                    if (now) wakeSvc.putExtra("user_launch", true);
                    startService(wakeSvc);
                }
                catch (Exception ignored) { }
            }
            wakeButton[0].setText(wakeLabel());
            status.setText(now
                    ? "이름 부르기 듣기를 켰어요. 다만 이 버전은 설치 차단을 피하려고 접근성 권한을 빼서, 상시로 이름을 듣는 기능은 동작하지 않아요. 하고 싶은 말은 " + petName() + "를 두 번 눌러 주세요. 그때 바로 들을게요."
                    : "이름 부르기 듣기를 껐어요. 마이크는 바로 꺼졌어요. " + petName() + "를 두 번 누르면 그때만 들을게요.");
        });
        // 이름 부르기 버튼은 숨깁니다(사용자 결정 2026-12-17).
        // 접근성을 다시 켜지 않으므로 상시 이름 듣기는 동작하지 않고,
        // 두 번 눌러 말하기만 씁니다. 켜져 있던 설정도 꺼 둡니다.
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                .putBoolean("wake_listening", false).commit();
        wakeButton[0].setVisibility(android.view.View.GONE);
        // 말하기 방식: 공공장소이면 말풍선으로만, 음성 가능이면 음성으로 말합니다.
        // 유튜브·넷플릭스·인스타 같은 영상 앱을 쓰거나 소리가 꺼져 있으면
        // 어느 쪽을 골랐어도 말풍선으로만 말합니다.
        final Button[] placeButton = new Button[1];
        placeButton[0] = bigButton(placeLabel(), false, v -> {
            String now = SpeechGate.placeMode(this);
            String next = "voice".equals(now) ? "public" : "voice";
            SpeechGate.setPlaceMode(this, next);
            placeButton[0].setText(placeLabel());
            status.setText("public".equals(next)
                    ? "말풍선으로 해 줄게요. " + petName() + "가 말풍선으로만 말할게요."
                    : "음성으로 말해 줄게요. 소리 나는 앱을 쓰거나 소리가 꺼져 있으면 말풍선으로만 말할게요.");
        });
        root.addView(placeButton[0]);
        // 교통 알림: 기본은 꺼져 있고, 사용자가 켜야만 울립니다.
        final Button[] transitButton = new Button[1];
        transitButton[0] = bigButton(transitLabel(), false, v -> {
            boolean now = !TransitAlert.isAlertOn(this);
            TransitAlert.setAlertOn(this, now);
            transitButton[0].setText(transitLabel());
            status.setText(now
                    ? "교통 알림을 켰어요. 평일 아침 6시 35분에 5627번 버스(금천평생학습관·독산초등학교에서 구로디지털단지역 방향), 6시 55분에 구로디지털단지역 잠실 방향 지하철, 일요일 낮 12시 20분에 버스를 알려 드릴게요. 토요일은 쉬어요."
                    : "교통 알림을 껐어요.");
        });
        root.addView(transitButton[0]);
        root.addView(bigButton("버스·지하철 실시간 열쇠 넣기", false, v -> {
            android.widget.EditText input = new android.widget.EditText(this);
            input.setFocusable(true);
            input.setFocusableInTouchMode(true);
            input.setHint("공공데이터 열쇠를 붙여 넣어 주세요");
            input.setInputType(android.text.InputType.TYPE_CLASS_TEXT
                    | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
            new AlertDialog.Builder(this)
                    .setTitle("실시간 도착 열쇠")
                    .setMessage("무료 공공데이터 열쇠를 넣으면 버스·지하철 실시간 도착을 "
                            + "바로 알려 드려요. 열쇠는 이 기기 안에 저장하고, 실시간 조회할 때만 공공데이터 서버로 보내요. "
                            + "버스 열쇠와 지하철 열쇠 중 가진 것을 넣으면 돼요.")
                    .setView(input)
                    .setPositiveButton("버스 열쇠로 저장", (d, w) -> {
                        boolean saved = TransitAlert.saveBusServiceKey(
                                this, input.getText().toString());
                        status.setText(saved
                                ? "버스 실시간 열쇠를 이 기기 안에 저장했어요."
                                : "열쇠가 비어 있어 저장하지 않았어요. 있던 열쇠는 그대로예요.");
                    })
                    .setNeutralButton("지하철 열쇠로 저장", (d, w) -> {
                        boolean saved = TransitAlert.saveSubwayKey(
                                this, input.getText().toString());
                        status.setText(saved
                                ? "지하철 실시간 열쇠를 이 기기 안에 저장했어요."
                                : "열쇠가 비어 있어 저장하지 않았어요. 있던 열쇠는 그대로예요.");
                    })
                    .setNegativeButton("취소", null)
                    .show();
        }));
        if (NOTIFICATION_LISTENER_BUILT_IN) {
        root.addView(bigButton("알림 말풍선 켜기 (카카오톡 등)", false, v -> {
            new AlertDialog.Builder(this)
                    .setTitle("알림 말풍선을 켜 주세요")
                    .setMessage("카카오톡 같은 주요 알림이 오면 " + petName() + "가 옆에서 작은 말풍선으로 "
                            + "짧게 알려 드려요. 소리 내어 읽지 않아요.\n\n"
                            + "알림 내용은 저장하지 않고 밖으로 보내지 않아요. "
                            + "금융 앱 알림과 인증번호는 읽지 않아요.\n\n"
                            + "설정에서 동치미 알림 말풍선을 허용해 주세요. "
                            + "끄고 싶으면 같은 화면에서 끄면 돼요.")
                    .setPositiveButton("설정 열기", (d, w) -> {
                        try {
                            startActivity(new Intent(
                                    "android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
                        } catch (Exception ignored) { }
                    })
                    .setNegativeButton("취소", null)
                    .show();
        }));
        }
        root.addView(bigButton("개인정보처리방침 보기", false, v -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW,
                        android.net.Uri.parse(Flavor.PRIVACY_URL)));
            } catch (Exception ignored) { }
        }));
        // 대파 AI 고유 번호 배정: 동치미는 앱 이름이고, 배정된 대파 AI마다
        // 고유 번호와 이름이 따로 있습니다. 삼성 패드 000002의 이름은 무파입니다.
        root.addView(bigButton("대파 AI 고유 번호 배정", false, v -> {
            android.widget.EditText input = new android.widget.EditText(this);
            input.setFocusable(true);
            input.setFocusableInTouchMode(true);
            input.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
            input.setHint("고유 번호를 적어 주세요 (예: 000002)");
            String current = DaepaRegistry.assignedId(this);
            if (!current.isEmpty()) input.setText(current);
            new AlertDialog.Builder(this)
                    .setTitle("대파 AI 고유 번호 배정")
                    .setMessage("pasesip에서 배정받은 고유 번호를 적으면 이 기기의 대파 AI 이름과 "
                            + "발 밑 번호가 그 배정대로 나와요. 번호는 이 기기 안에만 저장해요. "
                            + "로그인과 배정은 고유 번호와 구독 확인에만 쓰고, 카드 번호·계좌 비밀번호·인증번호는 받지 않아요.")
                    .setView(input)
                    .setPositiveButton("배정 저장", (d, w) -> {
                        String id = DaepaRegistry.normalizeId(input.getText().toString());
                        if (id.isEmpty()) {
                            Toast.makeText(this, "고유 번호를 적어 주세요.", Toast.LENGTH_SHORT).show();
                            return;
                        }
                        DaepaRegistry.assign(this, id);
                        status.setText("대파 AI 고유 번호를 배정했어요. 지금 이름은 "
                                + NameStore.name(this) + "예요.");
                        refreshName();
                        refreshCharacter();
                    })
                    .setNegativeButton("취소", null)
                    .show();
        }));

        if (ACCESSIBILITY_BUILT_IN) {
        TextView chatTapTitle = new TextView(this);
        chatTapTitle.setText("화면 눌러 주기 (학습)");
        chatTapTitle.setTextSize(24);
        chatTapTitle.setTextColor(Color.rgb(60, 40, 35));
        chatTapTitle.setPadding(0, dp(26), 0, dp(8));
        root.addView(chatTapTitle);
        TextView chatTapHint = new TextView(this);
        chatTapHint.setText("“" + petName() + "야 친누나 채팅 눌러”나 “토스증권 눌러줘”라고 말하면, "
                + petName() + "가 그 자리로 가서 “이거?” 하고 팔을 들어 톡 눌러 줘요. "
                + "그러려면 접근성 허용이 한 번 필요해요. 자주 누르는 이름과 자리만 이 기기 안에 기억해 다음에 더 빨리 찾고, 밖으로 보내지 않아요. "
                + "보내기·결제·삭제·매수·매도는 누르지 않아요. 금융·결제·비밀번호 화면에서는 캐릭터·말풍선·음성·듣기·화면 읽기와 누르기가 멈추고, 잔고·거래 정보는 읽거나 말하지 않아요.");
        chatTapHint.setTextSize(19);
        chatTapHint.setTextColor(Color.rgb(90, 60, 55));
        chatTapHint.setLineSpacing(dp(4), 1f);
        root.addView(chatTapHint);
        chatTapStatus = new TextView(this);
        chatTapStatus.setTextSize(19);
        chatTapStatus.setTextColor(Color.rgb(90, 60, 55));
        chatTapStatus.setPadding(0, dp(8), 0, 0);
        root.addView(chatTapStatus);
        root.addView(bigButton("화면 눌러 주기 켜기 (접근성)", true, v -> {
            new AlertDialog.Builder(this)
                    .setTitle("접근성을 켜 주세요")
                    .setMessage(petName() + "가 화면에서 말한 이름과 같은 글자나 아이콘을 찾아 눌러 주려면 "
                            + "접근성 허용이 필요해요.\n\n"
                            + "자주 누르는 이름과 자리만 이 기기 안에 기억하고 밖으로 보내지 않아요. "
                            + "보내기, 결제, 삭제, 매수, 매도는 누르지 않아요. "
                            + "금융·결제·비밀번호 화면을 감지하면 캐릭터와 음성이 멈춰요.\n\n"
                            + "처음 한 번만 순서대로 해 주세요.\n"
                            + "1. 설정 → 애플리케이션 → 동치미\n"
                            + "2. 오른쪽 위 점 세 개 ⋮ 누르기\n"
                            + "3. 제한된 설정 허용 누르기\n"
                            + "4. 접근성 → 설치된 앱\n"
                            + "5. 동치미 채팅 눌러 주기 → 켜기\n\n"
                            + "처음 한 번만 하면 업데이트해도 그대로 유지돼요.")
                    .setPositiveButton("제한된 설정 화면으로 가기", (d, w) -> openAccessibilityFlow())
                    .setNegativeButton("취소", null)
                    .show();
        }));
        }

        updateStatus = new TextView(this);
        updateStatus.setText("새 버전이 나오면 앱을 켤 때 알려 드려요. 링크를 복사할 필요 없어요.");
        updateStatus.setTextSize(19);
        updateStatus.setTextColor(Color.rgb(90, 60, 55));
        updateStatus.setLineSpacing(dp(4), 1f);
        updateStatus.setPadding(0, dp(16), 0, 0);
        root.addView(updateStatus);
        root.addView(bigButton("업데이트 확인", false, v -> {
            if (updateManager != null) updateManager.checkManually();
        }));

        TextView nameTitle = new TextView(this);
        nameTitle.setText("캐릭터 이름 짓기");
        nameTitle.setTextSize(24);
        nameTitle.setTextColor(Color.rgb(60, 40, 35));
        nameTitle.setPadding(0, dp(26), 0, dp(8));
        root.addView(nameTitle);
        nameLine = new TextView(this);
        nameLine.setTextSize(20);
        nameLine.setTextColor(Color.rgb(90, 60, 55));
        nameLine.setLineSpacing(dp(4), 1f);
        root.addView(nameLine);
        nameButton = bigButton("이름 짓기 (처음 무료)", true, v -> editName());
        root.addView(nameButton);


        TextView characterTitle = new TextView(this);
        characterTitle.setText("생년월일로 캐릭터 배정받기 (선택)");
        characterTitle.setTextSize(24);
        characterTitle.setTextColor(Color.rgb(60, 40, 35));
        characterTitle.setPadding(0, dp(26), 0, dp(8));
        root.addView(characterTitle);

        TextView characterHint = new TextView(this);
        characterHint.setText("생년월일을 넣으면 성향에 맞는 캐릭터를 골라 드려요. "
                + "재미로 보는 성향 표현일 뿐, 운세를 보장하지 않아요. "
                + "생년월일은 이 기기 안에만 저장되고 밖으로 보내지 않아요.");
        characterHint.setTextSize(19);
        characterHint.setTextColor(Color.rgb(90, 60, 55));
        characterHint.setLineSpacing(dp(4), 1f);
        root.addView(characterHint);

        characterLine = new TextView(this);
        characterLine.setTextSize(23);
        characterLine.setTextColor(Color.rgb(60, 40, 35));
        characterLine.setPadding(0, dp(14), 0, 0);
        root.addView(characterLine);

        characterTrait = new TextView(this);
        characterTrait.setTextSize(19);
        characterTrait.setTextColor(Color.rgb(90, 60, 55));
        characterTrait.setLineSpacing(dp(4), 1f);
        characterTrait.setPadding(0, dp(4), 0, dp(6));
        root.addView(characterTrait);

        characterPreview = new ImageView(this);
        try { characterPreview.setImageResource(R.drawable.happy); } catch (Throwable ignored) { }
        int charPreviewW = Math.min(dp(170), Math.max(dp(80),
                getResources().getDisplayMetrics().widthPixels - dp(72)));
        LinearLayout.LayoutParams previewLp =
                new LinearLayout.LayoutParams(charPreviewW,
                        Math.round(charPreviewW * 640f / 512f));
        previewLp.gravity = Gravity.CENTER_HORIZONTAL;
        root.addView(characterPreview, previewLp);

        root.addView(bigButton("생년월일 고르기", false, v -> pickBirth()));
        root.addView(bigButton("배정받기", true, v -> assignCharacter()));
        changeCharacterButton = bigButton("캐릭터 바꾸기", false, v -> changeCharacter());
        root.addView(changeCharacterButton);
        clearBirthButton = bigButton("생년월일 지우기", false, v -> {
            CharacterStore.clearBirth(this);
            selectedBirth = "";
            refreshCharacter();
            characterState.setText("생년월일을 지웠어요. 배정받은 캐릭터는 그대로예요.");
        });
        root.addView(clearBirthButton);
        root.addView(bigButton("기록과 학습한 자리 지우기", false, v -> {
            // 기분·일기·기록·장보기·주차와 자주 누르는 이름·자리를 이 기기에서 지웁니다.
            android.content.SharedPreferences prefs =
                    getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
            android.content.SharedPreferences.Editor editor = prefs.edit();
            for (String key : prefs.getAll().keySet()) {
                if (key.startsWith("record_") || key.startsWith("mood_")
                        || key.startsWith("diary_") || key.equals("shopping")
                        || key.startsWith("habit_")
                        || key.startsWith("today_todo_")
                        || key.equals("parking")) {
                    editor.remove(key);
                }
            }
            editor.apply();
            getSharedPreferences("dongchimi_tap_learn", MODE_PRIVATE)
                    .edit().clear().apply();
            characterState.setText("기록과 학습한 자리를 지웠어요.");
        }));

        characterState = new TextView(this);
        characterState.setTextSize(19);
        characterState.setTextColor(Color.rgb(90, 60, 55));
        characterState.setLineSpacing(dp(4), 1f);
        characterState.setPadding(0, dp(10), 0, 0);
        root.addView(characterState);

        TextView changeHint = new TextView(this);
        changeHint.setText("무료 사용자는 배정받은 캐릭터를 써요. "
                + "원하는 캐릭터로 바꾸는 선택은 VIP 결제 시에만 열려요. 아직 결제 연결은 하지 않았어요.");
        changeHint.setTextSize(19);
        changeHint.setTextColor(Color.rgb(90, 60, 55));
        changeHint.setLineSpacing(dp(4), 1f);
        changeHint.setPadding(0, dp(8), 0, 0);
        root.addView(changeHint);

        TextView guideTitle = new TextView(this);
        guideTitle.setText("이렇게 써요");
        guideTitle.setTextSize(24);
        guideTitle.setTextColor(Color.rgb(60, 40, 35));
        guideTitle.setPadding(0, dp(26), 0, dp(8));
        root.addView(guideTitle);

        TextView guide = new TextView(this);
        guide.setText(
                "· " + petName() + "를 한 번 누르면 춤추고, 두 번 누르면 말을 들어요. “카카오톡 열어 줘”라고 말해 보세요.\n"
                        + "· " + petName() + "를 4초 이상 꾹 누르면 이 설정 화면이 열려요. 두 번 누르면 말을 들어요.\n"
                        + "· " + petName() + "를 끌면 원하는 자리로 옮겨져요.\n"
                        + "· 버스 이름만 말해도 도착을 찾아 드려요. 역에 도착하면 \"역 도착했어\"라고 말해 주세요. 어느 방향인지 묻고, 방향을 누르면 그 방향 지하철 도착을 알려 드려요.\n"
                        + "· 가만히 두면 " + petName() + "가 화면 가장자리와 아래쪽을 자유롭게 돌아다녀요.\n"
                        + "· 보내기, 결제, 삭제는 " + petName() + "가 혼자 하지 않아요. 카드 번호·계좌 비밀번호·인증번호는 보거나 듣거나 기억하지 않아요.\n"
                        + "· 알림창의 “" + petName() + " 숨기기”로도 숨길 수 있어요.\n"
                        + "· 생년월일을 넣으면 사주 성향에 맞는 캐릭터를 배정받아요. 원하는 캐릭터로 바꾸는 선택은 VIP 결제 시에만 열려요.\n\n"
                        + "처음 한 번은 “다른 앱 위에 표시” 허용이 필요해요. "
                        + "허용 화면에서 동치미를 켜고 돌아오면 " + petName() + "가 바로 뜨고 이 화면은 자동으로 내려가요.");
        guide.setTextSize(19);
        guide.setTextColor(Color.rgb(90, 60, 55));
        guide.setLineSpacing(dp(4), 1f);
        root.addView(guide);

        TextView privacyTitle = new TextView(this);
        privacyTitle.setText("개인정보와 권한");
        privacyTitle.setTextSize(24);
        privacyTitle.setTextColor(Color.rgb(60, 40, 35));
        privacyTitle.setPadding(0, dp(26), 0, dp(8));
        root.addView(privacyTitle);

        TextView privacy = new TextView(this);
        privacy.setText(
                "· 다른 앱 위에 표시: " + petName() + "를 바탕화면과 다른 앱 위에 띄우기 위해서만 써요. 허용하지 않으면 " + petName() + "가 뜨지 않아요.\n"
                        + "· 마이크: " + petName() + "를 두 번 누르면 바로 듣기 시작해요. 처음 한 번만 마이크 허용을 물어봐요. 음성은 기기 제공자의 음성 인식으로 처리될 수 있고, 동치미는 목소리를 저장하지 않아요. 앱을 끄면 오버레이와 음성 흐름도 함께 꺼져요.\n"
                        + "· 생년월일: 선택 입력이에요. 캐릭터 배정에만 쓰고 이 기기 안에만 저장해요. 위에서 지울 수 있어요.\n"
                        + "· 보내기, 결제, 삭제, 송금은 " + petName() + "가 혼자 하지 않아요. 결제는 사용자가 결제 앱이나 비밀번호로 직접 확인해요.\n"
                        + "· 금융·결제 앱을 대신 열어 줄 때는 캐릭터와 음성이 먼저 숨고 조용해져요.\n"
                        + "· 알림 말풍선과 화면 눌러 주기는 이 버전에 넣지 않았어요(설치 차단을 피하려고 접근성·알림 접근 권한을 빼었어요).\n"
                        + "· 기록: 기분·일기·장보기 같은 기록은 이 기기 안에만 적어요. 위 버튼으로 지울 수 있어요.\n"
                        + "· 실시간 열쇠: 버스·지하철 공공데이터 열쇠는 이 기기 안에 저장하고, 실시간 조회할 때만 공공데이터 서버로 보내요.\n"
                        + "· 인터넷: 새 버전 확인과 업데이트 받기에 써요. 검색·번역·버스·노래를 부탁하면 그 검색어가 네이버·구글·유튜브·파파고로 전달돼요. 그 밖의 개인정보는 보내지 않아요.");
        privacy.setTextSize(19);
        privacy.setTextColor(Color.rgb(90, 60, 55));
        privacy.setLineSpacing(dp(4), 1f);
        root.addView(privacy);

        TextView version = new TextView(this);
        try {
            version.setText("동치미 " + getPackageManager()
                    .getPackageInfo(getPackageName(), 0).versionName);
        } catch (Exception e) {
            version.setText("동치미");
        }
        version.setTextSize(16);
        version.setTextColor(Color.rgb(160, 130, 125));
        version.setGravity(Gravity.CENTER);
        version.setPadding(0, dp(28), 0, 0);
        root.addView(version);

        setContentView(scroll);
        // 설정 화면이 실제로 떴음을 기록합니다. 다음 실행 때
        // "뜨기 전에 멈춤"으로 잘못 기록하지 않기 위해서입니다.
        try {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                .putLong("main_shown_at", System.currentTimeMillis()).commit();
        } catch (Throwable ignored) { }
        // 업데이트 뒤에도 이미 한 설정 안내를 다시 하지 않습니다.
        micAskedInGuide = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("mic_guide_done", false);
        locAskedInGuide = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("loc_guide_done", false);
        accessibilitySkipped = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("accessibility_guide_done", false);
        selectedBirth = CharacterStore.birth(this);
        refreshStatus();
        refreshName();
        refreshCharacter();
        // 기기 TTS 기계음은 켜지 않습니다. 제작 음성만 씁니다.
        // 앱이 켜질 때 새 버전을 조용히 확인합니다. 첫 화면이 뜬 뒤에 합니다.
        safePost(scroll, () -> { try {
            updateManager = new UpdateManager(this);
            updateManager.setStatusListener(text -> {
                if (updateStatus != null) updateStatus.setText(text);
            });
            if (!Flavor.PLAY) updateManager.checkOnStart();
        } catch (Throwable t) {
            CrashKeeper.save(this, "main-update-check", t);
        } }, 2500);
    }


    private void refreshName() {
        if (nameLine == null) return;
        boolean set = NameStore.isSet(this);
        nameLine.setText(set
                ? "지금 이름은 " + NameStore.name(this) + "예요. 이름을 바꿀 때마다 결제가 필요해요. 아직 결제 연결은 하지 않았고 가격은 정하지 않았어요."
                : "처음 이름 정하기는 무료예요. 그다음부터는 이름을 바꿀 때마다 결제가 필요해요.");
        nameButton.setText(set ? "이름 바꾸기 (결제 예정)" : "이름 짓기 (처음 무료)");
    }

    private void editName() {
        if (NameStore.isSet(this)) {
            showSafely(new AlertDialog.Builder(this)
                    .setTitle("이름 바꾸기는 결제 예정이에요")
                    .setMessage("처음 이름 정하기는 무료였어요.\n"
                            + "그다음부터는 이름을 바꿀 때마다 결제가 필요해요.\n"
                            + "아직 결제 연결은 하지 않았고 가격은 정하지 않았어요.")
                    .setPositiveButton("확인", null));
            return;
        }
        EditText input = new EditText(this);
        input.setFocusable(true);
        input.setFocusableInTouchMode(true);
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT);
        input.setHint("이름을 적어 주세요");
        input.setSingleLine(true);
        input.setTextSize(22);
        int pad = dp(24);
        input.setPadding(pad, dp(16), pad, dp(8));
        showSafely(new AlertDialog.Builder(this)
                .setTitle("이름 짓기 (처음 무료)")
                .setMessage("처음 한 번은 무료로 정할 수 있어요. 그다음 변경부터는 결제가 필요해요.")
                .setView(input)
                .setPositiveButton("이 이름으로 정하기", (d, w) -> {
                    String name = input.getText().toString().trim();
                    if (name.length() < 2 || name.length() > 8) {
                        Toast.makeText(this,
                                "이름은 두 글자부터 여덟 글자까지 정해 주세요.",
                                Toast.LENGTH_SHORT).show();
                        return;
                    }
                    if (NameStore.isBlockedName(name)) {
                        showSafely(new AlertDialog.Builder(this)
                                .setTitle("그 이름은 정할 수 없어요")
                                .setMessage("시리, 지니, 빅스비, 클로바 같은 음성 AI 서비스 이름과"
                                        + " 흔한 사람 이름은 캐릭터 이름으로 정할 수 없어요.\n"
                                        + "다른 이름을 정해 주세요.")
                                .setPositiveButton("다른 이름 정하기", (d2, w2) -> editName())
                                .setNegativeButton("취소", null));
                        return;
                    }
                    if (NameStore.setFirst(this, name)) {
                        refreshName();
                        refreshCharacter();
                        OverlayService.refreshCharacter();
                        Toast.makeText(this, "이름을 " + name + "로 정했어요.", Toast.LENGTH_SHORT).show();
                    }
                })
                .setNegativeButton("취소", null));
    }

    private void pickBirth() {
        Calendar now = Calendar.getInstance();
        int year = now.get(Calendar.YEAR) - 20;
        int month = now.get(Calendar.MONTH);
        int day = now.get(Calendar.DAY_OF_MONTH);
        String saved = selectedBirth;
        if (saved != null && saved.length() == 10) {
            try {
                year = Integer.parseInt(saved.substring(0, 4));
                month = Integer.parseInt(saved.substring(5, 7)) - 1;
                day = Integer.parseInt(saved.substring(8, 10));
            } catch (NumberFormatException ignored) {
            }
        }
        DatePickerDialog dialog = new DatePickerDialog(this, (view, y, m, d) -> {
            selectedBirth = String.format(java.util.Locale.KOREA,
                    "%04d-%02d-%02d", y, m + 1, d);
            characterState.setText(y + "년 " + (m + 1) + "월 " + d
                    + "일을 골랐어요. 배정받기를 눌러 주세요.");
        }, year, month, day);
        dialog.getDatePicker().setMaxDate(now.getTimeInMillis());
        Calendar oldest = Calendar.getInstance();
        oldest.set(1900, Calendar.JANUARY, 1);
        dialog.getDatePicker().setMinDate(oldest.getTimeInMillis());
        if (!alive()) return;
        try {
            dialog.show();
        } catch (Throwable t) {
            CrashKeeper.save(this, "main-birth-dialog", t);
        }
    }

    private void assignCharacter() {
        CharacterStore.Character character = CharacterStore.assign(selectedBirth);
        if (character == null) {
            characterState.setText("생년월일을 먼저 골라 주세요.");
            return;
        }
        CharacterStore.Character current = CharacterStore.saved(this);
        if (current != null && !current.id.equals(character.id)) {
            refreshCharacter();
            showVipLock();
            return;
        }
        CharacterStore.saveAssignment(this, selectedBirth, character);
        refreshCharacter();
        characterState.setText("배정했어요. 생년월일은 이 기기 안에만 저장했어요.");
        OverlayService.refreshCharacter();
        showCharacterResult(character, "배정받았어요.");
    }

    private void changeCharacter() {
        showVipLock();
    }

    private void showVipLock() {
        StringBuilder list = new StringBuilder();
        for (CharacterStore.Character c : CharacterStore.CHARACTERS) {
            list.append("· ").append(c.name).append(" — ").append(c.trait).append("\n");
        }
        showSafely(new AlertDialog.Builder(this)
                .setTitle("VIP에서만 고를 수 있어요")
                .setMessage("무료 사용자는 사주 성향으로 배정받은 캐릭터를 써요.\n"
                        + "원하는 캐릭터로 바꾸는 선택은 VIP 결제 시에만 열려요.\n"
                        + "아직 결제 연결은 하지 않았어요.\n\n"
                        + "고를 수 있는 캐릭터 " + CharacterStore.CHARACTERS.length + "개\n"
                        + list.toString())
                .setPositiveButton("확인", null));
        characterState.setText("원하는 캐릭터로 바꾸는 선택은 VIP 결제 시에만 열려요.");
        refreshCharacter();
    }

    private void refreshCharacter() {
        if (characterLine == null) return;
        CharacterStore.Character character = CharacterStore.saved(this);
        if (character == null) {
            characterLine.setText("아직 배정받지 않았어요.");
            characterLine.setTextColor(Color.rgb(60, 40, 35));
            characterTrait.setText("넣지 않아도 " + petName() + "로 그대로 쓸 수 있어요.");
            changeCharacterButton.setEnabled(true);
            changeCharacterButton.setText("캐릭터 바꾸기 (VIP)");
            changeCharacterButton.setAlpha(1f);
        } else {
            characterLine.setText(NameStore.name(this) + " · " + character.name);
            characterLine.setTextColor(character.color);
            characterTrait.setText(character.trait
                    + "이에요. 재미로 보는 성향 표현이에요.");
            changeCharacterButton.setEnabled(true);
            changeCharacterButton.setText("캐릭터 바꾸기 (VIP)");
            changeCharacterButton.setAlpha(1f);
        }
        CharacterStore.applyCharacter(petPreview, character, R.drawable.idle);
        CharacterStore.applyCharacter(characterPreview, character, R.drawable.happy);
        if (characterPreview != null) {
            characterPreview.setContentDescription(character == null
                    ? NameStore.name(this) : NameStore.name(this) + " · " + character.name);
        }
        boolean hasBirth = CharacterStore.birth(this).length() > 0;
        clearBirthButton.setEnabled(hasBirth);
        clearBirthButton.setAlpha(hasBirth ? 1f : 0.45f);
    }

    private void showCharacterResult(CharacterStore.Character character, String title) {
        ImageView image = new ImageView(this);
        CharacterStore.applyCharacter(image, character, R.drawable.happy);
        image.setPadding(dp(24), dp(12), dp(24), 0);
        showSafely(new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(NameStore.name(this) + " · " + character.name + "\n" + character.trait
                        + "이에요.\n망토 색이 바뀐 " + NameStore.name(this) + "가 화면 위에 떠요.")
                .setView(image)
                .setPositiveButton("확인", null));
    }

    private Button bigButton(String text, boolean primary, android.view.View.OnClickListener click) {
        Button b = new Button(this);
        b.setLongClickable(false);
        b.setText(text);
        b.setTextSize(22);
        b.setAllCaps(false);
        b.setMinHeight(dp(76));
        b.setPadding(dp(16), dp(14), dp(16), dp(14));
        b.setTextColor(primary ? Color.WHITE : Color.rgb(200, 90, 80));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(primary ? Color.rgb(238, 110, 95) : Color.WHITE);
        bg.setCornerRadius(dp(18));
        if (!primary) bg.setStroke(dp(2), Color.rgb(238, 150, 140));
        b.setBackground(bg);
        // 버튼 처리 중 오류가 나도 앱이 꺼지지 않게 감쌉니다.
        b.setOnClickListener(view -> {
            try {
                click.onClick(view);
            } catch (Throwable t) {
                CrashKeeper.save(this, "main-button", t);
                if (status != null) status.setText("이 버튼을 처리하지 못했어요. 이유: "
                        + t.getClass().getSimpleName());
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        b.setLayoutParams(lp);
        return b;
    }

    private String placeLabel() {
        String mode = SpeechGate.placeMode(this);
        if ("public".equals(mode)) return "말하기 방식: 말풍선으로 해 줄게요";
        if ("voice".equals(mode)) return "말하기 방식: 음성으로 말해 줄게요";
        return "말하기 방식 정하기 (말풍선 / 음성)";
    }

    private String transitLabel() {
        return TransitAlert.isAlertOn(this)
                ? "교통 알림 켜짐 (평일 06:35·06:55, 일요일 12:20) — 누르면 끄기"
                : "교통 알림 꺼짐 — 누르면 켜기";
    }

    private String wakeLabel() {
        boolean on = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("wake_listening", false);
        return on ? "이름 부르면 대답하기: 켜짐 (끄려면 누르기)"
                : "이름 부르면 대답하기: 꺼짐 (켜려면 누르기)";
    }

    private void speakGuide(String text) {
        if (!SpeechGate.shouldSpeak(this, false)) {
            // 공공장소이거나 소리가 꺼져 있으면 음성으로 읽지 않고 글자로만 보여 줍니다.
            pendingGuideSpeech = null;
            return;
        }
        // 제작 음성이 있는 짧은 안내만 목소리로 말하고,
        // 나머지는 화면 글자로만 보여 줍니다.
        CraftedVoice.play(this, text, null);
    }

    /** 딸기 말풍선처럼 큰 글자로 단계 안내를 보여 주고 음성으로도 읽어 줍니다. */
    private void showGuideBubble(String step, String bubble, String detail,
                                 String goLabel, Runnable go, Runnable skip) {
        status.setText(step + " " + bubble);
        speakGuide(bubble + " 아래 큰 버튼을 눌러 주세요.");
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(dp(28), dp(18), dp(28), dp(22));
        box.setBackgroundColor(Color.WHITE);
        ImageView pet = new ImageView(this);
        pet.setImageResource(R.drawable.idle);
        pet.setScaleType(ImageView.ScaleType.FIT_CENTER);
        box.addView(pet, new LinearLayout.LayoutParams(dp(112), dp(140)));
        TextView stepView = new TextView(this);
        stepView.setText(step);
        stepView.setTextSize(22);
        stepView.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        stepView.setTextColor(Color.rgb(200, 70, 55));
        stepView.setGravity(Gravity.CENTER);
        stepView.setPadding(0, dp(6), 0, 0);
        box.addView(stepView);
        TextView bubbleView = new TextView(this);
        bubbleView.setText(bubble);
        bubbleView.setTextSize(32);
        bubbleView.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        bubbleView.setTextColor(Color.rgb(45, 30, 25));
        bubbleView.setGravity(Gravity.CENTER);
        bubbleView.setLineSpacing(dp(6), 1f);
        bubbleView.setPadding(0, dp(8), 0, 0);
        box.addView(bubbleView);
        TextView detailView = new TextView(this);
        detailView.setText(detail);
        detailView.setTextSize(22);
        detailView.setTextColor(Color.rgb(70, 45, 40));
        detailView.setGravity(Gravity.CENTER);
        detailView.setLineSpacing(dp(7), 1f);
        detailView.setPadding(0, dp(14), 0, dp(6));
        box.addView(detailView);
        TextView pressView = new TextView(this);
        pressView.setText("아래 큰 버튼을 눌러 주세요 ↓");
        pressView.setTextSize(24);
        pressView.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        pressView.setTextColor(Color.rgb(200, 70, 55));
        pressView.setGravity(Gravity.CENTER);
        pressView.setPadding(0, dp(10), 0, dp(4));
        box.addView(pressView);

        // 버튼을 창 아래쪽 작은 글자로 두지 않고, 창 안에 크게 넣습니다.
        // 한눈에 보이고 손가락으로 누르기 쉽게 합니다.
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setCancelable(false)
                .create();
        Button goButton = bigButton("▶  " + goLabel, true, v -> {
            dialog.dismiss();
            try { go.run(); }
            catch (Throwable t) {
                CrashKeeper.save(this, "main-guide-go", t);
                status.setText("설정 화면을 열지 못했어요. 이유: "
                        + CrashKeeper.describe(t));
            }
        });
        goButton.setTextSize(28);
        goButton.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        goButton.setMinHeight(dp(92));
        box.addView(goButton);
        if (skip != null) {
            Button skipButton = bigButton("나중에 할게요", false, v -> {
                dialog.dismiss();
                try { skip.run(); }
                catch (Throwable t) {
                    CrashKeeper.save(this, "main-guide-skip", t);
                    status.setText("시작하지 못했어요. 이유: "
                            + CrashKeeper.describe(t)
                            + ". 시작하기를 다시 눌러 주세요.");
                }
            });
            skipButton.setTextSize(20);
            skipButton.setMinHeight(dp(64));
            box.addView(skipButton);
        }
        // 내용이 길어도 글자가 겹치지 않게 스크롤되게 합니다.
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.addView(box, new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
                android.widget.FrameLayout.LayoutParams.WRAP_CONTENT));
        dialog.setView(scroll);
        if (!alive()) return;
        try {
            dialog.show();
        } catch (Throwable t) {
            CrashKeeper.save(this, "main-guide-dialog", t);
            return;
        }
        // 패드에서도 창이 넓게 보이게 합니다.
        if (dialog.getWindow() != null) {
            int screenW = getResources().getDisplayMetrics().widthPixels;
            dialog.getWindow().setLayout(
                    Math.max(dp(160), Math.min(screenW - dp(32), dp(640))),
                    android.view.WindowManager.LayoutParams.WRAP_CONTENT);
        }
    }

    private String petName() { return NameStore.name(this); }

    /** 버튼 하나로 앱 정보(제한된 설정 허용) → 접근성 화면까지 이어서 엽니다. */
    private void openAccessibilityFlow() {
        if (ChatTapService.isEnabled(this)) {
            status.setText("화면 눌러 주기가 이미 켜져 있어요. 업데이트해도 그대로 유지돼요.");
            return;
        }
        accessibilityStage = 1;
        awaitingGuideReturn = true;
        status.setText("앱 정보 화면을 열게요. 오른쪽 위 점 세 개에서 제한된 설정 허용을 누르고 돌아와 주세요. 돌아오면 접근성 화면을 바로 열게요.");
        try {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            accessibilityStage = 2;
            try {
                startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            } catch (Exception ignored) {
                accessibilityStage = 0;
                awaitingGuideReturn = false;
                status.setText("설정 화면을 열지 못했어요. 다시 눌러 주세요.");
            }
        }
    }

    private void startPet() {
        pendingStart = true;
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", false).commit();

        // 1단계: 다른 앱 위에 표시
        if (!Settings.canDrawOverlays(this)) {
            showGuideBubble("1단계 / 2단계",
                    "이거 켜 주세요. 다른 앱 위에 표시예요.",
                    petName() + "가 바탕화면 위에 뜨려면 이 허용이 필요해요.\n"
                            + "다음 화면에서 동치미를 켜고 돌아와 주세요.\n"
                            + "돌아오면 " + petName() + "가 다음 단계를 알려 줘요.",
                    "켜는 화면으로 가기",
                    () -> {
                        awaitingGuideReturn = true;
                        try {
                            startActivityForResult(new Intent(
                                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                    Uri.parse("package:" + getPackageName())), REQ_OVERLAY);
                        } catch (Exception e) {
                            awaitingGuideReturn = false;
                            status.setText("설정 화면을 열지 못했어요. 다시 눌러 주세요.");
                        }
                    },
                    () -> {
                        pendingStart = false;
                        status.setText("다른 앱 위에 표시를 켜야 " + petName() + "가 떠요. 준비되면 시작하기를 다시 눌러 주세요.");
                    });
            return;
        }

        // 2단계: 마이크
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED && !micAskedInGuide) {
            showGuideBubble("2단계 / 2단계",
                    "이거 켜 주세요. 마이크예요.",
                    petName() + "가 말을 들으려면 마이크 허용이 필요해요.\n"
                            + "다음 창에서 허용을 눌러 주세요.\n"
                            + "목소리는 저장하지 않아요.",
                    "마이크 허용하기",
                    () -> {
                        micAskedInGuide = true;
                        // 허용 결과를 받은 뒤에만 안내 완료로 저장합니다.
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},
                                REQ_MIC_GUIDE);
                    },
                    () -> {
                        micAskedInGuide = true;
                        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                                .putBoolean("mic_guide_done", true).commit();
                        startPet();
                    });
            return;
        }

        // 3단계: 위치 (교통·근처 안내용, 선택)
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED && !locAskedInGuide) {
            showGuideBubble("3단계 / 3단계",
                    "위치를 켜면 가까운 정류장을 찾아요.",
                    "교통 안내와 근처 찾기에만 써요. 위치는 저장하지 않아요.\n"
                            + "안 켜도 " + petName() + "는 그대로 쓸 수 있어요.",
                    "위치 허용하기",
                    () -> {
                        locAskedInGuide = true;
                        requestPermissions(new String[]{
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION},
                                REQ_LOC_GUIDE);
                    },
                    () -> {
                        locAskedInGuide = true;
                        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                                .putBoolean("loc_guide_done", true).commit();
                        startPet();
                    });
            return;
        }

        // 이 버전은 설치 차단을 피하려고 접근성 서비스를 넣지 않았습니다.
        // 접근성 안내 단계에서 막히지 않고 바로 시작합니다.
        if (false && !ChatTapService.isEnabled(this) && !accessibilitySkipped) {
            showGuideBubble("3단계 / 3단계",
                    "이거 켜 주세요. 화면 눌러 주기예요.",
                    petName() + "가 글씨를 찾아가서 톡 눌러 주려면 필요해요.\n\n"
                            + "처음 한 번만 순서대로 해 주세요.\n"
                            + "1. 설정 → 애플리케이션 → 동치미\n"
                            + "2. 오른쪽 위 점 세 개 ⋮ 누르기\n"
                            + "3. 제한된 설정 허용 누르기\n"
                            + "4. 접근성 → 설치된 앱\n"
                            + "5. 동치미 채팅 눌러 주기 → 켜기\n\n"
                            + "처음 한 번만 하면 업데이트해도 그대로 유지돼요.\n"
                            + "다 켜고 돌아오면 " + petName() + "가 바로 나와요.",
                    "켜는 화면으로 가기",
                    () -> openAccessibilityFlow(),
                    () -> {
                        accessibilitySkipped = true;
                        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                                .putBoolean("accessibility_guide_done", true).commit();
                        startPet();
                    });
            return;
        }

        launchPet();
    }

    private void launchPet() {
        launchPet(true);
    }

    private void launchPet(boolean moveBack) {
        // 알림 권한 창을 마이크 허용 직후에 겹쳐 띄우지 않습니다.
        // 허용 창이 겹치면 삼성 패드에서 앱이 튕겨나가는 일이 있어,
        // 알림 권한은 시작 흐름에서 묻지 않습니다. 허용하지 않아도
        // 무파는 뜨고, 알림은 시스템이 알아서 숨깁니다.
        Intent svc = new Intent(this, OverlayService.class);
        svc.putExtra("user_launch", true);
        try {
            // 포그라운드 서비스로 정식 시작합니다. 서비스는 곧바로
            // 알림을 띄워 포그라운드가 됩니다.
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(svc);
            else startService(svc);
        } catch (Throwable t) {
            CrashKeeper.save(this, "main-launch", t);
            status.setText(petName() + "를 띄우지 못했어요. 이유: "
                    + CrashKeeper.describe(t)
                    + ". 잠시 뒤에 다시 눌러 주세요.");
            return;
        }
        pendingStart = false;
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                .putBoolean("pet_started_once", true).commit();
        // 자동으로 뜬 뒤에도 숨기기 버튼을 바로 쓸 수 있게 상태를 다시 봅니다.
        if (status != null) {
            safePost(status, this::refreshStatus, 800);
        }
        // 안내 완료 상태는 지우지 않습니다. 업데이트할 때마다 다시 켜라고 하지 않기 위해서입니다.
        status.setText(petName() + "를 띄우는 중이에요. 설정 화면은 그대로 두고, 실제로 보이는지 확인할게요.");
        // 4.90: 시작을 마치면 시작 화면에 머물지 않고 홈으로 돌아가
        // 무파가 바로 보이게 합니다.
        if (moveBack) safePost(status, () -> moveTaskToBack(true), 900);
        // 실제로 보일 때만 떴다고 말합니다. 안 보이면 한 번 복구하고,
        // 그래도 안 보이면 이유를 짧게 보여 줍니다.
        safePost(status, () -> {
            if (OverlayService.isVisibleOnScreen()) {
                status.setText("다 켜졌어요. " + petName() + "가 화면 위에 떴어요.");
                speakGuide("다 켜졌어요. 저 왔어요.");
                Toast.makeText(this, petName() + "가 화면 위에 떴어요.",
                        Toast.LENGTH_SHORT).show();
                return;
            }
            OverlayService.recoverVisibility();
            safePost(status, () -> {
                if (OverlayService.isVisibleOnScreen()) {
                    status.setText("다 켜졌어요. " + petName() + "가 화면 위에 떴어요.");
                    Toast.makeText(this, petName() + "가 화면 위에 떴어요.",
                            Toast.LENGTH_SHORT).show();
                } else {
                    String reason = OverlayService.visibilityReason();
                    status.setText(petName() + "가 아직 화면에 안 보여요. " + reason
                            + ". 아래 시작하기를 다시 눌러 주세요.");
                    Toast.makeText(this, petName() + "가 아직 안 보여요. " + reason,
                            Toast.LENGTH_LONG).show();
                }
            }, 800);
        }, 1500);
    }

    private void refreshStatus() {
        if (status == null) return;
        boolean allowed = Settings.canDrawOverlays(this);
        boolean running = OverlayService.isRunning();
        if (!allowed) {
            status.setText("아직 허용이 필요해요. 아래 큰 버튼을 눌러 주세요.");
        } else if (running && OverlayService.isVisibleOnScreen()) {
            status.setText(petName() + "가 화면 위에 떠 있어요.");
        } else if (running) {
            status.setText(petName() + "가 아직 화면에 안 보여요. "
                    + OverlayService.visibilityReason() + ".");
        } else {
            android.content.SharedPreferences prefs =
                    getSharedPreferences("dongchimi_pet", MODE_PRIVATE);
            long crashAt = prefs.getLong("last_crash_at", 0L);
            String crashWhere = prefs.getString("last_crash_where", "");
            if (crashAt > 0 && System.currentTimeMillis() - crashAt < 86400000L
                    && crashWhere != null && !crashWhere.isEmpty()) {
                String crashType = prefs.getString("last_crash_type", "");
                status.setText("지난번 중단 이유를 기록했어요(" + crashWhere
                        + (crashType == null || crashType.isEmpty()
                                ? "" : " / " + crashType)
                        + "). 아래 시작하기를 다시 눌러 주세요.");
            } else {
                status.setText("허용은 되어 있어요. 아래 큰 버튼을 누르면 " + petName() + "가 떠요.");
            }
        }
        if (hideButton != null) {
            hideButton.setEnabled(running);
            hideButton.setAlpha(running ? 1f : 0.45f);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { onResumeInner(); }
        catch (Throwable t) {
            CrashKeeper.save(this, "main-onResume", t);
            if (status != null) status.setText("화면을 여는 중에 문제가 생겼어요. 이유: "
                    + CrashKeeper.describe(t));
        }
    }

    private void onResumeInner() {
        mainForeground = true;
        // 동치미 앱을 열었으면 금융 화면을 떠난 것으로 보고 딸기가 다시 나타납니다.
        ChatTapService.noteOwnMainForeground(getPackageName(),
                isInMultiWindowMode());
        // 분할 화면에서는 옆 창 확인이 끝난 경우에만 숨김을 풉니다.
        // 접근성이 살아 있으면 위 검사가 이미 풀거나 유지합니다.
        if (!isInMultiWindowMode()) OverlayService.clearFinanceGuard();
        // 설정 화면에서는 오버레이 딸기가 창을 가리지 않게 숨깁니다.
        OverlayService.setForegroundHidden(true, "main");
        refreshStatus();
        if (accessibilityStage == 1 && !ChatTapService.isEnabled(this)) {
            // 제한된 설정을 허용하고 돌아오면 접근성 화면을 바로 엽니다.
            accessibilityStage = 2;
            status.setText("이제 접근성 화면을 열게요. 설치된 앱에서 동치미 채팅 눌러 주기를 켜 주세요.");
            safePost(status, () -> {
                try {
                    startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                } catch (Exception ignored) {
                    accessibilityStage = 0;
                }
            }, 500);
        } else if (accessibilityStage == 2) {
            accessibilityStage = 0;
            if (ChatTapService.isEnabled(this)) {
                status.setText("화면 눌러 주기가 켜졌어요. 업데이트해도 그대로 유지돼요.");
                if (pendingStart) safePost(status, this::startPet, 400);
            }
        }
        if (chatTapStatus != null) {
            chatTapStatus.setText(ChatTapService.isEnabled(this)
                    ? "화면 눌러 주기가 켜져 있어요."
                    : "화면 눌러 주기가 아직 꺼져 있어요.");
        }
        if (updateManager != null) updateManager.onResume();
        // 이미 설정을 마친 뒤에는 앱을 열기만 하면 딸기가 다시 뜹니다.
        // 업데이트 뒤 접근성·오버레이를 매번 다시 켜게 하지 않기 위해서입니다.
        boolean hidden = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("pet_hidden", false);
        boolean setUpBefore = getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                .getBoolean("pet_started_once", false);
        // 재생성된 첫 복귀는 사용자가 새로 연 것이 아닙니다. 권한을
        // 다시 허용한 뒤 글자 크기만 바꿔도 상시 마이크가 되살아나지
        // 않게, 자동 띄우기와 무장 복귀를 이번 한 번만 건너뜁니다.
        boolean recreatedResume = recreatedFirstResume;
        recreatedFirstResume = false;
        boolean openSettings = getIntent() != null
                && getIntent().getBooleanExtra("open_settings", false);
        if (!openSettings && !hidden && setUpBefore
                && Settings.canDrawOverlays(this) && !pendingStart) {
            // 설정을 보러 연 경우까지 화면을 내려 버리지 않습니다.
            safePost(status, () -> {
                // 약속이 실행될 때 다시 봅니다. 그 사이 다른 앱으로
                // 나갔거나 숨겼으면 늦게 띄워 마이크를 되살리지 않습니다.
                boolean hiddenNow = getSharedPreferences("dongchimi_pet",
                        MODE_PRIVATE).getBoolean("pet_hidden", false);
                if (mainForeground && !hiddenNow) {
                    // 4.90: 한 번 시작한 뒤에는 앱 시작 화면을 반복하지 않고
                    // 바로 무파를 띄운 뒤 홈으로 돌아갑니다. 설정은 무파를
                    // 4초 꾹 눌러 엽니다.
                    if (!OverlayService.isRunning()) launchPet(false);
                    moveTaskToBack(true);
                }
            }, 400);
        }
        // 딸기가 이미 떠 있는데 권한 거둠·접근성 꺼짐으로 이름 호출
        // 무장이 풀린 경우, 사용자가 동치미를 직접 연 이 순간에만
        // 무장을 돌려줍니다. 권한을 다시 허용한 것만으로는 상시
        // 마이크가 되살아나지 않고, 직접 열어 확인한 뒤에만 켜집니다.
        // 숨긴 상태에서는 보내지 않습니다.
        if (!recreatedResume && !hidden && OverlayService.isRunning()
                && getSharedPreferences("dongchimi_pet", MODE_PRIVATE)
                        .getBoolean("wake_listening", false)) {
            try {
                Intent wakeSvc = new Intent(this, OverlayService.class);
                wakeSvc.putExtra("user_launch", true);
                startService(wakeSvc);
            } catch (Exception ignored) { }
        }
        // 허용 화면에서 돌아온 경우에만 기다리지 않고 바로 시작하고 화면을 내립니다.
        // 설정 화면을 열었을 때는 시작하기 버튼을 누를 때까지 그대로 둡니다.
        if (pendingStart && awaitingGuideReturn) {
            awaitingGuideReturn = false;
            // 설정 화면에서 돌아오면 다음 단계를 이어서 안내하거나 바로 시작합니다.
            safePost(status, () -> {
                boolean hiddenNow = getSharedPreferences("dongchimi_pet",
                        MODE_PRIVATE).getBoolean("pet_hidden", false);
                // 그 사이 알림에서 숨겼으면 늦은 약속이 숨김을 풀고
                // 딸기와 마이크를 되살리지 않습니다.
                if (hiddenNow) {
                    pendingStart = false;
                } else if (mainForeground) {
                    startPet();
                } else {
                    // 앞에 없을 때 실행하지 않고, 돌아오면 다시 봅니다.
                    awaitingGuideReturn = true;
                }
            }, 300);
        }
    }

    @Override
    protected void onDestroy() {
        CraftedVoice.stop();
        if (guideTts != null) {
            guideTts.stop();
            guideTts.shutdown();
            guideTts = null;
        }
        super.onDestroy();
    }

    @Override
    protected void onPause() {
        mainForeground = false;
        super.onPause();
        try { onPauseInner(); }
        catch (Throwable t) { CrashKeeper.save(this, "main-onPause", t); }
    }

    private void onPauseInner() {
        // 설정 화면을 벗어나면 딸기가 다시 바탕화면 위에 나타납니다.
        OverlayService.setForegroundHidden(false, "main");
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        try { onRequestPermissionsResultInner(requestCode, permissions, grantResults); }
        catch (Throwable t) {
            CrashKeeper.save(this, "main-permission-result", t);
            if (status != null) status.setText("권한 결과를 처리하지 못했어요. 이유: "
                    + CrashKeeper.describe(t));
        }
    }

    private void onRequestPermissionsResultInner(int requestCode, String[] permissions,
                                           int[] grantResults) {
        boolean hiddenNow = getSharedPreferences("dongchimi_pet",
                MODE_PRIVATE).getBoolean("pet_hidden", false);
        if (hiddenNow) {
            // 숨긴 뒤 늦은 결과로 딸기와 마이크를 되살리지 않습니다.
            pendingStart = false;
            return;
        }
        if (requestCode == REQ_LOC_GUIDE) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("loc_guide_done", true).commit();
            if (status != null) {
                safePost(status, () -> {
                    boolean hiddenLater = getSharedPreferences("dongchimi_pet",
                            MODE_PRIVATE).getBoolean("pet_hidden", false);
                    if (!hiddenLater && mainForeground && pendingStart) startPet();
                }, 700);
            }
        } else if (requestCode == 3) {
            launchPet();
        } else if (requestCode == REQ_MIC_GUIDE) {
            // 거부해도 안내를 반복하지 않습니다. 설정에서 직접 다시 켤 수 있습니다.
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit()
                    .putBoolean("mic_guide_done", true).commit();
            boolean granted = grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (status != null) {
                status.setText(granted
                        ? "마이크를 허용했어요. 잠깐 뒤에 " + petName() + "를 띄울게요. 이 화면은 그대로 있어요."
                        : "마이크를 허용하지 않았어요. 그래도 " + petName() + "는 띄울게요. 이 화면은 그대로 있어요.");
            }
            // 허용 결과 콜백은 화면이 다시 앞에 오기 전에 옵니다.
            // 그 자리에서 바로 서비스를 띄우지 않고, 화면이 돌아온
            // 뒤에 이어서 시작합니다. 허용 직후 튕겨나가는 일을 막기
            // 위해서입니다.
            if (status != null) {
                safePost(status, () -> {
                    boolean hiddenLater = getSharedPreferences("dongchimi_pet",
                            MODE_PRIVATE).getBoolean("pet_hidden", false);
                    if (!hiddenLater && mainForeground && pendingStart) {
                        startPet();
                    }
                }, 700);
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        try { onActivityResultInner(requestCode, resultCode, data); }
        catch (Throwable t) {
            CrashKeeper.save(this, "main-activity-result", t);
            if (status != null) status.setText("설정 결과를 처리하지 못했어요. 이유: "
                    + CrashKeeper.describe(t));
        }
    }

    private void onActivityResultInner(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_OVERLAY) {
            awaitingGuideReturn = false;
            boolean hiddenNow = getSharedPreferences("dongchimi_pet",
                    MODE_PRIVATE).getBoolean("pet_hidden", false);
            if (hiddenNow) {
                // 숨긴 뒤 늦은 결과로 숨김을 풀지 않습니다.
                pendingStart = false;
                refreshStatus();
            } else if (Settings.canDrawOverlays(this)) {
                startPet();
            } else {
                pendingStart = false;
                refreshStatus();
                speakGuide("아직 안 켜졌어요. 시작하기를 누르면 제가 다시 안내해 드릴게요.");
                Toast.makeText(this,
                        "아직 안 켜졌어요. 시작하기를 누르면 다시 안내해 드릴게요.",
                        Toast.LENGTH_LONG).show();
            }
        }
    }
}
