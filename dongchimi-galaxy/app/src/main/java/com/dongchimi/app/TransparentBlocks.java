package com.dongchimi.app;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * 투명 블록 던전 맵의 순수 계산 부분입니다.
 *
 * 접근성으로 확인한 아이콘·폴더·위젯·큰 텍스트 자리만 후보로 받고,
 * 화면이 2.5초 이상 안정될 때만 발판으로 확정하는 판단과
 * 낮은 블록은 한 번, 높은 블록은 중간 블록을 거쳐 점프점프하는
 * 길 찾기를 여기서 합니다. 화면 글자는 저장하지 않습니다.
 * 안드로이드에 기대지 않아 시뮬레이션으로 그대로 검사할 수 있습니다.
 */
public final class TransparentBlocks {

    public static final int KIND_ICON = 1;
    public static final int KIND_WIDGET = 2;
    public static final int KIND_TEXT = 3;

    /** 화면이 이만큼 안정돼야 발판으로 확정합니다. */
    public static final long STABLE_MS = 2500L;

    private TransparentBlocks() {
    }

    /** 접근성 노드 하나에서 가져온 최소 정보입니다. 글자는 판정에만 쓰고 버립니다. */
    public static final class Candidate {
        public int left;
        public int top;
        public int right;
        public int bottom;
        public String className = "";
        public String text = "";
        public boolean clickable;
        public boolean editable;
        public boolean password;
        public boolean checkable;
        public boolean scrollable;
        public boolean visible = true;

        public Candidate(int left, int top, int right, int bottom) {
            this.left = left;
            this.top = top;
            this.right = right;
            this.bottom = bottom;
        }

        int width() { return right - left; }
        int height() { return bottom - top; }
    }

    /** 확정된 투명 블록 하나입니다. 윗면이 발판입니다. */
    public static final class Block {
        public final int left;
        public final int top;
        public final int right;
        public final int bottom;
        public final int kind;

        public Block(int left, int top, int right, int bottom, int kind) {
            this.left = left;
            this.top = top;
            this.right = right;
            this.bottom = bottom;
            this.kind = kind;
        }

        public int width() { return right - left; }
        public int height() { return bottom - top; }
        public int centerX() { return (left + right) / 2; }

        @Override
        public String toString() {
            return "Block{" + left + "," + top + "," + right + "," + bottom
                    + ",k" + kind + "}";
        }
    }

    /**
     * 후보를 발판으로 쓸 수 있는 블록만 남깁니다.
     *
     * @param density     dp를 px로 바꾸는 비율
     * @param isLauncher  바탕화면(런처)이면 아이콘·폴더를, 아니면 큰 텍스트와
     *                    큰 덩어리만 발판으로 씁니다
     * @param footOffsetPx 창 위쪽에서 발까지의 거리. 이보다 위에 있는 블록은
     *                    올라서면 머리·귀가 화면 밖으로 나가므로 빼 둡니다
     */
    public static List<Block> filter(List<Candidate> candidates,
                                     int screenW, int screenH,
                                     float density, boolean isLauncher,
                                     int footOffsetPx) {
        List<Block> out = new ArrayList<>();
        if (candidates == null || screenW <= 0 || screenH <= 0) return out;
        float d = Math.max(0.5f, density);
        int dockBand = Math.round(132 * d);   // 독·검색 알약 띠
        int topBand = Math.round(64 * d);     // 상태바·위쪽 검색 띠
        // 광고·검색·위험 이름이 자식 글자에만 있고 부모 칸 이름이 비어 있어도
        // 그 부모 자리를 발판으로 쓰지 않게, 금지 이름 자리를 먼저 모아 둡니다.
        List<Candidate> banned = new ArrayList<>();
        for (Candidate c : candidates) {
            if (c == null || !c.visible) continue;
            String label = c.text == null ? "" : c.text.trim();
            String flatLabel = label.replace(" ", "")
                    .toLowerCase(java.util.Locale.US);
            if (SensitiveGuard.isSensitiveScreenLabel(label)
                    || !SensitiveGuard.weakSensitiveScreenLabel(label).isEmpty()
                    || SensitiveGuard.containsSensitiveValue(label)
                    || flatLabel.contains("광고")
                    || flatLabel.contains("sponsored")
                    || flatLabel.contains("프로모션")
                    || flatLabel.equals("ad")
                    || flatLabel.contains("검색")
                    || flatLabel.contains("폴더")
                    || flatLabel.contains("search")
                    || flatLabel.contains("구매")
                    || flatLabel.contains("주문")
                    || flatLabel.contains("송금")
                    || flatLabel.contains("이체")
                    || flatLabel.contains("결제")
                    || flatLabel.contains("삭제")
                    || flatLabel.contains("보내기")) {
                banned.add(c);
            }
        }
        for (Candidate c : candidates) {
            if (c == null || !c.visible || c.editable || c.password
                    || c.checkable || c.scrollable) {
                continue;
            }
            int w = c.width();
            int h = c.height();
            boolean overlapsBanned = false;
            for (Candidate b : banned) {
                if (b == c) continue;
                int ix = Math.min(c.right, b.right)
                        - Math.max(c.left, b.left);
                int iy = Math.min(c.bottom, b.bottom)
                        - Math.max(c.top, b.top);
                if (ix > 0 && iy > 0) {
                    long inter = (long) ix * iy;
                    long smaller = Math.min((long) w * h,
                            (long) b.width() * b.height());
                    if (smaller > 0 && inter > smaller * 0.55f) {
                        overlapsBanned = true;
                        break;
                    }
                }
            }
            if (overlapsBanned) continue;
            if (w < Math.round(44 * d) || h < Math.round(28 * d)) continue;
            // 화면 전체를 덮는 덩어리는 발판이 아닙니다.
            if (w > screenW * 0.94f && h > screenH * 0.40f) continue;
            if (c.left < 0 || c.top < topBand
                    || c.right > screenW || c.bottom > screenH) {
                continue;
            }
            // 독과 아래 검색을 가리지 않게 아래 띠의 블록은 쓰지 않습니다.
            if (c.bottom > screenH - dockBand) continue;
            // 올라서면 머리가 화면 밖으로 나가는 높은 블록은 쓰지 않습니다.
            if (c.top < footOffsetPx + Math.round(10 * d)) continue;
            String label = c.text == null ? "" : c.text.trim();
            // 결제·비밀번호 같은 이름의 자리는 발판으로 쓰지 않습니다.
            if (SensitiveGuard.isSensitiveScreenLabel(label)
                    || !SensitiveGuard.weakSensitiveScreenLabel(label)
                            .isEmpty()
                    || SensitiveGuard.containsSensitiveValue(label)) {
                continue;
            }
            String cls = c.className == null ? "" : c.className;
            // 버튼·선택 부품은 크기가 커도 발판으로 쓰지 않습니다.
            // 구매·주문 같은 버튼 위에 서면 누름을 가리고 잘못 누른 것처럼 보입니다.
            if (cls.contains("Button") || cls.contains("Switch")
                    || cls.contains("CheckBox") || cls.contains("RadioButton")
                    || cls.contains("SeekBar") || cls.contains("Spinner")
                    || cls.contains("TabLayout")) {
                continue;
            }
            // 검색 자리와 위험한 이름의 자리는 발판으로 쓰지 않습니다.
            String flatLabel = label.replace(" ", "")
                    .toLowerCase(java.util.Locale.US);
            if (flatLabel.contains("광고") || flatLabel.contains("sponsored")
                    || flatLabel.contains("프로모션")
                    || flatLabel.equals("ad")
                    || flatLabel.contains("검색") || flatLabel.contains("폴더")
                    || flatLabel.contains("search")
                    || flatLabel.contains("구매") || flatLabel.contains("주문")
                    || flatLabel.contains("송금") || flatLabel.contains("이체")
                    || flatLabel.contains("결제") || flatLabel.contains("삭제")
                    || flatLabel.contains("보내기")) {
                continue;
            }
            boolean imageLike = cls.contains("ImageView");
            // 버튼 글자는 큰 텍스트로 보지 않습니다. 작은 버튼 위에 서지 않기 위해서입니다.
            boolean textLike = cls.contains("TextView");
            int kind = 0;
            float aspect = w / (float) Math.max(1, h);
            if (isLauncher && c.clickable
                    && w <= Math.round(280 * d) && h <= Math.round(280 * d)
                    && aspect >= 0.45f && aspect <= 2.2f) {
                // 앱 아이콘·폴더 자리입니다.
                kind = KIND_ICON;
            } else if (w >= Math.round(150 * d)
                    && h >= Math.round(64 * d)
                    && h <= Math.round(340 * d)
                    && (c.clickable || imageLike)) {
                // 위젯처럼 넓고 안정적인 덩어리입니다.
                kind = KIND_WIDGET;
            } else if (textLike && label.length() >= 2
                    && label.length() <= 42
                    && w >= Math.round(96 * d)
                    && h >= Math.round(30 * d)
                    && h <= Math.round(96 * d)) {
                // 제목처럼 큰 텍스트 덩어리입니다. 작은 글자는 쓰지 않습니다.
                kind = KIND_TEXT;
            } else if (isLauncher && imageLike && c.clickable
                    && w <= Math.round(200 * d)
                    && h <= Math.round(200 * d)) {
                kind = KIND_ICON;
            }
            if (kind == 0) continue;
            out.add(new Block(c.left, c.top, c.right, c.bottom, kind));
        }
        // 아이콘 칸 안에 그림과 이름이 겹쳐 들어오면 큰 것 하나만 남깁니다.
        out.sort(new Comparator<Block>() {
            @Override
            public int compare(Block a, Block b) {
                long areaA = (long) a.width() * a.height();
                long areaB = (long) b.width() * b.height();
                if (areaA != areaB) return areaA > areaB ? -1 : 1;
                return a.top - b.top;
            }
        });
        List<Block> kept = new ArrayList<>();
        for (Block b : out) {
            boolean overlap = false;
            for (Block k : kept) {
                int ix = Math.min(b.right, k.right)
                        - Math.max(b.left, k.left);
                int iy = Math.min(b.bottom, k.bottom)
                        - Math.max(b.top, k.top);
                if (ix > 0 && iy > 0) {
                    long inter = (long) ix * iy;
                    long smaller = Math.min((long) b.width() * b.height(),
                            (long) k.width() * k.height());
                    if (smaller > 0 && inter > smaller * 0.55f) {
                        overlap = true;
                        break;
                    }
                }
            }
            if (!overlap) kept.add(b);
            if (kept.size() >= 24) break;
        }
        kept.sort(new Comparator<Block>() {
            @Override
            public int compare(Block a, Block b) {
                if (a.top != b.top) return a.top - b.top;
                return a.left - b.left;
            }
        });
        return kept;
    }

    /**
     * 접근성 권한 없이 쓰는 발판입니다(플레이스토어 출시본).
     *
     * 표준 홈 화면 격자 — 휴대폰 4×5, 패드 6×4 — 를 화면 크기만으로 계산해
     * 아이콘 자리마다 발판을 만들고, 위·아래에 화면 모서리 발판을 둡니다.
     * 화면에 무엇이 있는지 읽지 않고, 누를 수 있는 것을 대신 누르지도 않습니다.
     * 순수 좌표와 타이머만 쓰므로 크래시 위험이 없습니다.
     *
     * @param screenW      화면 폭(px)
     * @param screenH      화면 높이(px)
     * @param density      dp를 px로 바꾸는 비율
     * @param footOffsetPx 창 위쪽에서 발까지의 거리. 이보다 위는 머리가 잘립니다
     */
    public static List<Block> gridBlocks(int screenW, int screenH,
                                         float density, int footOffsetPx) {
        List<Block> out = new ArrayList<>();
        if (screenW <= 0 || screenH <= 0) return out;
        float d = Math.max(0.5f, density);
        int cols = PetMotion.gridColumns(screenW / d);
        int rows = PetMotion.gridRows(screenW / d);
        int side = Math.round(14 * d);
        int dockBand = Math.round(104 * d);          // 아래 독·검색 띠
        int shelfH = Math.round(46 * d);             // 화면 모서리 발판 높이
        int headroom = Math.max(footOffsetPx + Math.round(6 * d),
                Math.round(26 * d));                 // 상태바·머리 자리
        int gridTop = headroom + shelfH;             // 모서리 발판 아래에서 격자 시작
        int gridBottom = screenH - dockBand;
        int cellH = Math.round(84 * d);
        if (gridBottom - gridTop < rows * Math.round(46 * d)) {
            rows = Math.max(2, (gridBottom - gridTop) / Math.round(70 * d));
            cellH = Math.round(66 * d);
        }
        cellH = Math.min(cellH, Math.max(Math.round(52 * d),
                (gridBottom - gridTop) / Math.max(1, rows)));
        int gapX = Math.max(Math.round(4 * d), Math.round(cellH * 0.10f));
        int gapY = Math.max(Math.round(4 * d), Math.round(cellH * 0.12f));
        int cellW = (screenW - side * 2) / cols;
        if (cellW - gapX < Math.round(40 * d)) return out;

        /* 위·아래 모서리 발판 — 여백이 넓은 자리라 가장 안전한 발판입니다. */
        int shelfW = Math.max(Math.round(96 * d),
                Math.round((screenW - side * 2) * 0.42f));
        out.add(new Block(side, headroom, side + shelfW, headroom + shelfH,
                KIND_WIDGET));
        out.add(new Block(screenW - side - shelfW, headroom,
                screenW - side, headroom + shelfH, KIND_WIDGET));
        int lowTop = Math.max(gridTop, gridBottom - shelfH);
        if (lowTop - (headroom + shelfH) > shelfH) {
            out.add(new Block(side, lowTop, side + shelfW, lowTop + shelfH,
                    KIND_WIDGET));
            out.add(new Block(screenW - side - shelfW, lowTop,
                    screenW - side, lowTop + shelfH, KIND_WIDGET));
        }

        /* 아이콘 격자 — 칸 전체가 아니라 아이콘이 놓이는 윗부분을 발판으로 씁니다. */
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                int left = side + c * cellW + gapX / 2;
                int right = side + (c + 1) * cellW - gapX / 2;
                int top = gridTop + r * cellH + gapY / 2;
                int bottom = gridTop + r * cellH + cellH - gapY;
                if (bottom > gridBottom) continue;
                if (top < headroom + shelfH) continue;
                if (right - left < Math.round(40 * d)) continue;
                if (bottom - top < Math.round(26 * d)) continue;
                out.add(new Block(left, top, right, bottom, KIND_ICON));
            }
        }
        out.sort(new Comparator<Block>() {
            @Override
            public int compare(Block a, Block b) {
                if (a.top != b.top) return a.top - b.top;
                return a.left - b.left;
            }
        });
        return out;
    }

    /** 블록 배치의 지문입니다. 배치가 바뀌면 화면이 바뀐 것으로 봅니다. */
    public static String signature(String pkg, List<Block> blocks) {
        StringBuilder sb = new StringBuilder(pkg == null ? "" : pkg);
        if (blocks != null) {
            for (Block b : blocks) {
                sb.append('|').append(b.left).append(',').append(b.top)
                        .append(',').append(b.right).append(',')
                        .append(b.bottom).append(',').append(b.kind);
            }
        }
        return sb.toString();
    }

    /** 후보가 화면 변화 없이 2.5초 이상 유지됐는지 봅니다. */
    public static boolean isStable(long candidateSince, long lastChangeAt,
                                   long now) {
        return candidateSince > 0
                && now - candidateSince >= STABLE_MS
                && now - lastChangeAt >= STABLE_MS;
    }

    /**
     * 지금 발 자리에서 갈 수 있는 블록 길을 찾습니다.
     * 낮은 블록은 한 번에, 높은 블록은 중간 블록을 거쳐 점프점프합니다.
     * 한 번 점프해 오를 수 있는 높이와 옆 거리를 넘으면 무리하지 않습니다.
     * 갈 곳이 없으면 빈 목록을 돌려주고, 캐릭터는 제자리에서 쉽니다.
     */
    public static List<Block> planPath(int footX, int footY,
                                       List<Block> blocks,
                                       float density) {
        List<Block> empty = new ArrayList<>();
        if (blocks == null || blocks.isEmpty()) return empty;
        float d = Math.max(0.5f, density);
        // 한 번 점프해 오를 수 있는 높이를 몸 키 안쪽으로 제한합니다.
        // 너무 높으면 중간 블록 없이 화면을 가로질러 날아가 아이콘을 통과합니다.
        int maxRise = Math.round(220 * d);
        int maxSide = Math.round(400 * d);
        int maxDrop = Math.round(380 * d);
        int n = blocks.size();
        int[] prev = new int[n];
        int[] depth = new int[n];
        for (int i = 0; i < n; i++) {
            prev[i] = -2;
            depth[i] = -1;
        }
        // 너비 우선으로 닿을 수 있는 블록을 모두 찾습니다. 시작점은 발 자리입니다.
        List<Integer> queue = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            Block b = blocks.get(i);
            if (canStep(footX, footY, b, maxRise, maxSide, maxDrop)
                    && !standingOn(footX, footY, b, d)) {
                prev[i] = -1;
                depth[i] = 1;
                queue.add(i);
            }
        }
        for (int qi = 0; qi < queue.size(); qi++) {
            int cur = queue.get(qi);
            if (depth[cur] >= 3) continue;
            Block from = blocks.get(cur);
            for (int i = 0; i < n; i++) {
                if (depth[i] >= 0 || i == cur) continue;
                Block to = blocks.get(i);
                // 지금 서 있는 블록으로 되돌아가는 길은 만들지 않습니다.
                if (standingOn(footX, footY, to, d)) continue;
                if (canStep(from.centerX(), from.top, to,
                        maxRise, maxSide, maxDrop)) {
                    prev[i] = cur;
                    depth[i] = depth[cur] + 1;
                    queue.add(i);
                }
            }
        }
        // 가장 높이 올라가는 길을 고르되, 점프 횟수가 적은 쪽을 먼저 봅니다.
        int best = -1;
        int bestGain = Integer.MIN_VALUE;
        for (int i = 0; i < n; i++) {
            if (depth[i] < 0) continue;
            int gain = footY - blocks.get(i).top;
            int score = gain - depth[i] * Math.round(60 * d);
            if (score > bestGain) {
                bestGain = score;
                best = i;
            }
        }
        if (best < 0) return empty;
        List<Block> path = new ArrayList<>();
        for (int i = best; i >= 0; i = prev[i]) {
            path.add(blocks.get(i));
        }
        Collections.reverse(path);
        return path;
    }

    private static boolean standingOn(int footX, int footY, Block b,
                                      float density) {
        // 옆 아이콘까지 지금 서 있는 블록으로 보면 옆으로 점프하지 못합니다.
        return footX >= b.left - Math.round(4 * density)
                && footX <= b.right + Math.round(4 * density)
                && Math.abs(footY - b.top) <= Math.round(18 * density);
    }

    private static boolean canStep(int fromX, int fromY, Block to,
                                   int maxRise, int maxSide, int maxDrop) {
        int rise = fromY - to.top;
        if (rise > maxRise) return false;
        if (-rise > maxDrop) return false;
        int side = Math.abs(to.centerX() - fromX);
        // 블록이 넓으면 가장자리까지의 거리로 봅니다.
        if (fromX >= to.left && fromX <= to.right) side = 0;
        else side = Math.min(Math.abs(to.left - fromX),
                Math.abs(to.right - fromX));
        return side <= maxSide;
    }
}
