package com.dongchimi.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.widget.ImageView;

/**
 * 생년월일로 캐릭터를 배정합니다.
 * 사주는 재미로 보는 성향 표현일 뿐, 운명을 확정하는 말이 아닙니다.
 * 생년월일은 이 기기 안에만 저장하고 밖으로 보내지 않습니다.
 */
public final class CharacterStore {

    public static final class Character {
        public final String id;
        public final String name;
        public final String trait;
        public final int color;
        public final float hueShift;
        public final float saturation;
        public final float brightness;
        // 후드 그림 파일은 쓰지 않습니다. 표정 그림에 색을 입혀 캐릭터를 구분합니다.

        Character(String id, String name, String trait, String color,
                  float hueShift, float saturation, float brightness, int unusedImageRes) {
            this.id = id;
            this.name = name;
            this.trait = trait;
            this.color = Color.parseColor(color);
            this.hueShift = hueShift;
            this.saturation = saturation;
            this.brightness = brightness;
        }
    }

    // 아이폰 동치미와 같은 캐릭터와 같은 배정 방식입니다.
    public static final Character[] CHARACTERS = {
            new Character("rabbit", "토끼 망토", "루나와 같은 망토를 입은 토끼 대파 AI", "#0f5f5c", 0f, 1f, 1f, 0),
            new Character("bear", "곰 후드", "천천히 곁에서 챙기는 성향", "#b08968", -14f, 0.48f, 0.72f, 0),
            new Character("fox", "여우 후드", "눈치 빠르게 길을 찾는 성향", "#e07a3f", -4f, 1.18f, 0.94f, 0),
            new Character("owl", "부엉이 후드", "차분히 보고 기억하는 성향", "#5b7a99", 185f, 0.72f, 0.96f, 0),
            new Character("deer", "사슴 후드", "조용히 다가와 듣는 성향", "#7a9e6e", 92f, 0.62f, 0.9f, 0),
            new Character("cat", "고양이 후드", "호기심 많고 재빠른 성향", "#8a7ca8", 252f, 0.78f, 0.96f, 0),
            new Character("mouse", "쥐 후드", "작은 기회도 놓치지 않는 성향", "#8a8f98", 210f, 0.35f, 0.92f, 0),
            new Character("tiger", "호랑이 후드", "앞장서서 밀고 나가는 성향", "#e07a3f", -18f, 1.35f, 1.02f, 0),
            new Character("dragon", "용 후드", "크게 보고 도전하는 성향", "#2a9d8f", 150f, 0.85f, 0.98f, 0),
            new Character("snake", "뱀 후드", "조용히 깊이 생각하는 성향", "#7a9e6e", 105f, 0.75f, 0.94f, 0),
            new Character("horse", "말 후드", "자유롭게 달리는 성향", "#b08968", -28f, 0.65f, 0.82f, 0),
            new Character("sheep", "양 후드", "포근하게 감싸 주는 성향", "#d8c3a5", 28f, 0.45f, 1.08f, 0),
            new Character("monkey", "원숭이 후드", "재치 있게 풀어 가는 성향", "#a9714b", -38f, 0.72f, 0.78f, 0),
            new Character("dog", "강아지 후드", "곁에서 믿음직하게 지키는 성향", "#e9c46a", 42f, 1.05f, 1.04f, 0),
    };

    private static final String PREFS = "dongchimi_character";
    private static final String KEY_BIRTH = "birth";
    private static final String KEY_CHARACTER_ID = "character_id";
    private static final String KEY_FREE_CHANGE_USED = "free_change_used";

    private CharacterStore() {
    }

    /**
     * 표정 그림을 넣고 배정 캐릭터의 후드 색을 입힙니다.
     * 얼굴은 딸기와 같고 겉만 다르므로, 표정이 바뀌어도 캐릭터가 유지됩니다.
     */
    public static void applyCharacter(ImageView view, Character character, int fallbackRes) {
        if (view == null) return;
        view.setImageResource(fallbackRes);
        applyTint(view, character);
    }

    /** 배정 캐릭터마다 후드 색이 눈에 보이게 달라지도록 그림 색을 바꿉니다. */
    public static void applyTint(ImageView view, Character character) {
        if (view == null) return;
        if (character == null || (character.hueShift == 0f && character.saturation == 1f && character.brightness == 1f)) {
            view.clearColorFilter();
            return;
        }
        ColorMatrix matrix = new ColorMatrix();
        float angle = (float) Math.toRadians(character.hueShift);
        float cos = (float) Math.cos(angle);
        float sin = (float) Math.sin(angle);
        matrix.set(new float[]{
                0.213f + cos * 0.787f - sin * 0.213f,
                0.715f - cos * 0.715f - sin * 0.715f,
                0.072f - cos * 0.072f + sin * 0.928f, 0, 0,
                0.213f - cos * 0.213f + sin * 0.143f,
                0.715f + cos * 0.285f + sin * 0.140f,
                0.072f - cos * 0.072f - sin * 0.283f, 0, 0,
                0.213f - cos * 0.213f - sin * 0.787f,
                0.715f - cos * 0.715f + sin * 0.715f,
                0.072f + cos * 0.928f + sin * 0.072f, 0, 0,
                0, 0, 0, 1, 0
        });
        ColorMatrix saturation = new ColorMatrix();
        saturation.setSaturation(character.saturation);
        matrix.postConcat(saturation);
        ColorMatrix brightness = new ColorMatrix();
        brightness.setScale(character.brightness, character.brightness,
                character.brightness, 1f);
        matrix.postConcat(brightness);
        view.setColorFilter(new ColorMatrixColorFilter(matrix));
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** 생년월일 숫자 합으로 배정합니다. 같은 생년월일이면 같은 캐릭터가 나옵니다. */
    public static Character assign(String birth) {
        if (birth == null) return null;
        String digits = birth.replaceAll("[^0-9]", "");
        if (digits.length() < 8) return null;
        int year = Integer.parseInt(digits.substring(0, 4));
        int month = Integer.parseInt(digits.substring(4, 6));
        int day = Integer.parseInt(digits.substring(6, 8));
        // 없는 날짜로는 배정하지 않습니다. 2월 30일, 윤년 아닌
        // 해의 2월 29일, 4월 31일도 없는 날짜입니다.
        if (year < 1900 || year > 2100 || month < 1 || month > 12
                || day < 1 || day > 31) return null;
        int[] monthDays = {31, 28, 31, 30, 31, 30,
                31, 31, 30, 31, 30, 31};
        int maxDay = monthDays[month - 1];
        if (month == 2 && ((year % 4 == 0 && year % 100 != 0)
                || year % 400 == 0)) maxDay = 29;
        if (day > maxDay) return null;
        // 십이간지(연도)와 오행 느낌(월·일)을 섞어 사주 성향별로 배정합니다.
        int index = Math.floorMod(year + month * 3 + day, CHARACTERS.length);
        return CHARACTERS[index];
    }

    public static Character next(Character current) {
        if (current == null) return CHARACTERS[0];
        for (int i = 0; i < CHARACTERS.length; i++) {
            if (CHARACTERS[i].id.equals(current.id)) {
                return CHARACTERS[(i + 1) % CHARACTERS.length];
            }
        }
        return CHARACTERS[0];
    }

    public static String birth(Context context) {
        return prefs(context).getString(KEY_BIRTH, "");
    }

    public static Character saved(Context context) {
        String id = prefs(context).getString(KEY_CHARACTER_ID, "");
        for (Character character : CHARACTERS) {
            if (character.id.equals(id)) return character;
        }
        return null;
    }

    /** 패드 대파 AI 무파(000002)를 루나와 같은 토끼 망토 디자인으로 등록합니다.
     *  이미 다른 캐릭터가 배정돼 있으면 바꾸지 않습니다. */
    public static Character registerPadRabbit(Context context) {
        Character current = saved(context);
        if (current != null) return current;
        prefs(context).edit().putString(KEY_CHARACTER_ID, CHARACTERS[0].id).commit();
        return CHARACTERS[0];
    }

    public static boolean freeChangeUsed(Context context) {
        return prefs(context).getBoolean(KEY_FREE_CHANGE_USED, false);
    }

    /**
     * 배정 결과를 저장합니다. 무료 변경을 이미 쓴 뒤에는
     * 생년월일을 다시 넣어도 무료 변경이 되살아나지 않습니다.
     */
    public static void saveAssignment(Context context, String birth, Character character) {
        prefs(context).edit()
                .putString(KEY_BIRTH, birth)
                .putString(KEY_CHARACTER_ID, character.id)
                .commit();
    }

    /** 한 번뿐인 무료 변경으로 다음 캐릭터로 바꿉니다. */
    public static Character useFreeChange(Context context) {
        Character current = saved(context);
        if (current == null) return null;
        return useFreeChangeTo(context, next(current));
    }

    /**
     * 한 번뿐인 무료 변경으로 원하는 캐릭터로 바꿉니다.
     * 이미 무료 변경을 썼거나, 지금 캐릭터와 같으면 바꾸지 않고 null을 돌려줍니다.
     */
    public static Character useFreeChangeTo(Context context, Character target) {
        Character current = saved(context);
        if (current == null || target == null || freeChangeUsed(context)) return null;
        if (current.id.equals(target.id)) return null;
        prefs(context).edit()
                .putString(KEY_CHARACTER_ID, target.id)
                .putBoolean(KEY_FREE_CHANGE_USED, true)
                .commit();
        return target;
    }

    /** 생년월일만 지웁니다. 배정받은 캐릭터는 그대로 둡니다. */
    public static void clearBirth(Context context) {
        prefs(context).edit().remove(KEY_BIRTH).commit();
    }
}
