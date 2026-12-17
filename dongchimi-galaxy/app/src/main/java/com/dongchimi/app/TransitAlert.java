package com.dongchimi.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;
import org.xmlpull.v1.XmlPullParser;
import org.xmlpull.v1.XmlPullParserFactory;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.StringReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;

/**
 * 동치미 교통 알림.
 *
 * 사용자가 가까운 정류장에서 역전 가는 버스가 몇 분 남았는지,
 * 역전에서 지하철을 어느 방향으로 타는지 딸기가 알려 줍니다.
 *
 * 고정 경로 (사용자 확인, 2026-12-15):
 *   - 버스 5627, 금천평생학습관·독산초등학교(18186) 정류장,
 *     구로디지털단지역 방향
 *   - 구로디지털단지역에서 잠실 방향 지하철 (다음 역 신림 방면)
 *
 * 열쇠 없이 되는 부분:
 *   - 정해진 시간에 알림 울리기 (평일 06:35 버스, 평일 06:55 지하철,
 *     일요일 12:20 버스, 토요일은 쉬기)
 *   - "5627 언제 와", "버스 몇 분 남았어", "지하철 어디 방향이야"
 *     같은 말 알아듣기
 *   - 타는 곳·방향 안내 말하기, 네이버 도착정보 검색 열기
 *
 * 열쇠가 필요한 부분 (무료 공공데이터):
 *   - 실시간 버스 도착: 공공데이터포털(data.go.kr)
 *     "서울특별시_버스도착정보조회 서비스" 활용신청 후 받은 서비스키
 *   - 실시간 지하철 도착: 서울 열린데이터광장(data.seoul.go.kr)
 *     "서울시 지하철 실시간 도착정보" 인증키
 *   열쇠는 코드나 독스에 적지 말고, 앱 설정에서 사용자가 직접 넣어
 *   기기 안에만 저장합니다. 열쇠가 없으면 시간을 지어내지 않고
 *   "실시간 확인은 열쇠가 필요해요"라고 말한 뒤 네이버 검색을 엽니다.
 */
public class TransitAlert {

    // ---- 고정 경로 ----
    public static final String BUS_NUMBER = "5627";
    public static final String STOP_NAME = "금천평생학습관·독산초등학교";
    public static final String STOP_ARS_ID = "18186"; // 정류소 번호
    public static final String BUS_DIRECTION = "구로디지털단지역 방향";
    public static final String SUBWAY_STATION = "구로디지털단지";
    public static final String SUBWAY_DIRECTION = "잠실 방향";
    /** 구로디지털단지역에서 잠실 쪽으로 갈 때 다음 역. 방향 거르기에 씁니다. */
    public static final String SUBWAY_NEXT_STATION = "신림";
    /** 역에 도착한 뒤 고를 수 있는 두 방향입니다. */
    public static final String DIR_JAMSIL = "jamsil";
    public static final String DIR_HONGDAE = "hongdae";
    public static final String SUBWAY_DIRECTION_OPPOSITE = "홍대입구 방향";
    /** 홍대입구 쪽으로 갈 때 다음 역. 방향 거르기에 씁니다. */
    public static final String SUBWAY_NEXT_STATION_OPPOSITE = "대림";
    /** 서울 지하철 실시간 도착정보의 2호선 코드. */
    public static final String SUBWAY_LINE_ID = "1002";

    // ---- 알림 시간 (사용자 확인: 평일 버스 06:35, 지하철 06:55, 일요일 버스 12:20) ----
    public static final int WEEKDAY_BUS_HOUR = 6;
    public static final int WEEKDAY_BUS_MINUTE = 35;
    public static final int WEEKDAY_SUBWAY_HOUR = 6;
    public static final int WEEKDAY_SUBWAY_MINUTE = 55;
    public static final int SUNDAY_BUS_HOUR = 12;
    public static final int SUNDAY_BUS_MINUTE = 20;

    private static final String PREFS = "dongchimi_transit";
    private static final String KEY_BUS_SERVICE_KEY = "bus_service_key";
    private static final String KEY_SUBWAY_KEY = "subway_key";
    private static final String KEY_ALERT_ON = "alert_on";


    public interface Callback {
        /** 메인 스레드에서 불립니다. message를 말풍선·음성으로 알려 주세요. */
        void onMessage(String message);
    }

    // ================= 열쇠 저장 (기기 안에만) =================

    /** 빈 열쇠로는 저장하지 않습니다. 실수로 빈칸을 저장해 열쇠가 지워지지 않게요. */
    public static boolean saveBusServiceKey(Context ctx, String key) {
        if (key == null || key.trim().isEmpty()) return false;
        prefs(ctx).edit().putString(KEY_BUS_SERVICE_KEY, key.trim()).commit();
        clearCache();
        return true;
    }

    public static boolean saveSubwayKey(Context ctx, String key) {
        if (key == null || key.trim().isEmpty()) return false;
        prefs(ctx).edit().putString(KEY_SUBWAY_KEY, key.trim()).commit();
        clearCache();
        return true;
    }

    public static boolean hasBusKey(Context ctx) {
        return !prefs(ctx).getString(KEY_BUS_SERVICE_KEY, "").isEmpty();
    }

    public static boolean hasSubwayKey(Context ctx) {
        return !prefs(ctx).getString(KEY_SUBWAY_KEY, "").isEmpty();
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static void clearCache() {
        // 단계별 조회는 저장해 둔 옛 답을 쓰지 않습니다.
    }

    // ================= 말 알아듣기 (열쇠 없이 됨) =================

    /**
     * 교통 질문인지 봅니다. Commands.handle()에서 검색으로 넘기기 전에
     * 먼저 이 검사를 넣어 주세요. flat은 띄어쓰기를 뺀 명령입니다.
     * 예: "5627언제와", "버스몇분남았어", "지하철어디방향이야",
     *     "역전가는버스알려줘", "잠실방향몇분남았어"
     */
    public static boolean isTransitCommand(String flat) {
        if (flat == null || flat.isEmpty()) return false;
        boolean asksTime = flat.contains("언제") || flat.contains("몇분")
                || flat.contains("도착") || flat.contains("남았");
        boolean bus = flat.contains(BUS_NUMBER) || flat.contains("버스");
        boolean subway = flat.contains("지하철") || flat.contains("잠실")
                || flat.contains("구로디지털");
        boolean direction = flat.contains("방향") || flat.contains("어디로")
                || flat.contains("어느쪽");
        return (bus && asksTime) || (subway && (asksTime || direction))
                || (flat.contains("교통") && (asksTime || flat.contains("알려")))
                || isStationArrivalCommand(flat)
                || directionFromText(flat) != null;
    }

    /**
     * 버스를 타고 가까운 역에 도착했다고 말한 경우입니다.
     * 이때 어느 방향 지하철을 탈지 묻고, 방향을 누르면 그 방향 도착을 알려 줍니다.
     */
    public static boolean isStationArrivalCommand(String flat) {
        if (flat == null || flat.isEmpty()) return false;
        boolean station = flat.contains("역에") || flat.contains("역전")
                || flat.contains("역도착") || flat.contains("구로디지털")
                || flat.contains("지하철역");
        boolean arrived = flat.contains("도착") || flat.contains("왔어")
                || flat.contains("왔어요") || flat.contains("내렸")
                || flat.contains("어느방향") || flat.contains("어디방향")
                || flat.contains("방향골라") || flat.contains("방향알려");
        return station && arrived;
    }

    /**
     * 말한 방향을 두 방향 중 하나로 바꿉니다. 방향을 말하지 않았으면 null입니다.
     * 잠실·신림·강남·사당 쪽은 잠실 방향, 홍대·신도림·대림·시청 쪽은 반대 방향입니다.
     */
    public static String directionFromText(String flat) {
        if (flat == null || flat.isEmpty()) return null;
        boolean subwayContext = flat.contains("지하철") || flat.contains("방향")
                || flat.contains("역") || flat.contains("몇분")
                || flat.contains("언제") || flat.contains("도착");
        if (!subwayContext) return null;
        // 두 방향을 모두 말하면 나중에 말한 방향을 고릅니다.
        int jamsilAt = Math.max(Math.max(flat.lastIndexOf("잠실"),
                flat.lastIndexOf("신림")),
                Math.max(flat.lastIndexOf("강남"), flat.lastIndexOf("사당")));
        int hongdaeAt = Math.max(Math.max(flat.lastIndexOf("홍대"),
                flat.lastIndexOf("신도림")),
                Math.max(flat.lastIndexOf("대림"), flat.lastIndexOf("시청")));
        if (jamsilAt < 0 && hongdaeAt < 0) return null;
        return jamsilAt > hongdaeAt ? DIR_JAMSIL : DIR_HONGDAE;
    }

    public static String directionLabel(String direction) {
        return DIR_HONGDAE.equals(direction)
                ? SUBWAY_DIRECTION_OPPOSITE + " (대림 방면)"
                : SUBWAY_DIRECTION + " (신림 방면)";
    }

    static String directionNextStation(String direction) {
        return DIR_HONGDAE.equals(direction)
                ? SUBWAY_NEXT_STATION_OPPOSITE : SUBWAY_NEXT_STATION;
    }

    /** 1단계: 가까운 정류장에서 가까운 역으로 가는 버스 안내입니다. */
    public static String guideBusWithoutKey() {
        return STOP_NAME + " 정류장(" + STOP_ARS_ID + ")에서 "
                + BUS_NUMBER + "번 " + BUS_DIRECTION + " 버스를 타세요. "
                + "실시간으로 몇 분 남았는지는 무료 공공데이터 열쇠를 "
                + "설정에서 넣으면 바로 알려 드릴게요. 지금은 네이버 "
                + "도착정보를 열어 드릴게요. 역에 도착하면 "
                + "\"역 도착했어\"라고 말해 주세요. 어느 방향인지 물어볼게요.";
    }

    /** 2단계: 역에서 방향을 고른 뒤, 열쇠가 없을 때 하는 안내입니다. */
    public static String guideSubwayWithoutKey(String direction) {
        return "구로디지털단지역에서 " + directionLabel(direction)
                + " 지하철을 타세요. 실시간으로 몇 분 남았는지는 "
                + "무료 공공데이터 열쇠를 설정에서 넣으면 바로 알려 드릴게요. "
                + "지금은 네이버 도착정보를 열어 드릴게요.";
    }

    /** 열쇠가 없을 때 지어내지 않고 하는 안내. */
    public static String guideWithoutKey() {
        return STOP_NAME + " 정류장(" + STOP_ARS_ID + ")에서 "
                + BUS_NUMBER + "번 " + BUS_DIRECTION + " 버스를 타세요. "
                + "구로디지털단지역에서는 " + SUBWAY_DIRECTION
                + " 지하철을 타세요. 실시간으로 몇 분 남았는지는 "
                + "무료 공공데이터 열쇠를 넣으면 바로 알려 드릴게요. "
                + "지금은 네이버 도착정보를 열어 드릴게요.";
    }

    /** 열쇠가 없을 때 열어 줄 네이버 검색. */
    public static Intent naverArrivalIntent() {
        String query = BUS_NUMBER + " 버스 도착정보 " + STOP_NAME;
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(
                "https://search.naver.com/search.naver?query=" + Uri.encode(query)));
        intent.setPackage("com.nhn.android.search");
        return intent;
    }

    /** 열쇠가 없을 때 열어 줄 지하철 네이버 검색. */
    public static Intent naverSubwayIntent() {
        return naverSubwayIntent(DIR_JAMSIL);
    }

    /** 고른 방향의 지하철 네이버 검색입니다. */
    public static Intent naverSubwayIntent(String direction) {
        String query = "구로디지털단지역 "
                + (DIR_HONGDAE.equals(direction)
                        ? SUBWAY_DIRECTION_OPPOSITE : SUBWAY_DIRECTION)
                + " 지하철 도착정보";
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(
                "https://search.naver.com/search.naver?query=" + Uri.encode(query)));
        intent.setPackage("com.nhn.android.search");
        return intent;
    }

    // ================= 실시간 조회 (열쇠 필요) =================

    /**
     * 1단계만 묻습니다. 가까운 정류장에서 가까운 역으로 가는 버스 도착입니다.
     * 열쇠가 없으면 시간을 지어내지 않고 타는 곳과 열쇠 안내를 돌려줍니다.
     */
    public static void askBus(final Context ctx, final Callback callback) {
        final Context app = ctx.getApplicationContext();
        final String busKey = prefs(app).getString(KEY_BUS_SERVICE_KEY, "");
        if (busKey.isEmpty()) {
            callback.onMessage(guideBusWithoutKey());
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                String bus = fetchBusArrival(busKey);
                final String message = (bus != null ? bus
                        : BUS_NUMBER + "번 버스 도착 시간은 확인 안 됨이에요.")
                        + " 역에 도착하면 \"역 도착했어\"라고 말해 주세요. "
                        + "어느 방향인지 물어볼게요.";
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override
                    public void run() {
                        callback.onMessage(message);
                    }
                });
            }
        }, "dongchimi-transit-bus").start();
    }

    /**
     * 2단계만 묻습니다. 역에서 고른 방향의 지하철 도착입니다.
     * 열쇠가 없으면 시간을 지어내지 않고 방향과 열쇠 안내를 돌려줍니다.
     */
    public static void askSubway(final Context ctx, final String direction,
                                 final Callback callback) {
        final Context app = ctx.getApplicationContext();
        final String subwayKey = prefs(app).getString(KEY_SUBWAY_KEY, "");
        if (subwayKey.isEmpty()) {
            callback.onMessage(guideSubwayWithoutKey(direction));
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                String subway = fetchSubwayArrival(subwayKey, direction);
                final String message = subway != null ? subway
                        : directionLabel(direction)
                                + " 지하철 도착 시간은 확인 안 됨이에요.";
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override
                    public void run() {
                        callback.onMessage(message);
                    }
                });
            }
        }, "dongchimi-transit-subway").start();
    }

    /**
     * 서울시 버스도착정보조회: 정류소 번호(arsId)로 그 정류장의
     * 도착 정보를 받아 5627번만 골라 읽습니다.
     * 응답 항목: rtNm(노선명), arrmsg1·arrmsg2(도착 안내 문장),
     * traTime1·traTime2(도착까지 남은 초).
     */
    static String fetchBusArrival(String serviceKey) {
        try {
            String url = "https://ws.bus.go.kr/api/rest/stationinfo/getStationByUid"
                    + "?serviceKey=" + URLEncoder.encode(serviceKey, "UTF-8")
                    + "&arsId=" + STOP_ARS_ID;
            String xml = httpGet(url);
            if (xml == null) return null;

            XmlPullParser parser = XmlPullParserFactory.newInstance().newPullParser();
            parser.setInput(new StringReader(xml));
            String rtNm = null, arrmsg1 = null, arrmsg2 = null;
            String traTime1 = null, traTime2 = null;
            String tag = null;
            int event = parser.getEventType();
            while (event != XmlPullParser.END_DOCUMENT) {
                if (event == XmlPullParser.START_TAG) {
                    tag = parser.getName();
                    if ("itemList".equals(tag)) {
                        rtNm = arrmsg1 = arrmsg2 = traTime1 = traTime2 = null;
                    }
                } else if (event == XmlPullParser.TEXT && tag != null) {
                    String text = parser.getText() == null ? "" : parser.getText().trim();
                    if ("rtNm".equals(tag) || "busRouteAbrv".equals(tag)) rtNm = text;
                    else if ("arrmsg1".equals(tag)) arrmsg1 = text;
                    else if ("arrmsg2".equals(tag)) arrmsg2 = text;
                    else if ("traTime1".equals(tag)) traTime1 = text;
                    else if ("traTime2".equals(tag)) traTime2 = text;
                } else if (event == XmlPullParser.END_TAG) {
                    if ("itemList".equals(parser.getName())
                            && BUS_NUMBER.equals(rtNm)) {
                        return busSentence(arrmsg1, traTime1, arrmsg2, traTime2);
                    }
                    tag = null;
                }
                event = parser.next();
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private static String busSentence(String arrmsg1, String traTime1,
                                      String arrmsg2, String traTime2) {
        String first = arrivalPhrase(arrmsg1, traTime1);
        if (first == null) return null;
        StringBuilder sb = new StringBuilder();
        sb.append(STOP_NAME).append(" 정류장에서 ").append(BUS_NUMBER)
                .append("번 ").append(BUS_DIRECTION).append(" 버스는 ")
                .append(first);
        String second = arrivalPhrase(arrmsg2, traTime2);
        if (second != null) {
            sb.append(" 다음 버스는 ").append(second);
        }
        return sb.toString();
    }

    /** "3분 후 도착" 같은 문장을 만듭니다. 정보가 없으면 null입니다. */
    private static String arrivalPhrase(String arrmsg, String traTimeSec) {
        // 운행종료·출발대기는 남은 초가 같이 와도 분으로 말하지 않습니다.
        if (arrmsg != null && arrmsg.contains("운행종료")) {
            return "오늘 운행이 끝났어요.";
        }
        if (arrmsg != null && arrmsg.contains("출발대기")) {
            return "아직 출발 대기 중이에요.";
        }
        if (arrmsg != null && !arrmsg.isEmpty()) {
            // 예: "3분21초후[2번째 전]" → "약 3분 뒤에 와요."
            java.util.regex.Matcher m = java.util.regex.Pattern
                    .compile("(\\d+)분").matcher(arrmsg);
            if (arrmsg.contains("곧 도착")) return "곧 도착해요.";
            if (m.find()) {
                int min = Integer.parseInt(m.group(1));
                // "0분30초후"는 "약 0분"이 아니라 곧 도착입니다.
                if (min <= 0) return "곧 도착해요.";
                return "약 " + min + "분 뒤에 와요.";
            }
            return arrmsg + "예요.";
        }
        try {
            long sec = Long.parseLong(traTimeSec);
            if (sec > 0 && sec < 60) return "곧 도착해요.";
            if (sec >= 60) {
                long min = Math.max(1, Math.round(sec / 60.0));
                return "약 " + min + "분 뒤에 와요.";
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    /**
     * 서울시 지하철 실시간 도착정보: 구로디지털단지역에서
     * 2호선 잠실 방향(다음 역 신림 방면) 열차만 골라 읽습니다.
     * 응답 항목: subwayId(호선), trainLineNm(예: "잠실행 - 신림방면"),
     * arvlMsg2(도착 안내 문장), barvlDt(도착까지 남은 초).
     */
    static String fetchSubwayArrival(String key) {
        return fetchSubwayArrival(key, DIR_JAMSIL);
    }

    static String fetchSubwayArrival(String key, String direction) {
        try {
            String url = "https://swopenapi.seoul.go.kr/api/subway/"
                    + URLEncoder.encode(key, "UTF-8")
                    + "/json/realtimeStationArrival/0/20/"
                    + URLEncoder.encode(SUBWAY_STATION, "UTF-8");
            String json = httpGet(url);
            if (json == null) return null;
            JSONObject root = new JSONObject(json);
            JSONArray list = root.optJSONArray("realtimeArrivalList");
            if (list == null) return null;

            String first = null;
            String second = null;
            for (int i = 0; i < list.length(); i++) {
                JSONObject item = list.optJSONObject(i);
                if (item == null) continue;
                if (!SUBWAY_LINE_ID.equals(item.optString("subwayId"))) continue;
                String lineNm = item.optString("trainLineNm", "");
                // 잠실 쪽은 다음 역이 신림, 홍대입구 쪽은 다음 역이 대림입니다.
                if (!lineNm.contains(directionNextStation(direction))) continue;
                String phrase = subwayPhrase(item.optString("arvlMsg2", ""),
                        item.optString("barvlDt", ""));
                if (phrase == null) continue;
                if (first == null) first = phrase;
                else if (second == null) second = phrase;
                if (second != null) break;
            }
            if (first == null) return null;
            StringBuilder sb = new StringBuilder();
            sb.append("구로디지털단지역 ").append(directionLabel(direction))
                    .append(" 지하철은 ").append(first);
            if (second != null) sb.append(" 다음 열차는 ").append(second);
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private static String subwayPhrase(String arvlMsg2, String barvlDtSec) {
        try {
            long sec = Long.parseLong(barvlDtSec);
            if (sec > 0 && sec < 60) return "곧 도착해요.";
            if (sec >= 60) {
                long min = Math.max(1, Math.round(sec / 60.0));
                return "약 " + min + "분 뒤에 와요.";
            }
            if (sec == 0 && arvlMsg2 != null && !arvlMsg2.isEmpty()) {
                return arvlMsg2 + "예요.";
            }
        } catch (Exception ignored) {
        }
        if (arvlMsg2 != null && !arvlMsg2.isEmpty()) {
            return arvlMsg2 + "예요.";
        }
        return null;
    }

    private static String httpGet(String urlText) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(urlText).openConnection();
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            conn.setRequestProperty("Accept", "application/json, application/xml");
            if (conn.getResponseCode() != 200) return null;
            StringBuilder sb = new StringBuilder();
            try (InputStream in = conn.getInputStream();
                 BufferedReader reader = new BufferedReader(
                         new InputStreamReader(in, StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) sb.append(line);
            }
            return sb.toString();
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    // ================= 정해진 시간 알림 (열쇠 없이 됨) =================

    public static boolean isAlertOn(Context ctx) {
        return prefs(ctx).getBoolean(KEY_ALERT_ON, false);
    }

    public static void setAlertOn(Context ctx, boolean on) {
        prefs(ctx).edit().putBoolean(KEY_ALERT_ON, on).commit();
        if (on) scheduleAll(ctx);
        else cancelAll(ctx);
    }

    /**
     * 다음 알림 세 개를 겁니다. 앱을 켤 때와 알림이 울린 뒤에
     * 다시 불러 주세요. 토요일은 알림이 없습니다.
     * 정확한 알림 권한이 없으면 조금 늦을 수 있는 방식으로 겁니다.
     */
    public static void scheduleAll(Context ctx) {
        if (!isAlertOn(ctx)) return;
        scheduleOne(ctx, 1, WEEKDAY_BUS_HOUR, WEEKDAY_BUS_MINUTE, false,
                "bus");
        scheduleOne(ctx, 2, WEEKDAY_SUBWAY_HOUR, WEEKDAY_SUBWAY_MINUTE, false,
                "subway");
        scheduleOne(ctx, 3, SUNDAY_BUS_HOUR, SUNDAY_BUS_MINUTE, true,
                "bus");
    }

    public static void cancelAll(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int code = 1; code <= 3; code++) {
            am.cancel(pendingIntent(ctx, code, code == 2 ? "subway" : "bus"));
        }
    }

    private static void scheduleOne(Context ctx, int requestCode,
                                    int hour, int minute,
                                    boolean sundayOnly, String kind) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long triggerAt = nextTriggerMillis(hour, minute, sundayOnly);
        PendingIntent pi = pendingIntent(ctx, requestCode, kind);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        }
    }

    private static PendingIntent pendingIntent(Context ctx, int requestCode, String kind) {
        Intent intent = new Intent(ctx, TransitReceiver.class)
                .putExtra("kind", kind);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, requestCode, intent, flags);
    }

    /** 다음 알림 시각을 구합니다. 평일 알림은 토·일요일을 건너뜁니다. */
    static long nextTriggerMillis(int hour, int minute, boolean sundayOnly) {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        long now = System.currentTimeMillis();
        for (int i = 0; i < 8; i++) {
            int day = cal.get(Calendar.DAY_OF_WEEK);
            boolean dayOk = sundayOnly
                    ? day == Calendar.SUNDAY
                    : day != Calendar.SATURDAY && day != Calendar.SUNDAY;
            if (dayOk && cal.getTimeInMillis() > now) {
                return cal.getTimeInMillis();
            }
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        return cal.getTimeInMillis();
    }
}
