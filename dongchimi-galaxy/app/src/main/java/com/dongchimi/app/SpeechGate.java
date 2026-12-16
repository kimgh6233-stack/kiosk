package com.dongchimi.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioManager;

/**
 * 딸기가 음성으로 말해도 되는지 정합니다.
 *
 * - 유튜브·넷플릭스·인스타처럼 원래 소리가 나오는 앱을 쓰는 중이면
 *   음성으로 말하지 않고 말풍선으로만 말합니다.
 * - 기기 소리가 꺼져 있거나 무음·진동이면 말풍선으로만 말합니다.
 * - 사용자가 "공공장소예요"를 골랐으면 말풍선으로만 말합니다.
 * - "음성으로 말해도 돼"를 골랐고 위 조건에 걸리지 않으면 음성으로 말합니다.
 */
final class SpeechGate {

    static final String PREFS = "dongchimi_speech";
    static final String KEY_PLACE = "place_mode"; // "" 안 정함, "public" 공공장소, "voice" 음성 가능

    private SpeechGate() { }

    static String placeMode(Context ctx) {
        try {
            return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getString(KEY_PLACE, "");
        } catch (Exception e) {
            return "";
        }
    }

    /** 말하기 방식을 이미 한 번 물어봤는지 봅니다. 명령마다 창을 띄우지 않기 위해서입니다. */
    static boolean placeChoiceAsked(Context ctx) {
        try {
            return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getBoolean("place_choice_asked", false);
        } catch (Exception e) {
            return false;
        }
    }

    static void markPlaceChoiceAsked(Context ctx) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putBoolean("place_choice_asked", true)
                    .putLong("place_choice_asked_at", System.currentTimeMillis())
                    .apply();
        } catch (Exception ignored) { }
    }

    static void clearPlaceChoiceAsked(Context ctx) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .remove("place_choice_asked")
                    .remove("place_choice_asked_at")
                    .apply();
        } catch (Exception ignored) { }
    }

    /** 물어본 지 하루가 지났으면 다시 물어볼 수 있습니다. */
    static boolean placeChoiceDueAgain(Context ctx) {
        try {
            long at = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getLong("place_choice_asked_at", 0);
            return at > 0 && System.currentTimeMillis() - at > 86400000L;
        } catch (Exception e) {
            return false;
        }
    }

    static void setPlaceMode(Context ctx, String mode) {
        try {
            SharedPreferences.Editor ed =
                    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
            ed.putString(KEY_PLACE, mode).commit();
        } catch (Exception ignored) { }
    }

    /** 원래 소리가 나오는 영상·음악 앱인지 봅니다. */
    static boolean isMediaPackage(String pkg) {
        if (pkg == null || pkg.isEmpty()) return false;
        String p = pkg.toLowerCase(java.util.Locale.US);
        String[] keys = {"youtube", "netflix", "instagram", "tiktok", "musically",
                "twitch", "spotify", "wavve", "tving", "disney", "watcha",
                "primevideo", "hbomax", "iloen.melon", "geniemusic",
                "neowiz.android.bugs", "musicmate", "coupang.play",
                "facebook.katana", "barcelona", "afreecatv", "soop",
                "chzzk", "sktelecom.minit", "naver.vibe", "skt.mp3",
                "samsung.android.video"};
        for (String k : keys) if (p.contains(k)) return true;
        return false;
    }

    /** 기기 소리가 꺼져 있는지 봅니다. 무음·진동이거나 미디어 소리가 0이면 꺼진 것입니다. */
    static boolean isSoundOff(Context ctx) {
        try {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return false;
            if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return true;
            if (android.os.Build.VERSION.SDK_INT >= 23
                    && am.isStreamMute(AudioManager.STREAM_MUSIC)) return true;
            return am.getStreamVolume(AudioManager.STREAM_MUSIC) <= 0;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 소리 안 나는 앱(카카오톡·네이버·AI·사진첩 등)을 쓰는 중이고
     * 아직 말하기 방식을 안 골랐으면, 공공장소에 있을 확률이 높으니
     * "말풍선으로 해 줄까? 음성으로 말해 줄까?"라고 물어봐야 합니다.
     * 소리 나는 앱을 쓰거나 소리가 꺼져 있으면 묻지 않고 말풍선으로 말합니다.
     */
    static boolean needsPlaceChoice(Context ctx) {
        if (!placeMode(ctx).isEmpty()) return false;
        // 이미 물어봤는데 고르지 않았으면 음성을 영원히 막지 않습니다.
        // 하루 뒤에 다시 물어봅니다.
        if (placeChoiceAsked(ctx) && !placeChoiceDueAgain(ctx)) return false;
        if (isSoundOff(ctx)) return false;
        String foreground = ChatTapService.foregroundPackage();
        if (isMediaPackage(foreground)) return false;
        {
            // 노래나 영상 소리가 재생 중이면 묻지 않고 말풍선으로 말합니다.
            try {
                AudioManager am =
                        (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (am != null && am.isMusicActive()) return false;
            } catch (Exception ignored) { }
        }
        return true;
    }

    /**
     * 지금 음성으로 말해도 되는지 봅니다.
     * ownTtsSpeaking이 참이면 딸기 목소리 때문에 소리가 나는 것으로 보고 막지 않습니다.
     */
    static boolean shouldSpeak(Context ctx, boolean ownTtsSpeaking) {
        // 말하기 방식을 묻기 전에는 공공장소일 수 있어 말풍선으로만 말합니다.
        // 한 번 물어봤는데 고르지 않았으면 음성을 영원히 막지 않습니다.
        // 하루 뒤에 다시 물어봅니다.
        if (placeMode(ctx).isEmpty()
                && !(placeChoiceAsked(ctx) && !placeChoiceDueAgain(ctx))) {
            return false;
        }
        if ("public".equals(placeMode(ctx))) return false;
        if (isSoundOff(ctx)) return false;
        String foreground = ChatTapService.foregroundPackage();
        if (isMediaPackage(foreground)) return false;
        // 앞에 있는 앱을 모를 때(접근성이 꺼진 경우)는 영상·음악이 재생 중이면
        // 말풍선으로만 말합니다. 딸기 목소리 자체는 빼고 봅니다.
        if (!ownTtsSpeaking) {
            try {
                AudioManager am =
                        (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (am != null && am.isMusicActive()) return false;
            } catch (Exception ignored) { }
        }
        return true;
    }
}
