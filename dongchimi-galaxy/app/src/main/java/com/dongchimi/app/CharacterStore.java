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
        // 루나 디자인 대파 AI만 배정합니다. 후드·딸기 디자인은 쓰지 않고, 동물마다 실제 8방향 그림을 씁니다.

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
            new Character("bear", "곰 망토", "천천히 곁에서 챙기는 성향", "#b08968", 0f, 1f, 1f, 0),
            new Character("wolf", "늑대 망토", "눈치 빠르게 길을 찾는 성향", "#6b7a8d", 0f, 1f, 1f, 0),
            new Character("owl", "부엉이 망토", "차분히 보고 기억하는 성향", "#5b7a99", 0f, 1f, 1f, 0),
            new Character("deer", "사슴 망토", "조용히 다가와 듣는 성향", "#7a9e6e", 0f, 1f, 1f, 0),
            new Character("cat", "고양이 망토", "호기심 많고 재빠른 성향", "#8a7ca8", 0f, 1f, 1f, 0),
            new Character("mouse", "쥐 망토", "작은 기회도 놓치지 않는 성향", "#8a8f98", 0f, 1f, 1f, 0),
            new Character("tiger", "호랑이 망토", "앞장서서 밀고 나가는 성향", "#e07a3f", 0f, 1f, 1f, 0),
            new Character("dragon", "용 망토", "크게 보고 도전하는 성향", "#2a9d8f", 0f, 1f, 1f, 0),
            new Character("snake", "뱀 망토", "조용히 깊이 생각하는 성향", "#7a9e6e", 0f, 1f, 1f, 0),
            new Character("horse", "말 망토", "자유롭게 달리는 성향", "#b08968", 0f, 1f, 1f, 0),
            new Character("sheep", "양 망토", "포근하게 감싸 주는 성향", "#d8c3a5", 0f, 1f, 1f, 0),
            new Character("monkey", "원숭이 망토", "재치 있게 풀어 가는 성향", "#a9714b", 0f, 1f, 1f, 0),
            new Character("dog", "강아지 망토", "곁에서 믿음직하게 지키는 성향", "#e9c46a", 0f, 1f, 1f, 0),
    };

    private static final String PREFS = "dongchimi_character";
    private static final String KEY_BIRTH = "birth";
    private static final String KEY_CHARACTER_ID = "character_id";
    private static final String KEY_FREE_CHANGE_USED = "free_change_used";

    private CharacterStore() {
    }

    /** 배정 캐릭터의 실제 동물 그림을 넣습니다. */
    public static void applyCharacter(ImageView view, Character character, int fallbackRes) {
        if (view == null) return;
        view.clearColorFilter();
        view.setImageResource(resolveImage(character, fallbackRes));
    }

    /**
     * 배정 캐릭터의 실제 동물 그림을 고릅니다. 토끼 그림에 색만 입혀
     * 다른 동물인 척하지 않습니다. 방향 그림은 그 동물의 8방향 그림으로,
     * 표정 그림은 토끼(무파)만 표정 그림을 쓰고 다른 동물은 앞모습을 씁니다.
     */
    public static int resolveImage(Character character, int fallbackRes) {
        if (character == null || "rabbit".equals(character.id)) {
            return fallbackRes;
        }
        String dir = directionName(fallbackRes);
        if (dir == null) dir = "front";
        switch (character.id) {
            case "bear": return bearImage(dir);
            case "wolf": return wolfImage(dir);
            case "owl": return owlImage(dir);
            case "deer": return deerImage(dir);
            case "cat": return catImage(dir);
            case "mouse": return mouseImage(dir);
            case "tiger": return tigerImage(dir);
            case "dragon": return dragonImage(dir);
            case "snake": return snakeImage(dir);
            case "horse": return horseImage(dir);
            case "sheep": return sheepImage(dir);
            case "monkey": return monkeyImage(dir);
            case "dog": return dogImage(dir);
            default: return fallbackRes;
        }
    }

    private static String directionName(int res) {
        if (res == R.drawable.front) return "front";
        if (res == R.drawable.back) return "back";
        if (res == R.drawable.side_left) return "left";
        if (res == R.drawable.side_right) return "right";
        if (res == R.drawable.diag_front_left) return "front_left";
        if (res == R.drawable.diag_front_right) return "front_right";
        if (res == R.drawable.diag_back_left) return "back_left";
        if (res == R.drawable.diag_back_right) return "back_right";
        return null;
    }


    private static int bearImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_bear_front;
            case "back": return R.drawable.char_bear_back;
            case "left": return R.drawable.char_bear_left;
            case "right": return R.drawable.char_bear_right;
            case "front_left": return R.drawable.char_bear_front_left;
            case "front_right": return R.drawable.char_bear_front_right;
            case "back_left": return R.drawable.char_bear_back_left;
            case "back_right": return R.drawable.char_bear_back_right;
            default: return R.drawable.char_bear_front;
        }
    }

    private static int wolfImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_wolf_front;
            case "back": return R.drawable.char_wolf_back;
            case "left": return R.drawable.char_wolf_left;
            case "right": return R.drawable.char_wolf_right;
            case "front_left": return R.drawable.char_wolf_front_left;
            case "front_right": return R.drawable.char_wolf_front_right;
            case "back_left": return R.drawable.char_wolf_back_left;
            case "back_right": return R.drawable.char_wolf_back_right;
            default: return R.drawable.char_wolf_front;
        }
    }

    private static int owlImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_owl_front;
            case "back": return R.drawable.char_owl_back;
            case "left": return R.drawable.char_owl_left;
            case "right": return R.drawable.char_owl_right;
            case "front_left": return R.drawable.char_owl_front_left;
            case "front_right": return R.drawable.char_owl_front_right;
            case "back_left": return R.drawable.char_owl_back_left;
            case "back_right": return R.drawable.char_owl_back_right;
            default: return R.drawable.char_owl_front;
        }
    }

    private static int deerImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_deer_front;
            case "back": return R.drawable.char_deer_back;
            case "left": return R.drawable.char_deer_left;
            case "right": return R.drawable.char_deer_right;
            case "front_left": return R.drawable.char_deer_front_left;
            case "front_right": return R.drawable.char_deer_front_right;
            case "back_left": return R.drawable.char_deer_back_left;
            case "back_right": return R.drawable.char_deer_back_right;
            default: return R.drawable.char_deer_front;
        }
    }

    private static int catImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_cat_front;
            case "back": return R.drawable.char_cat_back;
            case "left": return R.drawable.char_cat_left;
            case "right": return R.drawable.char_cat_right;
            case "front_left": return R.drawable.char_cat_front_left;
            case "front_right": return R.drawable.char_cat_front_right;
            case "back_left": return R.drawable.char_cat_back_left;
            case "back_right": return R.drawable.char_cat_back_right;
            default: return R.drawable.char_cat_front;
        }
    }

    private static int mouseImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_mouse_front;
            case "back": return R.drawable.char_mouse_back;
            case "left": return R.drawable.char_mouse_left;
            case "right": return R.drawable.char_mouse_right;
            case "front_left": return R.drawable.char_mouse_front_left;
            case "front_right": return R.drawable.char_mouse_front_right;
            case "back_left": return R.drawable.char_mouse_back_left;
            case "back_right": return R.drawable.char_mouse_back_right;
            default: return R.drawable.char_mouse_front;
        }
    }

    private static int tigerImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_tiger_front;
            case "back": return R.drawable.char_tiger_back;
            case "left": return R.drawable.char_tiger_left;
            case "right": return R.drawable.char_tiger_right;
            case "front_left": return R.drawable.char_tiger_front_left;
            case "front_right": return R.drawable.char_tiger_front_right;
            case "back_left": return R.drawable.char_tiger_back_left;
            case "back_right": return R.drawable.char_tiger_back_right;
            default: return R.drawable.char_tiger_front;
        }
    }

    private static int dragonImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_dragon_front;
            case "back": return R.drawable.char_dragon_back;
            case "left": return R.drawable.char_dragon_left;
            case "right": return R.drawable.char_dragon_right;
            case "front_left": return R.drawable.char_dragon_front_left;
            case "front_right": return R.drawable.char_dragon_front_right;
            case "back_left": return R.drawable.char_dragon_back_left;
            case "back_right": return R.drawable.char_dragon_back_right;
            default: return R.drawable.char_dragon_front;
        }
    }

    private static int snakeImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_snake_front;
            case "back": return R.drawable.char_snake_back;
            case "left": return R.drawable.char_snake_left;
            case "right": return R.drawable.char_snake_right;
            case "front_left": return R.drawable.char_snake_front_left;
            case "front_right": return R.drawable.char_snake_front_right;
            case "back_left": return R.drawable.char_snake_back_left;
            case "back_right": return R.drawable.char_snake_back_right;
            default: return R.drawable.char_snake_front;
        }
    }

    private static int horseImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_horse_front;
            case "back": return R.drawable.char_horse_back;
            case "left": return R.drawable.char_horse_left;
            case "right": return R.drawable.char_horse_right;
            case "front_left": return R.drawable.char_horse_front_left;
            case "front_right": return R.drawable.char_horse_front_right;
            case "back_left": return R.drawable.char_horse_back_left;
            case "back_right": return R.drawable.char_horse_back_right;
            default: return R.drawable.char_horse_front;
        }
    }

    private static int sheepImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_sheep_front;
            case "back": return R.drawable.char_sheep_back;
            case "left": return R.drawable.char_sheep_left;
            case "right": return R.drawable.char_sheep_right;
            case "front_left": return R.drawable.char_sheep_front_left;
            case "front_right": return R.drawable.char_sheep_front_right;
            case "back_left": return R.drawable.char_sheep_back_left;
            case "back_right": return R.drawable.char_sheep_back_right;
            default: return R.drawable.char_sheep_front;
        }
    }

    private static int monkeyImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_monkey_front;
            case "back": return R.drawable.char_monkey_back;
            case "left": return R.drawable.char_monkey_left;
            case "right": return R.drawable.char_monkey_right;
            case "front_left": return R.drawable.char_monkey_front_left;
            case "front_right": return R.drawable.char_monkey_front_right;
            case "back_left": return R.drawable.char_monkey_back_left;
            case "back_right": return R.drawable.char_monkey_back_right;
            default: return R.drawable.char_monkey_front;
        }
    }

    private static int dogImage(String dir) {
        switch (dir) {
            case "front": return R.drawable.char_dog_front;
            case "back": return R.drawable.char_dog_back;
            case "left": return R.drawable.char_dog_left;
            case "right": return R.drawable.char_dog_right;
            case "front_left": return R.drawable.char_dog_front_left;
            case "front_right": return R.drawable.char_dog_front_right;
            case "back_left": return R.drawable.char_dog_back_left;
            case "back_right": return R.drawable.char_dog_back_right;
            default: return R.drawable.char_dog_front;
        }
    }

    /** 옛 색 입히기 자리입니다. 지금은 실제 동물 그림을 써서 색을 입히지 않습니다. */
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
        if ("fox".equals(id)) id = "wolf";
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
