package com.dongchimi.app;

import java.util.regex.Pattern;

/**
 * 카드 번호, 계좌 비밀번호, 인증번호 같은 민감한 값을 다루지 않기 위한 공통 검사입니다.
 * 이 검사는 값을 저장·전송·낭독하기 전에 막는 용도이며, 검사한 값을 기록하지 않습니다.
 */
public final class SensitiveGuard {

    private static final Pattern RESIDENT_NUMBER =
            Pattern.compile("\\b\\d{6}[- .,/]?[1-8]\\d{6}\\b");
    private static final Pattern LONG_DIGITS =
            Pattern.compile("\\b\\d{12,19}\\b");
    // 점·쉼표·빗금으로 나눠 말한 카드 번호도 같은 값입니다.
    private static final Pattern GROUPED_DIGITS =
            Pattern.compile("\\b(?:\\d{4}[- .,/]){2,4}\\d{2,4}\\b");
    private static final Pattern DIGIT_SEQUENCE =
            Pattern.compile("\\d[\\d\\- ]{2,}\\d|\\d{4,}");
    private static final String[] VALUE_LABELS = {
            "카드번호", "계좌번호", "계좌비밀번호", "결제비밀번호", "간편비밀번호",
            "인증번호", "보안카드", "주민등록번호", "비밀번호",
            "보안코드", "인증코드", "일회용비밀번호", "임시비밀번호",
            "카드비밀번호", "승인번호", "보안키", "인증키", "접속코드",
            "확인코드", "일회용코드"
    };
    // 혼자 있어도 금융·결제·비밀번호 화면으로 보는 강한 이름입니다.
    private static final String[] SCREEN_LABELS = {
            "카드번호", "계좌비밀번호", "결제비밀번호", "간편비밀번호", "인증번호입력",
            "인증번호를입력", "보안카드", "주민등록번호", "비밀번호입력",
            "비밀번호를입력", "결제인증", "간편결제인증", "본인인증번호",
            "결제창", "cardnumber", "cardno", "핀번호", "간편인증", "생체인증",
            "지문인증", "얼굴인증", "보안키패드", "결제수단", "카드정보입력",
            "계좌정보입력", "송금비밀번호", "이체비밀번호", "출금비밀번호",
            "승인번호", "보안키", "인증키",
            "카드등록", "계좌등록", "보안문자입력", "보안코드", "인증코드",
            "일회용비밀번호", "임시비밀번호", "securitycode", "passcode"
    };
    // 일반 앱 메뉴·버튼에도 흔한 약한 이름입니다. 하나만으로는 숨지 않고,
    // 서로 다른 약한 이름이 두 개 이상 같이 보일 때만 결제 화면으로 봅니다.
    // 예: 쇼핑 상품 화면의 "결제하기" 하나, 설정의 "본인인증" 하나는 숨지 않습니다.
    private static final String[] WEAK_SCREEN_LABELS = {
            "결제하기", "간편결제", "카드결제", "송금하기",
            "이체하기", "본인인증", "인증하기", "인증번호",
            "주문결제", "결제금액", "총결제금액", "결제정보", "할부개월",
            "무이자할부", "송금금액", "이체금액", "출금금액"
    };
    // 영문 약자는 단어 조각으로만 봅니다. "hotpot" 속 otp, "footprint" 같은
    // 일반 글자에 반응해 일반 앱에서 사라지지 않게 하기 위해서입니다.
    private static final String[] TOKEN_LABELS = {"cvv", "cvc", "otp", "password", "passcode"};

    private SensitiveGuard() {
    }

    private static final Pattern PHONE_NUMBER =
            Pattern.compile("\\b01[016789][- .]?\\d{3,4}[- .]?\\d{4}\\b");
    // 점·쉼표·빗금으로 한 자리씩 나눠 말한 인증번호도 같은 값입니다.
    // 날짜(2026.12.16)처럼 덩어리가 큰 표기는 여기서 잡지 않습니다.
    private static final Pattern DOTTED_DIGITS =
            Pattern.compile("(?:\\d[.,/]){5,}\\d");

    /**
     * 숫자와 한글 숫자 낱말(영·공·일·이·삼·사·오·육·칠·팔·구)이
     * 띄어쓰기·하이픈을 사이에 두고 이어진 가장 긴 길이를 셉니다.
     * 값을 돌려주지 않고 길이만 돌려줍니다.
     */
    public static int longestDigitRun(String text) {
        if (text == null) return 0;
        int best = 0;
        int run = 0;
        boolean gap = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            boolean digit = (c >= '0' && c <= '9')
                    || (c >= '０' && c <= '９')
                    || "영공일이삼사오육칠팔구".indexOf(c) >= 0;
            if (digit) {
                run++;
                gap = false;
                if (run > best) best = run;
            } else if ((c == ' ' || c == '-' || c == '·') && run > 0 && !gap) {
                gap = true;
            } else {
                run = 0;
                gap = false;
            }
        }
        return best;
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
        // 전각 숫자(１２３４)도 같은 숫자입니다.
        StringBuilder normalized = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            normalized.append(c >= '０' && c <= '９'
                    ? (char) ('0' + (c - '０')) : c);
        }
        value = normalized.toString();
        if (RESIDENT_NUMBER.matcher(value).find()
                || LONG_DIGITS.matcher(value).find()
                || PHONE_NUMBER.matcher(value).find()
                || DOTTED_DIGITS.matcher(value).find()) {
            return true;
        }
        // 한글로 한 자리씩 말한 숫자도 숫자입니다.
        // "인증번호 일이삼사오육", "카드번호 일 이 삼 사 ..."처럼
        // 이름과 함께 말하거나, 여덟 자리 이상 길게 이어 말하면
        // 검색·기록·낭독으로 넘기지 않습니다.
        // 버스 번호처럼 네 자리 안팎의 짧은 말은 막지 않습니다.
        int koreanRun = longestDigitRun(value);
        if (koreanRun >= 8) return true;
        String flatEarly = compact(value);
        if (koreanRun >= 4) {
            String[] spokenLabels = {"인증번호", "카드번호", "계좌번호",
                    "계좌비밀번호", "결제비밀번호", "간편비밀번호", "보안카드",
                    "주민등록번호", "비밀번호", "계좌", "카드", "핀번호",
                    "보안코드", "인증코드", "일회용비밀번호", "임시비밀번호",
                    "카드비밀번호", "승인번호", "보안키", "인증키",
                    "접속코드", "확인코드", "일회용코드"};
            for (String label : spokenLabels) {
                if (flatEarly.contains(label)) return true;
            }
        }
        java.util.regex.Matcher grouped = GROUPED_DIGITS.matcher(value);
        while (grouped.find()) {
            String digits = grouped.group().replaceAll("[^0-9]", "");
            if (digits.length() >= 12) return true;
        }
        String flat = compact(value);
        // "핀 1234"처럼 핀 뒤에 네 자리 이상이 붙으면 값입니다.
        // "핀란드", "핀셋" 같은 일반 말은 제외합니다.
        if (java.util.regex.Pattern.compile("핀(?![란셋])\\d{4,}")
                .matcher(flat).find()) {
            return true;
        }
        // otp·cvc·cvv는 낱말로만 봅니다. "hotpot 1234" 같은 말에 반응하지 않게요.
        for (String token : value.toLowerCase(java.util.Locale.US)
                .split("[^a-z0-9]+")) {
            // "otp123456"처럼 붙여 말해도 같은 값입니다.
            boolean otpToken = token.equals("otp") || token.equals("cvc")
                    || token.equals("cvv") || token.equals("pin")
                    || token.equals("passcode")
                    || token.matches("(otp|cvc|cvv|pin)\\d+");
            if (otpToken && DIGIT_SEQUENCE.matcher(value).find()) {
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
            // 주제 말은 바로 뒤에 붙을 때만 인정합니다.
            // "비밀번호 값변경"처럼 값 뒤에 주제 말을 붙여 우회하지 못하게요.
            String afterTopic = after;
            for (String particle : new String[]{"를", "을", "은", "는", "이", "가"}) {
                if (afterTopic.startsWith(particle)) {
                    afterTopic = afterTopic.substring(particle.length());
                    break;
                }
            }
            boolean topic = false;
            for (String t : topics) if (afterTopic.startsWith(t)) topic = true;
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
        if (text == null || text.trim().isEmpty() || text.length() > 1000) return false;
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
            // "password123"처럼 붙은 이름도 비밀번호 칸입니다.
            if (token.startsWith("password")
                    || token.startsWith("passcode")) return true;
        }
        return false;
    }

    /** 약한 결제 이름이 들어 있으면 그 이름을, 없으면 빈 글자를 돌려줍니다. */
    public static String weakSensitiveScreenLabel(String text) {
        java.util.Set<String> found = weakSensitiveScreenLabels(text);
        return found.isEmpty() ? "" : found.iterator().next();
    }

    /** 한 글자 덩어리 안에 약한 결제 이름이 여럿이면 모두 돌려줍니다.
     *  "결제금액 결제하기" 한 줄만 보여도 결제 화면으로 보기 위해서입니다. */
    public static java.util.Set<String> weakSensitiveScreenLabels(String text) {
        java.util.Set<String> found = new java.util.HashSet<>();
        if (text == null || text.trim().isEmpty() || text.length() > 200) {
            return found;
        }
        String flat = compact(text);
        for (String label : WEAK_SCREEN_LABELS) {
            if (flat.contains(label)) found.add(label);
        }
        // "총결제금액" 속 "결제금액"처럼 겹치는 이름은 하나로 셉니다.
        java.util.Set<String> overlapped = new java.util.HashSet<>();
        for (String a : found) {
            for (String b : found) {
                if (!a.equals(b) && b.contains(a)) overlapped.add(a);
            }
        }
        found.removeAll(overlapped);
        return found;
    }

    /** 들은 말을 화면에 되보여 줄 때 민감한 값은 가립니다. */
    public static String safeEcho(String text) {
        if (text == null) return "";
        if (containsSensitiveValue(text)) {
            return "민감한 내용은 표시하지 않아요.";
        }
        // 들은 말을 되보여 줄 때는 다섯 자리 이상 숫자 덩어리를 가립니다.
        // 인증번호를 그대로 되보여 주지 않기 위해서입니다.
        // 네 자리 버스 번호(5627)는 그대로 보여 줍니다.
        String masked = text.replaceAll(
                "\\d(?:[\\d\\- .,/]*\\d){4,}", "•••");
        // "1 2 3 4", "1.2.3.4"처럼 한 자리씩 나눠 말한 네 자리도
        // 비밀번호일 수 있어 가립니다. 붙여 쓴 버스 번호(5627)는
        // 그대로 보여 줍니다.
        masked = masked.replaceAll(
                "\\d(?:[ \\-.,/]\\d){3,}", "•••");
        masked = masked.replaceAll(
                "[０-９](?:[ \\-.,/][０-９]){3,}", "•••");
        masked = masked.replaceAll(
                "[영공일이삼사오육칠팔구]"
                        + "(?:[ \\-][영공일이삼사오육칠팔구]){3,}",
                "•••");
        masked = PHONE_NUMBER.matcher(masked).replaceAll("•••");
        masked = masked.replaceAll(
                "[０-９](?:[０-９\\- .,/]*[０-９]){4,}", "•••");
        return masked.replaceAll(
                "[영공일이삼사오육칠팔구](?:[영공일이삼사오육칠팔구\\- ]*[영공일이삼사오육칠팔구]){4,}",
                "•••");
    }

    /**
     * 카카오톡 채널·문자 알림 속에 금융 내용이 섞였는지 봅니다.
     * 보낸 곳 이름이 은행·증권·카드·페이거나, 승인·출금·입금·잔액 같은
     * 금융 말과 금액이 함께 있으면 말풍선에 띄우지 않습니다.
     * "회의 승인됐어"처럼 금액 없는 일상 말은 막지 않습니다.
     */
    public static boolean isFinanceNotification(String head, String body) {
        // "페이지"·"페이스북"·"은행나무" 같은 일반 말 속 조각으로 막지 않습니다.
        String h = compact(head == null ? "" : head)
                .replace("페이지", "").replace("페이스북", "")
                .replace("페이퍼", "").replace("은행나무", "");
        String all = compact((head == null ? "" : head) + " "
                + (body == null ? "" : body));
        if (containsSensitiveValue((head == null ? "" : head) + " "
                + (body == null ? "" : body))) return true;
        if (!h.contains("페이스북")) {
            String[] senders = {"은행", "증권", "캐피탈", "저축은행", "보험",
                    "자산운용", "카드사", "페이", "뱅크", "투자증권"};
            for (String sender : senders) {
                if (h.contains(sender)) return true;
            }
            if (h.contains("카드") && !h.contains("게임")
                    && !h.contains("포토카드")) return true;
        }
        String[] strong = {"인증번호", "비밀번호", "보안카드", "잔액", "잔고",
                "출금", "입금", "이체완료", "송금완료", "결제승인", "카드승인",
                "승인금액", "이용금액", "청구금액", "대출만기", "상환일",
                "거래내역", "계좌번호", "카드번호", "한도초과", "연체"};
        for (String word : strong) {
            if (all.contains(word)) return true;
        }
        boolean money = all.matches(".*\\d[\\d,]*원.*")
                || all.contains("만원") || all.contains("천원");
        if (money) {
            String[] financeWords = {"승인", "결제", "송금", "이체", "계좌",
                    "카드", "대출", "환급", "입금", "출금", "잔액", "한도",
                    "보내줘", "보내주", "입금해", "송금해"};
            for (String word : financeWords) {
                if (all.contains(word)) return true;
            }
        }
        return false;
    }

    /** 입력칸 이름이 카드·계좌·인증·비밀번호 입력인지 봅니다. */
    public static boolean isSensitiveInputLabel(String text) {
        if (text == null || text.trim().isEmpty() || text.length() > 80) {
            return false;
        }
        if (isSensitiveScreenLabel(text)) return true;
        String flat = compact(text);
        // "카드뉴스 검색", "인증샷" 같은 일반 입력칸 이름으로 숨지 않습니다.
        String cleaned = flat.replace("카드뉴스", "").replace("포토카드", "")
                .replace("기프트카드", "").replace("인증샷", "");
        String[] keys = {"카드", "계좌", "비밀번호", "인증", "핀번호",
                "보안문자", "주민등록"};
        flat = cleaned;
        for (String key : keys) {
            if (flat.contains(key)) return true;
        }
        return false;
    }

    public static String refusalReply() {
        return "카드 번호, 계좌 비밀번호, 인증번호는 제가 보거나 듣거나 기억하지 않아요. "
                + "결제는 결제 앱이나 결제창에서 직접 확인해 주세요.";
    }
}
