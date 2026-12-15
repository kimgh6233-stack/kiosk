package com.dongchimi.app;

import android.app.AlertDialog;
import android.graphics.text.LineBreakConfig;
import android.graphics.Rect;
import android.os.Build;
import android.text.Spanned;
import android.text.method.TransformationMethod;
import android.view.View;
import android.view.WindowInsets;
import android.widget.TextView;

/** 화면 공통 처리: 한국어 어절 단위 줄바꿈, 시스템 바(상태줄·내비게이션 바) 피하기. */
final class Ui {
    private Ui() {
    }

    /** 낱말 잇기표(WORD JOINER, 화면에 보이지 않는 글자): 이 글자 앞뒤에서는 줄을 바꾸지 않는다. */
    static final char WJ = '\u2060';

    /**
     * 한국어를 글자 중간이 아니라 어절(띄어쓰기) 단위로 줄바꿈한다.
     * 안드로이드 13 이상은 시스템 기능(PHRASE)도 켜고, 모든 버전에서 띄어쓰기 아닌 글자 사이에
     * 보이지 않는 낱말 잇기표를 넣어 보여 준다(원래 글자는 그대로). 입력칸에는 쓰지 않는다.
     */
    static <T extends TextView> T phrase(T tv) {
        if (Build.VERSION.SDK_INT >= 33) {
            try {
                tv.setLineBreakWordStyle(LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE);
            } catch (Throwable ignored) {
            }
        }
        if (!(tv instanceof android.widget.EditText)) tv.setTransformationMethod(KEEP_WORDS);
        return tv;
    }

    /** 알림창 제목·본문·버튼에도 어절 줄바꿈을 적용한다. show() 뒤에 부른다. */
    static AlertDialog phrase(AlertDialog d) {
        try {
            int[] ids = {android.R.id.message, android.R.id.button1, android.R.id.button2, android.R.id.button3};
            for (int id : ids) {
                View m = d.findViewById(id);
                if (m instanceof TextView) phrase((TextView) m);
            }
            int titleId = d.getContext().getResources().getIdentifier("alertTitle", "id", "android");
            if (titleId != 0) {
                View t = d.findViewById(titleId);
                if (t instanceof TextView) phrase((TextView) t);
            }
        } catch (Throwable ignored) {
        }
        return d;
    }

    /** 띄어쓰기·줄바꿈이 아닌 두 글자 사이마다 낱말 잇기표를 넣는다. 서식 있는 글은 그대로 둔다. */
    static CharSequence keepWords(CharSequence src) {
        if (src == null || src instanceof Spanned || src.length() < 2) return src;
        StringBuilder b = new StringBuilder(src.length() * 2);
        for (int i = 0; i < src.length(); i++) {
            char c = src.charAt(i);
            if (i > 0) {
                char p = src.charAt(i - 1);
                if (!Character.isWhitespace(p) && !Character.isWhitespace(c) && p != WJ && c != WJ
                        && !Character.isHighSurrogate(p) && joins(p)) {
                    b.append(WJ);
                }
            }
            b.append(c);
        }
        return b.toString();
    }

    /** 글이 너무 길어 한 줄에 안 들어갈 때를 위해 '→', '/', '·' 뒤에서는 줄을 바꿀 수 있게 둔다. */
    private static boolean joins(char p) {
        return p != '/' && p != '\u2192' && p != '\u00B7';
    }

    private static final TransformationMethod KEEP_WORDS = new TransformationMethod() {
        @Override
        public CharSequence getTransformation(CharSequence source, View view) {
            return keepWords(source);
        }

        @Override
        public void onFocusChanged(View view, CharSequence sourceText, boolean focused, int direction, Rect previouslyFocusedRect) {
        }
    };

    /** 안드로이드 15부터 앱이 상태줄·내비게이션 바 아래까지 그려지므로, 그만큼 안쪽 여백을 준다. */
    static void avoidSystemBars(final View v) {
        final int l = v.getPaddingLeft(), t = v.getPaddingTop(), r = v.getPaddingRight(), b = v.getPaddingBottom();
        v.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View view, WindowInsets in) {
                int il, it, ir, ib;
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    il = s.left;
                    it = s.top;
                    ir = s.right;
                    ib = s.bottom;
                } else {
                    il = in.getSystemWindowInsetLeft();
                    it = in.getSystemWindowInsetTop();
                    ir = in.getSystemWindowInsetRight();
                    ib = in.getSystemWindowInsetBottom();
                }
                view.setPadding(l + il, t + it, r + ir, b + ib);
                return in;
            }
        });
        v.requestApplyInsets();
    }
}
