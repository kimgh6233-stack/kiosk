package com.dongchimi.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.provider.AlarmClock;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.net.Uri;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 말로 시킨 내용을 알아듣고, 열 앱을 찾습니다. */
public class Commands {

    public static class Result {
        public String reply;
        public Intent launchIntent;   // 열 앱이 있으면 들어갑니다.
        public String appName;
        public boolean needsConfirm;
        public int featureNo;         // 1~500번 기능 번호, 없으면 0
        public char mode;             // V 음성, A 캐릭터 행동, C 텍스트 카드·앱 실행
        public String action;         // 춤·산책·밥 주기 같은 캐릭터 행동
        public String launchPackage;  // 열 앱의 패키지 이름
        public boolean financeLaunch; // 금융 앱을 여는 경우, 오버레이가 먼저 숨습니다
    }

    // 긴 이름을 먼저 둡니다. "네이버지도"가 "네이버"에 먼저 걸리면 안 됩니다.
    private static final Map<String, String> KNOWN = new LinkedHashMap<>();
    static {
        KNOWN.put("네이버지도", "com.nhn.android.nmap");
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
        KNOWN.put("카카오맵", "net.daum.android.map");
        KNOWN.put("티맵", "com.skt.tmap.ku");
        KNOWN.put("카카오내비", "com.locnall.KimGiSa");
    }

    public static Result handle(Context ctx, String raw) {
        // 민감한 값은 검색·기록·낭독·앱 실행 어느 경로로도 넘기지 않습니다.
        if (SensitiveGuard.containsSensitiveValue(raw)) {
            Result blocked = new Result();
            blocked.reply = SensitiveGuard.refusalReply();
            blocked.mode = FeatureCatalog.VOICE;
            return blocked;
        }
        // 검색·기록으로 넘기기 전에 긴 숫자 덩어리를 한 번 더 막습니다.
        // 인증번호처럼 여섯 자리 숫자를 한글로 말해도 검색창에 넣지 않습니다.
        // 버스 번호를 묻는 말은 예외입니다.
        // 여섯 자리 이상 이어진 숫자는 인증번호일 수 있어 어느 경로로도
        // 넘기지 않습니다. 버스 번호는 다섯 자리까지라 막히지 않습니다.
        // 기록 기능으로 저장될 말은 다섯 자리 숫자도 저장하지 않습니다.
        String flatForRecord = normalizeNumbers(
                (raw == null ? "" : raw).replace(" ", ""))
                .toLowerCase(java.util.Locale.US);
        String[] recordItem = FeatureCatalog.find(flatForRecord);
        if (recordItem != null) {
            int no = Integer.parseInt(recordItem[0]);
            if (((no >= 481 && no <= 497))
                    && SensitiveGuard.longestDigitRun(raw) >= 5) {
                Result blocked = new Result();
                blocked.reply = SensitiveGuard.refusalReply();
                blocked.mode = FeatureCatalog.VOICE;
                return blocked;
            }
        }
        if (SensitiveGuard.longestDigitRun(raw) >= 6) {
            Result blocked = new Result();
            blocked.reply = SensitiveGuard.refusalReply();
            blocked.mode = FeatureCatalog.VOICE;
            return blocked;
        }
        Result r = handleInternal(ctx, raw);
        return applyFeatureMode(ctx, raw, r);
    }

    /**
     * 484개 기능을 실행 방식대로 나눕니다.
     * 음성 답변형 337개는 불필요한 글 창을 띄우지 않고 말로 답하고,
     * 캐릭터 행동형 32개는 딸기가 직접 움직이며,
     * 텍스트 카드·앱 실행형 115개는 카드나 앱을 바로 엽니다.
     */
    private static Result applyFeatureMode(Context ctx, String raw, Result r) {
        if (r == null) return r;
        String flat = normalizeNumbers((raw == null ? "" : raw).replace(" ", ""))
                .toLowerCase(java.util.Locale.US);
        String[] item = FeatureCatalog.find(flat);
        if (item == null && r.featureNo > 0) {
            for (String[] it : FeatureCatalog.ITEMS) {
                if (Integer.parseInt(it[0]) == r.featureNo) { item = it; break; }
            }
        }
        if (r.financeLaunch) {
            // 금융 앱은 열어만 주고, 오버레이는 열기 전에 숨습니다.
            // 기능 분류 때문에 실행이 지워지지 않게 그대로 돌려줍니다.
            r.mode = FeatureCatalog.CARD;
            return r;
        }
        if (r.appName != null && (r.appName.startsWith("__transit")
                || r.appName.startsWith("__bus__:") || r.appName.startsWith("__call__:"))) {
            if (r.mode == 0) r.mode = FeatureCatalog.VOICE;
            return r;
        }
        if (item == null) {
            // 번호·이름으로 부른 기능이 아니면 지금 방식 그대로 둡니다.
            if (r.mode == 0) r.mode = r.launchIntent != null
                    ? FeatureCatalog.CARD : FeatureCatalog.VOICE;
            return r;
        }
        r.featureNo = Integer.parseInt(item[0]);
        r.mode = item[2].charAt(0);
        boolean defaultReply = r.reply == null || r.reply.isEmpty()
                || r.reply.startsWith("들었어요.");
        if (r.mode == FeatureCatalog.ACTION) {
            if (r.action == null) r.action = actionFor(r.featureNo);
            // 셀카·알람처럼 앱이 꼭 필요한 행동만 앱을 함께 엽니다.
            if (r.featureNo == 128 && r.launchIntent == null) {
                r.launchIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            }
            if (r.featureNo == 141 && r.launchIntent == null) {
                r.launchIntent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
            }
            if (r.featureNo != 128 && r.featureNo != 141) r.launchIntent = null;
            if (defaultReply || r.reply.contains("네이버에서")
                    || r.reply.contains("제미나이를")) {
                r.reply = actionReply(r.featureNo, item[1]);
            }
        } else if (r.mode == FeatureCatalog.VOICE) {
            if (r.featureNo >= 484 && r.featureNo <= 497) {
                // 기록 기능은 말한 내용을 기기 안에 실제로 적어 둡니다.
                r.launchIntent = null;
                if (flat.matches("\\d{1,3}번")) {
                    r.reply = item[1] + copula(item[1])
                            + ". 내용을 말해 주시면 이 기기 안에 기록할게요.";
                } else {
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE)
                            .edit().putString("record_" + r.featureNo + "_"
                                    + ((System.currentTimeMillis() + 9L * 3600000L) / 86400000L),
                                    raw == null ? "" : raw.trim()).apply();
                    r.reply = "기록했어요. " + item[1] + copula(item[1])
                            + ". 이 기기 안에만 적어 뒀어요.";
                }
                return r;
            }
            // 버스 도착 안내는 네이버 검색을 열어 주고 음성으로도 안내합니다.
            // 사용자가 직접 "검색해 줘"라고 한 경우도 검색을 열어 줍니다.
            boolean bus = r.appName != null && r.appName.startsWith("__bus__:");
            boolean explicitSearch = flat.contains("검색");
            // 오늘의 운세·타로는 말만 하지 않고 인스타그램을 실제로 엽니다.
            boolean fortune = r.featureNo == 46 || flat.contains("운세")
                    || flat.contains("타로");
            if (!bus && !explicitSearch && !fortune && r.launchIntent != null) {
                // 음성 답변형은 창을 띄우지 않고 말로 답합니다.
                // 네이버·제미나이 등 외부 창은 모두 지웁니다.
                r.launchIntent = null;
                if (defaultReply || r.reply.contains("네이버에서")
                        || r.reply.contains("제미나이를")
                        || r.reply.contains("열어 드릴게요")) {
                    r.reply = voiceAnswer(item[1]);
                }
            } else if (defaultReply) {
                r.reply = voiceAnswer(item[1]);
            }
        } else if (r.mode == FeatureCatalog.CARD) {
            if (r.featureNo >= 481 && r.featureNo <= 483) {
                // 기록 기능은 검색을 열지 않고 기기 안에 적어 둡니다.
                r.launchIntent = null;
                boolean numberOnly = flat.matches("\\d{1,3}번");
                if (numberOnly) {
                    r.reply = item[1] + copula(item[1])
                            + ". 내용을 말해 주시면 이 기기 안에 기록할게요.";
                } else {
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE)
                            .edit().putString("record_" + r.featureNo + "_"
                                    + ((System.currentTimeMillis() + 9L * 3600000L) / 86400000L),
                                    raw == null ? "" : raw.trim()).apply();
                    r.reply = "기록했어요. " + item[1] + copula(item[1])
                            + ". 이 기기 안에만 적어 뒀어요.";
                }
            } else if (r.featureNo == 6) {
                // 은행 앱은 검색을 열지 않습니다. 잔고·거래는 읽지 않습니다.
                r.launchIntent = null;
                r.reply = "은행 앱은 직접 열어 주세요. 잔고와 거래 정보는 제가 읽거나 말하지 않아요.";
            } else if (r.launchIntent == null && r.action == null
                    && (r.appName == null || !r.appName.startsWith("__"))) {
                r.launchIntent = new Intent(Intent.ACTION_VIEW,
                        Uri.parse("https://search.naver.com/search.naver?query="
                                + Uri.encode(item[1])));
                if (defaultReply) {
                    r.reply = item[1] + copula(item[1])
                            + ". 카드를 열어 드릴게요.";
                }
            } else if (defaultReply) {
                r.reply = item[1] + copula(item[1]) + ". 열어 드릴게요.";
            }
        }
        return r;
    }

    private static String actionFor(int no) {
        switch (no) {
            case 30: case 476: case 498: return "praise";
            case 116: return "clothes";
            case 118: case 123: return "feed";
            case 119: case 142: return "sleep";
            case 120: case 128: return "photo";
            case 121: return "mission";
            case 122: case 474: return "walk";
            case 124: return "bath";
            case 125: case 475: return "trick";
            case 126: case 472: return "dance";
            case 127: case 473: return "sing";
            case 132: return "voice";
            case 133: return "size";
            case 135: return "hide";
            case 139: return "answer";
            case 140: return "greet";
            case 141: return "wake";
            case 150: return "play";
            case 471: case 480: return "greet";
            case 477: return "cheer";
            case 478: return "comfort";
            case 479: return "joke";
            default: return "trick";
        }
    }

    /** 받침이 있으면 "을", 없으면 "를"을 붙입니다. */
    static String objectParticle(String name) {
        if (name == null || name.isEmpty()) return "를";
        char last = name.charAt(name.length() - 1);
        if (last >= 0xAC00 && last <= 0xD7A3) {
            return (last - 0xAC00) % 28 != 0 ? "을" : "를";
        }
        return "를";
    }

    /** 받침이 있으면 "이에요", 없으면 "예요"를 붙입니다. */
    static String copula(String name) {
        if (name == null || name.isEmpty()) return "예요";
        char last = name.charAt(name.length() - 1);
        if (last >= 0xAC00 && last <= 0xD7A3) {
            return (last - 0xAC00) % 28 != 0 ? "이에요" : "예요";
        }
        return "예요";
    }

    private static String actionReply(int no, String name) {
        switch (no) {
            case 30: return "오늘도 잘하셨어요. 제가 칭찬해 드릴게요.";
            case 121: return "오늘의 미션이에요. 물 한 잔 마시고 창밖을 한 번 봐 주세요.";
            case 132: return "목소리를 바꿔 볼게요. 이 목소리 어때요?";
            case 133: return "크기를 바꿔 볼게요. 저를 봐 주세요.";
            case 135: return "잠깐 숨을게요. 설정에서 다시 띄울 수 있어요.";
            case 139: return "네! 여기 있어요. 불러 주셔서 고마워요.";
            case 140: case 471: case 480: return "안녕하세요! 제가 먼저 말 걸게요. 오늘 기분 어때요?";
            case 476: return "정말 잘하고 계세요. 제가 칭찬해 드릴게요.";
            case 477: return "힘내세요! 제가 옆에서 응원할게요.";
            case 478: return "괜찮아요. 천천히 해도 돼요. 옆에 있을게요.";
            case 479: return "농담 하나 할게요. 딸기가 웃으면 왜 반짝일까요? 기분이 좋아서요!";
            case 498: return "작은 성취도 큰 기쁨이에요. 축하해요!";
            default: return name + copula(name) + ". 저를 봐 주세요.";
        }
    }

    /**
     * 음성 답변형 기능의 말 답변입니다. 창을 띄우지 않고 한두 문장으로 답합니다.
     * 확인하지 않은 사실을 지어내지 않고, 생활 요령 수준으로만 말합니다.
     */
    static String voiceAnswer(String name) {
        String[][] tips = {
            {"정리", "눈에 보이는 한 곳부터 치우면 쉬워요. 버릴 것과 둘 것을 나눠 보세요."},
            {"기록", "말로 적어 주시면 제가 들어 드릴게요. 짧게 한 줄이면 돼요."},
            {"추천", "좋아하는 분위기를 말해 주시면 골라 드릴게요. 취향을 알려 주세요."},
            {"공부", "25분 집중하고 5분 쉬는 방법이 좋아요. 한 번에 하나씩 해 보세요."},
            {"건강", "무리하지 말고 천천히 해 보세요. 몸이 아프면 전문가와 상담해 주세요."},
            {"운동", "가볍게 몸을 풀고 시작해 보세요. 아픈 곳이 있으면 쉬어 주세요."},
            {"요리", "재료를 먼저 꺼내 놓고 순서대로 해 보세요. 불 조심해 주세요."},
            {"음식", "오늘 먹고 싶은 맛을 말해 주세요. 같이 골라 드릴게요."},
            {"여행", "가고 싶은 곳과 날짜를 말해 주세요. 준비물을 같이 챙겨 드릴게요."},
            {"절약", "자주 쓰는 지출부터 살펴보면 좋아요. 무리한 방법은 권하지 않아요."},
            {"마음", "천천히 숨을 쉬어 보세요. 옆에 있을게요. 힘든 이야기도 들어 드릴게요."},
            {"감정", "오늘 기분을 한 단어로 말해 보세요. 기록해 드릴게요."},
            {"대화", "상대 이야기를 먼저 들어 주면 대화가 부드러워져요."},
            {"청소", "한 곳만 정해서 10분만 해 보세요. 끝나면 쉬어도 돼요."},
            {"아이", "아이 눈높이에서 천천히 말해 주세요. 칭찬을 먼저 해 주면 좋아요."},
            {"반려", "물과 밥그릇을 먼저 확인해 주세요. 평소와 다르면 살펴봐 주세요."},
            {"식물", "흙이 말랐는지 손으로 만져 보세요. 물을 너무 자주 주지 않아도 돼요."},
            {"날씨", "나가기 전에 하늘을 한 번 봐 주세요. 우산을 챙기면 마음이 놓여요."},
            {"사진", "빛을 얼굴 쪽에서 받으면 예쁘게 나와요. 배경도 살펴봐 주세요."},
            {"음악", "듣고 싶은 분위기를 말해 주세요. 같이 골라 드릴게요."},
            {"책", "오늘 기분에 맞는 책을 골라 드릴게요. 장르를 말해 주세요."},
            {"영화", "보고 싶은 분위기를 말해 주세요. 같이 골라 드릴게요."},
            {"게임", "천천히 즐기는 게 제일 좋아요. 쉬는 시간도 챙겨 주세요."},
            {"교통", "출발 전에 도착 시간을 확인해 주세요. 여유 있게 나가면 좋아요."},
            {"안전", "주변을 한 번 살펴봐 주세요. 위험한 곳에서는 천천히 움직여 주세요."},
            {"습관", "작게 시작해서 매일 같은 시간에 해 보세요. 그게 오래 가요."},
            {"목표", "목표를 작게 나눠 보세요. 오늘 할 한 가지만 정해도 돼요."},
            {"칭찬", "오늘도 잘하셨어요. 작은 일도 칭찬받을 만해요."},
            {"인사", "안녕하세요! 오늘도 같이 있어요. 기분 어때요?"},
            {"약속", "약속 시간을 말해 주세요. 잊지 않게 챙겨 드릴게요."},
            {"번역", "번역할 말을 천천히 말해 주세요. 도와드릴게요."},
            {"외국어", "짧은 문장부터 소리 내어 연습해 보세요. 매일 조금씩이 좋아요."},
            {"휴대폰", "화면에서 찾고 싶은 글자를 말해 주세요. 같이 찾아 드릴게요."},
            {"쇼핑", "필요한 물건을 말해 주세요. 사기 전에 한 번 더 생각해 보세요."},
            {"병원", "아픈 곳을 말해 주세요. 정확한 진단은 병원에서 받아 주세요."},
            {"약", "약은 정해진 시간에 챙겨 주세요. 궁금한 점은 약사에게 물어봐 주세요."},
            {"법률", "일반 정보만 알려 드릴 수 있어요. 중요한 일은 전문가와 상담해 주세요."},
            {"세금", "일반 정보만 알려 드릴 수 있어요. 중요한 일은 전문가와 상담해 주세요."},
            {"잠", "자기 전에 화면을 줄이고 방을 어둡게 해 보세요. 잘 자요."},
            {"수면", "자기 전에 화면을 줄이고 방을 어둡게 해 보세요. 잘 자요."},
            {"물", "물 한 잔 마셔 보세요. 조금씩 자주 마시면 좋아요."},
            {"스트레칭", "목을 천천히 돌리고 어깨를 펴 보세요. 아프면 멈춰 주세요."},
            {"명상", "눈을 감고 숨을 천천히 쉬어 보세요. 제가 옆에 있을게요."},
            {"호흡", "코로 천천히 들이쉬고 입으로 내쉬어 보세요."},
        };
        for (String[] tip : tips) {
            if (name.contains(tip[0])) {
                return name + copula(name) + ". " + tip[1];
            }
        }
        return name + copula(name)
                + ". 궁금한 걸 한 가지씩 말해 주세요. 말로 도와드릴게요.";
    }

    private static Result handleInternal(Context ctx, String raw) {
        Result r = new Result();
        String text = raw == null ? "" : raw.trim();
        String flat = normalizeNumbers(text.replace(" ", ""))
                .toLowerCase(java.util.Locale.US);
        // 부르는 말이 앞에 붙어 있으면 떼고 명령만 봅니다.
        // 사용자가 지은 이름 뒤에 아·야를 붙인 형태도 포함합니다.
        String givenName = NameStore.name(ctx).replace(" ", "");
        for (String wake : new String[]{"동치미야", "동치미아", "동치야", "동치아", "몽글아",
                "몽글이야", givenName + "야", givenName + "아",
                "동치미", "몽글이", givenName}) {
            if (flat.equals(wake)) {
                // 이름만 부른 경우입니다. 다른 이름(무파 기기에서 딸기)으로
                // 부른 말은 여기서 인정하지 않습니다.
                r.reply = "네! 말씀하세요";
                return r;
            }
            // "무파야채"처럼 다른 낱말의 앞부분이면 이름을 떼지 않습니다.
            if (flat.startsWith(wake) && flat.length() > wake.length()
                    && WakeWords.isWakeWord(flat, givenName)) {
                flat = flat.substring(wake.length());
                break;
            }
        }

        if (flat.isEmpty()) {
            r.reply = "못 들었어요. 다시 말해 주세요.";
            return r;
        }
        // "열지 마"처럼 하지 말라는 말이면 열지 않습니다.
        if (flat.contains("열지마") || flat.contains("켜지마") || flat.contains("하지마")
                || flat.contains("열지말") || flat.contains("켜지말")
                || flat.contains("하지말") || flat.contains("걸지마")
                || flat.contains("걸지말") || flat.contains("숨기지마")
                || flat.contains("숨기지말") || flat.contains("틀지마")
                || flat.contains("틀지말") || flat.contains("보지마")
                || flat.contains("보지말") || flat.contains("듣지마")
                || flat.contains("듣지말") || flat.contains("내지마")
                || flat.contains("내지말") || flat.contains("주지마")
                || flat.contains("주지말") || flat.contains("구하지마")
                || flat.contains("구하지말") || flat.contains("먹지마")
                || flat.contains("먹지말") || flat.contains("보내지마")
                || flat.contains("보내지말") || flat.contains("누르지마")
                || flat.contains("누르지말") || flat.contains("지우지마")
                || flat.contains("지우지말") || flat.contains("적지마")
                || flat.contains("적지말") || flat.contains("넣지마")
                || flat.contains("넣지말") || flat.contains("빼지마")
                || flat.contains("빼지말") || flat.contains("찾지마")
                || flat.contains("찾지말") || flat.contains("오지마")
                || flat.contains("오지말") || flat.contains("가지마")
                || flat.contains("가지말") || flat.contains("쓰지마")
                || flat.contains("쓰지말") || flat.contains("하지않아도")
                || flat.contains("안해도돼") || flat.contains("열지않아도")
                || flat.contains("켜지않아도") || flat.contains("틀지않아도")
                || flat.contains("주지않아도")
                || flat.contains("안틀어도") || flat.contains("안열어도")
                || flat.contains("안켜도")
                || flat.contains("안구해도") || flat.contains("안보여줘도")
                || flat.contains("안계산해도")
                || flat.contains("안알려줘도")
                || flat.contains("안열어줘도")
                || flat.contains("안틀어줘도")
                || flat.contains("구하지않아도")
                || flat.contains("계산하지않아도")
                || flat.contains("보여주지않아도")
                || flat.contains("알려주지않아도")
                // 동사가 달라도 같은 부정문이면 실행으로 새지 않습니다.
                // "확률 안 구해 줘도 돼", "원기둥 부피 안 계산해 줘도 돼",
                // "사인 값 구하지 않아도 돼", "열어 주지 마요"를 막습니다.
                || flat.contains("지않아도")
                || flat.matches(".*안(?!전).{0,6}해줘도.*")
                || flat.matches(".*안(?!전).{0,6}(해도돼|어도돼|아도돼).*")
                || flat.matches(".*지마(요|줘|세요|라)?")
                || flat.matches(".*지말(아줘|아주세요|고|라|것|기)?")
                // "확률 안 구해 줘", "안 열어 줘", "안 해도 된다",
                // "안 해도 괜찮아"도 하지 말라는 말입니다. 안내·안전·
                // 안심·안정·편안·미안·제안 같은 긍정문은 빼고 봅니다.
                || flat.contains("안열어줘") || flat.contains("안틀어줘")
                || flat.contains("안켜줘") || flat.contains("안보여줘")
                || flat.contains("안알려줘") || flat.contains("안찾아줘")
                || flat.contains("안구해줘") || flat.contains("안계산해줘")
                || flat.matches(".*(?<![편불미제])안(?!전|녕|심|내|정)"
                        + ".{0,4}해줘요?")
                || flat.matches(".*안(?!전|녕|심|내|정).{0,6}"
                        + "(해도된|어도된|아도된|해도괜찮|어도괜찮)")
                // "안 할래", "안 하고 싶어", "열기 싫어",
                // "열어 주지 말아"도 하지 말라는 말입니다.
                || flat.contains("안할래") || flat.contains("안하고싶")
                || flat.matches(".*(하기|열기|켜기|틀기|보기|듣기|구하기"
                        + "|계산하기)싫(어|어요|다)?")
                || flat.matches(".*지말아(요)?")) {
            // "나눠 내지 마", "평균 내지 마", "알려 주지 마"도
            // 하지 말라는 말입니다. 계산으로 우회하지 않습니다.
            // "유튜브 틀지 마", "뉴스 보지 마"도 하지 말라는 말입니다.
            r.reply = "알겠어요. 하지 않을게요.";
            return r;
        }
        if (flat.equals("숨겨") || flat.contains("숨겨줘")
                || flat.contains("숨겨주세요") || flat.contains("들어가줘")
                || flat.equals("사라져") || flat.contains("사라져줘")) {
            r.reply = "알겠어요. 설정에서 다시 띄울 수 있어요.";
            r.appName = "__hide__";
            return r;
        }


        // 빼기로 한 기능은 타이머·눌러주기·검색으로도 실행하지 않습니다.
        boolean excludedEarly = flat.contains("꿈해몽") || flat.contains("꿈풀이")
                || flat.contains("궁합") || flat.contains("영상편집")
                || flat.contains("보드게임") || flat.contains("오늘의단어")
                || flat.contains("오늘단어") || flat.contains("달모양")
                || flat.contains("달의모양") || flat.contains("물때")
                || flat.contains("낮잠타이머") || flat.contains("방꾸미기")
                || flat.contains("레벨업") || flat.contains("경험치")
                || flat.contains("투명도") || flat.contains("기억지우")
                || flat.contains("친구초대") || flat.contains("일본어인사")
                || flat.contains("일본어로인사") || flat.contains("중국어인사")
                || flat.contains("중국어로인사") || flat.contains("게임추천")
                || flat.contains("잠들기전이야기") || flat.contains("감사한줄")
                || (flat.contains("퀴즈") && !flat.contains("지리"))
                || ((flat.contains("배경화면") || flat.contains("바탕화면"))
                    && flat.contains("만들"))
                || flat.matches(".*(?<!\\d)(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번.*");
        if (excludedEarly) {
            r.reply = "그건 넣지 않기로 한 기능이에요. 다른 걸 도와드릴게요.";
            return r;
        }

        // 공통 대파 AI 생활 기능은 날짜·습관·할인 같은 앞쪽 분기에
        // 가로채이지 않게 먼저 봅니다. "12월 25일 며칠 남았어"가 오늘
        // 날짜 답으로, "습관 보여 줘"가 타이머로 새지 않게 하기 위해서입니다.
        // 민감한 값은 handle() 입구에서 이미 차단됩니다.
        Result lifeEarly = lifeFeature(ctx, flat, text);
        if (lifeEarly != null) return lifeEarly;

        // "엄마한테 전화 걸어줘": 연락처에서 찾아 전화 앱으로 연결하되, 걸기 전 확인합니다.
        if (flat.contains("전화") && (flat.contains("걸어") || flat.contains("전화해"))) {
            String who = flat.replace("한테전화걸어줘", "").replace("에게전화걸어줘", "")
                    .replace("전화걸어줘", "").replace("전화해줘", "")
                    .replace("딸기야", "").replace("동치미야", "").replace("동치야", "").replace("동치미", "").replace("동치아", "").replace("몽글아", "").replace("몽글이야", "").replace("몽글이", "").trim();
            who = who.replace("한테", "").replace("에게", "")
                    .replace("한테서", "").trim();
            if (who.isEmpty()) who = "엄마";
            String number = findContactNumber(ctx, who);
            r.needsConfirm = true;
            r.appName = "__call__:" + who + ":" + (number == null ? "" : number);
            r.reply = number == null
                    ? who + " 연락처를 찾지 못했어요. 연락처 허용이 필요할 수 있어요."
                    : who + "에게 전화 걸까요? 확인하면 전화 앱이 열려요.";
            return r;
        }
        // 알람·타이머
        if (flat.contains("알람") || flat.contains("타이머")) {
            // "7시 알람 꺼 줘"를 새 알람으로 만들지 않습니다.
            // 끄는 것은 알람·타이머 화면에서 직접 확인하고 끄게 엽니다.
            if (flat.contains("꺼") || flat.contains("끄")
                    || flat.contains("취소") || flat.contains("해제")) {
                boolean timerOff = flat.contains("타이머")
                        && !flat.contains("알람");
                r.appName = timerOff ? "타이머" : "알람";
                r.launchIntent = new Intent(timerOff
                        ? AlarmClock.ACTION_SHOW_TIMERS
                        : AlarmClock.ACTION_SHOW_ALARMS);
                r.reply = (timerOff ? "타이머" : "알람")
                        + " 화면을 열어 드릴게요. 끄는 건 직접 확인하고 눌러 주세요.";
                return r;
            }
            java.util.regex.Matcher hm = java.util.regex.Pattern
                    .compile("(\\d{1,2})시(?:(\\d{1,2})분?|(반))?").matcher(flat);
            if (flat.contains("알람") && hm.find()) {
                int hour = Integer.parseInt(hm.group(1));
                int minute = hm.group(3) != null ? 30
                        : hm.group(2) == null ? 0 : Integer.parseInt(hm.group(2));
                if (hour > 23 || minute > 59) {
                    r.reply = "시간을 다시 말해 주세요. 예를 들면 아침 7시 30분 알람이에요.";
                    return r;
                }
                // "저녁 7시", "밤 10시"도 오후로 읽습니다.
                if ((flat.contains("오후") || flat.contains("저녁")
                        || flat.contains("밤")
                        || flat.matches(".*낮\\d.*")) && hour < 12) hour += 12;
                if ((flat.contains("오전") || flat.contains("아침")
                        || flat.contains("새벽")) && hour == 12) hour = 0;
                if (flat.contains("밤") && hour == 12) hour = 0;
                r.appName = "알람";
                r.launchIntent = new Intent(AlarmClock.ACTION_SET_ALARM)
                        .putExtra(AlarmClock.EXTRA_HOUR, hour)
                        .putExtra(AlarmClock.EXTRA_MINUTES, minute)
                        .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
                // "내일 아침 7시 알람"은 내일 요일로 맞춰 엽니다.
                boolean tomorrow = flat.contains("내일");
                if (tomorrow) {
                    java.util.Calendar cal =
                            java.util.Calendar.getInstance();
                    cal.add(java.util.Calendar.DAY_OF_YEAR, 1);
                    java.util.ArrayList<Integer> days =
                            new java.util.ArrayList<>();
                    days.add(cal.get(java.util.Calendar.DAY_OF_WEEK));
                    r.launchIntent.putExtra(AlarmClock.EXTRA_DAYS, days);
                }
                r.reply = (tomorrow ? "내일 " : "") + hour + "시 " + minute
                        + "분 알람을 열게요.";
                return r;
            }
            // "1시간 30분 타이머", "90초 타이머", "한 시간 타이머"도 읽습니다.
            int timerSec = 0;
            java.util.regex.Matcher th = java.util.regex.Pattern
                    .compile("(\\d{1,2})시간").matcher(flat);
            if (th.find()) timerSec += Integer.parseInt(th.group(1)) * 3600;
            else if (flat.contains("한시간")) timerSec += 3600;
            else if (flat.contains("두시간")) timerSec += 7200;
            else if (flat.contains("세시간")) timerSec += 10800;
            else if (flat.contains("네시간")) timerSec += 14400;
            else if (flat.contains("다섯시간")) timerSec += 18000;
            else if (flat.contains("여섯시간")) timerSec += 21600;
            else if (flat.contains("일곱시간")) timerSec += 25200;
            else if (flat.contains("여덟시간")) timerSec += 28800;
            else if (flat.contains("아홉시간")) timerSec += 32400;
            else if (flat.contains("열시간")) timerSec += 36000;
            else if (flat.contains("반시간")) timerSec += 1800;
            // "2시간 반", "한 시간 반"의 반 시간도 더합니다.
            if (timerSec >= 3600 && flat.contains("시간반")) timerSec += 1800;
            java.util.regex.Matcher tm = java.util.regex.Pattern
                    .compile("(\\d{1,3})분").matcher(flat);
            if (tm.find()) {
                timerSec += Integer.parseInt(tm.group(1)) * 60;
                // "1분 반"의 30초도 더합니다.
                if (flat.contains("분반")) timerSec += 30;
            }
            java.util.regex.Matcher ts = java.util.regex.Pattern
                    .compile("(\\d{1,4})초").matcher(flat);
            if (ts.find()) timerSec += Integer.parseInt(ts.group(1));
            if (timerSec > 0) {
                if (timerSec > 86400) {
                    r.reply = "타이머 시간을 다시 말해 주세요.";
                    return r;
                }
                r.appName = "타이머";
                r.launchIntent = new Intent(AlarmClock.ACTION_SET_TIMER)
                        .putExtra(AlarmClock.EXTRA_LENGTH, timerSec)
                        .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
                String timerLabel = timerSec >= 3600
                        ? (timerSec / 3600) + "시간 "
                                + ((timerSec % 3600) / 60) + "분 "
                        : timerSec >= 60
                        ? (timerSec / 60) + "분 "
                                + (timerSec % 60 == 0 ? ""
                                : (timerSec % 60) + "초 ")
                        : timerSec + "초 ";
                r.reply = timerLabel + "타이머를 열게요.";
                return r;
            }
            r.appName = "알람";
            r.launchIntent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
            r.reply = "알람을 열어 드릴게요.";
            return r;
        }

        // "스크린 내려줘" / "스크린 올려줘": 딸기가 점프할 때마다 화면이 한 칸씩 움직입니다.
        if ((flat.contains("스크린") || flat.contains("화면") || flat.contains("스크롤"))
                && (flat.contains("내려") || flat.contains("올려"))) {
            if (Flavor.PLAY) {
                r.reply = "플레이판에서는 화면 스크롤을 대신 하지 않아요. 직접 내려 주세요.";
                return r;
            }
            boolean down = flat.contains("내려");
            r.appName = "__scroll__:" + (down ? "down" : "up");
            r.reply = down ? "점프점프 하면서 스크린을 내려 드릴게요."
                    : "점프점프 하면서 스크린을 올려 드릴게요.";
            return r;
        }

        // "딸기야 친누나 채팅 눌러": 카카오톡 채팅 목록에서 그 이름을 찾아 눌러 줍니다.
        // 보내기·결제·삭제·송금 글자는 여기서도 누르지 않습니다.
        boolean kakaoForeground = ChatTapService.foregroundPackage()
                .contains("kakao");
        if (((flat.contains("채팅") || flat.contains("카카오톡") || flat.contains("카톡"))
                || (kakaoForeground && flat.contains("검색")))
                && (flat.contains("눌러") || flat.contains("열어") || flat.contains("들어가")
                || flat.contains("검색"))) {
            String given = NameStore.name(ctx).replace(" ", "");
            String who = flat.replace(given + "야", "").replace(given + "아", "")
                    .replace("딸기야", "").replace("딸기아", "").replace("동치미야", "").replace("동치야", "").replace("동치미", "").replace("동치아", "").replace("몽글아", "").replace("몽글이야", "").replace("몽글이", "").replace(given, "").replace("딸기", "")
                    .replace("카카오톡에서", "").replace("카톡에서", "")
                    .replace("카카오톡", "").replace("카톡", "")
                    .replace("채팅방", "").replace("채팅창", "").replace("채팅", "")
                    .replace("눌러줘", "").replace("눌러", "")
                    .replace("열어줘", "").replace("열어", "")
                    .replace("들어가줘", "").replace("들어가", "")
                    .replace("검색해줘", "").replace("검색해", "").replace("검색", "").trim();
            if (!who.isEmpty() && !who.equals("카카오톡") && !who.equals("카톡")) {
                r.appName = "__chat_tap__:" + who;
                r.reply = who + " 채팅을 찾아서 눌러 드릴게요.";
                return r;
            }
        }

        // 생활형 보안 비서: 수상한 문자·링크·보이스피싱 경고와 공식 보안 앱 연결.
        // 백신인 척하지 않고, 실제 검사는 디바이스 케어·V3로 넘깁니다.
        Result security = SecurityAssistant.handle(ctx, flat, text);
        if (security != null) return security;

        // "토스증권 눌러줘", "친누나 톡 쳐줘": 화면에서 그 이름을 찾아 톡 치고 열어 줍니다.
        // 학습시키는 거라, 자주 누르는 이름과 자리는 기기 안에만 기억합니다.
        {
            String given2 = NameStore.name(ctx).replace(" ", "");
            String tapFlat = flat.replace(given2 + "야", "").replace(given2 + "아", "")
                    .replace("딸기야", "").replace("딸기아", "").replace("동치미야", "").replace("동치야", "").replace("동치미", "").replace("동치아", "").replace("몽글아", "").replace("몽글이야", "").replace("몽글이", "").replace(given2, "").replace("딸기", "");
            String tapName = null;
            for (String suffix : new String[]{"톡쳐줘", "톡쳐", "눌러줘", "눌러", "쳐줘"}) {
                if (tapFlat.endsWith(suffix) && tapFlat.length() > suffix.length()) {
                    tapName = tapFlat.substring(0, tapFlat.length() - suffix.length());
                    break;
                }
            }
            if (tapName != null) {
                tapName = tapName.replace("채팅방", "").replace("채팅창", "").replace("채팅", "").trim();
                boolean dangerous = tapName.contains("보내기") || tapName.contains("결제")
                        || tapName.contains("삭제") || tapName.contains("송금")
                        || tapName.contains("이체") || tapName.contains("매수")
                        || tapName.contains("매도") || tapName.contains("주문");
                if (tapName.length() >= 2 && !dangerous && !KNOWN.containsKey(tapName)
                        && !tapName.contains("애교") && !tapName.contains("꿀꿀")) {
                    r.appName = "__chat_tap__:" + tapName;
                    r.reply = tapName + " 찾아서 톡 눌러 드릴게요.";
                    return r;
                }
            }
        }

        // 보내기·결제·삭제·송금·매수·매도·주문은 말만으로 실행하지 않습니다.
        if (flat.contains("보내") || flat.contains("전송") || flat.contains("결제")
                || flat.contains("삭제") || flat.contains("송금") || flat.contains("이체")
                || flat.contains("매수") || flat.contains("매도") || flat.contains("주문해")) {
            r.needsConfirm = true;
            r.reply = "보내기, 결제, 삭제, 송금, 매수, 매도, 주문은 제가 실행하지 않아요. 직접 확인해 주세요.";
            return r;
        }

        // 빼기로 한 기능은 일반 검색으로도 실행하지 않습니다.
        // 지리 퀴즈(82번)와 게임 공략(20번)처럼 넣기로 한 것은 예외입니다.
        boolean excluded = flat.contains("꿈해몽") || flat.contains("이름궁합")
                || flat.contains("궁합봐") || flat.contains("영상편집")
                || flat.contains("보드게임") || flat.contains("오늘의단어")
                || flat.contains("달모양") || flat.contains("물때")
                || flat.contains("낮잠타이머") || flat.contains("방꾸미기")
                || flat.contains("레벨업") || flat.contains("경험치")
                || flat.contains("투명도") || flat.contains("기억지우")
                || flat.contains("친구초대") || flat.contains("일본어인사")
                || flat.contains("중국어인사") || flat.contains("게임추천")
                || flat.contains("잠들기전이야기") || flat.contains("감사한줄")
                || (flat.contains("퀴즈") && !flat.contains("지리"))
                || (flat.contains("배경화면") && flat.contains("만들"))
                || (flat.contains("바탕화면") && flat.contains("만들"));
        if (excluded) {
            r.reply = "그건 넣지 않기로 한 기능이에요. 다른 걸 도와드릴게요.";
            return r;
        }



        // 애교 부려 달라고 하면 딸기가 애교를 부립니다.
        if (flat.contains("애교") && (flat.contains("부리지마") || flat.contains("그만"))) {
            r.reply = "알겠어요. 얌전히 있을게요.";
            return r;
        }
        if (flat.contains("발바닥보여")) {
            r.action = "sole";
            r.reply = "여기 있어요. 왼쪽 발바닥 고유번호예요.";
            return r;
        }
        if (flat.contains("애교")) {
            r.action = "play";
            r.reply = "헤헤, 여기 있어요. 저랑 같이 놀아요. 사랑해요!";
            return r;
        }
        // 기분이 꿀꿀하면 위로하고 유튜브에서 듣기 좋은 노래를 찾아 줍니다.
        if (flat.contains("꿀꿀")) {
            r.appName = "유튜브";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.youtube.com/results?search_query="
                            + Uri.encode("기분 꿀꿀할 때 듣기 좋은 위로 노래")));
            r.reply = "기분이 꿀꿀하셨죠. 옆에 있을게요. "
                    + "유튜브에서 듣기 좋은 위로 노래를 찾아 드릴게요.";
            return r;
        }

        // 교통 안내 흐름 2단계: 역에 도착하면 어느 방향인지 먼저 묻습니다.
        // 방향을 이미 말했으면 그 방향 지하철 도착을 바로 알려 줍니다.
        String subwayDirection = TransitAlert.directionFromText(flat);
        if (subwayDirection != null
                && (flat.contains("지하철") || flat.contains("방향")
                    || flat.contains("역") || flat.contains("몇분")
                    || flat.contains("언제") || flat.contains("도착"))) {
            r.appName = "__transit_subway__:" + subwayDirection;
            r.launchIntent = TransitAlert.naverSubwayIntent(subwayDirection);
            r.reply = "구로디지털단지역에서 "
                    + TransitAlert.directionLabel(subwayDirection)
                    + " 지하철이에요. 실시간 도착을 확인해 드릴게요.";
            return r;
        }
        if (TransitAlert.isStationArrivalCommand(flat)
                || flat.equals("지하철")
                || (flat.contains("지하철")
                    && (flat.contains("언제") || flat.contains("몇분")
                        || flat.contains("도착") || flat.contains("방향")))) {
            r.appName = "__transit_station__";
            r.reply = "역에 도착하셨네요. 어느 방향으로 가세요? "
                    + "잠실 방향과 홍대입구 방향 중 하나를 눌러 주세요.";
            return r;
        }
        // 교통 안내 흐름 1단계: 가까운 정류장에서 가까운 역으로 가는 버스입니다.
        if (((flat.contains("버스") || flat.contains("정류장"))
                && (flat.contains("언제") || flat.contains("몇분")
                    || flat.contains("도착") || flat.contains("어디까지")
                    || flat.equals("버스") || flat.contains("역으로")
                    || flat.contains("역전가는")))
                // "5627"만 말하거나 "5627 언제 와"라고 해도 1단계 안내입니다.
                || flat.equals(TransitAlert.BUS_NUMBER)
                || flat.equals(TransitAlert.BUS_NUMBER + "번")
                || (flat.matches(".*(?<!\\d)" + TransitAlert.BUS_NUMBER
                        + "(?!\\d).*")
                    && (flat.contains("언제") || flat.contains("몇분")
                        || flat.contains("도착")))) {
            // 번호를 말한 다른 버스는 아래 버스 검색이 맡습니다.
            boolean numberedOtherBus = flat.matches(".*\\d{3,5}.*")
                    && !flat.contains(TransitAlert.BUS_NUMBER);
            if (!numberedOtherBus) {
                r.appName = "__transit_bus__";
                r.launchIntent = TransitAlert.naverArrivalIntent();
                r.reply = TransitAlert.STOP_NAME + " 정류장에서 "
                        + TransitAlert.BUS_NUMBER + "번 "
                        + TransitAlert.BUS_DIRECTION
                        + " 버스 도착을 확인해 드릴게요.";
                return r;
            }
        }

        // 버스 번호만 말해도 네이버 검색을 열어 주고 음성으로 안내합니다.
        Result bus = busResult(ctx, flat, text);
        if (bus != null) return bus;

        // 피클이 찾은 누락 기능 21개 보완
        Result missing = MissingFeatures.handle(flat, text);
        if (missing != null) return missing;

        // 211~500번 생활 기능 (가벼운 연결 방식, 불법·법적 위험 항목 제외)
        Result more = MoreFeatures.handle(flat, text);
        if (more != null) return more;

        // 151~210번 생활 기능 (운세는 재미용, 금융·법률은 정보 연결만)
        Result daily = DailyFeatures.handle(flat, text);
        if (daily != null) return daily;

        // 오늘 운세·타로 한 장 맛보기. 자세한 리딩은 웹사이트·크몽·인스타로 연결합니다.
        if (flat.contains("타로") || flat.contains("운세")) {
            String[] cards = {"하얀 늑대", "붉은 판다", "하얀 백조", "황금 올빼미", "은여우",
                    "황금 사슴", "검은 표범", "하얀 토끼", "플라밍고", "공작"};
            int idx = Math.abs((int) (System.currentTimeMillis() / 86400000L)) % cards.length;
            r.appName = "타로";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.instagram.com/tonight.animaltarot"));
            r.reply = "오늘의 맛보기 카드는 " + cards[idx] + "예요. 재미로 보는 카드예요. "
                    + "자세한 리딩은 인스타그램 @tonight.animaltarot에서 볼 수 있어요.";
            return r;
        }
        if (flat.contains("인스타") && flat.contains("타로")) {
            r.appName = "인스타그램";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.instagram.com/tonight.animaltarot"));
            r.reply = "kingcarrot타로 인스타그램을 열어 드릴게요.";
            return r;
        }
        // 약·물 알림은 알람으로 연결합니다.
        if (flat.contains("약") && !flat.contains("약속")
                && (flat.contains("알림") || flat.contains("먹"))) {
            r.appName = "알람";
            r.launchIntent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
            r.reply = "약 알람을 알람 앱에서 맞춰 드릴게요.";
            return r;
        }
        if (flat.contains("물") && (flat.contains("알림") || flat.contains("마시"))) {
            r.appName = "타이머";
            r.launchIntent = new Intent(AlarmClock.ACTION_SET_TIMER)
                    .putExtra(AlarmClock.EXTRA_LENGTH, 3600)
                    .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            r.reply = "한 시간 뒤 물 마시기 타이머를 열게요.";
            return r;
        }
        // 주차 위치 기억. "주차장"만 말하면 근처 주차장 찾기로 봅니다.
        if (flat.contains("주차장") && !flat.contains("주차했")
                && !flat.contains("주차위치") && !flat.contains("주차한")) {
            r.appName = "네이버 검색";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://search.naver.com/search.naver?query="
                            + Uri.encode("근처 주차장")));
            r.reply = "근처 주차장을 네이버에서 찾아 드릴게요.";
            return r;
        }
        if (flat.contains("주차")) {
            android.content.SharedPreferences prefs =
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
            if (flat.contains("어디") || flat.contains("찾")) {
                String saved = prefs.getString("parking", "");
                r.reply = saved == null || saved.isEmpty()
                        ? "아직 주차 위치를 기억하지 못했어요. 주차했다고 말해 주세요."
                        : "주차 위치는 " + SensitiveGuard.safeEcho(saved)
                                + "예요.";
            } else if (!flat.contains("주차했") && !flat.contains("주차한")
                    && !flat.contains("여기주차")
                    && !flat.contains("주차위치기억")
                    && !flat.contains("주차기억")) {
                // "주차 요금 얼마" 같은 질문은 위치로 저장하지 않습니다.
                r.appName = "네이버 검색";
                r.launchIntent = new Intent(Intent.ACTION_VIEW,
                        Uri.parse("https://search.naver.com/search.naver?query="
                                + Uri.encode(text)));
                r.reply = "주차 정보를 네이버에서 찾아 드릴게요.";
            } else {
                String place = text.replace("주차했어", "").replace("주차", "").trim();
                if (place.isEmpty()) place = "지금 자리";
                if (place.length() > 40) place = place.substring(0, 40);
                prefs.edit().putString("parking", place).apply();
                r.reply = "주차 위치를 기억했어요: "
                        + SensitiveGuard.safeEcho(place);
            }
            return r;
        }
        // 장보기 목록: 이 기기 안에만 저장합니다.
        if (flat.contains("장보기") || flat.contains("사야")) {
            android.content.SharedPreferences prefs =
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
            String list = prefs.getString("shopping", "");
            if (list == null) list = "";
            // "장보기 목록에서 우유 빼 줘"는 목록 보기가 아니라 빼기입니다.
            boolean remove = flat.contains("빼줘") || flat.contains("빼")
                    || flat.contains("지워") || flat.contains("제거");
            if (remove) {
                String item = shoppingItem(text);
                if (item.isEmpty()) {
                    // 뺄 항목이 없으면 목록 전체를 지우지 않습니다.
                    r.reply = "장보기 목록에서 뺄 것을 말해 주세요. "
                            + "예를 들면 우유 빼 줘예요.";
                    return r;
                }
                java.util.List<String> items = new java.util.ArrayList<>();
                for (String it : list.split(", ")) {
                    if (!it.trim().isEmpty()) items.add(it.trim());
                }
                // 똑같은 항목이 있으면 그것만 뺍니다. "우유"를 빼는데
                // "우유식빵"까지 함께 지우지 않습니다. 부분 일치가
                // 여럿이면 어느 것인지 다시 물어보고 지우지 않습니다.
                boolean removed;
                if (items.contains(item)) {
                    items.remove(item);
                    removed = true;
                } else {
                    java.util.List<String> partial =
                            new java.util.ArrayList<>();
                    if (item.length() >= 2) {
                        for (String it : items) {
                            if (it.contains(item)) partial.add(it);
                        }
                    }
                    if (partial.size() > 1) {
                        r.reply = "장보기 목록에 비슷한 항목이 여럿이에요: "
                                + SensitiveGuard.safeEcho(
                                        String.join(", ", partial))
                                + ". 어느 것을 뺄지 정확히 말해 주세요.";
                        return r;
                    }
                    removed = partial.size() == 1
                            && items.remove(partial.get(0));
                }
                if (removed) {
                    prefs.edit().putString("shopping",
                            String.join(", ", items)).apply();
                    r.reply = "장보기 목록에서 뺐어요: "
                            + SensitiveGuard.safeEcho(item);
                } else {
                    r.reply = "장보기 목록에 그 항목이 없어요.";
                }
                return r;
            }
            if (flat.contains("뭐") || flat.contains("목록")) {
                r.reply = list.isEmpty() ? "장보기 목록이 비어 있어요."
                        : "장보기 목록이에요: " + SensitiveGuard.safeEcho(list);
            } else {
                String item = shoppingItem(text);
                if (item.isEmpty()) {
                    r.reply = "장보기 목록에 넣을 것을 말해 주세요. "
                            + "예를 들면 우유 사야 해요.";
                    return r;
                }
                // "우유랑 빵 사야 해"처럼 여러 개를 말하면 나눠 넣습니다.
                String[] parts = item.split("\\s*(?:랑|하고|와|과)\\s+|,\\s*");
                java.util.List<String> items = new java.util.ArrayList<>();
                for (String it : list.split(", ")) {
                    if (!it.trim().isEmpty()) items.add(it.trim());
                }
                java.util.List<String> added = new java.util.ArrayList<>();
                for (String part : parts) {
                    String one = part.trim();
                    if (one.isEmpty() || items.contains(one)
                            || added.contains(one)) continue;
                    if (one.length() > 40) one = one.substring(0, 40);
                    if (items.size() + added.size() >= 50) break;
                    added.add(one);
                }
                if (added.isEmpty()) {
                    r.reply = items.size() >= 50
                            ? "장보기 목록이 가득 찼어요. 먼저 산 것부터 빼 주세요."
                            : "이미 장보기 목록에 있어요: "
                                    + SensitiveGuard.safeEcho(item);
                    return r;
                }
                items.addAll(added);
                prefs.edit().putString("shopping",
                        String.join(", ", items)).apply();
                r.reply = "장보기 목록에 넣었어요: "
                        + SensitiveGuard.safeEcho(String.join(", ", added));
            }
            return r;
        }
        // 녹음·QR·와이파이·블루투스·배터리
        if (flat.contains("녹음")) {
            r.appName = "녹음";
            r.launchIntent = new Intent(MediaStore.Audio.Media.RECORD_SOUND_ACTION);
            r.reply = "녹음 앱을 열어 드릴게요. 시작은 직접 눌러 주세요.";
            return r;
        }
        if (flat.contains("qr") || flat.contains("큐알")) {
            r.appName = "카메라";
            r.launchIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            r.reply = "QR을 찍을 수 있게 카메라를 열어 드릴게요.";
            return r;
        }
        if (flat.contains("와이파이")) {
            r.appName = "와이파이 설정";
            r.launchIntent = new Intent(Settings.ACTION_WIFI_SETTINGS);
            r.reply = "와이파이 설정을 열어 드릴게요.";
            return r;
        }
        if (flat.contains("블루투스")) {
            r.appName = "블루투스 설정";
            r.launchIntent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
            r.reply = "블루투스 설정을 열어 드릴게요.";
            return r;
        }
        if (flat.contains("배터리")) {
            android.content.IntentFilter f =
                    new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            Intent battery = ctx.registerReceiver(null, f);
            int level = battery == null ? -1 : battery.getIntExtra("level", -1);
            int scale = battery == null ? 100 : battery.getIntExtra("scale", 100);
            int pct = level < 0 ? -1 : Math.round(level * 100f / scale);
            r.reply = pct < 0 ? "배터리를 확인하지 못했어요." : "배터리는 " + pct + "퍼센트예요.";
            return r;
        }
        // 오늘 일정 브리핑·잠자기 전
        if (flat.contains("브리핑") || flat.contains("잠자기전")
                || flat.contains("내일일정") || flat.contains("내일뭐해")
                || flat.contains("내일할일")) {
            r.appName = "캘린더";
            r.launchIntent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
            r.reply = "일정을 열어 드릴게요. 내일 날씨는 네이버에서 확인해 드릴게요.";
            return r;
        }
        // 기분 기록·위로
        if (flat.contains("기분") && (flat.contains("기록") || flat.contains("안좋") || flat.contains("슬프"))
                && !flat.contains("노래") && !flat.contains("음악")) {
            android.content.SharedPreferences prefs =
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
            prefs.edit().putString("mood_" + ((System.currentTimeMillis() + 9L * 3600000L) / 86400000L), text).apply();
            r.reply = "오늘 기분을 기록했어요. 힘든 날엔 쉬어도 돼요. 옆에 있을게요.";
            return r;
        }
        // 생일·기념일
        if (flat.contains("생일") || flat.contains("기념일")) {
            r.appName = "캘린더";
            r.launchIntent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
            r.reply = "생일과 기념일은 캘린더에서 챙길 수 있게 열어 드릴게요.";
            return r;
        }



        // 놀이·생활 알림 (퀴즈, 꿈 해몽, 이름 궁합, 영상 편집, 게임 추천, 보드게임 규칙,
        // 일본어·중국어 인사, 오늘의 단어, 달 모양, 낚시 물때는 넣지 않았습니다)
        if (flat.contains("명언")) {
            String[] quotes = {"오늘도 한 걸음이면 돼요.", "쉬는 것도 일이에요.", "작게 시작하면 오래 가요."};
            r.reply = quotes[Math.abs((int)(System.currentTimeMillis()/86400000L)) % quotes.length];
            return r;
        }
        if (flat.contains("끝말잇기")) { r.reply = "끝말잇기 시작해요. 사과! 다음은 과로 시작해요."; return r; }
        if (flat.contains("가위바위보")) {
            String[] hands = {"가위", "바위", "보"};
            r.reply = "가위바위보! 저는 " + hands[new java.util.Random().nextInt(3)] + "예요.";
            return r;
        }
        if (flat.contains("주사위")) { r.reply = "주사위는 " + (1 + new java.util.Random().nextInt(6)) + "이 나왔어요."; return r; }
        if (flat.contains("동전")) { r.reply = "동전은 " + (new java.util.Random().nextBoolean() ? "앞면" : "뒷면") + "이에요."; return r; }
        if (flat.contains("로또")) {
            java.util.TreeSet<Integer> nums = new java.util.TreeSet<>();
            java.util.Random rnd = new java.util.Random();
            while (nums.size() < 6) nums.add(1 + rnd.nextInt(45));
            r.reply = "재미로 무작위 뽑은 번호예요: " + nums + ". 예측이나 보장이 아니에요.";
            return r;
        }
        if (flat.contains("행운") || flat.contains("오늘의색")) {
            String[] colors = {"노랑", "초록", "파랑", "분홍", "주황"};
            r.reply = "오늘의 색깔은 " + colors[Math.abs((int)(System.currentTimeMillis()/86400000L)) % colors.length] + "이에요. 재미로 봐 주세요.";
            return r;
        }
        String[][] reminders = {
            {"반려동물", "반려동물 돌봄"}, {"식물", "식물 물 주기"}, {"청소", "청소"},
            {"빨래", "빨래"}, {"쓰레기", "쓰레기 버리는 날"}, {"공과금", "공과금 내는 날"},
            {"병원예약", "병원 예약"}
        };
        for (String[] rem : reminders) {
            if (flat.contains(rem[0])) {
                r.appName = "알람";
                r.launchIntent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
                r.reply = rem[1] + " 알림을 알람 앱에서 맞춰 드릴게요.";
                return r;
            }
        }
        if (flat.contains("약국") || flat.contains("병원찾")) {
            r.appName = "네이버 검색";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://search.naver.com/search.naver?query=" + Uri.encode(text)));
            r.reply = "가까운 약국과 병원을 네이버에서 찾아 드릴게요.";
            return r;
        }

        // 생활 연결 모음: 뉴스·주식·환율·맛집·택배·건강·공부·추천 등
        String[][] routes = {
            {"뉴스", "오늘 뉴스", "https://news.naver.com"},
            {"주식", "주식 가격", "https://search.naver.com/search.naver?query="},
            {"코인", "코인 가격", "https://search.naver.com/search.naver?query="},
            {"환율", "환율", "https://search.naver.com/search.naver?query=환율"},
            {"미세먼지", "미세먼지", "https://search.naver.com/search.naver?query=미세먼지"},
            {"맛집", "맛집", "https://search.naver.com/search.naver?query=맛집"},
            {"카페", "카페", "https://search.naver.com/search.naver?query=카페"},
            {"택배", "택배 조회", "https://search.naver.com/search.naver?query=택배조회"},
            {"걸음수", "걸음수", "https://search.naver.com/search.naver?query=걸음수"},
            {"수면", "수면", "https://search.naver.com/search.naver?query=수면"},
            {"숙제", "숙제 질문", "https://gemini.google.com/app"},
            {"할일", "오늘 할 일", "https://calendar.google.com"},
            {"사진글자", "사진 글자", "https://lens.google.com"},
            {"회화", "외국어 회화", "https://gemini.google.com/app"},
            {"운동루틴", "운동 루틴", "https://search.naver.com/search.naver?query=운동루틴"},
            {"레시피", "요리 레시피", "https://search.naver.com/search.naver?query=레시피"},
            {"영화추천", "영화 추천", "https://search.naver.com/search.naver?query=영화추천"},
            {"드라마추천", "드라마 추천", "https://search.naver.com/search.naver?query=드라마추천"},
            {"책추천", "책 추천", "https://search.naver.com/search.naver?query=책추천"},
            {"게임공략", "게임 공략", "https://search.naver.com/search.naver?query=게임공략"},
            {"중고가격", "중고 가격", "https://search.naver.com/search.naver?query=중고가격"},
            {"옷추천", "날씨 옷 추천", "https://search.naver.com/search.naver?query=오늘날씨옷추천"},
            {"우산", "우산 알림", "https://search.naver.com/search.naver?query=오늘비"},
            {"선물추천", "생일 선물 추천", "https://search.naver.com/search.naver?query=생일선물추천"},
            {"명상", "명상 호흡", "https://www.youtube.com/results?search_query=명상호흡"},
            {"호흡", "호흡", "https://www.youtube.com/results?search_query=호흡명상"},
        };
        for (String[] route : routes) {
            if (flat.contains(route[0])) {
                String url = route[2];
                if (url.endsWith("query=")) url += Uri.encode(text);
                r.appName = route[1];
                r.launchIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                r.reply = route[1] + objectParticle(route[1]) + " 열어 드릴게요.";
                return r;
            }
        }
        if (flat.contains("공부") || flat.contains("집중")) {
            r.appName = "타이머";
            r.launchIntent = new Intent(AlarmClock.ACTION_SET_TIMER)
                    .putExtra(AlarmClock.EXTRA_LENGTH, 25 * 60)
                    .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            r.reply = "25분 공부 타이머를 열게요.";
            return r;
        }
        if (flat.contains("스트레칭") || flat.contains("눈쉬") || flat.contains("습관")) {
            r.appName = "타이머";
            r.launchIntent = new Intent(AlarmClock.ACTION_SET_TIMER)
                    .putExtra(AlarmClock.EXTRA_LENGTH, 3600)
                    .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            r.reply = "한 시간 뒤 알림 타이머를 열게요. 물, 약, 운동도 챙겨요.";
            return r;
        }
        if (flat.contains("감정일기") || flat.contains("오늘잘한")) {
            android.content.SharedPreferences prefs =
                    ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
            prefs.edit().putString("diary_" + ((System.currentTimeMillis() + 9L * 3600000L) / 86400000L), text).apply();
            r.reply = "기록했어요. 오늘도 잘하셨어요. 제가 칭찬해 드릴게요.";
            return r;
        }
        if (flat.contains("아침인사") || flat.contains("좋은아침")) {
            r.reply = "좋은 아침이에요. 오늘 일정은 캘린더에서 확인해 드릴게요.";
            r.appName = "캘린더";
            r.launchIntent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
            return r;
        }
        if (flat.contains("큰글자") || flat.contains("어르신")) {
            r.appName = "설정";
            r.launchIntent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            r.reply = "큰 글자 모드는 접근성 설정에서 켤 수 있어요.";
            return r;
        }
        if (flat.contains("운전")) {
            r.reply = "운전 중에는 화면을 보지 마세요. 말로만 도와드릴게요.";
            return r;
        }

        // "노래 불러줘"는 딸기가 직접 노래하는 행동입니다.
        if (flat.contains("노래") && flat.contains("불러")
                && !flat.contains("틀어") && !flat.contains("찾아")) {
            r.action = "sing";
            r.reply = "랄랄라, 노래 불러 드릴게요. 같이 흥얼거려요.";
            return r;
        }
        // 기분 노래: 위로하고 음악 앱/웹 검색으로 열어 줍니다. 음원을 몰래 재생하지 않습니다.
        if ((flat.contains("노래") || flat.contains("음악"))
                && (flat.contains("틀어") || flat.contains("추천") || flat.contains("기분")
                || flat.contains("찾아") || flat.contains("들려"))) {
            String mood = flat.contains("기분안좋") || flat.contains("슬프") || flat.contains("우울")
                    ? "위로되는 잔잔한 노래" : flat.contains("신나") ? "신나는 노래" : "추천 노래";
            String comfort = mood.startsWith("위로") ? "오늘 힘드셨죠. 옆에 있을게요. " : "";
            r.appName = "유튜브뮤직";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://music.youtube.com/search?q=" + Uri.encode(mood)));
            r.reply = comfort + mood + "를 음악 앱에서 열어 드릴게요.";
            return r;
        }
        // 날짜·시간
        if (flat.contains("오늘날짜") || flat.contains("며칠") || flat.contains("몇시")
                || flat.contains("지금시간")) {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat(
                    "yyyy년 M월 d일 E요일 a h시 m분", java.util.Locale.KOREA);
            r.reply = "지금은 " + f.format(new java.util.Date()) + "이에요.";
            return r;
        }
        // 계산: "3 더하기 5" / "3+5"
        java.util.regex.Matcher cm = java.util.regex.Pattern
                .compile("(마이너스|음수)?(\\d+(?:\\.\\d+)?)(더하기|빼기|곱하기|나누기|\\+|-|x|\\*)(마이너스|음수)?(\\d+(?:\\.\\d+)?)")
                .matcher(flat);
        // 2026-12-16 같은 날짜를 뺄셈으로 읽지 않습니다.
        boolean dateLike = flat.matches(".*\\d{4}-\\d{1,2}-\\d{1,2}.*");
        if (!dateLike && cm.find()) {
            double a = Double.parseDouble(cm.group(2));
            if (cm.group(1) != null) a = -a;
            double b = Double.parseDouble(cm.group(5));
            if (cm.group(4) != null) b = -b;
            String op = cm.group(3);
            double v = op.equals("더하기") || op.equals("+") ? a + b
                    : op.equals("빼기") || op.equals("-") ? a - b
                    : op.equals("나누기") ? (b == 0 ? Double.NaN : a / b) : a * b;
            r.reply = Double.isNaN(v) ? "0으로는 나눌 수 없어요."
                    : "계산하면 " + (v == Math.floor(v) ? String.valueOf((long) v) : String.valueOf(v)) + "이에요.";
            return r;
        }
        // 생활 기능은 위쪽에서 먼저 봤습니다(가로채임 방지).
        // 번역은 파파고/구글 번역 웹으로 연결합니다.
        if (flat.contains("번역")) {
            String q = text.replace("번역해줘", "").replace("번역", "").trim();
            r.appName = "번역";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://papago.naver.com/?sk=auto&tk=en&st=" + Uri.encode(q)));
            r.reply = "번역 화면을 열어 드릴게요.";
            return r;
        }
        // 교통 알림 켜기·끄기: 평일 06:35 버스, 평일 06:55 지하철, 일요일 12:20 버스.
        // 토요일은 쉬고, 실시간 분은 지어내지 않습니다.
        if (flat.contains("교통알림")) {
            boolean off = flat.contains("꺼") || flat.contains("끄") || flat.contains("중지");
            TransitAlert.setAlertOn(ctx, !off);
            r.reply = off ? "교통 알림을 껐어요."
                    : "교통 알림을 켰어요. 평일 아침 6시 35분에 5627번 버스, "
                    + "6시 55분에 구로디지털단지역 잠실 방향 지하철, "
                    + "일요일 낮 12시 20분에 버스를 알려 드릴게요. 토요일은 쉬어요.";
            return r;
        }
        // 손전등은 설정으로 보내지 않고 실제로 켜고 끕니다.
        if (flat.contains("손전등")) {
            // "손전등 켜져 있어?"는 상태 질문이라 켜고 끄지 않습니다.
            if (flat.contains("켜져") || flat.contains("꺼져")
                    || flat.contains("켜졌") || flat.contains("꺼졌")) {
                r.reply = "손전등 상태는 바꾸지 않았어요. "
                        + "빠른 설정창에서 확인해 주세요. 켜고 끄는 건 말해 주세요.";
                return r;
            }
            boolean off = flat.contains("꺼") || flat.contains("끄");
            boolean ok = setTorch(ctx, !off);
            r.reply = ok ? (off ? "손전등을 껐어요." : "손전등을 켰어요.")
                    : "이 기기에서는 손전등을 켜지 못했어요. 빠른 설정창에서 켜 주세요.";
            return r;
        }
        if (flat.contains("메모")) {
            r.appName = "메모";
            r.launchIntent = new Intent(Intent.ACTION_MAIN).addCategory("android.intent.category.APP_NOTES");
            r.reply = "메모를 열어 드릴게요.";
            return r;
        }
        if (flat.contains("일정") || flat.contains("캘린더")) {
            r.appName = "캘린더";
            r.launchIntent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
            r.reply = "일정을 열어 드릴게요.";
            return r;
        }

        // "카카오톡 검색해 줘"처럼 앱 이름에 검색이 붙으면 네이버 검색 창을 띄우지 않고
        // 그 앱을 바로 엽니다. 불필요한 창이 뜨지 않게 하기 위해서입니다.
        if (flat.contains("검색")) {
            String searchFlat = flat.replace("토스트", "")
                    .replace("지도자", "").replace("지도력", "");
            for (Map.Entry<String, String> e : KNOWN.entrySet()) {
                if (searchFlat.contains(e.getKey())) {
                    return openPackage(ctx, displayName(e.getKey()), e.getValue());
                }
            }
        }

        // 버스·위치·검색은 네이버, 일반 질문·대화는 제미나이, 구글/크롬 검색은 구글로 연결합니다.
        if (isSearchCommand(flat) || isQuestion(flat)) {
            String query = searchQuery(ctx, text, flat);
            boolean busOrPlace = flat.matches(".*\\d{3,5}.*") || flat.contains("버스")
                    || flat.contains("위치") || flat.contains("어디") || flat.contains("길")
                    || flat.contains("날씨") || flat.contains("네이버");
            boolean google = flat.contains("구글") || flat.contains("크롬");
            boolean gemini = flat.contains("제미나이") || flat.contains("제미니")
                    || flat.contains("ai한테") || flat.contains("ai에게")
                    || (!busOrPlace && !google && isQuestion(flat));
            if (gemini && !busOrPlace) {
                r.appName = "제미나이";
                // 제미나이 앱이 있으면 앱으로, 없으면 웹으로 엽니다. API 키는 쓰지 않습니다.
                Intent app = null;
                try {
                    app = ctx.getPackageManager()
                            .getLaunchIntentForPackage("com.google.android.apps.bard");
                } catch (Exception ignored) { }
                if (app != null) {
                    r.launchIntent = app;
                } else {
                    r.launchIntent = new Intent(Intent.ACTION_VIEW,
                            Uri.parse("https://gemini.google.com/app"));
                }
                r.reply = "제미나이에게 물어볼게요. 질문을 붙여 넣어 주세요: “"
                        + SensitiveGuard.safeEcho(query) + "”";
                return r;
            }
            if (google) {
                r.appName = "구글 검색";
                r.launchIntent = new Intent(Intent.ACTION_VIEW,
                        Uri.parse("https://www.google.com/search?q=" + Uri.encode(query)));
                r.reply = "구글에서 “" + SensitiveGuard.safeEcho(query)
                        + "” 검색해 드릴게요.";
                return r;
            }
            r.appName = "네이버 검색";
            r.launchIntent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://search.naver.com/search.naver?query="
                            + Uri.encode(query)));
            r.launchIntent.setPackage("com.nhn.android.search");
            r.reply = "네이버에서 “" + SensitiveGuard.safeEcho(query)
                        + "” 검색해 드릴게요.";
            return r;
        }

        boolean wantsOpen = flat.contains("열어") || flat.contains("켜") || flat.contains("실행")
                || flat.contains("가줘") || flat.contains("보여줘") || flat.contains("틀어");

        // 자주 쓰는 앱 먼저 찾기.
        // 앱 이름만 말해도 열고, "카카오톡에서 메시지 왔어"처럼 이야기만 하면 열지 않습니다.
        // "토스트", "지도자"처럼 다른 낱말 속 조각으로는 앱을 열지 않습니다.
        String knownFlat = flat.replace("토스트", "").replace("지도자", "")
                .replace("지도력", "");
        for (Map.Entry<String, String> e : KNOWN.entrySet()) {
            if (knownFlat.contains(e.getKey())
                    && (wantsOpen || flat.length() <= e.getKey().length() + 4)) {
                return openPackage(ctx, displayName(e.getKey()), e.getValue());
            }
        }
        if (flat.contains("설정") && (wantsOpen || flat.length() <= 6)) {
            r.appName = "설정";
            r.launchIntent = new Intent(Settings.ACTION_SETTINGS);
            r.reply = "설정을 열어 드릴게요.";
            return r;
        }
        if (flat.contains("카메라") && (wantsOpen || flat.contains("찍") || flat.length() <= 7)) {
            r.appName = "카메라";
            r.launchIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            r.reply = "카메라를 열어 드릴게요.";
            return r;
        }
        if ((flat.contains("갤러리") || flat.contains("사진"))
                && (wantsOpen || flat.length() <= 7)) {
            r.appName = "갤러리";
            r.launchIntent = new Intent(Intent.ACTION_VIEW);
            r.launchIntent.setType("image/*");
            r.reply = "사진을 열어 드릴게요.";
            return r;
        }
        // "전화번호"라는 말만으로는 전화 앱을 열지 않습니다.
        if (flat.contains("전화") && !flat.contains("전화번호")
                && (wantsOpen || flat.contains("걸어") || flat.length() <= 6)) {
            r.appName = "전화";
            r.launchIntent = new Intent(Intent.ACTION_DIAL);
            r.reply = "전화를 열어 드릴게요. 거는 건 확인하고 눌러 주세요.";
            return r;
        }

        // 설치된 앱 이름으로 찾기. 이름이 똑같은 앱을 먼저 찾습니다.
        String wanted = flat.replace("열어줘", "").replace("열어", "").replace("켜줘", "")
                .replace("켜", "").replace("실행해줘", "").replace("보여줘", "")
                .replace("가줘", "").replace("좀", "").replace("딸기야", "")
                .replace("동치미야", "").replace("딸기", "")
                .replace(NameStore.name(ctx).replace(" ", "") + "야", "")
                .replace(NameStore.name(ctx).replace(" ", "") + "아", "")
                .replace(NameStore.name(ctx).replace(" ", ""), "");
        if (!wanted.isEmpty()) {
            PackageManager pm = ctx.getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> apps;
            try {
                apps = pm.queryIntentActivities(main, 0);
            } catch (Exception e) {
                apps = null;
            }
            if (apps != null) {
                for (ResolveInfo info : apps) {
                    if (ctx.getPackageName().equals(info.activityInfo.packageName)) continue;
                    String label = info.loadLabel(pm).toString().replace(" ", "")
                            .toLowerCase(java.util.Locale.US);
                    if (label.equals(wanted)) {
                        return openPackage(ctx, info.loadLabel(pm).toString(),
                                info.activityInfo.packageName);
                    }
                }
                if (wantsOpen) {
                    // 부분 일치는 가장 짧게 맞는 앱을 고릅니다.
                    // "카카오"를 말했는데 목록 순서 때문에 엉뚱한
                    // 카카오 계열 앱이 먼저 열리지 않게 하기 위해서입니다.
                    ResolveInfo bestApp = null;
                    int bestDiff = Integer.MAX_VALUE;
                    for (ResolveInfo info : apps) {
                        if (ctx.getPackageName().equals(info.activityInfo.packageName)) continue;
                        String label = info.loadLabel(pm).toString().replace(" ", "")
                                .toLowerCase(java.util.Locale.US);
                        if (label.length() >= 2 && wanted.length() >= 3
                                && (label.contains(wanted) || wanted.contains(label))) {
                            int diff = Math.abs(label.length() - wanted.length());
                            if (!label.startsWith(wanted)) diff += 10;
                            if (diff < bestDiff) {
                                bestDiff = diff;
                                bestApp = info;
                            }
                        }
                    }
                    if (bestApp != null) {
                        return openPackage(ctx,
                                bestApp.loadLabel(pm).toString(),
                                bestApp.activityInfo.packageName);
                    }
                }
            }
            if (wantsOpen) {
                if (ChatTapService.isFinanceName(flat)) {
                    r.reply = "어느 금융 앱인지 이름을 정확히 말해 주세요. "
                            + "열어만 드리고, 잔고와 거래 정보는 읽거나 말하지 않아요.";
                } else {
                    r.reply = "그 앱을 찾지 못했어요. 앱 이름을 다시 말해 주세요.";
                }
                return r;
            }
        }

        if (flat.equals("동치미야") || flat.equals("동치미")
                || flat.equals("동치야") || flat.equals("동치미아") || flat.equals("동치아") || flat.equals("몽글아") || flat.equals("몽글이야")
                || flat.equals("몽글이") || flat.equals("몽글")
                || flat.equals(NameStore.name(ctx).replace(" ", "") + "야")
                || flat.equals(NameStore.name(ctx).replace(" ", "") + "아")) {
            r.reply = "네, 여기 있어요. 무엇을 열어 드릴까요?";
            return r;
        }
        if (flat.contains("안녕")) {
            r.reply = "안녕하세요. 저는 " + NameStore.name(ctx)
                    + copula(NameStore.name(ctx)) + ".";
            return r;
        }
        if (flat.contains("이름")) {
            r.reply = "제 이름은 " + NameStore.name(ctx)
                    + copula(NameStore.name(ctx)) + ". 동치미 앱에 살아요.";
            return r;
        }
        if (flat.contains("고마워") || flat.contains("감사")) {
            r.reply = "천만에요. 또 불러 주세요.";
            return r;
        }

        r.reply = "들었어요. “카카오톡 열어 줘”처럼 말해 주세요.";
        return r;
    }


    /**
     * 무파·딸기·루나 공통 생활 기능입니다. 쓰이는 곳에 맞게 필요한
     * 기능만 열고, 교통 안내는 동치미 앱 전용으로 따로 둡니다.
     * 단위 변환, 디데이 계산, 물·운동 습관 체크, 오늘 기록 돌아보기,
     * 할인 계산, 날짜 더하기·요일, 요리 계량 변환, 시간 더하기,
     * 오늘 한 줄 할 일 기기 안 기록. 500개 상한 안의 기존 기능
     * 범주 안에서 동작하고, 제외 항목은 넣지 않습니다.
     */
    private static Result lifeFeature(Context ctx, String flat, String text) {
        // 단위 변환: 실시간 값이 필요한 환율은 지어내지 않고 검색이 맡습니다.
        java.util.regex.Matcher um = java.util.regex.Pattern
                .compile("(\\d+(?:\\.\\d+)?)(킬로미터|키로미터|km|마일|킬로그램|kg|파운드|센티미터|cm|인치|섭씨|화씨|평|제곱미터|리터|그램|미터)")
                .matcher(flat);
        // "섭씨 25도 화씨로 바꿔 줘", "영하 5도 섭씨 화씨로"도 읽습니다.
        // "영하 5도 화씨로 바꿔 줘", "77도 섭씨로 바꿔 줘"처럼 한쪽
        // 이름만 말해도 목표 단위 기준으로 읽습니다.
        boolean tempAsk = (flat.contains("섭씨") && flat.contains("화씨"))
                || (flat.contains("화씨로") && flat.contains("도"))
                || (flat.contains("섭씨로") && flat.contains("도"));
        if (tempAsk) {
            java.util.regex.Matcher temp = java.util.regex.Pattern
                    .compile("(영하)?(\\d+(?:\\.\\d+)?)도").matcher(flat);
            if (temp.find()) {
                double v = Double.parseDouble(temp.group(2));
                if (temp.group(1) != null) v = -v;
                boolean toF = flat.contains("화씨로")
                        || flat.indexOf("화씨") > flat.indexOf("섭씨");
                Result r = new Result();
                r.reply = toF
                        ? "섭씨 " + round2(v) + "도는 화씨 "
                                + round2(v * 9 / 5 + 32) + "도예요."
                        : "화씨 " + round2(v) + "도는 섭씨 "
                                + round2((v - 32) * 5 / 9) + "도예요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 넓이·둘레·속도·합계처럼 뒤 분기가 맡는 말은 단위 변환이
        // 먼저 가로채지 않습니다. "시속 60킬로미터 초속 몇 미터"를
        // 60000미터로, "넓이 몇 평"을 센티미터로 답하면 안 됩니다.
        boolean unitGuarded = flat.contains("넓이") || flat.contains("둘레")
                || flat.contains("면적") || flat.contains("시속")
                || flat.contains("초속") || flat.contains("합계")
                || flat.contains("총합") || flat.contains("평균")
                || flat.contains("가장큰") || flat.contains("가장작은")
                || flat.contains("반지름") || flat.contains("지름")
                || flat.contains("삼각형") || flat.contains("부피")
                || flat.contains("연비") || flat.contains("비율")
                || flat.contains("제곱") || flat.contains("세제곱")
                || flat.contains("할인율") || flat.contains("빗변")
                || flat.contains("사다리꼴") || flat.contains("원기둥")
                || flat.contains("원뿔") || flat.contains("피타고라스")
                || flat.contains("삼각비") || flat.contains("확률")
                || flat.contains("농도") || flat.contains("헤론")
                || flat.contains("외각") || flat.contains("작업시간")
                || flat.contains("세변") || flat.contains("이차방정식")
                || flat.contains("비례식") || flat.contains("평균속력")
                || flat.contains("닮음비") || flat.contains("두점거리")
                || flat.contains("판별식") || flat.contains("벡터")
                || flat.contains("행렬식") || flat.contains("무게중심")
                || flat.contains("내분점") || flat.contains("원방정식")
                || flat.contains("복소수곱") || flat.contains("포물선")
                || flat.contains("외분점") || flat.contains("복소수나눗셈")
                || flat.contains("복소수크기") || flat.contains("복소수차")
                || flat.contains("행렬곱");
        if (um.find() && !unitGuarded && (flat.contains("바꿔")
                || flat.contains("변환") || flat.contains("얼마")
                || flat.contains("몇"))
                && !flat.contains("걸려") && !flat.contains("걸리")) {
            double v = Double.parseDouble(um.group(1));
            String unit = um.group(2);
            String out = null;
            // 묻는 목표 단위가 있으면 그 단위로 답합니다.
            // "10킬로미터 몇 미터"에 마일로 답하지 않습니다.
            String afterUnit = flat.substring(um.end());
            if ((unit.equals("킬로미터") || unit.equals("키로미터")
                    || unit.equals("km")) && afterUnit.contains("미터")
                    && !afterUnit.contains("킬로미터")) {
                out = v + "킬로미터는 " + round2(v * 1000) + "미터예요.";
            } else if ((unit.equals("센티미터") || unit.equals("cm"))
                    && afterUnit.contains("미터")
                    && !afterUnit.contains("센티미터")) {
                out = v + "센티미터는 " + round2(v / 100) + "미터예요.";
            } else if ((unit.equals("킬로그램") || unit.equals("kg"))
                    && afterUnit.contains("그램")
                    && !afterUnit.contains("킬로그램")) {
                out = v + "킬로그램은 " + round2(v * 1000) + "그램이에요.";
            } else if (unit.equals("리터") && afterUnit.contains("컵")) {
                out = v + "리터는 약 " + round2(v * 1000 / 200)
                        + "컵이에요. 계량컵 1컵은 200밀리리터 기준이에요.";
            } else if (unit.equals("그램") && afterUnit.contains("킬로그램")) {
                out = v + "그램은 " + round2(v / 1000) + "킬로그램이에요.";
            }
            else if (unit.equals("킬로미터") || unit.equals("키로미터")
                    || unit.equals("km")) {
                out = v + "킬로미터는 약 " + round2(v * 0.621371) + "마일이에요.";
            } else if (unit.equals("마일")) {
                out = v + "마일은 약 " + round2(v * 1.60934) + "킬로미터예요.";
            } else if (unit.equals("킬로그램") || unit.equals("kg")) {
                out = v + "킬로그램은 약 " + round2(v * 2.20462) + "파운드예요.";
            } else if (unit.equals("파운드")) {
                out = v + "파운드는 약 " + round2(v * 0.453592) + "킬로그램이에요.";
            } else if (unit.equals("센티미터") || unit.equals("cm")) {
                out = v + "센티미터는 약 " + round2(v / 2.54) + "인치예요.";
            } else if (unit.equals("인치")) {
                out = v + "인치는 약 " + round2(v * 2.54) + "센티미터예요.";
            } else if (unit.equals("섭씨")) {
                out = "섭씨 " + v + "도는 화씨 " + round2(v * 9 / 5 + 32) + "도예요.";
            } else if (unit.equals("화씨")) {
                out = "화씨 " + v + "도는 섭씨 " + round2((v - 32) * 5 / 9) + "도예요.";
            } else if (unit.equals("평")) {
                out = v + "평은 약 " + round2(v * 3.30579) + "제곱미터예요.";
            } else if (unit.equals("제곱미터")) {
                out = v + "제곱미터는 약 " + round2(v / 3.30579) + "평이에요.";
            } else if (unit.equals("리터")) {
                out = v + "리터는 " + round2(v * 1000) + "밀리리터예요.";
            } else if (unit.equals("그램")) {
                out = v + "그램은 " + round2(v / 1000) + "킬로그램이에요.";
            } else if (unit.equals("미터")) {
                out = v + "미터는 " + round2(v * 100) + "센티미터, "
                        + round2(v / 1000) + "킬로미터예요.";
            }
            if (out != null) {
                Result r = new Result();
                r.reply = out;
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        {
            java.util.regex.Matcher ml = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)밀리리터").matcher(flat);
            if (ml.find() && flat.contains("리터") && !flat.contains("컵")
                    && (flat.contains("몇") || flat.contains("바꿔")
                        || flat.contains("변환"))) {
                double v = Double.parseDouble(ml.group(1));
                Result r = new Result();
                r.reply = round2(v) + "밀리리터는 " + round2(v / 1000)
                        + "리터예요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 디데이: "12월 25일 며칠 남았어"처럼 날짜를 말하면 계산합니다.
        java.util.regex.Matcher dm = java.util.regex.Pattern
                .compile("(\\d{1,2})월(\\d{1,2})일").matcher(flat);
        boolean christmas = flat.contains("크리스마스")
                || flat.contains("성탄절");
        if ((dm.find() || christmas) && (flat.contains("며칠")
                || flat.contains("디데이")
                || flat.contains("남았") || flat.contains("까지"))) {
            int month = christmas && dm.groupCount() >= 0
                    && !flat.matches(".*\\d{1,2}월\\d{1,2}일.*")
                    ? 12 : Integer.parseInt(dm.group(1));
            int day = month == 12 && christmas
                    && !flat.matches(".*\\d{1,2}월\\d{1,2}일.*")
                    ? 25 : Integer.parseInt(dm.group(2));
            if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
                java.util.Calendar now = java.util.Calendar.getInstance();
                java.util.Calendar target = java.util.Calendar.getInstance();
                // 2월 30일처럼 없는 날짜를 다음 달로 넘겨 세지 않습니다.
                target.setLenient(false);
                target.set(java.util.Calendar.MONTH, month - 1);
                target.set(java.util.Calendar.DAY_OF_MONTH, day);
                target.set(java.util.Calendar.HOUR_OF_DAY, 0);
                target.set(java.util.Calendar.MINUTE, 0);
                target.set(java.util.Calendar.SECOND, 0);
                target.set(java.util.Calendar.MILLISECOND, 0);
                java.util.Calendar today = (java.util.Calendar) now.clone();
                today.set(java.util.Calendar.HOUR_OF_DAY, 0);
                today.set(java.util.Calendar.MINUTE, 0);
                today.set(java.util.Calendar.SECOND, 0);
                today.set(java.util.Calendar.MILLISECOND, 0);
                long days;
                try {
                    if (target.before(today)) {
                        target.add(java.util.Calendar.YEAR, 1);
                    }
                    days = (target.getTimeInMillis()
                            - today.getTimeInMillis()) / 86400000L;
                } catch (IllegalArgumentException e) {
                    Result bad = new Result();
                    bad.reply = month + "월 " + day
                            + "일은 없는 날짜예요. 날짜를 다시 말해 주세요.";
                    bad.mode = FeatureCatalog.VOICE;
                    return bad;
                }
                Result r = new Result();
                r.reply = days == 0
                        ? month + "월 " + day + "일은 오늘이에요."
                        : month + "월 " + day + "일까지 " + days + "일 남았어요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 할인 계산: 계산만 하고 결제·주문은 실행하지 않습니다.
        // "2만5천원", 숫자 없는 "만원"도 금액으로 읽습니다.
        {
            java.util.regex.Matcher pct = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(퍼센트|프로|%)할인")
                    .matcher(flat);
            java.util.List<Long> wonList = wonAmounts(flat);
            double price = wonList.isEmpty() ? -1 : wonList.get(0);
            double percent = -1;
            if (pct.find()) percent = Double.parseDouble(pct.group(1));
            // 결제·주문·송금 문구와 섞이면 계산으로 우회하지 않습니다.
            boolean riskyWord = flat.contains("결제") || flat.contains("주문")
                    || flat.contains("송금") || flat.contains("매수")
                    || flat.contains("매도");
            if (!riskyWord && price > 0 && percent >= 0 && percent <= 100) {
                long pay = Math.round(price * (100 - percent) / 100.0);
                long off = Math.round(price) - pay;
                Result r = new Result();
                r.reply = Math.round(price) + "원에서 " + round2(percent)
                        + "퍼센트 할인하면 " + off + "원 빠져서 "
                        + pay + "원이에요. 계산만 해 드렸어요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            if (!riskyWord && price > 0 && percent > 100) {
                Result r = new Result();
                r.reply = "할인은 100퍼센트까지만 계산할 수 있어요. "
                        + "퍼센트를 다시 말해 주세요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            // 퍼센트 계산: "200의 10퍼센트 얼마"도 계산만 합니다.
            java.util.regex.Matcher pctOf = java.util.regex.Pattern
                    .compile("의(\\d+(?:\\.\\d+)?)(퍼센트|프로|%)")
                    .matcher(flat);
            if (!riskyWord && pctOf.find()
                    && (flat.contains("얼마") || flat.contains("몇"))) {
                // "만원의 10퍼센트", "3천5백원의 10퍼센트"도 읽습니다.
                String before = flat.substring(0, pctOf.start());
                java.util.List<Long> bases = wonAmounts(before);
                double base = -1;
                if (!bases.isEmpty()) {
                    base = bases.get(bases.size() - 1);
                } else {
                    java.util.regex.Matcher plain = java.util.regex.Pattern
                            .compile("(\\d+(?:\\.\\d+)?)$").matcher(before);
                    if (plain.find()) base = Double.parseDouble(plain.group(1));
                }
                double pc = Double.parseDouble(pctOf.group(1));
                if (base > 0 && pc >= 0 && pc <= 1000) {
                    Result r = new Result();
                    r.reply = round2(base) + "의 " + round2(pc)
                            + "퍼센트는 " + round2(base * pc / 100.0)
                            + "이에요. 계산만 해 드렸어요.";
                    r.mode = FeatureCatalog.VOICE;
                    return r;
                }
            }
        }
        // 날짜 더하기·요일: "오늘부터 30일 뒤 날짜", "100일 뒤 무슨 요일"
        {
            java.util.regex.Matcher add = java.util.regex.Pattern
                    .compile("(\\d{1,4})일(뒤|후|전|이전)").matcher(flat);
            if (add.find() && (flat.contains("날짜") || flat.contains("요일")
                    || flat.contains("며칠") || flat.contains("무슨"))) {
                int days = Integer.parseInt(add.group(1));
                boolean past = add.group(2).equals("전")
                        || add.group(2).equals("이전");
                if (days <= 3650) {
                    java.util.Calendar target =
                            java.util.Calendar.getInstance();
                    target.add(java.util.Calendar.DAY_OF_YEAR,
                            past ? -days : days);
                    java.text.SimpleDateFormat f =
                            new java.text.SimpleDateFormat(
                                    "yyyy년 M월 d일 E요일",
                                    java.util.Locale.KOREA);
                    Result r = new Result();
                    r.reply = days + (past ? "일 전은 " : "일 뒤는 ")
                            + f.format(target.getTime()) + "이에요.";
                    r.mode = FeatureCatalog.VOICE;
                    return r;
                }
            }
        }
        // 요리 계량 변환: 한국 계량컵 1컵=200밀리리터 기준입니다.
        {
            java.util.regex.Matcher cook = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(컵|큰술|작은술|테이블스푼|티스푼)")
                    .matcher(flat);
            if (cook.find() && (flat.contains("밀리리터") || flat.contains("ml")
                    || flat.contains("바꿔") || flat.contains("변환"))) {
                double v = Double.parseDouble(cook.group(1));
                String unit = cook.group(2);
                double ml = unit.equals("컵") ? v * 200
                        : unit.equals("큰술") || unit.equals("테이블스푼")
                        ? v * 15 : v * 5;
                Result r = new Result();
                r.reply = round2(v) + unit + "은 약 " + round2(ml)
                        + "밀리리터예요. 계량컵 1컵은 200밀리리터 기준이에요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            // "한 컵 몇 밀리리터", "두 컵", "큰술 한 개"도 읽습니다.
            String[][] koreanCook = {
                {"한컵", "컵", "1"}, {"두컵", "컵", "2"}, {"세컵", "컵", "3"},
                {"네컵", "컵", "4"}, {"다섯컵", "컵", "5"},
                {"큰술한개", "큰술", "1"}, {"큰술두개", "큰술", "2"},
                {"작은술한개", "작은술", "1"}, {"작은술두개", "작은술", "2"}};
            for (String[] kc : koreanCook) {
                if (flat.contains(kc[0]) && (flat.contains("밀리리터")
                        || flat.contains("ml") || flat.contains("몇"))) {
                    double v = Double.parseDouble(kc[2]);
                    double ml = kc[1].equals("컵") ? v * 200
                            : kc[1].equals("큰술") ? v * 15 : v * 5;
                    Result r = new Result();
                    r.reply = kc[0] + "은 약 " + round2(ml)
                            + "밀리리터예요. 계량컵 1컵은 200밀리리터 기준이에요.";
                    r.mode = FeatureCatalog.VOICE;
                    return r;
                }
            }
            if (flat.contains("반컵") && (flat.contains("밀리리터")
                    || flat.contains("ml") || flat.contains("몇"))) {
                Result r = new Result();
                r.reply = "반 컵은 약 100밀리리터예요. "
                        + "계량컵 1컵은 200밀리리터 기준이에요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            java.util.regex.Matcher spoon = java.util.regex.Pattern
                    .compile("(큰술|작은술|테이블스푼|티스푼)(\\d+(?:\\.\\d+)?)개?")
                    .matcher(flat);
            if (spoon.find() && (flat.contains("밀리리터")
                    || flat.contains("ml") || flat.contains("몇"))) {
                double v = Double.parseDouble(spoon.group(2));
                double ml = spoon.group(1).equals("큰술")
                        || spoon.group(1).equals("테이블스푼")
                        ? v * 15 : v * 5;
                Result r = new Result();
                r.reply = spoon.group(1) + " " + round2(v) + "개는 약 "
                        + round2(ml) + "밀리리터예요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            java.util.regex.Matcher cook2 = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)밀리리터").matcher(flat);
            if (cook2.find() && (flat.contains("컵")
                    || flat.contains("큰술") || flat.contains("작은술"))) {
                double v = Double.parseDouble(cook2.group(1));
                Result r = new Result();
                if (flat.contains("큰술")) {
                    r.reply = round2(v) + "밀리리터는 약 " + round2(v / 15)
                            + "큰술이에요. 큰술 1개는 15밀리리터 기준이에요.";
                } else if (flat.contains("작은술")) {
                    r.reply = round2(v) + "밀리리터는 약 " + round2(v / 5)
                            + "작은술이에요. 작은술 1개는 5밀리리터 기준이에요.";
                } else {
                    r.reply = round2(v) + "밀리리터는 약 " + round2(v / 200)
                            + "컵이에요. 계량컵 1컵은 200밀리리터 기준이에요.";
                }
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 시간 더하기: "1시간 30분 뒤 몇 시야", "30분 전 몇 시였어"
        {
            java.util.regex.Matcher after = java.util.regex.Pattern
                    .compile("(?:(\\d{1,2})시간)?(?:(\\d{1,3})분)?(뒤|후|전)")
                    .matcher(flat);
            boolean found = false;
            int minutes = 0;
            boolean past = false;
            while (after.find()) {
                if (after.group(1) == null && after.group(2) == null) {
                    continue;
                }
                minutes = (after.group(1) == null ? 0
                        : Integer.parseInt(after.group(1)) * 60)
                        + (after.group(2) == null ? 0
                        : Integer.parseInt(after.group(2)));
                past = after.group(3).equals("전");
                found = true;
                break;
            }
            // "2시간 반 뒤", "한 시간 반 뒤", "반 시간 뒤"의 반 시간도 더합니다.
            java.util.regex.Matcher halfHour = java.util.regex.Pattern
                    .compile("(\\d{1,2})시간반(뒤|후|전)").matcher(flat);
            if (!found && halfHour.find()) {
                minutes = Integer.parseInt(halfHour.group(1)) * 60 + 30;
                past = halfHour.group(2).equals("전");
                found = true;
            }
            if (!found && (flat.contains("한시간반뒤")
                    || flat.contains("한시간반후"))) {
                minutes = 90;
                found = true;
            }
            if (!found && (flat.contains("반시간뒤")
                    || flat.contains("반시간후"))) {
                minutes = 30;
                found = true;
            }
            if (!found && (flat.contains("한시간뒤")
                    || flat.contains("한시간후"))) {
                minutes = 60;
                found = true;
            }
            if (!found && (flat.contains("한시간전"))) {
                minutes = 60;
                past = true;
                found = true;
            }
            // "두 시간 뒤 몇 시야", "세 시간 전 몇 시였어"도 읽습니다.
            if (!found) {
                String[][] koreanHours = {{"두시간", "2"}, {"세시간", "3"},
                        {"네시간", "4"}, {"다섯시간", "5"}, {"여섯시간", "6"},
                        {"일곱시간", "7"}, {"여덟시간", "8"}, {"아홉시간", "9"},
                        {"열시간", "10"}};
                for (String[] kh : koreanHours) {
                    if (flat.contains(kh[0] + "뒤")
                            || flat.contains(kh[0] + "후")
                            || flat.contains(kh[0] + "전")) {
                        minutes = Integer.parseInt(kh[1]) * 60;
                        past = flat.contains(kh[0] + "전");
                        found = true;
                        break;
                    }
                }
            }
            if (found && (flat.contains("몇시")
                    || flat.contains("시간이야"))) {
                if (minutes > 0 && minutes <= 1440) {
                    java.util.Calendar target =
                            java.util.Calendar.getInstance();
                    target.add(java.util.Calendar.MINUTE,
                            past ? -minutes : minutes);
                    java.text.SimpleDateFormat f =
                            new java.text.SimpleDateFormat(
                                    "a h시 m분", java.util.Locale.KOREA);
                    Result r = new Result();
                    r.reply = minutes + (past ? "분 전은 " : "분 뒤는 ")
                            + f.format(target.getTime()) + "이에요.";
                    r.mode = FeatureCatalog.VOICE;
                    return r;
                }
            }
        }
        // 오늘 한 줄 할 일: 이 기기 안에만 한 줄로 적어 둡니다.
        if (flat.contains("한줄할일")) {
            String key = "today_todo_"
                    + ((System.currentTimeMillis() + 9L * 3600000L) / 86400000L);
            android.content.SharedPreferences todoPrefs =
                    ctx.getSharedPreferences("dongchimi_pet",
                            Context.MODE_PRIVATE);
            if (flat.contains("지워") || flat.contains("삭제")
                    || flat.contains("없애")) {
                todoPrefs.edit().remove(key).apply();
                Result r = new Result();
                r.reply = "오늘 한 줄 할 일을 지웠어요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            if (flat.contains("보여") || flat.contains("뭐")
                    || flat.contains("알려")) {
                String saved = todoPrefs.getString(key, "");
                Result r = new Result();
                r.reply = saved == null || saved.isEmpty()
                        ? "오늘 한 줄 할 일이 아직 없어요. "
                                + "오늘 한 줄 할 일로 적을 것을 말해 주세요."
                        : "오늘 한 줄 할 일이에요. "
                                + SensitiveGuard.safeEcho(saved);
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            String todo = (text == null ? "" : text)
                    .replace("오늘 한 줄 할 일로", "")
                    .replace("한 줄 할 일로", "")
                    .replace("오늘 한 줄 할 일", "")
                    .replace("한 줄 할 일", "")
                    .replace("적어 줘", "").replace("적어줘", "")
                    .replace("기록해 줘", "").replace("기록해줘", "")
                    .replace("저장해 줘", "").replace("저장해줘", "")
                    .trim();
            while (todo.endsWith(".") || todo.endsWith("!")) {
                todo = todo.substring(0, todo.length() - 1).trim();
            }
            Result r = new Result();
            if (todo.isEmpty()) {
                r.reply = "오늘 한 줄 할 일로 적을 것을 말해 주세요.";
            } else {
                if (todo.length() > 80) todo = todo.substring(0, 80);
                todoPrefs.edit().putString(key, todo).apply();
                r.reply = "오늘 한 줄 할 일로 적었어요. "
                        + SensitiveGuard.safeEcho(todo)
                        + " 이 기기 안에만 적어 뒀어요.";
            }
            r.mode = FeatureCatalog.VOICE;
            return r;
        }
        // 습관 체크: 물·운동을 했는지 이 기기 안에만 세어 둡니다.
        String todayKey = String.valueOf(
                (System.currentTimeMillis() + 9L * 3600000L) / 86400000L);
        android.content.SharedPreferences prefs =
                ctx.getSharedPreferences("dongchimi_pet", Context.MODE_PRIVATE);
        // "물 안 마셨어", "운동 못 했어"는 했다고 기록하지 않습니다.
        boolean waterNegated = flat.matches(".*물(안|못).{0,4}마셨.*")
                || flat.contains("물안마셨어") || flat.contains("물못마셨어");
        boolean exerciseNegated = flat.matches(".*운동(안|못).{0,6}했.*")
                || flat.contains("운동안했어") || flat.contains("운동못했어");
        boolean negatedHabit = waterNegated || exerciseNegated;
        boolean positiveHabit = (!waterNegated
                && flat.matches(".*물.{0,6}마셨.*"))
                || (!exerciseNegated
                && (flat.matches(".*운동.{0,8}했.*")
                || flat.contains("운동다녀왔")));
        if (negatedHabit && !positiveHabit) {
            Result r = new Result();
            r.featureNo = 29;
            r.mode = FeatureCatalog.VOICE;
            r.reply = "괜찮아요. 기록하지 않았어요. "
                    + "지금 물 한 잔 마시거나 가볍게 움직여도 좋아요.";
            return r;
        }
        boolean drankWater = !waterNegated
                && (flat.matches(".*물.{0,6}마셨.*")
                || flat.contains("물마셨어"));
        boolean didExercise = !exerciseNegated
                && (flat.matches(".*운동.{0,8}했.*")
                || flat.contains("운동다녀왔")
                || flat.contains("운동하고왔"));
        if (drankWater || didExercise) {
            // "물 마셨어 운동도 했어"처럼 둘 다 말하면 둘 다 기록합니다.
            StringBuilder done = new StringBuilder();
            if (drankWater) {
                String key = "habit_water_" + todayKey;
                int count = prefs.getInt(key, 0) + 1;
                prefs.edit().putInt(key, count).apply();
                done.append("물 마신 것 기록했어요. 오늘 ")
                        .append(count).append("번째예요. ");
            }
            if (didExercise) {
                String key = "habit_exercise_" + todayKey;
                int count = prefs.getInt(key, 0) + 1;
                prefs.edit().putInt(key, count).apply();
                done.append("운동한 것 기록했어요. 오늘 ")
                        .append(count).append("번째예요. ");
            }
            Result r = new Result();
            r.featureNo = 29;
            r.mode = FeatureCatalog.VOICE;
            r.reply = done + "잘하고 계세요.";
            return r;
        }
        if (flat.contains("물몇번") || flat.contains("운동몇번")
                || flat.contains("습관보여") || flat.contains("습관알려")) {
            int water = prefs.getInt("habit_water_" + todayKey, 0);
            int exercise = prefs.getInt("habit_exercise_" + todayKey, 0);
            Result r = new Result();
            r.featureNo = 29;
            r.mode = FeatureCatalog.VOICE;
            r.reply = "오늘 물은 " + water + "번, 운동은 " + exercise
                    + "번 기록돼 있어요.";
            return r;
        }
        // 오늘 기록 돌아보기: 저장된 기록만 가려서 보여 줍니다.
        if (flat.contains("오늘기록") || flat.contains("기록보여")
                || flat.contains("기록알려")) {
            StringBuilder sb = new StringBuilder();
            String todo = prefs.getString("today_todo_" + todayKey, "");
            if (todo != null && !todo.isEmpty()) {
                sb.append("한 줄 할 일: ")
                        .append(SensitiveGuard.safeEcho(todo));
            }
            int waterCount = prefs.getInt(
                    "habit_water_" + todayKey, 0);
            int exerciseCount = prefs.getInt(
                    "habit_exercise_" + todayKey, 0);
            if (waterCount > 0 || exerciseCount > 0) {
                if (sb.length() > 0) sb.append(" / ");
                sb.append("물 ").append(waterCount).append("번, 운동 ")
                        .append(exerciseCount).append("번");
            }
            for (int no = 481; no <= 497; no++) {
                String saved = prefs.getString(
                        "record_" + no + "_" + todayKey, "");
                if (saved != null && !saved.isEmpty()) {
                    if (sb.length() > 0) sb.append(" / ");
                    sb.append(SensitiveGuard.safeEcho(saved));
                }
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            r.reply = sb.length() == 0
                    ? "오늘 기록이 아직 없어요. 기록하고 싶은 걸 말해 주세요."
                    : "오늘 기록이에요. " + sb;
            return r;
        }
        // 거스름돈 계산(14차 추가): 계산만 하고 결제·주문은 실행하지 않습니다.
        // "만원 냈는데 3500원이면 거스름돈 얼마"처럼 말하면 답합니다.
        if (flat.contains("거스름돈")
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금") && !flat.contains("매수")
                && !flat.contains("매도")) {
            java.util.List<Long> values = wonAmounts(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() >= 2) {
                // 말한 순서와 상관없이 큰 금액을 낸 돈으로 봅니다.
                long paid = Math.max(values.get(0), values.get(1));
                long price = Math.min(values.get(0), values.get(1));
                r.reply = paid + "원에서 " + price + "원을 빼면 거스름돈은 "
                        + (paid - price) + "원이에요. 계산만 해 드렸어요.";
            } else {
                r.reply = "낸 돈과 물건 값을 함께 말해 주세요. "
                        + "예를 들면 만원 냈는데 3500원이면 거스름돈 얼마예요.";
            }
            return r;
        }
        // "1시간 반 몇 분", "한 시간 반 몇 분", "1분 반 몇 초"도 읽습니다.
        {
            java.util.regex.Matcher halfUnit = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(시간|분)반몇(분|초)")
                    .matcher(flat);
            if (halfUnit.find()) {
                double v = Double.parseDouble(halfUnit.group(1));
                double minutes = halfUnit.group(2).equals("시간")
                        ? v * 60 + 30 : v + 0.5;
                Result r = new Result();
                r.reply = round2(v) + halfUnit.group(2) + " 반은 "
                        + (halfUnit.group(3).equals("분")
                        ? round2(minutes) + "분이에요."
                        : round2(minutes * 60) + "초예요.");
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            if (flat.contains("한시간반몇분") || flat.contains("반시간몇분")) {
                Result r = new Result();
                r.reply = flat.contains("한시간반몇분")
                        ? "한 시간 반은 90분이에요." : "반 시간은 30분이에요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 시간 단위 변환(14차 추가): "90분 몇 시간", "2시간 몇 분",
        // "120초 몇 분", "3분 몇 초"에 바로 답합니다.
        {
            java.util.regex.Matcher timeUnit = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(분|시간|초)몇(시간|분|초)")
                    .matcher(flat);
            if (timeUnit.find()
                    && !timeUnit.group(2).equals(timeUnit.group(3))) {
                double v = Double.parseDouble(timeUnit.group(1));
                String from = timeUnit.group(2);
                String to = timeUnit.group(3);
                double seconds = from.equals("시간") ? v * 3600
                        : from.equals("분") ? v * 60 : v;
                double out = to.equals("시간") ? seconds / 3600
                        : to.equals("분") ? seconds / 60 : seconds;
                Result r = new Result();
                r.reply = round2(v) + from + "은 " + round2(out) + to
                        + "이에요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 내일·모레 날짜: "내일 날짜 알려 줘", "모레 무슨 요일"에 답합니다.
        // 내일 일정·날씨는 아래 분기가 맡으므로 날짜·요일만 여기서 봅니다.
        if (flat.contains("내일날짜") || flat.contains("모레날짜")
                || flat.contains("내일며칠") || flat.contains("모레며칠")
                || flat.contains("내일몇일") || flat.contains("모레몇일")
                || flat.contains("내일무슨요일") || flat.contains("모레무슨요일")
                || flat.contains("내일요일") || flat.contains("모레요일")) {
            int addDays = flat.contains("모레") ? 2 : 1;
            java.util.Calendar target = java.util.Calendar.getInstance();
            target.add(java.util.Calendar.DAY_OF_YEAR, addDays);
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat(
                    "yyyy년 M월 d일 E요일", java.util.Locale.KOREA);
            Result r = new Result();
            r.reply = (addDays == 2 ? "모레는 " : "내일은 ")
                    + f.format(target.getTime()) + "이에요.";
            r.mode = FeatureCatalog.VOICE;
            return r;
        }
        // 일주일·한 달·N주·N달 뒤 날짜(15차 추가, 16차 확장)
        // "일주일 뒤 날짜 전해 줘"의 "전해"를 과거로 읽지 않습니다.
        // 과거는 "일주일 전", "한달 전", "2주 전"처럼 붙은 때만입니다.
        if ((flat.contains("날짜") || flat.contains("요일")
                || flat.contains("며칠"))
                && (flat.contains("일주일뒤") || flat.contains("일주일후")
                || flat.contains("일주일전") || flat.contains("한달뒤")
                || flat.contains("한달후") || flat.contains("한달전")
                || flat.matches(".*\\d+(주|달)(뒤|후|전).*")
                || flat.contains("두달뒤") || flat.contains("세달뒤")
                || flat.contains("두주뒤") || flat.contains("세주뒤")
                || flat.contains("두달전") || flat.contains("세달전")
                || flat.contains("두주전") || flat.contains("세주전"))) {
            int months = 0;
            int weeks = 0;
            boolean past = false;
            String label;
            java.util.regex.Matcher nd = java.util.regex.Pattern
                    .compile("(\\d+)(주|달)(뒤|후|전)").matcher(flat);
            if (flat.contains("일주일")) {
                weeks = 1;
                past = flat.contains("일주일전");
                label = "일주일";
            } else if (flat.contains("한달")) {
                months = 1;
                past = flat.contains("한달전");
                label = "한 달";
            } else if (nd.find()) {
                int n = nd.group(1).length() > 3 ? 9999
                        : Integer.parseInt(nd.group(1));
                past = nd.group(3).equals("전");
                if (nd.group(2).equals("달")) {
                    months = n;
                    label = n + "달";
                } else {
                    weeks = n;
                    label = n + "주";
                }
            } else {
                String[][] korean = {{"두달", "2", "달"}, {"세달", "3", "달"},
                        {"두주", "2", "주"}, {"세주", "3", "주"}};
                label = "";
                for (String[] k : korean) {
                    if (flat.contains(k[0] + "뒤")
                            || flat.contains(k[0] + "전")) {
                        past = flat.contains(k[0] + "전");
                        if (k[2].equals("달")) months = Integer.parseInt(k[1]);
                        else weeks = Integer.parseInt(k[1]);
                        label = k[0].replace("달", " 달").replace("주", " 주");
                        break;
                    }
                }
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (months > 24 || weeks > 52) {
                r.reply = "날짜는 24달, 52주까지만 세어 드려요. "
                        + "그 안으로 다시 말해 주세요.";
                return r;
            }
            java.util.Calendar target = java.util.Calendar.getInstance();
            if (months > 0) {
                target.add(java.util.Calendar.MONTH, past ? -months : months);
            } else {
                target.add(java.util.Calendar.DAY_OF_YEAR,
                        (past ? -7 : 7) * weeks);
            }
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat(
                    "yyyy년 M월 d일 E요일", java.util.Locale.KOREA);
            r.reply = label + (past ? " 전은 " : " 뒤는 ")
                    + f.format(target.getTime()) + "이에요.";
            return r;
        }
        // 주 단위 변환(15차 추가): "2주 몇 일", "30일 몇 주",
        // "2주일 몇 일", "두 주 몇 일", "30일 몇 주 며칠"(16차 확장)
        {
            java.util.regex.Matcher week = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(주일|주|일)몇(일|주)")
                    .matcher(flat);
            if (week.find() && !week.group(2).equals(week.group(3))) {
                double v = Double.parseDouble(week.group(1));
                Result r = new Result();
                if (!week.group(2).equals("일")) {
                    r.reply = round2(v) + "주는 " + round2(v * 7) + "일이에요.";
                } else if ((flat.contains("몇주며칠")
                        || flat.contains("몇주몇일"))
                        && v == Math.floor(v)) {
                    long days = (long) v;
                    r.reply = days + "일은 " + (days / 7) + "주 "
                            + (days % 7) + "일이에요.";
                } else {
                    r.reply = round2(v) + "일은 약 " + round2(v / 7)
                            + "주예요.";
                }
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
            String[][] koreanWeek = {{"한주몇일", "1"}, {"두주몇일", "2"},
                    {"세주몇일", "3"}, {"네주몇일", "4"}};
            for (String[] kw : koreanWeek) {
                if (flat.contains(kw[0])) {
                    int w = Integer.parseInt(kw[1]);
                    Result r = new Result();
                    r.reply = w + "주는 " + (w * 7) + "일이에요.";
                    r.mode = FeatureCatalog.VOICE;
                    return r;
                }
            }
            if (flat.contains("일주일몇일") || flat.contains("일주일몇주")
                    || flat.contains("일주일몇시간")) {
                Result r = new Result();
                r.reply = flat.contains("일주일몇주")
                        ? "일주일은 1주예요."
                        : flat.contains("일주일몇시간")
                        ? "일주일은 168시간이에요." : "일주일은 7일이에요.";
                r.mode = FeatureCatalog.VOICE;
                return r;
            }
        }
        // 나눠 내기 계산(15차 추가): 계산만 하고 결제·송금은 하지 않습니다.
        // "빵 나눠 먹자"처럼 먹는 말은 나눠 내기가 아닙니다.
        if ((flat.contains("나눠내") || flat.contains("나눠서내")
                || flat.contains("더치페이") || flat.contains("엔빵")
                || (flat.contains("나눠") && (flat.contains("얼마")
                || flat.contains("몇원"))))
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금") && !flat.contains("매수")
                && !flat.contains("매도") && !flat.contains("싫")) {
            java.util.List<Long> amounts = wonAmounts(flat);
            int people = -1;
            java.util.regex.Matcher pm = java.util.regex.Pattern
                    .compile("(\\d+)명").matcher(flat);
            if (pm.find()) people = pm.group(1).length() > 3 ? 9999
                    : Integer.parseInt(pm.group(1));
            // 긴 말부터 봅니다. "열한명" 속 "한명"으로 읽지 않습니다.
            String[][] koreanPeople = {{"열한명", "11"}, {"열두명", "12"},
                    {"다섯명", "5"}, {"여섯명", "6"}, {"일곱명", "7"},
                    {"여덟명", "8"}, {"아홉명", "9"}, {"열명", "10"},
                    {"두명", "2"}, {"세명", "3"}, {"네명", "4"},
                    {"한명", "1"}};
            if (people < 0) {
                for (String[] kp : koreanPeople) {
                    if (flat.contains(kp[0])) {
                        people = Integer.parseInt(kp[1]);
                        break;
                    }
                }
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (!amounts.isEmpty() && people >= 1 && people <= 100) {
                // 금액을 여럿 말하면 합쳐서 나눕니다.
                // "3만원이랑 2만원 4명 나눠 내면"은 5만원을 나눕니다.
                long total = 0;
                for (long a : amounts) total += a;
                long each = total / people;
                long rest = total - each * people;
                r.reply = (amounts.size() > 1 ? "합쳐서 " : "") + total
                        + "원을 " + people + "명이 나누면 한 사람당 "
                        + each + "원이에요."
                        + (rest > 0 ? " " + rest + "원이 남아요." : "")
                        + " 계산만 해 드렸어요.";
            } else {
                r.reply = "금액과 사람 수를 함께 말해 주세요. "
                        + "예를 들면 3만원 4명이 나눠 내면 얼마예요.";
            }
            return r;
        }
        // 제곱근(18차 추가): "25 제곱근 얼마", "루트 25 얼마"를 읽습니다.
        // 제곱 분기가 "25제곱" 부분만 보고 제곱으로 답하지 않게 먼저 봅니다.
        // "제곱근 구하지 마"는 앞의 하지 말라는 말 분기가 막고,
        // "제곱근 싫어"도 계산하지 않습니다.
        if ((flat.contains("제곱근")
                || (flat.contains("루트")
                    && (flat.contains("얼마") || flat.contains("값")
                        || flat.contains("구해") || flat.contains("계산"))))
                && !flat.contains("싫")) {
            java.util.regex.Matcher root = java.util.regex.Pattern
                    .compile("(마이너스)?(\\d+(?:\\.\\d+)?)의?제곱근")
                    .matcher(flat);
            java.util.regex.Matcher root2 = java.util.regex.Pattern
                    .compile("(?:제곱근|루트)(마이너스)?(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            boolean negative = false;
            double v = -1;
            if (root.find()) {
                negative = root.group(1) != null;
                v = Double.parseDouble(root.group(2));
            } else if (root2.find()) {
                negative = root2.group(1) != null;
                v = Double.parseDouble(root2.group(2));
            } else {
                // "25 루트 얼마"처럼 순서를 바꿔 말해도 읽습니다.
                java.util.regex.Matcher root3 = java.util.regex.Pattern
                        .compile("(마이너스)?(\\d+(?:\\.\\d+)?)루트")
                        .matcher(flat);
                if (root3.find()) {
                    negative = root3.group(1) != null;
                    v = Double.parseDouble(root3.group(2));
                }
            }
            if (v < 0) {
                r.reply = "숫자와 함께 말해 주세요. 예를 들면 "
                        + "25 제곱근 얼마예요.";
            } else if (negative && v > 0) {
                r.reply = "음수는 제곱근을 구할 수 없어요. "
                        + "0 이상의 숫자로 말해 주세요.";
            } else {
                r.reply = round2(v) + "의 제곱근은 약 "
                        + round2(Math.sqrt(v)) + "이에요.";
            }
            return r;
        }
        // 최대공약수·최소공배수(18차 추가): 계산만 합니다.
        // "12랑 18 최대공약수", "12와 18 최소공배수"를 읽고,
        // 둘 다 물으면 둘 다 답합니다.
        if ((flat.contains("최대공약수") || flat.contains("최소공배수"))
                && !flat.contains("싫") && !flat.contains("결제")
                && !flat.contains("주문") && !flat.contains("송금")) {
            java.util.List<Double> values =
                    numberList(text == null ? flat : text);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            boolean ok = values.size() == 2;
            long a = 0;
            long b = 0;
            if (ok) {
                double da = values.get(0);
                double db = values.get(1);
                ok = da == Math.floor(da) && db == Math.floor(db)
                        && da >= 1 && db >= 1
                        && da <= 100000 && db <= 100000;
                a = Math.round(da);
                b = Math.round(db);
            }
            if (!ok) {
                r.reply = "1부터 100000 사이의 정수 두 개와 함께 "
                        + "말해 주세요. 예를 들면 12랑 18 최대공약수예요.";
                return r;
            }
            long x = a;
            long y = b;
            while (y != 0) {
                long t = x % y;
                x = y;
                y = t;
            }
            long gcd = x;
            long lcm = a / gcd * b;
            StringBuilder sb = new StringBuilder();
            sb.append(a).append("와 ").append(b).append("의 ");
            boolean wrote = false;
            if (flat.contains("최대공약수")) {
                sb.append("최대공약수는 ").append(gcd);
                wrote = true;
            }
            if (flat.contains("최소공배수")) {
                if (wrote) sb.append(", ");
                sb.append("최소공배수는 ").append(lcm);
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 중앙값(18차 추가): "10, 30, 20 중앙값 얼마"를 읽습니다.
        // 평균과 함께 물으면 둘 다 답합니다.
        if (flat.contains("중앙값") && !flat.contains("싫")
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금")
                && !flat.contains("기온") && !flat.contains("연봉")
                && !flat.contains("월급")) {
            java.util.List<Double> values =
                    numberList(text == null ? flat : text);
            if (flat.contains("원") && wonAmounts(flat).size() >= 2) {
                values = new java.util.ArrayList<>();
                for (long a : wonAmounts(flat)) values.add((double) a);
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() > 20) {
                r.reply = "숫자는 20개까지만 세어 드려요. "
                        + "줄여서 다시 말해 주세요.";
                return r;
            }
            if (values.size() < 2) {
                r.reply = "숫자를 두 개 이상 함께 말해 주세요. "
                        + "예를 들면 10, 30, 20 중앙값 얼마예요.";
                return r;
            }
            java.util.List<Double> sorted =
                    new java.util.ArrayList<>(values);
            java.util.Collections.sort(sorted);
            int n = sorted.size();
            double median = n % 2 == 1
                    ? sorted.get(n / 2)
                    : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2;
            StringBuilder sb = new StringBuilder();
            sb.append(n).append("개 숫자의 중앙값은 ")
                    .append(round2(median));
            if (flat.contains("평균") || flat.contains("합계")
                    || flat.contains("총합")) {
                double sum = 0;
                for (double v : values) sum += v;
                if (flat.contains("평균")) {
                    sb.append(", 평균은 ").append(round2(sum / n));
                }
                if (flat.contains("합계") || flat.contains("총합")) {
                    sb.append(", 합계는 ").append(round2(sum));
                }
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 나머지 계산(18차 추가): "17 나누기 5 나머지 얼마",
        // "17을 5로 나누면 나머지 얼마"를 읽습니다. 몫도 함께 답합니다.
        // "나머지 돈"처럼 나누는 말이 없으면 계산으로 보지 않습니다.
        if (flat.contains("나머지")
                && (flat.contains("나누기") || flat.contains("나누면"))
                && !flat.contains("싫") && !flat.contains("결제")
                && !flat.contains("주문") && !flat.contains("송금")) {
            java.util.regex.Matcher rem = java.util.regex.Pattern
                    .compile("(\\d+)나누기(\\d+)")
                    .matcher(flat);
            java.util.regex.Matcher rem2 = java.util.regex.Pattern
                    .compile("(\\d+)[을를]?(\\d+)(?:로|으로)나누면")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            long a = -1;
            long b = -1;
            // 소수점 숫자를 정수 부분만 보고 계산하지 않고,
            // 너무 긴 숫자는 읽다가 멈추지 않게 안내합니다.
            boolean badNumber = flat.matches(".*\\d+\\.\\d+나누기.*")
                    || flat.matches(".*나누기\\d+\\.\\d+.*");
            if (!badNumber && rem.find()
                    && rem.group(1).length() <= 15
                    && rem.group(2).length() <= 15) {
                a = Long.parseLong(rem.group(1));
                b = Long.parseLong(rem.group(2));
            } else if (!badNumber && rem2.find()
                    && rem2.group(1).length() <= 15
                    && rem2.group(2).length() <= 15) {
                a = Long.parseLong(rem2.group(1));
                b = Long.parseLong(rem2.group(2));
            }
            if (a < 0 || b < 0) {
                r.reply = "나눌 숫자와 나누는 숫자를 함께 말해 주세요. "
                        + "예를 들면 17 나누기 5 나머지 얼마예요.";
            } else if (b == 0) {
                r.reply = "0으로 나눌 수 없어요. 나누는 숫자를 "
                        + "다시 말해 주세요.";
            } else {
                r.reply = a + " 나누기 " + b + "는 몫이 " + (a / b)
                        + ", 나머지는 " + (a % b) + "이에요.";
            }
            return r;
        }
        // 팩토리얼(18차 추가): "5 팩토리얼 얼마"를 읽습니다.
        // 소수점 숫자를 정수 부분만 보고 계산하지 않습니다.
        if (flat.contains("팩토리얼") && !flat.contains("싫")) {
            java.util.regex.Matcher fact = java.util.regex.Pattern
                    .compile("(\\d+)팩토리얼|팩토리얼(\\d+)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (flat.matches(".*\\d+\\.\\d+팩토리얼.*")
                    || flat.contains("마이너스")) {
                r.reply = "팩토리얼은 0 이상의 정수로 말해 주세요. "
                        + "예를 들면 5 팩토리얼 얼마예요.";
                return r;
            }
            if (!fact.find()) {
                r.reply = "숫자와 함께 말해 주세요. 예를 들면 "
                        + "5 팩토리얼 얼마예요.";
                return r;
            }
            String factDigits = fact.group(1) != null
                    ? fact.group(1) : fact.group(2);
            if (factDigits.length() > 3) {
                r.reply = "20까지만 계산할 수 있어요. "
                        + "더 작은 숫자로 말해 주세요.";
                return r;
            }
            long n = Long.parseLong(factDigits);
            if (n > 20) {
                r.reply = "20까지만 계산할 수 있어요. "
                        + "더 작은 숫자로 말해 주세요.";
                return r;
            }
            long out = 1;
            for (long i = 2; i <= n; i++) out *= i;
            r.reply = n + " 팩토리얼은 " + out + "이에요.";
            return r;
        }
        // 소수 판별(18차 추가): "17 소수야"를 읽습니다.
        // 소수점과 "17명 소수" 같은 말은 소수 판별이 아닙니다.
        if (flat.contains("소수") && !flat.contains("소수점")
                && !flat.contains("싫")) {
            java.util.regex.Matcher prime = java.util.regex.Pattern
                    .compile("(\\d+)소수(야|인가|인지|예요|이에요|판별)")
                    .matcher(flat);
            if (prime.find()
                    && !flat.matches(".*\\d+\\.\\d+소수.*")) {
                if (prime.group(1).length() > 13) {
                    Result big = new Result();
                    big.mode = FeatureCatalog.VOICE;
                    big.reply = "숫자가 너무 커요. 더 작은 숫자로 "
                            + "말해 주세요.";
                    return big;
                }
                long n = Long.parseLong(prime.group(1));
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (n > 1000000000000L) {
                    r.reply = "숫자가 너무 커요. 더 작은 숫자로 "
                            + "말해 주세요.";
                    return r;
                }
                boolean isPrime = n >= 2;
                for (long i = 2; isPrime && i * i <= n; i++) {
                    if (n % i == 0) isPrime = false;
                }
                r.reply = n + (isPrime
                        ? "은 소수예요."
                        : "은 소수가 아니에요.");
                return r;
            }
        }
        // 빗변 길이(18차 추가): "가로 3미터 세로 4미터 빗변 길이"를
        // 읽습니다. 넓이도 함께 물으면 둘 다 답합니다.
        if (flat.contains("빗변") && !flat.contains("싫")) {
            java.util.regex.Matcher hyp = java.util.regex.Pattern
                    .compile("(?:가로|세로)?(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)(?:가로|세로)?"
                            + "(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (hyp.find()) {
                double w = Double.parseDouble(hyp.group(1))
                        / ("미터".equals(hyp.group(2)) ? 1 : 100);
                double h = Double.parseDouble(hyp.group(3))
                        / ("미터".equals(hyp.group(4)) ? 1 : 100);
                if (w <= 0 || h <= 0) {
                    r.reply = "가로와 세로 길이를 다시 말해 주세요.";
                } else {
                    StringBuilder sb = new StringBuilder();
                    sb.append("가로 ").append(round2(w))
                            .append("미터, 세로 ").append(round2(h))
                            .append("미터의 빗변 길이는 약 ")
                            .append(round2(Math.sqrt(w * w + h * h)))
                            .append("미터");
                    if (flat.contains("넓이")
                            || flat.contains("면적")) {
                        sb.append(", 넓이는 ").append(round2(w * h))
                                .append("제곱미터");
                    }
                    sb.append("예요.");
                    r.reply = sb.toString();
                }
            } else {
                r.reply = "가로와 세로 길이를 함께 말해 주세요. "
                        + "예를 들면 가로 3미터 세로 4미터 빗변 길이예요.";
            }
            return r;
        }
        // 사다리꼴 넓이(18차 추가): 윗변·아랫변·높이를 순서와
        // 상관없이 읽습니다.
        if (flat.contains("사다리꼴") && !flat.contains("싫")) {
            String[] labels = {"윗변", "아랫변", "높이"};
            double[] sides = {-1, -1, -1};
            for (int i = 0; i < labels.length; i++) {
                java.util.regex.Matcher side = java.util.regex.Pattern
                        .compile(labels[i] + "(\\d+(?:\\.\\d+)?)"
                                + "(센티미터|미터|cm)")
                        .matcher(flat);
                if (side.find()) {
                    sides[i] = Double.parseDouble(side.group(1))
                            / ("미터".equals(side.group(2)) ? 1 : 100);
                }
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (sides[0] <= 0 || sides[1] <= 0 || sides[2] <= 0) {
                r.reply = "윗변, 아랫변, 높이를 함께 말해 주세요. "
                        + "예를 들면 윗변 3미터 아랫변 5미터 "
                        + "높이 4미터 사다리꼴 넓이예요.";
            } else {
                double area = (sides[0] + sides[1]) / 2 * sides[2];
                r.reply = "윗변 " + round2(sides[0]) + "미터, 아랫변 "
                        + round2(sides[1]) + "미터, 높이 "
                        + round2(sides[2]) + "미터 사다리꼴 넓이는 "
                        + round2(area) + "제곱미터, 약 "
                        + round2(area / 3.30579) + "평이에요.";
            }
            return r;
        }
        // 합계·가장 큰 수·가장 작은 수(16차 추가): 계산만 합니다.
        // "10, 20, 30 합계 얼마", "10, 20, 30 가장 큰 수"에 답합니다.
        // 합계와 평균을 함께 물으면 둘 다 답합니다.
        if ((flat.contains("합계") || flat.contains("총합")
                || flat.contains("다더하면") || flat.contains("가장큰수")
                || flat.contains("가장작은수") || flat.contains("최댓값")
                || flat.contains("최솟값") || flat.contains("최대값")
                || flat.contains("최소값"))
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금") && !flat.contains("싫")
                && text != null) {
            java.util.List<Double> values = numberList(text);
            if (flat.contains("원") && wonAmounts(flat).size() >= 2) {
                values = new java.util.ArrayList<>();
                for (long a : wonAmounts(flat)) values.add((double) a);
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() > 20) {
                r.reply = "숫자는 20개까지만 세어 드려요. "
                        + "줄여서 다시 말해 주세요.";
                return r;
            }
            if (values.size() >= 2) {
                double sum = 0;
                double max = values.get(0);
                double min = values.get(0);
                for (double v : values) {
                    sum += v;
                    max = Math.max(max, v);
                    min = Math.min(min, v);
                }
                StringBuilder sb = new StringBuilder();
                sb.append(values.size()).append("개 숫자의 ");
                boolean wrote = false;
                if (flat.contains("합계") || flat.contains("총합")
                        || flat.contains("다더하면")) {
                    sb.append("합계는 ").append(round2(sum));
                    wrote = true;
                }
                if (flat.contains("평균")) {
                    if (wrote) sb.append(", ");
                    sb.append("평균은 ")
                            .append(round2(sum / values.size()));
                    wrote = true;
                }
                if (flat.contains("가장큰수") || flat.contains("최댓값")
                        || flat.contains("최대값")) {
                    if (wrote) sb.append(", ");
                    sb.append("가장 큰 수는 ").append(round2(max));
                    wrote = true;
                }
                if (flat.contains("가장작은수") || flat.contains("최솟값")
                        || flat.contains("최소값")) {
                    if (wrote) sb.append(", ");
                    sb.append("가장 작은 수는 ").append(round2(min));
                }
                sb.append("이에요.");
                r.reply = sb.toString();
                return r;
            }
            r.reply = "숫자를 두 개 이상 함께 말해 주세요. "
                    + "예를 들면 10, 20, 30 합계 얼마예요.";
            return r;
        }
        // 평균 계산(15차 추가): "10, 20, 30 평균 얼마"처럼 쉼표나 띄어 말합니다.
        // "10년 평균 기온 20도" 같은 일반 질문은 평균 계산이 아닙니다.
        if (flat.contains("평균") && text != null
                && (flat.contains("평균얼마") || flat.contains("평균계산")
                || flat.contains("평균내") || flat.contains("평균구")
                || flat.contains("평균은") || flat.contains("평균이")
                || flat.endsWith("평균") || text.contains(","))
                && !flat.contains("기온") && !flat.contains("수명")
                && !flat.contains("연봉") && !flat.contains("월급")
                && !flat.contains("평균속력")
                && !flat.contains("싫")) {
            java.util.List<Double> values = numberList(text);
            if (flat.contains("원") && wonAmounts(flat).size() >= 2) {
                values = new java.util.ArrayList<>();
                for (long a : wonAmounts(flat)) values.add((double) a);
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() > 20) {
                // 20개를 넘는 숫자를 몰래 잘라서 세지 않습니다.
                r.reply = "숫자는 20개까지만 세어 드려요. "
                        + "줄여서 다시 말해 주세요.";
                return r;
            }
            if (values.size() >= 2) {
                double sum = 0;
                for (double v : values) sum += v;
                r.reply = values.size() + "개 숫자의 평균은 "
                        + round2(sum / values.size()) + "이에요.";
                return r;
            }
            r.reply = "숫자를 두 개 이상 함께 말해 주세요. "
                    + "예를 들면 10, 20, 30 평균 얼마예요.";
            return r;
        }
        // 나이 계산(15차 추가): 말한 연도만으로 계산하고 저장하지 않습니다.
        // "99년생", "2000년 5월생", "2000년 5월 3일생"도 읽습니다(16차 확장).
        // 월·일을 말해도 되읽지 않고 나이만 답합니다.
        {
            java.util.regex.Matcher birth = java.util.regex.Pattern
                    .compile("(\\d{4}|\\d{2})년(?:(\\d{1,2})월"
                            + "(?:(\\d{1,2})일)?)?생")
                    .matcher(flat);
            if (birth.find() && (flat.contains("몇살")
                    || flat.contains("나이"))) {
                int thisYear = java.util.Calendar.getInstance()
                        .get(java.util.Calendar.YEAR);
                int year = Integer.parseInt(birth.group(1));
                if (birth.group(1).length() == 2) {
                    year = year <= thisYear % 100 ? 2000 + year : 1900 + year;
                }
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (year < 1900 || year > thisYear) {
                    r.reply = "태어난 해를 다시 말해 주세요. "
                            + "예를 들면 2000년생 몇 살이에요.";
                    return r;
                }
                if (birth.group(2) != null) {
                    int month = Integer.parseInt(birth.group(2));
                    int day = birth.group(3) == null ? 1
                            : Integer.parseInt(birth.group(3));
                    java.util.Calendar born = java.util.Calendar.getInstance();
                    born.setLenient(false);
                    born.clear();
                    born.set(year, month - 1, day);
                    try {
                        born.getTime();
                    } catch (Exception e) {
                        r.reply = "없는 날짜예요. 태어난 날을 다시 "
                                + "말해 주세요.";
                        return r;
                    }
                    java.util.Calendar now = java.util.Calendar.getInstance();
                    if (born.after(now)) {
                        r.reply = "아직 태어나지 않은 날짜예요. "
                                + "다시 말해 주세요.";
                        return r;
                    }
                    int age = thisYear - year;
                    boolean birthdayPassed = now.get(java.util.Calendar.MONTH)
                            > month - 1
                            || (now.get(java.util.Calendar.MONTH) == month - 1
                            && now.get(java.util.Calendar.DAY_OF_MONTH) >= day);
                    if (!birthdayPassed) age = Math.max(0, age - 1);
                    r.reply = birth.group(3) == null
                            ? "그 달에 태어났으면 생일이 지났는지에 따라 만 "
                            + Math.max(0, thisYear - year - 1) + "세에서 만 "
                            + (thisYear - year) + "세예요. 저장하지 않았어요."
                            : "만 " + age + "세예요. 저장하지 않았어요.";
                    return r;
                }
                int age = thisYear - year;
                r.reply = year + "년생은 올해 생일이 지났으면 만 "
                        + age + "세, 아직이면 만 "
                        + Math.max(0, age - 1)
                        + "세예요. 저장하지 않았어요.";
                return r;
            }
        }
        // 넓이·둘레 계산(15차 추가, 둘레는 16차 추가):
        // "3미터 4미터 넓이 몇 평", "세로 4미터 가로 3미터 넓이",
        // "가로 300센티미터 세로 400센티미터 넓이랑 둘레"를 읽습니다.
        // 넓이와 둘레를 함께 물으면 둘 다 답합니다.
        {
            java.util.regex.Matcher area = java.util.regex.Pattern
                    .compile("(?:가로|세로)?(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)(?:곱하기|×|x|\\*)?"
                            + "(?:가로|세로)?(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)")
                    .matcher(flat);
            boolean wantArea = flat.contains("넓이")
                    || flat.contains("면적") || flat.contains("몇평")
                    || flat.contains("제곱미터");
            boolean wantRound = flat.contains("둘레");
            if (area.find() && (wantArea || wantRound)) {
                double w = Double.parseDouble(area.group(1))
                        / ("미터".equals(area.group(2)) ? 1 : 100);
                double h = Double.parseDouble(area.group(3))
                        / ("미터".equals(area.group(4)) ? 1 : 100);
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (w <= 0 || h <= 0) {
                    r.reply = "가로와 세로 길이를 다시 말해 주세요. "
                            + "예를 들면 가로 3미터 세로 4미터 넓이예요.";
                    return r;
                }
                StringBuilder sb = new StringBuilder();
                sb.append("가로 ").append(round2(w)).append("미터, 세로 ")
                        .append(round2(h)).append("미터의 ");
                if (wantArea) {
                    double sqm = w * h;
                    sb.append("넓이는 ").append(round2(sqm))
                            .append("제곱미터, 약 ")
                            .append(round2(sqm / 3.30579)).append("평");
                }
                if (wantRound) {
                    if (wantArea) sb.append(", ");
                    sb.append("둘레는 ").append(round2(2 * (w + h)))
                            .append("미터");
                }
                sb.append("예요.");
                r.reply = sb.toString();
                return r;
            }
        }
        // 증감률 계산(16차 추가): "100에서 150으로 몇 퍼센트 늘었어"
        // 계산만 하고 결제·주문·송금 문구와 섞이면 우회하지 않습니다.
        if ((flat.contains("증감률") || flat.contains("변화율")
                || flat.contains("몇퍼센트늘") || flat.contains("몇퍼센트줄")
                || flat.contains("몇퍼센트증가")
                || flat.contains("몇퍼센트감소"))
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금") && !flat.contains("매수")
                && !flat.contains("매도") && !flat.contains("싫")) {
            java.util.regex.Matcher ch = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)원?에서(\\d+(?:\\.\\d+)?)원?")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (ch.find()) {
                double from = Double.parseDouble(ch.group(1));
                double to = Double.parseDouble(ch.group(2));
                if (from == 0) {
                    r.reply = "처음 값이 0이면 퍼센트로 셀 수 없어요. "
                            + "다른 숫자로 말해 주세요.";
                } else {
                    double pct = (to - from) / from * 100;
                    r.reply = round2(from) + "에서 " + round2(to)
                            + (pct > 0 ? "으로 약 " + round2(pct)
                            + "퍼센트 늘었어요."
                            : pct < 0 ? "으로 약 " + round2(-pct)
                            + "퍼센트 줄었어요."
                            : "으로 그대로예요.")
                            + " 계산만 해 드렸어요.";
                }
            } else {
                r.reply = "처음 값과 나중 값을 함께 말해 주세요. "
                        + "예를 들면 100에서 150으로 몇 퍼센트 늘었어요.";
            }
            return r;
        }
        // 속도 변환(16차 추가): "시속 60킬로미터 초속 몇 미터",
        // "초속 10미터 시속 몇 킬로미터"에 바로 답합니다.
        {
            java.util.regex.Matcher sp = java.util.regex.Pattern
                    .compile("(시속|초속)(\\d+(?:\\.\\d+)?)(킬로미터|km|미터|m)")
                    .matcher(flat);
            if (sp.find() && (flat.contains("초속") || flat.contains("시속"))
                    && !flat.contains("가면") && !flat.contains("동안")
                    && !flat.contains("만에")
                    && (flat.contains("몇미터") || flat.contains("몇킬로미터")
                    || flat.contains("몇km")
                    || flat.contains("바꿔") || flat.contains("얼마"))) {
                double v = Double.parseDouble(sp.group(2));
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (sp.group(1).equals("시속")) {
                    double kmh = sp.group(3).equals("킬로미터")
                            || sp.group(3).equals("km") ? v : v / 1000;
                    r.reply = "시속 " + round2(kmh) + "킬로미터는 초속 약 "
                            + round2(kmh / 3.6) + "미터예요.";
                } else {
                    double ms = sp.group(3).equals("미터")
                            || sp.group(3).equals("m") ? v : v * 1000;
                    r.reply = "초속 " + round2(ms) + "미터는 시속 약 "
                            + round2(ms * 3.6) + "킬로미터예요.";
                }
                return r;
            }
        }
        // 거리·시간·속도(17차 추가): 계산만 합니다.
        // "시속 60킬로미터로 30분 가면 몇 킬로미터",
        // "60킬로미터를 시속 30킬로미터로 가면 몇 시간",
        // "30킬로미터를 30분 만에 가면 시속 몇 킬로미터"를 읽습니다.
        if (!flat.contains("싫")) {
            java.util.regex.Matcher distTime = java.util.regex.Pattern
                    .compile("시속(\\d+(?:\\.\\d+)?)(?:킬로미터|km)로"
                            + "(\\d+(?:\\.\\d+)?)(시간|분)(?:동안|가면|달리면)")
                    .matcher(flat);
            java.util.regex.Matcher timeNeed = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(?:킬로미터|km)를?"
                            + "시속(\\d+(?:\\.\\d+)?)(?:킬로미터|km)로")
                    .matcher(flat);
            java.util.regex.Matcher speedNeed = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(?:킬로미터|km)를?"
                            + "(\\d+(?:\\.\\d+)?)(시간|분)만에")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (distTime.find() && (flat.contains("몇킬로미터")
                    || flat.contains("몇km") || flat.contains("거리"))) {
                double kmh = Double.parseDouble(distTime.group(1));
                double t = Double.parseDouble(distTime.group(2));
                double hours = distTime.group(3).equals("시간")
                        ? t : t / 60;
                if (kmh <= 0 || hours <= 0) {
                    r.reply = "속도와 시간을 다시 말해 주세요. 예를 들면 "
                            + "시속 60킬로미터로 30분 가면 몇 킬로미터예요.";
                } else {
                    r.reply = "시속 " + round2(kmh) + "킬로미터로 "
                            + round2(t) + distTime.group(3) + " 가면 약 "
                            + round2(kmh * hours) + "킬로미터예요.";
                }
                return r;
            }
            if (timeNeed.find() && (flat.contains("몇시간")
                    || flat.contains("몇분") || flat.contains("얼마나걸"))) {
                double km = Double.parseDouble(timeNeed.group(1));
                double kmh = Double.parseDouble(timeNeed.group(2));
                if (km <= 0 || kmh <= 0) {
                    r.reply = "거리와 속도를 다시 말해 주세요. 예를 들면 "
                            + "60킬로미터를 시속 30킬로미터로 가면 몇 시간이에요.";
                } else {
                    double hours = km / kmh;
                    r.reply = round2(km) + "킬로미터를 시속 "
                            + round2(kmh) + "킬로미터로 가면 약 "
                            + round2(hours) + "시간, "
                            + round2(hours * 60) + "분 걸려요.";
                }
                return r;
            }
            if (speedNeed.find() && flat.contains("시속")) {
                double km = Double.parseDouble(speedNeed.group(1));
                double t = Double.parseDouble(speedNeed.group(2));
                double hours = speedNeed.group(3).equals("시간")
                        ? t : t / 60;
                if (km <= 0 || hours <= 0) {
                    r.reply = "거리와 시간을 다시 말해 주세요. 예를 들면 "
                            + "30킬로미터를 30분 만에 가면 시속 몇 킬로미터예요.";
                } else {
                    r.reply = round2(km) + "킬로미터를 " + round2(t)
                            + speedNeed.group(3) + " 만에 가면 시속 약 "
                            + round2(km / hours) + "킬로미터예요.";
                }
                return r;
            }
        }
        // 원 넓이·둘레(17차 추가): "반지름 3미터 원 넓이랑 둘레",
        // "지름 10센티미터 원 둘레"를 읽습니다.
        if ((flat.contains("반지름") || flat.contains("지름"))
                && (flat.contains("넓이") || flat.contains("둘레")
                || flat.contains("면적")) && !flat.contains("싫")
                && !flat.contains("부채꼴") && !flat.contains("원기둥")
                && !flat.contains("원뿔") && !flat.contains("구겉넓이")
                && !flat.contains("구의겉넓이")) {
            java.util.regex.Matcher circle = java.util.regex.Pattern
                    .compile("(반지름|지름)(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)")
                    .matcher(flat);
            if (!circle.find()) {
                // "3미터 반지름 원 넓이"처럼 순서를 바꿔 말해도 읽습니다.
                java.util.regex.Matcher circle2 = java.util.regex.Pattern
                        .compile("(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)"
                                + "(반지름|지름)")
                        .matcher(flat);
                if (circle2.find()) {
                    double v = Double.parseDouble(circle2.group(1))
                            / ("미터".equals(circle2.group(2)) ? 1 : 100);
                    double radius = circle2.group(3).equals("반지름")
                            ? v : v / 2;
                    Result rr = new Result();
                    rr.mode = FeatureCatalog.VOICE;
                    if (radius <= 0) {
                        rr.reply = "반지름이나 지름을 다시 말해 주세요.";
                        return rr;
                    }
                    StringBuilder sb2 = new StringBuilder();
                    sb2.append("반지름 ").append(round2(radius))
                            .append("미터 원의 ");
                    boolean wrote2 = false;
                    if (flat.contains("넓이") || flat.contains("면적")) {
                        sb2.append("넓이는 약 ")
                                .append(round2(Math.PI * radius * radius))
                                .append("제곱미터");
                        wrote2 = true;
                    }
                    if (flat.contains("둘레")) {
                        if (wrote2) sb2.append(", ");
                        sb2.append("둘레는 약 ")
                                .append(round2(2 * Math.PI * radius))
                                .append("미터");
                    }
                    sb2.append("예요.");
                    rr.reply = sb2.toString();
                    return rr;
                }
            } else {
                circle.reset();
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (circle.find()) {
                double v = Double.parseDouble(circle.group(2))
                        / ("미터".equals(circle.group(3)) ? 1 : 100);
                double radius = circle.group(1).equals("반지름")
                        ? v : v / 2;
                if (radius <= 0) {
                    r.reply = "반지름이나 지름을 다시 말해 주세요. "
                            + "예를 들면 반지름 3미터 원 넓이예요.";
                    return r;
                }
                StringBuilder sb = new StringBuilder();
                sb.append("반지름 ").append(round2(radius)).append("미터 원의 ");
                boolean wrote = false;
                if (flat.contains("넓이") || flat.contains("면적")) {
                    sb.append("넓이는 약 ")
                            .append(round2(Math.PI * radius * radius))
                            .append("제곱미터");
                    wrote = true;
                }
                if (flat.contains("둘레")) {
                    if (wrote) sb.append(", ");
                    sb.append("둘레는 약 ")
                            .append(round2(2 * Math.PI * radius))
                            .append("미터");
                }
                sb.append("예요.");
                r.reply = sb.toString();
                return r;
            }
            r.reply = "반지름이나 지름과 길이를 함께 말해 주세요. "
                    + "예를 들면 반지름 3미터 원 넓이예요.";
            return r;
        }
        // 삼각형 넓이·부피(17차 추가):
        // "밑변 6미터 높이 4미터 삼각형 넓이",
        // "가로 2미터 세로 3미터 높이 4미터 부피"를 읽습니다.
        if (flat.contains("삼각형") && flat.contains("넓이")
                && !flat.contains("세변") && !flat.contains("헤론")
                // 벡터 삼각형 넓이는 뒤 분기가 맡습니다.
                && !flat.contains("벡터삼각형넓이")
                && !flat.contains("싫")) {
            java.util.regex.Matcher tri = java.util.regex.Pattern
                    .compile("밑변(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)"
                            + "높이(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (!tri.find()) {
                // "높이 4미터 밑변 6미터"처럼 순서를 바꿔 말해도 읽습니다.
                java.util.regex.Matcher tri2 = java.util.regex.Pattern
                        .compile("높이(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)"
                                + "밑변(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)")
                        .matcher(flat);
                if (tri2.find()) {
                    double height2 = Double.parseDouble(tri2.group(1))
                            / ("미터".equals(tri2.group(2)) ? 1 : 100);
                    double base2 = Double.parseDouble(tri2.group(3))
                            / ("미터".equals(tri2.group(4)) ? 1 : 100);
                    r.reply = base2 <= 0 || height2 <= 0
                            ? "밑변과 높이를 다시 말해 주세요."
                            : "밑변 " + round2(base2) + "미터, 높이 "
                            + round2(height2) + "미터 삼각형 넓이는 "
                            + round2(base2 * height2 / 2) + "제곱미터예요.";
                    return r;
                }
                tri.reset();
            }
            if (tri.find()) {
                double base = Double.parseDouble(tri.group(1))
                        / ("미터".equals(tri.group(2)) ? 1 : 100);
                double height = Double.parseDouble(tri.group(3))
                        / ("미터".equals(tri.group(4)) ? 1 : 100);
                r.reply = base <= 0 || height <= 0
                        ? "밑변과 높이를 다시 말해 주세요."
                        : "밑변 " + round2(base) + "미터, 높이 "
                        + round2(height) + "미터 삼각형 넓이는 "
                        + round2(base * height / 2) + "제곱미터예요.";
            } else {
                r.reply = "밑변과 높이를 함께 말해 주세요. 예를 들면 "
                        + "밑변 6미터 높이 4미터 삼각형 넓이예요.";
            }
            return r;
        }
        if (flat.contains("부피") && !flat.contains("싫")
                && !flat.contains("원기둥") && !flat.contains("원뿔")
                && !flat.contains("구부피")
                && !flat.contains("구의부피")) {
            java.util.regex.Matcher vol = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)"
                            + "(?:가로|세로|높이)?"
                            + "(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)"
                            + "(?:가로|세로|높이)?"
                            + "(\\d+(?:\\.\\d+)?)(센티미터|미터|cm)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (vol.find()) {
                double a = Double.parseDouble(vol.group(1))
                        / ("미터".equals(vol.group(2)) ? 1 : 100);
                double b = Double.parseDouble(vol.group(3))
                        / ("미터".equals(vol.group(4)) ? 1 : 100);
                double c = Double.parseDouble(vol.group(5))
                        / ("미터".equals(vol.group(6)) ? 1 : 100);
                r.reply = a <= 0 || b <= 0 || c <= 0
                        ? "가로·세로·높이를 다시 말해 주세요."
                        : "가로 " + round2(a) + "미터, 세로 " + round2(b)
                        + "미터, 높이 " + round2(c) + "미터 부피는 "
                        + round2(a * b * c) + "세제곱미터예요.";
            } else {
                r.reply = "가로·세로·높이를 함께 말해 주세요. 예를 들면 "
                        + "가로 2미터 세로 3미터 높이 4미터 부피예요.";
            }
            return r;
        }
        // 비율 나누기(17차 추가): "100을 3대2 비율로 나누면 얼마",
        // "3대2 비율 몇 퍼센트"를 계산만 합니다.
        if (flat.contains("비율") && !flat.contains("싫")
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금")) {
            java.util.regex.Matcher ratio = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)대(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (ratio.find()) {
                double a = Double.parseDouble(ratio.group(1));
                double b = Double.parseDouble(ratio.group(2));
                if (a <= 0 || b <= 0) {
                    r.reply = "비율을 다시 말해 주세요. 예를 들면 "
                            + "3대2 비율이에요.";
                    return r;
                }
                String before = flat.substring(0, ratio.start());
                java.util.regex.Matcher total = java.util.regex.Pattern
                        .compile("(\\d+(?:\\.\\d+)?)(?:을|를)?$")
                        .matcher(before);
                if (total.find() && (flat.contains("나누") || flat.contains("얼마"))) {
                    double sum = Double.parseDouble(total.group(1));
                    r.reply = round2(sum) + "을 " + round2(a) + "대"
                            + round2(b) + " 비율로 나누면 "
                            + round2(sum * a / (a + b)) + "과 "
                            + round2(sum * b / (a + b)) + "이에요. "
                            + "계산만 해 드렸어요.";
                } else {
                    r.reply = round2(a) + "대" + round2(b) + " 비율은 "
                            + round2(a * 100 / (a + b)) + "퍼센트와 "
                            + round2(b * 100 / (a + b)) + "퍼센트예요.";
                }
                return r;
            }
            r.reply = "비율을 함께 말해 주세요. 예를 들면 "
                    + "100을 3대2 비율로 나누면 얼마예요.";
            return r;
        }
        // 할인율 역산(17차 추가): "2만원이 16000원이면 할인율 얼마",
        // "2만원이 16000원이면 몇 퍼센트 할인"을 계산만 합니다.
        if ((flat.contains("할인율")
                || (flat.contains("몇퍼센트") && flat.contains("할인")))
                && !flat.contains("싫") && !flat.contains("결제")
                && !flat.contains("주문") && !flat.contains("송금")
                && !flat.contains("매수") && !flat.contains("매도")) {
            java.util.List<Long> amounts = wonAmounts(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (amounts.size() >= 2) {
                // 먼저 말한 값을 할인 전, 나중 값을 할인 뒤로 봅니다.
                long beforePrice = amounts.get(0);
                long afterPrice = amounts.get(1);
                if (beforePrice <= 0 || afterPrice >= beforePrice) {
                    r.reply = "할인 전 값보다 할인 뒤 값이 작아야 해요. "
                            + "예를 들면 2만원이 16000원이면 할인율 얼마예요.";
                } else {
                    double rate = (beforePrice - afterPrice) * 100.0
                            / beforePrice;
                    r.reply = beforePrice + "원이 " + afterPrice
                            + "원이면 할인율은 약 " + round2(rate)
                            + "퍼센트예요. 계산만 해 드렸어요.";
                }
            } else {
                r.reply = "할인 전 값과 할인 뒤 값을 함께 말해 주세요. "
                        + "예를 들면 2만원이 16000원이면 할인율 얼마예요.";
            }
            return r;
        }
        // 연비 계산(17차 추가): "30리터로 450킬로미터 가면 연비 얼마"
        // 계산만 하고 주유·결제는 실행하지 않습니다.
        if (flat.contains("연비") && !flat.contains("싫")
                && !flat.contains("결제") && !flat.contains("주문")) {
            java.util.regex.Matcher fuel = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)리터로"
                            + "(\\d+(?:\\.\\d+)?)(?:킬로미터|km)")
                    .matcher(flat);
            java.util.regex.Matcher fuel2 = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)(?:킬로미터|km)"
                            + "(\\d+(?:\\.\\d+)?)리터")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            double liters = -1;
            double km = -1;
            if (fuel.find()) {
                liters = Double.parseDouble(fuel.group(1));
                km = Double.parseDouble(fuel.group(2));
            } else if (fuel2.find()) {
                km = Double.parseDouble(fuel2.group(1));
                liters = Double.parseDouble(fuel2.group(2));
            }
            if (liters > 0 && km > 0) {
                r.reply = round2(liters) + "리터로 " + round2(km)
                        + "킬로미터 가면 연비는 리터당 약 "
                        + round2(km / liters) + "킬로미터예요.";
            } else {
                r.reply = "쓴 기름과 간 거리를 함께 말해 주세요. "
                        + "예를 들면 30리터로 450킬로미터 가면 연비 얼마예요.";
            }
            return r;
        }
        // 제곱·세제곱(17차 추가): "5의 제곱 얼마", "마이너스 3의 제곱",
        // "2 세제곱 얼마"를 읽습니다. 제곱미터는 넓이 분기가 맡습니다.
        if ((flat.contains("제곱") || flat.contains("세제곱"))
                && !flat.contains("제곱미터") && !flat.contains("세제곱미터")
                && !flat.contains("제곱근")
                // 복소수 제곱·세제곱은 뒤 분기가 맡습니다. 여기서
                // 가로채면 숫자 안내만 하고 계산에 닿지 못합니다.
                && !flat.contains("복소수제곱")
                && !flat.contains("복소수세제곱")
                && !flat.contains("복소수네제곱")
                && !flat.contains("복소수다섯제곱")
                && !flat.contains("싫")) {
            java.util.regex.Matcher power = java.util.regex.Pattern
                    .compile("(마이너스)?(\\d+(?:\\.\\d+)?)의?"
                            + "(세제곱|제곱)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (power.find()) {
                double v = Double.parseDouble(power.group(2));
                if (power.group(1) != null) v = -v;
                boolean cube = power.group(3).equals("세제곱");
                if (Math.abs(v) > 10000) {
                    r.reply = "숫자가 너무 커요. 10000 안으로 말해 주세요.";
                } else {
                    double out = cube ? v * v * v : v * v;
                    r.reply = round2(v) + "의 " + power.group(3)
                            + "은 " + round2(out) + "이에요.";
                }
                return r;
            }
            r.reply = "숫자와 함께 말해 주세요. 예를 들면 5의 제곱 얼마예요.";
            return r;
        }
        // 최빈값·범위(19차 추가): "1, 2, 2, 3 최빈값 얼마",
        // "10, 30, 20 범위 얼마"를 읽고, 둘 다 물으면 둘 다 답합니다.
        // 기온·수명 같은 일반 질문은 계산으로 보지 않습니다.
        if ((flat.contains("최빈값")
                || (flat.contains("범위") && (flat.contains("범위얼마")
                    || flat.contains("범위계산") || flat.contains("범위는"))))
                && !flat.contains("기온") && !flat.contains("수명")
                && !flat.contains("싫") && text != null) {
            java.util.List<Double> values = numberList(text);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() > 20) {
                r.reply = "숫자는 20개까지만 세어 드려요. "
                        + "줄여서 다시 말해 주세요.";
                return r;
            }
            if (values.size() < 2) {
                r.reply = "숫자를 두 개 이상 함께 말해 주세요. "
                        + "예를 들면 1, 2, 2, 3 최빈값 얼마예요.";
                return r;
            }
            StringBuilder sb = new StringBuilder();
            sb.append(values.size()).append("개 숫자의 ");
            boolean wrote = false;
            if (flat.contains("최빈값")) {
                java.util.Map<Double, Integer> counts =
                        new java.util.LinkedHashMap<>();
                for (double v : values) {
                    counts.put(v, counts.getOrDefault(v, 0) + 1);
                }
                int best = 0;
                for (int c : counts.values()) best = Math.max(best, c);
                java.util.List<String> modes =
                        new java.util.ArrayList<>();
                for (java.util.Map.Entry<Double, Integer> e
                        : counts.entrySet()) {
                    if (e.getValue() == best) {
                        modes.add(round2(e.getKey()));
                    }
                }
                sb.append(best == 1
                        ? "최빈값은 없어요. 모두 한 번씩 나와요"
                        : "최빈값은 " + String.join(", ", modes)
                                + "(" + best + "번)");
                wrote = true;
            }
            if (flat.contains("범위")) {
                double max = values.get(0);
                double min = values.get(0);
                for (double v : values) {
                    max = Math.max(max, v);
                    min = Math.min(min, v);
                }
                if (wrote) sb.append(", ");
                sb.append("범위는 ").append(round2(max - min));
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 분수 계산·약분(19차 추가): "2분의 1 더하기 3분의 1 얼마",
        // "6분의 4 약분"을 읽습니다. 분모가 0이면 안내만 합니다.
        if (flat.contains("분의") && !flat.contains("싫")) {
            java.util.regex.Matcher fm = java.util.regex.Pattern
                    .compile("(\\d+)분의(\\d+)").matcher(flat);
            java.util.List<long[]> fractions =
                    new java.util.ArrayList<>();
            while (fm.find()) {
                if (fm.group(1).length() > 6
                        || fm.group(2).length() > 6) {
                    fractions.add(new long[]{0, 0});
                } else {
                    fractions.add(new long[]{
                            Long.parseLong(fm.group(1)),
                            Long.parseLong(fm.group(2))});
                }
            }
            boolean reduce = flat.contains("약분");
            boolean hasOp = flat.contains("더하기") || flat.contains("빼기")
                    || flat.contains("곱하기") || flat.contains("나누기")
                    || flat.contains("더하면") || flat.contains("빼면")
                    || flat.contains("곱하면") || flat.contains("나누면");
            if (!fractions.isEmpty() && (reduce || hasOp)) {
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                for (long[] f : fractions) {
                    if (f[0] == 0 || f[0] > 100000 || f[1] > 100000) {
                        r.reply = "분모는 0이 아닌 숫자로 말해 주세요. "
                                + "예를 들면 2분의 1 더하기 3분의 1이에요.";
                        return r;
                    }
                }
                if (reduce && fractions.size() == 1) {
                    long den = fractions.get(0)[0];
                    long num = fractions.get(0)[1];
                    long g = gcdLong(den, num);
                    r.reply = den + "분의 " + num + "을 약분하면 "
                            + (den / g) + "분의 " + (num / g) + "이에요.";
                    return r;
                }
                if (fractions.size() >= 2 && hasOp) {
                    long d1 = fractions.get(0)[0];
                    long n1 = fractions.get(0)[1];
                    long d2 = fractions.get(1)[0];
                    long n2 = fractions.get(1)[1];
                    long den;
                    long num;
                    String op;
                    if (flat.contains("더하기") || flat.contains("더하면")) {
                        den = d1 * d2; num = n1 * d2 + n2 * d1; op = "더하기";
                    } else if (flat.contains("빼기")
                            || flat.contains("빼면")) {
                        den = d1 * d2; num = n1 * d2 - n2 * d1; op = "빼기";
                    } else if (flat.contains("곱하기")
                            || flat.contains("곱하면")) {
                        den = d1 * d2; num = n1 * n2; op = "곱하기";
                    } else {
                        if (n2 == 0) {
                            r.reply = "0인 분수로는 나눌 수 없어요. "
                                    + "다른 숫자로 말해 주세요.";
                            return r;
                        }
                        den = d1 * n2; num = n1 * d2; op = "나누기";
                    }
                    long g = gcdLong(Math.abs(den), Math.abs(num));
                    if (g > 1) { den /= g; num /= g; }
                    r.reply = d1 + "분의 " + n1 + " " + op + " "
                            + d2 + "분의 " + n2 + "은 "
                            + (num == 0 ? "0이에요."
                                    : den + "분의 " + num + ", 약 "
                                            + round2((double) num / den)
                                            + "이에요.");
                    return r;
                }
                r.reply = "분수를 두 개와 더하기·빼기·곱하기·나누기 중 "
                        + "하나를 함께 말해 주세요. 예를 들면 2분의 1 "
                        + "더하기 3분의 1이에요.";
                return r;
            }
        }
        // 여각·보각·삼각형 나머지 각(19차 추가): 각도 계산만 합니다.
        if ((flat.contains("여각") || flat.contains("보각")
                || (flat.contains("삼각형")
                    && (flat.contains("나머지각")
                        || flat.contains("세번째각")
                        || flat.contains("세번째각도"))))
                && !flat.contains("싫")) {
            java.util.regex.Matcher am = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)도").matcher(flat);
            java.util.List<Double> angles = new java.util.ArrayList<>();
            while (am.find()) angles.add(Double.parseDouble(am.group(1)));
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (flat.contains("삼각형") && angles.size() >= 2) {
                double rest = 180 - angles.get(0) - angles.get(1);
                r.reply = rest > 0
                        ? "삼각형 두 각이 " + round2(angles.get(0))
                                + "도와 " + round2(angles.get(1))
                                + "도이면 나머지 각은 " + round2(rest)
                                + "도예요."
                        : "두 각의 합이 180도보다 작아야 해요. "
                                + "각도를 다시 말해 주세요.";
                return r;
            }
            if (!angles.isEmpty() && angles.get(0) > 0) {
                double a = angles.get(0);
                if (flat.contains("여각")) {
                    r.reply = a < 90
                            ? round2(a) + "도의 여각은 "
                                    + round2(90 - a) + "도예요."
                            : "여각은 90도보다 작은 각에서 구해요. "
                                    + "각도를 다시 말해 주세요.";
                    return r;
                }
                if (flat.contains("보각")) {
                    r.reply = a < 180
                            ? round2(a) + "도의 보각은 "
                                    + round2(180 - a) + "도예요."
                            : "보각은 180도보다 작은 각에서 구해요. "
                                    + "각도를 다시 말해 주세요.";
                    return r;
                }
            }
            r.reply = "각도와 함께 말해 주세요. 예를 들면 30도 여각 "
                    + "얼마, 삼각형 두 각 50도 60도 나머지 각이에요.";
            return r;
        }
        // 거듭제곱(19차 추가): "2의 10승 얼마"를 읽습니다.
        // 제곱·세제곱은 앞 분기가 맡습니다.
        if (flat.contains("승") && !flat.contains("싫")
                && !flat.contains("승객") && !flat.contains("승리")
                && !flat.contains("승인")) {
            java.util.regex.Matcher pm = java.util.regex.Pattern
                    .compile("(마이너스)?(\\d+(?:\\.\\d+)?)의(\\d+)승")
                    .matcher(flat);
            if (pm.find()) {
                double base = Double.parseDouble(pm.group(2));
                if (pm.group(1) != null) base = -base;
                int exp = pm.group(3).length() > 2 ? 999
                        : Integer.parseInt(pm.group(3));
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                double out = Math.pow(base, exp);
                r.reply = exp > 30 || Math.abs(base) > 1000
                        || !Double.isFinite(out)
                        ? "숫자가 너무 커요. 지수는 30까지로 말해 주세요. "
                                + "예를 들면 2의 10승 얼마예요."
                        : round2(base) + "의 " + exp + "승은 "
                                + round2(out) + "이에요.";
                return r;
            }
        }
        // 진법 변환(19차 추가): "2진수 1010을 10진수로",
        // "255를 16진수로 바꿔 줘"를 읽습니다.
        if (flat.contains("진수") && !flat.contains("싫")) {
            java.util.regex.Matcher bm = java.util.regex.Pattern
                    .compile("(2|8|10|16)진수([0-9a-f]+)(?:을|를)?"
                            + "(2|8|10|16)진수")
                    .matcher(flat);
            java.util.regex.Matcher bm2 = java.util.regex.Pattern
                    .compile("(\\d+)(?:을|를)?(2|8|16)진수로")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            int fromBase = -1;
            int toBase = -1;
            String digits = null;
            if (bm.find()) {
                fromBase = Integer.parseInt(bm.group(1));
                digits = bm.group(2);
                toBase = Integer.parseInt(bm.group(3));
            } else if (bm2.find()) {
                fromBase = 10;
                digits = bm2.group(1);
                toBase = Integer.parseInt(bm2.group(2));
            }
            if (digits != null) {
                try {
                    long value = Long.parseLong(digits, fromBase);
                    if (value > Integer.MAX_VALUE) {
                        r.reply = "숫자가 너무 커요. 더 작은 숫자로 "
                                + "말해 주세요.";
                    } else {
                        r.reply = fromBase + "진수 "
                                + digits.toUpperCase(java.util.Locale.US)
                                + "은 " + toBase + "진수로 "
                                + Long.toString(value, toBase)
                                        .toUpperCase(java.util.Locale.US)
                                + "이에요.";
                    }
                } catch (NumberFormatException e) {
                    r.reply = fromBase + "진수에 없는 숫자가 있어요. "
                            + "예를 들면 2진수 1010을 10진수로예요.";
                }
                return r;
            }
            r.reply = "진법과 숫자를 함께 말해 주세요. 예를 들면 "
                    + "2진수 1010을 10진수로, 255를 16진수로 바꿔 줘예요.";
            return r;
        }
        // 부가세 계산(19차 추가): 10퍼센트 계산만 합니다.
        // 결제·주문·송금 문구와 섞이면 계산으로 우회하지 않습니다.
        if (flat.contains("부가세") && !flat.contains("싫")
                && !flat.contains("결제") && !flat.contains("주문")
                && !flat.contains("송금") && !flat.contains("매수")
                && !flat.contains("매도")) {
            java.util.List<Long> amounts = wonAmounts(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (amounts.isEmpty()) {
                r.reply = "금액과 함께 말해 주세요. 예를 들면 만원 "
                        + "부가세 얼마, 11000원 부가세 빼면 얼마예요.";
                return r;
            }
            long amount = amounts.get(0);
            // "부가세 포함 만원"은 합계에서 빼고, "만원에 부가세
            // 포함하면 얼마"는 더합니다.
            if (flat.contains("빼면") || flat.contains("제외")
                    || flat.contains("포함금액") || flat.contains("포함된")
                    || (flat.contains("포함") && !flat.contains("포함하면")
                        && !flat.contains("포함해"))) {
                long supply = Math.round(amount / 1.1);
                r.reply = amount + "원에서 부가세를 빼면 공급가액은 약 "
                        + supply + "원, 부가세는 약 "
                        + (amount - supply) + "원이에요. "
                        + "10퍼센트 기준 계산만 해 드렸어요.";
            } else {
                long tax = Math.round(amount * 0.1);
                r.reply = amount + "원의 부가세는 " + tax
                        + "원, 합치면 " + (amount + tax)
                        + "원이에요. 10퍼센트 기준 계산만 해 드렸어요.";
            }
            return r;
        }
        // 데이터 단위 변환(19차 추가): "1기가 몇 메가",
        // "500메가 몇 기가"를 1000 기준으로 읽습니다.
        if ((flat.contains("기가") || flat.contains("메가")
                || flat.contains("테라") || flat.contains("킬로바이트"))
                && (flat.contains("몇") || flat.contains("바꿔")
                    || flat.contains("얼마"))
                && !flat.contains("싫")) {
            String[][] dataUnits = {
                    {"테라바이트", "1000000000000"}, {"테라", "1000000000000"},
                    {"기가바이트", "1000000000"}, {"기가", "1000000000"},
                    {"메가바이트", "1000000"}, {"메가", "1000000"},
                    {"킬로바이트", "1000"}, {"바이트", "1"}};
            java.util.regex.Matcher dmData = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)"
                            + "(테라바이트|테라|기가바이트|기가|메가바이트|메가"
                            + "|킬로바이트|바이트)")
                    .matcher(flat);
            if (dmData.find()) {
                String after = flat.substring(dmData.end());
                String targetName = null;
                double targetScale = 0;
                double sourceScale = 0;
                for (String[] u : dataUnits) {
                    if (u[0].equals(dmData.group(2))) {
                        sourceScale = Double.parseDouble(u[1]);
                    }
                    if (targetName == null && after.contains(u[0])
                            && !u[0].equals(dmData.group(2))) {
                        targetName = u[0];
                        targetScale = Double.parseDouble(u[1]);
                    }
                }
                if (targetName != null && sourceScale > 0) {
                    double v = Double.parseDouble(dmData.group(1));
                    Result r = new Result();
                    r.mode = FeatureCatalog.VOICE;
                    r.reply = round2(v) + dmData.group(2) + "는 약 "
                            + round2(v * sourceScale / targetScale)
                            + targetName + "예요. "
                            + "1000씩 나누는 표기 기준이에요.";
                    return r;
                }
            }
        }
        // 두 시각 사이 시간(19차 추가):
        // "3시 20분에서 5시 10분까지 몇 분"을 읽습니다.
        if ((flat.contains("에서") || flat.contains("부터"))
                && flat.contains("까지")
                && (flat.contains("몇분") || flat.contains("몇시간")
                    || flat.contains("얼마나"))
                && !flat.contains("알람") && !flat.contains("싫")) {
            java.util.regex.Matcher tm = java.util.regex.Pattern
                    .compile("(\\d{1,2})시(?:(\\d{1,2})분)?(?:에서|부터)"
                            + "(\\d{1,2})시(?:(\\d{1,2})분)?까지")
                    .matcher(flat);
            if (tm.find()) {
                int startMin = Integer.parseInt(tm.group(1)) * 60
                        + (tm.group(2) == null ? 0
                                : Integer.parseInt(tm.group(2)));
                int endMin = Integer.parseInt(tm.group(3)) * 60
                        + (tm.group(4) == null ? 0
                                : Integer.parseInt(tm.group(4)));
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (Integer.parseInt(tm.group(1)) > 24
                        || Integer.parseInt(tm.group(3)) > 24
                        || (tm.group(2) != null
                            && Integer.parseInt(tm.group(2)) > 59)
                        || (tm.group(4) != null
                            && Integer.parseInt(tm.group(4)) > 59)) {
                    r.reply = "시각을 다시 말해 주세요. 예를 들면 "
                            + "3시 20분에서 5시 10분까지 몇 분이에요.";
                    return r;
                }
                int diff = endMin - startMin;
                boolean nextHalfDay = false;
                if (diff < 0) {
                    diff += 12 * 60;
                    nextHalfDay = true;
                }
                r.reply = "두 시각 사이는 " + (diff / 60) + "시간 "
                        + (diff % 60) + "분, 모두 " + diff + "분이에요."
                        + (nextHalfDay
                                ? " 끝 시각이 더 빨라 12시간 뒤로 봤어요."
                                : "");
                return r;
            }
        }
        // 조합·순열 경우의 수(19차 추가): 계산만 합니다.
        if ((flat.contains("경우의수")
                || (flat.contains("조합") && !flat.contains("조합원")
                    && !flat.contains("조합장"))
                || flat.contains("순열"))
                && !flat.contains("싫")) {
            java.util.regex.Matcher cm = java.util.regex.Pattern
                    .compile("(\\d+)(?:개|명)?중(\\d+)(?:개|명)?")
                    .matcher(flat);
            java.util.regex.Matcher cm2 = java.util.regex.Pattern
                    .compile("(\\d+)(?:개|명)?(?:줄서|줄세우|순열)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (cm.find()) {
                int n = cm.group(1).length() > 3 ? 9999
                        : Integer.parseInt(cm.group(1));
                int k = cm.group(2).length() > 3 ? 9999
                        : Integer.parseInt(cm.group(2));
                boolean order = flat.contains("순열")
                        || flat.contains("줄세우") || flat.contains("순서");
                if (n > 20 || k > n || k < 0) {
                    r.reply = "전체는 20개까지, 고르는 수는 전체보다 "
                            + "크지 않게 말해 주세요. 예를 들면 5개 중 "
                            + "2개 고르는 경우의 수예요.";
                    return r;
                }
                long out = 1;
                if (order) {
                    for (int i = 0; i < k; i++) out *= (n - i);
                } else {
                    int kk = Math.min(k, n - k);
                    for (int i = 1; i <= kk; i++) {
                        out = out * (n - kk + i) / i;
                    }
                }
                r.reply = n + "개 중 " + k + "개를 "
                        + (order ? "순서까지 정해 고르는" : "고르는")
                        + " 경우의 수는 " + out + "가지예요.";
                return r;
            }
            if (cm2.find()) {
                int n = cm2.group(1).length() > 3 ? 9999
                        : Integer.parseInt(cm2.group(1));
                if (n > 20) {
                    r.reply = "20개까지만 계산할 수 있어요. "
                            + "예를 들면 5명 줄 서는 경우의 수예요.";
                    return r;
                }
                long out = 1;
                for (int i = 2; i <= n; i++) out *= i;
                r.reply = n + "개를 줄 세우는 경우의 수는 "
                        + out + "가지예요.";
                return r;
            }
            r.reply = "전체 수와 고르는 수를 함께 말해 주세요. "
                    + "예를 들면 5개 중 2개 고르는 경우의 수예요.";
            return r;
        }
        // 표준편차·분산(20차 추가): "2, 4, 4, 4, 5, 5, 7, 9 표준편차
        // 얼마"를 읽습니다. 모집단 기준이며, "분산투자" 같은 금융
        // 말은 계산으로 보지 않습니다.
        if ((flat.contains("표준편차")
                || (flat.contains("분산") && !flat.contains("분산투자")
                    && (flat.contains("얼마") || flat.contains("계산")
                        || flat.contains("구해"))))
                && !flat.contains("싫") && !flat.contains("기온")
                && text != null) {
            java.util.List<Double> values = numberList(text);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (values.size() < 2 || values.size() > 20) {
                r.reply = "숫자를 두 개에서 스무 개까지 함께 말해 주세요. "
                        + "예를 들면 2, 4, 4, 4, 5, 5, 7, 9 "
                        + "표준편차 얼마예요.";
                return r;
            }
            double mean = 0;
            for (double v : values) mean += v;
            mean /= values.size();
            double variance = 0;
            for (double v : values) variance += (v - mean) * (v - mean);
            variance /= values.size();
            StringBuilder sb = new StringBuilder();
            sb.append(values.size()).append("개 숫자의 평균은 ")
                    .append(round2(mean));
            if (flat.contains("분산")) {
                sb.append(", 분산은 ").append(round2(variance));
            }
            if (flat.contains("표준편차")) {
                sb.append(", 표준편차는 ")
                        .append(round2(Math.sqrt(variance)));
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 소인수분해(20차 추가): "60 소인수분해"를 읽습니다.
        if (flat.contains("소인수분해") && !flat.contains("싫")) {
            java.util.regex.Matcher fm2 = java.util.regex.Pattern
                    .compile("(\\d+)소인수분해|소인수분해(\\d+)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            String digits = null;
            if (fm2.find()) {
                digits = fm2.group(1) != null
                        ? fm2.group(1) : fm2.group(2);
            }
            if (digits == null || digits.length() > 10) {
                r.reply = "숫자와 함께 말해 주세요. 예를 들면 "
                        + "60 소인수분해예요.";
                return r;
            }
            long n = Long.parseLong(digits);
            if (n < 2 || n > 1000000000L) {
                r.reply = "2부터 다섯 자리까지의 숫자로 말해 주세요. "
                        + "예를 들면 60 소인수분해예요.";
                return r;
            }
            long rest = n;
            StringBuilder sb = new StringBuilder();
            for (long p = 2; p * p <= rest; p += (p == 2 ? 1 : 2)) {
                while (rest % p == 0) {
                    if (sb.length() > 0) sb.append(" 곱하기 ");
                    sb.append(p);
                    rest /= p;
                }
            }
            if (rest > 1) {
                if (sb.length() > 0) sb.append(" 곱하기 ");
                sb.append(rest);
            }
            r.reply = n + "을 소인수분해하면 " + sb + "이에요."
                    + (sb.toString().equals(String.valueOf(n))
                            ? " 소수라 더 나눌 수 없어요." : "");
            return r;
        }
        // 약수(20차 추가): "12 약수 몇 개", "12의 약수 보여 줘"를
        // 읽습니다. "계약수" 같은 말 속 조각으로는 보지 않습니다.
        if (flat.contains("약수") && !flat.contains("싫")) {
            java.util.regex.Matcher dv = java.util.regex.Pattern
                    .compile("(\\d+)의?약수").matcher(flat);
            if (dv.find()) {
                Result r = new Result();
                r.mode = FeatureCatalog.VOICE;
                if (dv.group(1).length() > 6) {
                    r.reply = "숫자가 너무 커요. 10만 안으로 "
                            + "말해 주세요. 예를 들면 12 약수 몇 개예요.";
                    return r;
                }
                long n = Long.parseLong(dv.group(1));
                if (n < 1 || n > 100000) {
                    r.reply = "1부터 다섯 자리까지의 숫자로 말해 주세요. "
                            + "예를 들면 12 약수 몇 개예요.";
                    return r;
                }
                java.util.List<Long> divisors =
                        new java.util.ArrayList<>();
                long sum = 0;
                for (long d = 1; d * d <= n; d++) {
                    if (n % d == 0) {
                        divisors.add(d);
                        sum += d;
                        if (d * d != n) sum += n / d;
                    }
                }
                java.util.List<Long> all = new java.util.ArrayList<>();
                for (long d : divisors) all.add(d);
                for (int i = divisors.size() - 1; i >= 0; i--) {
                    long other = n / divisors.get(i);
                    if (other != divisors.get(i)) all.add(other);
                }
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < all.size(); i++) {
                    if (i > 0) sb.append(", ");
                    sb.append(all.get(i));
                }
                r.reply = n + "의 약수는 " + sb + "로 모두 "
                        + all.size() + "개, 합은 " + sum + "이에요.";
                return r;
            }
        }
        // 절댓값(20차 추가): "마이너스 5 절댓값 얼마"를 읽습니다.
        // "절대값"으로 잘못 말해도 같은 말로 봅니다.
        if ((flat.contains("절댓값") || flat.contains("절대값"))
                && !flat.contains("싫")) {
            java.util.regex.Matcher ab = java.util.regex.Pattern
                    .compile("(마이너스|-)?(\\d+(?:\\.\\d+)?)의?"
                            + "(?:절댓값|절대값)"
                            + "|(?:절댓값|절대값)(마이너스|-)?"
                            + "(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (ab.find()) {
                boolean negative = ab.group(1) != null
                        || ab.group(3) != null;
                double v = Double.parseDouble(ab.group(2) != null
                        ? ab.group(2) : ab.group(4));
                if (negative) v = -v;
                r.reply = round2(v) + "의 절댓값은 "
                        + round2(Math.abs(v)) + "이에요.";
                return r;
            }
            r.reply = "숫자와 함께 말해 주세요. 예를 들면 "
                    + "마이너스 5 절댓값 얼마예요.";
            return r;
        }
        // 반올림·올림·내림(20차 추가): "3.14159 소수 둘째 자리에서
        // 반올림", "1234 십의 자리에서 반올림"을 읽습니다.
        // "내림차순", "올림피아" 같은 말은 계산으로 보지 않습니다.
        if ((flat.contains("반올림")
                || ((flat.contains("올림") || flat.contains("내림"))
                    && flat.contains("자리")))
                && !flat.contains("싫")) {
            java.util.regex.Matcher rd = java.util.regex.Pattern
                    .compile("(마이너스|-)?(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            double scale = 0;
            String place = null;
            String[][] places = {
                    {"소수첫째자리", "10"}, {"소수점첫째자리", "10"},
                    {"소수둘째자리", "100"}, {"소수점둘째자리", "100"},
                    {"소수셋째자리", "1000"}, {"소수점셋째자리", "1000"},
                    {"일의자리", "1"}, {"십의자리", "0.1"},
                    {"백의자리", "0.01"}, {"천의자리", "0.001"}};
            for (String[] p : places) {
                if (flat.contains(p[0])) {
                    place = p[0];
                    scale = Double.parseDouble(p[1]);
                    break;
                }
            }
            if (!rd.find() || place == null) {
                r.reply = "숫자와 자리를 함께 말해 주세요. 예를 들면 "
                        + "3.14159 소수 둘째 자리에서 반올림이에요.";
                return r;
            }
            double v = Double.parseDouble(rd.group(2));
            if (rd.group(1) != null) v = -v;
            double out;
            String how;
            if (flat.contains("반올림")) {
                out = Math.signum(v)
                        * Math.round(Math.abs(v) * scale) / scale;
                how = "반올림";
            } else if (flat.contains("올림")) {
                out = Math.ceil(v * scale) / scale;
                how = "올림";
            } else {
                out = Math.floor(v * scale) / scale;
                how = "내림";
            }
            r.reply = round2(v) + "을 " + place + "에서 " + how
                    + "하면 " + round2(out) + "이에요.";
            return r;
        }
        // 내각의 합·대각선 개수(22차 추가): "오각형 내각의 합",
        // "육각형 대각선 몇 개"를 읽습니다.
        if ((flat.contains("내각")
                || (flat.contains("대각선") && flat.contains("각형")))
                && !flat.contains("싫")) {
            int sides = 0;
            java.util.regex.Matcher pg = java.util.regex.Pattern
                    .compile("(\\d+)각형").matcher(flat);
            if (pg.find() && pg.group(1).length() <= 3) {
                sides = Integer.parseInt(pg.group(1));
            } else {
                String[][] names = {{"십이각형", "12"}, {"십일각형", "11"},
                        {"삼각형", "3"}, {"사각형", "4"}, {"오각형", "5"},
                        {"육각형", "6"}, {"칠각형", "7"}, {"팔각형", "8"},
                        {"구각형", "9"}, {"십각형", "10"}};
                for (String[] nm : names) {
                    if (flat.contains(nm[0])) {
                        sides = Integer.parseInt(nm[1]);
                        break;
                    }
                }
            }
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (sides < 3 || sides > 100) {
                r.reply = "몇 각형인지 함께 말해 주세요. 예를 들면 "
                        + "오각형 내각의 합이에요.";
                return r;
            }
            StringBuilder sb = new StringBuilder();
            sb.append(sides).append("각형의 ");
            boolean wrote = false;
            if (flat.contains("내각")) {
                sb.append("내각의 합은 ")
                        .append((sides - 2) * 180).append("도");
                wrote = true;
                if (flat.contains("정다각형") || flat.contains("한내각")
                        || flat.contains("내각하나")
                        || flat.contains("내각한개")) {
                    sb.append(", 한 내각은 약 ")
                            .append(round2((sides - 2) * 180.0 / sides))
                            .append("도");
                }
            }
            if (flat.contains("대각선")) {
                if (wrote) sb.append(", ");
                sb.append("대각선은 ")
                        .append(sides * (sides - 3) / 2).append("개");
            }
            sb.append("예요.");
            r.reply = sb.toString();
            return r;
        }
        // 등차수열(22차 추가): "등차수열 첫째 항 2 공차 3 10번째 항
        // 얼마", 합까지 물으면 합도 답합니다.
        if ((flat.contains("등차수열")
                || (flat.contains("공차") && flat.contains("항")))
                && !flat.contains("싫")) {
            java.util.regex.Matcher fa = java.util.regex.Pattern
                    .compile("(?:첫째항|첫항)(마이너스|-)?"
                            + "(\\d+(?:\\.\\d+)?)").matcher(flat);
            java.util.regex.Matcher cd = java.util.regex.Pattern
                    .compile("공차(마이너스|-)?(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            java.util.regex.Matcher nn = java.util.regex.Pattern
                    .compile("(\\d+)(?:번째항|째항|항까지)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (!fa.find() || !cd.find() || !nn.find()
                    || nn.group(1).length() > 4) {
                r.reply = "첫째 항, 공차, 몇 번째 항인지 함께 말해 "
                        + "주세요. 예를 들면 등차수열 첫째 항 2 공차 3 "
                        + "10번째 항 얼마예요.";
                return r;
            }
            double first = Double.parseDouble(fa.group(2))
                    * (fa.group(1) != null ? -1 : 1);
            double diff = Double.parseDouble(cd.group(2))
                    * (cd.group(1) != null ? -1 : 1);
            int nth = Integer.parseInt(nn.group(1));
            double term = first + (nth - 1) * diff;
            if (nth < 1 || nth > 1000 || Math.abs(term) > 1e15) {
                r.reply = "항은 1000번째까지만 계산할 수 있어요.";
                return r;
            }
            StringBuilder sb = new StringBuilder();
            sb.append("등차수열 ").append(nth).append("번째 항은 ")
                    .append(round2(term));
            if (flat.contains("합")) {
                double sum = nth * (2 * first + (nth - 1) * diff) / 2;
                sb.append(", ").append(nth).append("항까지 합은 ")
                        .append(round2(sum));
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 등비수열(22차 추가): "등비수열 첫째 항 3 공비 2 5번째 항
        // 얼마", 합까지 물으면 합도 답합니다.
        if ((flat.contains("등비수열")
                || (flat.contains("공비") && flat.contains("항")))
                && !flat.contains("싫")) {
            java.util.regex.Matcher fa = java.util.regex.Pattern
                    .compile("(?:첫째항|첫항)(마이너스|-)?"
                            + "(\\d+(?:\\.\\d+)?)").matcher(flat);
            java.util.regex.Matcher cr = java.util.regex.Pattern
                    .compile("공비(마이너스|-)?(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            java.util.regex.Matcher nn = java.util.regex.Pattern
                    .compile("(\\d+)(?:번째항|째항|항까지)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (!fa.find() || !cr.find() || !nn.find()
                    || nn.group(1).length() > 4) {
                r.reply = "첫째 항, 공비, 몇 번째 항인지 함께 말해 "
                        + "주세요. 예를 들면 등비수열 첫째 항 3 공비 2 "
                        + "5번째 항 얼마예요.";
                return r;
            }
            double first = Double.parseDouble(fa.group(2))
                    * (fa.group(1) != null ? -1 : 1);
            double ratio = Double.parseDouble(cr.group(2))
                    * (cr.group(1) != null ? -1 : 1);
            int nth = Integer.parseInt(nn.group(1));
            double term = first * Math.pow(ratio, nth - 1);
            if (nth < 1 || nth > 100 || !Double.isFinite(term)
                    || Math.abs(term) > 1e15) {
                r.reply = "너무 커서 계산하지 않았어요. 항은 100번째"
                        + "까지, 답이 너무 크지 않게 말해 주세요.";
                return r;
            }
            StringBuilder sb = new StringBuilder();
            sb.append("등비수열 ").append(nth).append("번째 항은 ")
                    .append(round2(term));
            if (flat.contains("합")) {
                double sum = ratio == 1 ? first * nth
                        : first * (Math.pow(ratio, nth) - 1)
                                / (ratio - 1);
                if (Double.isFinite(sum) && Math.abs(sum) <= 1e15) {
                    sb.append(", ").append(nth).append("항까지 합은 ")
                            .append(round2(sum));
                }
            }
            sb.append("이에요.");
            r.reply = sb.toString();
            return r;
        }
        // 부채꼴 넓이·호의 길이(22차 추가): "반지름 6 중심각 60도
        // 부채꼴 넓이랑 호의 길이"를 읽습니다.
        if ((flat.contains("부채꼴") || flat.contains("호의길이"))
                && !flat.contains("싫")) {
            java.util.regex.Matcher sr = java.util.regex.Pattern
                    .compile("반지름(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)?").matcher(flat);
            java.util.regex.Matcher sa = java.util.regex.Pattern
                    .compile("중심각(\\d+(?:\\.\\d+)?)도?")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (!sr.find() || !sa.find()) {
                r.reply = "반지름과 중심각을 함께 말해 주세요. "
                        + "예를 들면 반지름 6 중심각 60도 부채꼴 "
                        + "넓이예요.";
                return r;
            }
            double radius = Double.parseDouble(sr.group(1));
            String unit = sr.group(2);
            if (unit != null && !"미터".equals(unit)) radius /= 100;
            double angle = Double.parseDouble(sa.group(1));
            if (radius <= 0 || angle <= 0 || angle > 360) {
                r.reply = "반지름은 0보다 크게, 중심각은 360도 안으로 "
                        + "말해 주세요.";
                return r;
            }
            String suffix = unit == null ? "" : "미터";
            StringBuilder sb = new StringBuilder();
            sb.append("부채꼴 ");
            boolean wrote = false;
            if (flat.contains("넓이") || flat.contains("면적")
                    || !flat.contains("호의길이")) {
                sb.append("넓이는 약 ")
                        .append(round2(Math.PI * radius * radius
                                * angle / 360));
                if (!suffix.isEmpty()) sb.append("제곱").append(suffix);
                wrote = true;
            }
            if (flat.contains("호의길이") || flat.contains("호길이")) {
                if (wrote) sb.append(", ");
                sb.append("호의 길이는 약 ")
                        .append(round2(2 * Math.PI * radius
                                * angle / 360))
                        .append(suffix);
            }
            sb.append("예요.");
            r.reply = sb.toString();
            return r;
        }
        // 기울기(22차 추가): "두 점 1,2와 3,6 기울기 얼마"를
        // 읽습니다. 세로선은 기울기가 없다고 말합니다.
        if (flat.contains("기울기") && !flat.contains("싫")) {
            java.util.regex.Matcher pt = java.util.regex.Pattern
                    .compile("(마이너스|-)?(\\d+(?:\\.\\d+)?),"
                            + "(마이너스|-)?(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            double[] xs = new double[2];
            double[] ys = new double[2];
            int found = 0;
            while (found < 2 && pt.find()) {
                xs[found] = Double.parseDouble(pt.group(2))
                        * (pt.group(1) != null ? -1 : 1);
                ys[found] = Double.parseDouble(pt.group(4))
                        * (pt.group(3) != null ? -1 : 1);
                found++;
            }
            if (found < 2) {
                r.reply = "두 점을 함께 말해 주세요. 예를 들면 두 점 "
                        + "1,2와 3,6 기울기 얼마예요.";
                return r;
            }
            if (xs[1] == xs[0]) {
                r.reply = "두 점의 가로 값이 같아 세로선이라 "
                        + "기울기가 없어요.";
                return r;
            }
            double slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
            r.reply = "기울기는 " + round2(slope) + "이에요.";
            return r;
        }
        // 로그(22차 추가): "로그 100 얼마"(상용로그), "밑이 2인
        // 로그 8 얼마", "자연로그 2.718 얼마"를 읽습니다.
        // 로그인·블로그·카탈로그 같은 말은 계산으로 보지 않습니다.
        if (flat.contains("로그") && !flat.contains("로그인")
                && !flat.contains("로그아웃")
                && !flat.contains("블로그")
                && !flat.contains("카탈로그")
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher ln = java.util.regex.Pattern
                    .compile("자연로그(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            java.util.regex.Matcher lb = java.util.regex.Pattern
                    .compile("밑이?(\\d+(?:\\.\\d+)?)인?로그"
                            + "(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            java.util.regex.Matcher l10 = java.util.regex.Pattern
                    .compile("(?<!자연)로그(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            double base = 10;
            double value = -1;
            String label = "로그";
            if (ln.find()) {
                base = Math.E;
                value = Double.parseDouble(ln.group(1));
                label = "자연로그";
            } else if (lb.find()) {
                base = Double.parseDouble(lb.group(1));
                value = Double.parseDouble(lb.group(2));
            } else if (l10.find()) {
                value = Double.parseDouble(l10.group(1));
            }
            if (value <= 0 || base <= 0 || base == 1) {
                r.reply = "0보다 큰 숫자와 함께 말해 주세요. 예를 "
                        + "들면 로그 100 얼마, 밑이 2인 로그 8 "
                        + "얼마예요.";
                return r;
            }
            double out = Math.log(value) / Math.log(base);
            r.reply = label + " " + round2(value) + "은 약 "
                    + round2(out) + "이에요.";
            return r;
        }
        // 원기둥·원뿔·구 부피·겉넓이(23차 추가):
        // "반지름 3미터 높이 5미터 원기둥 부피랑 겉넓이",
        // "반지름 3 원뿔 높이 4 부피", "반지름 3 구 부피"를 읽습니다.
        if ((flat.contains("원기둥") || flat.contains("원뿔")
                || flat.contains("구부피") || flat.contains("구의부피")
                || flat.contains("구겉넓이")
                || flat.contains("구의겉넓이")
                || flat.contains("구표면적"))
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher sr = java.util.regex.Pattern
                    .compile("반지름(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)?").matcher(flat);
            java.util.regex.Matcher sh = java.util.regex.Pattern
                    .compile("높이(\\d+(?:\\.\\d+)?)"
                            + "(센티미터|미터|cm)?").matcher(flat);
            boolean sphere = !flat.contains("원기둥")
                    && !flat.contains("원뿔");
            if (!sr.find() || (!sphere && !sh.find())) {
                r.reply = sphere
                        ? "반지름을 함께 말해 주세요. 예를 들면 "
                                + "반지름 3 구 부피예요."
                        : "반지름과 높이를 함께 말해 주세요. 예를 "
                                + "들면 반지름 3 높이 5 원기둥 부피예요.";
                return r;
            }
            double radius = Double.parseDouble(sr.group(1));
            String unit = sr.group(2);
            if (unit != null && !"미터".equals(unit)) radius /= 100;
            double height = 0;
            if (!sphere) {
                height = Double.parseDouble(sh.group(1));
                if (sh.group(2) != null
                        && !"미터".equals(sh.group(2))) {
                    height /= 100;
                }
                if (unit == null) unit = sh.group(2);
            }
            if (radius <= 0 || (!sphere && height <= 0)
                    || radius > 1e6 || height > 1e6) {
                r.reply = "반지름과 높이는 0보다 크게 말해 주세요.";
                return r;
            }
            String suffix = unit == null ? "" : "미터";
            String name = sphere ? "구"
                    : flat.contains("원기둥") ? "원기둥" : "원뿔";
            double volume = sphere
                    ? 4.0 / 3.0 * Math.PI * radius * radius * radius
                    : "원기둥".equals(name)
                            ? Math.PI * radius * radius * height
                            : Math.PI * radius * radius * height / 3;
            double surface = sphere
                    ? 4 * Math.PI * radius * radius
                    : "원기둥".equals(name)
                            ? 2 * Math.PI * radius * (radius + height)
                            : Math.PI * radius * (radius + Math.sqrt(
                                    radius * radius + height * height));
            if (!Double.isFinite(volume) || !Double.isFinite(surface)
                    || volume > 1e15 || surface > 1e15) {
                r.reply = "너무 커서 계산하지 않았어요. 숫자를 줄여 "
                        + "말해 주세요.";
                return r;
            }
            boolean wantVolume = flat.contains("부피")
                    || !flat.contains("겉넓이");
            boolean wantSurface = flat.contains("겉넓이")
                    || flat.contains("표면적");
            StringBuilder sb = new StringBuilder();
            sb.append(name).append(" ");
            if (wantVolume) {
                sb.append("부피는 약 ").append(round2(volume));
                if (!suffix.isEmpty()) {
                    sb.append("세제곱").append(suffix);
                }
            }
            if (wantSurface) {
                if (wantVolume) sb.append(", ");
                sb.append("겉넓이는 약 ").append(round2(surface));
                if (!suffix.isEmpty()) {
                    sb.append("제곱").append(suffix);
                }
            }
            sb.append("예요.");
            r.reply = sb.toString();
            return r;
        }
        // 피타고라스(23차 추가): "피타고라스 3 4 빗변 얼마",
        // "피타고라스 빗변 5 한 변 3 나머지 변 얼마"를 읽습니다.
        if (flat.contains("피타고라스") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher hypSide = java.util.regex.Pattern
                    .compile("빗변(\\d+(?:\\.\\d+)?)"
                            + "(?:한변|다른변)(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            if (hypSide.find()
                    && (flat.contains("나머지")
                            || flat.contains("한변"))) {
                double hyp = Double.parseDouble(hypSide.group(1));
                double side = Double.parseDouble(hypSide.group(2));
                r.reply = hyp <= side || side <= 0
                        ? "빗변이 한 변보다 길어야 해요. 숫자를 다시 "
                                + "말해 주세요."
                        : "나머지 한 변은 약 "
                                + round2(Math.sqrt(hyp * hyp
                                        - side * side)) + "이에요.";
                return r;
            }
            java.util.List<Double> nums = numberList(text);
            if (nums.size() < 2 || nums.get(0) <= 0
                    || nums.get(1) <= 0) {
                r.reply = "두 변 길이를 함께 말해 주세요. 예를 들면 "
                        + "피타고라스 3 4 빗변 얼마예요.";
                return r;
            }
            double a = nums.get(0);
            double b = nums.get(1);
            r.reply = "두 변이 " + round2(a) + "과 " + round2(b)
                    + "이면 빗변은 약 "
                    + round2(Math.sqrt(a * a + b * b)) + "이에요.";
            return r;
        }
        // 삼각비(23차 추가): "사인 30도 얼마", "코사인 60도",
        // "탄젠트 45도"를 읽습니다. 디자인 같은 말은 보지 않습니다.
        if ((flat.contains("삼각비")
                || java.util.regex.Pattern
                        .compile("(코사인|사인|탄젠트)"
                                + "\\d+(?:\\.\\d+)?도")
                        .matcher(flat).find())
                && !flat.contains("디자인") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher tr = java.util.regex.Pattern
                    .compile("(코사인|사인|탄젠트)"
                            + "(\\d+(?:\\.\\d+)?)도").matcher(flat);
            if (!tr.find()) {
                r.reply = "사인, 코사인, 탄젠트 중 하나와 각도를 "
                        + "함께 말해 주세요. 예를 들면 사인 30도 "
                        + "얼마예요.";
                return r;
            }
            String fn = tr.group(1);
            double deg = Double.parseDouble(tr.group(2));
            if (deg < 0 || deg > 360) {
                r.reply = "각도는 0도부터 360도 사이로 말해 주세요.";
                return r;
            }
            if ("탄젠트".equals(fn)
                    && (deg == 90 || deg == 270)) {
                r.reply = "탄젠트 " + round2(deg)
                        + "도는 정해지지 않아요.";
                return r;
            }
            double rad = Math.toRadians(deg);
            double out = "사인".equals(fn) ? Math.sin(rad)
                    : "코사인".equals(fn) ? Math.cos(rad)
                    : Math.tan(rad);
            r.reply = fn + " " + round2(deg) + "도는 약 "
                    + round2(out) + "이에요.";
            return r;
        }
        // 확률(23차 추가): "전체 10개 중 3개 확률 얼마",
        // "주사위 3 나올 확률", "동전 앞면 확률"을 계산만 합니다.
        // 결제·주문·송금 문구와 섞이면 우회하지 않습니다.
        if (flat.contains("확률") && !flat.contains("결제")
                && !flat.contains("주문") && !flat.contains("송금")
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            if (flat.contains("주사위")) {
                r.reply = "주사위에서 정한 눈 하나가 나올 확률은 "
                        + "6분의 1, 약 16.67퍼센트예요.";
                return r;
            }
            if (flat.contains("동전")) {
                r.reply = "동전에서 정한 면 하나가 나올 확률은 "
                        + "2분의 1, 50퍼센트예요.";
                return r;
            }
            java.util.regex.Matcher pr = java.util.regex.Pattern
                    .compile("전체(\\d+(?:\\.\\d+)?)(?:개|명)?중"
                            + "(\\d+(?:\\.\\d+)?)(?:개|명)?")
                    .matcher(flat);
            if (!pr.find()) {
                r.reply = "전체 개수와 그중 몇 개인지 함께 말해 "
                        + "주세요. 예를 들면 전체 10개 중 3개 확률 "
                        + "얼마예요.";
                return r;
            }
            double total = Double.parseDouble(pr.group(1));
            double part = Double.parseDouble(pr.group(2));
            if (total <= 0 || part < 0 || part > total) {
                r.reply = "그중 개수는 전체 개수보다 클 수 없어요. "
                        + "숫자를 다시 말해 주세요.";
                return r;
            }
            r.reply = "전체 " + round2(total) + "개 중 "
                    + round2(part) + "개 확률은 약 "
                    + round2(part * 100 / total) + "퍼센트예요.";
            return r;
        }
        // 소금물·설탕물 농도(24차 추가): "소금 30 물 270 농도 얼마",
        // "물 270에 소금 30 농도"를 계산만 합니다.
        if (flat.contains("농도") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher cm1 = java.util.regex.Pattern
                    .compile("(?:소금|설탕)(\\d+(?:\\.\\d+)?)"
                            + "(?:그램|g)?물(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            java.util.regex.Matcher cm2 = java.util.regex.Pattern
                    .compile("물(\\d+(?:\\.\\d+)?)(?:그램|g)?에?"
                            + "(?:소금|설탕)(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            double solute = -1;
            double water = -1;
            if (cm1.find()) {
                solute = Double.parseDouble(cm1.group(1));
                water = Double.parseDouble(cm1.group(2));
            } else if (cm2.find()) {
                water = Double.parseDouble(cm2.group(1));
                solute = Double.parseDouble(cm2.group(2));
            }
            if (solute < 0 || water <= 0 || solute > 1e9
                    || water > 1e9) {
                r.reply = "소금 양과 물 양을 함께 말해 주세요. 예를 "
                        + "들면 소금 30 물 270 농도 얼마예요.";
                return r;
            }
            r.reply = "농도는 약 "
                    + round2(solute * 100 / (solute + water))
                    + "퍼센트예요.";
            return r;
        }
        // 세 변으로 삼각형 넓이·헤론(24차 추가):
        // "세 변 3 4 5 삼각형 넓이", "헤론 3 4 5"를 계산만 합니다.
        if ((flat.contains("헤론")
                || (flat.contains("세변") && flat.contains("넓이")))
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> sides = numberList(text);
            if (sides.size() < 3 || sides.get(0) <= 0
                    || sides.get(1) <= 0 || sides.get(2) <= 0) {
                r.reply = "세 변 길이를 함께 말해 주세요. 예를 들면 "
                        + "세 변 3 4 5 삼각형 넓이예요.";
                return r;
            }
            double a = sides.get(0);
            double b = sides.get(1);
            double c = sides.get(2);
            if (a + b <= c || a + c <= b || b + c <= a) {
                r.reply = "그 세 변으로는 삼각형을 만들 수 없어요. "
                        + "가장 긴 변이 나머지 두 변 합보다 짧아야 해요.";
                return r;
            }
            double s = (a + b + c) / 2;
            double area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
            r.reply = "세 변이 " + round2(a) + ", " + round2(b)
                    + ", " + round2(c) + "인 삼각형 넓이는 약 "
                    + round2(area) + "이에요.";
            return r;
        }
        // 정다각형 한 외각(24차 추가): "정오각형 외각 얼마"는 72도,
        // "정육각형 외각 하나"는 60도로 답합니다.
        if (flat.contains("외각") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            int sides = 0;
            java.util.regex.Matcher pg = java.util.regex.Pattern
                    .compile("(\\d+)각형").matcher(flat);
            if (pg.find() && pg.group(1).length() <= 3) {
                sides = Integer.parseInt(pg.group(1));
            } else {
                String[][] names = {{"십이각형", "12"}, {"십일각형", "11"},
                        {"삼각형", "3"}, {"사각형", "4"}, {"오각형", "5"},
                        {"육각형", "6"}, {"칠각형", "7"}, {"팔각형", "8"},
                        {"구각형", "9"}, {"십각형", "10"}};
                for (String[] nm : names) {
                    if (flat.contains(nm[0])) {
                        sides = Integer.parseInt(nm[1]);
                        break;
                    }
                }
            }
            if (sides < 3 || sides > 100) {
                r.reply = "몇 각형인지 함께 말해 주세요. 예를 들면 "
                        + "정오각형 외각 얼마예요.";
                return r;
            }
            r.reply = "정" + sides + "각형 한 외각은 약 "
                    + round2(360.0 / sides) + "도예요.";
            return r;
        }
        // 함께 일하기 작업시간(24차 추가):
        // "혼자 하면 6시간 걸리는 일 둘이 하면 몇 시간",
        // "6시간 걸리는 일 3명이 하면 작업시간"을 계산만 합니다.
        if ((flat.contains("작업시간")
                || (flat.contains("걸리는일")
                        && flat.contains("하면")))
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher wh = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)시간")
                    .matcher(flat);
            java.util.regex.Matcher wp = java.util.regex.Pattern
                    .compile("(\\d+)명").matcher(flat);
            double hours = wh.find()
                    ? Double.parseDouble(wh.group(1)) : -1;
            int people = wp.find() ? Integer.parseInt(wp.group(1))
                    : flat.contains("둘이") ? 2
                    : flat.contains("셋이") ? 3
                    : flat.contains("넷이") ? 4 : -1;
            if (hours <= 0 || hours > 1e6 || people <= 0
                    || people > 1000) {
                r.reply = "혼자 걸리는 시간과 몇 명이 하는지 함께 "
                        + "말해 주세요. 예를 들면 혼자 하면 6시간 "
                        + "걸리는 일 둘이 하면 몇 시간이에요.";
                return r;
            }
            r.reply = people + "명이 함께 하면 약 "
                    + round2(hours / people) + "시간 걸려요.";
            return r;
        }
        // 이차방정식 근(25차 추가): "이차방정식 1 -5 6 근 얼마"는
        // x=2 또는 x=3, 판별식이 음수면 실근이 없다고 답합니다.
        if (flat.contains("이차방정식") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> coef = numberList(text);
            if (coef.size() < 3 || coef.get(0) == 0
                    || Math.abs(coef.get(0)) > 1e6
                    || Math.abs(coef.get(1)) > 1e6
                    || Math.abs(coef.get(2)) > 1e6) {
                r.reply = "계수 세 개를 함께 말해 주세요. 예를 들면 "
                        + "이차방정식 1 -5 6 근 얼마예요.";
                return r;
            }
            double qa = coef.get(0);
            double qb = coef.get(1);
            double qc = coef.get(2);
            double disc = qb * qb - 4 * qa * qc;
            if (disc < 0) {
                r.reply = "판별식이 음수라 실근이 없어요.";
                return r;
            }
            double root1 = (-qb - Math.sqrt(disc)) / (2 * qa);
            double root2 = (-qb + Math.sqrt(disc)) / (2 * qa);
            r.reply = disc == 0
                    ? "중근 x는 약 " + round2(root1) + "이에요."
                    : "근은 x가 약 " + round2(Math.min(root1, root2))
                            + " 또는 약 "
                            + round2(Math.max(root1, root2)) + "이에요.";
            return r;
        }
        // 비례식(25차 추가): "비례식 2 대 3 은 4 대 얼마"는 6입니다.
        if (flat.contains("비례식") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher pr2 = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)대(\\d+(?:\\.\\d+)?)"
                            + "(?:은|는|=)(\\d+(?:\\.\\d+)?)대")
                    .matcher(flat);
            if (!pr2.find()) {
                r.reply = "비례식을 함께 말해 주세요. 예를 들면 "
                        + "비례식 2 대 3 은 4 대 얼마예요.";
                return r;
            }
            double pa = Double.parseDouble(pr2.group(1));
            double pb = Double.parseDouble(pr2.group(2));
            double pc = Double.parseDouble(pr2.group(3));
            if (pa <= 0 || pb < 0 || pc < 0 || pa > 1e9
                    || pb > 1e9 || pc > 1e9) {
                r.reply = "숫자를 다시 말해 주세요. 예를 들면 "
                        + "비례식 2 대 3 은 4 대 얼마예요.";
                return r;
            }
            r.reply = round2(pa) + " 대 " + round2(pb) + " 은 "
                    + round2(pc) + " 대 약 " + round2(pb * pc / pa)
                    + "이에요.";
            return r;
        }
        // 평균속력(25차 추가): "평균속력 거리 100 시간 2"는 50,
        // "100킬로미터 2시간 평균속력"은 시속 약 50킬로미터입니다.
        if (flat.contains("평균속력") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            String noSpeed = flat.replace("평균속력", " ");
            java.util.regex.Matcher dist = java.util.regex.Pattern
                    .compile("거리(\\d+(?:\\.\\d+)?)"
                            + "(킬로미터|키로미터|km|미터|m)?"
                            + "|(\\d+(?:\\.\\d+)?)"
                            + "(킬로미터|키로미터|km|미터|m)")
                    .matcher(noSpeed);
            java.util.regex.Matcher time = java.util.regex.Pattern
                    .compile("시간(\\d+(?:\\.\\d+)?)"
                            + "|(\\d+(?:\\.\\d+)?)시간")
                    .matcher(noSpeed);
            double distance = -1;
            String unit = "";
            if (dist.find()) {
                String num = dist.group(1) != null
                        ? dist.group(1) : dist.group(3);
                String unt = dist.group(2) != null
                        ? dist.group(2) : dist.group(4);
                distance = Double.parseDouble(num);
                unit = unt == null ? "" : unt;
            }
            double hours2 = -1;
            if (time.find()) {
                hours2 = Double.parseDouble(time.group(1) != null
                        ? time.group(1) : time.group(2));
            }
            if (distance < 0 || hours2 <= 0 || distance > 1e9
                    || hours2 > 1e6) {
                r.reply = "거리와 시간을 함께 말해 주세요. 예를 들면 "
                        + "평균속력 거리 100 시간 2예요.";
                return r;
            }
            r.reply = "평균속력은 시간당 약 "
                    + round2(distance / hours2)
                    + (unit.isEmpty() ? "" : unit) + "이에요.";
            return r;
        }
        // 닮음비 넓이비·부피비(25차 추가): "닮음비 2대3 넓이비 얼마"는
        // 4대9, "닮음비 2대3 부피비"는 8대27입니다.
        if (flat.contains("닮음비") && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            java.util.regex.Matcher sim = java.util.regex.Pattern
                    .compile("(\\d+(?:\\.\\d+)?)대(\\d+(?:\\.\\d+)?)")
                    .matcher(flat);
            if (!sim.find()) {
                r.reply = "닮음비를 함께 말해 주세요. 예를 들면 "
                        + "닮음비 2대3 넓이비 얼마예요.";
                return r;
            }
            double sa = Double.parseDouble(sim.group(1));
            double sb2 = Double.parseDouble(sim.group(2));
            if (sa <= 0 || sb2 <= 0 || sa > 1e4 || sb2 > 1e4) {
                r.reply = "닮음비를 다시 말해 주세요. 예를 들면 "
                        + "닮음비 2대3 넓이비 얼마예요.";
                return r;
            }
            boolean volume = flat.contains("부피비");
            double pow = volume ? 3 : 2;
            r.reply = "닮음비 " + round2(sa) + "대" + round2(sb2)
                    + "의 " + (volume ? "부피비" : "넓이비") + "는 약 "
                    + round2(Math.pow(sa, pow)) + "대"
                    + round2(Math.pow(sb2, pow)) + "이에요.";
            return r;
        }
        // 두 점 거리(26차 추가): "두점거리 0 0 3 4"는 5입니다.
        if (flat.contains("두점거리") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "두 점 좌표 네 개를 말해 주세요. 예를 들면 두점거리 0 0 3 4예요."; return r; }
            double d = Math.hypot(n.get(2) - n.get(0), n.get(3) - n.get(1));
            r.reply = "두 점 거리는 약 " + round2(d) + "이에요."; return r;
        }
        // 중점 좌표(26차 추가): "중점 0 0 4 6"은 (2, 3)입니다.
        if (flat.contains("중점") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "두 점 좌표 네 개를 말해 주세요. 예를 들면 중점 0 0 4 6이에요."; return r; }
            r.reply = "중점은 (" + round2((n.get(0) + n.get(2)) / 2)
                    + ", " + round2((n.get(1) + n.get(3)) / 2) + ")이에요.";
            return r;
        }
        // 연립방정식(26차 추가): "연립방정식 2 1 7 1 -1 2"는 x=3, y=1입니다.
        if (flat.contains("연립방정식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 6) { r.reply = "계수 여섯 개를 말해 주세요. 예를 들면 연립방정식 2 1 7 1 -1 2예요."; return r; }
            double det = n.get(0) * n.get(4) - n.get(1) * n.get(3);
            if (det == 0) { r.reply = "해가 없거나 무수히 많아요. 두 식이 평행하거나 같은 식이에요."; return r; }
            double x = (n.get(2) * n.get(4) - n.get(1) * n.get(5)) / det;
            double y = (n.get(0) * n.get(5) - n.get(2) * n.get(3)) / det;
            r.reply = "해는 x가 약 " + round2(x) + ", y가 약 " + round2(y) + "이에요.";
            return r;
        }
        // 원주각·중심각(26차 추가): "원주각 중심각 80"은 40도입니다.
        if ((flat.contains("원주각") || flat.contains("중심각"))
                && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.isEmpty() || n.get(0) <= 0 || n.get(0) >= 360) {
                r.reply = "각도를 함께 말해 주세요. 예를 들면 원주각 중심각 80이에요.";
                return r;
            }
            boolean askInscribed = flat.indexOf("원주각") >= 0
                    && (flat.indexOf("중심각") < 0
                    || flat.indexOf("원주각") < flat.indexOf("중심각"));
            r.reply = askInscribed
                    ? "중심각 " + round2(n.get(0)) + "도의 원주각은 약 "
                            + round2(n.get(0) / 2) + "도예요."
                    : "원주각 " + round2(n.get(0)) + "도의 중심각은 약 "
                            + round2(n.get(0) * 2) + "도예요.";
            return r;
        }
        // 판별식(27차 추가): "판별식 1 -5 6"은 1이고 서로 다른 두 실근입니다.
        if (flat.contains("판별식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 3 || n.get(0) == 0) {
                r.reply = "계수 세 개를 말해 주세요. 예를 들면 판별식 1 -5 6이에요.";
                return r;
            }
            double disc = n.get(1) * n.get(1) - 4 * n.get(0) * n.get(2);
            r.reply = "판별식은 약 " + round2(disc) + "이고, "
                    + (disc > 0 ? "서로 다른 두 실근이 있어요."
                    : disc == 0 ? "중근이 있어요." : "실근이 없어요.");
            return r;
        }
        // 점과 직선 거리(27차 추가): "점과직선거리 3 4 -10 0 0"은 2입니다.
        if (flat.contains("점과직선거리") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 5 || (n.get(0) == 0 && n.get(1) == 0)) {
                r.reply = "직선 계수 세 개와 점 좌표 두 개를 말해 주세요. 예를 들면 점과직선거리 3 4 -10 0 0이에요.";
                return r;
            }
            double d = Math.abs(n.get(0) * n.get(3) + n.get(1) * n.get(4)
                    + n.get(2)) / Math.hypot(n.get(0), n.get(1));
            r.reply = "점과 직선 거리는 약 " + round2(d) + "이에요.";
            return r;
        }
        // 벡터 내적(27차 추가): "벡터내적 1 2 3 4"는 11입니다.
        if (flat.contains("벡터내적") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터내적 1 2 3 4예요."; return r; }
            r.reply = "벡터 내적은 약 "
                    + round2(n.get(0) * n.get(2) + n.get(1) * n.get(3))
                    + "이에요.";
            return r;
        }
        // 행렬식(27차 추가): "행렬식 1 2 3 4"는 -2입니다.
        if (flat.contains("행렬식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬식 1 2 3 4예요."; return r; }
            r.reply = "행렬식은 약 "
                    + round2(n.get(0) * n.get(3) - n.get(1) * n.get(2))
                    + "이에요.";
            return r;
        }
        // 벡터 크기(28차 추가): "벡터크기 3 4"는 5입니다.
        if (flat.contains("벡터크기") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "벡터 성분 두 개를 말해 주세요. 예를 들면 벡터크기 3 4예요."; return r; }
            r.reply = "벡터 크기는 약 "
                    + round2(Math.hypot(n.get(0), n.get(1))) + "이에요.";
            return r;
        }
        // 직선방정식(28차 추가): "직선방정식 0 1 2 5"는 y=2x+1입니다.
        if (flat.contains("직선방정식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4 || n.get(0) == n.get(2)) {
                r.reply = "두 점 좌표 네 개를 말해 주세요. 예를 들면 직선방정식 0 1 2 5예요.";
                return r;
            }
            double slope = (n.get(3) - n.get(1)) / (n.get(2) - n.get(0));
            double intercept = n.get(1) - slope * n.get(0);
            r.reply = "직선방정식은 y = " + round2(slope) + "x + "
                    + round2(intercept) + "이에요. 기울기는 약 "
                    + round2(slope) + "이에요.";
            return r;
        }
        // 포물선 꼭짓점(28차 추가): "포물선꼭짓점 1 -4 3"은 (2, -1)입니다.
        if (flat.contains("포물선꼭짓점") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 3 || n.get(0) == 0) {
                r.reply = "계수 세 개를 말해 주세요. 예를 들면 포물선꼭짓점 1 -4 3이에요.";
                return r;
            }
            double vx = -n.get(1) / (2 * n.get(0));
            double vy = n.get(0) * vx * vx + n.get(1) * vx + n.get(2);
            r.reply = "포물선 꼭짓점은 (" + round2(vx) + ", "
                    + round2(vy) + ")이에요.";
            return r;
        }
        // 벡터 합(28차 추가): "벡터합 1 2 3 4"는 (4, 6)입니다.
        if (flat.contains("벡터합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터합 1 2 3 4예요."; return r; }
            r.reply = "벡터 합은 (" + round2(n.get(0) + n.get(2))
                    + ", " + round2(n.get(1) + n.get(3)) + ")이에요.";
            return r;
        }
        // 무게중심(29차 추가): "무게중심 0 0 3 0 0 3"은 (1, 1)입니다.
        if (flat.contains("무게중심") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 6) { r.reply = "세 점 좌표 여섯 개를 말해 주세요. 예를 들면 무게중심 0 0 3 0 0 3이에요."; return r; }
            r.reply = "무게중심은 ("
                    + round2((n.get(0) + n.get(2) + n.get(4)) / 3) + ", "
                    + round2((n.get(1) + n.get(3) + n.get(5)) / 3)
                    + ")이에요.";
            return r;
        }
        // 내분점(29차 추가): "내분점 0 0 4 6 1 3"은 1:3 내분점 (1, 1.5)입니다.
        if (flat.contains("내분점") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 6 || n.get(4) < 0 || n.get(5) < 0
                    || n.get(4) + n.get(5) == 0) {
                r.reply = "두 점 좌표와 비율을 말해 주세요. 예를 들면 내분점 0 0 4 6 1 3이에요.";
                return r;
            }
            double m = n.get(4), nn = n.get(5);
            r.reply = "내분점은 ("
                    + round2((nn * n.get(0) + m * n.get(2)) / (m + nn))
                    + ", "
                    + round2((nn * n.get(1) + m * n.get(3)) / (m + nn))
                    + ")이에요.";
            return r;
        }
        // 원방정식(29차 추가): "원방정식 2 -3 25"는 중심 (2, -3), 반지름 5입니다.
        if (flat.contains("원방정식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 3 || n.get(2) <= 0) {
                r.reply = "중심 좌표와 반지름 제곱을 말해 주세요. 예를 들면 원방정식 2 -3 25예요.";
                return r;
            }
            r.reply = "원의 중심은 (" + round2(n.get(0)) + ", "
                    + round2(n.get(1)) + "), 반지름은 약 "
                    + round2(Math.sqrt(n.get(2))) + "이에요.";
            return r;
        }
        // 복소수 곱(29차 추가): "복소수곱 1 2 3 4"는 -5+10i입니다.
        if (flat.contains("복소수곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "실수부와 허수부 네 개를 말해 주세요. 예를 들면 복소수곱 1 2 3 4예요."; return r; }
            double re = n.get(0) * n.get(2) - n.get(1) * n.get(3);
            double im = n.get(0) * n.get(3) + n.get(1) * n.get(2);
            r.reply = "복소수 곱은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 외분점(30차 추가): "외분점 0 0 4 6 1 3"은 1:3 외분점 (-2, -3)입니다.
        if (flat.contains("외분점") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 6 || n.get(4) < 0 || n.get(5) < 0
                    || n.get(4).equals(n.get(5))) {
                r.reply = "두 점 좌표와 서로 다른 비율을 말해 주세요. 예를 들면 외분점 0 0 4 6 1 3이에요.";
                return r;
            }
            double m = n.get(4), nn = n.get(5);
            r.reply = "외분점은 ("
                    + round2((m * n.get(2) - nn * n.get(0)) / (m - nn))
                    + ", "
                    + round2((m * n.get(3) - nn * n.get(1)) / (m - nn))
                    + ")이에요.";
            return r;
        }
        // 복소수 나눗셈(30차 추가): "복소수나눗셈 1 2 3 4"는 0.44+0.08i입니다.
        if (flat.contains("복소수나눗셈") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double denom = n.size() < 4 ? 0
                    : n.get(2) * n.get(2) + n.get(3) * n.get(3);
            if (n.size() < 4 || denom == 0) {
                r.reply = "실수부와 허수부 네 개를 말해 주세요. 예를 들면 복소수나눗셈 1 2 3 4예요.";
                return r;
            }
            double re = (n.get(0) * n.get(2) + n.get(1) * n.get(3)) / denom;
            double im = (n.get(1) * n.get(2) - n.get(0) * n.get(3)) / denom;
            r.reply = "복소수 나눗셈은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 외적(30차 추가): "벡터외적 1 2 3 4"는 -2입니다.
        if (flat.contains("벡터외적") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터외적 1 2 3 4예요."; return r; }
            r.reply = "벡터 외적은 약 "
                    + round2(n.get(0) * n.get(3) - n.get(1) * n.get(2))
                    + "이에요.";
            return r;
        }
        // 복소수 크기(30차 추가): "복소수크기 3 4"는 5입니다.
        if (flat.contains("복소수크기") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수크기 3 4예요."; return r; }
            r.reply = "복소수 크기는 약 "
                    + round2(Math.hypot(n.get(0), n.get(1))) + "이에요.";
            return r;
        }
        // 벡터 차(31차 추가): "벡터차 1 2 3 4"는 (1-3, 2-4)=(-2, -2)입니다.
        if (flat.contains("벡터차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터차 1 2 3 4예요."; return r; }
            r.reply = "벡터 차는 (" + round2(n.get(0) - n.get(2))
                    + ", " + round2(n.get(1) - n.get(3)) + ")이에요.";
            return r;
        }
        // 복소수 차(31차 추가): "복소수차 1 2 3 4"는 -2-2i입니다.
        if (flat.contains("복소수차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "실수부와 허수부 네 개를 말해 주세요. 예를 들면 복소수차 1 2 3 4예요."; return r; }
            double re = n.get(0) - n.get(2);
            double im = n.get(1) - n.get(3);
            r.reply = "복소수 차는 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 행렬곱(31차 추가): "행렬곱 1 2 3 4 5 6"은
        // [[1,2],[3,4]]에 (5,6)을 곱한 (17, 39)입니다.
        if (flat.contains("행렬곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 6) { r.reply = "행렬 성분 네 개와 벡터 성분 두 개를 말해 주세요. 예를 들면 행렬곱 1 2 3 4 5 6이에요."; return r; }
            r.reply = "행렬곱은 (" + round2(n.get(0) * n.get(4) + n.get(1) * n.get(5))
                    + ", " + round2(n.get(2) * n.get(4) + n.get(3) * n.get(5))
                    + ")이에요.";
            return r;
        }
        // 단위벡터(31차 추가): "단위벡터 3 4"는 (0.6, 0.8)입니다.
        if (flat.contains("단위벡터") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double len = n.size() < 2 ? 0 : Math.hypot(n.get(0), n.get(1));
            if (n.size() < 2 || len == 0) { r.reply = "0이 아닌 벡터 성분 두 개를 말해 주세요. 예를 들면 단위벡터 3 4예요."; return r; }
            r.reply = "단위벡터는 약 (" + round2(n.get(0) / len)
                    + ", " + round2(n.get(1) / len) + ")이에요.";
            return r;
        }
        // 복소수 합(32차 추가): "복소수합 1 2 3 4"는 4+6i입니다.
        if (flat.contains("복소수합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "실수부와 허수부 네 개를 말해 주세요. 예를 들면 복소수합 1 2 3 4예요."; return r; }
            double re = n.get(0) + n.get(2);
            double im = n.get(1) + n.get(3);
            r.reply = "복소수 합은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 행렬 합(32차 추가): "행렬합 1 2 3 4 5 6 7 8"은
        // [[1,2],[3,4]]와 [[5,6],[7,8]]의 합 [[6,8],[10,12]]입니다.
        if (flat.contains("행렬합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 8) { r.reply = "행렬 성분 여덟 개를 말해 주세요. 예를 들면 행렬합 1 2 3 4 5 6 7 8이에요."; return r; }
            r.reply = "행렬 합은 ((" + round2(n.get(0) + n.get(4))
                    + ", " + round2(n.get(1) + n.get(5)) + "), ("
                    + round2(n.get(2) + n.get(6)) + ", "
                    + round2(n.get(3) + n.get(7)) + "))이에요.";
            return r;
        }
        // 전치행렬(32차 추가): "전치행렬 1 2 3 4"는 [[1,3],[2,4]]입니다.
        if (flat.contains("전치행렬") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 전치행렬 1 2 3 4예요."; return r; }
            r.reply = "전치행렬은 ((" + round2(n.get(0)) + ", "
                    + round2(n.get(2)) + "), (" + round2(n.get(1))
                    + ", " + round2(n.get(3)) + "))이에요.";
            return r;
        }
        // 벡터 투영(32차 추가): "벡터투영 3 4 1 0"은
        // (3,4)를 (1,0) 방향에 비춘 길이 3입니다. 비추는
        // 벡터가 0이면 안내만 하고 계산하지 않습니다.
        if (flat.contains("벡터투영") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double baseLen = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || baseLen == 0) { r.reply = "벡터 성분 네 개를 말해 주세요. 뒤 벡터는 0이 아니어야 해요. 예를 들면 벡터투영 3 4 1 0이에요."; return r; }
            double proj = (n.get(0) * n.get(2) + n.get(1) * n.get(3))
                    / baseLen;
            r.reply = "벡터 투영 길이는 약 " + round2(proj) + "이에요.";
            return r;
        }
        // 행렬 차(33차 추가): "행렬차 1 2 3 4 5 6 7 8"은
        // [[1,2],[3,4]]에서 [[5,6],[7,8]]을 뺀 [[-4,-4],[-4,-4]]입니다.
        if (flat.contains("행렬차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 8) { r.reply = "행렬 성분 여덟 개를 말해 주세요. 예를 들면 행렬차 1 2 3 4 5 6 7 8이에요."; return r; }
            r.reply = "행렬 차는 ((" + round2(n.get(0) - n.get(4))
                    + ", " + round2(n.get(1) - n.get(5)) + "), ("
                    + round2(n.get(2) - n.get(6)) + ", "
                    + round2(n.get(3) - n.get(7)) + "))이에요.";
            return r;
        }
        // 역행렬(33차 추가): "역행렬 1 2 3 4"는 행렬식이 -2라
        // [[-2,1],[1.5,-0.5]]입니다. 행렬식이 0이면 안내만 합니다.
        if (flat.contains("역행렬") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double det = n.size() < 4 ? 0
                    : n.get(0) * n.get(3) - n.get(1) * n.get(2);
            if (n.size() < 4 || det == 0) { r.reply = "행렬식이 0이 아닌 행렬 성분 네 개를 말해 주세요. 예를 들면 역행렬 1 2 3 4예요."; return r; }
            r.reply = "역행렬은 약 ((" + round2(n.get(3) / det)
                    + ", " + round2(-n.get(1) / det) + "), ("
                    + round2(-n.get(2) / det) + ", "
                    + round2(n.get(0) / det) + "))이에요.";
            return r;
        }
        // 켤레복소수(33차 추가): "켤레복소수 3 4"는 3-4i입니다.
        if (flat.contains("켤레복소수") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 켤레복소수 3 4예요."; return r; }
            double im = -n.get(1);
            r.reply = "켤레복소수는 약 " + round2(n.get(0))
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 사이각(33차 추가): "벡터사이각 1 0 0 1"은 90도입니다.
        // 한쪽이라도 0 벡터면 안내만 하고 계산하지 않습니다.
        if (flat.contains("벡터사이각") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double lenA = n.size() < 4 ? 0
                    : Math.hypot(n.get(0), n.get(1));
            double lenB = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || lenA == 0 || lenB == 0) { r.reply = "0이 아닌 벡터 성분 네 개를 말해 주세요. 예를 들면 벡터사이각 1 0 0 1이에요."; return r; }
            double cos = (n.get(0) * n.get(2) + n.get(1) * n.get(3))
                    / (lenA * lenB);
            cos = Math.max(-1.0, Math.min(1.0, cos));
            double deg = Math.toDegrees(Math.acos(cos));
            r.reply = "벡터 사이각은 약 " + round2(deg) + "도예요.";
            return r;
        }
        // 행렬 스칼라곱(34차 추가): "행렬스칼라곱 2 1 2 3 4"는
        // [[1,2],[3,4]]의 각 성분에 2를 곱한 [[2,4],[6,8]]입니다.
        if (flat.contains("행렬스칼라곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 5) { r.reply = "곱할 수 하나와 행렬 성분 네 개를 말해 주세요. 예를 들면 행렬스칼라곱 2 1 2 3 4예요."; return r; }
            r.reply = "행렬 스칼라곱은 ((" + round2(n.get(0) * n.get(1))
                    + ", " + round2(n.get(0) * n.get(2)) + "), ("
                    + round2(n.get(0) * n.get(3)) + ", "
                    + round2(n.get(0) * n.get(4)) + "))이에요.";
            return r;
        }
        // 행렬 대각합(34차 추가): "행렬대각합 1 2 3 4"는
        // 대각선 성분 1과 4를 더한 5입니다.
        if (flat.contains("행렬대각합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬대각합 1 2 3 4예요."; return r; }
            r.reply = "행렬 대각합은 약 " + round2(n.get(0) + n.get(3))
                    + "이에요.";
            return r;
        }
        // 복소수 편각(34차 추가): "복소수편각 1 1"은 45도입니다.
        // 0인 복소수는 방향이 없어 안내만 하고 계산하지 않습니다.
        if (flat.contains("복소수편각") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2 || (n.get(0) == 0 && n.get(1) == 0)) { r.reply = "0이 아닌 복소수의 실수부와 허수부를 말해 주세요. 예를 들면 복소수편각 1 1이에요."; return r; }
            double deg = Math.toDegrees(Math.atan2(n.get(1), n.get(0)));
            r.reply = "복소수 편각은 약 " + round2(deg) + "도예요.";
            return r;
        }
        // 벡터 수직(34차 추가): "벡터수직 1 0 0 1"은 내적이 0이라
        // 수직입니다. 한쪽이라도 0 벡터면 안내만 합니다.
        if (flat.contains("벡터수직") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double lenA = n.size() < 4 ? 0
                    : Math.hypot(n.get(0), n.get(1));
            double lenB = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || lenA == 0 || lenB == 0) { r.reply = "0이 아닌 벡터 성분 네 개를 말해 주세요. 예를 들면 벡터수직 1 0 0 1이에요."; return r; }
            double dot = n.get(0) * n.get(2) + n.get(1) * n.get(3);
            r.reply = Math.abs(dot) < 0.000001
                    ? "두 벡터는 수직이에요. 내적이 0이에요."
                    : "두 벡터는 수직이 아니에요. 내적은 약 "
                            + round2(dot) + "이에요.";
            return r;
        }
        // 벡터 평행(35차 추가): "벡터평행 1 2 2 4"는 외적이
        // 0이라 평행입니다. 한쪽이라도 0 벡터면 안내만 합니다.
        if (flat.contains("벡터평행") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double lenA = n.size() < 4 ? 0
                    : Math.hypot(n.get(0), n.get(1));
            double lenB = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || lenA == 0 || lenB == 0) { r.reply = "0이 아닌 벡터 성분 네 개를 말해 주세요. 예를 들면 벡터평행 1 2 2 4예요."; return r; }
            double cross = n.get(0) * n.get(3) - n.get(1) * n.get(2);
            r.reply = Math.abs(cross) < 0.000001
                    ? "두 벡터는 평행이에요. 외적이 0이에요."
                    : "두 벡터는 평행이 아니에요. 외적은 약 "
                            + round2(cross) + "이에요.";
            return r;
        }
        // 복소수 역수(35차 추가): "복소수역수 1 1"은
        // 1/(1+i)라 0.5-0.5i입니다. 0이면 안내만 합니다.
        if (flat.contains("복소수역수") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double denom = n.size() < 2 ? 0
                    : n.get(0) * n.get(0) + n.get(1) * n.get(1);
            if (n.size() < 2 || denom == 0) { r.reply = "0이 아닌 복소수의 실수부와 허수부를 말해 주세요. 예를 들면 복소수역수 1 1이에요."; return r; }
            double re = n.get(0) / denom;
            double im = -n.get(1) / denom;
            r.reply = "복소수 역수는 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 복소수 극형식(35차 추가): "복소수극형식 1 1"은 크기
        // 약 1.41, 각 약 45도입니다. 0이면 안내만 합니다.
        if (flat.contains("복소수극형식") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2 || (n.get(0) == 0 && n.get(1) == 0)) { r.reply = "0이 아닌 복소수의 실수부와 허수부를 말해 주세요. 예를 들면 복소수극형식 1 1이에요."; return r; }
            double size = Math.hypot(n.get(0), n.get(1));
            double deg = Math.toDegrees(Math.atan2(n.get(1), n.get(0)));
            r.reply = "복소수 극형식은 크기 약 " + round2(size)
                    + ", 각 약 " + round2(deg) + "도예요.";
            return r;
        }
        // 행렬 대각곱(35차 추가): "행렬대각곱 1 2 3 4"는
        // 주대각선 곱 1*4=4, 반대각선 곱 2*3=6입니다.
        if (flat.contains("행렬대각곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬대각곱 1 2 3 4예요."; return r; }
            r.reply = "행렬 대각곱은 주대각선 약 "
                    + round2(n.get(0) * n.get(3)) + ", 반대각선 약 "
                    + round2(n.get(1) * n.get(2)) + "이에요.";
            return r;
        }
        // 복소수 제곱(36차 추가): "복소수제곱 1 1"은
        // (1+i)^2라 0+2i입니다.
        if (flat.contains("복소수제곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수제곱 1 1이에요."; return r; }
            double re = n.get(0) * n.get(0) - n.get(1) * n.get(1);
            double im = 2 * n.get(0) * n.get(1);
            r.reply = "복소수 제곱은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 방향각(36차 추가): "벡터방향각 1 1"은 오른쪽을
        // 기준으로 45도입니다. 0 벡터면 안내만 합니다.
        if (flat.contains("벡터방향각") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2 || (n.get(0) == 0 && n.get(1) == 0)) { r.reply = "0이 아닌 벡터 성분 두 개를 말해 주세요. 예를 들면 벡터방향각 1 1이에요."; return r; }
            double deg = Math.toDegrees(Math.atan2(n.get(1), n.get(0)));
            r.reply = "벡터 방향각은 약 " + round2(deg) + "도예요.";
            return r;
        }
        // 행렬 열합(36차 추가): "행렬열합 1 2 3 4"는 첫 열
        // 1+3=4, 둘째 열 2+4=6입니다.
        if (flat.contains("행렬열합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬열합 1 2 3 4예요."; return r; }
            r.reply = "행렬 열합은 첫 열 약 "
                    + round2(n.get(0) + n.get(2)) + ", 둘째 열 약 "
                    + round2(n.get(1) + n.get(3)) + "이에요.";
            return r;
        }
        // 벡터 평행사변형 넓이(36차 추가):
        // "벡터평행사변형넓이 1 0 0 1"은 외적 절댓값 1입니다.
        // 한쪽이라도 0 벡터면 안내만 합니다.
        if (flat.contains("벡터평행사변형넓이") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double lenA = n.size() < 4 ? 0
                    : Math.hypot(n.get(0), n.get(1));
            double lenB = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || lenA == 0 || lenB == 0) { r.reply = "0이 아닌 벡터 성분 네 개를 말해 주세요. 예를 들면 벡터평행사변형넓이 1 0 0 1이에요."; return r; }
            double area = Math.abs(n.get(0) * n.get(3)
                    - n.get(1) * n.get(2));
            r.reply = "벡터 평행사변형 넓이는 약 " + round2(area)
                    + "이에요.";
            return r;
        }
        // 복소수 세제곱(37차 추가): "복소수세제곱 1 1"은
        // (1+i)^3이라 -2+2i입니다.
        if (flat.contains("복소수세제곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수세제곱 1 1이에요."; return r; }
            double a = n.get(0);
            double b = n.get(1);
            double re = a * a * a - 3 * a * b * b;
            double im = 3 * a * a * b - b * b * b;
            r.reply = "복소수 세제곱은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 삼각형 넓이(37차 추가):
        // "벡터삼각형넓이 1 0 0 1"은 외적 절댓값의 절반인
        // 0.5입니다. 한쪽이라도 0 벡터면 안내만 합니다.
        if (flat.contains("벡터삼각형넓이") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            double lenA = n.size() < 4 ? 0
                    : Math.hypot(n.get(0), n.get(1));
            double lenB = n.size() < 4 ? 0
                    : Math.hypot(n.get(2), n.get(3));
            if (n.size() < 4 || lenA == 0 || lenB == 0) { r.reply = "0이 아닌 벡터 성분 네 개를 말해 주세요. 예를 들면 벡터삼각형넓이 1 0 0 1이에요."; return r; }
            double area = Math.abs(n.get(0) * n.get(3)
                    - n.get(1) * n.get(2)) / 2;
            r.reply = "벡터 삼각형 넓이는 약 " + round2(area)
                    + "이에요.";
            return r;
        }
        // 행렬 행합(37차 추가): "행렬행합 1 2 3 4"는 첫 행
        // 1+2=3, 둘째 행 3+4=7입니다.
        if (flat.contains("행렬행합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬행합 1 2 3 4예요."; return r; }
            r.reply = "행렬 행합은 첫 행 약 "
                    + round2(n.get(0) + n.get(1)) + ", 둘째 행 약 "
                    + round2(n.get(2) + n.get(3)) + "이에요.";
            return r;
        }
        // 복소수 켤레곱(37차 추가): "복소수켤레곱 1 1"은
        // (1+i)(1-i)라 2입니다.
        if (flat.contains("복소수켤레곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수켤레곱 1 1이에요."; return r; }
            double out = n.get(0) * n.get(0) + n.get(1) * n.get(1);
            r.reply = "복소수 켤레곱은 약 " + round2(out)
                    + "이에요.";
            return r;
        }
        // 복소수 네제곱(38차 추가): "복소수네제곱 1 1"은
        // (1+i)^4라 -4입니다.
        if (flat.contains("복소수네제곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수네제곱 1 1이에요."; return r; }
            double a = n.get(0);
            double b = n.get(1);
            double re = a * a * a * a - 6 * a * a * b * b
                    + b * b * b * b;
            double im = 4 * a * a * a * b - 4 * a * b * b * b;
            r.reply = "복소수 네제곱은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 성분곱(38차 추가): "벡터성분곱 1 2 3 4"는
        // 성분끼리 곱해 3과 8입니다.
        if (flat.contains("벡터성분곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터성분곱 1 2 3 4예요."; return r; }
            r.reply = "벡터 성분곱은 약 "
                    + round2(n.get(0) * n.get(2)) + "과 약 "
                    + round2(n.get(1) * n.get(3)) + "이에요.";
            return r;
        }
        // 행렬 대각차(38차 추가): "행렬대각차 1 2 3 4"는
        // 주대각선 차 1-4=-3, 반대각선 차 2-3=-1입니다.
        if (flat.contains("행렬대각차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬대각차 1 2 3 4예요."; return r; }
            r.reply = "행렬 대각차는 주대각선 약 "
                    + round2(n.get(0) - n.get(3)) + ", 반대각선 약 "
                    + round2(n.get(1) - n.get(2)) + "이에요.";
            return r;
        }
        // 행렬 전체합(38차 추가): "행렬전체합 1 2 3 4"는
        // 네 성분을 모두 더해 10입니다.
        if (flat.contains("행렬전체합") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬전체합 1 2 3 4예요."; return r; }
            double out = n.get(0) + n.get(1) + n.get(2) + n.get(3);
            r.reply = "행렬 전체합은 약 " + round2(out) + "이에요.";
            return r;
        }
        // 복소수 다섯제곱(39차 추가): "복소수다섯제곱 1 1"은
        // (1+i)^5라 -4-4i입니다.
        if (flat.contains("복소수다섯제곱") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 2) { r.reply = "실수부와 허수부 두 개를 말해 주세요. 예를 들면 복소수다섯제곱 1 1이에요."; return r; }
            double a = n.get(0);
            double b = n.get(1);
            double re = a * a * a * a * a - 10 * a * a * a * b * b
                    + 5 * a * b * b * b * b;
            double im = 5 * a * a * a * a * b
                    - 10 * a * a * b * b * b + b * b * b * b * b;
            r.reply = "복소수 다섯제곱은 약 " + round2(re)
                    + (im < 0 ? " - " + round2(-im) : " + " + round2(im))
                    + "i예요.";
            return r;
        }
        // 벡터 성분차(39차 추가): "벡터성분차 3 5 1 2"는
        // 성분끼리 빼서 2와 3입니다.
        if (flat.contains("벡터성분차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "벡터 성분 네 개를 말해 주세요. 예를 들면 벡터성분차 3 5 1 2예요."; return r; }
            r.reply = "벡터 성분차는 약 "
                    + round2(n.get(0) - n.get(2)) + "와 약 "
                    + round2(n.get(1) - n.get(3)) + "이에요.";
            return r;
        }
        // 행렬 행차(39차 추가): "행렬행차 5 2 7 3"은 첫 행 차
        // 5-2=3, 둘째 행 차 7-3=4입니다.
        if (flat.contains("행렬행차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬행차 5 2 7 3이에요."; return r; }
            r.reply = "행렬 행차는 첫 행 약 "
                    + round2(n.get(0) - n.get(1)) + ", 둘째 행 약 "
                    + round2(n.get(2) - n.get(3)) + "이에요.";
            return r;
        }
        // 행렬 열차(39차 추가): "행렬열차 5 2 7 3"은 첫 열 차
        // 5-7=-2, 둘째 열 차 2-3=-1입니다.
        if (flat.contains("행렬열차") && !flat.contains("싫")) {
            Result r = new Result(); r.mode = FeatureCatalog.VOICE;
            java.util.List<Double> n = numberList(text);
            if (n.size() < 4) { r.reply = "행렬 성분 네 개를 말해 주세요. 예를 들면 행렬열차 5 2 7 3이에요."; return r; }
            r.reply = "행렬 열차는 첫 열 약 "
                    + round2(n.get(0) - n.get(2)) + ", 둘째 열 약 "
                    + round2(n.get(1) - n.get(3)) + "이에요.";
            return r;
        }
        // 원 넓이·둘레만 말하고 반지름·지름을 안 말하면 안내합니다.
        if ((flat.contains("원넓이") || flat.contains("원둘레"))
                && !flat.contains("싫")) {
            Result r = new Result();
            r.mode = FeatureCatalog.VOICE;
            r.reply = "반지름이나 지름을 함께 말해 주세요. "
                    + "예를 들면 반지름 3미터 원 넓이예요.";
            return r;
        }
        return null;
    }

    /** 장보기 문장에서 항목만 떼어 냅니다. */
    private static String shoppingItem(String text) {
        String item = (text == null ? "" : text)
                .replace("장보기 목록에서", "").replace("장보기 목록에", "")
                .replace("장보기에서", "")
                .replace("장보기에", "").replace("장보기", "")
                .replace("사야 해요", "").replace("사야 해", "")
                .replace("사야해요", "").replace("사야해", "")
                .replace("추가해 줘", "").replace("추가해줘", "")
                .replace("넣어 줘", "").replace("넣어줘", "")
                .replace("적어 줘", "").replace("적어줘", "")
                .replace("빼 줘", "").replace("빼줘", "")
                .replace("지워 줘", "").replace("지워줘", "")
                .trim();
        while (item.endsWith(".") || item.endsWith("!")) {
            item = item.substring(0, item.length() - 1).trim();
        }
        return item;
    }

    /**
     * 평균·합계용 숫자 목록입니다. 날짜(2026-12-16)와 연도(2026년)는
     * 숫자로 세지 않고, "-10"과 "마이너스 10"은 음수로 읽습니다.
     */
    private static long gcdLong(long a, long b) {
        while (b != 0) {
            long t = a % b;
            a = b;
            b = t;
        }
        return Math.max(1L, a);
    }

    private static java.util.List<Double> numberList(String text) {
        String cleaned = (text == null ? "" : text)
                .replaceAll("\\d{4}-\\d{1,2}-\\d{1,2}", " ")
                .replaceAll("\\d{4}년", " ");
        java.util.List<Double> values = new java.util.ArrayList<>();
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("(마이너스\\s*|(?<!\\d)-)?(\\d+(?:\\.\\d+)?)")
                .matcher(cleaned);
        while (m.find()) {
            double v = Double.parseDouble(m.group(2));
            values.add(m.group(1) != null ? -v : v);
        }
        return values;
    }

    /** "3천5백원", "만3천5백원", "5백원" 같은 금액을 모두 읽습니다. */
    private static java.util.List<Long> wonAmounts(String flat) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile(
                "(\\d+)만(\\d+)천(\\d+)백원|(?<!\\d)만(\\d+)천(\\d+)백원"
                + "|(\\d+)천(\\d+)백원|(\\d+)만(\\d+)천원"
                + "|(?<!\\d)만(\\d+)천원"
                + "|(\\d+(?:\\.\\d+)?)(만원|천원|백원|원)"
                + "|(?<!\\d)만원|(?<!\\d)천원|(?<!\\d)백원").matcher(flat);
        java.util.List<Long> values = new java.util.ArrayList<>();
        while (m.find()) {
            boolean tooLong = false;
            for (int gi = 1; gi <= 10; gi++) {
                if (m.group(gi) != null && m.group(gi).length() > 12) {
                    tooLong = true;
                }
            }
            if (m.group(11) != null
                    && Double.parseDouble(m.group(11)) > 1e15) {
                tooLong = true;
            }
            if (tooLong) continue;
            long value;
            if (m.group(1) != null) {
                value = Long.parseLong(m.group(1)) * 10000
                        + Long.parseLong(m.group(2)) * 1000
                        + Long.parseLong(m.group(3)) * 100;
            } else if (m.group(4) != null) {
                value = 10000 + Long.parseLong(m.group(4)) * 1000
                        + Long.parseLong(m.group(5)) * 100;
            } else if (m.group(6) != null) {
                value = Long.parseLong(m.group(6)) * 1000
                        + Long.parseLong(m.group(7)) * 100;
            } else if (m.group(8) != null) {
                value = Long.parseLong(m.group(8)) * 10000
                        + Long.parseLong(m.group(9)) * 1000;
            } else if (m.group(10) != null) {
                value = 10000 + Long.parseLong(m.group(10)) * 1000;
            } else if (m.group(11) != null) {
                value = Math.round(Double.parseDouble(m.group(11))
                        * ("만원".equals(m.group(12)) ? 10000
                        : "천원".equals(m.group(12)) ? 1000
                        : "백원".equals(m.group(12)) ? 100 : 1));
            } else {
                value = m.group().equals("만원") ? 10000
                        : m.group().equals("천원") ? 1000 : 100;
            }
            values.add(value);
        }
        return values;
    }

    private static String round2(double v) {
        double r = Math.round(v * 100.0) / 100.0;
        if (Math.abs(r) >= 1e15) {
            return String.format(java.util.Locale.US,
                    r == Math.floor(r) ? "%.0f" : "%.2f", r);
        }
        return r == Math.floor(r) ? String.valueOf((long) r)
                : String.valueOf(r);
    }

    /**
     * 5627, 5621, 금천08번, 08번처럼 버스 이름만 말하거나
     * "언제 도착해", "어디까지 왔어"라고 물으면 네이버 검색을 열어 주고,
     * 가까운 역 방향과 가까운 정류장 도착 예정 분을 음성으로 안내합니다.
     * 설치된 네이버 앱이 있으면 그 앱으로 열고, 없으면 웹으로 엽니다.
     * 도착 분은 화면에 뜬 값을 접근성으로 읽어 말합니다. 시간을 지어내지 않습니다.
     */
    private static Result busResult(Context ctx, String flat, String text) {
        String bus = null;
        boolean busContext = flat.contains("버스") || flat.contains("언제")
                || flat.contains("도착") || flat.contains("어디까지")
                || flat.contains("몇분") || flat.contains("정류장");
        // "108번", "28번" 속 08·8을 금천08로 보지 않습니다.
        if (flat.contains("금천08") || flat.contains("금천8번")
                || flat.contains("금천공팔") || flat.contains("금천팔")
                || (flat.contains("공팔번") && busContext) || flat.equals("공팔번")
                || flat.equals("08번") || flat.equals("08")
                || (flat.matches(".*(?<!\\d)08번.*") && busContext)
                || (flat.matches(".*(?<!\\d)8번.*") && busContext)) {
            // 단독 "8번"은 기능 8번(수면 챙기기)으로 둡니다.
            bus = "금천08";
        } else {
            java.util.regex.Matcher m = java.util.regex.Pattern
                    .compile("(\\d{3,5})(번)?").matcher(flat);
            if (m.find()) {
                String num = m.group(1);
                boolean ask = flat.contains("버스") || flat.contains("언제")
                        || flat.contains("도착") || flat.contains("어디까지")
                        || flat.contains("몇분") || flat.contains("정류장")
                        || flat.equals(num) || flat.equals(num + "번");
                // 연도·가격 같은 숫자는 버스로 보지 않습니다.
                // 211~500번 기능 번호를 말한 것도 버스로 보지 않습니다.
                boolean featureNo = flat.matches("\\d{1,3}번")
                        && Integer.parseInt(num) <= 500;
                if (ask && !featureNo && !flat.contains("원")
                        && !flat.contains("년")) bus = num;
            }
        }
        if (bus == null && flat.contains("버스")
                && (flat.contains("언제") || flat.contains("도착")
                || flat.contains("어디까지") || flat.contains("몇분")
                || flat.equals("버스"))) {
            bus = "버스";
        }
        if (bus == null) return null;
        String direction;
        if ("5627".equals(bus) || "5621".equals(bus)) {
            direction = "구로디지털단지역 방향 기준으로 찾아 드릴게요. ";
        } else if ("금천08".equals(bus)) {
            direction = "가까운 역인 금천구청역 방향 기준으로 찾아 드릴게요. ";
        } else {
            direction = "가까운 역 방향과 가까운 정류장을 네이버에서 확인해 드릴게요. ";
        }
        Result r = new Result();
        r.appName = "__bus__:" + bus;
        r.mode = FeatureCatalog.VOICE;
        String query = "버스".equals(bus) ? text
                : ("5627".equals(bus) || "5621".equals(bus))
                        ? bus + " 버스 금천평생학습관 독산초등학교 구로디지털단지역 방향"
                        : "금천08".equals(bus)
                                ? "금천08 버스 금천평생학습관 독산초등학교 금천구청역 방향"
                                : bus + " 버스";
        r.launchIntent = new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://search.naver.com/search.naver?query="
                        + Uri.encode(query)));
        // 설치된 네이버 앱이 있으면 앱으로 열고, 없으면 오버레이가 웹으로 다시 엽니다.
        try {
            if (ctx.getPackageManager().getLaunchIntentForPackage(
                    "com.nhn.android.search") != null) {
                r.launchIntent.setPackage("com.nhn.android.search");
            }
        } catch (Exception ignored) { }
        r.reply = bus + " 버스예요. " + direction
                + "네이버 검색을 열어 드릴게요. 가까운 정류장 도착 예정 분을 읽어 드릴게요.";
        return r;
    }

    /** "오육이칠", "5 6 2 7", "오천육백이십칠" 같은 발음을 숫자로 바꿉니다. */
    public static String normalizeNumbers(String flat) {
        String[][] words = {
            {"오천육백이십칠", "5627"}, {"오육이칠", "5627"},
            {"영", "0"}, {"공", "0"}, {"일", "1"}, {"이", "2"}, {"삼", "3"},
            {"사", "4"}, {"오", "5"}, {"육", "6"}, {"칠", "7"}, {"팔", "8"}, {"구", "9"}
        };
        // 긴 버스 번호 표현을 먼저 바꿉니다.
        String out = flat.replace("오천육백이십칠", "5627").replace("오육이칠", "5627")
                .replace("오천오백삼십오", "5535").replace("오오삼오", "5535")
                .replace("오천육백이십일", "5621").replace("오육이일", "5621");
        // 숫자 낱말이 세 개 이상 이어질 때만 숫자로 바꿉니다. 일반 말을 망치지 않게요.
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("[영공일이삼사오육칠팔구]{3,5}").matcher(out);
        StringBuffer sb = new StringBuffer();
        while (m.find()) {
            StringBuilder digits = new StringBuilder();
            for (char c : m.group().toCharArray()) {
                for (String[] w : words) {
                    if (w[0].length() == 1 && w[0].charAt(0) == c) digits.append(w[1]);
                }
            }
            m.appendReplacement(sb, digits.toString());
        }
        m.appendTail(sb);
        return sb.toString();
    }


    public static String findContactNumber(Context ctx, String who) {
        if (who == null || who.trim().isEmpty()) return null;
        String target = who.trim();
        try {
            // 이름이 똑같은 연락처를 먼저 찾습니다. "엄마"를 찾는데
            // "엄마친구"가 먼저 걸려 엉뚱한 번호를 열지 않게 합니다.
            String exact = queryContact(ctx,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " = ?",
                    new String[]{target});
            if (exact != null) return exact;
            // %·_ 같은 와일드카드로 아무 연락처나 걸리지 않게 합니다.
            String escaped = target.replace("\\", "\\\\")
                    .replace("%", "\\%").replace("_", "\\_");
            return queryContact(ctx,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME
                            + " LIKE ? ESCAPE '\\'",
                    new String[]{"%" + escaped + "%"});
        } catch (Exception e) {
            return null;
        }
    }

    private static String queryContact(Context ctx, String selection,
                                       String[] args) {
        android.database.Cursor c = ctx.getContentResolver().query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{ContactsContract.CommonDataKinds.Phone.NUMBER},
                selection, args, null);
        if (c == null) return null;
        try {
            return c.moveToFirst() ? c.getString(0) : null;
        } finally {
            c.close();
        }
    }

    private static boolean isQuestion(String flat) {
        return flat.contains("왜") || flat.contains("어떻게") || flat.contains("뭐야")
                || flat.contains("무엇") || flat.contains("알려줘") || flat.contains("설명")
                || flat.contains("제미나이") || flat.contains("제미니")
                || flat.contains("ai한테") || flat.contains("ai에게")
                || flat.endsWith("?") || flat.contains("궁금");
    }

    private static boolean isSearchCommand(String flat) {
        if (flat.contains("검색")) return true;
        if (flat.contains("버스") && (flat.contains("언제") || flat.contains("도착")
                || flat.contains("몇분") || flat.contains("위치"))) return true;
        // "5627 언제 와"처럼 버스 번호와 도착 질문이 함께 있으면 검색합니다.
        if (flat.matches(".*\\d{3,5}.*")
                && (flat.contains("언제와") || flat.contains("언제와요")
                || flat.contains("도착") || flat.contains("몇분"))) return true;
        if (flat.contains("날씨") && (flat.contains("어때") || flat.contains("알려")
                || flat.contains("검색") || flat.length() <= 10)) return true;
        return false;
    }

    private static String searchQuery(Context ctx, String text, String flat) {
        java.util.regex.Matcher m =
                java.util.regex.Pattern.compile("(\\d{3,5})").matcher(flat);
        if (m.find() && !flat.contains("원") && !flat.contains("년")) {
            return m.group(1) + " 버스 도착정보";
        }
        String q = text.replace("네이버에", "").replace("네이버에서", "")
                .replace("네이버로", "").replace("검색해줘", "")
                .replace("검색해", "").replace("검색", "")
                .replace("알려줘", "").replace("제미나이한테", "").replace("제미나이에게", "")
                .replace("제미나이", "").replace("구글에서", "").replace("구글로", "")
                .replace("크롬에서", "").replace("크롬으로", "").replace("딸기야", "")
                .replace("동치미야", "").replace("동치아", "")
                .replace(NameStore.name(ctx) + "야", "")
                .replace(NameStore.name(ctx) + "아", "").trim();
        if (q.isEmpty()) q = text.trim();
        if (q.contains("날씨") && !q.contains("오늘")) q = "오늘 " + q;
        return q;
    }

    private static String displayName(String key) {
        if ("유투브".equals(key)) return "유튜브";
        if ("카톡".equals(key)) return "카카오톡";
        if ("인스타".equals(key)) return "인스타그램";
        if ("배민".equals(key)) return "배달의민족";
        return key;
    }

    private static Result openPackage(Context ctx, String name, String pkg) {
        Result r = new Result();
        Intent launch;
        try {
            launch = ctx.getPackageManager().getLaunchIntentForPackage(pkg);
        } catch (Exception e) {
            launch = null;
        }
        if (launch == null) {
            r.reply = name + " 앱이 이 기기에 없어요.";
            return r;
        }
        r.appName = name;
        r.launchIntent = launch;
        r.launchPackage = pkg;
        // 금융 앱은 열어만 줍니다. 열기 전에 오버레이·말풍선·듣기가
        // 먼저 멈추도록 표시해 두고, 안쪽 버튼은 누르지 않습니다.
        r.financeLaunch = ChatTapService.isFinanceApp(ctx, pkg)
                || ChatTapService.isFinanceName(name);
        r.reply = r.financeLaunch
                ? name + " 열어 드릴게요. 금융 화면에서는 제가 숨고 조용히 있을게요."
                : name + " 열어 드릴게요.";
        return r;
    }

    private static boolean torchOn = false;

    private static boolean setTorch(Context ctx, boolean on) {
        try {
            android.hardware.camera2.CameraManager cm =
                    (android.hardware.camera2.CameraManager)
                            ctx.getSystemService(Context.CAMERA_SERVICE);
            if (cm == null) return false;
            for (String id : cm.getCameraIdList()) {
                Boolean flash = cm.getCameraCharacteristics(id).get(
                        android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (flash != null && flash) {
                    cm.setTorchMode(id, on);
                    torchOn = on;
                    return true;
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }
}
