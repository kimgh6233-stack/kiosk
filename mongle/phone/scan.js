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
    for (const fy of [0.205, 0.500, 0.795]) for (const fx of [0.205, 0.500, 0.795]) {
      const cx = f.x0 + fx * f.w, cy = f.y0 + fy * f.h, st = boxStat(d, W, cx, cy, f.w * 0.06);
      if (cdist(st.m, f.color) > 25 || st.sd > 18) minis.push({ x: cx, y: cy, label: '', r: Math.max(8, f.w * 0.12), mini: true, size: f.w * 0.2 });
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
    for (const fy of [0.205, 0.500, 0.795]) for (const fx of [0.205, 0.500, 0.795]) {
      const cx = f.x0 + fx * f.w, cy = f.y0 + fy * f.h, st = boxStat(d, W, cx, cy, f.w * 0.06);
      if (cdist(st.m, f.color) > 25 || st.sd > 18) out.push({ x: cx, y: cy, label: '', r: Math.max(8, f.w * 0.12), mini: true, size: f.w * 0.2 });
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


// 폴더 속 작은 아이콘의 실제 경계를 찾는다. 저장된 중심이 몇 점 어긋나도
// 회색 폴더 바탕과 다른 그림 덩어리를 기준으로 중심과 크기를 다시 맞춘다.
export function findIconBounds(data, w, h, cx, cy, radius) {
  const px = (x, y) => {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const corners = [
    px(2, 2), px(w - 3, 2), px(2, h - 3), px(w - 3, h - 3),
    px(Math.round(w / 2), 2), px(Math.round(w / 2), h - 3),
  ].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const bg = corners[Math.floor(corners.length / 2)];
  const xs = [], ys = [];
  const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y);
    const diff = Math.abs(c[0] - bg[0]) + Math.abs(c[1] - bg[1]) + Math.abs(c[2] - bg[2]);
    const sat = Math.max(...c) - Math.min(...c);
    const bgSat = Math.max(...bg) - Math.min(...bg);
    if (diff > 54 || sat - bgSat > 42) { xs.push(x); ys.push(y); }
  }
  if (xs.length < 80) return null;
  const pick = (a, q) => a.slice().sort((m, n) => m - n)[Math.min(a.length - 1, Math.max(0, Math.floor(q * a.length)))];
  const left = pick(xs, 0.004), right = pick(xs, 0.996);
  const top = pick(ys, 0.004), bottom = pick(ys, 0.996);
  const bw = right - left + 1, bh = bottom - top + 1;
  if (bw < radius * 0.72 || bh < radius * 0.72 || bw > radius * 2.25 || bh > radius * 2.25) return null;
  return { x: (left + right) / 2, y: (top + bottom) / 2, size: Math.max(bw, bh) };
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
    const isDark = mx < 92;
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
  if (f(white) > 0.3 && f(red) > 0.12 && f(red) < 0.44) return '유튜브';
  if (f(yellow) > 0.5 && f(dark) > 0.035) {
    return darkTop / Math.max(1, dark) > 0.52 || f(darkBottom) > 0.02 ? 'KB국민은행' : 'KB Pay';
  }
  if (f(green) > 0.44 && f(white) > 0.018 && f(white) < 0.42) {
    return f(white) > 0.12 || f(whiteTop) > 0.055 || f(whiteCenter) > 0.17 ? '메시지' : '전화';
  }
  if (f(lightGray) > 0.52 && f(darkCenter) < 0.035 && f(green) < 0.08 && f(yellow) < 0.08 && f(red) < 0.08) return '연락처';
  if (f(cyanBlue) > 0.5 && f(white) < 0.08) return 'mPOP';
  return '';
}

function correctedFolderCrop(img, W, it) {
  const k = img.width / W;
  const winCss = 27;
  const win = Math.max(48, Math.round(winCss * k));
  const probe = document.createElement('canvas');
  probe.width = probe.height = win;
  const pg = probe.getContext('2d', { willReadFrequently: true });
  pg.imageSmoothingQuality = 'high';
  pg.drawImage(img, it.x * img.width - win / 2, it.y * img.height - win / 2, win, win, 0, 0, win, win);
  const data = pg.getImageData(0, 0, win, win).data;
  const bounds = findIconBounds(data, win, win, win / 2, win / 2, win * 0.36);
  const centerX = bounds ? bounds.x : win / 2;
  const centerY = bounds ? bounds.y : win / 2;
  // 경계 안쪽으로 아주 조금만 줄여 회색 띠가 남지 않게 한다.
  const size = bounds ? bounds.size * 0.985 : Math.min(Math.max(it.size || 16, 14), 16) * k;
  const c = document.createElement('canvas'); c.width = c.height = 120;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(probe, centerX - size / 2, centerY - size / 2, size, size, 0, 0, 120, 120);
  return c;
}

export async function identifyFolderIcon(src, W, it) {
  const img = await loadImage(src);
  const c = correctedFolderCrop(img, W, it);
  const data = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 120, 120).data;
  return { src: c.toDataURL('image/png'), name: classifyIconPixels(data, 120, 120) };
}

// 아이콘 확대 그림 (말풍선에 보여 주기). it.x·it.y는 화면 비율, it.size는 CSS 점
export async function iconPreview(src, W, it, opts = {}) {
  const img = await loadImage(src);
  const k = img.width / W;
  if (opts.tight) return correctedFolderCrop(img, W, it).toDataURL('image/png');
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
