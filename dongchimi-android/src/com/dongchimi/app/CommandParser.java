package com.dongchimi.app;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 들은 말을 뜻으로 바꾸는 순수 자바 해석기.
 * 안드로이드 기능을 쓰지 않아서 컴퓨터에서도 바로 시험할 수 있다.
 */
public final class CommandParser {

    public enum Kind { EMPTY, STOP, HIDE, RISKY, SEARCH, OPEN_KNOWN, SETTINGS, CAMERA, GALLERY, DIAL, OPEN_BY_LABEL, CHAT }

    public static final class Parsed {
        public Kind kind;
        public String heard = "";
        public String query;        // 검색어
        public String appKey;       // KNOWN 의 키 (보여 줄 이름은 displayName)
        public String label;        // 앱 이름으로 찾을 때 쓸 글자
        public boolean openVerb;    // "열어", "켜" 같은 말이 들어 있는지
        public String reply;
    }

    /** 이름 → 패키지. 긴 이름을 먼저 둬야 "네이버지도"가 "네이버"보다 먼저 잡힌다. */
    public static final Map<String, String> KNOWN = new LinkedHashMap<String, String>();
    static {
        KNOWN.put("네이버지도", "com.nhn.android.nmap");
        // 배달의민족 실제 패키지 이름이 com.sampleapp 이다(오타 아님).
        KNOWN.put("배달의민족", "com.sampleapp");
        KNOWN.put("인스타그램", "com.instagram.android");
        KNOWN.put("카카오톡", "com.kakao.talk");
        KNOWN.put("넷플릭스", "com.netflix.mediaclient");
        KNOWN.put("유튜브", "com.google.android.youtube");
        KNOWN.put("유투브", "com.google.android.youtube");
        KNOWN.put("네이버", "com.nhn.android.search");
        KNOWN.put("인스타", "com.instagram.android");
        KNOWN.put("카톡", "com.kakao.talk");
        KNOWN.put("크롬", "com.android.chrome");
        KNOWN.put("토스", "viva.republica.toss");
        KNOWN.put("배민", "com.sampleapp");
        KNOWN.put("당근", "com.towneers.www");
        KNOWN.put("지도", "com.google.android.apps.maps");
    }

    /** 확인이 필요한 일: 보내기·결제·삭제·송금(이체 포함). */
    private static final String[] RISKY = {
            "보내", "보낼", "전송", "공유해",                 // 보내기
            "결제", "구매", "구입", "주문", "사줘",     // 결제
            "삭제", "지워", "지우", "탈퇴", "초기화",          // 삭제
            "송금", "이체", "입금", "계좌로"};                 // 송금
    /** 위험 낱말이 들어 있어도 '보기만' 하는 말. 확인 없이 연다. */
    private static final String[] VIEW_ONLY = {
            "주문내역", "주문조회", "주문확인", "결제내역", "구매내역", "송금내역", "이체내역", "입금내역",
            "보낸메시지", "보낸사람", "보낸편지함", "보낸메일"};
    private static final String[] OPEN_VERBS = {"열어", "켜", "실행", "가줘", "보여줘", "틀어", "들어가"};
    private static final String[] NAVER_PREFIX = {"네이버에서", "네이버에", "네이버로", "네이버"};

    private CommandParser() {
    }

    public static String displayName(String key) {
        if ("유투브".equals(key)) return "유튜브";
        if ("카톡".equals(key)) return "카카오톡";
        if ("인스타".equals(key)) return "인스타그램";
        if ("배민".equals(key)) return "배달의민족";
        return key;
    }

    public static Parsed parse(String said) {
        Parsed p = new Parsed();
        String raw = said == null ? "" : said.trim();
        p.heard = raw;
        String t = compact(raw);
        p.openVerb = containsAny(t, OPEN_VERBS);

        if (t.isEmpty()) {
            p.kind = Kind.EMPTY;
            p.reply = "못 들었어요. 다시 말해 주세요.";
            return p;
        }
        if (t.contains("열지마") || t.contains("켜지마") || t.contains("하지마") || t.equals("취소") || t.equals("그만")) {
            p.kind = Kind.STOP;
            p.reply = "알겠어요. 열지 않을게요.";
            return p;
        }
        if (t.contains("숨어") || t.contains("숨겨") || t.contains("사라져") || t.equals("들어가") || t.equals("들어가줘")
                || t.endsWith("들어가") && callWordOnly(t.substring(0, t.length() - 3))) {
            p.kind = Kind.HIDE;
            p.reply = "알겠어요. 설정에서 다시 띄울 수 있어요.";
            return p;
        }
        boolean naverPay = t.startsWith("네이버페이");
        if (!naverPay && (t.startsWith("네이버") || t.contains("검색"))) {   // 검색은 결과만 보여 주므로 확인이 필요 없다
            String q0 = searchQuery(raw, t);
            if (q0 != null) {
                p.kind = Kind.SEARCH;
                p.query = q0;
                p.reply = "네이버에서 “" + q0 + "” 찾아 드릴게요.";
                return p;
            }
        }
        String risk = t;
        for (String v : VIEW_ONLY) risk = risk.replace(v, "");
        if (containsAny(risk, RISKY)) {
            p.kind = Kind.RISKY;
            p.appKey = findKnown(t);
            p.reply = "보내기, 결제, 삭제, 송금은 확인이 필요해요.";
            return p;
        }
        String q = searchQuery(raw, t);
        if (q != null) {
            p.kind = Kind.SEARCH;
            p.query = q;
            p.reply = "네이버에서 “" + q + "” 찾아 드릴게요.";
            return p;
        }
        String key = findKnown(t);
        if (key != null && (p.openVerb || t.length() <= key.length() + 4)) {
            p.kind = Kind.OPEN_KNOWN;
            p.appKey = key;
            p.reply = displayName(key) + " 열어 드릴게요.";
            return p;
        }
        if (t.contains("설정") && (p.openVerb || t.length() <= 6)) {
            p.kind = Kind.SETTINGS;
            p.reply = "설정을 열어 드릴게요.";
            return p;
        }
        if (t.contains("카메라") && (p.openVerb || t.contains("찍") || t.length() <= 7)) {
            p.kind = Kind.CAMERA;
            p.reply = "카메라를 열어 드릴게요.";
            return p;
        }
        if ((t.contains("갤러리") || t.contains("사진")) && (p.openVerb || t.length() <= 7)) {
            p.kind = Kind.GALLERY;
            p.reply = "사진을 열어 드릴게요.";
            return p;
        }
        if (t.contains("전화") && !t.contains("전화번호") && (p.openVerb || t.contains("걸어") || t.length() <= 6)) {
            p.kind = Kind.DIAL;
            p.reply = "전화 화면을 열어 드릴게요. 거는 건 직접 눌러 주세요.";
            return p;
        }
        String label = stripCallWords(t);
        if (!label.isEmpty() && !isGreeting(t)) {
            p.kind = Kind.OPEN_BY_LABEL;
            p.label = label;
            p.reply = "그 앱을 찾지 못했어요. 앱 이름을 다시 말해 주세요.";
            return p;
        }
        p.kind = Kind.CHAT;
        p.reply = chatReply(t);
        return p;
    }

    /** "네이버에 5627 언제 와" 같은 말을 검색어로 바꾼다. 검색이 아니면 null. */
    static String searchQuery(String raw, String t) {
        Matcher num = Pattern.compile("(\\d{2,5})").matcher(t);
        boolean hasNum = num.find();
        boolean busWords = t.contains("버스") || t.contains("언제와") || t.contains("언제오") || t.contains("도착") || t.contains("몇분");
        boolean naver = t.startsWith("네이버") && !t.startsWith("네이버지도") && !t.startsWith("네이버페이");
        String rest = naver ? removeNaverPrefix(t) : t;
        boolean restIsOnlyOpen = stripOpenWords(rest).isEmpty();

        if (hasNum && busWords) {
            return num.group(1) + "번 버스";
        }
        if (t.contains("검색")) {
            String q = cleanQuery(raw);
            return q.isEmpty() ? null : q;
        }
        if (naver && !restIsOnlyOpen) {
            String q = cleanQuery(raw);
            return q.isEmpty() ? null : q;
        }
        if (t.contains("날씨") && (t.contains("어때") || t.contains("알려") || t.length() <= 10)) {
            String q = cleanQuery(raw);
            return q.contains("오늘") || q.contains("내일") ? q : "오늘 " + q;
        }
        return null;
    }

    private static String removeNaverPrefix(String t) {
        for (String pre : NAVER_PREFIX) {
            if (t.startsWith(pre)) return t.substring(pre.length());
        }
        return t;
    }

    // ───────── 캐릭터 이름 (기본 "딸기", 사용자가 바꿀 수 있음) ─────────
    private static String petName = "딸기";

    public static void setPetName(String n) {
        if (n != null && !n.trim().isEmpty()) petName = n.trim();
    }

    private static boolean hasBatchim(String w) {
        char c = w.charAt(w.length() - 1);
        if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 != 0;
        if (c >= '0' && c <= '9') return "013678".indexOf(c) >= 0;
        char l = Character.toLowerCase(c);
        return l == 'l' || l == 'm' || l == 'n' || l == 'r';
    }

    /** 부를 때 쓰는 말: 지은 이름 + 아/야, 지은 이름, 그리고 원래 이름 딸기. 긴 것부터. */
    private static String[] callWords() {
        String n = compact(petName);
        String call = n + (hasBatchim(n) ? "아" : "야");
        String bare = n.length() >= 2 ? n : call;          // 한 글자 이름은 다른 낱말 속 글자를 지우지 않게 부르는 말만
        return new String[]{call, n + "야", n + "아", "딸기야", "동치미야", "몽글아", bare, "딸기", "동치미"};
    }

    private static boolean callWordOnly(String w) {
        for (String c : callWords()) if (c.equals(w)) return true;
        return false;
    }

    private static String nameIs() {
        return petName + (hasBatchim(petName) ? "이에요" : "예요");
    }

    /** 부르는 말·네이버·검색 같은 말을 빼고 검색어만 남긴다. 띄어쓰기는 들은 그대로 둔다. */
    static String cleanQuery(String raw) {
        String s = " " + raw.replace("?", " ").replace("!", " ").replace(".", " ") + " ";
        String[] calls = callWords();
        for (int i = 0; i < 6; i++) s = s.replace(" " + calls[i] + " ", " ").replace(" " + calls[i], " ");
        String[] drop = {"딸기야", "동치미야", "네이버에서", "네이버에", "네이버로", "검색해 줘", "검색해줘", "검색해 주세요",
                "검색해", "검색", "찾아 줘", "찾아줘", "알려 줘", "알려줘", "보여 줘", "보여줘", "어때요", "어때"};
        for (String d : drop) s = s.replace(d, " ");
        s = s.replaceAll("^\\s*네이버\\s+", " ");
        s = s.replaceAll("\\s+", " ").trim();
        return s;
    }

    private static String stripOpenWords(String t) {
        String s = t;
        String[] drop = {"열어줘", "열어주세요", "열어", "켜줘", "켜", "실행해줘", "실행", "보여줘", "가줘", "들어가줘", "좀", "앱"};
        for (String d : drop) s = s.replace(d, "");
        return s;
    }

    private static String stripCallWords(String t) {
        String s = stripOpenWords(t);
        for (String d : callWords()) s = s.replace(d, "");
        return s;
    }

    private static boolean isGreeting(String t) {
        return t.contains("안녕") || t.contains("이름") || t.contains("고마워") || t.contains("감사")
                || java.util.Arrays.asList(callWords()).contains(t);
    }

    private static String chatReply(String t) {
        if (t.contains("안녕")) return "안녕하세요. 저는 " + nameIs() + ".";
        if (t.contains("이름")) return "제 이름은 " + nameIs() + ". 동치미 앱에 살아요.";
        if (t.contains("고마워") || t.contains("감사")) return "천만에요. 또 불러 주세요.";
        return "네, 여기 있어요. 무엇을 열어 드릴까요?";
    }

    static String findKnown(String t) {
        for (String k : KNOWN.keySet()) {
            if (t.contains(k)) return k;
        }
        return null;
    }

    public static String compact(String s) {
        return s.replace(" ", "").replace("?", "").replace("!", "").replace(".", "").replace(",", "");
    }

    private static boolean containsAny(String t, String[] words) {
        for (String w : words) {
            if (t.contains(w)) return true;
        }
        return false;
    }
}
