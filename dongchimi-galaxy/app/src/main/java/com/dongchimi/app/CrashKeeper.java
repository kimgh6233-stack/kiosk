package com.dongchimi.app;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * 실기기에서 앱이 꺼진 이유를 남깁니다.
 * try로 감싸지 않은 곳(지연 실행, TTS 콜백, 다른 스레드)에서 오류가 나도
 * 위치와 줄 번호를 기록하고, 다음에 앱을 열면 사용자가 복사해 보낼 수 있게 합니다.
 * 기록은 기기 안에만 두고 밖으로 보내지 않습니다.
 */
final class CrashKeeper implements Thread.UncaughtExceptionHandler {

    static final String PREFS = "dongchimi_pet";
    private static final int MAX_STACK = 3000;
    private static final long SHOW_WITHIN_MS = 86400000L; // 하루 안의 기록만 보여 줍니다.

    private final Context app;
    private final Thread.UncaughtExceptionHandler prev;

    private CrashKeeper(Context app, Thread.UncaughtExceptionHandler prev) {
        this.app = app;
        this.prev = prev;
    }

    /** 앱 전체 오류 기록기를 한 번만 겁니다. 화면과 서비스 어느 쪽이 먼저 떠도 됩니다. */
    static void install(Context ctx) {
        try {
            Thread.UncaughtExceptionHandler cur = Thread.getDefaultUncaughtExceptionHandler();
            if (cur instanceof CrashKeeper) return;
            Thread.setDefaultUncaughtExceptionHandler(
                    new CrashKeeper(ctx.getApplicationContext(), cur));
        } catch (Throwable ignored) { }
    }

    @Override
    public void uncaughtException(Thread th, Throwable ex) {
        save(app, "uncaught:" + (th == null ? "?" : th.getName()), ex);
        if (prev != null) prev.uncaughtException(th, ex);
    }

    /** 오류 이름·짧은 설명·우리 코드 위치를 한 줄로 만듭니다.
     *  설정 화면의 "지난번에 꺼진 이유"에 그대로 보입니다. */
    static String describe(Throwable t) {
        if (t == null) return "";
        StringBuilder out = new StringBuilder();
        Throwable cur = t;
        for (int depth = 0; cur != null && depth < 4; depth++) {
            if (depth > 0) out.append(" <- ");
            out.append(cur.getClass().getSimpleName());
            String msg = cur.getMessage();
            if (msg != null && !msg.isEmpty()) {
                out.append(": ").append(msg.length() > 100
                        ? msg.substring(0, 100) : msg);
            }
            Throwable next = cur.getCause();
            if (next == cur) break;
            cur = next;
        }
        for (StackTraceElement frame : t.getStackTrace()) {
            if (frame.getClassName().startsWith("com.dongchimi")) {
                out.append(" @").append(frame.getClassName()
                                .substring(frame.getClassName()
                                        .lastIndexOf('.') + 1))
                        .append('.').append(frame.getMethodName())
                        .append(':').append(frame.getLineNumber());
                break;
            }
        }
        String text = out.toString();
        return text.length() > 320 ? text.substring(0, 320) : text;
    }

    /** 오류 위치·종류·시각·스택을 저장합니다. 이미 잡은 오류(recordCrash)도 여기로 옵니다. */
    static void save(Context ctx, String where, Throwable t) {
        try {
            String stack = "";
            if (t != null) {
                StringWriter sw = new StringWriter();
                t.printStackTrace(new PrintWriter(sw));
                stack = sw.toString();
                if (stack.length() > MAX_STACK) stack = stack.substring(0, MAX_STACK);
            }
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putString("last_crash_where", where == null ? "" : where)
                    .putString("last_crash_type", t == null ? "" : t.getClass().getSimpleName())
                    .putString("last_crash_stack", stack)
                    .putLong("last_crash_at", System.currentTimeMillis())
                    .putBoolean("last_crash_shown", false)
                    .commit();
        } catch (Throwable ignored) { }
    }

    /** 안드로이드 11 이상: 시스템이 앱을 끈 최근 이유(ANR, 네이티브 오류, 자원 초과 등)입니다. */
    static String exitReasons(Context ctx) {
        if (Build.VERSION.SDK_INT < 30) return "";
        try {
            ActivityManager am = ctx.getSystemService(ActivityManager.class);
            if (am == null) return "";
            List<ApplicationExitInfo> list =
                    am.getHistoricalProcessExitReasons(ctx.getPackageName(), 0, 3);
            if (list == null || list.isEmpty()) return "";
            SimpleDateFormat f = new SimpleDateFormat("MM-dd HH:mm:ss", Locale.KOREA);
            StringBuilder sb = new StringBuilder();
            for (ApplicationExitInfo e : list) {
                if (e.getReason() == ApplicationExitInfo.REASON_USER_REQUESTED
                        || e.getReason() == ApplicationExitInfo.REASON_EXIT_SELF) continue;
                sb.append(f.format(new Date(e.getTimestamp())))
                        .append(" · ").append(reasonName(e.getReason()));
                String d = e.getDescription();
                if (d != null && !d.isEmpty()) {
                    sb.append(" · ").append(d.length() > 200 ? d.substring(0, 200) : d);
                }
                sb.append('\n');
            }
            return sb.toString().trim();
        } catch (Throwable t) {
            return "";
        }
    }

    private static String reasonName(int r) {
        switch (r) {
            case ApplicationExitInfo.REASON_CRASH: return "오류로 중단(CRASH)";
            case ApplicationExitInfo.REASON_CRASH_NATIVE: return "기기 쪽 오류로 중단(CRASH_NATIVE)";
            case ApplicationExitInfo.REASON_ANR: return "응답 없음(ANR)";
            case ApplicationExitInfo.REASON_LOW_MEMORY: return "메모리 부족(LOW_MEMORY)";
            case ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE: return "자원 과다 사용";
            case ApplicationExitInfo.REASON_PERMISSION_CHANGE: return "권한이 바뀌어 종료";
            case ApplicationExitInfo.REASON_DEPENDENCY_DIED: return "연결된 앱이 종료됨";
            case ApplicationExitInfo.REASON_INITIALIZATION_FAILURE: return "시작 실패";
            case ApplicationExitInfo.REASON_SIGNALED: return "시스템이 종료(SIGNALED)";
            case ApplicationExitInfo.REASON_OTHER: return "기타";
            default: return "이유 번호 " + r;
        }
    }

    /**
     * 앱이 실제로 꺼졌던 기록이 있으면 복사용 글을 돌려줍니다. 없으면 null.
     * 잡아서 넘긴 오류(recordCrash)는 앱이 꺼지지 않았으므로 창을 띄우지 않고,
     * 처리 못 한 오류(uncaught)나 시스템 종료 기록(오류·응답 없음)만 봅니다.
     */
    static String pendingReport(Context ctx) {
        try {
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            long now = System.currentTimeMillis();
            long at = p.getLong("last_crash_at", 0L);
            String where = p.getString("last_crash_where", "");
            boolean uncaught = at > 0 && now - at < SHOW_WITHIN_MS
                    && where != null && where.startsWith("uncaught:")
                    && !p.getBoolean("last_crash_shown", false);
            long exitAt = latestFatalExitAt(ctx);
            boolean systemKill = exitAt > p.getLong("last_exit_shown_at", 0L)
                    && now - exitAt < SHOW_WITHIN_MS;
            return uncaught || systemKill ? fullReport(ctx) : null;
        } catch (Throwable t) {
            return null;
        }
    }

    /** 오류·응답 없음으로 꺼진 가장 최근 시각입니다. 없으면 0. */
    private static long latestFatalExitAt(Context ctx) {
        if (Build.VERSION.SDK_INT < 30) return 0L;
        try {
            ActivityManager am = ctx.getSystemService(ActivityManager.class);
            if (am == null) return 0L;
            List<ApplicationExitInfo> list =
                    am.getHistoricalProcessExitReasons(ctx.getPackageName(), 0, 3);
            if (list == null) return 0L;
            for (ApplicationExitInfo e : list) {
                int r = e.getReason();
                if (r == ApplicationExitInfo.REASON_CRASH
                        || r == ApplicationExitInfo.REASON_CRASH_NATIVE
                        || r == ApplicationExitInfo.REASON_ANR
                        || r == ApplicationExitInfo.REASON_INITIALIZATION_FAILURE) {
                    return e.getTimestamp();
                }
            }
        } catch (Throwable ignored) { }
        return 0L;
    }

    /** 사용자가 복사해 보낼 글입니다. 개인정보는 넣지 않습니다. */
    static String fullReport(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        StringBuilder sb = new StringBuilder();
        String ver = "";
        try {
            ver = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName;
        } catch (Throwable ignored) { }
        sb.append("동치미 ").append(ver)
                .append(" · 안드로이드 ").append(Build.VERSION.RELEASE)
                .append(" (API ").append(Build.VERSION.SDK_INT).append(")")
                .append(" · ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL)
                .append('\n');
        long at = p.getLong("last_crash_at", 0L);
        if (at > 0) {
            sb.append("기록 시각: ")
                    .append(new SimpleDateFormat("MM-dd HH:mm:ss", Locale.KOREA).format(new Date(at)))
                    .append('\n')
                    .append("위치: ").append(p.getString("last_crash_where", "")).append('\n')
                    .append("종류: ").append(p.getString("last_crash_type", "")).append('\n');
            String stack = p.getString("last_crash_stack", "");
            if (stack != null && !stack.isEmpty()) sb.append(stack).append('\n');
        }
        String exits = exitReasons(ctx);
        if (!exits.isEmpty()) sb.append("시스템 종료 기록:\n").append(exits).append('\n');
        return sb.toString().trim();
    }

    static void markShown(Context ctx) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putBoolean("last_crash_shown", true)
                    .putLong("last_exit_shown_at", System.currentTimeMillis())
                    .apply();
        } catch (Throwable ignored) { }
    }
}
