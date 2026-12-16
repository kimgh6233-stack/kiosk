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
            "인증번호", "보안카드", "주민등록번호", "비밀번호"
    };
    // 혼자 있어도 금융·결제·비밀번호 화면으로 보는 강한 이름입니다.
    private static final String[] SCREEN_LABELS = {
            "카드번호", "계좌비밀번호", "결제비밀번호", "간편비밀번호", "인증번호입력",
            "인증번호를입력", "보안카드", "주민등록번호", "비밀번호입력",
            "비밀번호를입력", "결제인증", "간편결제인증", "본인인증번호",
            "결제창", "cardnumber", "cardno"
    };
    // 일반 앱 메뉴·버튼에도 흔한 약한 이름입니다. 하나만으로는 숨지 않고,
    // 서로 다른 약한 이름이 두 개 이상 같이 보일 때만 결제 화면으로 봅니다.
    // 예: 쇼핑 상품 화면의 "결제하기" 하나, 설정의 "본인인증" 하나는 숨지 않습니다.
    private static final String[] WEAK_SCREEN_LABELS = {
            "결제하기", "간편결제", "카드결제", "송금하기",
            "이체하기", "본인인증", "인증하기", "인증번호"
    };
    // 영문 약자는 단어 조각으로만 봅니다. "hotpot" 속 otp, "footprint" 같은
    // 일반 글자에 반응해 일반 앱에서 사라지지 않게 하기 위해서입니다.
    private static final String[] TOKEN_LABELS = {"cvv", "cvc", "otp", "password"};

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
        // otp·cvc·cvv는 낱말로만 봅니다. "hotpot 1234" 같은 말에 반응하지 않게요.
        for (String token : value.toLowerCase(java.util.Locale.US)
                .split("[^a-z0-9]+")) {
            if ((token.equals("otp") || token.equals("cvc")
                    || token.equals("cvv"))
                    && DIGIT_SEQUENCE.matcher(value).find()) {
                return true;
            }
        }
        // "인증번호는 123456"처럼 이름과 숫자가 함께 있으면 값으로 봅니다.
        // 아래 이름 검사가 같은 일을 하지만, 띄어 쓴 숫자도 잡습니다.
        if (flat.contains("인증번호")
                && value.replaceAll("[^0-9]", "").length() >= 4) {
            return true;
        }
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
        // "비밀번호 abcdef"처럼 숫자 없이 값만 말한 경우도 막습니다.
        // "비밀번호 관리 방법"처럼 주제만 묻는 경우는 값으로 보지 않습니다.
        int pw = flat.indexOf("비밀번호");
        if (pw >= 0) {
            String after = flat.substring(pw + "비밀번호".length());
            String[] topics = {"관리방법", "변경방법", "바꾸는방법", "설정방법",
                    "재설정방법", "잊어버렸", "잊은", "입력", "화면",
                    "변경", "바꾸", "설정", "재설정", "관리", "찾기", "찾아"};
            boolean topic = false;
            for (String t : topics) if (after.contains(t)) topic = true;
            if (!topic && after.length() >= 3) return true;
        }
        return false;
    }

    /**
     * 화면 제목·입력칸 이름이 금융·결제·비밀번호 화면을 가리키는지 봅니다.
     * 긴 숫자(주문번호·송장번호)만으로는 숨지 않습니다. 그런 숫자는
     * 누르기·읽기 단계에서 따로 막고, 화면 숨김은 이름으로만 정합니다.
     */
    public static boolean isSensitiveScreenLabel(String text) {
        if (text == null || text.trim().isEmpty() || text.length() > 80) return false;
        String flat = compact(text);
        for (String label : SCREEN_LABELS) {
            if (flat.contains(label)) return true;
        }
        String[] tokens = text.toLowerCase(java.util.Locale.US)
                .split("[^a-z0-9]+");
        for (String token : tokens) {
            for (String label : TOKEN_LABELS) {
                if (token.equals(label)) return true;
            }
        }
        return false;
    }

    /** 약한 결제 이름이 들어 있으면 그 이름을, 없으면 빈 글자를 돌려줍니다. */
    public static String weakSensitiveScreenLabel(String text) {
        if (text == null || text.trim().isEmpty() || text.length() > 80) return "";
        String flat = compact(text);
        for (String label : WEAK_SCREEN_LABELS) {
            if (flat.contains(label)) return label;
        }
        return "";
    }

    /** 들은 말을 화면에 되보여 줄 때 민감한 값은 가립니다. */
    public static String safeEcho(String text) {
        if (text == null) return "";
        if (containsSensitiveValue(text)) {
            return "민감한 내용은 표시하지 않아요.";
        }
        // 들은 말을 되보여 줄 때는 긴 숫자 덩어리만 가립니다.
        return LONG_DIGITS.matcher(text).replaceAll("•••");
    }

    public static String refusalReply() {
        return "카드 번호, 계좌 비밀번호, 인증번호는 제가 보거나 듣거나 기억하지 않아요. "
                + "결제는 결제 앱이나 결제창에서 직접 확인해 주세요.";
    }
}
