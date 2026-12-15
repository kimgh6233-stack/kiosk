package com.dongchimi.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.DatePicker;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.GridLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.util.Calendar;
import java.util.Locale;

/** 설정 화면. 이 화면이 떠 있는 동안 화면 위 딸기는 숨어서 창을 가리지 않는다. */
public class MainActivity extends Activity {
    private static final int REQ_OVERLAY = 11;
    private static final int REQ_NOTI = 3;

    static final int GREEN = Color.rgb(31, 77, 63);
    static final int IVORY = Color.rgb(251, 247, 240);
    static final int CORAL = Color.rgb(233, 115, 95);
    static final int INK = Color.rgb(46, 40, 36);
    static final int SUB = Color.rgb(110, 100, 92);
    static final int LINE = Color.rgb(232, 224, 212);

    private TextView status, characterLine, characterTrait, characterState;
    private ImageView petPreview, characterPreview;
    private TextView sub, startHelp;
    private Button talkButton, nameButton;
    private Button hideButton, clearBirthButton;
    private String selectedBirth = "";
    private boolean pendingStart = false;
    private boolean askingPerm = false;
    private TextView blockLine;
    private Button blockButton;

    int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private LinearLayout column;

    /** 글 단의 폭: 화면 폭, 단 너무 넓은 태블릿 가로 화면에서는 640dp 까지. */
    private int columnWidth() {
        return Math.min(getResources().getDisplayMetrics().widthPixels, dp(640));
    }

    /** 태블릿을 돌리면 화면 폭이 바뀐다. 처음 폭 그대로면 세로로 돌렸을 때 글이 잘린다. */
    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (column != null) {
            FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) column.getLayoutParams();
            lp.width = columnWidth();
            column.setLayoutParams(lp);
        }
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(IVORY);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(24), dp(28), dp(24), dp(48));
        FrameLayout.LayoutParams clp = new FrameLayout.LayoutParams(columnWidth(), FrameLayout.LayoutParams.WRAP_CONTENT);
        clp.gravity = Gravity.CENTER_HORIZONTAL;
        scroll.addView(col, clp);
        column = col;
        Ui.avoidSystemBars(scroll);

        // 첫 화면
        petPreview = new ImageView(this);
        LinearLayout.LayoutParams pp = new LinearLayout.LayoutParams(dp(120), dp(207));
        pp.gravity = Gravity.CENTER_HORIZONTAL;
        col.addView(petPreview, pp);
        TextView title = text("동치미", 34, INK, true);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, dp(8), 0, 0);
        col.addView(title);
        sub = text("", 17, SUB, false);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, dp(6), 0, dp(18));
        col.addView(sub);
        status = text("", 17, GREEN, true);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, 0, 0, dp(12));
        col.addView(status);

        col.addView(button("시작하기", 0, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                startPet();
            }
        }));
        talkButton = button("", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                startActivity(new Intent(MainActivity.this, VoiceActivity.class));
            }
        });
        col.addView(talkButton);
        hideButton = button("", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", true).apply();
                stopService(new Intent(MainActivity.this, OverlayService.class));
                status.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        refreshStatus();
                    }
                }, 300);
                Toast.makeText(MainActivity.this, Names.reul(MainActivity.this) + " 숨겼어요.", Toast.LENGTH_SHORT).show();
            }
        });
        col.addView(hideButton);
        startHelp = body("");
        col.addView(startHelp);

        // 내 캐릭터
        col.addView(heading("내 캐릭터"));
        col.addView(body("생년월일의 일간(태어난 날의 기운)으로 성향을 나눠 캐릭터를 배정해요. 재미로 보는 성향 표현이고, 운세를 보장하지 않아요. 생년월일은 이 기기 안에만 저장해요."));
        characterLine = text("", 21, INK, true);
        characterLine.setPadding(0, dp(14), 0, 0);
        col.addView(characterLine);
        characterTrait = text("", 16, SUB, false);
        characterTrait.setPadding(0, dp(4), 0, dp(4));
        col.addView(characterTrait);
        characterPreview = new ImageView(this);
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(dp(150), dp(259));
        cp.gravity = Gravity.CENTER_HORIZONTAL;
        cp.topMargin = dp(6);
        col.addView(characterPreview, cp);
        nameButton = button("", 0, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                editName();
            }
        });
        col.addView(nameButton);
        col.addView(button("생년월일 고르기", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                pickBirth();
            }
        }));
        col.addView(button("배정받기", 0, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                assignCharacter();
            }
        }));
        col.addView(button(Flavor.PLAY ? "캐릭터 둘러보기" : "캐릭터 고르기 (VIP)", Flavor.PLAY ? 1 : 2, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                showGallery();
            }
        }));
        clearBirthButton = button("생년월일 지우기", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                CharacterStore.clearBirth(MainActivity.this);
                selectedBirth = "";
                refreshCharacter();
                characterState.setText("생년월일을 지웠어요. 배정받은 캐릭터는 그대로예요.");
            }
        });
        col.addView(clearBirthButton);
        characterState = text("", 16, GREEN, false);
        characterState.setPadding(0, dp(10), 0, 0);
        col.addView(characterState);
        col.addView(body(Flavor.PLAY
                ? "생년월일의 일간에 맞는 캐릭터가 배정돼요. 생년월일을 고쳐 넣으면 다시 배정받을 수 있어요."
                : "무료로는 배정받은 캐릭터를 써요. 원하는 캐릭터를 고르는 VIP 기능은 준비 중이에요."));

        // 앱 아이콘 놀이터
        col.addView(heading("앱 아이콘 위에서 놀기"));
        col.addView(body("“아이콘 놀이터”를 켜면 캐릭터가 홈 화면 아이콘의 실제 자리를 알고, 아이콘 위에 올라앉거나 옆 아이콘으로 건너뛰고, 밀어 보거나 기대어 쉬어요. 끄면 흔한 아이콘 배치를 짐작해서 놀아요."));
        blockLine = text("", 16, GREEN, true);
        blockLine.setPadding(0, dp(10), 0, 0);
        col.addView(blockLine);
        blockButton = button("아이콘 놀이터 켜기", 1, new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openAccessibility();
            }
        });
        col.addView(blockButton);
        col.addView(body("· 켜는 곳: 설정 → 접근성 → 설치된 앱 → 동치미 아이콘 놀이터\n"
                + "· 회색으로 눌리지 않으면: 설정 → 애플리케이션 → 동치미 → 오른쪽 위 ⋮ → “제한된 설정 허용”을 누른 뒤 다시 켜 주세요.\n"
                + "· 홈 화면 아이콘의 자리만 읽어요. 다른 앱 화면의 내용은 읽지 않고, 아무것도 대신 누르지 않아요."));

        // 사용법
        col.addView(heading("이렇게 써요"));
        col.addView(body("· 한 번 누르면 춤추고, 두 번 누르면 바로 들어요.\n"
                + "· “카카오톡 열어줘”는 바로 열어요.\n"
                + "· “네이버에 5627 언제 와”는 네이버 검색으로 바로 보여 줘요.\n"
                + "· 보내기, 결제, 삭제, 송금만 확인을 받아요. 누르는 건 직접 해 주세요.\n"
                + "· 꾹 누르면 이 설정 화면이 열리고, 끌면 원하는 자리로 옮겨요.\n"
                + "· 가만두면 돌아다니며 앱 아이콘 위에 앉기도 하고, 톡톡 치거나 밀어 보기도 해요. 앱을 실제로 열지는 않아요.\n"
                + "· 아이콘 위로 끌어다 놓으면 그 위에 올라앉아요."));

        // 개인정보
        col.addView(heading("개인정보와 권한"));
        col.addView(body("· 다른 앱 위에 표시: 캐릭터를 화면 위에 띄우는 데만 써요.\n"
                + "· 마이크: 두 번 눌렀을 때만 들어요. 음성은 기기의 음성 인식으로 처리될 수 있고, 동치미는 목소리를 저장하지 않아요.\n"
                + "· 생년월일: 선택 입력이에요. 캐릭터 배정에만 쓰고 이 기기 안에만 저장해요.\n"
                + UpdateUi.privacyLine()
                + "· 아이콘 놀이터(접근성): 켰을 때만 홈 화면 아이콘의 자리를 읽어요. 저장하거나 밖으로 보내지 않아요."));

        // 업데이트 (바로 받는 판에만 있음. 플레이 스토어 판은 스토어가 업데이트한다)
        UpdateUi.addSection(this, col);

        setContentView(scroll);
        selectedBirth = CharacterStore.birth(this);
        refreshName();
        refreshStatus();
        refreshCharacter();
        UpdateUi.onCreated(this);
    }

    /** 받침이 있으면 "이에요", 없으면 "예요" (갑목이에요, 병화예요). */
    static String copula(String w) {
        if (w == null || w.isEmpty()) return "";
        char c = w.charAt(w.length() - 1);
        boolean batchim = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 != 0;
        return w + (batchim ? "이에요" : "예요");
    }

    private void refreshBlocks() {
        if (blockLine == null) return;
        boolean on = IconScanner.isEnabled(this);
        boolean agreed = IconScanner.hasConsent(this);
        if (on && agreed) blockLine.setText("아이콘 놀이터가 켜져 있어요.");
        else if (on) blockLine.setText("접근성은 켜져 있지만 안내에 동의하지 않아 아이콘 자리를 읽지 않아요.");
        else blockLine.setText("아이콘 놀이터가 꺼져 있어요. 지금은 아이콘 자리를 짐작해서 놀아요.");
        blockButton.setText(on && agreed ? "아이콘 놀이터 설정 보기" : "아이콘 놀이터 켜기");
    }

    /**
     * 접근성 권한 안내와 동의(구글 플레이 사용자 데이터 정책: 앱 안의 눈에 띄는 고지 + 직접 누르는 동의).
     * 동의하지 않으면 접근성을 켜도 아이콘 놀이터는 아무것도 읽지 않는다.
     */
    private void openAccessibility() {
        Ui.phrase(new AlertDialog.Builder(this)
                .setTitle("아이콘 놀이터 · 접근성 권한 안내")
                .setMessage("아이콘 놀이터를 켜면 동치미가 안드로이드 접근성 권한으로 다음 정보를 읽어요.\n\n"
                        + "· 읽는 것: 홈 화면에 보이는 앱 아이콘의 위치와 크기, 아이콘을 구분하기 위한 앱 이름\n"
                        + "· 쓰는 곳: 캐릭터가 아이콘 위에 앉거나, 아이콘을 가리지 않게 피해 다니는 데만 써요.\n"
                        + "· 읽지 않는 것: 홈 화면이 아닌 다른 앱 화면의 내용, 입력한 글자, 비밀번호\n"
                        + "· 하지 않는 것: 대신 누르거나 앱을 실행하지 않아요. 읽은 정보는 저장하거나 밖으로 보내지 않아요.\n\n"
                        + "동의하면 다음 화면에서 “설치된 앱 → 동치미 아이콘 놀이터”를 켜 주세요. 언제든 같은 곳에서 끌 수 있어요.")
                .setPositiveButton("동의하고 설정 열기", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        IconScanner.setConsent(MainActivity.this, true);
                        try {
                            startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                        } catch (Exception e) {
                            startActivity(new Intent(Settings.ACTION_SETTINGS));
                        }
                    }
                })
                .setNegativeButton("동의하지 않음", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        IconScanner.setConsent(MainActivity.this, false);
                        refreshBlocks();
                    }
                })
                .show());
    }

    // ───────── 꾸밈 도우미 ─────────

    TextView text(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setLineSpacing(dp(4), 1f);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return Ui.phrase(t);
    }

    TextView heading(String s) {
        TextView t = text(s, 22, GREEN, true);
        t.setPadding(0, dp(34), 0, dp(8));
        return t;
    }

    TextView body(String s) {
        TextView t = text(s, 16, SUB, false);
        t.setPadding(0, dp(10), 0, 0);
        return t;
    }

    /** kind 0: 딥그린 주 버튼, 1: 아이보리 보조 버튼, 2: 코랄 테두리(VIP) */
    Button button(String s, int kind, View.OnClickListener l) {
        Button bt = new Button(this);
        bt.setText(s);
        bt.setTextSize(19);
        bt.setAllCaps(false);
        bt.setMinHeight(dp(60));
        bt.setStateListAnimator(null);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(16));
        if (kind == 0) {
            g.setColor(GREEN);
            bt.setTextColor(Color.WHITE);
        } else if (kind == 2) {
            g.setColor(Color.WHITE);
            g.setStroke(dp(2), CORAL);
            bt.setTextColor(CORAL);
        } else {
            g.setColor(Color.WHITE);
            g.setStroke(dp(1), LINE);
            bt.setTextColor(GREEN);
        }
        // 누르면 잔물결이 번져 눌렸다는 걸 바로 알 수 있게
        bt.setBackground(new android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(kind == 0 ? Color.argb(70, 255, 255, 255) : Color.argb(40, 31, 77, 63)), g, null));
        Ui.phrase(bt);
        bt.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        bt.setLayoutParams(lp);
        return bt;
    }

    // ───────── 캐릭터 ─────────

    private void pickBirth() {
        Calendar now = Calendar.getInstance();
        int y = now.get(Calendar.YEAR) - 30, m = now.get(Calendar.MONTH), d = now.get(Calendar.DAY_OF_MONTH);
        if (selectedBirth != null && selectedBirth.length() == 10) {
            try {
                y = Integer.parseInt(selectedBirth.substring(0, 4));
                m = Integer.parseInt(selectedBirth.substring(5, 7)) - 1;
                d = Integer.parseInt(selectedBirth.substring(8, 10));
            } catch (NumberFormatException ignored) {
            }
        }
        DatePickerDialog dlg = new DatePickerDialog(this, new DatePickerDialog.OnDateSetListener() {
            @Override
            public void onDateSet(DatePicker v, int yy, int mm, int dd) {
                selectedBirth = String.format(Locale.KOREA, "%04d-%02d-%02d", yy, mm + 1, dd);
                characterState.setText(yy + "년 " + (mm + 1) + "월 " + dd + "일을 골랐어요. 배정받기를 눌러 주세요.");
            }
        }, y, m, d);
        dlg.getDatePicker().setMaxDate(now.getTimeInMillis());
        Calendar min = Calendar.getInstance();
        min.set(1900, 0, 1);
        dlg.getDatePicker().setMinDate(min.getTimeInMillis());
        Ui.phrase(dlg).show();
    }

    private void assignCharacter() {
        CharacterStore.Character ch = CharacterStore.assign(selectedBirth);
        if (ch == null) {
            characterState.setText("생년월일을 먼저 골라 주세요.");
            return;
        }
        CharacterStore.Character now = CharacterStore.saved(this);
        if (!Flavor.PLAY && now != null && !now.id.equals(ch.id) && !CharacterStore.isVip(this)) {
            characterState.setText("이미 배정받은 캐릭터가 있어요. 다른 캐릭터로 바꾸는 VIP 기능은 준비 중이에요.");
            showGallery();
            return;
        }
        CharacterStore.saveAssignment(this, selectedBirth, ch);
        refreshCharacter();
        OverlayService.refreshCharacter();
        characterState.setText("배정했어요. 일간은 " + copula(CharacterStore.stemOf(selectedBirth)) + ".");
        ImageView iv = new ImageView(this);
        CharacterStore.applyCharacter(iv, ch, R.drawable.happy);
        iv.setPadding(dp(24), dp(12), dp(24), 0);
        iv.setAdjustViewBounds(true);
        iv.setMaxHeight(dp(260));
        Ui.phrase(new AlertDialog.Builder(this)
                .setTitle("배정받았어요")
                .setMessage(Names.get(this) + " · " + ch.name + "\n" + ch.trait + "이에요. 얼굴은 그대로, 옷만 바뀌어요.")
                .setView(iv)
                .setPositiveButton("확인", null)
                .show());
    }

    /** 14개 캐릭터 미리보기. 무료는 둘러보기만, 고르기는 VIP 만. */
    private void showGallery() {
        final boolean vip = CharacterStore.isVip(this);
        GridLayout grid = new GridLayout(this);
        grid.setColumnCount(getResources().getDisplayMetrics().widthPixels > dp(600) ? 5 : 3);
        grid.setPadding(dp(12), dp(8), dp(12), dp(8));
        CharacterStore.Character mine = CharacterStore.saved(this);
        final AlertDialog[] holder = new AlertDialog[1];
        for (final CharacterStore.Character ch : CharacterStore.CHARACTERS) {
            if (Flavor.PLAY && ch.vipOnly()) continue;          // 플레이 판: 배정받을 수 있는 10개만
            LinearLayout cell = new LinearLayout(this);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setGravity(Gravity.CENTER_HORIZONTAL);
            cell.setPadding(dp(4), dp(6), dp(4), dp(6));
            ImageView iv = new ImageView(this);
            if (ch.imageRes == 0) {
                iv.setImageResource(R.drawable.idle);
            } else {
                Bitmap full = CharacterStore.picture(this, ch, R.drawable.idle);
                if (full != null) iv.setImageBitmap(Bitmap.createScaledBitmap(full, dp(60), dp(104), true));
                else iv.setImageResource(ch.imageRes);
            }
            if (!Flavor.PLAY && !vip && (mine == null || !mine.id.equals(ch.id))) iv.setAlpha(0.55f);
            cell.addView(iv, new LinearLayout.LayoutParams(dp(60), dp(104)));
            TextView name = text(ch.name.replace(" 후드", ""), 14, INK, mine != null && mine.id.equals(ch.id));
            name.setGravity(Gravity.CENTER);
            cell.addView(name);
            TextView tag = text(ch.vipOnly() ? "VIP 전용" : ch.stem, 12, ch.vipOnly() ? CORAL : SUB, false);
            tag.setGravity(Gravity.CENTER);
            cell.addView(tag);
            cell.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (Flavor.PLAY) {
                        Toast.makeText(MainActivity.this, "일간이 " + ch.stem + "인 생년월일에 배정돼요.", Toast.LENGTH_SHORT).show();
                    } else if (CharacterStore.chooseAsVip(MainActivity.this, ch)) {
                        refreshCharacter();
                        OverlayService.refreshCharacter();
                        if (holder[0] != null) holder[0].dismiss();
                    } else {
                        Toast.makeText(MainActivity.this, "캐릭터 고르기(VIP)는 준비 중이에요.", Toast.LENGTH_SHORT).show();
                    }
                }
            });
            GridLayout.LayoutParams glp = new GridLayout.LayoutParams();
            glp.columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f);
            glp.width = 0;
            grid.addView(cell, glp);
        }
        ScrollView sv = new ScrollView(this);
        sv.addView(grid);
        holder[0] = Ui.phrase(new AlertDialog.Builder(this)
                .setTitle(Flavor.PLAY ? "캐릭터 둘러보기" : vip ? "캐릭터 고르기" : "캐릭터 고르기는 VIP 전용이에요")
                .setMessage(Flavor.PLAY ? "일간마다 한 캐릭터가 배정돼요. 얼굴은 같고 옷만 달라요."
                        : vip ? "원하는 캐릭터를 눌러 주세요." : "무료로는 일간으로 배정받은 캐릭터를 써요. 14개 중에서 고르는 VIP 기능은 준비 중이에요.")
                .setView(sv)
                .setPositiveButton("확인", null)
                .show());
    }

    // ───────── 이름 짓기 ─────────

    private void refreshName() {
        String n = Names.get(this);
        sub.setText(Names.ga(this) + " 바탕화면 위에 살아요. 갤럭시 폰과 패드에서 쓸 수 있어요.");
        talkButton.setText(n + "에게 말하기");
        hideButton.setText(n + " 숨기기");
        nameButton.setText("이름 짓기 (지금: " + n + ")");
        startHelp.setText("처음 한 번만 “다른 앱 위에 표시”를 허용해 주세요. 허용하고 돌아오면 " + Names.ga(this)
                + " 바로 뜨고 이 화면은 자동으로 내려가요.");
    }

    private void editName() {
        final EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setTextSize(20);
        input.setHint("예: 콩이");
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(Names.MAX_LEN)});
        String now = Names.get(this);
        if (!Names.DEFAULT.equals(now)) {
            input.setText(now);
            input.setSelection(now.length());
        }
        LinearLayout box = new LinearLayout(this);
        box.setPadding(dp(24), dp(8), dp(24), 0);
        box.addView(input, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        final AlertDialog dlg = Ui.phrase(new AlertDialog.Builder(this)
                .setTitle("이름 짓기")
                .setMessage("화면과 말풍선에서 이 이름으로 불러요. 말로 부를 때도 이 이름을 알아들어요. (" + Names.MAX_LEN + "글자까지)")
                .setView(box)
                .setPositiveButton("저장", null)
                .setNeutralButton("딸기로 되돌리기", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        applyName(Names.DEFAULT);
                    }
                })
                .setNegativeButton("취소", null)
                .show());
        // 저장은 이름이 비었으면 창을 닫지 않고 알려 준다
        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                String n = Names.clean(input.getText().toString());
                if (n == null) {
                    input.setError("글자나 숫자로 지어 주세요.");
                    return;
                }
                applyName(n);
                dlg.dismiss();
            }
        });
    }

    private void applyName(String n) {
        Names.set(this, n);
        refreshName();
        refreshCharacter();
        refreshStatus();
        OverlayService.refreshCharacter();
        String nm = Names.get(this);
        characterState.setText("이제 " + nm + (Names.batchim(nm) ? "이라고" : "라고") + " 불러요.");
        OverlayService.sayLater("이제 제 이름은 " + Names.copula(Names.get(this)) + ".", true);
    }

    private void refreshCharacter() {
        CharacterStore.Character ch = CharacterStore.saved(this);
        if (ch == null) {
            characterLine.setText("아직 배정받지 않았어요.");
            characterLine.setTextColor(INK);
            characterTrait.setText("생년월일을 넣지 않아도 지금 모습 그대로 쓸 수 있어요.");
        } else {
            characterLine.setText(Names.get(this) + " · " + ch.name);
            characterLine.setTextColor(ch.color);
            characterTrait.setText((ch.stem != null ? "일간 " + ch.stem + " · " : "VIP 전용 · ") + ch.trait + "이에요.");
        }
        CharacterStore.applyCharacter(petPreview, ch, R.drawable.idle);
        CharacterStore.applyCharacter(characterPreview, ch, R.drawable.happy);
        characterPreview.setContentDescription(ch == null ? Names.get(this) : Names.get(this) + " · " + ch.name);
        boolean has = CharacterStore.birth(this).length() > 0;
        clearBirthButton.setEnabled(has);
        clearBirthButton.setAlpha(has ? 1f : 0.45f);
    }

    // ───────── 딸기 띄우기 ─────────

    private void startPet() {
        pendingStart = true;
        getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("pet_hidden", false).apply();
        if (!Settings.canDrawOverlays(this)) {
            status.setText("허용 화면에서 동치미를 켜 주세요. 돌아오면 바로 시작해요.");
            startActivityForResult(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())), REQ_OVERLAY);
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED
                && !getSharedPreferences("dongchimi_pet", MODE_PRIVATE).getBoolean("notification_asked", false)) {
            getSharedPreferences("dongchimi_pet", MODE_PRIVATE).edit().putBoolean("notification_asked", true).apply();
            status.setText("알림 허용을 물어볼게요. 허용하지 않아도 " + Names.neun(this) + " 떠요.");
            askingPerm = true;
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTI);
            return;
        }
        try {
            startForegroundService(new Intent(this, OverlayService.class));
            pendingStart = false;
            status.setText(Names.ga(this) + " 화면 위에 떴어요.");
            status.postDelayed(new Runnable() {
                @Override
                public void run() {
                    moveTaskToBack(true);
                }
            }, 350);
        } catch (Exception e) {
            status.setText(Names.reul(this) + " 띄우지 못했어요. 잠시 뒤에 다시 눌러 주세요.");
        }
    }

    private void refreshStatus() {
        boolean can = Settings.canDrawOverlays(this);
        boolean on = OverlayService.isRunning();
        if (!can) status.setText("아직 허용이 필요해요. 시작하기를 눌러 주세요.");
        else if (on) status.setText(Names.ga(this) + " 화면 위에 떠 있어요. 이 화면에서는 잠시 숨어 있어요.");
        else status.setText("허용은 되어 있어요. 시작하기를 누르면 " + Names.ga(this) + " 떠요.");
        hideButton.setEnabled(on);
        hideButton.setAlpha(on ? 1f : 0.45f);
    }

    @Override
    protected void onResume() {
        super.onResume();
        OverlayService.setCovered("settings", true);
        refreshStatus();
        refreshBlocks();
        UpdateUi.onResume(this);
        if (pendingStart && Settings.canDrawOverlays(this)) startPet();
    }

    @Override
    protected void onPause() {
        if (!askingPerm) OverlayService.setCovered("settings", false);
        super.onPause();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        askingPerm = false;
        if (code == REQ_NOTI) startPet();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == REQ_OVERLAY) {
            if (Settings.canDrawOverlays(this)) {
                startPet();
            } else {
                pendingStart = false;
                refreshStatus();
                Toast.makeText(this, "허용 화면에서 동치미를 켜야 " + Names.ga(this) + " 떠요.", Toast.LENGTH_LONG).show();
            }
        }
    }
}
