package com.dongchimi.app;

import android.content.Context;
import android.media.MediaPlayer;

/**
 * 제작된 대파 AI 목소리(17살 느낌, 한국말하는 동물 안내)를 재생합니다.
 * 기기 TTS 기계음은 쓰지 않습니다. 제작 음성이 있는 짧은 안내만
 * 목소리로 말하고, 나머지 긴 안내는 말풍선으로만 보여 줍니다.
 */
public final class CraftedVoice {

    public interface Done {
        void onDone();
    }

    private static MediaPlayer player;
    private static Done pendingDone;

    private CraftedVoice() {
    }

    /** 문장에 맞는 제작 음성이 있으면 그 음원 번호, 없으면 0입니다. */
    public static int voiceFor(String text) {
        if (text == null) return 0;
        String t = text.trim();
        if (t.contains("말씀하세요")) return R.raw.voice_yes;
        if (t.contains("듣고 있어")) return R.raw.voice_listening;
        if (t.contains("못 들") || t.contains("다시 한 번 말")) {
            return R.raw.voice_missed;
        }
        if (t.contains("발바닥")) return R.raw.voice_sole;
        if (t.contains("여기 있어") || t.contains("저 왔어요")
                || t.contains("다 켜졌어요")) return R.raw.voice_here;
        if (t.contains("검색")) return R.raw.voice_search;
        if (t.contains("타이머") || t.contains("알람")) {
            return R.raw.voice_timer;
        }
        if (t.contains("도와") || t.contains("무엇을 도와")) {
            return R.raw.voice_help;
        }
        if (t.contains("알겠어요") || t.startsWith("네, 알겠")) {
            return R.raw.voice_ok;
        }
        if (t.contains("안녕하세요") || t.contains("반가워요")) {
            return R.raw.voice_greet;
        }
        if (t.equals("네!") || t.equals("네")) return R.raw.voice_ne;
        return 0;
    }

    public static boolean hasVoice(String text) {
        return voiceFor(text) != 0;
    }

    public static boolean isPlaying() {
        try {
            return player != null && player.isPlaying();
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 제작 음성을 재생합니다. 재생을 시작하면 true를 돌려줍니다.
     * 앞 음성이 나오고 있으면 끊고 새 음성을 냅니다.
     */
    public static boolean play(Context context, String text, Done done) {
        int res = voiceFor(text);
        if (res == 0 || context == null) return false;
        stop();
        try {
            player = MediaPlayer.create(context.getApplicationContext(), res);
            if (player == null) return false;
            pendingDone = done;
            player.setOnCompletionListener(mp -> finish());
            player.setOnErrorListener((mp, what, extra) -> {
                finish();
                return true;
            });
            player.start();
            return true;
        } catch (Exception e) {
            finish();
            return false;
        }
    }

    public static void stop() {
        MediaPlayer mp = player;
        player = null;
        pendingDone = null;
        if (mp != null) {
            try { mp.stop(); } catch (Exception ignored) { }
            try { mp.release(); } catch (Exception ignored) { }
        }
    }

    private static void finish() {
        MediaPlayer mp = player;
        player = null;
        Done done = pendingDone;
        pendingDone = null;
        if (mp != null) {
            try { mp.release(); } catch (Exception ignored) { }
        }
        if (done != null) {
            try { done.onDone(); } catch (Exception ignored) { }
        }
    }
}
