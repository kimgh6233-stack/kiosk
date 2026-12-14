// 몽글이 폰 버전: 화면 안에서 돌아다니고, 말을 알아듣고, 앱을 열어 줌
import { isWake, parseLocal, appUrl, appFallback, busUrl, searchUrl, kakaoShortcutUrl, APP_NAMES, ICON_ORDER } from './commands.js?v=3';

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

// faces/ 폴더에 구름이 표정 그림(PNG 6개)이 있으면 그림으로 바꿔 씀. 없으면 위 SVG 그대로
const FACES = ['idle', 'listen', 'think', 'happy', 'sad', 'surprised'];
let faceImg = null;
(() => {
  const probe = new Image();
  probe.onload = () => {
    FACES.forEach((f) => { new Image().src = `faces/${f}.png`; });   // 미리 받아 두기
    faceImg = document.createElement('img');
    faceImg.className = 'mongle-img';
    faceImg.alt = '';
    faceImg.src = 'faces/idle.png';
    svg.style.display = 'none';
    hop.appendChild(faceImg);
  };
  probe.src = 'faces/idle.png';
})();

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
  get iconSkip() { try { return JSON.parse(localStorage.getItem('mongle.iconSkip') || '[]'); } catch { return []; } },
  set iconSkip(v) { localStorage.setItem('mongle.iconSkip', JSON.stringify(v)); },
};

// ---------- 표정 ----------
let faceTimer = null;
function setFace(name, holdMs = 0) {
  svg.setAttribute('class', 'mongle hood face-' + name);
  if (faceImg) faceImg.src = `faces/${name}.png`;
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
let W = 110, H = 182;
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
  // 아이콘 묻는 중: 아래 독 바로 위 가운데에 두어 아이콘을 덜 가림 (말풍선 위를 눌러도 아래 아이콘이 눌림)
  if (picking) {
    bubble.classList.add('fixed');
    bubble.style.left = Math.round((r.width - bw) / 2) + 'px';
    bubble.style.top = Math.round(r.height - bh - 132) + 'px';
    return;
  }
  bubble.classList.remove('fixed');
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
function listen(auto = false) {
  if (!auto) primeSpeech();
  if (!Rec) {
    say('이 화면에서는 바로 듣기가 안 돼요. 아래 입력칸의 키보드 마이크로 말해 주세요.', { ms: 4000 });
    input.focus();
    return;
  }
  if (listening) { rec.stop(); return; }
  if (pending) clearPending();
  rec = new Rec();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  rec.onstart = () => {
    listening = true; st.busy = true; micBtn.classList.add('on');
    setFace('listen'); say('듣고 있어요', { speak: false });
  };
  let wakeTimer = null;
  rec.onresult = (e) => {
    let t = '';
    for (const r of e.results) { t += r[0].transcript; if (r.isFinal) finalText = t; }
    bubbleText.textContent = t || '듣고 있어요';
    // "몽글아"만 들리고 잠깐 조용하면 말이 끝나기를 기다리지 않고 바로 대답
    clearTimeout(wakeTimer);
    if (isWake(t)) wakeTimer = setTimeout(() => { finalText = t; rec.stop(); }, 700);
  };
  rec.onerror = (e) => {
    if (auto) { say('몽글이를 누르고 말해 주세요', { ms: 3500, speak: false }); return; }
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
  try { rec.start(); } catch { listening = false; st.busy = false; setFace('idle'); }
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
    say('앱 이름을 말해 주세요. 아이콘을 눌러 달라고 할게요.', { ms: 4500 });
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

// 앱을 열기 전 자리를 기억해 두고, 돌아오면 같은 자리에서 "여기 있어요"
function go(url, fallback = '') {
  try { sessionStorage.setItem('mongle.pos', JSON.stringify({ x: st.x, y: st.y, t: Date.now() })); } catch { /* 저장 실패 무시 */ }
  leftAt = Date.now();
  window.location.href = url;
  // 앱이 깔려 있지 않아 바로가기 주소가 안 열리면 웹 주소로
  if (fallback && !/^https?:/.test(url)) {
    setTimeout(() => { if (!document.hidden) window.location.href = fallback; }, 1600);
  }
}
let leftAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !leftAt || Date.now() - leftAt < 1500) return;
  leftAt = 0;
  setFace('happy', 1800);
  say('여기 있어요.', { ms: 2500 });
});

function run(cmd, reply) {
  const done = () => { st.busy = false; };
  switch (cmd.action) {
    case 'open_app': {
      const name = APP_NAMES[cmd.app] || cmd.name || '앱';
      askTap({ app: cmd.app, name, url: appUrl(cmd.app), fallback: appFallback(cmd.app), label: `${name} 열기` });
      break;
    }
    case 'web_search': {
      const app = cmd.app || 'safari';
      const url = searchUrl(app, cmd.query);
      askTap({ app, url, label: '검색 결과 열기', lead: `'${cmd.query}' 검색할게요.` });
      break;
    }
    case 'wake':
      // 이름만 부르면 대답하고 다시 듣기
      setFace('listen');
      say('네! 뭘 하고 싶으세요?');
      st.busy = false;
      setTimeout(() => { if (!listening && !pending) listen(true); }, 1700);
      break;
    case 'bus':
      // 실시간 도착은 위치 허용 + 버스 정보 열쇠가 있어야 함. 지금은 네이버 지도에서 그 버스를 열어 줌
      setFace('think', 1500);
      askTap({ app: null, url: busUrl(cmd.no), label: '네이버 지도 열기',
        lead: `${cmd.no}번 도착은 아직 바로 알 수 없어요.\n네이버 지도에서 찾아볼게요.`,
        ask: '아래 버튼을 눌러 주세요.' });
      break;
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
  return { x: p.x * innerWidth, y: p.y * shotH() };
}

function ripple(x, y) {
  const r = document.createElement('span');
  r.className = 'tap-ripple';
  r.style.left = x + 'px'; r.style.top = y + 'px';
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 500);
}

// 앱 이름을 말하면: 아이콘 자리로 점프 → "카카오톡 눌러 주세요." → 사용자가 직접 누르면 열기
// 8초 안에 안 누르면 확인이 풀림 (한참 뒤에 화면을 눌러 갑자기 앱이 열리지 않게)
const TAP_MS = 8000;
let pending = null;   // { app, url, fallback, pt, name, timer }

function clearPending() {
  if (!pending) return;
  clearTimeout(pending.timer);
  pending = null;
  document.body.classList.remove('wait-tap');
}

async function askTap({ app, name = '', url, fallback = '', label, lead = '', ask = '' }) {
  clearPending();
  st.busy = true;
  pet.classList.remove('walking');
  name = name || (app && APP_NAMES[app]) || '';
  const pt = app ? iconPoint(app) : null;
  // 아이콘 자리도 모르고 여는 방법도 없으면: 눌러 달라고만 함
  if (!pt && !url) {
    setFace('happy', 2500);
    say(`${name} 아이콘을 눌러 주세요.`, { ms: 4000 });
    st.busy = false;
    return;
  }
  const line = ask || (pt ? `${name} 눌러 주세요.` : `${name ? name + ' 열기 ' : ''}버튼을 눌러 주세요.`);
  const text = lead ? `${lead}\n${line}` : line;
  if (pt) {
    // 아이콘 위에 서고, 위쪽 자리가 모자라면(맨 윗줄 아이콘) 아이콘 옆에 서서 가리지 않게
    let x = pt.x - W / 2, y = pt.y - H - 36;
    if (y < safeTop() + 2) {
      y = pt.y + 34 - H;
      x = pt.x + 38 + W <= innerWidth - 4 ? pt.x + 38 : pt.x - 38 - W;
    }
    await jumpTo(x, y);
    if (navigator.vibrate) navigator.vibrate(12);
  }
  setFace('happy');
  pending = { app, url, fallback, pt, name, timer: setTimeout(expirePending, TAP_MS) };
  document.body.classList.toggle('wait-tap', !!pt);
  // 아이콘 자리가 없으면(사진 바탕을 안 쓰면) 말풍선 버튼으로 누름
  // 아이콘 자리가 있으면 말만 (말풍선이 다른 아이콘을 덜 가리게), 없으면 버튼으로
  say(text, { actions: pt ? [] : [{ label, primary: true, run: () => openPending() }, { label: '취소', run: () => cancelPending() }] });
}

function openPending() {
  if (!pending) return;
  const { url, fallback, pt } = pending;
  clearPending();
  if (pt) { st.bonk = performance.now() + 140; ripple(pt.x, pt.y); }
  setFace('happy', 1800);
  hideBubble();
  st.busy = false;
  if (url) go(url, fallback);
}
function cancelPending() {
  clearPending();
  setFace('idle');
  say('알겠어요', { ms: 1800, speak: false });
  st.busy = false;
}
function expirePending() {
  if (!pending) return;
  clearPending();
  setFace('idle');
  say('확인이 풀렸어요. 다시 불러 주세요.', { ms: 3000, speak: false });
  st.busy = false;
}

// 사진 바탕이 깔린 화면 높이 (상태 표시줄·홈 막대 자리 포함)
function shotH() { return screenMode() ? $('#shot').getBoundingClientRect().height || innerHeight : innerHeight; }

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
  askTap({ app: 'kakaotalk', url: 'kakaotalk://', label: '카카오톡 열기', lead: msg });
}

// ---------- 입력 ----------
pet.addEventListener('click', () => { if (pending) return; if (!listening) { setFace('surprised', 400); } listen(); });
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
  fitShot();
  $('#shot').style.backgroundImage = shot ? `url("${shot}")` : '';
  // 사진 모드에서는 몽글이를 아이콘 크기에 맞게 작게
  [W, H] = shot ? [64, 106] : [110, 182];
  pet.style.width = W + 'px'; pet.style.height = H + 'px';
  st.x = clamp(st.x, 4, innerWidth - W - 4); st.y = clamp(st.y, 40, innerHeight - H - 4);
  $('#shot-state').textContent = shot ? '사진 바탕 사용 중' : '';
}

// 사진을 폰 화면 전체 크기에 맞춤: 웹앱 화면이 홈 막대 자리를 빼고 계산돼도 독까지 다 보이게
function fitShot() {
  const el = $('#shot');
  const full = Math.abs(screen.width - innerWidth) < 2 ? Math.max(innerHeight, screen.height) : innerHeight;
  el.style.height = full + 'px';
}
addEventListener('resize', fitShot);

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
  // 맨 위 옛 시간·배터리 줄은 검게 지움 → 실제 시간·배터리가 검은 바탕 위에 보임
  const cut = Math.round((safeTop() + 6) * (img.height / shotH()));
  if (cut > 0 && cut < img.height) { g.fillStyle = '#000'; g.fillRect(0, 0, img.width, cut); }
  for (const q of [0.82, 0.65, 0.5]) {
    try { store.shot = c.toDataURL('image/jpeg', q); return true; } catch { /* 저장 공간 부족 → 더 압축 */ }
  }
  return false;
}

// 아이콘 기억하기: 사진을 처음 고르면 바탕화면 앱을 한 번씩 물어봄 → 누른 아이콘 그림과 이름을 함께 기억
// 사진을 바꾸면 기억한 아이콘 그림을 새 사진에서 찾아 자리를 옮기고, 못 찾은 것만 다시 물어봄
const TPL = 12;        // 아이콘 그림을 12×12 흑백으로 줄여 기억
const ICON_PX = 56;    // 화면에서 아이콘 한 칸 크기(대략)
let shotPix = null;    // 현재 사진을 화면 크기로 줄인 흑백 { w, h, d }

async function loadShotPix() {
  shotPix = null;
  if (!store.shot) return;
  const img = new Image();
  img.src = store.shot;
  await img.decode().catch(() => {});
  const draw = (w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  };
  // 거칠게(아이콘 한 칸 = 12점, 흑백) + 화면 크기 그대로(색 포함) 두 벌
  const w = Math.round(innerWidth / (ICON_PX / TPL)), h = Math.round(shotH() / (ICON_PX / TPL));
  const rgba = draw(w, h), d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11;
  const FW = Math.round(innerWidth), FH = Math.round(shotH());
  shotPix = { w, h, d, FW, FH, full: draw(FW, FH) };
}
const unit = (arr) => {
  let m = 0; for (const v of arr) m += v; m /= arr.length;
  let n = 0; for (let i = 0; i < arr.length; i++) { arr[i] -= m; n += arr[i] * arr[i]; }
  n = Math.sqrt(n) || 1;
  return arr.map((v) => Math.round((v / n) * 1000) / 1000);
};
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
// 아이콘 그림 기억: 거친 흑백 12×12 + 색 있는 16×16(3점 간격)
function grabTpl(cx, cy) {
  if (!shotPix) return null;
  const k = ICON_PX / TPL;
  const c = patch(Math.round(cx / k - TPL / 2), Math.round(cy / k - TPL / 2));
  const f = finePatch(Math.round(cx), Math.round(cy));
  return c && f ? { c, f } : null;
}
function patch(x0, y0) {
  const { w, h, d } = shotPix, out = new Array(TPL * TPL);
  if (x0 < 0 || y0 < 0 || x0 + TPL > w || y0 + TPL > h) return null;
  for (let y = 0; y < TPL; y++) for (let x = 0; x < TPL; x++) out[y * TPL + x] = d[(y0 + y) * w + x0 + x];
  return unit(out);
}
function finePatch(cx, cy) {
  const { FW, FH, full } = shotPix, out = [];
  for (let y = -22; y <= 23; y += 3) for (let x = -22; x <= 23; x += 3) {
    const px = cx + x, py = cy + y;
    if (px < 0 || py < 0 || px >= FW || py >= FH) return null;
    const i = (py * FW + px) * 4;
    out.push(full[i], full[i + 1], full[i + 2]);
  }
  return unit(out);
}
// 새 사진에서 같은 아이콘 찾기: 거칠게 후보 8곳 → 그 주변을 1점씩 색까지 비교, 닮은 정도 0.8 이상만
function findTpl(tpl) {
  if (!tpl || !tpl.c || !tpl.f) return null;
  const { w, h } = shotPix, k = ICON_PX / TPL;
  if (!shotPix.all) {   // 모든 자리 그림을 한 번만 만들어 둠
    shotPix.all = [];
    for (let y = 0; y + TPL <= h; y++) for (let x = 0; x + TPL <= w; x++) shotPix.all.push([x, y, patch(x, y)]);
  }
  const cands = shotPix.all.map(([x, y, p]) => [dot(p, tpl.c), x, y]).sort((a, b) => b[0] - a[0]);
  const picked = [];
  for (const c of cands) {
    if (picked.length >= 8) break;
    if (picked.every((q) => Math.abs(q[1] - c[1]) > 2 || Math.abs(q[2] - c[2]) > 2)) picked.push(c);
  }
  let best = -1, bx = 0, by = 0;
  for (const [, x, y] of picked) {
    const cx0 = Math.round((x + TPL / 2) * k), cy0 = Math.round((y + TPL / 2) * k);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const f = finePatch(cx0 + dx, cy0 + dy); if (!f) continue;
      const sc = dot(f, tpl.f);
      if (sc > best) { best = sc; bx = cx0 + dx; by = cy0 + dy; }
    }
  }
  if (best < 0.8) return null;
  return { x: bx / innerWidth, y: by / shotH() };
}

let picking = null;
async function startPicking({ all = false } = {}) {
  sheet.classList.remove('open');
  if (!screenMode()) { say('먼저 설정에서 홈 화면 사진을 골라 주세요', { ms: 3500 }); return; }
  await loadShotPix();
  const icons = all ? {} : { ...store.icons };
  // 기억한 아이콘 그림으로 새 사진에서 자리 다시 찾기
  let moved = 0;
  if (!all && shotPix) {
    for (const id of Object.keys(icons)) {
      const ic = icons[id];
      if (!ic.tpl) continue;
      const f = findTpl(ic.tpl);
      if (f) { icons[id] = { ...ic, ...f, tpl: grabTpl(f.x * innerWidth, f.y * shotH()) || ic.tpl }; moved += 1; }
      else delete icons[id];
    }
  }
  const skipped = all ? [] : (store.iconSkip || []);
  const queue = ICON_ORDER.filter((id) => !icons[id] && !skipped.includes(id));
  picking = { queue, i: 0, icons, skipped: [...skipped] };
  if (!queue.length) { finishPicking(); return; }
  st.busy = true;
  document.body.classList.add('picking');
  if (moved) say(`아이콘 ${moved}개는 새 사진에서 찾았어요.`, { ms: 1500, speak: false });
  setTimeout(askNextIcon, moved ? 1500 : 0);
}
function finishPicking() {
  store.icons = picking.icons;
  store.iconSkip = picking.skipped;
  picking = null;
  document.body.classList.remove('picking');
  st.busy = false;
  setFace('happy', 2000);
  say('다 기억했어요. 이제 앱 이름만 말해 주세요.', { ms: 4000 });
}
function askNextIcon() {
  if (!picking) return;
  if (picking.i >= picking.queue.length) { finishPicking(); return; }
  const app = picking.queue[picking.i];
  setFace('listen');
  say(`${APP_NAMES[app]} 아이콘을 눌러 주세요\n(${picking.i + 1}/${picking.queue.length})`, {
    speak: false,
    actions: [
      { label: '없어요', run: () => { picking.skipped.push(app); picking.i += 1; askNextIcon(); } },
      { label: '그만', run: () => finishPicking() },
    ],
  });
}
document.addEventListener('pointerdown', (e) => {
  if (picking) {
    if (e.target.closest('#bubble-actions button')) return;
    e.preventDefault();
    picking.icons[picking.queue[picking.i]] = { x: e.clientX / innerWidth, y: e.clientY / shotH(), tpl: grabTpl(e.clientX, e.clientY) };
    ripple(e.clientX, e.clientY);
    picking.i += 1;
    askNextIcon();
    return;
  }
  if (e.target.closest('#bubble, #settings, #ask, .top')) return;
  // "카카오톡 눌러 주세요" 뒤: 그 아이콘 자리를 누르면 열고, 다른 곳이면 다시 안내
  if (pending && pending.pt) {
    if (Math.hypot(pending.pt.x - e.clientX, pending.pt.y - e.clientY) < 40) { e.preventDefault(); openPending(); }
    else if (!e.target.closest('#pet')) { e.preventDefault(); say(`${pending.name} 아이콘을 눌러 주세요.`); }
    return;
  }
  // 그냥 사진 속 아이콘을 누르면 바로 열기
  if (!screenMode() || st.busy || e.target.closest('#pet, button, input')) return;
  const icons = store.icons;
  for (const app of Object.keys(icons)) {
    const dx = icons[app].x * innerWidth - e.clientX, dy = icons[app].y * shotH() - e.clientY;
    if (Math.hypot(dx, dy) < 34) { ripple(e.clientX, e.clientY); setFace('happy', 1500); if (appUrl(app)) go(appUrl(app), appFallback(app)); return; }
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
$('#pick-icons').addEventListener('click', () => startPicking({ all: true }));
$('#shot-off').addEventListener('click', () => { store.shot = ''; applyScreenMode(); });

// 사진 모드에서 듣기가 안 되면 입력칸을 잠깐 꺼냄
input.addEventListener('focus', () => document.body.classList.add('typing'));
input.addEventListener('blur', () => setTimeout(() => document.body.classList.remove('typing'), 150));

startPet();
applyScreenMode();
let restored = false;
try {
  const pos = JSON.parse(sessionStorage.getItem('mongle.pos') || 'null');
  if (pos && Date.now() - pos.t < 30 * 60 * 1000) {
    const a = area();
    st.x = clamp(pos.x, a.minX, a.maxX); st.y = clamp(pos.y, 0, a.maxY);
    sessionStorage.removeItem('mongle.pos');
    restored = true;
    setTimeout(() => say('여기 있어요.', { ms: 2500 }), 500);
  }
} catch { /* 무시 */ }

// 시리 단축어가 주소에 붙여 보낸 명령 실행 (예: ?cmd=카톡 열어줘)
const startCmd = new URLSearchParams(location.search).get('cmd');
if (startCmd) {
  window.history.replaceState(null, '', location.pathname);   // 새로고침해도 다시 실행되지 않게
  setTimeout(() => { say(`“${startCmd}”`, { speak: false }); }, 300);
  setTimeout(() => handle(startCmd.slice(0, 200)), 1100);
} else if (!restored) {
  setTimeout(() => say('몽글이를 누르고 말해 주세요', { ms: 3500, speak: false }), 600);
}
