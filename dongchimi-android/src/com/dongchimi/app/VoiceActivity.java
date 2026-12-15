package com.dongchimi.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;

/**
 * 딸기를 두 번 누르면 뜨는 듣기 창. 구글 음성 화면 없이 바로 듣는다.
 * - 창은 하나만: 다시 두 번 눌러도 새 창을 쌓지 않고 이 창에서 다시 듣는다(singleInstance).
 * - 딸기도 하나만: 듣는 동안 화면 위 딸기는 숨기고, 같은 자리에 듣는 표정의 딸기를 보여 준다.
 * - 확인은 보내기·결제·삭제·송금만. 앱 열기는 바로 연다.
 */
public class VoiceActivity extends Activity {
    private static final int REQ_MIC = 21;
    private static final long AUTO_CLOSE_MS = 9000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private boolean usingOnDevice = false;
    private boolean triedFallback = false;
    private boolean listening = false;
    private boolean handled = false;
    private boolean heardSpeech = false;
    private boolean askingMic = false;
    private int session = 0;

    private FrameLayout root;
    private LinearLayout panel;
    private ImageView pet;
    private TextView status;
    private LinearLayout buttons;
    private AlertDialog dialog;

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
        getWindow().setBackgroundDrawable(null);
        buildUi();
        begin();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // 이미 떠 있는 창에서 다시 듣기 (창을 새로 쌓지 않는다)
        dismissDialog();
        handled = false;
        placeNearPet();
        begin();
    }

    @Override
    protected void onResume() {
        super.onResume();
        OverlayService.setCovered("voice", true);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (!askingMic) OverlayService.setCovered("voice", false);
        if (!handled && !askingMic) {
            stopRecognizer();
            finish();
        }
    }

    private void buildUi() {
        root = new FrameLayout(this);
        root.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        });

        pet = new ImageView(this);
        pet.setScaleType(ImageView.ScaleType.FIT_CENTER);
        pet.setBackground(null);
        pet.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (!listening && !handled) begin();
            }
        });
        CharacterStore.Character ch = CharacterStore.saved(this);
        pet.setContentDescription(ch == null ? Names.get(this) : Names.get(this) + " · " + ch.name);
        root.addView(pet, new FrameLayout.LayoutParams(dp(96), dp(166)));

        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(18), dp(14), dp(18), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(dp(20));
        panel.setBackground(bg);
        panel.setElevation(dp(6));
        panel.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
            }
        });

        status = new TextView(this);
        status.setTextSize(20);
        status.setTextColor(Color.rgb(46, 40, 36));
        status.setLineSpacing(dp(3), 1f);
        Ui.phrase(status);
        panel.addView(status);

        buttons = new LinearLayout(this);
        buttons.setOrientation(LinearLayout.HORIZONTAL);
        buttons.setPadding(0, dp(10), 0, 0);
        retryButton = button("다시 말하기", true, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (micBlocked) openAppSettings();
                else begin();
            }
        });
        buttons.addView(retryButton, new LinearLayout.LayoutParams(0, dp(52), 1f));
        View gap = new View(this);
        buttons.addView(gap, new LinearLayout.LayoutParams(dp(8), 1));
        buttons.addView(button("닫기", false, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        }), new LinearLayout.LayoutParams(0, dp(52), 1f));
        buttons.setVisibility(View.GONE);
        panel.addView(buttons);

        root.addView(panel, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT));
        setContentView(root);
        placeNearPet();
    }

    /** 화면 위 딸기가 있던 자리에 그대로 보여 주고, 말풍선은 딸기 위(모자라면 아래)에 둔다. */
    private void placeNearPet() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int[] pos = OverlayService.currentPosition();
        int w = dp(96), h = dp(166);
        int x = pos != null ? pos[0] : dm.widthPixels - dp(140);
        int y = pos != null ? pos[1] : dm.heightPixels - dp(320);
        x = Math.max(0, Math.min(x, dm.widthPixels - w));
        y = Math.max(dp(40), Math.min(y, dm.heightPixels - h - dp(56)));     // 상태줄·내비게이션 바 피하기
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) pet.getLayoutParams();
        lp.leftMargin = x;
        lp.topMargin = y;
        lp.gravity = Gravity.TOP | Gravity.START;
        pet.setLayoutParams(lp);

        int pw = Math.min(dm.widthPixels - dp(32), dp(320));
        panel.measure(View.MeasureSpec.makeMeasureSpec(pw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        int ph = Math.max(panel.getMeasuredHeight(), dp(150));
        FrameLayout.LayoutParams pl = (FrameLayout.LayoutParams) panel.getLayoutParams();
        pl.width = pw;
        pl.gravity = Gravity.TOP | Gravity.START;
        pl.leftMargin = Math.max(dp(16), Math.min(x + w / 2 - pw / 2, dm.widthPixels - pw - dp(16)));
        int above = y - ph - dp(8);
        pl.topMargin = above > dp(40) ? above : Math.min(y + h + dp(8), dm.heightPixels - ph - dp(56));
        panel.setLayoutParams(pl);
    }

    private Button button(String text, boolean primary, View.OnClickListener l) {
        Button bt = new Button(this);
        bt.setText(text);
        bt.setTextSize(17);
        bt.setAllCaps(false);
        bt.setTextColor(primary ? Color.WHITE : Color.rgb(31, 77, 63));
        GradientDrawable g = new GradientDrawable();
        g.setColor(primary ? Color.rgb(31, 77, 63) : Color.rgb(241, 236, 226));
        g.setCornerRadius(dp(14));
        bt.setBackground(new android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(primary ? Color.argb(70, 255, 255, 255) : Color.argb(40, 31, 77, 63)), g, null));
        bt.setStateListAnimator(null);
        Ui.phrase(bt);
        bt.setOnClickListener(l);
        return bt;
    }

    private void setPet(int res) {
        CharacterStore.applyCharacter(pet, CharacterStore.saved(this), res);
    }

    private void showStatus(String text, boolean withButtons) {
        status.setText(text);
        buttons.setVisibility(withButtons ? View.VISIBLE : View.GONE);
        placeNearPet();
    }

    // ───────── 듣기 ─────────

    private android.widget.Button retryButton;
    private boolean micBlocked;      // 마이크를 '다시 묻지 않음'으로 거절해 설정에서만 켤 수 있는 상태

    /** 이 앱의 정보 화면(권한 → 마이크)을 연다. */
    private void openAppSettings() {
        try {
            startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    android.net.Uri.fromParts("package", getPackageName(), null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) {
        }
        finish();
    }

    private void begin() {
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            showStatus("처음 한 번만 마이크 허용이 필요해요.", false);
            askingMic = true;
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        startListening();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code != REQ_MIC) return;
        askingMic = false;
        if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            micBlocked = false;
            if (retryButton != null) retryButton.setText("다시 말하기");
            startListening();
        } else if (!shouldShowRequestPermissionRationale(android.Manifest.permission.RECORD_AUDIO)) {
            micBlocked = true;            // 다시 물어도 창이 뜨지 않는다: 설정으로 안내
            if (retryButton != null) retryButton.setText("설정 열기");
            showFail("마이크가 꺼져 있어요. 설정 → 권한 → 마이크에서 켜 주세요.");
        } else {
            showFail("마이크를 허용해야 말을 들을 수 있어요.");
        }
    }

    private void startListening() {
        handler.removeCallbacksAndMessages(null);
        stopRecognizer();
        handled = false;
        heardSpeech = false;
        setPet(R.drawable.listen);
        showStatus("듣고 있어요. 말해 주세요.", false);
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            showFail("이 기기에서는 음성 인식을 열지 못했어요.");
            return;
        }
        final int my = ++session;
        try {
            if (!triedFallback && Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
                recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
                usingOnDevice = true;
            } else {
                recognizer = SpeechRecognizer.createSpeechRecognizer(this);
                usingOnDevice = false;
            }
        } catch (Exception e) {
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            usingOnDevice = false;
        }
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle p) {
            }

            @Override
            public void onBeginningOfSpeech() {
                if (my != session) return;
                heardSpeech = true;
                showStatus("듣고 있어요…", false);
            }

            @Override
            public void onRmsChanged(float v) {
            }

            @Override
            public void onBufferReceived(byte[] b) {
            }

            @Override
            public void onEndOfSpeech() {
                if (my != session) return;
                setPet(R.drawable.think);
            }

            @Override
            public void onError(int error) {
                if (my != session || handled) return;
                listening = false;
                // 기기 안 인식기가 한국어를 못 쓰면 일반 인식기로 한 번 더
                if (usingOnDevice && !triedFallback && !heardSpeech && error != SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                        && error != SpeechRecognizer.ERROR_NO_MATCH) {
                    triedFallback = true;
                    startListening();
                    return;
                }
                if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    showFail("마이크를 허용해야 말을 들을 수 있어요.");
                } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                    showFail("인터넷이 약해서 못 들었어요. 다시 말해 주세요.");
                } else {
                    showFail("못 들었어요. 다시 말해 주세요.");
                }
            }

            @Override
            public void onResults(Bundle r) {
                if (my != session || handled) return;
                listening = false;
                ArrayList<String> list = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (list == null || list.isEmpty() || list.get(0) == null || list.get(0).trim().isEmpty()) {
                    showFail("못 들었어요. 다시 말해 주세요.");
                } else {
                    handleHeard(list);
                }
            }

            @Override
            public void onPartialResults(Bundle r) {
                if (my != session) return;
                ArrayList<String> list = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (list != null && !list.isEmpty() && list.get(0) != null && !list.get(0).trim().isEmpty()) {
                    status.setText("“" + list.get(0).trim() + "”");
                }
            }

            @Override
            public void onEvent(int t, Bundle p) {
            }
        });
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        try {
            listening = true;
            recognizer.startListening(intent);
        } catch (Exception e) {
            listening = false;
            showFail("음성 인식을 열지 못했어요.");
        }
    }

    /** 못 들었을 때: 같은 창 안에서 한 번만 알려 주고, 가만두면 저절로 닫힌다. */
    private void showFail(String msg) {
        listening = false;
        stopRecognizer();
        setPet(R.drawable.sad);
        showStatus(msg, true);
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (!listening && !handled) finish();
            }
        }, AUTO_CLOSE_MS);
    }

    private void handleHeard(ArrayList<String> list) {
        Commands.Result res = Commands.handle(this, list.get(0));
        for (int i = 1; i < list.size() && res.launchIntent == null && !res.hide && !res.needsConfirm; i++) {
            Commands.Result alt = Commands.handle(this, list.get(i));
            if (alt.launchIntent != null || alt.hide || alt.needsConfirm) res = alt;
        }
        handled = true;
        stopRecognizer();
        final Commands.Result r = res;

        if (r.needsConfirm) {
            confirmRisky(r);
            return;
        }
        if (r.hide) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", true).apply();
            stopService(new Intent(this, OverlayService.class));
            finish();
            return;
        }
        if (r.launchIntent != null) {
            if (open(r)) {
                OverlayService.sayLater(r.reply, true);
                finish();
            } else {
                handled = false;
                showFail("그 앱을 열지 못했어요. 다시 말해 주세요.");
            }
            return;
        }
        // 대답만 하는 말: 창을 닫고 화면 위 딸기 말풍선 하나로만 말한다
        OverlayService.sayLater(r.reply, true);
        finish();
    }

    private void confirmRisky(final Commands.Result r) {
        setPet(R.drawable.surprised);
        showStatus("“" + r.heard + "”", false);
        String what = r.appName == null ? "" : r.appName + "만 열어 드릴 수 있어요. ";
        AlertDialog.Builder b = new AlertDialog.Builder(this)
                .setTitle("확인해 주세요")
                .setMessage("“" + r.heard + "”\n\n보내기, 결제, 삭제, 송금은 " + Names.ga(this) + " 대신 누르지 않아요. "
                        + what + "내용을 보고 직접 눌러 주세요.")
                .setOnCancelListener(new DialogInterface.OnCancelListener() {
                    @Override
                    public void onCancel(DialogInterface d) {
                        finish();
                    }
                });
        if (r.launchIntent != null) {
            b.setPositiveButton(r.appName + " 열기", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface d, int w) {
                    open(r);
                    finish();
                }
            });
            b.setNegativeButton("취소", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface d, int w) {
                    finish();
                }
            });
        } else {
            b.setPositiveButton("알겠어요", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface d, int w) {
                    finish();
                }
            });
        }
        dialog = Ui.phrase(b.show());
    }

    private boolean open(Commands.Result r) {
        Intent i = r.launchIntent;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(i);
            return true;
        } catch (Exception e) {
            if (r.fallbackIntent != null) {
                r.fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(r.fallbackIntent);
                    return true;
                } catch (Exception ignored) {
                }
            }
            return false;
        }
    }

    private void dismissDialog() {
        if (dialog != null) {
            try {
                dialog.dismiss();
            } catch (Exception ignored) {
            }
            dialog = null;
        }
    }

    private void stopRecognizer() {
        listening = false;
        if (recognizer != null) {
            try {
                recognizer.cancel();
            } catch (Exception ignored) {
            }
            try {
                recognizer.destroy();
            } catch (Exception ignored) {
            }
            recognizer = null;
        }
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        dismissDialog();
        stopRecognizer();
        OverlayService.setCovered("voice", false);
        super.onDestroy();
    }
}
