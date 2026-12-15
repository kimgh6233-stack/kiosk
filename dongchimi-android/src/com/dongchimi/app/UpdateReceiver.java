package com.dongchimi.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

/** 설치 결과를 받는다. 사용자 확인이 필요하면 안드로이드 설치 화면을 띄운다. */
public class UpdateReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    context.startActivity(confirm);
                } catch (Exception ignored) {
                }
            }
            return;
        }
        OverlayService.setCovered("update", false);
        if (status == PackageInstaller.STATUS_SUCCESS) {
            return;   // 새 버전으로 바뀌면 앱이 다시 시작된다
        }
        String msg;
        if (status == PackageInstaller.STATUS_FAILURE_CONFLICT || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) {
            msg = "지금 깔린 동치미와 서명이 달라 바꿀 수 없어요. 한 번만 지우고 새로 설치해 주세요.";
        } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
            msg = "업데이트를 취소했어요.";
        } else if (status == PackageInstaller.STATUS_FAILURE_STORAGE) {
            msg = "저장 공간이 부족해 업데이트하지 못했어요.";
        } else {
            msg = "업데이트하지 못했어요. 잠시 뒤에 다시 해 주세요.";
        }
        Toast.makeText(context, msg, Toast.LENGTH_LONG).show();
    }
}
