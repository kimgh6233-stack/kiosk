package com.dongchimi.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * 앱이 켜질 때 고정 주소의 version.json 을 읽어 새 버전이 있으면 앱 안에서 바로 업데이트한다.
 * 새 버전을 낼 때는 고정 주소의 dongchimi.apk 와 version.json 두 파일만 바꾸면 된다.
 * 딸기가 떠 있는 동안에도 몇 시간마다 스스로 확인해, "이 출처 허용"이 켜져 있으면 묻지 않고 바꾼다.
 */
public final class Updater {

    /** 위에서부터 차례로 시도한다. 첫 주소가 막히면 다음 주소를 쓴다. */
    public static final String[] VERSION_URLS = {
            "https://raw.githubusercontent.com/kimgh6233-stack/kiosk/claude/clever-johnson-vmiiew/dongchimi-android/release/version.json",
            "https://github.com/kimgh6233-stack/kiosk/releases/download/dongchimi-app/version.json",
    };

    public static final class Info {
        public int versionCode;
        public String versionName = "";
        public String apkUrl;
        public String notes = "";
        public String sha256 = "";
    }

    public interface Listener {
        void onChecked(Info newer, String message);
    }

    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static boolean busy = false;
    private static AlertDialog offerDialog;
    static Activity pendingActivity;
    static Info pendingInfo;

    private Updater() {
    }

    public static int currentCode(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    public static String currentName(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    /** 새 버전을 찾는다. 결과는 화면 스레드에서 알려 준다. */
    public static void check(final Context ctx, final Listener listener) {
        final Context app = ctx.getApplicationContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                Info found = fetch();
                String msg = "업데이트 정보를 받지 못했어요. 인터넷 연결을 확인해 주세요.";
                final Info result;
                final String message;
                if (found == null) {
                    result = null;
                    message = msg;
                } else if (found.versionCode > currentCode(app)) {
                    result = found;
                    message = "새 버전이 있어요 (" + found.versionName + ").";
                } else {
                    result = null;
                    message = "지금이 최신 버전이에요.";
                }
                app.getSharedPreferences("dongchimi_update", 0).edit().putLong("checked_at", System.currentTimeMillis()).apply();
                MAIN.post(new Runnable() {
                    @Override
                    public void run() {
                        listener.onChecked(result, message);
                    }
                });
            }
        }).start();
    }

    /** 고정 주소의 version.json 을 읽는다. 못 읽으면 null. (화면 스레드에서 부르지 말 것) */
    static Info fetch() {
        for (String u : VERSION_URLS) {
            try {
                JSONObject j = new JSONObject(new String(get(u + "?t=" + System.currentTimeMillis()), "UTF-8"));
                Info info = new Info();
                info.versionCode = j.getInt("versionCode");
                info.versionName = j.optString("versionName", "");
                info.apkUrl = j.getString("apk");
                info.sha256 = j.optString("sha256", "").toLowerCase(java.util.Locale.ROOT);
                JSONArray notes = j.optJSONArray("notes");
                StringBuilder sb = new StringBuilder();
                if (notes != null) {
                    for (int i = 0; i < notes.length(); i++) sb.append("· ").append(notes.getString(i)).append('\n');
                }
                info.notes = sb.toString().trim();
                return info;
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    /** 이 기기에서 묻지 않고 설치할 수 있는지 ("이 출처 허용"이 켜져 있는지). */
    public static boolean canInstall(Context c) {
        return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls();
    }

    /**
     * 딸기가 떠 있는 동안 몇 시간마다 부른다. 새 버전이 있으면 창 없이 내려받아 바로 바꾼다.
     * 같은 버전에서 두 번 실패하면 그 버전은 더 자동으로 시도하지 않는다(설정 화면의 버튼으로는 가능).
     */
    public static void autoUpdate(Context ctx) {
        final Context app = ctx.getApplicationContext();
        if (busy || !canInstall(app)) return;
        busy = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    Info info = fetch();
                    SharedPreferences p = app.getSharedPreferences("dongchimi_update", 0);
                    p.edit().putLong("checked_at", System.currentTimeMillis()).apply();
                    if (info == null || info.versionCode <= currentCode(app)) return;
                    if (p.getInt("fail_" + info.versionCode, 0) >= 2) return;
                    MAIN.post(new Runnable() {
                        @Override
                        public void run() {
                            OverlayService.sayLater("새 버전으로 바꿀게요. 잠깐 사라졌다 돌아와요.", false);
                        }
                    });
                    installFromUrl(app, info, null);
                } catch (Exception e) {
                    // 인터넷이 없거나 파일이 맞지 않으면 다음 확인 때 다시 한다
                } finally {
                    MAIN.post(new Runnable() {
                        @Override
                        public void run() {
                            busy = false;
                        }
                    });
                }
            }
        }).start();
    }

    /** 실패한 버전을 기억한다. UpdateReceiver 가 부른다. */
    static void noteFailure(Context c) {
        SharedPreferences p = c.getSharedPreferences("dongchimi_update", 0);
        int code = p.getInt("installing", 0);
        if (code > 0) p.edit().putInt("fail_" + code, p.getInt("fail_" + code, 0) + 1).apply();
    }

    /** 새 버전 안내창. "지금 업데이트"를 누르면 내려받아 설치 화면을 띄운다. */
    public static void offer(final Activity a, final Info info) {
        if (a.isFinishing()) return;
        if (offerDialog != null && offerDialog.isShowing()) return;      // 같은 안내창을 겹쳐 띄우지 않기
        String body = "지금 " + currentName(a) + " → 새 버전 " + info.versionName
                + (info.notes.isEmpty() ? "" : "\n\n" + info.notes)
                + "\n\n링크를 다시 받을 필요 없이 여기서 바로 바뀌어요.";
        offerDialog = Ui.phrase(new AlertDialog.Builder(a)
                .setTitle("새 버전이 있어요")
                .setMessage(body)
                .setPositiveButton("지금 업데이트", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int w) {
                        start(a, info);
                    }
                })
                .setNegativeButton("나중에", null)
                .show());
    }

    /** 처음 한 번은 "이 앱에서 설치 허용"이 필요하다. 허용하고 돌아오면 resume() 이 이어서 진행한다. */
    public static void start(final Activity a, final Info info) {
        if (busy) return;
        if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
            pendingActivity = a;
            pendingInfo = info;
            Ui.phrase(new AlertDialog.Builder(a)
                    .setTitle("처음 한 번만 허용해 주세요")
                    .setMessage("다음 화면에서 “이 출처 허용”을 켜고 돌아오면 업데이트가 바로 이어져요.\n켜 두면 다음부터는 새 버전이 나와도 묻지 않고 알아서 바뀌어요.")
                    .setPositiveButton("허용하러 가기", new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int w) {
                            try {
                                a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                        Uri.parse("package:" + a.getPackageName())));
                            } catch (Exception e) {
                                a.startActivity(new Intent(Settings.ACTION_SETTINGS));
                            }
                        }
                    })
                    .setNegativeButton("나중에", null)
                    .show());
            return;
        }
        download(a, info);
    }

    /** 설치 허용 화면에서 돌아왔을 때 부른다. */
    public static void resume(Activity a) {
        if (pendingInfo != null && pendingActivity == a
                && (Build.VERSION.SDK_INT < 26 || a.getPackageManager().canRequestPackageInstalls())) {
            Info info = pendingInfo;
            pendingInfo = null;
            pendingActivity = null;
            download(a, info);
        }
    }

    private static void download(final Activity a, final Info info) {
        if (busy) return;
        busy = true;
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = Math.round(24 * a.getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad / 2, pad, 0);
        final TextView label = new TextView(a);
        label.setText("내려받는 중이에요… 0%");
        label.setTextSize(18);
        final ProgressBar bar = new ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        box.addView(label);
        box.addView(bar);
        final AlertDialog dlg = Ui.phrase(new AlertDialog.Builder(a)
                .setTitle("동치미 " + info.versionName)
                .setView(box)
                .setCancelable(false)
                .show());
        final Context app = a.getApplicationContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                String error = null;
                try {
                    installFromUrl(app, info, new Progress() {
                        @Override
                        public void at(final int pct) {
                            MAIN.post(new Runnable() {
                                @Override
                                public void run() {
                                    bar.setProgress(pct);
                                    label.setText("내려받는 중이에요… " + pct + "%");
                                }
                            });
                        }
                    });
                } catch (Exception e) {
                    error = "내려받지 못했어요. 잠시 뒤에 다시 눌러 주세요.";
                }
                final String err = error;
                MAIN.post(new Runnable() {
                    @Override
                    public void run() {
                        busy = false;
                        try {
                            dlg.dismiss();
                        } catch (Exception ignored) {
                        }
                        if (err != null && !a.isFinishing()) {
                            Ui.phrase(new AlertDialog.Builder(a).setMessage(err).setPositiveButton("확인", null).show());
                        }
                    }
                });
            }
        }).start();
    }

    interface Progress {
        void at(int pct);
    }

    private static void installFromUrl(Context app, Info info, Progress progress) throws Exception {
        PackageInstaller pi = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(app.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) {
            params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        }
        int id = pi.createSession(params);
        PackageInstaller.Session session = pi.openSession(id);
        HttpURLConnection con = null;
        try {
            con = open(info.apkUrl);
            long total = con.getContentLengthLong();
            InputStream in = con.getInputStream();
            OutputStream out = session.openWrite("dongchimi.apk", 0, total > 0 ? total : -1);
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] buf = new byte[64 * 1024];
            long done = 0;
            int n, last = -1;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                md.update(buf, 0, n);
                done += n;
                if (total > 0 && progress != null) {
                    int pct = (int) (done * 100 / total);
                    if (pct != last) {
                        last = pct;
                        progress.at(pct);
                    }
                }
            }
            session.fsync(out);
            out.close();
            in.close();
            if (!info.sha256.isEmpty() && !info.sha256.equals(hex(md.digest()))) {
                throw new Exception("sha256 mismatch");   // 중간에 깨졌거나 다른 파일이면 설치하지 않는다
            }
            app.getSharedPreferences("dongchimi_update", 0).edit()
                    .putInt("installing", info.versionCode)
                    .putBoolean("restart_pet", OverlayService.isRunning())   // 바뀐 뒤 딸기를 다시 띄울지
                    .apply();
            Intent done2 = new Intent(app, UpdateReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pending = PendingIntent.getBroadcast(app, id, done2, flags);
            OverlayService.setCovered("update", true);   // 설치 확인 버튼을 딸기가 가리지 않게
            MAIN.postDelayed(new Runnable() {
                @Override
                public void run() {
                    OverlayService.setCovered("update", false);
                }
            }, 120000);
            session.commit(pending.getIntentSender());
        } catch (Exception e) {
            session.abandon();
            throw e;
        } finally {
            session.close();
            if (con != null) con.disconnect();
        }
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(java.util.Locale.ROOT, "%02x", x & 0xff));
        return sb.toString();
    }

    private static HttpURLConnection open(String url) throws Exception {
        String u = url;
        for (int i = 0; i < 6; i++) {          // 깃허브 내려받기는 다른 주소로 몇 번 넘겨준다
            HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(10000);
            c.setReadTimeout(20000);
            c.setRequestProperty("Cache-Control", "no-cache");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) break;
                u = new URL(new URL(u), loc).toString();
                continue;
            }
            if (code != 200) {
                c.disconnect();
                throw new Exception("HTTP " + code);
            }
            return c;
        }
        throw new Exception("too many redirects");
    }

    private static byte[] get(String url) throws Exception {
        HttpURLConnection c = open(url);
        try {
            InputStream in = c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return bo.toByteArray();
        } finally {
            c.disconnect();
        }
    }

    /** 하루에 한 번 이상은 묻지 않도록 마지막 확인 시각을 본다(앱을 직접 켤 때는 늘 확인). */
    public static boolean checkedRecently(Context c, long ms) {
        SharedPreferences p = c.getSharedPreferences("dongchimi_update", 0);
        return System.currentTimeMillis() - p.getLong("checked_at", 0) < ms;
    }
}
