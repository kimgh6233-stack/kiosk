package com.dongchimi.app;

/**
 * 대파 AI 공통 기본 모델의 환경 프로필.
 * 모든 대파 AI는 같은 공통 옵션(움직임·표정·자율성·두 번 터치 음성·
 * 발바닥 고유번호·안전 기준)을 갖고, 맡은 환경에 맞게 기능만 열고 억제한다.
 * 억제는 능력이 없다는 뜻이 아니라 이 역할에서는 실행하지 않는다는 뜻이다.
 *
 * 무파(삼성 패드 동치미)는 일상 비서와 교통 안내를 열고,
 * 타로 웹사이트 전용 카드 안내는 억제한다.
 * 루나(웹사이트 안내)는 반대로 교통 안내를 억제한다.
 */
public final class DaepaProfile {
    private DaepaProfile() {}

    // 공통 기본 옵션 (루나·무파·딸기 동일)
    public static final long SOLE_SHOW_IDLE_MS = 60_000L;      // 1분 터치 없으면 발바닥 보여 주기
    public static final long SETTINGS_LONG_PRESS_MS = 4_000L; // 설정은 4초 이상 꾹 눌렀을 때만
    public static final String DOUBLE_TAP_REPLY = "네! 말씀하세요";
    public static final String DOUBLE_TAP_REPLY_LISTENING = "네! 듣고 있어요";
    public static final boolean AUTO_MIC = false;             // 마이크는 직접 켠 경우에만

    // 무파 환경 프로필 (삼성 패드 동치미)
    public static final String ROLE = "galaxy-secretary";
    public static final String PLACE = "samsung-pad-dongchimi";
    public static final boolean DAILY_SECRETARY = true;
    public static final boolean TRANSPORT_GUIDE = true;   // 버스·지하철 안내
    public static final boolean APP_LAUNCH = true;
    public static final boolean VOICE_COMMAND = true;
    public static final boolean WEBSITE_GUIDE = false;    // 타로 웹사이트 전용 안내 억제
    public static final boolean CARD_GUIDE = false;       // 타로 카드 안내 억제
    public static final boolean ACCESSIBILITY_FORCED = false; // 접근성 권한 강제 금지

    public static boolean capabilityEnabled(String name) {
        if (name == null) return false;
        switch (name) {
            case "dailySecretary": return DAILY_SECRETARY;
            case "transportGuide": return TRANSPORT_GUIDE;
            case "appLaunch": return APP_LAUNCH;
            case "voiceCommand": return VOICE_COMMAND;
            case "websiteGuide": return WEBSITE_GUIDE;
            case "cardGuide": return CARD_GUIDE;
            case "autoMic": return AUTO_MIC;
            default: return false;
        }
    }
}
