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

// W·H: 사진을 깔 화면 크기(CSS 픽셀), topCut: 위쪽 상태 표시줄 높이(CSS 픽셀)
export async function scanIcons(src, W, H, topCut, onProgress) {
  const img = await loadImage(src);
  const k = img.width / W;                       // CSS 1점당 사진 픽셀
  const scale = Math.min(1, (3 * W) / img.width); // 글자 인식은 CSS 3배 크기로
  const { canvas } = labelMask(img, scale);
  const wk = await getWorker(onProgress);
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
    if (found.some((f) => Math.hypot(f.x - x, f.y - y) < 30)) continue;
    found.push({ x, y, label: core });
  }

  // 아래 독: 이름이 없으니 자리만 찾고 이름은 물어봄
  const cols = clusterCols(found.map((f) => f.x), W);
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
    if (diff > 28) found.push({ x, y: dockY, label: '', dock: true });
  }
  return found.map((f) => ({ ...f, x: f.x / W, y: f.y / H }));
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
