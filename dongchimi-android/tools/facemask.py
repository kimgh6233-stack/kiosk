"""딸기 얼굴 이식용 공용 함수: 얼굴(피부) 영역 찾기, 외곽 정리."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import ConvexHull

def skin_mask(a):
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    return (al > 200) & (r > 195) & (g > 160) & (b > 130) & (r - b > 12) & (r - b < 85) & (r - g < 45)

def face_hull(img):
    """얼굴 중심에 가장 가까운 피부 덩어리를 볼록 껍질로 채워 돌려준다."""
    a = np.asarray(img.convert('RGBA')).astype(int)
    h, w = a.shape[:2]
    m = skin_mask(a)
    m[int(h * 0.64):, :] = False
    m[: int(h * 0.25), :] = False
    m = ndimage.binary_opening(m, iterations=1)
    lab, n = ndimage.label(m)
    best, score = 0, None
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if len(xs) < 1500:
            continue
        d = abs(xs.mean() - w / 2) + abs(ys.mean() - h * 0.5) * 0.5
        s = d - len(xs) / 400.0
        if score is None or s < score:
            best, score = k, s
    ys, xs = np.nonzero(lab == best)
    pts = np.stack([xs, ys], 1)
    hull = pts[ConvexHull(pts).vertices]
    im = Image.new('L', (w, h), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in hull], fill=255)
    return np.asarray(im) > 0

def clean_alpha(img, fade_px=10):
    """옆 그림 조각(작은 섬)을 지우고, 세로로 곧게 잘린 가장자리를 부드럽게 흐린다."""
    a = np.asarray(img.convert('RGBA')).copy()
    al = a[..., 3]
    solid = al > 8
    lab, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= sizes.max() * 0.02
        al = np.where(keep[lab] | (lab == 0), al, 0).astype(np.uint8)
        # 본체와 떨어진 희미한 점도 지운다
        near = ndimage.binary_dilation(keep[lab] & (lab > 0), iterations=3)
        al = np.where(near, al, 0).astype(np.uint8)
    h, w = al.shape
    cols = np.nonzero((al > 8).any(0))[0]
    if len(cols):
        x0, x1 = cols.min(), cols.max()
        # 잘린 가장자리: 그 열의 불투명 픽셀이 많으면(세로 직선) 안쪽으로 서서히 투명하게
        for edge, step in ((x0, 1), (x1, -1)):
            if (al[:, edge] > 200).sum() > h * 0.04:
                for i in range(fade_px):
                    x = edge + step * i
                    al[:, x] = (al[:, x].astype(float) * (i + 1) / (fade_px + 1)).astype(np.uint8)
    a[..., 3] = al
    return Image.fromarray(a)


def _center(al):
    """몸통(아래쪽)이 좌우로 가장 잘 겹치는 세로 중심선을 찾는다."""
    h, w = al.shape
    body = al[int(h * 0.55):, :] > 128
    best, bc = -1, w / 2
    for c2 in range(int(w * 0.85), int(w * 1.15) + 1):      # c2 = 중심 × 2 (반 픽셀 단위)
        xs = np.arange(w)
        src = c2 - xs
        ok = (src >= 0) & (src < w)
        m = body[:, xs[ok]] & body[:, src[ok]]
        score = m.sum()
        if score > best:
            best, bc = score, c2 / 2
    return bc


def _round_caps(al, edge, step, rows):
    """양쪽 다 잘려 거울로도 못 채운 끝은 둥글게 다듬는다(직선 잘림이 보이지 않게)."""
    if not len(rows):
        return al
    runs, start = [], rows[0]
    for a_, b_ in zip(rows, list(rows[1:]) + [None]):
        if b_ is None or b_ > a_ + 4:          # 3줄 이하 틈은 한 덩어리로 본다(틈마다 깎으면 홈이 생김)
            runs.append((start, a_))
            if b_ is not None:
                start = b_
    for r0, r1 in runs:
        half = max(1.0, (r1 - r0) / 2)
        mid = (r0 + r1) / 2
        wc = max(4.0, half * 1.0)
        if r1 - r0 < 2:
            continue
        for r in range(r0, r1 + 1):               # 덩어리 밖 줄은 건드리지 않는다(건드리면 가는 홈이 생김)
            t = min(1.0, abs(r - mid) / (half + 3))
            cut = wc * (1 - np.sqrt(max(0.0, 1 - t * t)))      # 가운데는 그대로, 위아래 끝일수록 안쪽으로
            for i in range(int(np.ceil(cut + 2))):
                x = edge + step * i
                if 0 <= x < al.shape[1]:
                    keep = np.clip(i - cut + 1, 0, 1)              # 1.5px 부드러운 경계
                    al[r, x] = np.uint8(al[r, x] * keep)
    return al


def unclip(img, pad=48, margin=6):
    """원본 그림 틀에 잘린 귀·후드 끝을 반대쪽을 거울처럼 비춰 되살리고, 틀 안에 다 들어오게 줄인다.
    그림 크기(316×546)와 발 위치는 그대로 둔다."""
    src = np.asarray(img.convert('RGBA'))
    h, w = src.shape[:2]
    al0 = src[..., 3]
    cols = np.nonzero((al0 > 8).any(0))[0]
    x0, x1 = cols.min(), cols.max()
    wide = np.zeros((h, w + 2 * pad, 4), np.uint8)
    wide[:, pad:pad + w] = src
    c = _center(al0) + pad
    W2 = wide.shape[1]

    def clipped(edge):
        r = np.nonzero(al0[:, edge] > 150)[0]
        return r if len(r) >= 3 else np.array([], int)

    for edge, side in ((x0, -1), (x1, 1)):
        rows = clipped(edge)
        if not len(rows):
            continue
        rows = np.unique(np.clip(np.concatenate([rows + d for d in range(-1, 2)]), 0, h - 1))
        e = edge + pad
        xs = range(0, e + 4) if side < 0 else range(e - 3, W2)
        for x in xs:
            sx = int(round(2 * c - x))
            if not (0 <= sx < W2):
                continue
            for r in rows:
                if wide[r, sx, 3] > wide[r, x, 3]:
                    wide[r, x] = wide[r, sx]
    # 거울로도 못 채운 곧은 잘림은 둥글게
    al = wide[..., 3].copy()
    cols = np.nonzero((al > 8).any(0))[0]
    for edge, step in ((cols.min(), 1), (cols.max(), -1)):
        rows = np.nonzero(al[:, edge] > 150)[0]
        if len(rows) >= 3:
            al = _round_caps(al, edge, step, rows)
    # 가장자리 띠에 남은 가는 선·삐침을 지운다(굵은 모양은 그대로)
    band = np.zeros_like(al, bool)
    band[:, :cols.min() + 28] = True
    band[:, cols.max() - 27:] = True
    opened = ndimage.grey_opening(al, size=(5, 5))
    al = np.where(band, np.minimum(al, opened), al).astype(np.uint8)
    soft = ndimage.gaussian_filter(al.astype(float), 0.8)          # 1px 톱니를 부드럽게
    al = np.where(band & (al < 250), np.minimum(al, soft), al).astype(np.uint8)
    wide[..., 3] = al
    out = Image.fromarray(wide)
    cols = np.nonzero((al > 8).any(0))[0]
    bx0, bx1 = cols.min(), cols.max()
    rows = np.nonzero((al > 8).any(1))[0]
    by1 = rows.max()
    bw = bx1 - bx0 + 1
    s = min(1.0, (w - 2 * margin) / bw)
    if s < 1.0:
        out = out.resize((round(W2 * s), round(h * s)), Image.LANCZOS)
    # 가로: 몸통 중심을 가운데로, 세로: 발 위치 그대로
    cx = c * s
    ox = int(round(w / 2 - cx))
    nb0, nb1 = bx0 * s + ox, bx1 * s + ox
    if nb0 < margin:
        ox += int(np.ceil(margin - nb0))
    elif nb1 > w - 1 - margin:
        ox -= int(np.ceil(nb1 - (w - 1 - margin)))
    oy = int(round(by1 - by1 * s))
    canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    canvas.alpha_composite(out, (ox, oy)) if ox >= 0 else canvas.paste(out, (ox, oy), out)
    return canvas
