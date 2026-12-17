package com.dongchimi.app;

/**
 * 이동 속도와 방향, 작은 화면 크기처럼 순수하게 계산할 수 있는 부분입니다.
 * 안드로이드에 기대지 않아 시뮬레이션으로 그대로 검사할 수 있습니다.
 */
public final class PetMotion {

    private PetMotion() {
    }

    /**
     * 대파 AI 공통 자율 모션 이름입니다. 쉬는 시간에 0~99 난수를 넣으면
     * 만세·손 핥기·앉기·점프·두리번거리기·하품·기지개·손 흔들기 중
     * 하나를 고릅니다. 루나·딸기·무파가 같은 비중을 씁니다.
     * 4.68 설치본과 같은 경계입니다(만세 12%, 손 핥기 12%, 앉기 14%,
     * 점프 12%, 두리번거리기 14%, 하품 12%, 기지개 12%, 손 흔들기 12%).
     */
    public static String commonIdleMotion(int roll) {
        int r = Math.floorMod(roll, 100);
        if (r < 12) return "manse";
        if (r < 24) return "lick";
        if (r < 38) return "sit";
        if (r < 50) return "jump";
        if (r < 64) return "look";
        if (r < 76) return "yawn";
        if (r < 88) return "stretch";
        return "wave";
    }

    /** 가까우면 걷고, 조금 멀면 빠르게 걷고, 많이 멀면 뜁니다. */
    public static final int FAST_WALK_DISTANCE_DP = 130;
    public static final int RUN_DISTANCE_DP = 280;

    public static boolean isRun(int distanceDp) {
        return distanceDp > RUN_DISTANCE_DP;
    }

    public static boolean isFastWalk(int distanceDp) {
        return distanceDp > FAST_WALK_DISTANCE_DP && !isRun(distanceDp);
    }

    /** 거리 단계별 속도입니다. 걷기·빠르게 걷기·뛰기 세 단계입니다. */
    public static double speedDpPerSec(int distanceDp) {
        if (isRun(distanceDp)) return 310.0;
        if (isFastWalk(distanceDp)) return 195.0;
        return 115.0;
    }

    /** 토끼 두 발 깡충 높이입니다. 빠르게 갈수록 조금 더 뜁니다. */
    public static int rabbitHopDp(int distanceDp) {
        if (isRun(distanceDp)) return 16;
        if (isFastWalk(distanceDp)) return 11;
        return 7;
    }

    public static long durationMs(int distanceDp) {
        if (distanceDp <= 0) return 460L;
        long duration = Math.round(
                distanceDp / speedDpPerSec(distanceDp) * 1000.0);
        return Math.max(560L, Math.min(2600L, duration));
    }

    /** 이 거리보다 멀면 날아갑니다. 보통 거리는 뛰어가고 가까우면 걷습니다. */
    public static final int FLY_DISTANCE_DP = 520;

    /**
     * 이동 방식입니다. 가까우면 걷고, 보통 거리는 뛰고, 너무 멀거나
     * 급히 눌러 줘야 하는 업무일 때만 날아갑니다. 높이 차이는
     * 점프·블록 점프점프로 오르내립니다.
     */
    public static String moveMode(int distanceDp, int dyDp, boolean urgent) {
        if (urgent || distanceDp > FLY_DISTANCE_DP) return "fly";
        if (Math.abs(dyDp) > 60) return "jump";
        return isRun(distanceDp) ? "run" : "walk";
    }

    /**
     * 실제로 쓸 통통 높이입니다. 걷기·뛰기에서는 0으로 바닥을 이동하고,
     * 오르거나 크게 내려갈 때와 명시적 점프, 너무 멀거나 급해 날아갈
     * 때만 높이를 허용합니다.
     */
    public static int hopForMove(int dyPx, int requestedHopPx,
                                 float density, boolean explicitJump,
                                 boolean fly) {
        float d = Math.max(0.5f, density);
        if (fly) {
            return Math.max(Math.max(0, requestedHopPx),
                    Math.round(36 * d));
        }
        if (explicitJump) return Math.max(0, requestedHopPx);
        if (dyPx < -Math.round(24 * d)) return Math.max(0, requestedHopPx);
        if (dyPx > Math.round(70 * d)) {
            return Math.min(Math.max(0, requestedHopPx),
                    Math.round(38 * d));
        }
        return 0;
    }

    /** 걷는 박자의 통통 튀는 높이입니다. 멀리 뛸수록 조금씩 높아집니다. */
    public static int hopPx(int distanceDp, float density) {
        float d = Math.max(0.5f, density);
        double hopDp = 12.0 + Math.min(20.0, Math.max(0, distanceDp) / 16.0);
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

    /** 천천히 출발해 천천히 멈추는 가속·감속 곡선입니다. 0~1 입력입니다. */
    public static float easeInOut(float t) {
        float x = Math.max(0f, Math.min(1f, t));
        return x * x * (3f - 2f * x);
    }

    /**
     * 통통 튀는 높이의 봉투입니다. 출발과 도착에서는 0에 가깝고
     * 중간에서 가장 커서, 제자리에서 갑자기 튀거나 착지 직전까지
     * 높게 떠 있지 않습니다.
     */
    public static float hopEnvelope(float t) {
        float x = Math.max(0f, Math.min(1f, t));
        return (float) Math.pow(Math.sin(Math.PI * x), 0.65);
    }

    /** 걷는 박자 눌림의 세기입니다. 속도가 느린 출발·도착에서는 약해집니다. */
    public static float squashAmount(float t) {
        float x = Math.max(0f, Math.min(1f, t));
        return (float) Math.sqrt(Math.max(0.0, Math.sin(Math.PI * x)));
    }

    /**
     * 말풍선을 머리 위에 붙일지 발 아래에 붙일지 정합니다.
     * 위쪽 검색·알림 띠와 겹치면 아래에 붙이되, 아래가 화면 밖이면
     * 몸을 가리는 자리로 억지로 끌어내리지 않고 위에 붙입니다.
     */
    public static boolean bubbleAbove(int aboveY, int belowY, int bubbleH,
                                      int screenH, int topBand,
                                      int bottomMargin) {
        if (aboveY >= topBand) return true;
        if (belowY + bubbleH <= screenH - bottomMargin) return false;
        // 아래가 독·검색 띠를 가리면 몸을 가리는 자리로 끌어내리지 않고
        // 머리 위에 붙입니다. 화면 위쪽 넘침은 위치 계산이 막습니다.
        return true;
    }
}
