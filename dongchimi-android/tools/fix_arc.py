"""코스튬 그림 이마의 초록 반달(후드 안쪽 테두리가 한 번 더 그려진 그림 오류)을 피부색으로 메운다."""
import sys, os, glob
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools')
from facemask import skin_mask, face_hull
src_dir, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)
for f in sorted(glob.glob(os.path.join(src_dir, 'char_*.png'))):
    img = Image.open(f).convert('RGBA'); a = np.asarray(img).astype(float)
    h, w = a.shape[:2]
    hull = face_hull(img)
    ys, xs = np.nonzero(hull); top, bot = ys.min(), ys.max()
    sk = skin_mask(a.astype(int))
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    nonskin = ~sk & (a[..., 3] > 200)
    fixed = 0
    fm = np.zeros((h, w), bool)
    for x in range(xs.min(), xs.max() + 1):
        col = np.nonzero(hull[:, x])[0]
        if len(col) == 0: continue
        y = col.min()
        # 위에서부터: 피부 → (피부 아닌 띠) → 피부 이면 그 띠가 반달
        lim = top + int((bot - top) * 0.55)          # 눈보다 위쪽만
        yy = y
        while yy < lim and not sk[yy, x]: yy += 1    # 위쪽 테두리 지나 첫 피부
        while yy < lim:
            if sk[yy, x]:
                yy += 1; continue
            s = yy
            while yy < lim and not sk[yy, x]: yy += 1
            e = yy                                     # [s,e) 피부 아닌 띠
            if e < lim and e - s <= 22 and s > 0:
                band = a[s:e, x, :3]
                greenish = ((band[:, 1] > band[:, 0] + 5) | (band.sum(1) < 330)).mean() > 0.3
                if greenish:
                    s2, e2 = s - 4, min(e + 4, h - 1)
                    c0 = a[s2 - 2, x, :3].copy(); c1 = a[min(e2 + 2, h - 1), x, :3].copy()
                    for k, yv in enumerate(range(s2, e2 + 1)):
                        t = (k + 1) / (e2 - s2 + 2)
                        a[yv, x, :3] = c0 * (1 - t) + c1 * t
                        fm[yv, x] = True
                    fixed += e - s
    if fm.any():
        from scipy import ndimage
        fm2 = ndimage.binary_dilation(fm, iterations=3)
        for ch in range(3):
            bl = ndimage.gaussian_filter(a[..., ch], 2.2)
            a[..., ch] = np.where(fm2, bl, a[..., ch])
    out = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    out.save(os.path.join(out_dir, os.path.basename(f)))
    print(os.path.basename(f), fixed)
