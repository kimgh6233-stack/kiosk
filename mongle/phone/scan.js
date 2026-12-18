// 홈 화면 캡처에서 아이콘 자리와 이름 읽기 (폰 안에서 글자 인식, 사진은 밖으로 보내지 않음)
// 글자 인식: tesseract.js (ocr/ 폴더에 함께 둠, Apache-2.0)
// 결과: [{ x, y, label }]  x·y는 화면 비율(0~1), 독처럼 이름이 없는 아이콘은 label ''

let worker = null;

function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src));
    document.head.appendChild(s);
  });
}

async function getWorker(onProgress) {
  if (!window.Tesseract) await loadScript('ocr/tesseract.min.js');
  if (!worker) {
    const base = new URL('ocr/', location.href).href;
    worker = await window.Tesseract.createWorker(['kor', 'eng'], 1, {
      workerPath: base + 'worker.min.js',
      corePath: base,
      langPath: base,
      gzip: true,
      logger: (m) => { if (onProgress && m.status && typeof m.progress === 'number') onProgress(m.status, m.progress); },
    });
  }
  return worker;
}

function loadImage(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
}

// 흰 글자(아이콘 이름)만 검게 남긴 그림을 만들어 글자 인식 정확도를 높임
function labelMask(img, scale) {
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const text = mx > 205 && mx - mn < 45;
    const v = text ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return { canvas: c, w, h };
}

function wordsOf(data) {
  if (data.words && data.words.length) return data.words;
  const out = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const wd of l.words || []) out.push(wd);
  return out;
}

const clean = (t) => t.replace(/[^0-9A-Za-z가-힣\s.+&-]/g, '').replace(/\s+/g, ' ').trim();

// ---------- 모양으로 찾기: 폴더·폴더 안 작은 아이콘·위젯 (이름표가 없는 홈 화면용) ----------
// 사진을 화면 크기(CSS 1점 = 1픽셀)로 줄여, 같은 색이 이어진 덩어리를 찾음
function pixelsAt(img, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, W, H);
  return g.getImageData(0, 0, W, H).data;
}
function regions(d, W, H, y0) {
  const seen = new Uint8Array(W * H), out = [];
  const q = new Int32Array(W * H);
  for (let start = y0 * W; start < W * H; start++) {
    if (seen[start]) continue;
    const sr = d[start * 4], sg = d[start * 4 + 1], sb = d[start * 4 + 2];
    let qh = 0, qt = 0, n = 0, x0 = W, y1 = 0, x1 = 0, ys = H;
    q[qt++] = start; seen[start] = 1;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < ys) ys = y; if (y > y1) y1 = y;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < y0 * W || j >= W * H || seen[j]) continue;
        if ((j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
        if (Math.abs(d[j * 4] - sr) + Math.abs(d[j * 4 + 1] - sg) + Math.abs(d[j * 4 + 2] - sb) > 18) continue;
        seen[j] = 1; q[qt++] = j;
      }
    }
    if (n > 400) out.push({ x0, y0: ys, x1, y1, n, color: [sr, sg, sb] });
  }
  return out;
}
function boxStat(d, W, cx, cy, r) {
  let s = [0, 0, 0], s2 = 0, n = 0;
  for (let y = Math.round(cy - r); y <= cy + r; y++) for (let x = Math.round(cx - r); x <= cx + r; x++) {
    const i = (y * W + x) * 4; if (i < 0 || i >= d.length) continue;
    s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; s2 += (d[i] + d[i + 1] + d[i + 2]) ** 2 / 9; n++;
  }
  const m = s.map((v) => v / n), lum = (m[0] + m[1] + m[2]) / 3;
  return { m, sd: Math.sqrt(Math.max(0, s2 / n - lum * lum)) };
}
const cdist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function cluster(vals, gap) {
  const out = [];
  for (const v of [...vals].sort((a, b) => a - b)) {
    const c = out.find((q) => Math.abs(q.v - v) < gap);
    if (c) { c.v = (c.v * c.n + v) / (c.n + 1); c.n++; } else out.push({ v, n: 1 });
  }
  return out.map((c) => c.v);
}

export function detectLayout(img, W, H, topCut) {
  const d = pixelsAt(img, W, H);
  const regs = regions(d, W, H, Math.round(topCut));
  const fMin = 0.14 * W, fMax = 0.23 * W;
  const folders = [], widgets = [];
  for (const r of regs) {
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    if (w > 0.9 * W) continue;                                   // 바탕
    if (w >= fMin && w <= fMax && h >= fMin && h <= fMax && Math.abs(w - h) < 0.15 * w && r.n / (w * h) > 0.45) folders.push({ ...r, w, h });
    else if (w >= 0.33 * W && h >= 0.15 * W && w < 0.9 * W) widgets.push(r);
  }
  const items = [];
  // 폴더 안 3×3 작은 아이콘 자리. 폴더는 회색 바탕에 작은 아이콘이 2개 이상 (단색 앱 아이콘과 구분)
  // 폴더 바탕: 채도 낮은 중간 회색 (몽글이 아이콘 같은 밝은 아이보리 앱 아이콘과 구분)
  const gray = (c) => Math.max(...c) - Math.min(...c) < 40 && (c[0] + c[1] + c[2]) / 3 > 40 && (c[0] + c[1] + c[2]) / 3 < 180;
  for (let i = folders.length - 1; i >= 0; i--) {
    const f = folders[i], minis = [];
    for (const fy of [0.264, 0.500, 0.736]) for (const fx of [0.264, 0.500, 0.736]) {
      const cx = f.x0 + fx * f.w, cy = f.y0 + fy * f.h, st = boxStat(d, W, cx, cy, f.w * 0.06);
      if (cdist(st.m, f.color) > 25 || st.sd > 18) minis.push({ x: cx, y: cy, label: '', r: Math.max(8, f.w * 0.12), mini: true, size: f.w * 0.211 });
    }
    if (minis.length >= 1 && gray(f.color)) items.push(...minis); else folders.splice(i, 1);
  }
  if (folders.length < 2) return { folders, widgets: [], items: [], cells: [] };
  // 홈 화면 칸(가로 4줄): 폴더 가운데로 칸 간격을 알아냄 → 폴더도 위젯도 아닌 칸에 아이콘이 있는지
  const cxs = cluster(folders.map((f) => (f.x0 + f.x1) / 2), 0.1 * W), cys = cluster(folders.map((f) => (f.y0 + f.y1) / 2), 0.1 * W);
  const steps = (vs) => { const ds = vs.slice(1).map((v, i) => v - vs[i]).filter((v) => v > 0.15 * W); return ds.length ? Math.min(...ds) : 0; };
  const px = steps(cxs) || 0.236 * W, py = steps(cys) || px;
  const cols = []; for (let x = cxs[0] % px; x < W; x += px) if (x > 0.05 * W && x < 0.95 * W) cols.push(x);
  const rows = []; for (let y = cys[0] - Math.floor((cys[0] - topCut) / py) * py; y < H * 0.82; y += py) if (y > topCut + 0.08 * W) rows.push(y);
  const inBox = (x, y, b, pad = 0) => x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad;
  // 칸 사이 바탕색
  const bgS = boxStat(d, W, (cols[0] + (cols[1] || cols[0] + px)) / 2, rows[rows.length - 1] || H * 0.7, 2);
  const cells = [];
  // 덩어리 찾기에서 빠진 폴더 (바탕이 조금씩 달라 쪼개진 경우): 칸 안쪽 귀퉁이가 폴더 회색이면 폴더로
  const fw = folders.map((f) => f.w).sort((a, b) => a - b)[folders.length >> 1];
  const fc = [0, 1, 2].map((c) => folders.reduce((t, f) => t + f.color[c], 0) / folders.length);
  const miniOf = (f) => {
    const out = [];
    for (const fy of [0.264, 0.500, 0.736]) for (const fx of [0.264, 0.500, 0.736]) {
      const cx = f.x0 + fx * f.w, cy = f.y0 + fy * f.h, st = boxStat(d, W, cx, cy, f.w * 0.06);
      if (cdist(st.m, f.color) > 25 || st.sd > 18) out.push({ x: cx, y: cy, label: '', r: Math.max(8, f.w * 0.12), mini: true, size: f.w * 0.211 });
    }
    return out;
  };
  // 폴더를 품은 큰 판(독 바탕)은 위젯이 아님
  for (let i = widgets.length - 1; i >= 0; i--) if (folders.some((f) => inBox((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, widgets[i]))) widgets.splice(i, 1);
  // 독(맨 아래 줄)에 폴더가 있으면 그 줄도 같이 살펴봄
  const dockYs = cluster(folders.map((f) => (f.y0 + f.y1) / 2).filter((v) => v > H * 0.8), 0.1 * W);
  const dockXs = [0.153, 0.382, 0.612, 0.842].map((v) => v * W);
  const probeCells = [...rows.flatMap((y) => cols.map((x) => [x, y])), ...dockYs.flatMap((y) => dockXs.map((x) => [x, y]))];
  for (const [x, y] of probeCells) {
    if (folders.some((f) => inBox(x, y, f)) || widgets.some((w) => inBox(x, y, w, 4))) continue;
    // 폴더 테두리 안쪽, 네 변의 가운데 (작은 아이콘·알림 숫자가 닿지 않는 곳)
    const probes = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([sx, sy]) => boxStat(d, W, x + sx * 0.43 * fw, y + sy * 0.43 * fw, 1.5));
    if (probes.filter((st) => cdist(st.m, fc) < 16 && st.sd < 8).length < 3) continue;
    const f = { x0: x - fw / 2, y0: y - fw / 2, x1: x + fw / 2, y1: y + fw / 2, w: fw, h: fw, color: fc };
    const minis = miniOf(f);
    if (minis.length) { folders.push(f); items.push(...minis); }
  }
  for (const y of rows) for (const x of cols) {
    cells.push({ x, y });
    if (folders.some((f) => inBox(x, y, f)) || widgets.some((w) => inBox(x, y, w, 4))) continue;
    const st = boxStat(d, W, x, y, 0.06 * W);
    if (cdist(st.m, bgS.m) > 30 || st.sd > 25) items.push({ x, y, label: '', r: 0.09 * W, size: 0.17 * W });
  }
  items.sort((a, b) => (Math.abs(a.y - b.y) < 0.05 * W ? a.x - b.x : a.y - b.y));
  return { folders, widgets, items, cells };
}

// 작은 아이콘 안 글자 읽기 (mPOP, NPS, zoom 같은 이름이 그려진 아이콘)
async function readInside(wk, img, k, it) {
  const sz = it.size * k, c = document.createElement('canvas');
  c.width = Math.round(sz * 4) + 40; c.height = Math.round(sz * 4) + 40;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (it.x - it.size / 2) * k, (it.y - it.size / 2) * k, sz, sz, 20, 20, sz * 4, sz * 4);
  const { data } = await wk.recognize(c, {}, { text: true });
  const t = clean(data.text || '').replace(/([가-힣]) (?=[가-힣])/g, '$1');
  const letters = t.replace(/[^0-9A-Za-z가-힣]/g, '');
  return data.confidence >= 70 && letters.length >= 3 ? t : '';
}


// 그림만으로 분명한 앱은 이름을 자동으로 붙인다. 애매하면 빈 이름을 돌려준다.
export function classifyIconPixels(data, w, h) {
  let n = 0, green = 0, yellow = 0, white = 0, lightGray = 0, dark = 0, red = 0, blue = 0, cyanBlue = 0;
  let whiteTop = 0, whiteCenter = 0, darkBottom = 0, darkMiddle = 0, darkTop = 0, darkCenter = 0, coloredSide = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
    // 둥근 모서리 밖은 이름 판별에서 뺀다.
    const dx = (x + 0.5) / w - 0.5, dy = (y + 0.5) / h - 0.5;
    if (Math.abs(dx) > 0.46 && Math.abs(dy) > 0.46) continue;
    n++;
    const isWhite = r > 218 && g > 218 && b > 218 && sat < 42;
    const isGreen = g > 118 && g > r * 1.22 && g > b * 1.12;
    const isYellow = r > 205 && g > 158 && b < 118 && r > b * 1.75;
    const isDark = mx < 70;
    if (isGreen) green++;
    if (isYellow) yellow++;
    if (isWhite) {
      white++;
      if (y < h * 0.36) whiteTop++;
      if (x > w * 0.24 && x < w * 0.78 && y > h * 0.2 && y < h * 0.72) whiteCenter++;
    }
    if (mx > 150 && sat < 34) lightGray++;
    if (isDark) {
      dark++;
      if (y > h * 0.78) darkBottom++;
      if (y > h * 0.3 && y < h * 0.76) darkMiddle++;
      if (y < h * 0.42) darkTop++;
      if (x > w * 0.34 && x < w * 0.66 && y > h * 0.3 && y < h * 0.7) darkCenter++;
    }
    if (r > 178 && r > g * 1.55 && r > b * 1.35) red++;
    if (b > 118 && b > r * 1.18 && b >= g * 0.92) blue++;
    if (b > 150 && g > 105 && g > r * 1.35 && b > r * 1.45) cyanBlue++;
    if (sat > 72 && (x < w * 0.12 || x > w * 0.88)) coloredSide++;
  }
  const f = (v) => v / Math.max(1, n);
  if (f(white) > 0.2 && f(red) > 0.12 && f(red) < 0.44) return '유튜브';
  if (f(yellow) > 0.42 && f(dark) > 0.008) {
    return darkTop / Math.max(1, dark) > 0.05 ? 'KB국민은행' : 'KB Pay';
  }
  if (f(green) > 0.34 && f(white) > 0.018 && f(white) < 0.42) {
    return f(white) > 0.12 || f(whiteTop) > 0.055 || f(whiteCenter) > 0.17 ? '메시지' : '전화';
  }
  if (f(lightGray) > 0.4 && f(white) > 0.04 && f(white) < 0.16 && f(green) < 0.08 && f(yellow) < 0.08 && f(red) < 0.1) return '연락처';
  if (f(cyanBlue) > 0.5 && f(white) < 0.08) return 'mPOP';
  return '';
}

function fixedFolderCrop(img, W, it) {
  const k = img.width / W;
  // 경계 찾기는 이웃 아이콘까지 묶을 수 있어 쓰지 않는다.
  // 폴더 썸네일 안 3×3 고정 격자 중심에서 아이콘 크기만큼만 자른다.
  // 안쪽으로 좁게 잘라 폴더 회색 바탕이 왼쪽 띠로 남지 않게 한다.
  const size = Math.max(10, Math.min(it.size || 15, 17) * 0.86) * k;
  const c = document.createElement('canvas'); c.width = c.height = 120;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, it.x * img.width - size / 2, it.y * img.height - size / 2, size, size, 0, 0, 120, 120);
  return c;
}

export async function identifyFolderIcon(src, W, it) {
  const img = await loadImage(src);
  const c = fixedFolderCrop(img, W, it);
  const data = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 120, 120).data;
  return { src: c.toDataURL('image/png'), name: classifyIconPixels(data, 120, 120) };
}

// 아이콘 확대 그림 (말풍선에 보여 주기). it.x·it.y는 화면 비율, it.size는 CSS 점
export async function iconPreview(src, W, it, opts = {}) {
  const img = await loadImage(src);
  const k = img.width / W;
  if (opts.tight) return fixedFolderCrop(img, W, it).toDataURL('image/png');
  const baseSize = Math.max(it.size || 0.17 * W, 14);
  const sz = baseSize * 1.35 * k;
  const c = document.createElement('canvas'); c.width = c.height = 120;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, it.x * img.width - sz / 2, it.y * img.height - sz / 2, sz, sz, 0, 0, 120, 120);
  return c.toDataURL('image/png');
}

// W·H: 사진을 깔 화면 크기(CSS 픽셀), topCut: 위쪽 상태 표시줄 높이(CSS 픽셀)
export async function scanIcons(src, W, H, topCut, onProgress) {
  const img = await loadImage(src);
  const layout = detectLayout(img, W, H, topCut);
  let wk = null;
  try { wk = await getWorker(onProgress); } catch { wk = null; }
  if (!wk) return layout.items.map((f) => ({ ...f, x: f.x / W, y: f.y / H }));
  const labeled = await scanLabels(wk, img, W, H, topCut, layout);
  // 폴더 안 작은 아이콘은 그림 속 글자로 이름 짐작
  await wk.setParameters({ tessedit_pageseg_mode: '7' });
  const k = img.width / W;
  for (const it of layout.items) {
    if (it.label) continue;
    try { it.guess = await readInside(wk, img, k, it); } catch { it.guess = ''; }
  }
  const all = [...layout.items];
  const inFolder = (p) => layout.folders.some((f) => p.x >= f.x0 && p.x <= f.x1 && p.y >= f.y0 && p.y <= f.y1);
  for (const l of labeled) {
    if (inFolder(l)) continue;   // 폴더 자리(독 폴더 포함)는 폴더 속 작은 아이콘으로만
    const same = all.find((it) => !it.mini && Math.hypot(it.x - l.x, it.y - l.y) < 0.07 * W);
    if (same) same.label = l.label; else all.push(l);
  }
  return all.map((f) => ({ ...f, x: f.x / W, y: f.y / H }));
}

async function scanLabels(wk, img, W, H, topCut, layout) {
  const k = img.width / W;                       // CSS 1점당 사진 픽셀
  const layoutKnown = layout.folders.length >= 2;
  const scale = Math.min(1, (3 * W) / img.width); // 글자 인식은 CSS 3배 크기로
  const { canvas } = labelMask(img, scale);
  const px = (v) => v / scale / k;                // 인식 그림 좌표 → CSS 좌표
  const toWord = (wd) => ({ t: clean(wd.text || ''), c: wd.confidence || 0, x0: px(wd.bbox.x0), x1: px(wd.bbox.x1), y0: px(wd.bbox.y0), y1: px(wd.bbox.y1) });
  // 1) 글자가 있는 자리 찾기: 두 가지 방식으로 읽어 합침
  const all = [];
  for (const psm of ['3', '11']) {
    await wk.setParameters({ tessedit_pageseg_mode: psm });
    const { data } = await wk.recognize(canvas, {}, { blocks: true, text: false });
    all.push(...wordsOf(data).map(toWord));
  }
  const words = all
    .filter((wd) => wd.t && wd.c > 30 && wd.y0 > topCut && wd.y1 - wd.y0 > 6 && wd.y1 - wd.y0 < 24)
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  // 같은 줄에서 가운데가 가까운 낱말은 한 이름표 (옆 아이콘 이름표와는 가운데가 0.23W쯤 떨어져 있음)
  const labels = [];
  for (const wd of words) {
    const cy = (wd.y0 + wd.y1) / 2, h = wd.y1 - wd.y0;
    const near = labels.find((l) => Math.abs((l.y0 + l.y1) / 2 - cy) < Math.max(h, l.y1 - l.y0) * 0.7
      && Math.abs((l.x0 + l.x1) / 2 - (wd.x0 + wd.x1) / 2) < 0.15 * W
      && Math.max(l.x1, wd.x1) - Math.min(l.x0, wd.x0) < 0.3 * W);
    if (near) { near.x0 = Math.min(near.x0, wd.x0); near.x1 = Math.max(near.x1, wd.x1); near.y0 = Math.min(near.y0, wd.y0); near.y1 = Math.max(near.y1, wd.y1); near.ws.push(wd); }
    else labels.push({ ...wd, ws: [wd] });
  }
  // 2) 이름표 하나씩 잘라 한 줄 글자로 다시 읽기
  await wk.setParameters({ tessedit_pageseg_mode: '7' });
  for (const l of labels) {
    const pad = 6, sx = (l.x0 - pad) * k * scale, sy = (l.y0 - 4) * k * scale;
    const sw = (l.x1 - l.x0 + 2 * pad) * k * scale, sh = (l.y1 - l.y0 + 8) * k * scale;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw)) + 40; c.height = Math.max(1, Math.round(sh)) + 40;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(canvas, sx, sy, sw, sh, 20, 20, sw, sh);
    const { data } = await wk.recognize(c, {}, { text: true });
    const t = clean(data.text || '');
    const fallback = l.ws.sort((a, b) => b.c - a.c)[0].t;
    l.t = t && data.confidence > 35 ? t : fallback;
  }

  // 이름표 위쪽이 아이콘 가운데
  const iconGap = 0.091 * W;
  const found = [];
  for (const l of labels) {
    const t = l.t.replace(/([가-힣]) (?=[가-힣])/g, '$1').trim();   // 한글 글자 사이 빈칸 없애기
    // 아이콘 그림 속 글자(예: 'C', 'oO')나 부스러기는 이름이 아님: 한글이 없으면 영문·숫자 3자 이상만
    const core = t.replace(/^[^0-9A-Za-z가-힣]+|[^0-9A-Za-z가-힣]+$/g, '');
    if (!core) continue;
    if (!/[가-힣]/.test(core) && core.replace(/[^0-9A-Za-z]/g, '').length < 3) continue;
    if (/[가-힣]/.test(core) && core.replace(/[^가-힣]/g, '').length < 2 && core.length < 3) continue;
    const x = (l.x0 + l.x1) / 2, y = l.y0 - iconGap;
    if (y < topCut + 10) continue;
    // 폴더·위젯 안 글자(아이콘 그림 속 글자, 달력 숫자)나 칸에서 벗어난 글자(바탕화면 글귀)는 이름표가 아님
    if (layoutKnown) {
      const inB = (b, px, py) => px >= b.x0 && px <= b.x1 && py >= b.y0 && py <= b.y1;
      const inside = [...layout.folders, ...layout.widgets].some((b) => inB(b, x, (l.y0 + l.y1) / 2) || inB(b, x, y));
      if (inside) continue;
      if (!layout.cells.some((c) => Math.hypot(c.x - x, c.y - y) < 0.06 * W)) continue;
    }
    if (found.some((f) => Math.hypot(f.x - x, f.y - y) < 30)) continue;
    found.push({ x, y, label: core, r: 0.09 * W, size: 0.15 * W });
  }

  // 아래 독: 이름이 없으니 자리만 찾고 이름은 물어봄
  const cols = layoutKnown ? [...new Set(layout.cells.map((c) => Math.round(c.x)))] : clusterCols(found.map((f) => f.x), W);
  const dockY = H - 0.065 * H;
  const g = document.createElement('canvas'); g.width = img.width; g.height = img.height;
  const gc = g.getContext('2d', { willReadFrequently: true }); gc.drawImage(img, 0, 0);
  const box = (cx, cy, r) => {
    const d = gc.getImageData(Math.round((cx - r) * k), Math.round((cy - r) * k), Math.round(2 * r * k), Math.round(2 * r * k)).data;
    let s = [0, 0, 0], n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; }
    return s.map((v) => v / n);
  };
  const gx = cols.length > 2 ? (cols[1] + cols[2]) / 2 : (cols[0] + cols[1]) / 2;
  const bg = box(gx, dockY, 3);   // 아이콘 사이 독 바탕
  for (const x of cols) {
    const c = box(x, dockY, 14);
    const diff = Math.hypot(c[0] - bg[0], c[1] - bg[1], c[2] - bg[2]);
    if (diff > 28) found.push({ x, y: dockY, label: '', dock: true, r: 0.09 * W, size: 0.15 * W });
  }
  return found;
}

// 아이콘 세로줄 위치 (보통 4줄). 못 찾으면 화면을 4등분
function clusterCols(xs, W) {
  const cols = [];
  for (const x of xs.sort((a, b) => a - b)) {
    const c = cols.find((q) => Math.abs(q.x - x) < 24);
    if (c) { c.x = (c.x * c.n + x) / (c.n + 1); c.n += 1; } else cols.push({ x, n: 1 });
  }
  const good = cols.filter((c) => c.n >= 2).map((c) => c.x);
  return good.length >= 3 ? good.slice(0, 4) : [0.155, 0.385, 0.615, 0.845].map((f) => f * W);
}

// 영상 프레임 한 장에서 글자 위치만 읽는다. 영상과 프레임은 기기 밖으로 보내지 않는다.
export async function readFrameLabels(src, W, H, onProgress) {
  const img = await loadImage(src);
  const wk = await getWorker(onProgress);
  const scale = Math.min(1.6, 1100 / img.width);
  const mask = labelMask(img, scale);
  const { data } = await wk.recognize(mask.canvas, {}, { text: true, blocks: true });
  return wordsOf(data).map((w) => ({
    text: clean(w.text || ''),
    confidence: w.confidence || 0,
    x: ((w.bbox.x0 + w.bbox.x1) / 2) / mask.w,
    y: ((w.bbox.y0 + w.bbox.y1) / 2) / mask.h,
    w: (w.bbox.x1 - w.bbox.x0) / mask.w,
    h: (w.bbox.y1 - w.bbox.y0) / mask.h,
  })).filter((w) => w.text && w.confidence >= 45);
}
export function layoutOfFrame(src, W, H) {
  return loadImage(src).then((img) => detectLayout(img, W, H, 30));
}

// 아이콘 오른쪽 위에 붙은 알림 표시 빨간 조각을 지운다.
// 표시 색 덩어리가 오른쪽 위 모서리에 붙어 있고 작을 때만 지워, 아이콘 그림 자체의 빨간 부분은 건드리지 않는다.
// 지운 자리는 주변 색이 자연스럽게 번져 메운다. 표시가 없으면 false를 돌려준다.
export function removeIconBadge(canvas) {
  const w = canvas.width, h = canvas.height;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const image = g.getImageData(0, 0, w, h);
  const d = image.data;
  const xStart = Math.floor(w * 0.66), yEnd = Math.floor(h * 0.30);
  const cand = new Uint8Array(w * h);
  for (let y = 0; y < yEnd; y++) {
    for (let x = xStart; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i] > 200 && d[i + 1] < 112 && d[i + 2] < 112 && d[i] - d[i + 1] > 110) cand[y * w + x] = 1;
    }
  }
  const seen = new Uint8Array(w * h);
  let best = null;
  for (let sy = 0; sy < yEnd; sy++) {
    for (let sx = xStart; sx < w; sx++) {
      if (!cand[sy * w + sx] || seen[sy * w + sx]) continue;
      const pts = [], stack = [[sx, sy]];
      seen[sy * w + sx] = 1;
      let x0 = sx, x1 = sx, y0 = sy, y1 = sy;
      while (stack.length) {
        const [x, y] = stack.pop();
        pts.push([x, y]);
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && cand[ny * w + nx] && !seen[ny * w + nx]) {
            seen[ny * w + nx] = 1;
            stack.push([nx, ny]);
          }
        }
      }
      const badgeLike = (y0 <= 2 || x1 >= w - 3) && x0 >= w * 0.62 && y1 <= h * 0.27
        && x1 - x0 <= w * 0.40 && y1 - y0 <= h * 0.28 && pts.length >= 80;
      if (badgeLike && (!best || pts.length > best.pts.length)) best = { pts, x0, x1, y0, y1 };
    }
  }
  if (!best) return false;
  const mask = new Uint8Array(w * h);
  for (const [x, y] of best.pts) mask[y * w + x] = 1;
  // 경계 번짐까지 지우려고 두 픽셀 넓힌다.
  for (let pass = 0; pass < 2; pass++) {
    const before = mask.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (before[y * w + x]) continue;
        if ((x > 0 && before[y * w + x - 1]) || (x < w - 1 && before[y * w + x + 1])
          || (y > 0 && before[(y - 1) * w + x]) || (y < h - 1 && before[(y + 1) * w + x])) mask[y * w + x] = 1;
      }
    }
  }
  // 표시 안 숫자는 위쪽에서 잘려 구멍으로 잡히지 않으므로, 표시가 있는 줄은 오른쪽 끝까지 함께 지운다.
  for (let y = 0; y < Math.min(h, best.y1 + 3); y++) {
    let left = best.x0;
    for (let x = xStart; x < w; x++) if (mask[y * w + x]) { left = x; break; }
    left = Math.max(left - 2, Math.floor(w * 0.72));
    for (let x = left; x < w; x++) mask[y * w + x] = 1;
  }
  // 주변 색이 번져 메우게 반복해서 평균을 낸다.
  const out = new Float32Array(w * h * 3);
  let sr = 0, sg = 0, sb = 0, sn = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, o = (y * w + x) * 3;
      out[o] = d[i]; out[o + 1] = d[i + 1]; out[o + 2] = d[i + 2];
      if (!mask[y * w + x]) continue;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && !mask[ny * w + nx]) {
          const j = (ny * w + nx) * 4;
          sr += d[j]; sg += d[j + 1]; sb += d[j + 2]; sn++;
        }
      }
    }
  }
  if (!sn) return false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const o = (y * w + x) * 3;
      out[o] = sr / sn; out[o + 1] = sg / sn; out[o + 2] = sb / sn;
    }
  }
  for (let pass = 0; pass < 500; pass++) {
    const before = out.slice();
    for (let y = 0; y <= best.y1 + 3 && y < h; y++) {
      for (let x = Math.floor(w * 0.60); x < w; x++) {
        if (!mask[y * w + x]) continue;
        const o = (y * w + x) * 3;
        const up = (Math.max(0, y - 1) * w + x) * 3, down = (Math.min(h - 1, y + 1) * w + x) * 3;
        const left = (y * w + Math.max(0, x - 1)) * 3, right = (y * w + Math.min(w - 1, x + 1)) * 3;
        for (let c = 0; c < 3; c++) out[o + c] = (before[up + c] + before[down + c] + before[left + c] + before[right + c]) / 4;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const i = (y * w + x) * 4, o = (y * w + x) * 3;
      d[i] = out[o]; d[i + 1] = out[o + 1]; d[i + 2] = out[o + 2];
    }
  }
  g.putImageData(image, 0, 0);
  return true;
}

// 이미 기억해 둔 아이콘 그림에서도 알림 표시를 지운다. 지울 것이 없으면 원래 그림을 그대로 돌려준다.
export async function removeBadgeFromIcon(src) {
  const img = await loadImage(src);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  return removeIconBadge(c) ? c.toDataURL('image/webp', 0.9) : src;
}

// 폴더가 열린 큰 화면 프레임에서 큰 아이콘을 정확히 자른다.
// 작은 폴더 썸네일을 늘리지 않으므로 흐릿하지 않고, 아이콘 경계 안쪽만 잘라 회색 띠가 없다.
// apps는 화면에 보이는 순서(왼쪽 위부터)다. 결과는 { 앱 이름: 그림 } 이고 기기 밖으로 보내지 않는다.
export async function cropLargeFolderIcons(src, apps) {
  const img = await loadImage(src);
  const W = img.width, H = img.height;
  // 폴더 판(회색 바탕)의 자리를 찾는다. 제목 글자는 판 밖에 있어 섞이지 않는다.
  const probe = document.createElement('canvas');
  const pw = 180, ph = Math.round(180 * H / W);
  probe.width = pw; probe.height = ph;
  const pg = probe.getContext('2d', { willReadFrequently: true });
  pg.drawImage(img, 0, 0, pw, ph);
  const d = pg.getImageData(0, 0, pw, ph).data;
  let x0 = pw, x1 = 0, y0 = ph, y1 = 0, n = 0;
  for (let y = Math.round(ph * 0.28); y < ph * 0.78; y++) {
    for (let x = Math.round(pw * 0.05); x < pw * 0.95; x++) {
      const i = (y * pw + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx - mn < 16 && mx > 14 && mx < 62) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        n++;
      }
    }
  }
  let panel;
  if (n > pw * ph * 0.08 && x1 - x0 > pw * 0.55 && y1 - y0 > ph * 0.18) {
    panel = { x: x0 / pw * W, y: y0 / ph * H, w: (x1 - x0) / pw * W, h: (y1 - y0) / ph * H };
  } else {
    // 판을 못 찾으면 아이폰 폴더 화면의 보통 비율로 자른다.
    panel = { x: W * 0.119, y: H * 0.324, w: W * 0.758, h: H * 0.379 };
  }
  const centersX = [0.198, 0.502, 0.802].map((v) => panel.x + v * panel.w);
  const centersY = [0.097, 0.356, 0.613].map((v) => panel.y + v * W);
  const size = W * 0.156;
  const out = {};
  (apps || []).slice(0, 9).forEach((name, index) => {
    if (!name) return;
    const cx = centersX[index % 3], cy = centersY[Math.floor(index / 3)];
    const c = document.createElement('canvas');
    c.width = c.height = 180;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, cx - size / 2, cy - size / 2, size, size, 0, 0, 180, 180);
    removeIconBadge(c);   // 알림 표시 빨간 조각은 기억하기 전에 지운다.
    // v162: 거의 전부 검거나 폴더 회색뿐인 그림은 잘못 잘린 것이므로 기억하지 않는다.
    try {
      const d = g.getImageData(0, 0, 180, 180).data;
      let dark = 0, gray = 0, total = 0;
      for (let i = 0; i < d.length; i += 16) {
        const r = d[i], gg = d[i + 1], b = d[i + 2];
        total += 1;
        if (Math.max(r, gg, b) < 24) dark += 1;
        if (Math.max(r, gg, b) - Math.min(r, gg, b) < 16 && Math.max(r, gg, b) > 14 && Math.max(r, gg, b) < 70) gray += 1;
      }
      if (total && (dark / total > 0.88 || gray / total > 0.82)) return;
    } catch { /* 검사 못 하면 그대로 기억한다 */ }
    out[name] = c.toDataURL('image/webp', 0.9);
  });
  return out;
}
