package com.dongchimi.app;

import java.util.regex.Pattern;

/**
 * 카드 번호, 계좌 비밀번호, 인증번호 같은 민감한 값을 다루지 않기 위한 공통 검사입니다.
 * 이 검사는 값을 저장·전송·낭독하기 전에 막는 용도이며, 검사한 값을 기록하지 않습니다.
 */
public final class SensitiveGuard {

    private static final Pattern RESIDENT_NUMBER =
            Pattern.compile("\\b\\d{6}[- ]?[1-8]\\d{6}\\b");
    private static final Pattern LONG_DIGITS =
            Pattern.compile("\\b\\d{12,19}\\b");
    private static final Pattern GROUPED_DIGITS =
            Pattern.compile("\\b(?:\\d{4}[- ]){2,4}\\d{2,4}\\b");
    private static final Pattern DIGIT_SEQUENCE =
            Pattern.compile("\\d[\\d\\- ]{2,}\\d|\\d{4,}");
    private static final String[] VALUE_LABELS = {
            "카드번호", "계좌번호", "계좌비밀번호", "결제비밀번호", "간편비밀번호",
            "인증번호", "보안카드", "주민등록번호", "비밀번호", "otp", "cvc", "cvv"
    };
    private static final String[] SCREEN_LABELS = {
            "카드번호", "계좌비밀번호", "결제비밀번호", "간편비밀번호", "인증번호입력",
            "인증번호를입력", "보안카드", "주민등록번호", "비밀번호입력",
            "비밀번호를입력", "결제인증", "간편결제인증", "본인인증번호",
            "cardnumber", "cardno", "cvv", "cvc", "otp", "password",
            "결제하기", "결제창", "간편결제", "카드결제", "송금하기",
            "이체하기", "본인인증", "인증하기"
    };

    private SensitiveGuard() {
    }

    private static String compact(String text) {
        return text == null ? "" : text.replaceAll("[\\s·|_.,:;!?()\\[\\]{}'\"“”‘’]", "")
                .toLowerCase(java.util.Locale.US);
    }

    /**
     * 민감한 값 자체가 들어 있는지 봅니다.
     * "비밀번호 관리 방법"처럼 주제만 말한 경우는 값으로 보지 않습니다.
     */
    public static boolean containsSensitiveValue(String text) {
        if (text == null || text.trim().isEmpty()) return false;
        String value = text.trim();
        if (RESIDENT_NUMBER.matcher(value).find()
                || LONG_DIGITS.matcher(value).find()) {
            return true;
        }
        java.util.regex.Matcher grouped = GROUPED_DIGITS.matcher(value);
        while (grouped.find()) {
            String digits = grouped.group().replaceAll("[^0-9]", "");
            if (digits.length() >= 12) return true;
        }
        String flat = compact(value);
        for (String label : VALUE_LABELS) {
            if (flat.contains(label) && DIGIT_SEQUENCE.matcher(value).find()) {
                return true;
            }
        }
        // "비밀번호는 ..."처럼 값을 직접 말하는 형태도 기억하거나 되읽지 않습니다.
        // compact()가 콜론을 지우므로 콜론·등호는 원문에서 봅니다.
        String spaced = value.replace(" ", "").toLowerCase(java.util.Locale.US);
        if ((flat.contains("비밀번호는") || spaced.contains("비밀번호:")
                || spaced.contains("비밀번호="))
                && flat.length() > "비밀번호는".length() + 2) {
            return true;
        }
        return false;
    }

    /** 화면 제목·입력칸 이름이 금융·결제·비밀번호 화면을 가리키는지 봅니다. */
    public static boolean isSensitiveScreenLabel(String text) {
        if (text == null || text.trim().isEmpty() || text.length() > 80) return false;
        if (containsSensitiveValue(text)) return true;
        String flat = compact(text);
        for (String label : SCREEN_LABELS) {
            if (flat.contains(label)) return true;
        }
        return false;
    }

    /** 들은 말을 화면에 되보여 줄 때 민감한 값은 가립니다. */
    public static String safeEcho(String text) {
        if (text == null) return "";
        return containsSensitiveValue(text)
                ? "민감한 내용은 표시하지 않아요."
                : text;
    }

    public static String refusalReply() {
        return "카드 번호, 계좌 비밀번호, 인증번호는 제가 보거나 듣거나 기억하지 않아요. "
                + "결제는 결제 앱이나 결제창에서 직접 확인해 주세요.";
    }
}
