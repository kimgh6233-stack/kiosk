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

    /* ── 접근성 없이 쓰는 아이콘 격자 발판 ──
       표준 홈 화면은 휴대폰 4×5, 패드 6×4 격자입니다. 화면 크기만으로
       아이콘 자리와 모서리를 계산해 발판으로 씁니다. 글자를 읽지 않습니다. */
    public static final int GRID_COLS_PHONE = 4;
    public static final int GRID_ROWS_PHONE = 5;
    public static final int GRID_COLS_PAD = 6;
    public static final int GRID_ROWS_PAD = 4;
    /** 이 폭(dp)부터 패드로 봅니다. */
    public static final float PAD_MIN_WIDTH_DP = 600f;

    public static boolean isPadWidth(float widthDp) {
        return widthDp >= PAD_MIN_WIDTH_DP;
    }

    public static int gridColumns(float widthDp) {
        return isPadWidth(widthDp) ? GRID_COLS_PAD : GRID_COLS_PHONE;
    }

    public static int gridRows(float widthDp) {
        return isPadWidth(widthDp) ? GRID_ROWS_PAD : GRID_ROWS_PHONE;
    }

    /* ── 블록 위에서 흥얼거리는 노래 ──
       소리 없이 말풍선으로만 부릅니다. 사용자가 터치하기 전에는 조용합니다. */
    public static final String[] HUM_LINES = {
        "♪ ♫ 흥얼흥얼~",
        "♪ 라라라, 좋은 하루야 ♫",
        "♫ 냥, 냥냥 ♪",
        "♪ 여기 앉으니 좋다 ♫",
        "♪ ♫ 음~ 흥~ (콧노래)",
        "♪ 높은 데서 부르니 더 잘 들리네 ♫"
    };

    public static String humLine(int roll) {
        return HUM_LINES[Math.floorMod(roll, HUM_LINES.length)];
    }

    /** 블록 위에 앉았을 때 노래를 부를지 정합니다(55%). */
    public static boolean humsOnBlock(int roll) {
        return Math.floorMod(roll, 100) < 55;
    }

    /** 노래 한 소절 사이 간격입니다. */
    public static long humStepMs(int roll) {
        return 1900L + Math.floorMod(roll, 700);
    }

    /** 블록에 부딪혔을 때 놀란 표정을 유지하는 시간입니다. */
    public static final long BUMP_SURPRISE_MS = 600L;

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
