package com.dongchimi.app;

/**
 * 이동 속도와 방향, 작은 화면 크기처럼 순수하게 계산할 수 있는 부분입니다.
 * 안드로이드에 기대지 않아 시뮬레이션으로 그대로 검사할 수 있습니다.
 */
public final class PetMotion {

    private PetMotion() {
    }

    /** 이 거리보다 멀면 뛰고, 가까우면 걷습니다. */
    public static boolean isRun(int distanceDp) {
        return distanceDp > 190;
    }

    /**
     * 거리에 따라 속도가 조금씩 빨라지는 이동 시간입니다.
     * 걷기와 뛰기 경계에서 속도가 갑자기 튀지 않게 한 식으로 계산합니다.
     * 도착 전 감속은 이동 곡선이 맡습니다.
     */
    public static long durationMs(int distanceDp) {
        if (distanceDp <= 0) return 460L;
        double speedDpPerSec = 140.0 + Math.min(170.0, distanceDp * 0.55);
        long duration = Math.round(distanceDp / speedDpPerSec * 1000.0);
        return Math.max(520L, Math.min(1750L, duration));
    }

    /** 걷는 박자의 통통 튀는 높이입니다. 멀리 뛸수록 조금씩 높아집니다. */
    public static int hopPx(int distanceDp, float density) {
        float d = Math.max(0.5f, density);
        int dist = Math.max(0, distanceDp);
        // 아주 가까운 이동에서는 크게 튀지 않고 살짝만 통통거립니다.
        double hopDp = dist < 40 ? 5.0 + dist / 8.0
                : 12.0 + Math.min(20.0, dist / 16.0);
        return Math.round((float) hopDp * d);
    }

    /**
     * 각도를 8방향 구간으로 바꿉니다.
     * 0=오른쪽, 1=오른쪽 아래, 2=앞(아래), 3=왼쪽 아래,
     * 4=왼쪽, 5=왼쪽 위, 6=뒤(위), 7=오른쪽 위입니다.
     */
    public static int directionSector(double angleDeg) {
        double angle = angleDeg;
        while (angle >= 180.0) angle -= 360.0;
        while (angle < -180.0) angle += 360.0;
        if (angle >= -22.5 && angle < 22.5) return 0;
        if (angle >= 22.5 && angle < 67.5) return 1;
        if (angle >= 67.5 && angle < 112.5) return 2;
        if (angle >= 112.5 && angle < 157.5) return 3;
        if (angle >= 157.5 || angle < -157.5) return 4;
        if (angle >= -157.5 && angle < -112.5) return 5;
        if (angle >= -112.5 && angle < -67.5) return 6;
        return 7;
    }

    /**
     * 작은 화면·분할 화면에서 창 전체가 화면 안에 들어오는 크기 비율입니다.
     * 하한이 높으면 창이 화면 밖으로 나가 몸통과 귀가 잘립니다.
     */
    public static float petScale(float availWdp, float availHdp,
                                 int winWdp, int winHdp) {
        if (winWdp <= 0 || winHdp <= 0) return 1f;
        float scale = Math.min(availWdp / winWdp, availHdp / winHdp);
        return Math.max(0.18f, Math.min(1f, scale));
    }

    /**
     * 말풍선을 머리 위에 붙일지 발 아래에 붙일지 정합니다.
     * 위쪽 검색·알림 띠와 겹치면 아래에 붙이되, 아래가 화면 밖이면
     * 몸을 가리는 자리로 억지로 끌어내리지 않고 위에 붙입니다.
     */
    public static boolean bubbleAbove(int aboveY, int belowY, int bubbleH,
                                      int screenH, int topBand,
                                      int bottomMargin) {
        return bubbleAbove(aboveY, belowY, bubbleH, screenH, topBand,
                bottomMargin, 0);
    }

    /** 아래 말풍선이 독·검색 띠(dockBand)를 가리면 머리 위에 붙입니다. */
    public static boolean bubbleAbove(int aboveY, int belowY, int bubbleH,
                                      int screenH, int topBand,
                                      int bottomMargin, int dockBand) {
        if (aboveY >= topBand) return true;
        boolean belowCoversDock = dockBand > 0
                && belowY + bubbleH > screenH - dockBand;
        if (!belowCoversDock
                && belowY + bubbleH <= screenH - bottomMargin) return false;
        return aboveY >= bottomMargin;
    }
}
