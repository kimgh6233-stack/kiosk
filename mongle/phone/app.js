// 몽글이 폰 버전: 화면 안에서 돌아다니고, 말을 알아듣고, 앱을 열어 줌
import { parseLocal, appUrl, searchUrl, kakaoShortcutUrl, APP_NAMES } from './commands.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const pet = $('#pet');
const hop = $('#hop');
const flip = $('#flip');
const bubble = $('#bubble');
const bubbleText = $('#bubble-text');
const bubbleActions = $('#bubble-actions');
const form = $('#ask');
const input = $('#ask-input');
const micBtn = $('#mic');
const sheet = $('#settings');

hop.innerHTML = window.MONGLE_SVG;
const svg = hop.querySelector('svg');

// ---------- 설정 (이 폰에만 저장) ----------
const store = {
  get key() { return localStorage.getItem('mongle.key') || ''; },
  set key(v) { v ? localStorage.setItem('mongle.key', v) : localStorage.removeItem('mongle.key'); },
  get voice() { return localStorage.getItem('mongle.voice') !== 'off'; },
  set voice(v) { localStorage.setItem('mongle.voice', v ? 'on' : 'off'); },
  get shortcut() { return localStorage.getItem('mongle.shortcut') === 'on'; },
  set shortcut(v) { localStorage.setItem('mongle.shortcut', v ? 'on' : 'off'); },
  get icons() { try { return JSON.parse(localStorage.getItem('mongle.icons') || '{}'); } catch { return {}; } },
  set icons(v) { localStorage.setItem('mongle.icons', JSON.stringify(v)); },
  get shot() { return localStorage.getItem('mongle.shot') || ''; },
  set shot(v) { v ? localStorage.setItem('mongle.shot', v) : localStorage.removeItem('mongle.shot'); },
};

// ---------- 표정 ----------
let faceTimer = null;
function setFace(name, holdMs = 0) {
  svg.setAttribute('class', 'mongle face-' + name);
  clearTimeout(faceTimer);
  if (holdMs) faceTimer = setTimeout(() => setFace('idle'), holdMs);
}
setInterval(() => {
  if (!svg.classList.contains('face-idle')) return;
  svg.classList.add('blink');
  setTimeout(() => svg.classList.remove('blink'), 130);
}, 3600);

// ---------- 말풍선 ----------
let bubbleTimer = null;
function say(text, { ms = 0, actions = [], speak = true } = {}) {
  bubbleText.textContent = text;
  bubbleActions.innerHTML = '';
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    if (a.primary) b.className = 'primary';
    b.addEventListener('click', a.run);
    bubbleActions.appendChild(b);
  }
  bubble.classList.add('show');
  clearTimeout(bubbleTimer);
  if (ms) bubbleTimer = setTimeout(hideBubble, ms);
  if (speak) talk(text);
}
function hideBubble() { bubble.classList.remove('show'); }

// ---------- 음성 출력 ----------
let koVoice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith('ko'));
  koVoice = vs.find((v) => /yuna|유나/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
function talk(text) {
  if (!store.voice || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, ''));
  u.lang = 'ko-KR';
  if (koVoice) u.voice = koVoice;
  u.rate = 1.02;
  speechSynthesis.speak(u);
}

// ---------- 돌아다니기 ----------
let W = 132, H = 122;
const st = { x: 0, y: 0, tx: 0, ty: 0, mode: 'rest', until: 0, phase: 0, busy: false, jump: null, bonk: 0 };
function area() {
  const r = stage.getBoundingClientRect();
  return { minX: 10, maxX: r.width - W - 10, minY: r.height * (screenMode() ? 0.12 : 0.42), maxY: r.height - H - 12 };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function pickTarget() {
  const a = area();
  st.tx = a.minX + Math.random() * (a.maxX - a.minX);
  st.ty = a.minY + Math.random() * (a.maxY - a.minY);
  flip.classList.toggle('left', st.tx < st.x);
}
const LINES = ['몽글', '산책 중', '불러 주세요', '몽글몽글'];
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let lift = 0, sx = 1, sy = 1;
  if (st.jump) {
    // 포물선 점프
    const j = st.jump, p = Math.min(1, (now - j.t0) / j.dur), e = 1 - Math.pow(1 - p, 2);
    st.x = j.fx + (j.tx - j.fx) * e; st.y = j.fy + (j.ty - j.fy) * e;
    lift = Math.sin(Math.PI * p) * j.h;
    if (p < 0.15) { sx = 0.94; sy = 1.06; }
    if (p >= 1) { st.jump = null; sx = 1.08; sy = 0.9; j.done(); }
  } else if (now < st.bonk) {
    // 아이콘을 툭 치는 순간
    lift = -8; sx = 1.12; sy = 0.82;
  } else if (st.mode === 'walk' && !st.busy) {
    const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
    if (d < 2) {
      st.mode = 'rest'; st.until = now + 2500 + Math.random() * 4000;
      pet.classList.remove('walking');
      if (Math.random() < 0.3 && !bubble.classList.contains('show')) {
        say(LINES[Math.floor(Math.random() * LINES.length)], { ms: 2000, speak: false });
      }
    } else {
      const step = Math.min(d, 46 * dt);
      st.x += dx / d * step; st.y += dy / d * step;
      st.phase = (st.phase + dt * 1000 / 460) % 1;
      lift = Math.sin(Math.PI * st.phase) * 10;
      if (st.phase < 0.1 || st.phase > 0.92) { sx = 1.05; sy = 0.94; }
    }
  } else if (st.mode === 'rest' && !st.busy && now > st.until) {
    pickTarget(); st.mode = 'walk'; pet.classList.add('walking');
  }
  hop.style.transform = `translateY(${-lift}px) scale(${sx}, ${sy})`;
  pet.style.transform = `translate(${st.x}px, ${st.y}px)`;
  placeBubble();
  requestAnimationFrame(tick);
}
function placeBubble() {
  const r = stage.getBoundingClientRect();
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  const cx = st.x + W / 2;
  const left = clamp(cx - bw / 2, 12, r.width - bw - 12);
  const below = st.y - bh - 8 < 12;          // 위쪽 자리가 모자라면 몽글이 아래로
  const top = below ? st.y + H + 10 : st.y - bh - 8;
  bubble.classList.toggle('below', below);
  bubble.style.left = left + 'px';
  bubble.style.top = top + 'px';
  bubble.style.setProperty('--tail-x', clamp(cx - left, 20, bw - 20) + 'px');
}
function startPet() {
  const a = area();
  st.x = (a.minX + a.maxX) / 2; st.y = a.maxY;
  st.until = performance.now() + 1500;
  requestAnimationFrame(tick);
}

// ---------- 음성 인식 ----------
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
let listening = false;
function listen() {
  primeSpeech();
  if (!Rec) {
    say('이 화면에서는 바로 듣기가 안 돼요. 아래 입력칸의 키보드 마이크로 말해 주세요.', { ms: 4000 });
    input.focus();
    return;
  }
  if (listening) { rec.stop(); return; }
  rec = new Rec();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  rec.onstart = () => {
    listening = true; st.busy = true; micBtn.classList.add('on');
    setFace('listen'); say('듣고 있어요', { speak: false });
  };
  rec.onresult = (e) => {
    let t = '';
    for (const r of e.results) { t += r[0].transcript; if (r.isFinal) finalText = t; }
    bubbleText.textContent = t || '듣고 있어요';
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      say('마이크 권한이 꺼져 있어요. 설정에서 허용하거나 키보드 마이크를 써 주세요.', { ms: 4500 });
    }
  };
  rec.onend = () => {
    listening = false; micBtn.classList.remove('on');
    const t = (finalText || bubbleText.textContent).trim();
    if (t && t !== '듣고 있어요') handle(t);
    else { st.busy = false; setFace('idle'); hideBubble(); }
  };
  rec.start();
}
// iOS는 첫 소리를 손가락 터치 안에서 내야 이후에도 소리가 남
let primed = false;
function primeSpeech() {
  if (primed || !('speechSynthesis' in window)) return;
  primed = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}

// ---------- 명령 처리 ----------
const history = [];
let editing = null; // 카톡 문장 고치는 중이면 {recipient}

async function handle(text) {
  st.busy = true;
  if (editing) {
    const r = editing.recipient; editing = null;
    confirmKakao(r, text);
    return;
  }
  const local = parseLocal(text);
  if (local) { run(local, null); return; }

  if (!store.key) {
    setFace('think', 2500);
    say('대화는 설정에서 API 키를 넣으면 할 수 있어요. 앱 열기·검색·카톡은 지금도 돼요.', { ms: 5000 });
    st.busy = false;
    return;
  }
  setFace('think');
  say('생각 중', { speak: false });
  try {
    const { askClaude } = await import('./brain.js');
    history.push({ role: 'user', content: text });
    const out = await askClaude(store.key, history.slice(-8));
    // 카톡 문장은 대화 기록에 남기지 않음
    history.push({ role: 'assistant', content: out.action === 'kakao_message' ? '(카카오톡 보내기 확인을 띄움)' : out.reply });
    run(out, out.reply);
  } catch (err) {
    history.pop();
    const brain = await import('./brain.js').catch(() => null);
    let msg = '지금은 대답이 어려워요. 잠시 뒤에 다시 불러 주세요.';
    if (brain && brain.isAuthError(err)) msg = 'API 키가 맞지 않아요. 설정에서 다시 넣어 주세요.';
    else if (brain && brain.isRateLimit(err)) msg = '요청이 많아 잠깐 쉬어야 해요. 조금 뒤에 불러 주세요.';
    else if (brain && brain.isConnectionError(err)) msg = '인터넷 연결을 확인해 주세요.';
    setFace('sad', 3000);
    say(msg, { ms: 5000 });
    st.busy = false;
  }
}

function go(url) { window.location.href = url; }

function run(cmd, reply) {
  const done = () => { st.busy = false; };
  switch (cmd.action) {
    case 'open_app': {
      const name = APP_NAMES[cmd.app] || '앱';
      if (reply) say(reply, { ms: 3000 });
      openWithJump(cmd.app, appUrl(cmd.app), `${name} 열기`).then(done);
      break;
    }
    case 'web_search': {
      const app = cmd.app || 'safari';
      const url = searchUrl(app, cmd.query);
      say(reply || `'${cmd.query}' 검색할게요`, { ms: 3000 });
      openWithJump(app, url, '검색 결과 열기').then(done);
      break;
    }
    case 'kakao_message':
      if (cmd.recipient && cmd.message) confirmKakao(cmd.recipient, cmd.message);
      else { setFace('think', 2500); say(reply || '누구에게 뭐라고 보낼지 다시 말해 주세요.', { ms: 5000 }); done(); }
      break;
    default:
      setFace(cmd.face || 'happy', 2600);
      say(reply || '몽글', { ms: Math.max(3500, (reply || '').length * 160) });
      done();
  }
}

// ---------- 아이콘으로 점프해서 툭 치기 ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function jumpTo(x, y, h = 70, dur = 520) {
  return new Promise((done) => {
    flip.classList.toggle('left', x < st.x);
    st.jump = { fx: st.x, fy: st.y, tx: x, ty: y, h, dur, t0: performance.now(), done };
  });
}

// 등록한 아이콘 위치(화면 비율) → 화면 좌표
function iconPoint(app) {
  const p = screenMode() && store.icons[app];
  if (!p) return null;
  return { x: p.x * innerWidth, y: p.y * innerHeight };
}

function ripple(x, y) {
  const r = document.createElement('span');
  r.className = 'tap-ripple';
  r.style.left = x + 'px'; r.style.top = y + 'px';
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 500);
}

// 앱 아이콘 위로 점프 → "이거?" → 툭 → 앱 열기
async function openWithJump(app, url, label) {
  st.busy = true;
  pet.classList.remove('walking');
  const pt = iconPoint(app);
  if (pt) {
    await jumpTo(pt.x - W / 2, Math.max(safeTop() + 2, pt.y - H - 22));
    setFace('surprised');
    say('이거?', { speak: false });
    talk('이거?');
    await wait(650);
    st.bonk = performance.now() + 140;
    ripple(pt.x, pt.y);
    if (navigator.vibrate) navigator.vibrate(15);
    await wait(160);
  }
  setFace('happy', 2000);
  say(pt ? '열게요' : `${APP_NAMES[app] || '앱'}을 열게요`, { ms: 5000, speak: false,
    actions: [{ label, primary: true, run: () => go(url) }] });
  await wait(pt ? 150 : 700);
  go(url);
}

// 전송 전 반드시 확인
function confirmKakao(recipient, message) {
  st.busy = true;
  setFace('listen');
  say(`${recipient}에게 이렇게 보낼까요?\n“${message}”`, {
    actions: [
      { label: '보내기', primary: true, run: () => sendKakao(recipient, message) },
      { label: '고치기', run: () => { editing = { recipient }; input.value = message; input.focus(); say('고칠 문장을 말하거나 입력해 주세요', { speak: false }); } },
      { label: '취소', run: () => { setFace('idle'); say('보내지 않았어요', { ms: 2000 }); st.busy = false; } },
    ],
  });
}

async function sendKakao(recipient, message) {
  st.busy = false;
  if (store.shortcut) {
    // 단축어가 대화방을 찾고 보내기 전에 한 번 더 보여 줌
    say('단축어로 넘길게요. 마지막 화면에서 한 번 더 확인해 주세요.', { ms: 4000 });
    go(kakaoShortcutUrl(recipient, message));
    return;
  }
  let copied = false;
  try { await navigator.clipboard.writeText(message); copied = true; } catch { /* 복사 실패 시 안내만 */ }
  const msg = copied
    ? `문장을 복사했어요. ${recipient} 대화방을 열고 붙여넣어 주세요.`
    : `${recipient} 대화방을 열고 입력해 주세요.`;
  talk(msg);
  await openWithJump('kakaotalk', 'kakaotalk://', '카카오톡 열기');
  say(msg, { ms: 6000, speak: false });
  st.busy = false;
}

// ---------- 입력 ----------
pet.addEventListener('click', () => { if (!listening) { setFace('surprised', 400); } listen(); });
micBtn.addEventListener('click', listen);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  primeSpeech();
  const t = input.value.trim();
  if (!t) return;
  input.value = '';
  input.blur();
  handle(t);
});

// ---------- 설정 ----------
const keyInput = $('#key');
$('#open-settings').addEventListener('click', () => {
  keyInput.value = store.key ? '••••••••' + store.key.slice(-4) : '';
  $('#voice').checked = store.voice;
  $('#shortcut').checked = store.shortcut;
  sheet.classList.add('open');
});
$('#close-settings').addEventListener('click', () => sheet.classList.remove('open'));
$('#save-key').addEventListener('click', () => {
  const v = keyInput.value.trim();
  if (v && !v.startsWith('••')) store.key = v;
  keyInput.value = store.key ? '••••••••' + store.key.slice(-4) : '';
  $('#key-state').textContent = store.key ? '저장됨 (이 폰에만)' : '';
});
$('#clear-key').addEventListener('click', () => { store.key = ''; keyInput.value = ''; $('#key-state').textContent = '지웠어요'; });
$('#voice').addEventListener('change', (e) => { store.voice = e.target.checked; });
$('#shortcut').addEventListener('change', (e) => { store.shortcut = e.target.checked; });

// ---------- 홈 화면 사진 바탕 (투명처럼 보이기) ----------
function screenMode() { return document.body.classList.contains('screen-mode'); }

function applyScreenMode() {
  const shot = store.shot;
  document.body.classList.toggle('screen-mode', !!shot);
  document.body.style.backgroundImage = shot ? `url("${shot}")` : '';
  // 사진 모드에서는 몽글이를 아이콘 크기에 맞게 작게
  [W, H] = shot ? [88, 81] : [132, 122];
  pet.style.width = W + 'px'; pet.style.height = H + 'px';
  st.x = clamp(st.x, 4, innerWidth - W - 4); st.y = clamp(st.y, 40, innerHeight - H - 4);
  $('#shot-state').textContent = shot ? '사진 바탕 사용 중' : '';
}

function safeTop() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;padding-top:env(safe-area-inset-top);visibility:hidden';
  document.body.appendChild(probe);
  const v = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return v;
}

// 캡처 사진 불러오기: 맨 위 시간·배터리 줄은 바로 아래 색으로 덮어 지움
async function importShot(file) {
  const img = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const cut = Math.round((safeTop() + 4) * (img.height / innerHeight));
  if (cut > 0 && cut < img.height) {
    const row = g.getImageData(0, cut, img.width, 1);
    for (let y = 0; y < cut; y++) g.putImageData(row, 0, y);
  }
  for (const q of [0.82, 0.65, 0.5]) {
    try { store.shot = c.toDataURL('image/jpeg', q); return true; } catch { /* 저장 공간 부족 → 더 압축 */ }
  }
  return false;
}

// 아이콘 위치 정하기: 안내에 따라 사진 속 아이콘을 차례로 누름
const ICON_ORDER = ['kakaotalk', 'safari', 'chrome', 'youtube', 'naver'];
let picking = null;
function startPicking() {
  sheet.classList.remove('open');
  if (!screenMode()) { say('먼저 설정에서 홈 화면 사진을 골라 주세요', { ms: 3500 }); return; }
  picking = { i: 0, icons: {} };
  st.busy = true;
  document.body.classList.add('picking');
  askNextIcon();
}
function askNextIcon() {
  if (picking.i >= ICON_ORDER.length) {
    store.icons = picking.icons;
    picking = null;
    document.body.classList.remove('picking');
    st.busy = false;
    setFace('happy', 2000);
    say('다 정했어요. 이제 "카톡 열어줘"라고 말해 보세요', { ms: 4000 });
    return;
  }
  const app = ICON_ORDER[picking.i];
  setFace('listen');
  say(`${APP_NAMES[app]} 아이콘을 눌러 주세요`, {
    speak: false,
    actions: [{ label: '없어요', run: () => { picking.i += 1; askNextIcon(); } }],
  });
}
document.addEventListener('pointerdown', (e) => {
  if (picking) {
    if (e.target.closest('#bubble')) return;
    e.preventDefault();
    picking.icons[ICON_ORDER[picking.i]] = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
    ripple(e.clientX, e.clientY);
    picking.i += 1;
    askNextIcon();
    return;
  }
  // 사진 속 아이콘을 직접 누르면 몽글이가 가서 열어 줌
  if (!screenMode() || st.busy || e.target.closest('#pet, #bubble, button, input, #settings')) return;
  const icons = store.icons;
  for (const app of Object.keys(icons)) {
    const dx = icons[app].x * innerWidth - e.clientX, dy = icons[app].y * innerHeight - e.clientY;
    if (Math.hypot(dx, dy) < 34) { primeSpeech(); openWithJump(app, appUrl(app), `${APP_NAMES[app]} 열기`); return; }
  }
}, { capture: true });

$('#shot-file').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  $('#shot-state').textContent = '불러오는 중';
  const ok = await importShot(f).catch(() => false);
  applyScreenMode();
  if (!ok) { $('#shot-state').textContent = '사진이 너무 커서 저장하지 못했어요'; return; }
  startPicking();
});
$('#pick-icons').addEventListener('click', startPicking);
$('#shot-off').addEventListener('click', () => { store.shot = ''; store.icons = {}; applyScreenMode(); });

// 사진 모드에서 듣기가 안 되면 입력칸을 잠깐 꺼냄
input.addEventListener('focus', () => document.body.classList.add('typing'));
input.addEventListener('blur', () => setTimeout(() => document.body.classList.remove('typing'), 150));

startPet();
applyScreenMode();

// 시리 단축어가 주소에 붙여 보낸 명령 실행 (예: ?cmd=카톡 열어줘)
const startCmd = new URLSearchParams(location.search).get('cmd');
if (startCmd) {
  window.history.replaceState(null, '', location.pathname);   // 새로고침해도 다시 실행되지 않게
  setTimeout(() => { say(`“${startCmd}”`, { speak: false }); }, 300);
  setTimeout(() => handle(startCmd.slice(0, 200)), 1100);
} else {
  setTimeout(() => say('몽글이를 누르고 말해 주세요', { ms: 3500, speak: false }), 600);
}
