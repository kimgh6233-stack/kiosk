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
