package com.dongchimi.app;

import android.content.Context;
import android.content.SharedPreferences;

/** 캐릭터 이름. 처음 정하기는 무료, 그다음 변경은 결제 예정으로 잠급니다. */
public final class NameStore {
    private NameStore() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
    }

    public static String name(Context c) {
        // 동치미는 앱 이름이고, 삼성 패드 대파 AI 000002의 이름은 무파입니다.
        if (DaepaRegistry.isPadMupa(c)) return DaepaRegistry.PAD_NAME;
        String n = prefs(c).getString("pet_name", "");
        if (n != null && !n.trim().isEmpty()) return n.trim();
        // 삼성 패드처럼 큰 화면에서는 배정 번호를 아직 저장하지 않았어도
        // 무파가 기준입니다. 아이폰 딸기와 섞지 않습니다.
        int smallestDp = c.getResources().getConfiguration().smallestScreenWidthDp;
        return smallestDp >= 600 ? DaepaRegistry.PAD_NAME : "딸기";
    }

    public static boolean isSet(Context c) {
        return prefs(c).getBoolean("pet_name_set", false);
    }

    /**
     * 음성 AI 서비스 이름과 흔한 사람 이름은 캐릭터 이름으로 정할 수 없습니다.
     * 시리, 지니, 빅스비, 클로바 등과 그 뒤에 아·야를 붙인 형태를 막습니다.
     */
    public static boolean isBlockedName(String name) {
        if (name == null) return false;
        String flat = name.replace(" ", "").trim()
                .toLowerCase(java.util.Locale.US);
        String[] blocked = {
                "시리", "지니", "빅스비", "클로바", "알렉사", "코타나",
                "구글어시스턴트", "헤이구글", "기가지니", "아리아", "누구", "헤이카카오", "siri", "genie", "bixby", "clova",
                "alexa", "cortana"
        };
        for (String b : blocked) {
            if (flat.equals(b) || flat.equals(b + "야")
                    || flat.equals(b + "아") || flat.equals(b + "이")) {
                return true;
            }
        }
        return isPersonName(flat);
    }

    /** 흔한 사람 이름은 캐릭터 이름으로 정할 수 없습니다. 성을 붙인 형태도 막습니다. */
    private static boolean isPersonName(String flat) {
        String[] names = {
                "민준", "서준", "예준", "하준", "도준", "유준", "이준", "준혁",
                "준영", "준호", "준서", "준우", "준민", "준현", "도윤", "시우",
                "주원", "지호", "지후", "현우", "도현", "지훈", "건우", "우진",
                "선우", "연우", "정우", "승우", "은우", "수호", "승현", "시현",
                "동현", "재인", "재현", "재민", "재훈", "재우", "재준",
                "영수", "철수", "광수", "병수", "종수", "만수", "상수", "인수",
                "정호", "영호", "철호", "광호", "병호", "민호", "성호", "태호",
                "진호", "현호", "동호", "상철", "영철", "병철", "종철", "광철",
                "상훈", "영훈", "병훈", "정훈", "성훈", "태훈", "상민", "영민",
                "병민", "정민", "성민", "태민", "경민", "상현", "영현", "병현",
                "정현", "승현", "성현", "태현", "상우", "영우", "병우", "성우",
                "태우", "동우", "상준", "영준", "병준", "정준", "성준", "태준",
                "현준", "동준", "민수", "민호", "민재", "민성", "민규", "민혁",
                "서연", "지우", "하은", "하린", "아린", "서윤", "지아", "지민",
                "채원", "수아", "다은", "은서", "지유", "예은", "수현", "지현",
                "민서", "하윤", "윤서", "채은", "지윤", "지원", "수민", "예린",
                "소율", "예나", "유나", "시아", "아윤", "이서", "서현", "민지",
                "현서", "유주", "채아", "소윤", "다윤", "서아", "지안", "수빈",
                "예원", "다현", "채현", "소현", "유진", "혜진", "수진", "미진",
                "은지", "민정", "수정", "혜정", "미정", "은정", "현정", "유정",
                "영희", "순자", "옥자", "말자", "정자", "영자", "미자", "경자",
                "숙자", "춘자", "복자", "명자", "인자", "영숙", "정숙", "미숙",
                "경숙", "현숙", "은숙", "혜숙", "영미", "정미", "미경", "혜경",
                "은경", "현경", "유경", "선희", "정희", "미희", "경희", "은희",
                "제임스", "마이클", "데이비드", "올리비아", "소피아", "이자벨라",
                "존", "사라", "메리", "엠마", "리암", "노아", "루카스", "미아", "아바",
                "john", "mary", "james", "michael", "david", "sarah", "emma",
                "olivia", "sophia", "liam", "noah", "lucas", "mia", "ava"
        };
        String surnames = "김이박최정강조윤장임한오서신권황안송홍전고문양손배백허유남심노하곽성차주우구신임나전민유진지엄채원천방공강현함변염양변여추도소석선설마길주연위표명기반왕금옥육인맹제모장남탁국여진어은편구용";
        for (String n : names) {
            if (flat.equals(n) || flat.equals(n + "아") || flat.equals(n + "야") || flat.equals(n + "이")) return true;
            // 김민준처럼 성을 붙인 형태도 사람 이름으로 봅니다.
            if (flat.length() == n.length() + 1 && flat.endsWith(n)
                    && surnames.indexOf(flat.charAt(0)) >= 0) {
                return true;
            }
        }
        return false;
    }

    /** 처음 정할 때만 저장합니다. 이미 정했거나 막힌 이름이면 false. */
    public static boolean setFirst(Context c, String name) {
        // 한 글자 이름은 주변 말에 너무 자주 반응해 정할 수 없습니다.
        if (isSet(c) || name == null || name.trim().length() < 2
                || name.trim().length() > 8
                || isBlockedName(name)
                || SensitiveGuard.containsSensitiveValue(name)) return false;
        prefs(c).edit().putString("pet_name", name.trim())
                .putBoolean("pet_name_set", true).commit();
        return true;
    }
}
