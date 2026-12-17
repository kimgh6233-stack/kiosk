package com.dongchimi.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.provider.Settings;

/**
 * 생활형 보안 비서입니다.
 * 백신 엔진인 척하지 않습니다. 수상한 문자·링크·보이스피싱 패턴을
 * 경고하고, 실제 검사는 삼성 디바이스 케어·V3 같은 공식 보안 앱으로
 * 바로 연결합니다. 문자 내용은 기기 밖으로 보내지 않습니다.
 */
public class SecurityAssistant {

    private static final String[] DEVICE_CARE = {
            "com.samsung.android.lool", "com.samsung.android.sm",
            "com.samsung.android.app.omcagent"};
    private static final String[] V3 = {
            "com.ahnlab.v3mobileplus", "com.ahnlab.v3mobile"};

    public static Commands.Result handle(Context ctx, String flat, String text) {
        if (flat == null) return null;
        boolean askCheck = flat.contains("보안검사") || flat.contains("바이러스검사")
                || flat.contains("백신") || flat.contains("디바이스케어")
                || flat.contains("브이쓰리") || flat.contains("v3")
                || flat.contains("휴대폰검사") || flat.contains("폰검사");
        boolean askRisk = flat.contains("위험설정") || flat.contains("권한점검")
                || flat.contains("보안설정") || flat.contains("위험한권한");
        boolean askSuspicious = flat.contains("보이스피싱") || flat.contains("스미싱")
                || flat.contains("피싱") || flat.contains("수상한문자")
                || flat.contains("수상한링크") || flat.contains("사기문자")
                || flat.contains("이문자") && (flat.contains("안전") || flat.contains("사기")
                        || flat.contains("눌러") || flat.contains("괜찮"));
        // 붙여 넣은 문자 본문 자체에 위험 패턴이 여러 개 겹치면 경고합니다.
        int score = riskScore(flat);
        boolean pastedRisk = score >= 3 && flat.length() >= 20;
        if (!askCheck && !askRisk && !askSuspicious && !pastedRisk) return null;

        Commands.Result r = new Commands.Result();
        r.mode = FeatureCatalog.CARD;
        r.appName = "__security__";

        if (askCheck) {
            Intent launch = firstInstalled(ctx, DEVICE_CARE);
            String name = "삼성 디바이스 케어";
            if (launch == null) {
                launch = firstInstalled(ctx, V3);
                name = "V3";
            }
            if (launch == null) {
                launch = new Intent(Settings.ACTION_SECURITY_SETTINGS);
                name = "보안 설정";
            }
            r.launchIntent = launch;
            r.reply = "실제 검사는 공식 보안 앱이 정확해요. " + name
                    + "를 열어 드릴게요. 거기서 검사를 눌러 주세요. "
                    + "저는 백신은 아니고, 수상한 문자와 링크를 조심하게 도와주는 비서예요.";
            return r;
        }
        if (askRisk) {
            r.launchIntent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            r.reply = "위험 설정은 이렇게 봐 주세요. 모르는 앱의 설치 허용은 꺼 두기, "
                    + "접근성과 기기 관리자는 아는 앱만 켜기, 화면 잠금은 지문이나 비밀번호로 하기예요. "
                    + "보안 설정을 열어 드릴게요.";
            return r;
        }
        // 수상한 문자·링크·보이스피싱 경고
        StringBuilder warn = new StringBuilder();
        warn.append("잠깐만요. 이건 조심해야 해요. ");
        if (flat.contains("http") || flat.contains("링크") || flat.contains(".com")
                || flat.contains(".kr") || flat.contains("bit.ly")) {
            warn.append("문자 속 링크는 누르지 마세요. ");
        }
        if (flat.contains("송금") || flat.contains("입금") || flat.contains("계좌")
                || flat.contains("카드") || flat.contains("인증번호")
                || flat.contains("비밀번호")) {
            warn.append("돈, 계좌, 인증번호를 묻는 건 사기 패턴이에요. 알려 주지 마세요. ");
        }
        if (flat.contains("검찰") || flat.contains("경찰") || flat.contains("은행")
                || flat.contains("엄마") || flat.contains("아들") || flat.contains("딸")) {
            warn.append("기관이나 가족인 척하는 전화와 문자가 많아요. 끊고, 원래 알던 번호로 직접 확인해 주세요. ");
        }
        warn.append("급하다고 재촉하면 더 의심해 주세요. "
                + "이미 눌렀거나 돈을 보냈다면 바로 은행과 경찰에 전화해 주세요. "
                + "검사가 필요하면 저에게 보안 검사라고 말해 주세요.");
        r.reply = warn.toString();
        r.mode = FeatureCatalog.VOICE;
        return r;
    }

    /** 위험 패턴이 몇 개 겹치는지 셉니다. 기기 안에서만 봅니다. */
    static int riskScore(String flat) {
        String[] keys = {"http", "링크눌러", "인증번호", "비밀번호", "계좌", "송금",
                "입금", "검찰", "수사", "긴급", "당첨", "환급", "택배", "미납",
                "앱설치", "원격", "상품권", "기프트카드"};
        int score = 0;
        for (String k : keys) if (flat.contains(k)) score++;
        return score;
    }

    private static Intent firstInstalled(Context ctx, String[] packages) {
        PackageManager pm = ctx.getPackageManager();
        for (String pkg : packages) {
            Intent launch = pm.getLaunchIntentForPackage(pkg);
            if (launch != null) return launch;
        }
        return null;
    }
}
