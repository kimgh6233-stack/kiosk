"""딸기 기본 그림의 떨어진 점(섬)을 지우고, 알림줄용 실루엣 아이콘(ic_stat.png)을 만든다.
원본은 tools/orig/ 에 한 번만 보관하고 늘 원본에서 다시 만든다."""
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'app/res/drawable-nodpi')
ORIG = os.path.join(ROOT, 'tools/orig')
BASE = ['idle.png', 'happy.png', 'listen.png', 'think.png', 'sad.png', 'surprised.png',
        'front.webp', 'back.webp', 'side_left.webp', 'side_right.webp']

def drop_specks(img):
    a = np.asarray(img.convert('RGBA')).copy()
    al = a[..., 3]
    lab, n = ndimage.label(al > 0)
    if n > 1:
        sizes = ndimage.sum(al > 0, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= 30
        a[..., 3] = np.where(keep[lab], al, 0)
    return Image.fromarray(a)

for f in BASE:
    src = os.path.join(ORIG, f)
    if not os.path.exists(src):
        shutil.copy(os.path.join(RES, f), src)
    out = drop_specks(Image.open(src))
    if f.endswith('.webp'):
        out.save(os.path.join(RES, f), 'WEBP', lossless=False, quality=90, method=6)
    else:
        out.save(os.path.join(RES, f), optimize=True)

# 알림줄 아이콘: 흰색 실루엣 + 투명 배경 (안드로이드는 알파만 보고 그린다)
idle = Image.open(os.path.join(ORIG, 'idle.png')).convert('RGBA')
al = idle.split()[3]
box = al.getbbox()
sil = al.crop(box)
s = 88 / max(sil.size)
sil = sil.resize((max(1, round(sil.size[0] * s)), max(1, round(sil.size[1] * s))), Image.LANCZOS)
icon = Image.new('RGBA', (96, 96), (255, 255, 255, 0))
white = Image.new('RGBA', sil.size, (255, 255, 255, 255))
icon.paste(white, ((96 - sil.size[0]) // 2, (96 - sil.size[1]) // 2), sil)
icon.save(os.path.join(RES, 'ic_stat.png'), optimize=True)
print('ok')
