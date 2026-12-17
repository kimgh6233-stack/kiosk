package com.dongchimi.app;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * 이름 부르기 판정만 모아 둔 순수 계산 부분입니다.
 * 안드로이드에 기대지 않아 시뮬레이션으로 그대로 검사할 수 있습니다.
 *
 * 부르는 말은 문장 맨 앞에 있을 때만 인정합니다.
 * "딸기야채", "동치아줌마", "딸기 맛있어" 같은 주변 말에는 반응하지 않습니다.
 * 배정된 이름이 무파인 기기에서는 딸기라고 불러도 반응하지 않습니다.
 * 딸기는 이름이 딸기인 기기에서만 부르는 말입니다.
 */
public final class WakeWords {

    private WakeWords() {
    }

    /** 아·야를 붙여 부르는 형태입니다. 긴 것부터 봅니다. */
    private static List<String> vocatives(String name) {
        List<String> wakes = new ArrayList<>();
        wakes.add("동치미야");
        wakes.add("동치미아");
        wakes.add("동치아");
        wakes.add("동치야");
        wakes.add("몽글이야");
        wakes.add("몽글아");
        if (name != null && !name.isEmpty()) {
            wakes.add(name + "야");
            wakes.add(name + "아");
        }
        sortLongestFirst(wakes);
        return wakes;
    }

    /** 아·야 없이 이름만 말한 형태입니다. 긴 것부터 봅니다. */
    private static List<String> plainNames(String name) {
        List<String> wakes = new ArrayList<>();
        wakes.add("동치미");
        wakes.add("몽글이");
        wakes.add("몽글");
        if (name != null && !name.isEmpty()) {
            wakes.add(name);
        }
        sortLongestFirst(wakes);
        return wakes;
    }

    private static void sortLongestFirst(List<String> wakes) {
        Collections.sort(wakes, (a, b) -> b.length() - a.length());
    }

    private static String clean(String flat) {
        if (flat == null) return "";
        return flat.replaceAll("[\\s]+", "")
                .replaceAll("[.!?~,…:;]", "");
    }

    private static final String[] NOT_CALL = {"채", "줌마", "저씨", "이스크림",
            "케이크", "맛", "먹", "주스", "우유", "잼", "밭", "농장", "축제",
            "가격", "사과", "가왔", "들", "구찜", "금요일", "야채", "아들"};

    private static boolean startsWithNotCall(String rest) {
        for (String n : NOT_CALL) if (rest.startsWith(n)) return true;
        return false;
    }

    /** 아·야를 붙여 부른 형태인지 봅니다. 부분 인식은 이 형태만 바로 인정합니다.
     *  "무파야채", "동치아줌마"처럼 다른 낱말의 앞부분이면 부른 게 아닙니다. */
    public static boolean isVocativeCall(String flat, String name) {
        String text = clean(flat);
        if (text.isEmpty()) return false;
        for (String wake : vocatives(name)) {
            if (text.startsWith(wake)
                    && !startsWithNotCall(text.substring(wake.length()))) {
                return true;
            }
        }
        return false;
    }

    /**
     * 부른 뒤에 이어진 명령 부분입니다.
     * 부른 것이 아니면 null, 이름만 부르고 명령이 없으면 빈 문자열입니다.
     */
    public static String restAfterWake(String flat, String name) {
        String text = clean(flat);
        if (!isWakeWord(text, name)) return null;
        List<String> all = new ArrayList<>(vocatives(name));
        all.addAll(plainNames(name));
        sortLongestFirst(all);
        for (String wake : all) {
            if (text.startsWith(wake)) {
                return text.substring(wake.length());
            }
        }
        return null;
    }

    /**
     * "동치미", "동치아!", 지은 이름에 아·야를 붙여 부르면 부른 것입니다.
     * 아·야를 붙여 부르면 뒤에 어떤 명령이 와도 인정합니다.
     * 이름만 말한 경우에는 바로 뒤에 명령이 붙은 때만 인정합니다.
     */
    public static boolean isWakeWord(String flat, String name) {
        String text = clean(flat);
        if (text.isEmpty()) return false;
        // 이름이 다른 낱말의 앞부분인 경우입니다.
        // "딸기야채", "동치아줌마", "딸기 아이스크림"에는 반응하지 않습니다.
        for (String wake : vocatives(name)) {
            if (!text.startsWith(wake)) continue;
            String rest = text.substring(wake.length());
            if (rest.isEmpty()) return true;
            if (startsWithNotCall(rest)) return false;
            return true;
        }
        for (String wake : plainNames(name)) {
            if (!text.startsWith(wake)) continue;
            String rest = text.substring(wake.length());
            if (rest.isEmpty()) return true;
            if (startsWithNotCall(rest)) return false;
            // 아·야 없이 이름 뒤에 조사가 붙으면 부른 게 아닙니다.
            String[] particles = {"는", "를", "가", "은", "도", "의"};
            for (String n : particles) {
                if (rest.startsWith(n)) return false;
            }
            String commandRest = rest;
            String[] lead = {"좀", "이제", "그리고", "그러면"};
            for (String l : lead) {
                if (commandRest.startsWith(l)) {
                    commandRest = commandRest.substring(l.length());
                    break;
                }
            }
            String[] commands = {"열어", "해줘", "눌러", "언제", "애교", "노래",
                    "검색", "보여", "틀어", "찾아", "알려", "켜줘", "꺼줘",
                    "잘자", "안녕", "고마워", "버스", "카카오톡", "카톡",
                    "유튜브", "네이버", "기분", "스크린", "전화", "알람",
                    "손전등", "교통", "숨겨", "춤", "놀아", "이리와", "와봐",
                    "뭐해", "어디", "날씨", "토스", "인스타", "넷플릭스",
                    "지도", "크롬", "배민", "당근", "주차", "몇시", "며칠",
                    "방향", "역", "도착", "잠실", "홍대", "지하철", "정류장",
                    "타이머", "운세", "타로", "사진", "카메라", "설정",
                    "메모", "일정", "캘린더", "꿀꿀", "톡쳐", "스크롤",
                    "화면", "은행", "증권", "카드", "엄마", "아빠",
                    "장보기", "습관", "할인", "디데이", "배터리", "번역",
                    "물마", "운동했", "기록보여", "한줄", "크리스마스",
                    "거스름돈", "내일날짜", "모레날짜", "나눠", "더치페이",
                    "평균", "일주일", "한달뒤", "넓이", "내일며칠", "모레며칠",
                    "합계", "총합", "가장큰", "가장작은", "증감", "시속",
                    "초속", "둘레", "두달뒤", "세달뒤", "반지름", "지름",
                    "삼각형", "부피", "비율", "제곱", "세제곱", "연비",
                    "할인율", "밑변", "제곱근", "루트", "최대공약수",
                    "최소공배수", "중앙값", "팩토리얼", "빗변", "사다리꼴",
                    "나머지", "최빈값", "범위", "분수", "약분", "여각",
                    "보각", "부가세", "기가", "메가", "테라", "경우의수",
                    "조합", "순열", "2진수", "8진수", "10진수", "16진수",
                    "표준편차", "분산", "소인수분해", "약수", "절댓값",
                    "절대값", "반올림", "올림", "내림",
                    "내각", "대각선", "등차수열", "등비수열", "부채꼴",
                    "기울기", "로그", "원기둥", "원뿔", "구부피",
                    "구의부피", "구겉넓이", "구의겉넓이", "피타고라스",
                    "삼각비", "사인", "코사인", "탄젠트", "확률",
                    "농도", "헤론", "외각", "세변", "작업시간",
                    "이차방정식", "비례식", "평균속력", "닮음비",
                    "두점거리", "중점", "연립방정식", "원주각",
                    "판별식", "점과직선거리", "벡터내적", "행렬식",
                    "벡터크기", "직선방정식", "포물선꼭짓점", "벡터합",
                    "무게중심", "내분점", "원방정식", "복소수곱",
                    "외분점", "복소수나눗셈", "벡터외적", "복소수크기",
                    "벡터차", "복소수차", "행렬곱", "단위벡터",
                    "복소수합", "행렬합", "전치행렬", "벡터투영",
                    "행렬차", "역행렬", "켤레복소수", "벡터사이각",
                    "행렬스칼라곱", "행렬대각합", "복소수편각",
                    "벡터수직", "벡터평행", "복소수역수",
                    "복소수극형식", "행렬대각곱", "복소수제곱",
                    "벡터방향각", "행렬열합",
                    "벡터평행사변형넓이", "복소수세제곱",
                    "벡터삼각형넓이", "행렬행합",
                    "복소수켤레곱", "복소수네제곱",
                    "벡터성분곱", "행렬대각차",
                    "행렬전체합", "복소수다섯제곱",
                    "벡터성분차", "행렬행차", "행렬열차"};
            for (String c : commands) {
                if (commandRest.startsWith(c)) return true;
            }
            // "딸기 5627 언제 와"처럼 버스 번호가 바로 이어져도 부른 것입니다.
            return commandRest.matches("\\d{3,5}.*");
        }
        return false;
    }
}
