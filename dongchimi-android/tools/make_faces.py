"""캐릭터 옷(코스튬)은 그대로 두고 얼굴은 딸기와 같게 맞추는 자료를 만든다.

결과
- app/assets/face_mask.png : 딸기 그림 좌표의 얼굴 영역(알파)
- app/assets/faces.json    : 캐릭터별로 딸기 얼굴을 옮겨 놓을 크기·위치
- app/res/drawable-nodpi/char_*.png : 옆 조각·직선 잘림을 정리한 코스튬
원본은 tools/orig/ 에 한 번만 보관해 두고 늘 원본에서 다시 만든다.
"""
import json, os, shutil, sys, glob
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from facemask import face_hull, clean_alpha, unclip

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'app/res/drawable-nodpi')
ORIG = os.path.join(ROOT, 'tools/orig')
ASSETS = os.path.join(ROOT, 'app/assets')
os.makedirs(ORIG, exist_ok=True)
os.makedirs(ASSETS, exist_ok=True)
for f in glob.glob(os.path.join(RES, 'char_*.png')):
    dst = os.path.join(ORIG, os.path.basename(f))
    if not os.path.exists(dst):
        shutil.copy(f, dst)

base = Image.open(os.path.join(RES, 'idle.png')).convert('RGBA')
bh = face_hull(base)
ys, xs = np.nonzero(bh)
bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
# 테두리 안쪽 경계까지 살짝 덮도록 넓히고 가장자리를 부드럽게
mask = ndimage.binary_dilation(bh, iterations=4)
mimg = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))
rgba = Image.new('RGBA', mimg.size, (255, 255, 255, 0)); rgba.putalpha(mimg)
rgba.save(os.path.join(ASSETS, 'face_mask.png'), optimize=True)

table = {}
for f in sorted(glob.glob(os.path.join(ORIG, 'char_*.png'))):
    cid = os.path.basename(f)[5:-4]
    im = clean_alpha(unclip(Image.open(f).convert("RGBA")))
    im.save(os.path.join(RES, os.path.basename(f)), optimize=True)
    ch = face_hull(im)
    ys, xs = np.nonzero(ch)
    cx0, cx1, cy0, cy1 = xs.min(), xs.max(), ys.min(), ys.max()
    sx = (cx1 - cx0) / (bx1 - bx0)
    sy = (cy1 - cy0) / (by1 - by0)
    s = (sx + sy) / 2          # 얼굴 비율은 딸기 그대로
    tx = (cx0 + cx1) / 2 - (bx0 + bx1) / 2 * s
    ty = (cy0 + cy1) / 2 - (by0 + by1) / 2 * s
    table[cid] = {'s': round(float(s), 4), 'tx': round(float(tx), 2), 'ty': round(float(ty), 2)}
    print(cid, table[cid])
json.dump({'w': base.width, 'h': base.height, 'chars': table}, open(os.path.join(ASSETS, 'faces.json'), 'w'), indent=1)

# 미리보기 (확인용, 저장소에는 넣지 않음)
def compose(cid, expr):
    t = table[cid]
    cost = Image.open(os.path.join(RES, 'char_%s.png' % cid)).convert('RGBA')
    face = Image.open(os.path.join(RES, expr + '.png')).convert('RGBA')
    al = np.minimum(np.asarray(face)[..., 3], np.asarray(mimg)).astype(np.uint8)
    fa = np.asarray(face).copy(); fa[..., 3] = al
    face = Image.fromarray(fa)
    W, H = face.size
    nf = face.resize((round(W * t['s']), round(H * t['s'])), Image.LANCZOS)
    out = cost.copy()
    out.alpha_composite(nf, (round(t['tx']), round(t['ty']))) if t['tx'] >= 0 and t['ty'] >= 0 else None
    if t['tx'] < 0 or t['ty'] < 0:
        layer = Image.new('RGBA', cost.size, (0, 0, 0, 0))
        layer.paste(nf, (round(t['tx']), round(t['ty'])), nf)
        out = Image.alpha_composite(cost, layer)
    return out

if len(sys.argv) > 1:
    exprs = ['idle', 'happy', 'listen', 'think', 'sad', 'surprised']
    cids = list(table)
    W, H = 158, 273
    sheet = Image.new('RGBA', (W * (len(cids) + 1), H * len(exprs)), (243, 238, 228, 255))
    for r, e in enumerate(exprs):
        sheet.alpha_composite(Image.open(os.path.join(RES, e + '.png')).convert('RGBA').resize((W, H), Image.LANCZOS), (0, r * H))
        for c, cid in enumerate(cids):
            sheet.alpha_composite(compose(cid, e).resize((W, H), Image.LANCZOS), ((c + 1) * W, r * H))
    sheet.save(sys.argv[1])
