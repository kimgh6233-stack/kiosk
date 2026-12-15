package com.dongchimi.app;

import android.content.Intent;
import android.net.Uri;

/**
 * 151~210번 생활 기능.
 * 운세·타로·사주는 재미용이며 확정 예언이 아닙니다.
 * 건강·금융·법률·세금·보험·부동산은 일반 정보와 공부 연결만 하고
 * 개인 맞춤 의료·법률·투자 조언은 하지 않습니다.
 */
public class DailyFeatures {

    private static long day() {
        // 한국 날짜 기준으로 셉니다. 새벽에 전날로 밀리지 않게요.
        return (System.currentTimeMillis() + 9L * 3600000L) / 86400000L;
    }

    private static String pick(int seed, String... items) {
        return items[Math.abs((int) (day() + seed * 31L)) % items.length];
    }

    private static Commands.Result reply(String text) {
        Commands.Result r = new Commands.Result();
        r.reply = text;
        return r;
    }

    private static Commands.Result search(String name, String query, String note) {
        Commands.Result r = new Commands.Result();
        r.appName = name;
        r.launchIntent = new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://search.naver.com/search.naver?query=" + Uri.encode(query)));
        r.reply = note;
        return r;
    }

    private static Commands.Result gemini(String name, String topic) {
        Commands.Result r = new Commands.Result();
        r.appName = name;
        r.launchIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://gemini.google.com/app"));
        r.reply = "제미나이를 열어 드릴게요. “" + topic + "”라고 붙여 넣어 주세요.";
        return r;
    }

    private static final String FUN = " 재미로 보는 안내예요. 확정된 미래가 아니에요.";
    private static final String INFO = " 일반 정보와 공부용 연결이에요. 개인 맞춤 조언은 아니에요.";

    /** 해당하면 결과, 아니면 null. */
    public static Commands.Result handle(String flat, String text) {
        // 151~165 운세·행운 (재미용)
        if (flat.contains("행운숫자") || flat.contains("행운의숫자"))
            return reply("오늘의 행운 숫자는 " + (1 + Math.abs((int) (day() * 7)) % 45) + "이에요." + FUN);
        if (flat.contains("행운색") || flat.contains("행운의색"))
            return reply("오늘의 행운 색깔은 " + pick(2, "노랑", "초록", "파랑", "분홍", "주황", "보라") + "이에요." + FUN);
        if (flat.contains("행운음식"))
            return reply("오늘의 행운 음식은 " + pick(3, "따뜻한 국물 요리", "신선한 과일", "고소한 견과류", "상큼한 샐러드") + "예요." + FUN);
        if (flat.contains("행운장소"))
            return reply("오늘의 행운 장소는 " + pick(4, "햇빛 드는 창가", "조용한 공원", "익숙한 카페", "물가 산책길") + "예요." + FUN);
        if (flat.contains("피해야할"))
            return reply("오늘은 " + pick(5, "서두르기", "무리한 약속", "늦은 카페인", "충동구매") + "를 조심해 보세요." + FUN);
        if (flat.contains("타로한장") || flat.contains("오늘의타로")) {
            String[] cards = {"하얀 늑대", "붉은 판다", "하얀 백조", "황금 올빼미", "은여우",
                    "황금 사슴", "검은 표범", "하얀 토끼", "플라밍고", "공작"};
            Commands.Result r = search("타로", "kingcarrot타로",
                    "오늘의 맛보기 카드는 " + pick(6, cards) + "예요." + FUN
                    + " 자세한 리딩은 동물 타로 웹사이트와 크몽에서 1장 5,000원, 3장 8,000원, 5장 12,000원이에요."
                    + " 인스타그램 @tonight.animaltarot에서도 볼 수 있어요.");
            r.launchIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://kmong.com/gig/906411"));
            return r;
        }
        if (flat.contains("사주"))
            return reply("오늘의 사주 한 줄: " + pick(7, "천천히 가면 길이 보여요", "작은 정리가 큰 도움이 돼요",
                    "말 한마디가 인연을 이어요", "쉬는 시간도 복이에요") + "." + FUN);
        if (flat.contains("별자리"))
            return reply("오늘의 별자리 운세: " + pick(8, "새로운 시도가 어울리는 날", "가까운 사람과 웃을 일",
                    "집중하면 성과가 보이는 날", "몸을 쉬게 하면 좋은 날") + "이에요." + FUN);
        if (flat.contains("띠별") || flat.contains("띠운세"))
            return reply("오늘의 띠별 운세: " + pick(9, "차분히 준비하면 좋아요", "반가운 소식이 있을 수 있어요",
                    "작은 절약이 도움이 돼요", "산책이 기분을 바꿔요") + "." + FUN);
        if (flat.contains("혈액형"))
            return reply("오늘의 혈액형 운세: " + pick(10, "솔직한 말이 통하는 날", "꼼꼼함이 빛나는 날",
                    "호기심이 기회를 여는 날", "여유가 매력이 되는 날") + "이에요." + FUN);
        if (flat.contains("mbti"))
            return reply("오늘의 MBTI 한마디: " + pick(11, "내 속도를 지켜도 돼요", "계획 하나만 정해 봐요",
                    "마음 가는 대로 한 걸음", "사람들과 나누면 가벼워져요") + "." + FUN);
        if (flat.contains("성격테스트"))
            return search("성격 테스트", "성격 테스트", "성격 테스트를 찾아 드릴게요." + FUN);
        if (flat.contains("심리테스트"))
            return search("심리 테스트", "심리 테스트", "심리 테스트를 찾아 드릴게요." + FUN);
        if (flat.contains("연애운"))
            return reply("오늘의 연애운: " + pick(12, "따뜻한 인사가 어울려요", "상대 이야기를 들어 주세요",
                    "작은 배려가 커 보여요", "혼자만의 시간도 소중해요") + "." + FUN);
        if (flat.contains("재물운"))
            return reply("오늘의 재물운: " + pick(13, "지출을 한 번 점검해 보세요", "작은 저축이 어울리는 날",
                    "충동구매는 한 번 쉬어 가세요", "가진 것을 정리하면 보여요") + "." + FUN);

        // 166~180 건강·생활 추천 (일반 정보만)
        if (flat.contains("건강체크"))
            return reply("오늘 건강 체크예요. 물 마셨는지, 잠은 충분했는지, 몸이 아픈 곳은 없는지 살펴보세요."
                    + " 아픈 증상이 있으면 의료기관에 상담해 주세요. 저는 진단하지 않아요.");
        if (flat.contains("운동추천"))
            return search("운동 추천", "초보 운동 루틴 추천", "무리하지 않는 운동 추천을 찾아 드릴게요. 아프면 멈추고 전문가와 상담해 주세요.");
        if (flat.contains("식단"))
            return search("식단 추천", "균형 잡힌 식단 추천", "균형 잡힌 식단 정보를 찾아 드릴게요. 개인 맞춤 식단은 전문가와 상담해 주세요.");
        if (flat.contains("다이어트"))
            return search("다이어트 팁", "건강한 다이어트 팁", "건강한 생활 습관 정보를 찾아 드릴게요. 무리한 방법은 피하고 전문가와 상담해 주세요.");
        if (flat.contains("피부"))
            return search("피부 관리", "피부 관리 팁", "피부 관리 일반 정보를 찾아 드릴게요. 트러블이 심하면 피부과에 상담해 주세요.");
        if (flat.contains("헤어"))
            return search("헤어 스타일", "헤어 스타일 추천", "헤어 스타일 추천을 찾아 드릴게요.");
        if (flat.contains("패션") || flat.contains("코디"))
            return search("패션 코디", "오늘 패션 코디 추천", "패션 코디 추천을 찾아 드릴게요.");
        if (flat.contains("메이크업"))
            return search("메이크업 팁", "메이크업 팁", "메이크업 팁을 찾아 드릴게요.");
        if (flat.contains("향수"))
            return search("향수 추천", "향수 추천", "향수 추천을 찾아 드릴게요.");
        if (flat.contains("선물추천") || flat.contains("선물"))
            return search("선물 추천", "선물 추천", "선물 추천을 찾아 드릴게요.");
        if (flat.contains("데이트"))
            return search("데이트 코스", "데이트 코스 추천", "데이트 코스 추천을 찾아 드릴게요.");
        if (flat.contains("가족나들이") || flat.contains("나들이"))
            return search("가족 나들이", "가족 나들이 추천", "가족 나들이 추천을 찾아 드릴게요.");
        if (flat.contains("반려동물간식") || flat.contains("강아지간식") || flat.contains("고양이간식"))
            return search("반려동물 간식", "반려동물 간식 추천", "반려동물 간식 정보를 찾아 드릴게요. 알레르기가 있으면 수의사와 상담해 주세요.");
        if (flat.contains("식물추천") || flat.contains("식물"))
            return search("식물 추천", "키우기 쉬운 식물 추천", "키우기 쉬운 식물 추천을 찾아 드릴게요.");
        if (flat.contains("인테리어"))
            return search("인테리어 팁", "인테리어 팁", "인테리어 팁을 찾아 드릴게요.");

        // 181~195 공부·일·연습
        if (flat.contains("공부계획"))
            return reply("오늘 공부 계획이에요. 1. 할 과목 하나 정하기 2. 25분 집중하기 3. 5분 쉬기 4. 배운 것 한 줄 적기. 같이 시작해요.");
        if (flat.contains("업무정리"))
            return reply("업무 정리예요. 급한 일, 중요한 일, 나중에 할 일을 나눠 적어 보세요. 하나씩 끝내면 돼요.");
        if (flat.contains("회의준비") || flat.contains("회의"))
            return reply("회의 준비예요. 안건, 준비물, 결정할 것을 한 장에 적어 보세요.");
        if (flat.contains("발표연습") || flat.contains("발표"))
            return reply("발표 연습이에요. 첫 문장을 또렷하게, 천천히, 끝 문장으로 마무리해 보세요. 제가 들어 드릴게요.");
        if (flat.contains("면접"))
            return gemini("면접 준비", "면접 준비를 도와줘. 예상 질문과 답변 연습을 해줘");
        if (flat.contains("이력서"))
            return search("이력서 팁", "이력서 작성 팁", "이력서 작성 팁을 찾아 드릴게요. 사실과 다르게 적으면 안 돼요.");
        if (flat.contains("자기소개"))
            return gemini("자기소개 연습", "자기소개 연습을 도와줘. 내 강점을 정리해줘");
        if (flat.contains("영어회화") || flat.contains("영어"))
            return gemini("영어 회화", "영어 회화 연습을 해줘. 쉬운 문장부터 시작해줘");
        if (flat.contains("수학"))
            return gemini("수학 문제", "수학 문제를 단계별로 풀어줘");
        if (flat.contains("코딩"))
            return search("코딩 공부", "코딩 공부 방법", "코딩 공부 정보를 찾아 드릴게요.");
        if (flat.contains("디자인팁") || flat.contains("디자인"))
            return search("디자인 팁", "디자인 팁", "디자인 팁을 찾아 드릴게요. 남의 디자인을 베끼면 안 돼요.");
        if (flat.contains("사진구도") || flat.contains("구도"))
            return search("사진 구도", "사진 구도 팁", "사진 구도 팁을 찾아 드릴게요.");
        if (flat.contains("영상촬영") || flat.contains("촬영팁"))
            return search("영상 촬영 팁", "영상 촬영 팁", "영상 촬영 팁을 찾아 드릴게요.");
        if (flat.contains("음악연습"))
            return search("음악 연습", "음악 연습 방법", "음악 연습 정보를 찾아 드릴게요.");
        if (flat.contains("그림연습") || flat.contains("그림주제"))
            return reply("오늘 그림 연습 주제는 " + pick(14, "창가의 화분", "비 오는 거리", "웃는 동물 친구", "노을 진 하늘") + "이에요. 남의 그림을 베끼지 말고 내 느낌으로 그려 보세요.");

        // 196~210 돈·정보 (공부/정보 연결만, 개인 맞춤 조언 금지)
        if (flat.contains("절약"))
            return reply("오늘 절약 팁이에요. " + pick(15, "장보기 전에 목록 적기", "안 쓰는 구독 점검하기",
                    "물과 전기 아끼기", "충동구매는 하루 미루기") + "." + INFO);
        if (flat.contains("가계부"))
            return reply("가계부 정리예요. 오늘 쓴 돈을 식비, 교통, 생활로 나눠 적어 보세요." + INFO);
        if (flat.contains("저축"))
            return reply("저축 목표예요. 목표 금액과 기간을 정하고, 무리하지 않는 금액부터 시작해 보세요." + INFO);
        if (flat.contains("소비점검") || flat.contains("소비"))
            return reply("소비 점검이에요. 이번 주 큰 지출 세 가지를 적어 보고 꼭 필요했는지 살펴보세요." + INFO);
        if (flat.contains("할인정보") || flat.contains("할인"))
            return search("할인 정보", "오늘 할인 정보", "할인 정보를 찾아 드릴게요. 가격과 조건을 직접 확인해 주세요.");
        if (flat.contains("중고가격") || flat.contains("중고"))
            return search("중고 가격", text, "중고 가격 정보를 찾아 드릴게요. 거래 전에 상태를 직접 확인해 주세요.");
        if (flat.contains("부동산"))
            return search("부동산 정보", "부동산 정보 공부", "부동산 공부 정보를 찾아 드릴게요." + INFO + " 계약은 전문가와 확인해 주세요.");
        if (flat.contains("주식공부") || flat.contains("주식"))
            return search("주식 공부", "주식 공부 기초", "주식 공부 정보를 찾아 드릴게요." + INFO + " 사라거나 팔라는 조언은 하지 않아요.");
        if (flat.contains("코인공부") || flat.contains("코인"))
            return search("코인 공부", "코인 공부 기초", "코인 공부 정보를 찾아 드릴게요." + INFO + " 사라거나 팔라는 조언은 하지 않아요.");
        if (flat.contains("경제뉴스") || flat.contains("경제"))
            return search("경제 뉴스", "오늘 경제 뉴스", "경제 뉴스를 찾아 드릴게요." + INFO);
        if (flat.contains("환율"))
            return search("환율", "오늘 환율", "오늘 환율을 찾아 드릴게요. 기준 날짜와 출처를 확인해 주세요.");
        if (flat.contains("금리"))
            return search("금리 정보", "금리 정보 공부", "금리 공부 정보를 찾아 드릴게요." + INFO);
        if (flat.contains("세금"))
            return search("세금 상식", "세금 상식 공부", "세금 상식 정보를 찾아 드릴게요." + INFO + " 개인 세금은 세무 전문가나 세무서에 확인해 주세요.");
        if (flat.contains("법률"))
            return search("법률 상식", "법률 상식 공부", "법률 상식 정보를 찾아 드릴게요." + INFO + " 개인 사건은 변호사 등 전문가와 상담해 주세요.");
        if (flat.contains("보험"))
            return search("보험 상식", "보험 상식 공부", "보험 상식 정보를 찾아 드릴게요." + INFO + " 가입 결정은 약관을 직접 확인해 주세요.");

        return null;
    }
}
