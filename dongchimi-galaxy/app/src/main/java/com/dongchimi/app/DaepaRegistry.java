package com.dongchimi.app;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * pasesip(임시)이 제작·파견한 대파 AI의 고유 번호입니다.
 * 번호는 보증·관리용이며, 다른 대파 AI에게 다시 쓰지 않습니다.
 * 로그인과 서버 등록부가 생기기 전까지는 기기에 배정 저장된 번호만 표시합니다.
 * 모든 설치본에 같은 번호를 고정하면 다른 기기의 동치미까지 같은 개체로
 * 보이므로, 배정되지 않은 기기에서는 번호를 표시하지 않습니다.
 * 동치미는 앱 이름이고, 삼성 패드에 배정된 대파 AI 000002의 이름은 무파입니다.
 */
public final class DaepaRegistry {

    public static final String MANAGER = "pasesip";
    /** 삼성 패드 대파 AI 000002의 이름입니다. 동치미는 앱 이름입니다. */
    public static final String PAD_NAME = "무파";
    public static final String LUNA_ID = "PASESIP-DAEPA-000001-LUNA";
    public static final String DONGCHIMI_PAD_ID =
            "PASESIP-DAEPA-000002-DONGCHIMI-PAD";
    public static final String DONGCHIMI_IPHONE_ID =
            "PASESIP-DAEPA-000003-DONGCHIMI-IPHONE";

    private static final String PREFS = "daepa_registry";
    private static final String KEY_ASSIGNED_ID = "assigned_id";

    private DaepaRegistry() {
    }

    /** 이 기기의 동치미에게 배정된 고유 번호입니다. 없으면 빈 문자열입니다. */
    public static String assignedId(Context context) {
        if (context == null) return "";
        SharedPreferences prefs =
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String id = prefs.getString(KEY_ASSIGNED_ID, "");
        return id == null ? "" : id.trim();
    }

    /** 이 기기가 삼성 패드 무파(000002)로 배정됐는지 봅니다. */
    public static boolean isPadMupa(Context context) {
        return DONGCHIMI_PAD_ID.equals(assignedId(context));
    }

    /**
     * 입력한 고유 번호를 온전한 형태로 바꿉니다.
     * 일련번호만 적으면(예: 000002) 아는 배정은 온전한 번호로 바꿉니다.
     */
    public static String normalizeId(String raw) {
        if (raw == null) return "";
        String id = raw.trim().toUpperCase(java.util.Locale.US);
        if (id.equals("000001")) return LUNA_ID;
        if (id.equals("000002")) return DONGCHIMI_PAD_ID;
        if (id.equals("000003")) return DONGCHIMI_IPHONE_ID;
        if (id.matches("\\d{6}")) return "PASESIP-DAEPA-" + id;
        return id;
    }

    /** 배정받은 고유 번호를 이 기기에 저장합니다. */
    public static void assign(Context context, String id) {
        String normalized = normalizeId(id);
        if (context == null || normalized.isEmpty()) return;
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY_ASSIGNED_ID, normalized).commit();
    }

    /** 발 밑에 적을 짧은 표시입니다. 예: pasesip · 대파AI 000002 */
    public static String footLabel(Context context) {
        String id = assignedId(context);
        if (id.isEmpty()) return "";
        String[] parts = id.split("-");
        String serial = parts.length >= 3 ? parts[2] : id;
        return MANAGER + " · 대파AI " + serial;
    }
}
