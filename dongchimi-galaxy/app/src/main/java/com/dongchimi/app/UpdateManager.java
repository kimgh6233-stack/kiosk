package com.dongchimi.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * 자동 업데이트입니다.
 * 고정 주소의 update.json만 확인하므로, 새 버전을 낼 때는 그 주소의
 * 파일 두 개(update.json, APK 본문 파일)만 교체하면 됩니다.
 * 사용자는 링크를 복사하거나 크롬을 열 필요가 없습니다.
 */
public class UpdateManager {

    // 고정 주소입니다. 이 주소는 바뀌지 않습니다.
    static final String UPDATE_JSON_URL =
            "https://kimgh6233-stack.github.io/kiosk/dongchimi/update.json";

    private final Activity activity;
    private boolean checking = false;
    private boolean downloading = false;
    private boolean pendingInstallAfterPermission = false;
    private JSONObject pendingUpdate = null;

    public interface StatusListener {
        void onStatus(String text);
    }

    private StatusListener statusListener;

    public UpdateManager(Activity activity) {
        this.activity = activity;
    }

    public void setStatusListener(StatusListener listener) {
        this.statusListener = listener;
    }

    private void status(String text) {
        try {
            activity.runOnUiThread(() -> {
                try {
                    if (statusListener != null) statusListener.onStatus(text);
                } catch (Throwable ignored) { }
            });
        } catch (Throwable ignored) { }
    }

    private int currentVersionCode() {
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                return (int) activity.getPackageManager()
                        .getPackageInfo(activity.getPackageName(), 0).getLongVersionCode();
            }
            return activity.getPackageManager()
                    .getPackageInfo(activity.getPackageName(), 0).versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private String currentVersionName() {
        try {
            return activity.getPackageManager()
                    .getPackageInfo(activity.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    /** 앱이 켜질 때 조용히 확인합니다. 새 버전이 있을 때만 창을 띄웁니다. */
    public void checkOnStart() {
        check(false);
    }

    /** 사용자가 버튼을 눌러 확인할 때입니다. 결과도 알려 줍니다. */
    public void checkManually() {
        check(true);
    }

    private void check(boolean manual) {
        if (checking) return;
        checking = true;
        lastCheckAt = System.currentTimeMillis();
        if (manual) status("새 버전이 있는지 확인하고 있어요.");
        new Thread(() -> {
            try {
                // 고정 주소는 같고, 뒤에 시각을 붙여 옛 복사본을 받지 않습니다.
                JSONObject info = fetchJson(UPDATE_JSON_URL + "?t=" + System.currentTimeMillis());
                int latestCode = info.optInt("versionCode", 0);
                String latestName = info.optString("versionName", "");
                checking = false;
                int currentCode = currentVersionCode();
                boolean snoozed = !manual && latestCode == activity
                        .getSharedPreferences("dongchimi_pet", Activity.MODE_PRIVATE)
                        .getInt("update_snooze_code", 0)
                        && System.currentTimeMillis() - activity
                        .getSharedPreferences("dongchimi_pet", Activity.MODE_PRIVATE)
                        .getLong("update_snooze_at", 0) < 86400000L;
                if (currentCode > 0 && latestCode > currentCode && !snoozed) {
                    pendingUpdate = info;
                    activity.runOnUiThread(() -> showUpdateDialog(info, latestName));
                } else {
                    status("지금이 최신 버전이에요. (동치미 " + currentVersionName() + ")");
                    if (manual) {
                    activity.runOnUiThread(() -> Toast.makeText(activity,
                            "지금이 최신 버전이에요.", Toast.LENGTH_SHORT).show());
                    }
                }
            } catch (Exception e) {
                checking = false;
                if (manual) {
                    status("업데이트를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.");
                }
            }
        }).start();
    }

    private void showUpdateDialog(JSONObject info, String latestName) {
        if (activity.isFinishing() || activity.isDestroyed()) return;
        String notes = info.optString("notes", "");
        String message = "동치미 " + latestName + " 새 버전이 나왔어요.\n"
                + "지금 앱 안에서 바로 받아서 설치할 수 있어요. 링크를 복사할 필요 없어요."
                + (notes.length() > 0 ? "\n\n" + notes : "");
        if (dialogShowing) return;
        dialogShowing = true;
        status("새 버전 동치미 " + latestName + "이 있어요. 지금 업데이트를 눌러 주세요.");
        showDialog(new AlertDialog.Builder(activity)
                .setTitle("새 버전이 있어요")
                .setMessage(message)
                .setPositiveButton("지금 업데이트", (d, w) -> startDownload(info))
                .setNegativeButton("나중에", (d, w) -> activity
                        .getSharedPreferences("dongchimi_pet", Activity.MODE_PRIVATE)
                        .edit()
                        .putInt("update_snooze_code", info.optInt("versionCode", 0))
                        .putLong("update_snooze_at", System.currentTimeMillis())
                        .apply())
                .setOnCancelListener(d -> snooze(info))
                .setOnDismissListener(d -> dialogShowing = false));
    }

    /** 화면이 닫히는 순간에 창을 띄우다 나는 오류로 앱이 꺼지지 않게 합니다. */
    private void showDialog(AlertDialog.Builder builder) {
        try {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            builder.show();
        } catch (Throwable t) {
            CrashKeeper.save(activity, "update-dialog", t);
        }
    }

    private void snooze(JSONObject info) {
        activity.getSharedPreferences("dongchimi_pet", Activity.MODE_PRIVATE)
                .edit()
                .putInt("update_snooze_code", info.optInt("versionCode", 0))
                .putLong("update_snooze_at", System.currentTimeMillis())
                .apply();
    }

    private void startDownload(JSONObject info) {
        // 설치 허용은 처음 한 번만 안내합니다.
        if (Build.VERSION.SDK_INT >= 26
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            pendingUpdate = info;
            pendingInstallAfterPermission = true;
            showDialog(new AlertDialog.Builder(activity)
                    .setTitle("처음 한 번만 허용해 주세요")
                    .setMessage("앱 안에서 업데이트를 설치하려면, 처음 한 번만 "
                            + "“이 앱에서 설치 허용”을 켜 주세요.\n"
                            + "한 번 켜 두면 다음 업데이트부터는 바로 설치돼요.")
                    .setPositiveButton("허용하러 가기", (d, w) -> {
                        try {
                            Intent i = new Intent(
                                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                    Uri.parse("package:" + activity.getPackageName()));
                            activity.startActivity(i);
                        } catch (Throwable t) {
                            CrashKeeper.save(activity, "update-permission", t);
                        }
                    })
                    .setNegativeButton("나중에", (d, w) -> {
                        pendingInstallAfterPermission = false;
                        snooze(info);
                    }));
            return;
        }
        downloadAndInstall(info);
    }

    private long lastCheckAt = 0;
    private boolean dialogShowing = false;

    /** 허용 화면에서 돌아왔을 때 이어서 설치합니다. 앱으로 돌아올 때도 새 버전을 다시 확인합니다. */
    public void onResume() {
        if (pendingInstallAfterPermission && pendingUpdate != null) {
            pendingInstallAfterPermission = false;
            JSONObject info = pendingUpdate;
            pendingUpdate = null;
            if (Build.VERSION.SDK_INT < 26
                    || activity.getPackageManager().canRequestPackageInstalls()) {
                downloadAndInstall(info);
            }
            // 허용하지 않고 돌아오면 옛 업데이트를 나중에 갑자기 받지 않습니다.
            return;
        }
        long now = System.currentTimeMillis();
        if (!dialogShowing && !downloading && now - lastCheckAt > 30000) {
            lastCheckAt = now;
            check(false);
        }
    }

    private void downloadAndInstall(JSONObject info) {
        if (downloading) return;
        downloading = true;
        status("새 버전을 받고 있어요. 잠시만 기다려 주세요.");
        Toast.makeText(activity, "새 버전을 받고 있어요.", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            try {
                String apkUrl = info.getString("apkBase64Url");
                String expectedSha = info.optString("sha256", "");
                String base64 = fetchText(apkUrl, 12 * 1024 * 1024);
                byte[] apk = Base64.decode(base64, Base64.DEFAULT);
                if (apk.length > 9 * 1024 * 1024) {
                    throw new IllegalStateException("파일이 너무 커요.");
                }
                if (expectedSha.length() == 0
                        || !expectedSha.equalsIgnoreCase(sha256Hex(apk))) {
                    throw new IllegalStateException("파일이 손상됐어요.");
                }
                File dir = new File(activity.getCacheDir(), "update");
                if (!dir.exists()) dir.mkdirs();
                File file = new File(dir, "dongchimi-update.apk");
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(apk);
                }
                // 동치미 앱이고, 지금보다 새 버전이고, 서명이 같을 때만 설치 화면을 엽니다.
                int verify = verifyApk(file, info.optInt("versionCode", 0));
                if (verify == VERIFY_SIGNATURE_MISMATCH) {
                    throw new SignatureMismatchException();
                }
                if (verify != VERIFY_OK) {
                    throw new IllegalStateException("동치미 업데이트 파일이 아니에요.");
                }
                downloading = false;
                activity.runOnUiThread(() -> launchInstaller(file));
            } catch (SignatureMismatchException e) {
                downloading = false;
                String message = "서명이 달라 업데이트할 수 없어요. "
                        + "동치미를 한 번 지우고 새로 설치해 주세요.";
                status(message);
                activity.runOnUiThread(() -> {
                    Toast.makeText(activity, message, Toast.LENGTH_LONG).show();
                    showDialog(new AlertDialog.Builder(activity)
                            .setTitle("새로 설치해 주세요")
                            .setMessage(message)
                            .setPositiveButton("알겠어요", null));
                });
            } catch (Exception e) {
                downloading = false;
                status("업데이트를 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
                activity.runOnUiThread(() -> Toast.makeText(activity,
                        "업데이트를 받지 못했어요.", Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void launchInstaller(File file) {
        Uri uri = Uri.parse("content://com.dongchimi.app.files/update/"
                + file.getName());
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            activity.startActivity(i);
            status("설치 화면이 떴어요. “설치”를 눌러 주세요.");
        } catch (Exception e) {
            status("설치 화면을 열지 못했어요.");
        }
    }

    private static final int VERIFY_OK = 0;
    private static final int VERIFY_INVALID = 1;
    private static final int VERIFY_SIGNATURE_MISMATCH = 2;

    private static class SignatureMismatchException extends Exception {
    }

    private int verifyApk(File file, int expectedCode) {
        try {
            android.content.pm.PackageManager pm = activity.getPackageManager();
            int flags = Build.VERSION.SDK_INT >= 28
                    ? android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES
                    : android.content.pm.PackageManager.GET_SIGNATURES;
            android.content.pm.PackageInfo archive =
                    pm.getPackageArchiveInfo(file.getAbsolutePath(), flags);
            if (archive == null
                    || !activity.getPackageName().equals(archive.packageName)) {
                return VERIFY_INVALID;
            }
            long archiveCode = Build.VERSION.SDK_INT >= 28
                    ? archive.getLongVersionCode() : archive.versionCode;
            if (archiveCode <= currentVersionCode()
                    || (expectedCode > 0 && archiveCode != expectedCode)) {
                return VERIFY_INVALID;
            }
            android.content.pm.PackageInfo current =
                    pm.getPackageInfo(activity.getPackageName(), flags);
            java.util.Set<String> mine = signatureDigests(current);
            java.util.Set<String> theirs = signatureDigests(archive);
            if (mine.isEmpty() || theirs.isEmpty()) return VERIFY_INVALID;
            return mine.equals(theirs) ? VERIFY_OK : VERIFY_SIGNATURE_MISMATCH;
        } catch (Exception e) {
            return VERIFY_INVALID;
        }
    }

    private java.util.Set<String> signatureDigests(
            android.content.pm.PackageInfo info) throws Exception {
        java.util.Set<String> out = new java.util.HashSet<>();
        android.content.pm.Signature[] sigs;
        if (Build.VERSION.SDK_INT >= 28 && info.signingInfo != null) {
            sigs = info.signingInfo.getApkContentsSigners();
        } else {
            sigs = info.signatures;
        }
        if (sigs == null) return out;
        for (android.content.pm.Signature sig : sigs) {
            out.add(sha256Hex(sig.toByteArray()));
        }
        return out;
    }

    private JSONObject fetchJson(String url) throws Exception {
        return new JSONObject(fetchText(url, 1024 * 1024));
    }

    private String fetchText(String url, int maxChars) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(60000);
        // 고정 주소의 파일이 교체됐을 때 옛 복사본을 쓰지 않게 합니다.
        conn.setUseCaches(false);
        conn.setRequestProperty("Cache-Control", "no-cache");
        if (conn.getResponseCode() != 200) {
            conn.disconnect();
            throw new IllegalStateException("받지 못했어요.");
        }
        try (InputStream in = conn.getInputStream();
             BufferedReader reader = new BufferedReader(
                     new InputStreamReader(in, StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            char[] buf = new char[8192];
            int n;
            while ((n = reader.read(buf)) > 0) {
                sb.append(buf, 0, n);
                if (sb.length() > maxChars) {
                    throw new IllegalStateException("파일이 너무 커요.");
                }
            }
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private String sha256Hex(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(data);
        StringBuilder sb = new StringBuilder();
        for (byte b : digest) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}
