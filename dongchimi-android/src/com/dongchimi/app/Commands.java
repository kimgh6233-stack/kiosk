package com.dongchimi.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import java.util.List;

/** 해석한 말(CommandParser)을 실제로 열 화면(Intent)으로 바꾼다. */
public class Commands {

    public static class Result {
        public String heard = "";
        public String appName;
        public Intent launchIntent;
        public Intent fallbackIntent;
        public boolean needsConfirm;
        public boolean hide;
        public String reply;
    }

    public static Result handle(Context context, String said) {
        CommandParser.Parsed p = CommandParser.parse(said);
        Result r = new Result();
        r.heard = p.heard;
        r.reply = p.reply;
        switch (p.kind) {
            case HIDE:
                r.hide = true;
                return r;
            case RISKY:
                r.needsConfirm = true;
                Result target = p.appKey != null
                        ? openPackage(context, CommandParser.displayName(p.appKey), CommandParser.KNOWN.get(p.appKey))
                        : appNamedIn(context, CommandParser.compact(p.heard));
                if (target != null && target.launchIntent != null) {      // 확인을 받은 뒤에 열 앱
                    r.appName = target.appName;
                    r.launchIntent = target.launchIntent;
                }
                return r;
            case SEARCH:
                return naverSearch(r, p.query);
            case OPEN_KNOWN: {
                Result open = openPackage(context, CommandParser.displayName(p.appKey), CommandParser.KNOWN.get(p.appKey));
                open.heard = r.heard;
                return open;
            }
            case SETTINGS:
                r.appName = "설정";
                r.launchIntent = new Intent(android.provider.Settings.ACTION_SETTINGS);
                return r;
            case CAMERA:
                r.appName = "카메라";
                r.launchIntent = new Intent("android.media.action.STILL_IMAGE_CAMERA");
                r.fallbackIntent = new Intent("android.media.action.IMAGE_CAPTURE");
                return r;
            case GALLERY:
                r.appName = "갤러리";
                r.launchIntent = new Intent(Intent.ACTION_VIEW);
                r.launchIntent.setType("image/*");
                return r;
            case DIAL:
                r.appName = "전화";
                r.launchIntent = new Intent(Intent.ACTION_DIAL);
                return r;
            case OPEN_BY_LABEL: {
                Result found = openByLabel(context, p.label, p.openVerb);
                if (found != null) {
                    found.heard = r.heard;
                    return found;
                }
                if (!p.openVerb) {
                    r.reply = "어떤 앱을 열지 모르겠어요. “카카오톡 열어줘”처럼 말해 주세요.";
                }
                return r;
            }
            default:
                return r;
        }
    }

    /** 네이버 앱이 있으면 네이버 앱 안에서, 없으면 기본 브라우저로 검색 결과를 연다. */
    static Result naverSearch(Result r, String query) {
        String web = "https://m.search.naver.com/search.naver?query=" + Uri.encode(query);
        r.appName = "네이버 검색";
        r.launchIntent = new Intent(Intent.ACTION_VIEW,
                Uri.parse("naversearchapp://inappbrowser?url=" + Uri.encode(web) + "&target=new&version=6"));
        r.launchIntent.setPackage("com.nhn.android.search");
        r.fallbackIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(web));
        return r;
    }

    /** 말 속에 설치된 앱 이름(두 글자 이상)이 들어 있으면 그 앱. "쿠팡 주문 내역 보여줘" → 쿠팡 */
    private static Result appNamedIn(Context context, String said) {
        PackageManager pm = context.getPackageManager();
        try {
            List<ResolveInfo> list = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
            Result best = null;
            int bestLen = 0;
            for (ResolveInfo ri : list) {
                if (context.getPackageName().equals(ri.activityInfo.packageName)) continue;
                String name = ri.loadLabel(pm).toString();
                String c = name.replace(" ", "");
                if (c.length() >= 2 && c.length() > bestLen && said.contains(c)) {
                    best = openPackage(context, name, ri.activityInfo.packageName);
                    bestLen = c.length();
                }
            }
            return best;
        } catch (Exception e) {
            return null;
        }
    }

    private static Result openByLabel(Context context, String label, boolean loose) {
        PackageManager pm = context.getPackageManager();
        List<ResolveInfo> list;
        try {
            list = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
        } catch (Exception e) {
            return null;
        }
        if (list == null) return null;
        for (ResolveInfo ri : list) {
            if (context.getPackageName().equals(ri.activityInfo.packageName)) continue;
            String name = ri.loadLabel(pm).toString();
            if (name.replace(" ", "").equals(label)) return openPackage(context, name, ri.activityInfo.packageName);
        }
        if (!loose) return null;
        for (ResolveInfo ri : list) {
            if (context.getPackageName().equals(ri.activityInfo.packageName)) continue;
            String name = ri.loadLabel(pm).toString();
            String c = name.replace(" ", "");
            if (c.length() >= 2 && (c.contains(label) || label.contains(c))) {
                return openPackage(context, name, ri.activityInfo.packageName);
            }
        }
        return null;
    }

    static Result openPackage(Context context, String name, String pkg) {
        Result r = new Result();
        Intent intent = null;
        try {
            intent = context.getPackageManager().getLaunchIntentForPackage(pkg);
        } catch (Exception ignored) {
        }
        if (intent == null) {
            r.reply = name + " 앱이 이 기기에 없어요.";
            return r;
        }
        r.appName = name;
        r.launchIntent = intent;
        r.reply = name + " 열어 드릴게요.";
        return r;
    }
}
