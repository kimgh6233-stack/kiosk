package com.dongchimi.app;

import android.content.Context;

/**
 * 캐릭터 이름. 사용자가 지어 준 이름이 없으면 "딸기".
 * 이름 뒤에 붙는 말(이/가, 은/는, 을/를, 아/야, 이에요/예요)은 마지막 글자의 받침을 보고 고른다.
 */
public final class Names {
    public static final String DEFAULT = "딸기";
    public static final int MAX_LEN = 8;
    private static String cached;

    private Names() {
    }

    public static String get(Context c) {
        if (cached == null) {
            cached = c.getSharedPreferences("dongchimi_pet", 0).getString("pet_name", DEFAULT);
            if (cached == null || cached.trim().isEmpty()) cached = DEFAULT;
            CommandParser.setPetName(cached);
        }
        return cached;
    }

    /** 이름을 정리한다. 쓸 수 없으면 null (빈 이름, 글자·숫자가 아닌 것만 있는 이름). */
    public static String clean(String raw) {
        if (raw == null) return null;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (Character.isLetterOrDigit(ch)) sb.append(ch);
            else if (ch == ' ' && sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ') sb.append(' ');
        }
        String s = sb.toString().trim();
        if (s.isEmpty()) return null;
        if (s.length() > MAX_LEN) s = s.substring(0, MAX_LEN).trim();
        return s;
    }

    public static void set(Context c, String name) {
        String n = clean(name);
        if (n == null) n = DEFAULT;
        c.getSharedPreferences("dongchimi_pet", 0).edit().putString("pet_name", n).apply();
        cached = n;
        CommandParser.setPetName(n);
    }

    /** 마지막 글자에 받침이 있는지. 한글이 아니면 숫자·영문의 읽는 소리로 짐작한다. */
    public static boolean batchim(String w) {
        if (w == null || w.isEmpty()) return false;
        char c = w.charAt(w.length() - 1);
        if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 != 0;
        if (c >= '0' && c <= '9') return "013678".indexOf(c) >= 0;     // 영 일 삼 육 칠 팔
        char l = Character.toLowerCase(c);
        return l == 'l' || l == 'm' || l == 'n' || l == 'r';
    }

    public static String ga(Context c) {          // 콩이가 / 별이 ... 이/가
        String n = get(c);
        return n + (batchim(n) ? "이" : "가");
    }

    public static String reul(Context c) {        // 을/를
        String n = get(c);
        return n + (batchim(n) ? "을" : "를");
    }

    public static String neun(Context c) {        // 은/는
        String n = get(c);
        return n + (batchim(n) ? "은" : "는");
    }

    public static String ya(Context c) {          // 부를 때: 콩이야 / 별아
        String n = get(c);
        return n + (batchim(n) ? "아" : "야");
    }

    public static String copula(String w) {       // 이에요/예요
        if (w == null || w.isEmpty()) return "";
        return w + (batchim(w) ? "이에요" : "예요");
    }
}
