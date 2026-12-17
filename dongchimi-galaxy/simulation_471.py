#!/usr/bin/env python3
"""동치미 갤럭시 4.71 — 접근성 없이 쓰는 아이콘 격자 발판 · 블록 위 노래 검사.

안드로이드에 기대지 않는 계산(TransparentBlocks.gridBlocks · PetMotion)을
같은 식으로 옮겨 검사하고, 소스에 실제로 들어 있는지 패턴으로 확인합니다.
실제 패드·폰 확인을 대신하지 않습니다.
"""
import pathlib
import re

BASE = pathlib.Path(__file__).resolve().parent
JAVA = BASE / "app/src/main/java/com/dongchimi/app"

passed = 0
failed = []


def check(name, cond):
    global passed
    if cond:
        passed += 1
    else:
        failed.append(name)


# ── PetMotion 거울 ───────────────────────────────────────────────
GRID_COLS_PHONE, GRID_ROWS_PHONE = 4, 5
GRID_COLS_PAD, GRID_ROWS_PAD = 6, 4
PAD_MIN_WIDTH_DP = 600.0
HUM_LINES = [
    "♪ ♫ 흥얼흥얼~",
    "♪ 라라라, 좋은 하루야 ♫",
    "♫ 냥, 냥냥 ♪",
    "♪ 여기 앉으니 좋다 ♫",
    "♪ ♫ 음~ 흥~ (콧노래)",
    "♪ 높은 데서 부르니 더 잘 들리네 ♫",
]


def grid_columns(w_dp):
    return GRID_COLS_PAD if w_dp >= PAD_MIN_WIDTH_DP else GRID_COLS_PHONE


def grid_rows(w_dp):
    return GRID_ROWS_PAD if w_dp >= PAD_MIN_WIDTH_DP else GRID_ROWS_PHONE


def hum_line(roll):
    return HUM_LINES[roll % len(HUM_LINES)]


def hums_on_block(roll):
    return roll % 100 < 55


def hum_step_ms(roll):
    return 1900 + roll % 700


def rnd(v):
    """자바 Math.round 는 0.5 를 위로 올립니다."""
    import math
    return int(math.floor(v + 0.5))


# ── TransparentBlocks.gridBlocks 거울 ────────────────────────────
KIND_ICON, KIND_WIDGET = 1, 2


def grid_blocks(screen_w, screen_h, density, foot_offset):
    out = []
    if screen_w <= 0 or screen_h <= 0:
        return out
    d = max(0.5, density)
    cols = grid_columns(screen_w / d)
    rows = grid_rows(screen_w / d)
    side = rnd(14 * d)
    dock = rnd(104 * d)
    shelf_h = rnd(46 * d)
    headroom = max(foot_offset + rnd(6 * d), rnd(26 * d))
    grid_top = headroom + shelf_h
    grid_bottom = screen_h - dock
    cell_h = rnd(84 * d)
    if grid_bottom - grid_top < rows * rnd(46 * d):
        rows = max(2, (grid_bottom - grid_top) // rnd(70 * d))
        cell_h = rnd(66 * d)
    cell_h = min(cell_h, max(rnd(52 * d), (grid_bottom - grid_top) // max(1, rows)))
    gap_x = max(rnd(4 * d), rnd(cell_h * 0.10))
    gap_y = max(rnd(4 * d), rnd(cell_h * 0.12))
    cell_w = (screen_w - side * 2) // cols
    if cell_w - gap_x < rnd(40 * d):
        return out
    shelf_w = max(rnd(96 * d), rnd((screen_w - side * 2) * 0.42))
    out.append(("shelf", side, headroom, side + shelf_w, headroom + shelf_h))
    out.append(("shelf", screen_w - side - shelf_w, headroom, screen_w - side, headroom + shelf_h))
    low_top = max(grid_top, grid_bottom - shelf_h)
    if low_top - (headroom + shelf_h) > shelf_h:
        out.append(("shelf", side, low_top, side + shelf_w, low_top + shelf_h))
        out.append(("shelf", screen_w - side - shelf_w, low_top, screen_w - side, low_top + shelf_h))
    for r in range(rows):
        for c in range(cols):
            left = side + c * cell_w + gap_x // 2
            right = side + (c + 1) * cell_w - gap_x // 2
            top = grid_top + r * cell_h + gap_y // 2
            bottom = grid_top + r * cell_h + cell_h - gap_y
            if bottom > grid_bottom:
                continue
            if top < headroom + shelf_h:
                continue
            if right - left < rnd(40 * d):
                continue
            if bottom - top < rnd(26 * d):
                continue
            out.append(("icon", left, top, right, bottom))
    return out


def overlap(a, b):
    ix = min(a[3], b[3]) - max(a[1], b[1])
    iy = min(a[4], b[4]) - max(a[2], b[2])
    return ix > 0 and iy > 0


# ── 1. 휴대폰 4×5 ────────────────────────────────────────────────
for (w_dp, h_dp, d, foot) in [(360, 780, 3.0, 190), (412, 915, 2.625, 190),
                              (393, 873, 2.75, 210)]:
    w, h = int(w_dp * d), int(h_dp * d)
    blocks = grid_blocks(w, h, d, foot)
    icons = [b for b in blocks if b[0] == "icon"]
    shelves = [b for b in blocks if b[0] == "shelf"]
    check(f"{w_dp}dp 격자 4×5 = 20칸", len(icons) == 20)
    check(f"{w_dp}dp 모서리 발판 있음", len(shelves) >= 2)
    check(f"{w_dp}dp 모두 화면 안", all(0 <= b[1] and b[3] <= w and 0 <= b[2] and b[4] <= h for b in blocks))
    check(f"{w_dp}dp 독 띠 위", all(b[4] <= h - rnd(104 * d) for b in blocks))
    check(f"{w_dp}dp 머리 자리 아래", all(b[2] >= foot for b in blocks))
    check(f"{w_dp}dp 발판끼리 겹치지 않음",
          not any(overlap(icons[i], icons[j])
                  for i in range(len(icons)) for j in range(i + 1, len(icons))))

# ── 2. 패드 6×4 ──────────────────────────────────────────────────
for (w_dp, h_dp, d, foot) in [(800, 1280, 2.0, 240), (753, 1205, 1.5, 240)]:
    w, h = int(w_dp * d), int(h_dp * d)
    blocks = grid_blocks(w, h, d, foot)
    icons = [b for b in blocks if b[0] == "icon"]
    check(f"{w_dp}dp 격자 6×4 = 24칸", len(icons) == 24)
    check(f"{w_dp}dp 모두 화면 안", all(0 <= b[1] and b[3] <= w and 0 <= b[2] and b[4] <= h for b in blocks))
    check(f"{w_dp}dp 발판끼리 겹치지 않음",
          not any(overlap(icons[i], icons[j])
                  for i in range(len(icons)) for j in range(i + 1, len(icons))))

# ── 3. 아주 작은 화면·이상한 값 ───────────────────────────────────
check("0 크기에는 발판 없음", grid_blocks(0, 0, 2.0, 100) == [])
small = grid_blocks(300, 420, 1.0, 150)
check("작은 화면도 화면 밖으로 나가지 않음",
      all(0 <= b[1] and b[3] <= 300 and 0 <= b[2] and b[4] <= 420 for b in small))

# ── 4. 노래 ──────────────────────────────────────────────────────
check("노래 말풍선에 음표", all("♪" in s or "♫" in s for s in HUM_LINES))
check("노래 확률 55%", sum(1 for r in range(100) if hums_on_block(r)) == 55)
check("노래 간격 1.9~2.6초", all(1900 <= hum_step_ms(r) <= 2599 for r in range(700)))
check("노래 줄 고정", hum_line(0) == HUM_LINES[0] and hum_line(6) == HUM_LINES[0])

# ── 5. 소스 가드 ─────────────────────────────────────────────────
main = (JAVA / "MainActivity.java").read_text(encoding="utf-8")
check("접근성 강제 아님(ACCESSIBILITY_BUILT_IN = false)",
      re.search(r"ACCESSIBILITY_BUILT_IN\s*=\s*false", main) is not None)

ov = (JAVA / "OverlayService.java").read_text(encoding="utf-8")
check("발판: 격자 fallback 코드", "TransparentBlocks.gridBlocks(" in ov)
check("발판: 접근성 블록이 비면 격자", re.search(
    r"if \(blocks != null && !blocks\.isEmpty\(\)\) return blocks;\s*\}\s*return TransparentBlocks\.gridBlocks", ov) is not None)
check("블록 위 노래 메서드", "private void humOnBlock(int generation)" in ov)
check("노래 세 소절 뒤 내려오기", "if (line >= 3)" in ov)
check("앉으면 55% 노래", "PetMotion.humsOnBlock(roll)" in ov)
check("소리 없이 말풍선만(say(..., false, ...))",
      re.search(r"say\(PetMotion\.humLine\(.*?\), false,", ov) is not None)

tb = (JAVA / "TransparentBlocks.java").read_text(encoding="utf-8")
check("격자 계산은 순수 클래스", "public static List<Block> gridBlocks(" in tb)
check("격자 계산에 안드로이드 의존 없음",
      "android." not in tb and "AccessibilityNodeInfo" not in tb)
check("4×5 / 6×4 상수는 PetMotion", "PetMotion.gridColumns(" in tb and "PetMotion.gridRows(" in tb)

pm = (JAVA / "PetMotion.java").read_text(encoding="utf-8")
check("PetMotion 격자 상수", "GRID_COLS_PHONE = 4" in pm and "GRID_ROWS_PAD = 4" in pm)
check("PetMotion 노래 문장", "HUM_LINES" in pm and "humLine(" in pm)
check("PetMotion 부딪힘 0.6초", "BUMP_SURPRISE_MS = 600L" in pm)

manifest = (BASE / "app/src/main/AndroidManifest.xml").read_text(encoding="utf-8")
check("새 권한 추가 없음", "ACCESSIBILITY_SERVICE" not in manifest.split("<application")[0].replace(
    "<!-- ", ""))

print(f"통과 {passed} · 실패 {len(failed)}")
for f in failed:
    print("  실패:", f)
raise SystemExit(1 if failed else 0)
