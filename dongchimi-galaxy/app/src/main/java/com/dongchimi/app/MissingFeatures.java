package com.dongchimi.app;

import android.content.Intent;
import android.net.Uri;
import android.provider.AlarmClock;
import android.provider.MediaStore;

/**
 * 피클이 4.8 APK와 대조해 찾은 누락 기능 21개를 보완합니다.
 * 54, 60, 62, 65, 66, 73, 82, 92, 93, 94, 95, 99, 101,
 * 121, 122, 123, 128, 141, 142, 144, 145번입니다.
 */
public class MissingFeatures {

    private static Commands.Result reply(int no, String name, String text) {
        Commands.Result r = new Commands.Result();
        r.featureNo = no;
        r.appName = name;
        r.reply = text;
        return r;
    }

    private static Commands.Result search(int no, String name, String query, String note) {
        Commands.Result r = reply(no, name, note);
        r.launchIntent = new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://search.naver.com/search.naver?query=" + Uri.encode(query)));
        return r;
    }

    private static Commands.Result nearby(int no, String name, String place) {
        // 설치된 지도 앱이 있으면 지도 검색으로, 없으면 네이버 검색으로 엽니다.
        Commands.Result r = reply(no, name,
                "가까운 " + place + Commands.objectParticle(place) + " 지도에서 찾아 드릴게요. 위치를 켜면 더 가까이 찾아요.");
        r.launchIntent = new Intent(Intent.ACTION_VIEW,
                Uri.parse("geo:0,0?q=" + Uri.encode(place)));
        return r;
    }

    private static Commands.Result action(int no, String name, String act, String text) {
        Commands.Result r = reply(no, name, text);
        r.action = act;
        return r;
    }

    /** 해당하면 결과, 아니면 null. */
    public static Commands.Result handle(String flat, String text) {
        // 54. 축구·야구 결과 연결
        if (flat.contains("축구결과") || flat.contains("야구결과")
                || flat.contains("축구경기결과") || flat.contains("야구경기결과")
                || ((flat.contains("축구") || flat.contains("야구"))
                && (flat.contains("결과") || flat.contains("스코어") || flat.contains("몇대몇")))) {
            return search(54, "축구·야구 결과 연결", text,
                    "축구·야구 결과를 네이버에서 찾아 드릴게요.");
        }
        // 60. 쿠폰·포인트 챙기기
        if (flat.contains("쿠폰") || flat.contains("포인트챙") || flat.contains("포인트확인")) {
            return search(60, "쿠폰·포인트 챙기기", "쿠폰 포인트 혜택",
                    "쿠폰과 포인트 혜택을 찾아 드릴게요. 잔액과 결제 정보는 제가 읽지 않아요.");
        }
        // 62. 셀카 예쁘게 찍는 팁
        if (flat.contains("셀카팁") || flat.contains("셀카예쁘게")
                || (flat.contains("셀카") && flat.contains("팁"))) {
            return reply(62, "셀카 예쁘게 찍는 팁",
                    "셀카 팁이에요. 빛을 얼굴 쪽에서 받고, 카메라는 눈보다 살짝 위에 두고, "
                            + "배경이 복잡하지 않게 해 보세요. 자연스럽게 웃으면 더 예뻐요.");
        }
        // 65. 팟캐스트 추천
        if (flat.contains("팟캐스트")) {
            return search(65, "팟캐스트 추천", "팟캐스트 추천",
                    "팟캐스트 추천을 찾아 드릴게요.");
        }
        // 66. 오디오북 추천
        if (flat.contains("오디오북")) {
            return search(66, "오디오북 추천", "오디오북 추천",
                    "오디오북 추천을 찾아 드릴게요.");
        }
        // 73. 시 한 편 들려주기 연결
        if (flat.contains("시한편") || flat.contains("시읽어") || flat.contains("시들려")) {
            return search(73, "시 한 편 들려주기 연결", "짧은 시 한 편",
                    "시 한 편을 찾아 드릴게요. 저작권이 있는 시는 원문을 그대로 읽지 않아요.");
        }
        // 82. 지리 퀴즈 연결
        if (flat.contains("지리퀴즈") || flat.contains("지리문제")) {
            return search(82, "지리 퀴즈 연결", "지리 퀴즈",
                    "지리 퀴즈를 찾아 드릴게요.");
        }
        // 92. 근처 편의점·마트 찾기
        if ((flat.contains("편의점") || flat.contains("마트"))
                && (flat.contains("근처") || flat.contains("가까운")
                || flat.contains("찾") || flat.contains("어디"))) {
            return nearby(92, "근처 편의점·마트 찾기",
                    flat.contains("마트") && !flat.contains("편의점") ? "마트" : "편의점");
        }
        // 93. 근처 화장실 찾기
        if (flat.contains("화장실")
                && (flat.contains("근처") || flat.contains("가까운")
                || flat.contains("찾") || flat.contains("어디"))) {
            return nearby(93, "근처 화장실 찾기", "화장실");
        }
        // 94. 근처 주차장 찾기
        if (flat.contains("주차장")
                && (flat.contains("근처") || flat.contains("가까운")
                || flat.contains("찾") || flat.contains("어디"))) {
            return nearby(94, "근처 주차장 찾기", "주차장");
        }
        // 95. 전기차 충전소 찾기
        if (flat.contains("전기차충전") || flat.contains("충전소찾")) {
            return nearby(95, "전기차 충전소 찾기", "전기차 충전소");
        }
        // 99. 호텔·숙소 찾기 연결
        if ((flat.contains("호텔") || flat.contains("숙소"))
                && (flat.contains("찾") || flat.contains("추천") || flat.contains("예약")
                || flat.contains("어디") || flat.contains("가격"))) {
            return search(99, "호텔·숙소 찾기 연결", text,
                    "호텔과 숙소를 찾아 드릴게요. 예약과 결제는 직접 확인해 주세요.");
        }
        // 101. 렌터카 찾기 연결
        if ((flat.contains("렌터카") || flat.contains("렌트카"))
                && (flat.contains("찾") || flat.contains("추천") || flat.contains("예약")
                || flat.contains("어디") || flat.contains("가격") || flat.contains("빌리"))) {
            return search(101, "렌터카 찾기 연결", text,
                    "렌터카를 찾아 드릴게요. 예약과 결제는 직접 확인해 주세요.");
        }
        // 121. 오늘의 미션 주기
        if (flat.contains("오늘의미션") || flat.contains("미션줘") || flat.contains("미션주세요")) {
            String[] missions = {
                    "물 한 잔 마시고 창밖을 한 번 보기",
                    "방 한 곳만 3분 정리하기",
                    "고마운 사람 한 명 떠올리기",
                    "가볍게 5분 걷기",
                    "오늘 잘한 일 하나 말하기"};
            int idx = Math.abs((int) (System.currentTimeMillis() / 86400000L))
                    % missions.length;
            return action(121, "오늘의 미션 주기", "trick",
                    "오늘의 미션이에요. " + missions[idx] + ". 끝나면 저한테 말해 주세요.");
        }
        // 122. 캐릭터와 산책하기
        if (flat.contains("산책하자") || flat.contains("같이산책")
                || flat.contains("캐릭터와산책") || flat.contains("딸기와산책")) {
            return action(122, "캐릭터와 산책하기", "walk",
                    "좋아요, 같이 산책해요. 제가 화면을 천천히 걸어 다닐게요.");
        }
        // 123. 캐릭터에게 밥 주기
        if (flat.contains("밥줄게") || flat.contains("밥먹어") || flat.contains("밥주기")
                || flat.contains("캐릭터에게밥")) {
            return action(123, "캐릭터에게 밥 주기", "feed",
                    "냠냠, 고마워요. 밥 먹고 기운이 났어요.");
        }
        // 128. 캐릭터와 셀카 찍기
        if (flat.contains("같이셀카") || flat.contains("캐릭터와셀카")
                || flat.contains("딸기와셀카") || flat.contains("셀카찍자")
                || flat.contains("셀카찍어")) {
            Commands.Result r = action(128, "캐릭터와 셀카 찍기", "photo",
                    "좋아요, 셀카 찍어요. 제가 포즈를 잡을게요. 카메라도 열어 드릴게요.");
            r.launchIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            return r;
        }
        // 141. 아침에 깨워 주기
        if (flat.contains("아침에깨워") || flat.contains("깨워줘") || flat.contains("깨워주세요")) {
            Commands.Result r = action(141, "아침에 깨워 주기", "wake",
                    "아침에 깨워 드릴게요. 알람 앱에서 시간을 맞춰 주세요.");
            java.util.regex.Matcher hm = java.util.regex.Pattern
                    .compile("(\\d{1,2})시(\\d{1,2})?분?").matcher(flat);
            if (hm.find()) {
                int hour = Integer.parseInt(hm.group(1));
                int minute = hm.group(2) == null ? 0 : Integer.parseInt(hm.group(2));
                if (flat.contains("오후") && hour < 12) hour += 12;
                r.reply = hour + "시 " + minute + "분에 깨워 드릴게요. 알람을 열게요.";
                r.launchIntent = new Intent(AlarmClock.ACTION_SET_ALARM)
                        .putExtra(AlarmClock.EXTRA_HOUR, hour)
                        .putExtra(AlarmClock.EXTRA_MINUTES, minute)
                        .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            } else {
                r.launchIntent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
            }
            return r;
        }
        // 142. 밤에 잘 자라고 하기
        if (flat.contains("잘자라고") || flat.contains("밤인사")
                || flat.equals("잘자") || flat.equals("잘자요")
                || (flat.contains("잘자") && flat.contains("말해"))) {
            return action(142, "밤에 잘 자라고 하기", "sleep",
                    "잘 자요. 오늘도 고생했어요. 내일 또 만나요.");
        }
        // 144. 추우면 따뜻하게 입으라고 하기
        if (flat.contains("따뜻하게입") || flat.contains("옷입")
                || flat.equals("추워") || flat.equals("춥다")) {
            return reply(144, "추우면 따뜻하게 입으라고 하기",
                    "추우면 따뜻하게 입으세요. 목도리와 장갑도 챙기면 좋아요.");
        }
        // 145. 더우면 물 마시라고 하기
        if (flat.contains("물마시라고") || flat.equals("더워") || flat.equals("덥다")) {
            return reply(145, "더우면 물 마시라고 하기",
                    "더우면 물 마시세요. 그늘에서 잠깐 쉬는 것도 좋아요.");
        }
        return null;
    }
}
