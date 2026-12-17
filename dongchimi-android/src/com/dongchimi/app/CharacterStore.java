package com.dongchimi.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.widget.ImageView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * 캐릭터 14개. 얼굴은 모두 딸기와 같고, 후드·옷만 다르다.
 * 무료: 생년월일의 일간(태어난 날의 천간)으로 배정받은 캐릭터만 쓴다.
 * VIP: 원하는 캐릭터를 고를 수 있다(결제 연결 전이라 지금은 잠겨 있다).
 */
public final class CharacterStore {

    public static final class Character {
        public final String id;
        public final String name;
        public final String trait;
        public final int color;
        public final int imageRes;     // 0이면 딸기 원래 모습
        public final String stem;      // 배정되는 일간. null 이면 VIP 전용

        Character(String id, String name, String trait, String color, int imageRes, String stem) {
            this.id = id;
            this.name = name;
            this.trait = trait;
            this.color = readable(Color.parseColor(color));
            this.imageRes = imageRes;
            this.stem = stem;
        }

        public boolean vipOnly() {
            return stem == null;
        }
    }

    /** 천간 순서: 갑 을 병 정 무 기 경 신 임 계 */
    public static final String[] STEMS = {"갑목", "을목", "병화", "정화", "무토", "기토", "경금", "신금", "임수", "계수"};

    public static final Character[] CHARACTERS = {
            new Character("tiger", "호랑이 후드", "곧게 자란 큰 나무처럼 앞장서는 성향", "#e07a3f", R.drawable.char_tiger, "갑목"),
            new Character("rabbit", "토끼 후드", "덩굴처럼 유연하게 길을 찾는 성향", "#ee8a72", 0, "을목"),
            new Character("horse", "말 후드", "햇볕처럼 밝고 시원시원한 성향", "#b08968", R.drawable.char_horse, "병화"),
            new Character("snake", "뱀 후드", "촛불처럼 조용히 깊이 살피는 성향", "#4f8a5b", R.drawable.char_snake, "정화"),
            new Character("dragon", "용 후드", "큰 산처럼 크게 보고 버티는 성향", "#5b4a9e", R.drawable.char_dragon, "무토"),
            new Character("sheep", "양 후드", "너른 밭처럼 포근하게 품는 성향", "#b8a68c", R.drawable.char_sheep, "기토"),
            new Character("monkey", "원숭이 후드", "결단이 빠르고 재치 있게 풀어 가는 성향", "#a9714b", R.drawable.char_monkey, "경금"),
            new Character("fox", "여우 후드", "다듬은 보석처럼 눈치 빠르고 섬세한 성향", "#e07a3f", R.drawable.char_fox, "신금"),
            new Character("mouse", "쥐 후드", "큰 물처럼 넓게 보고 기회를 잡는 성향", "#8a8f98", R.drawable.char_mouse, "임수"),
            new Character("owl", "부엉이 후드", "빗물처럼 차분히 스며들어 기억하는 성향", "#7a5a3c", R.drawable.char_owl, "계수"),
            new Character("bear", "곰 후드", "느긋하게 기다리며 하나씩 챙기는 성향", "#8b5e3c", R.drawable.char_bear, null),
            new Character("deer", "사슴 후드", "조용히 다가와 귀 기울이는 성향", "#a67c52", R.drawable.char_deer, null),
            new Character("cat", "고양이 후드", "호기심 많고 재빠른 성향", "#7d7f86", R.drawable.char_cat, null),
            new Character("dog", "강아지 후드", "곁에서 믿음직하게 지키는 성향", "#d9a441", R.drawable.char_dog, null),
    };

    private static final String PREFS = "dongchimi_character";
    private static final String KEY_BIRTH = "birth";
    private static final String KEY_CHARACTER_ID = "character_id";
    private static final String KEY_VIP = "vip";

    private CharacterStore() {
    }

    // ───────── 일간 계산 ─────────

    /** 1900-01-01 은 갑술일(60갑자 11번째). 그날부터 지난 날수로 그날의 천간을 구한다. */
    public static int dayStemIndex(int year, int month, int day) {
        long days = daysFromCivil(year, month, day) - daysFromCivil(1900, 1, 1);
        int sexagenary = (int) Math.floorMod(10 + days, 60L);
        return sexagenary % 10;
    }

    private static long daysFromCivil(int y, int m, int d) {
        y -= m <= 2 ? 1 : 0;
        long era = (y >= 0 ? y : y - 399) / 400;
        long yoe = y - era * 400;
        long doy = (153L * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
        long doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
        return era * 146097 + doe - 719468;
    }

    /** "1990-05-17" → 그 일간에 맞는 캐릭터. 형식이 틀리면 null. */
    public static Character assign(String birth) {
        int[] ymd = parse(birth);
        if (ymd == null) return null;
        String stem = STEMS[dayStemIndex(ymd[0], ymd[1], ymd[2])];
        for (Character c : CHARACTERS) {
            if (stem.equals(c.stem)) return c;
        }
        return null;
    }

    public static String stemOf(String birth) {
        int[] ymd = parse(birth);
        return ymd == null ? null : STEMS[dayStemIndex(ymd[0], ymd[1], ymd[2])];
    }

    private static int[] parse(String birth) {
        if (birth == null) return null;
        String d = birth.replaceAll("[^0-9]", "");
        if (d.length() < 8) return null;
        try {
            return new int[]{Integer.parseInt(d.substring(0, 4)), Integer.parseInt(d.substring(4, 6)), Integer.parseInt(d.substring(6, 8))};
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // ───────── 저장 ─────────

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static String birth(Context c) {
        return prefs(c).getString(KEY_BIRTH, "");
    }

    public static Character saved(Context c) {
        String id = prefs(c).getString(KEY_CHARACTER_ID, "");
        return byId(id);
    }

    public static Character byId(String id) {
        for (Character ch : CHARACTERS) {
            if (ch.id.equals(id)) return ch;
        }
        return null;
    }

    public static void saveAssignment(Context c, String birth, Character ch) {
        prefs(c).edit().putString(KEY_BIRTH, birth).putString(KEY_CHARACTER_ID, ch.id).apply();
        clearCache();
    }

    public static void clearBirth(Context c) {
        prefs(c).edit().remove(KEY_BIRTH).apply();
    }

    /** VIP 결제는 아직 연결 전이다. 결제를 붙이면 여기만 바꾸면 된다. */
    public static boolean isVip(Context c) {
        return prefs(c).getBoolean(KEY_VIP, false);
    }

    /** VIP 만 원하는 캐릭터로 바꿀 수 있다. 성공하면 true. */
    public static boolean chooseAsVip(Context c, Character ch) {
        if (!isVip(c) || ch == null) return false;
        prefs(c).edit().putString(KEY_CHARACTER_ID, ch.id).apply();
        clearCache();
        return true;
    }

    // ───────── 그림: 캐릭터 옷 + 딸기 얼굴 ─────────

    private static final Map<String, Bitmap> CACHE = new HashMap<String, Bitmap>();
    private static Bitmap faceMask;
    private static JSONObject faceTable;

    public static synchronized void clearCache() {
        CACHE.clear();
    }

    public static void applyCharacter(ImageView view, Character ch, int res) {
        if (view == null) return;
        view.clearColorFilter();
        if (ch == null || ch.imageRes == 0) {
            view.setImageResource(res);
            return;
        }
        Bitmap b = picture(view.getContext(), ch, res);
        if (b != null) {
            view.setImageBitmap(b);
        } else {
            view.setImageResource(ch.imageRes);
        }
    }

    /** 걷는 옆·뒷모습은 캐릭터 옷 그림이 앞모습뿐이라 앞모습(기본 표정)으로 보여 준다. */
    private static int faceRes(int res) {
        if (res == R.drawable.side_left || res == R.drawable.side_right || res == R.drawable.back || res == R.drawable.front) {
            return R.drawable.idle;
        }
        return res;
    }

    /** 아이보리 바탕(#FBF7F0)에서 글자로 읽히도록(명암비 4.5:1 이상) 색을 어둡게 맞춘다. */
    static int readable(int c) {
        double bg = lum(0xFB, 0xF7, 0xF0);
        int r = Color.red(c), g = Color.green(c), b = Color.blue(c);
        for (int i = 0; i < 40; i++) {
            if ((bg + 0.05) / (lum(r, g, b) + 0.05) >= 4.5) break;
            r = r * 92 / 100;
            g = g * 92 / 100;
            b = b * 92 / 100;
        }
        return Color.rgb(r, g, b);
    }

    private static double lum(int r, int g, int b) {
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    }

    private static double lin(int v) {
        double c = v / 255.0;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }

    public static synchronized Bitmap picture(Context ctx, Character ch, int res) {
        int face = faceRes(res);
        String key = ch.id + ":" + face;
        Bitmap hit = CACHE.get(key);
        if (hit != null && !hit.isRecycled()) return hit;
        try {
            if (CACHE.size() > 8) CACHE.clear();
            Bitmap out = compose(ctx, ch, face);
            CACHE.put(key, out);
            return out;
        } catch (Throwable t) {
            return null;
        }
    }

    private static Bitmap compose(Context ctx, Character ch, int faceRes) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        o.inPreferredConfig = Bitmap.Config.ARGB_8888;
        Bitmap costume = BitmapFactory.decodeResource(ctx.getResources(), ch.imageRes, o);
        Bitmap expr = BitmapFactory.decodeResource(ctx.getResources(), faceRes, o);
        loadFaceData(ctx);
        JSONObject t = faceTable.getJSONObject("chars").getJSONObject(ch.id);
        float base = (float) faceTable.getDouble("w");

        // 1) 딸기 표정 그림에서 얼굴 부분만 남긴다
        Bitmap faceOnly = Bitmap.createBitmap(expr.getWidth(), expr.getHeight(), Bitmap.Config.ARGB_8888);
        Canvas fc = new Canvas(faceOnly);
        fc.drawBitmap(expr, 0, 0, null);
        Paint mp = new Paint(Paint.FILTER_BITMAP_FLAG);
        mp.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_IN));
        Matrix mm = new Matrix();
        mm.setScale(expr.getWidth() / (float) faceMask.getWidth(), expr.getHeight() / (float) faceMask.getHeight());
        fc.drawBitmap(faceMask, mm, mp);

        // 2) 캐릭터 옷 위에 딸기 얼굴을 크기·위치를 맞춰 얹는다
        Bitmap out = costume.copy(Bitmap.Config.ARGB_8888, true);
        Canvas c = new Canvas(out);
        float unit = costume.getWidth() / base;            // 자료 좌표 → 실제 그림 좌표
        float exprToBase = base / expr.getWidth();
        Matrix m = new Matrix();
        m.setScale((float) t.getDouble("s") * exprToBase * unit, (float) t.getDouble("s") * exprToBase * unit);
        m.postTranslate((float) t.getDouble("tx") * unit, (float) t.getDouble("ty") * unit);
        c.drawBitmap(faceOnly, m, new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG));
        faceOnly.recycle();
        if (expr != costume) expr.recycle();
        costume.recycle();
        return out;
    }

    private static void loadFaceData(Context ctx) throws Exception {
        if (faceMask == null) {
            InputStream in = ctx.getAssets().open("face_mask.png");
            faceMask = BitmapFactory.decodeStream(in);
            in.close();
        }
        if (faceTable == null) {
            InputStream in = ctx.getAssets().open("faces.json");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            faceTable = new JSONObject(bo.toString("UTF-8"));
        }
    }
}
