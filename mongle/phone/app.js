// 동치미 폰 버전: 화면 안에서 돌아다니고, 말을 알아듣고, 앱을 열어 줌
import { isWake, isSensitiveText, callName, wakeForms, wakeCallForms, wakeBareForms, wakeRegexSource, stripWakePrefix, CHARACTERS, assignCharacter, nextCharacter, parseLocal, isNegatedCommand, formatWorldClock, formatCalendar, appUrl, appFallback, searchUrl, kakaoShortcutUrl, APP_NAMES, normName, aliasesOf, urlForName, fallbackForName, snapName, findApp, parseMemory, busStopFor, busStationUrl, busRouteUrl, busStopMapUrl, subwayUrl, TRANSIT_STATION, SUBWAY_DIRECTIONS, BLOCK_STABLE_MS, isSensitiveName, filterBlocks, createBlockTracker, planBlockPath, reachableBlockIds, chooseBubbleSpot, faceForAction, jumpEase, jumpLift, jumpSquash, landSquash, approachSpeed, restDuration, chooseAliveKind, PLACE_STAY_MS, stayKinds, planTravel, featureEnabled, formatCalcResult, formatDateTime, playResult, formatDday, pickResult, daysUntilNextWeekday, weekdayOffsetDays, DEVICE_FRAMES, deviceFrameRect, deviceSafeArea, resolveViewImage } from './commands.js?v=97';
import { FACE_3D } from './faces3d.js?v=117';

// 공통 대파 AI 모델: 루나와 은리는 같은 움직임·표정·자율 행동을 쓰고,
// 이름(은리)·등급(은결)·고유번호(000003)·목소리만 개성으로 다르다.
const VER = '115';            // 표정 그림·코드 캐시를 한꺼번에 새로 받게 하는 버전
let lastErrorToastAt = 0;
function showToast(message, ms = 4200) {
  try {
    const toast = document.querySelector('#error-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { toast.hidden = true; }, ms);
  } catch { /* 안내가 또 오류를 만들지 않게 한다 */ }
}
function recoverFromError() {
  try {
    layoutDragging = false;
    document.body.classList.remove('carrying');
    if (typeof pet !== 'undefined' && pet) pet.classList.remove('walking', 'block-tap');
    if (typeof st !== 'undefined' && st) { st.busy = false; if (st.jump && st.jump.done) st.jump.done(); st.jump = null; st.mode = 'rest'; st.act = null; st.until = performance.now() + 1200; }
    if (typeof hideDragGhost === 'function') hideDragGhost(true);
    if (typeof showRing === 'function') showRing(null);
    if (Date.now() - lastErrorToastAt > 4000) {
      lastErrorToastAt = Date.now();
      showToast('잠깐 문제가 생겼지만 계속 쓸 수 있어요. 안 되면 앱을 닫았다가 다시 열어 주세요.');
    }
  } catch { /* 오류 안내가 또 오류를 만들지 않게 한다 */ }
}
addEventListener('error', recoverFromError);
addEventListener('unhandledrejection', recoverFromError);

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const pet = $('#pet');
const hop = $('#hop');
const flip = $('#flip');
const petShadow = pet.querySelector('.shadow');
let facingLeft = false;
let faceImgActive = false;   // 45도 방향 그림을 쓰는 중인지. 방향 그림은 다시 거울로 뒤집지 않는다
function setFacing(left) {
  left = !!left;
  if (left === facingLeft) return;
  const from = facingLeft ? -1 : 1;
  const to = left ? -1 : 1;
  facingLeft = left;
  // 여덟 방향 그림(front_left_45 등)이 이미 방향을 보여 주므로, 여기에 거울 뒤집기를
  // 또 걸면 왼쪽으로 걸으면서 오른쪽을 보는 뒤로 걷기가 된다. 거울은 코드 그림일 때만 쓴다.
  flip.classList.toggle('left', left && !faceImgActive);
  if (faceImgActive) return;   // 몸 돌리기는 45도 그림 단계가 맡는다. 여기서 또 찌그러뜨리면 끊겨 보인다
  // 종이처럼 얇아지지 않게, 어깨를 돌리듯 몸통만 살짝 좁히며 방향을 바꾼다.
  if (flip.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    flip.animate([
      { transform: `scaleX(${from}) rotate(0deg) skewY(0deg)` },
      { transform: `scaleX(${from * 0.6}) rotate(${from * -5}deg) skewY(${from * 4}deg)`, offset: 0.45 },
      { transform: `scaleX(${to * 1.04}) rotate(${to * 2}deg) skewY(0deg)`, offset: 0.8 },
      { transform: `scaleX(${to}) rotate(0deg) skewY(0deg)` },
    ], { duration: 390, easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)' });
  }
}
const bubble = $('#bubble');
const bubbleText = $('#bubble-text');
const bubbleActions = $('#bubble-actions');
// 말풍선 안 아이콘 확대 그림 (작은 아이콘 이름 물을 때)
const bubbleImg = document.createElement('img');
bubbleImg.className = 'bubble-img'; bubbleImg.alt = ''; bubbleImg.hidden = true;
bubbleText.before(bubbleImg);
const guidePill = $('#guide-pill');
let guidePillW = 0;
function placeGuidePill(sb) {
  if (!guidePill) return;
  guidePillW = guidePill.offsetWidth || guidePillW || 150; // 글자·화면이 바뀌어도 낡은 너비로 잘리지 않게 매번 잰다
  const cx = st.x - sb.left + (st.pageOffsetX || 0) + W / 2;          // 몸 중심 바로 아래
  const top = st.y - sb.top + (st.pageOffsetY || 0) + H + 3;          // 발에 바짝 붙인다
  const x = clamp(cx, guidePillW / 2 + 8, Math.max(guidePillW / 2 + 8, sb.w - guidePillW / 2 - 8));
  const y = clamp(top, 8, Math.max(8, sb.h - 34));
  setStyle(guidePill, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`);
}
const form = $('#ask');
const input = $('#ask-input');
const micBtn = $('#mic');
const sheet = $('#settings');
const listenState = $('#listen-state');
let listenStateQuietTimer = null;
const listenStateShown = new Set();   // 꺼짐·막힘 안내는 이번 실행에서 문구마다 한 번만 크게 보여 준다
function setListenState(text, on = false) {
  if (!listenState) return;
  const blocked = /막혔|안 돼요|꺼져/.test(text);
  if (listenState.textContent !== text) listenState.textContent = text;
  if (listenState.title !== text) listenState.title = text;
  listenState.classList.toggle('on', !!on);
  listenState.classList.toggle('blocked', blocked);
  clearTimeout(listenStateQuietTimer);
  if (blocked) {
    // 같은 안내는 반복해서 크게 띄우지 않는다. 처음 한 번만 3.5초 보여 주고,
    // 그 뒤로는 작은 점으로 줄인 채 둔다(상태가 바뀌어 다른 문구가 되면 그 문구는 한 번 보여 준다).
    if (listenStateShown.has(text)) {
      listenState.classList.add('quiet');
    } else {
      listenStateShown.add(text);
      listenState.classList.remove('quiet');
      listenStateQuietTimer = setTimeout(() => listenState.classList.add('quiet'), 3500);
    }
  } else {
    listenState.classList.remove('quiet');
  }
}
// 입력창은 평소에 숨겨 두고, 키보드로 말하기를 고를 때만 꺼낸다.
// 앱을 안내할 때는 입력창과 키보드를 닫아 아래 독을 가리지 않는다.
function closeKeyboard() {
  document.body.classList.remove('typing', 'show-ask');
  try { invalidateLayoutCache(); } catch { /* 초기화 전이면 그대로 */ }   // 무대 크기가 바뀌었을 수 있다
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (input) input.blur();
  window.scrollTo(0, 0);
}
function openAsk() {
  // 아이콘 자리 안내·고르기 중에는 입력창이 아이콘을 가리면 안 된다
  if (document.body.classList.contains('wait-tap') || document.body.classList.contains('picking')) return false;
  document.body.classList.add('show-ask');
  try { invalidateLayoutCache(); } catch { /* 초기화 전이면 그대로 */ }
  // 두 번 누른 손가락 동작 안에서 바로 초점을 줘야 아이폰 키보드가 올라온다
  input.focus();
  return true;
}

hop.innerHTML = window.MONGLE_SVG;
const svg = hop.querySelector('svg');

// 3D 표정 그림 6개를 쓴다. 그림이 깨지면 위 SVG로 돌아간다
const FACE_V = '?v=' + VER;   // 예전 그림이 폰에 남아 있지 않게
const FACES = ['idle', 'listen', 'think', 'happy', 'sad', 'surprised'];
let faceImg = null;
(() => {
  const probe = new Image();
  probe.onload = () => {
    // 없는 그림 주소(undefined)를 받으러 가지 않는다. 45도 그림이 빠져 있으면 거울 대체를 쓴다.
    FACES.concat(VIEWS).forEach((f) => { if (FACE_3D[f]) { const im = new Image(); im.src = FACE_3D[f]; if (im.decode) im.decode().catch(() => {}); } });   // 방향 그림을 미리 풀어 둬야 돌 때 렉처럼 끊기지 않는다
    faceImg = document.createElement('img');
    faceImg.className = 'mongle-img';
    faceImg.alt = ''; faceImg.draggable = false; faceImg.addEventListener('contextmenu', (e) => e.preventDefault());
    faceImg.dataset.key = 'idle';
    faceImg.src = FACE_3D.idle;
    // 그림 하나가 깨져도 전체를 버리지 않는다: 그 그림만 빼고 반대쪽 거울·기본 그림으로 바꾼다.
    // 기본 그림까지 깨졌을 때만 코드 그림(SVG)으로 돌아간다.
    faceImg.onerror = () => {
      const brokenKey = faceImg && faceImg.dataset.key;
      if (brokenKey) brokenFaceKeys.add(brokenKey);
      if (!brokenKey || brokenKey === 'idle' || !FACE_3D.idle || brokenFaceKeys.has('idle')) {
        const broken = faceImg; faceImg = null; faceImgActive = false; faceImgFailed = true;
        flip.classList.toggle('left', facingLeft);
        if (broken) broken.remove(); svg.style.display = '';
        return;
      }
      applyPetImage();
    };
    faceImgActive = true;
    flip.classList.remove('left');   // 방향 그림과 거울 뒤집기를 겹치지 않는다
    svg.style.display = 'none';
    hop.appendChild(faceImg);
    applyPetImage();
  };
  probe.src = FACE_3D.idle;
})();
let faceImgFailed = false;
const brokenFaceKeys = new Set();   // 깨진 표정·45도 그림만 따로 기억한다

// ---------- 설정 (이 폰에만 저장) ----------
// 저장 공간이 가득 차도 명령과 초기화가 멈추지 않게, 모든 저장은 실패를 삼킨다.
function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }
function safeRemove(k) { try { localStorage.removeItem(k); } catch { /* 무시 */ } }
function readJSON(k, fallback, ok) {
  try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v != null && ok(v) ? v : fallback; } catch { return fallback; }
}
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isArr = (v) => Array.isArray(v);
// 옛 버전·깨진 저장이 섞여 있어도 숫자·범위·배열·id를 읽을 때 바로잡는다.
const finNum = (v) => (typeof v === 'number' && Number.isFinite(v) ? v
  : (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : NaN));
const clampNum = (v, lo, hi, fallback) => { const n = finNum(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback; };
const cleanStr = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const cleanStrArr = (v, max = 60, len = 80) => (isArr(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.slice(0, len)))].slice(0, max) : []);
function cleanIcon(key, v) {
  if (!isObj(v)) return null;
  const x = finNum(v.x), y = finNum(v.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;   // 자리 없는 아이콘은 버린다
  const out = { ...v };
  out.name = cleanStr(v.name, 60) || cleanStr(key, 60);
  if (!out.name) return null;
  out.x = clampNum(x, 0, 1, 0); out.y = clampNum(y, 0, 1, 0);
  out.r = clampNum(v.r, 8, 90, 34);
  for (const b of ['away', 'single', 'folder', 'askedOpen', 'skipped']) out[b] = !!v[b];
  for (const s of ['homeKey', 'cell']) { if (typeof v[s] === 'string') out[s] = v[s].slice(0, 40); else delete out[s]; }
  out.tpl = typeof v.tpl === 'string' ? v.tpl : null;
  return out;
}
const cleanIcons = (o) => Object.fromEntries(Object.entries(o || {})
  .map(([k, v]) => [k, cleanIcon(k, v)]).filter(([, v]) => v));
const cleanSlots = (arr) => (isArr(arr) ? arr : []).filter(isObj)
  .map((v) => {
    const x = finNum(v.x), y = finNum(v.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { ...v, x: clampNum(x, 0, 1, 0), y: clampNum(y, 0, 1, 0),
      r: clampNum(v.r, 8, 90, 34), size: clampNum(v.size, 0, 400, 0), skipped: !!v.skipped };
  }).filter(Boolean).slice(0, 300);
const cleanFolders = (o) => (isObj(o) ? Object.fromEntries(Object.entries(o)
  .filter(([, v]) => isObj(v))
  .map(([k, v]) => [String(k).slice(0, 40), { name: cleanStr(v.name, 60), apps: cleanStrArr(v.apps, 30, 60) }])) : {});
const cleanCounts = (o) => (isObj(o) ? Object.fromEntries(Object.entries(o)
  .map(([k, v]) => [String(k).slice(0, 60), clampNum(v, 0, 100000, NaN)])
  .filter(([, v]) => Number.isFinite(v) && v > 0).slice(0, 60)) : {});
const store = {
  get key() { return localStorage.getItem('mongle.key') || ''; },
  set key(v) { v ? safeSet('mongle.key', v) : safeRemove('mongle.key'); },
  get voice() { return localStorage.getItem('mongle.voice') !== 'off'; },
  set voice(v) { safeSet('mongle.voice', v ? 'on' : 'off'); },
  get shortcut() { return localStorage.getItem('mongle.shortcut') === 'on'; },
  set shortcut(v) { safeSet('mongle.shortcut', v ? 'on' : 'off'); },
  // 앱 기억은 바탕 사진과 따로 보관한다. 사진을 바꿔도 지워지지 않게 백업본도 함께 둔다.
  get icons() {
    const main = readJSON('mongle.icons', {}, isObj);
    if (Object.keys(main).length) return cleanIcons(main);
    // 일부러 다 지운 경우(빈 객체가 저장됨)는 백업본으로 되살리지 않는다.
    try { if (localStorage.getItem('mongle.icons') === '{}') return {}; } catch { /* 무시 */ }
    return cleanIcons(readJSON('mongle.appMemory', {}, isObj));
  },
  set icons(v) {
    const text = JSON.stringify(v || {});
    try { localStorage.setItem('mongle.icons', text); } catch { showToast('저장 공간이 부족해 앱 자리를 저장하지 못했어요. 기억 지우기를 해 보세요.'); }
    try { localStorage.setItem('mongle.appMemory', text); } catch { /* 위에서 이미 안내함 */ }
  },
  get shot() { return localStorage.getItem('mongle.shot') || ''; },
  get wake() { return localStorage.getItem('mongle.wake') === 'on'; },   // 기본 꺼짐: 설정에서 이름 호출을 직접 켠 경우에만 계속 듣는다
  // 단축어로 바로 여는 앱 이름들 (주차등록처럼 바로가기 주소가 없는 앱)
  get sc() { return cleanStrArr(readJSON('mongle.sc', [], isArr), 60, 60); },
  set sc(v) { safeSet('mongle.sc', JSON.stringify(v)); },
  set wake(v) { safeSet('mongle.wake', v ? 'on' : 'off'); },
  // 사진에서 찾은 아이콘 자리들(이름 몰라도) · 건너뛴 자리들
  get slots() { return cleanSlots(readJSON('mongle.slots', [], isArr)); },
  set slots(v) { safeSet('mongle.slots', JSON.stringify(v)); },
  get skips() { return cleanSlots(readJSON('mongle.skips', [], isArr)); },
  set skips(v) { safeSet('mongle.skips', JSON.stringify(v)); },
  // 폴더 이름은 폴더 자리별로 기억한다. 폴더 안 앱 이름은 아이콘 기억에 함께 남긴다.
  get folders() { return cleanFolders(readJSON('dongchimi.folders', {}, isObj)); },
  set folders(v) { safeSet('dongchimi.folders', JSON.stringify(v || {})); },
  // 영상에서 읽어 사용자가 확인한 폴더 기억. 기기 안에만 저장한다.
  get videoFolders() { const v = readJSON('dongchimi.videoFolders', null, isObj); return v ? cleanFolders(v) : null; },
  set videoFolders(v) { v ? safeSet('dongchimi.videoFolders', JSON.stringify(v)) : safeRemove('dongchimi.videoFolders'); },
  // 영상에서 폴더가 열린 큰 화면으로 잘라 둔 선명한 아이콘 그림. 이름으로 찾는다.
  get videoIcons() {
    const o = readJSON('dongchimi.videoIcons', {}, isObj);
    return Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'string' && v.length <= 2000000));
  },
  set videoIcons(v) { try { localStorage.setItem('dongchimi.videoIcons', JSON.stringify(v || {})); } catch { showToast('저장 공간이 부족해 아이콘 그림을 저장하지 못했어요.'); } },
  set shot(v) { try { v ? localStorage.setItem('mongle.shot', v) : localStorage.removeItem('mongle.shot'); } catch { showToast('저장 공간이 부족해 홈 화면 사진을 저장하지 못했어요. 더 작은 사진을 골라 주세요.'); } },
  // 기억: [{ id, text, at }] · 마지막으로 한 말 { text, at }
  get mem() {
    const seen = new Set();
    return readJSON('mongle.mem', [], isArr).filter(isObj)
      // 옛 버전에서 잘못 쌓인 민감한 기억은 되읽기·목록에서 빼 둔다.
      .filter((x) => typeof x.text === 'string' && x.text.trim() && !isSensitiveText(x.text))
      .map((x, i) => {
        let id = typeof x.id === 'string' && x.id ? x.id.slice(0, 40) : `old-${i}`;
        while (seen.has(id)) id = `${id}-2`;   // id 겹치면 지우기가 엉키지 않게 나눈다
        seen.add(id);
        return { id, text: x.text.slice(0, 500), at: clampNum(x.at, 0, Date.now() + 86400000, 0) };
      }).slice(-40);
  },
  set mem(v) { safeSet('mongle.mem', JSON.stringify((v || []).slice(-40))); },
  get last() {
    const v = readJSON('mongle.last', null, isObj);
    return v && typeof v.text === 'string' && v.text.trim() && !isSensitiveText(v.text)
      ? { text: v.text.slice(0, 500), at: clampNum(v.at, 0, Date.now() + 86400000, 0) } : null;
  },
  set last(v) { v ? safeSet('mongle.last', JSON.stringify(v)) : safeRemove('mongle.last'); },
  // 지난번에 고른 버스 방향 (구로디지털단지역 방향이면 'guro')
  // 캐릭터 이름 기본값은 은리다. 동치미는 앱 이름이다.
  get petName() {
    const saved = localStorage.getItem('dongchimi.petName');
    if (((saved === '몽글이' || saved === '호랑이' || saved === '딸기' || !saved)) && !localStorage.getItem('dongchimi.eunriV111')) {
      safeSet('dongchimi.petName', '은리');   // v111: 은결 토끼 은리로 교체 (사용자가 직접 지은 다른 이름은 유지)
      safeSet('dongchimi.eunriV111', '1');
      return '은리';
    }
    const name = typeof saved === 'string' ? saved.trim().slice(0, 12) : '';
    return name || '은리';
  },
  set petName(v) { v ? safeSet('dongchimi.petName', v) : safeRemove('dongchimi.petName'); },
  // 생년월일은 이 기기 안에만 저장한다. 밖으로 보내지 않는다.
  get birth() {
    const v = localStorage.getItem('dongchimi.birth') || '';
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
  },
  set birth(v) { v ? safeSet('dongchimi.birth', v) : safeRemove('dongchimi.birth'); },
  // 배정받은 캐릭터 { id, freeChangeUsed }
  get character() {
    const v = readJSON('dongchimi.character', null, isObj);
    return v && typeof v.id === 'string' && v.id
      ? { id: v.id.slice(0, 40), freeChangeUsed: !!v.freeChangeUsed } : null;
  },
  set character(v) { v ? safeSet('dongchimi.character', JSON.stringify(v)) : safeRemove('dongchimi.character'); },
  // 습관 기억: 주로 쓰는 앱과 주로 말하는 말 (이 기기 안에서만)
  get habit() {
    const h = readJSON('dongchimi.habit', null, isObj);
    if (!h) return { apps: {}, phrases: {} };
    const phrases = Object.fromEntries(Object.entries(cleanCounts(h.phrases))
      .filter(([k]) => !isSensitiveText(k)));   // 민감한 말은 습관으로도 남기지 않는다
    return { apps: cleanCounts(h.apps), phrases };
  },
  set habit(v) { safeSet('dongchimi.habit', JSON.stringify(v)); },
  get busdir() {
    const v = localStorage.getItem('mongle.busdir') || '';
    return v === 'guro' || v === 'on' ? v : '';
  },
  set busdir(v) { v ? safeSet('mongle.busdir', v) : safeRemove('mongle.busdir'); },
};

// ---------- 캐릭터 이름 ----------
const petName = () => store.petName;
const petCall = () => callName(petName());
function applyPetName() {
  const label = $('#pet-name-label');
  if (label) label.textContent = petName() + ' · 은결 · 000003';
  input.placeholder = `${petName()}에게 말하기`;
  pet.setAttribute('aria-label', `${petName()} 부르기`);
  document.title = '동치미';
  setWakeState();
}

// ---------- 표정 ----------
let faceTimer = null;
let currentFace = 'idle';
let currentView = 'front';
// 여덟 방향: 45도마다 한 장. dx·dy 로 방향을 고른다.
const VIEWS = ['front', 'front_left_45', 'sideLeft', 'back_left_45', 'back', 'back_right_45', 'sideRight', 'front_right_45'];
function viewIndexFor(dx, dy) {
  // 앞모습은 화면 아래쪽(보는 사람 쪽), 뒷모습은 화면 위쪽으로 갈 때다.
  // VIEWS 순서(앞→앞왼쪽→왼쪽→뒤왼쪽→뒤→뒤오른쪽→오른쪽→앞오른쪽)에 맞춰
  // 아래쪽을 0도로 두고 왼쪽으로 도는 각도를 쓴다.
  return (Math.round(Math.atan2(-dx, dy) / (Math.PI / 4)) + 8) % 8;
}
function viewFor(dx, dy) {
  if (Math.hypot(dx, dy) < 3) return currentView;
  return VIEWS[viewIndexFor(dx, dy)];
}
function viewTurnDiff(from, to) {
  let d = (to - from + 8) % 8;
  if (d > 4) d -= 8;
  return d;
}
// 방향 전환은 언제나 45도 한 칸씩만. 앞(0)에서 옆(2)으로 바로 가지 않고 앞45(1)를 거친다.
const TURN_STEP_MS = 46;   // v113: 45도 한 칸 70ms. 앞→옆 두 칸 약 140ms, 중간 45도 그림은 그대로 거치고 답답하게 멈추지 않는다
// v114 빠른 사용자: 스크롤·터치가 연달아 오면 한동안 빠른 모드다. 회전 42ms, 뛰기 보폭·박자↑.
let fastUntil = 0, lastFastInputAt = 0, fastInputStreak = 0;
const isFastUser = () => performance.now() < fastUntil;
const turnStepMs = () => isFastUser() ? 30 : TURN_STEP_MS;
function noteFastInput(force = false) {
  const now = performance.now();
  fastInputStreak = now - lastFastInputAt < 900 ? fastInputStreak + 1 : 0;
  lastFastInputAt = now;
  if (force || fastInputStreak >= 2) fastUntil = now + 6000;
}
// v113 거리별 속도 3단계(클릭 이동 기준, 전체 거리로 정한다):
//  가까운 거리(150px 이하) 천천히 걷기=작은 깡충 / 조금 먼 거리(151~340px) 빠른 걸음=큰 깡충 /
//  너무 먼 거리(340px 초과) 뛰어가기=더 큰 깡충에 공중 시간이 길다.
// 단계마다 보폭·한 깡충 시간·공중 비율·뜀 높이·웅크림/착지 눌림(다리·몸 오르내림)·기울임·
// 귀/망토 흔들림(lag)이 함께 달라져, 그림만 빠르게 미끄러지지 않는다. 땅에 닿은 동안 위치 고정.
const GAIT_PACES = [
  { name: 'walk', stride: 52, hopDur: 340, crouch: 0.24, air: 0.42, lift: 13, squash: 0.11, stretch: 0.06, tilt: 3.5, sway: 1.0, lag: 0.016, lagMax: 3.5 },
  { name: 'fast', stride: 82, hopDur: 300, crouch: 0.20, air: 0.52, lift: 21, squash: 0.15, stretch: 0.09, tilt: 6, sway: 1.6, lag: 0.020, lagMax: 5 },
  { name: 'run', stride: 124, hopDur: 270, crouch: 0.15, air: 0.62, lift: 32, squash: 0.19, stretch: 0.13, tilt: 9, sway: 2.4, lag: 0.024, lagMax: 7 },
];
const paceForDistance = (d) => isFastUser() ? (d <= 90 ? 0 : d <= 210 ? 1 : 2) : (d <= 120 ? 0 : d <= 260 ? 1 : 2); // 가까우면 걷고, 조금 멀면 빠르게 걷고, 많이 멀면 뛴다 // 빠른 모드에서는 더 일찍 빠른 걸음·뛰기
function nextTurnIndex(from, to) {
  const d = viewTurnDiff(from, to);
  return d === 0 ? from : (from + Math.sign(d) + 8) % 8;
}
// 가려는 방향이 지금 보는 방향과 33도 안쪽이면 그대로 본다(경계에서 방향이 파닥거리지 않게).
function desiredViewIndex(dx, dy, current) {
  const ang = Math.atan2(-dx, dy);                       // 앞=0, 왼쪽으로 돌수록 +
  const cur = current * Math.PI / 4;
  let diff = ang - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= 33 * Math.PI / 180) return current;
  return (Math.round(ang / (Math.PI / 4)) + 8) % 8;
}
// 방금 온 방향과 반대쪽 목표에는 큰 벌점을 줘 왕복을 억제한다. 오래 쉬었으면 벌점이 줄어든다.
function reversePenalty(dot, sinceMs) {
  if (dot >= -0.2) return dot < 0.25 ? 700 : 0;
  const fresh = sinceMs < 9000 ? 1 : sinceMs < 20000 ? 0.45 : 0.15;
  return Math.round((2600 + (-dot - 0.2) * 9000) * fresh);
}
function applyPetImage() {
  if (!faceImg) return;
  const key = currentView === 'front' ? currentFace : currentView;
  const available = Object.keys(FACE_3D).filter((k) => FACE_3D[k] && !brokenFaceKeys.has(k));
  const resolved = resolveViewImage(key, available);
  const src = resolved.key ? FACE_3D[resolved.key] : FACE_3D.idle;
  faceImg.dataset.key = resolved.key || 'idle';
  // 반대쪽 45도 그림을 쓸 때만 거울로 뒤집는다. face-pop 애니메이션이 끝나면 이 값이 남는다.
  faceImg.style.transform = resolved.mirror ? 'scaleX(-1)' : '';
  if (src && faceImg.getAttribute('src') !== src) faceImg.src = src;
  faceImg.style.display = ''; svg.style.display = 'none';
}
function setView(view) {
  if (!VIEWS.includes(view)) view = 'front';
  if (view === currentView) return;
  currentView = view;
  pet.dataset.view = view;
  applyPetImage();
}
// 방향을 바꿀 때는 한 번에 튀지 않고 45도씩 한 장씩 돌려 보여 준다.
// 몸 크기·귀·후드·발 방향이 이어져 보이게, 모든 방향 그림은 같은 상자·같은 발 위치를 쓴다.
let viewTurnTimer = null, viewTurnTarget = '';
function requestView(view) {
  if (!VIEWS.includes(view)) view = 'front';
  viewTurnTarget = view;
  if (view === currentView || viewTurnTimer) return;
  const step = () => {
    viewTurnTimer = null;
    if (document.hidden || viewTurnTarget === currentView) return;   // 숨은 동안에는 돌리지 않는다
    setView(VIEWS[nextTurnIndex(VIEWS.indexOf(currentView), VIEWS.indexOf(viewTurnTarget))]);
    if (viewTurnTarget !== currentView) viewTurnTimer = setTimeout(step, turnStepMs());
  };
  // 한 칸 차이도 바로 바꾸지 않고 한 칸 시간(95ms) 뒤에 45도씩 돈다(앞→옆 직접 연결 금지).
  viewTurnTimer = setTimeout(step, turnStepMs());
}
let explicitFaceUntil = 0;   // 안내·터치처럼 일부러 정한 표정은 행동 표정보다 먼저다
function setFace(name, holdMs = 0) {
  if (!FACES.includes(name)) name = 'idle';
  if (holdMs) explicitFaceUntil = performance.now() + holdMs;
  if (name !== currentFace) {
    currentFace = name;
    pet.dataset.face = name;
    svg.setAttribute('class', 'mongle hood face-' + name);
    applyPetImage();
    if (faceImgFailed) svg.style.display = '';
    // 표정이 바뀔 때만 아주 작게 톡 튀어, 그림이 툭 갈리는 느낌을 줄인다.
    const faceEl = faceImg || svg;
    if (faceEl && faceEl.classList) {
      faceEl.classList.remove('face-pop');
      void faceEl.offsetWidth;
      faceEl.classList.add('face-pop');
    }
  }
  clearTimeout(faceTimer);
  if (holdMs) faceTimer = setTimeout(() => { explicitFaceUntil = 0; setFace('idle'); }, holdMs);
}
setInterval(() => {
  if (!svg.classList.contains('face-idle')) return;
  svg.classList.add('blink');
  setTimeout(() => svg.classList.remove('blink'), 130);
}, 3600);

// ---------- 기억 (이 폰에만 저장) ----------
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const memNorm = (s) => (s || '').toLowerCase().replace(/[\s.,!?~'"“”·]/g, '');
function bigrams(s) {
  const t = memNorm(s), out = new Set();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}
// 비슷한 기억 찾기 (같은 말이거나, 한쪽이 다른 쪽을 품거나, 두 글자 짝이 60% 이상 겹칠 때)
function memSimilar(text) {
  const t = memNorm(text);
  if (!t) return null;
  const a = bigrams(text);
  for (const m of store.mem) {
    const n = memNorm(m.text);
    if (!n) continue;
    if (n === t) return m;
    if (t.length >= 3 && n.length >= 3 && (n.includes(t) || t.includes(n))) return m;
    const b = bigrams(m.text);
    if (!a.size || !b.size) continue;
    let same = 0;
    for (const g of a) if (b.has(g)) same += 1;
    if (same / Math.min(a.size, b.size) >= 0.6) return m;
  }
  return null;
}
function memWrite(text, { replace = null } = {}) {
  let list = store.mem.slice();
  if (replace) list = list.filter((m) => m.id !== replace);
  list.push({ id: newId(), text, at: Date.now() });
  store.mem = list;
  return list.length;
}
function memDrop(pred) {
  const before = store.mem;
  const after = before.filter((m) => !pred(m));
  store.mem = after;
  return { removed: before.length - after.length, left: after.length };
}

// ---------- 말풍선 ----------
let bubbleTimer = null;
let bubbleSpotLock = '';   // 말풍선이 떠 있는 동안 붙은 쪽을 바꾸지 않는다(이동 중 옆↔위 점프 방지)
const HINT_BUBBLE = '저를 두 번 터치하고 말씀해 주세요';
let hintTimer = null;
function showHintBubble() {
  clearTimeout(hintTimer);
  try { if (document.hidden || sensitiveFolderOpen() || overlayOpen() || hearing() || st.busy || pending || picking || learning || scrollDodge.active) return; } catch { return; }
  if (bubble.classList.contains('show') && !bubble.classList.contains('hint')) return;
  bubbleText.textContent = HINT_BUBBLE;
  bubbleActions.innerHTML = ''; bubbleImg.hidden = true;
  bubble.classList.remove('long', 'has-field'); bubble.classList.add('hint', 'show');
  bubbleSpotLock = ''; placeBubble();
}
function hideHintBubble() { if (bubble.classList.contains('hint')) { bubble.classList.remove('show', 'hint'); bubbleSpotLock = ''; } }
function say(text, { ms = 0, actions = [], speak = true, field = null, img = '' } = {}) {
  clearTimeout(hintTimer); bubble.classList.remove('hint');
  // 금융·결제·비밀번호 폴더에서는 말풍선을 띄우지 않는다.
  // 사용자가 직접 연 이름 입력칸(field)만 예외로 둔다.
  try { if (!field && sensitiveFolderOpen()) { hideBubble(); return; } } catch { /* 초기화 전이면 그대로 진행 */ }
  const bubbleWasShown = bubble.classList.contains('show') && bubbleText.textContent !== text;
  bubbleText.textContent = text;
  bubbleActions.innerHTML = '';
  bubbleImg.hidden = !img;
  if (img) bubbleImg.src = img;
  if (field) {
    // 말풍선 안 입력칸 (아이콘 이름 묻기)
    const f = document.createElement('form');
    f.className = 'bubble-field';
    f.innerHTML = '<input type="text" enterkeyhint="done" autocomplete="off"><button type="submit" class="primary">저장</button>';
    const inp = f.querySelector('input');
    inp.value = field.value || '';
    inp.placeholder = field.placeholder || '이름';
    f.addEventListener('submit', (e) => { e.preventDefault(); if (!e.isTrusted) return; const v = inp.value.trim(); if (v) { inp.blur(); field.onSubmit(v); } });   // 합성 제출로 아이콘 이름 저장·폴더 닫기·앱 열기를 만들지 않는다
    bubbleActions.appendChild(f);
    // 자동으로 키보드를 띄우지 않음 (아이폰이 입력칸에 맞춰 화면을 확대하는 걸 막음). 칸을 누르면 입력
  }
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    if (a.primary) b.className = 'primary';
    b.addEventListener('click', (e) => { if (!e.isTrusted) return; if (bubble.classList.contains('show') && !b.disabled) a.run(); });   // 합성 클릭은 손가락이 아니다(다시 듣기·열기 포함)
    bubbleActions.appendChild(b);
  }
  bubble.classList.toggle('has-field', !!field);
  bubble.classList.toggle('long', text.length > 110 || text.split('\n').length > 5);
  bubbleSpotLock = '';   // 새 말풍선은 붙을 쪽을 새로 고르고, 떠 있는 동안은 그 쪽을 유지한다
  bubble.classList.add('show');
  if (bubbleWasShown) {
    bubble.classList.remove('repop');
    void bubble.offsetWidth;
    bubble.classList.add('repop');
  }
  placeBubble();
  clearTimeout(bubbleTimer);
  const showMs = ms || (!actions.length && !field ? 2600 : 0);
  if (showMs) bubbleTimer = setTimeout(hideBubble, showMs);
  if (speak) talk(text);
}
function hideBubble() {
  const wasHint = bubble.classList.contains('hint');
  bubbleSpotLock = '';
  bubble.classList.remove('show', 'hint');
  if (!wasHint) { clearTimeout(hintTimer); hintTimer = setTimeout(showHintBubble, 450); }   // 안내 말풍선은 머리 옆으로 돌아온다
  // 숨은 말풍선의 버튼·입력칸은 투명하게 눌리지 않게 꺼 둔다
  for (const el of bubbleActions.querySelectorAll('button, input')) el.disabled = true;
}

// ---------- 음성 출력 ----------
let koVoice = null;
// 대파 AI 개성별 목소리: 기기 안내음 그대로 쓰지 않고 이름·등급에 맞는 높이·속도·여성 음성을 고른다.
const DAEPA_VOICES = {
  '루나': { pitch: 1.08, rate: 0.96, label: '17살 귀족 여성 고양이' },
  '토끼': { pitch: 1.12, rate: 1.0, label: '17살 귀여운 귀족 여성' },
  '은리': { pitch: 1.15, rate: 1.03, label: '17살 밝고 귀여운' },   // 은리 17살 목소리: 높이 1.15, 속도 1.03
  '무파': { pitch: 1.10, rate: 1.02, label: '17살 씩씩하고 따뜻한' },
  '햇결': { pitch: 1.10, rate: 1.0, label: '17살 햇빛처럼 밝은' },
  '별결': { pitch: 1.05, rate: 0.95, label: '17살 밤하늘처럼 차분한' },
  '흙결': { pitch: 1.06, rate: 0.94, label: '17살 흙처럼 편안한' },
};
function daepaVoice() {
  const name = (typeof petName === 'function' ? petName() : '') || '';
  if (DAEPA_VOICES[name]) return DAEPA_VOICES[name];
  const ch = (store.character && store.character.id) || '';
  if (/cat|고양이/.test(ch)) return DAEPA_VOICES['루나'];
  if (/rabbit|토끼/.test(ch)) return DAEPA_VOICES['토끼'];
  return DAEPA_VOICES['토끼'];
}
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith('ko'));
  koVoice = vs.find((v) => /yuna|유나|sora|소라|female|여성/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

// 제작된 17살 한국말 동물 안내 목소리가 기본이다. 안내 문장은 기기 기계음으로 읽지 않는다.
// 제작 대사가 없는 긴·동적 답변만 높이를 낮춘 한국어 여성 음성으로 보조한다.
const EUNRI_VOICE_LINES = {"speak": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoxNlo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpiYzJhMDkxYS1hYWMzLTQ5MzItOTU2OC0yYjM1Y2NjM2IwNjA8L2RjOmlkZW50aWZpZXI+Cjx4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", "listen": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyMFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpmMjkxNTdlMi04ZmVhLTRiMjQtYjljOS02ZDc2YTAyMTliODA8L2RjOmlkZW50aWZpZXI+Cjx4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FFGxEPd4A7YhBML/8zDESRFxnso+XISyYvZIgfJvnD0CbRu++nEUB8T1pRE2HqNMTaNOixGhZ128h/qMn9FL7fv6KmTWzFB0jbeFnje1wgEKLxASBbkTnpD/8zDERA85Wq14A+YR4BP37g4SG9Tk4Nsp9Z0eCn3CzBN9SmhRj9Bn+RtSoTmdOn1ar2MZAF/8fqs5GYLVEAAAO1O52JGuSD72t/BJcSH/8zLESA2RWso4akUDzGzlKnRInxvf/IGxwNeUoQTk8SmddROGVFg/ifX/8BA0VPWFmmxYTAwRTalUtAA9TAsT1fB7JQGjdPfm6l1u+UPI//MwxFMOOK6uOAYeFNkilp/UlAGNb5+1ZOZnLH0jwBt/KgwmIcNAcMAkDH/+pyoQMUI2133YcoEeW6aUT0ADiZoJY/gHheE4ukQLkkgC//MwxFsO8KrKPjvYcuHhr97gKDr//1WMq7u+Lo7VgoChP4jIOVUxIMx3Vz54Y4WVaOMcJsNxg+ViuFImPxCQGOAlw8tmjLD01ecJX4Ar//MyxGAN2LKpuIPSxOYT1GH4i//tySYGMz7dajARLtblqccdP1zufvGJirVeya3hm8CQvLOvglVdS2Lc/9AMBUJTswaBOEvzmOeeqPlz0P/zMMRqDZlmvbhoR0bf1nf9UnDwMGn9Lwo0lUgC4BHKAB8HuLs71jLYOkJU91ahvhzKq3aBKZA+WULDGl9DijZv//qRQFQmLHDb2i6wsP/zMsR0EClaqZgGDh67XfyX1RwAGANzXKYbOBMoU1iIBjIrZHkGFBJrUsoEGetyQIMVp5kvL5OFY2fX//VxFJ3MWupcxUGgUpTbNRfcib7/8zDEdQ44prEeA9AWC5zUnOYlwn9Z6WlXQESp3iTCi5kal+iIiM/r+yZU0TXKJqAJRbEmBcu0cxT///8RCJ4l6wlmFegxhOgFmYISkFP/8zDEfQ3ZqqB4iAtHEgIJaXl3k5dCiIHBWEYuCgrlqCBm/EgzTGK/DQzfpt8rfZ+/zMe9j3dwQKRCykHPlMkuZJXy+cC8Afgq/CNAECv/8zLEhg4AklwIzhhQcOJTOHEgEFb/JpEjxQCLLKCi0c/5VkQUBQMksVZHhkS/rBXwVIBUY/8iVhoSpg0t10lVRRIalUNTWDrDWdJrMm+k//MwxJASCV5YEGANYdV8wCCT8mEn+eXsIBRHc0IhBRMJOL8Vh9FFyZy4c/EYBGvywYwFqcC1hJTgG4i3PO+eVXyRZ/aWKnatbpZ/9utG//MwxIgNyLpUCimSPHVnYilkbct1gIXdqUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MyxJENclHUAhhFHFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zMMSdCXAFuPwIRABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "help": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyM1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpjNjQ4N2ZhOC05NDdkLTRlMzctOGJjYS0xZDE1YjFlNTg5MjY8L2RjOmlkZW50aWZpZXI+Cjx4bXBNTTpJbnN0YW5jZUlEPnhtcC5paWQ6YzY0ODdmYTgtOTQ3ZC00ZTM3LThiY2EtMWQxNWIxZTU4OTI2PC94bXBNTTpJbnN0YW5jZUlEPgo8L3JkZjpEZXNjcmlwdGlvbj48L3JkZjpSREY+PC94OnhtcG1ldGE+Cjw/eHBhY2tldCBlbmQ9J3cnPz5UU1NFAAAADwAAA0xhdmY2Mi4xMi4xMDIAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAEEAABScAAwQEBQYGBsfHyMnJysuLjI2Njo+PkFBRUlJTVFRVFhYXGBgZGdna29vc3N3enp+goKGioqNkZGVmZmdoKCkpKisrLCzs7e7u7/Dw8bKys7S0tbW2d3d4eXl6ezs8PT0+Pz8/wAAAABMYXZjNjIuMjgAAAAAAAAAAAAAAAAkAmsAAAAAAAAUnFSiUJkAAAAAAAAAAAAAAAAA//MwxAAK6l2MCggFQTYUo/cY3gXNkjGvmN2SzcHkJ+gQQSTOdTuc53o30b6f////bqS/kzuQodxCR1zMDcU17GPZSMAAItTH5kDJaJQA//MyxBUMYl3FkghHHV8APGPjcAFeYyN+QP5L8///G/8gGMlr79c30CCKAZgLl0EMM0xzPAE5FHBEOdVKCW+7C2QniF04TsjuVdzroX14lf/zMMQlFHpKEER7xg33c+xIm7IUTjwkSu76E6I7nYTmlfR3RCdiSvvonE4miZO5xETRE5XQqLMWHgFD6yuA/zgpXCIRNjtz0dc4djNFJf/zMsQUEfBaNNTeHkAHCapQCMBHGOzpATQvF39nkQa+5hkMvAlDwMcGIawW1hAnxgoKqbNNrTc1VCrLHs3mmU+hIPihboWQMMhIxPKT5Nj/8zDEDhDgVjyq5rIgD/iDRTQjaYTB4XKTLMFrYUvciFr45TwTSPQKZiKu6q9i2Pw/Z7ZTaxiFLtIa4L0KWhdCxZTlCoYSAYgvAuuYzIb/8zDECw8AWkhVXBAAZ3mp/JNGghwAgIjqIhcPCGOMdmlKh4mOpRSh3H9vv1Jo3ein9Lf/nNe9GQV67r+zFG6isd9jOILJpwTMY2ozDyv/8zLEEBFyPogBmjgBQ2SXSbc7LZSmWMgkJyvINKBkd8aKTqC0TFfq/KlJYv/nufypAozov/336IpJKP///P/0x7lx+Sv6u0AMTmImI14c//MwxAwRaPp8AdoYAWfA4C/U7ZgtbDqUvyuMSjC1cwpgEBBggABxhsCBYEBDAQACGAatgV2TM5BVuEwaCi28b9jb/lkVGyKCKySSSW2g//MwxAcP2I7OXlYQLgG00HQduF/ciSg4C+/0RrPu7ARs4bCc95YxDEQkfgQBgqAQ0RtFCcyHQnO1tx65lT0MHbHCo7d9VdSW3JLZaABv//MyxAgQGLLBvn4Qalf2HaJ0sz/qUKSDCTuX/OKbyOcQcDULniJbIp967/DkqIBRTWLaiSAMCLinYsANrxoRCAaHK/9NaggFG3JbZfkISf/zMMQJDgiO1lhT0Gsk0ooGerCD2rbA9QYAUu1UlFe8pR3TXmWwMl32vKr//y2ufqIDwBC3+6lQLAAdfVU2fSXba36KA0mr/BP0YDRd+v/zMsQRDnGe7bg7ynORAwgzRa4/zmCrW5wz5Q+d0ylO9Ee/3v/+uhMyhAp1OWi2pnOYOJMfERDGhRFn+ScADWUE8R+5CBkFGnDJyTff1i//8zDEGQzwxvJ+Ap4WU7Wdn//y8Os5GXx2KGUUR3iR7v5DJf0J//+tFNRTc39t4AHmPcPwJSJtTQh37jGPdkjokoGeU/g6g5hp84j9Ub7/8zDEJg4JUvJeU0Syh3/VfQzgmeSBq5R5YjEIimf1qgBCBLkTEgA/MFIOgPCUluFBdnPeKS3zjRUNndY+BAXm31T/VfZGX//nP9f66n//8zLELg36TtY+OAXDsp9Q5/Pb0COPERQnnWreAPKjwLoTlPJTjx6IkDAA8evsVHpctbsn3lCpf//40OjsbGB4fAKFwBDAyDGAYVWZ5Kmh//MwxDgM4mrGRlALULJoRosad9KX4WJ6+evpnqlLC0dqdulb3UeMxwfCwqAAXxwcGjxo2NGB8LDPDcL/CwyGhsKDVQZETzXwfiAJAGhI//MwxEUOUUp4AAPKHGv10Eu8SasMaE5pJPLNP/lcUAHOO1+5UKey3W2pmq+jNo/R/ps5VZ0CmDrs/WoECKJwACLeFETxjTkwwO9YxBQB//MyxEwOGdKhEDjEfBu9+j+6ft9axGRKP17a3EfGRT+l4CH7I///QaV6PqEglTX//vKzKD8Igf2zfZh9QEJO32tZDBMH6JNibzzPrIAK6f/zMMRVDRi+rlgWHiAjdaQrgAkI0d7OQ19CEf1OnkIXeQgDhB0GrDH9AaLiAuUYUdu40UEwMWxxqKxOxkqe6xDjKXqUSYnSTrUsd4Zyjf/zMMRhDfFSmADMCrDqJARg/9I1R6Zmr9/rf5geP/3VAkbicGUgAWMkfgHpF0NSBh8tyziOADypqx9f0KxAueXuKgsJ/XW9kxvXWPIYiv/zMsRqEDFmqPAWWiys7lzdDiG//+HVkrHyX0I/G/44GmCtHJYfe0oJReUVDAEesYpagAHZzQd4FvWrI0B0lAc8kDKYFvQpvuZbcugXPln/8zDEaxHRXqW0o86Y9+GI9Stq+QK6bWK0YEa/NckJVVR4CZL0t8qnoPgPnPp5zLaCX5BVShABl22YW5QB2PIA9CLXzYWxbjvff3NYH8v/8zLEZBKZWsJea9R6B3wDxTDif1DxfzAN1tbGAcw/9KttAfn3rX+d/Lg8tXTqO4efX//VEBGeulpwADq5AFQ/VoKA0Vg9LYHgkO2hkacK//MwxFsP+VrOXlPabj1+sjQW6b1TJ6Hnatc3AwXp6Ebc8jr4PLk3/6gRVYdZQhADr5YmjcAB8PhYb+DAWjreP4dyhNZUT0hxAnzfCgL+//MwxFwO6QLWVjvO6oFAJ3PIAoBs/2+rfI+vp/5YzkHyZmpD6/C5gXBjANKDai1RLpKgF0OI3amUxzjbUsoCjpU6PIjBMJDx9hgqBhg8//MyxGEOAR7iXivUbvGFUVbSMT+ut3muYSiR8Td1BYBK111m1m9/9/+AAA4O6p9wTRBHLkXvcbEupPIbsuW0Ymh7besnuu+zY1AfDuzyMf/zMMRrDllapClSKAFy9cXkLJudHcftU6x76YQZx5DTcNaUxLWVDFnug11qdFe53//Vn2dxTGOh9NtcwkBHMtRAo+dlcD9dklst1u12s//zMMRyGrHerl+PWAFbrs3QAAAIFrSOWToFlW/KArdhSsrlsdJk9ZKolGK7I7MDodHy0kChdEvP1+N8csWjUa9e9mnmuYNVyGnPF70/k//zMsRIGiHy6l+MYAIzL+u90MTsDhbJjj7czMzMzkzMzP5WXL2WltparLa/39VTqTF0BkFvD2H2M2TSBukswN7GCNNJO3TABiJp1OjsEvP/8zDEIQ+41pgB0DAAObM5pyWB0NC7gpYOabyQ8G3f8Gj3zuPwVBNypF/WD2EGrQGmQd8//WkazoEOIZrTNYv1Y8doo0AjCtezn81k1df/8zLEIxBokoQqBp4MdVrFg0Cp0GSzwVBURHtYSPKApUbgsIP8sRERWnTxFQD2U4I3OpYRo4UPwSLrDE9d2CDD0WCkQySjbCkWhbj/xNXd//MwxCMPiLqtuI4OVo5/igMvRBz1IfyjqHUOg+wBn17lEjgfDxk49Kos6B3bab/0sCkEu4R7JkBMMm1OuCeCRWLdjz4qGy/DPkBhaA2A//MwxCUTCYqxuH5OkZtJZyIMkr4WNR8AsXtmv1Pfp+3QxtFPpLD6HoIo2HN1mNQ0waCbh9XzgJ4MwtU8ALruq68BiwyTLWBIKHhyem+6//MyxBkOWUagAJZOkDoCZjvW/uI7xCIWPugADTyf3///4pG56TSwQkdGJHqDigx9ATIER+s1uLj535ODNM7rc01U6EiH/t8Fb5/ms3hDAv/zMMQhDiEypChuBFz/7/2xL8a5Rd/C2/T6/N9/CsYIXSr/VpoSStuy7W/4zhSaZwEoA4z6p0ToW3Yexq+kNQpvxjExuEI8A+zz+sWB+//zMMQpDjk2+lhryyKYnqblk9VeoqBHEjX9OCvTCAAS+SgDkZdVfrpSYQqOejmJq8m9qpiWSZo/u5hqlr+qeclbj98aM3/JEAtFrnvhrP/zMsQxDkCykFimHiyNYdgU7lv/7QwfkrAHoAGCkFI9nBcCEWzoO5VRoL2zCTfNO+j+xfnVhcsJ6yghAM51y4OCwjxTYSGFgzMboS+d9lH/8zDEOgoiOrmGUAdTGE9pqiCEO7KwvHjNjEq+cFYUE5ucAPGzIxz+r+jej9jX0kbawAW8Az00sAmizN2n9DmZ/xQUx/msMIApbdthME3/8zDEUg0pUowABpQN5Uj0HX8eJP2U02ooRnob//6Tn0Up/y6qtfd0VfQZOxhg0qr+IAQ4FMSD4O1F6YpnIwkGsmrf//KovGmBAM//8Dn/8zLEXg4JVpxUDk4U9U+Lic6wnW8vQciBYtii1Qsr4Zoa/gfqsXkO36gRu+/Vk9qVY6L9T/8OT/kkFFfa/8p/DFvd0JA8P3X5iDWHu2oj//MwxGcNENaIAAZKEH1U/Z4eCt5cvbUaNzXk16BLe7f7o3sTbmgMohO2hVvpOjLXCUGC4ZD4jEwZeD7v9eLAJ4ah+v//EIA/oGFLwcVq//MyxHMMGQbueAPQE8ZF+1RGu9Go1Asu4eI2ERxKlFGylfREb/Dg+N/hobhYAK9+xym8N8430zCiH//YnOFd3iu1yzEiKmyAlNA2Cxw2df/zMMSEDaD+lPAGBgxL3wR5bviHIAB/mgs5EPoNlsBJHS+pKBKzSBfJ1BB2EC0hvJWWM8VZyHqX5lLmSsgAsouRWEvNw5TXMs3G1aoOB//zMMSOE7laeADRXriWGqg4oGnwFLBTrwr28q7K/QrQCF/7ElBBQFV7d5P4vZX0VprV3m89ZZb5l+21/9ocuZMtIwEE5MA0m/8KeyohDf/zMsSAFBjuob543owOCp0Vd/SWiUYIQKNK1T4L6ujnJWCrihWQRJjzD/3U1OGAMTviCYhcR/+AMMFgX3VTcDGkwM2ZAaLgZRMpm7OqBrn/8zDEcQ8I/nA5WBgAIAogE/kPFx/1M7JvCwwToMwQwXAo5//+XC4RMn0E0ECM////yCGhEygVA+MUukUhQBECJm4DRNT4CSxavIbyO2f/8zDEdRo6WlwBj6AAWwlwGwyZ+saKWt3pD5VJ0mlGQA7GkeI8nSOJkwNhQY558fJDg+YYRiMqTQZdFyDgIqMYHIiSpKMSDmBqarRQVmz/8zLETRs6BozLmIgAZGSJw2X/Wugy0FouiukqjX+3/dFZiXTZ1osrex1TP9cIB9C7bAAP5lci4tFdMC5uIlc5USiSOia0GwLLhk5jMt6W//MwxCIXIVKdn9h4AAgEdjP05U5+CRtT5qVjD5ZT/P7vVQZC/5fW2da1/veNfd87+qVsi1OjGdsVZosr3EtouXCX+6L0//6lTrckncsi//MwxAYPwSKxeAvOHu7KxQXoGk5YlSRXvm1gwXq+sivF5gbydT76kJ8Tl+ChfQUAU5PPH5lDLUNVFFZwfC7zjpD++px+IAkiElzANXJa//MyxAgQqSKpfAvEH5eaFOKHVvc+40VdkoWs/BCZv8oHX8huR9H6BRNCC+S8iyOTUgVI0BnB3hPBGPuwU4IKMfgAvE/g7//SCLBkQAewAP/zMMQHDajmrb6CRMRzga4wzMae41xA84ZjD6w/v2QR30WbMLMuKfROC6CanW05i2ix0n2OUwUDhtQ62KUBAQ2oBBzKocaVn7AXzXwvkf/zMsQRDcjqqlgLzhhs9UQI6cf9zI3XnBC7Ubsf09uraEkMAyHj4PiFklK4s78wg2sLzSohl0UqiPIpymfdSyzlBK4UAcHyDBaU5gQFBYL/8zDEGw4A6pjABgwUDDDh5kZs3EVfzvHhif/LIFcsiGbKKjMi468ChqkCAAoAAZz1CMKpUP5USJoZDp8xBzAxCFqtudo061exsI8AFk3/8zDEJA24xq44A8wYkf7Mh6IEEIPzmlDv//Mf9LoN10bF76O4JXm99Ny2TSBEgro0R9Gq5mImmDwcBj6o0oAIaeEEzjgdDDwuJgCk4I7/8zLELg5Qqrg4A8wUaexXrw+f+OdOn1JVUFI3PiGwnSq1R86XRBiRqqKgZEQJDxKG5rwjAeAxc2nyBsOJ1AccLoCf8iqWOg1Do2YqSVTC//MwxDYNwJbA2APSEmggAMEgIC3ralKtyp82Xw4Qjpbx6EZrGF85VSX1MKh7AVQUBk8o9oFAgITx7+/Aw2HTICjUEv///0okQC7dt8wo//MwxEAOKIaxfABeAlDm6SGGae6+0GV7pOoowVXGsisbEgx51YaJVBRkRGmpdwcGDibU1jw1IAQcdaoVghfJVQCgPDDF8r8RbK04AHAF//MyxEgOSJaxmAPEGhK+Tv8/8mf5pr+P+2RdyhpZJpICjss7WKj2AiEkMAx7K///8q9TDU8NQvIfh4tTIii3CepsP0EQXCOLA4x/H+bqtf/zMMRQDeiSeFAGEBoJllH6NhHIQI8hMyJeM/3SWwYaITX////////qAoAOQB0nispsYVTyIgpCxPZnIdCmJEKA4KLnpguWVKgbg0KQLv/zMsRZDQCWVAB+HmCUdOUC/9K5o5omwQQbiMn3ABdSm4PIBY48LF+1VRoh5FItDnRr5L2afZr/L/WlnSutXNFohl1yOtluFrYmvEpsDoD/8zDEZxBZ4mRcSAdIwSlxfHy2K5rdrJoy/0Nos1PqyUKQgYf38fL/nCpUWwHOhsgnM4pmJsVg+ASFKmxJXJEyyltQlAcbLAy0ZotHvXr/8zDEZhKZhlgSewRdztTkkiS5YrADDrUkxWKlegUAoCf6xvuUDRVQd/8i2GmEvJEU1UIVDWYZyjk1jhsMlVsMRJAyCRZ4aDoKxKAjwo//8zLEXA/IykQKYZhWlQFLP+JSrqgoPiwdET/+MCp06Egq71HhKkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//MwxF4NKG4EChhGgKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq", "notHeard": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyN1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDozNDY2ZDgyYS1iYWNmLTRlMWUtODEwYS05YmZlYmRmODE5Nzc8L2RjOmlkZW50aWZpZXI+Cjx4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", "sole": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozMVo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpjZTUzMzNhNC1kMjYyLTRhMWItYjU0Ni1lZDBjN2IwZmMyNTE8L2RjOmlkZW50aWZpZXI+Cjx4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", "here": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozNFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo2Y2U0NWRhZS01MGU2LTRhNmQtYTIxNi1mNjRlMzcxYjRhYWI8L2RjOmlkZW50aWZpZXI+Cjx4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9gPKM9pa/EptTDBRtf/zMMTCECkyhADLxMxbrCR4ETLXKS9aRdBFAjaB+1t7epmKOToxV8RpKr7F96RgsKf/YAmGtX1UIJwoWLjYCxFLDjRdEBzqzV8PqE5C0P/zMsTCEZiilZiT8Cxpqjw9CuiKFQGGDBmeIVoAqpEKXybzIHEXivoigywvzzYkiA2jPQx03HcPUSxUdrZmFR3xCW2TWcWqOS4pFd0djn//8zDEvRGwvsJYBhgeIwlHpZJ//ozDfygBAdUmxC97dwAPOg0ARDaxAQMixn5YRN1XivhJNn/3IqnD5mF5SlP4EDdHgwQGDzmed4sPBUH/8zLEtxCosrI4BhgSkS1YsVCQVRV7qKXcXTADZK5KAB1HRLgH8yTvVjHvr4vMT0Z3+sDvFK+atqwAPXJaaVtXAqBW3jaye769cTg3z10E//MwxLYQCVbCWGvEPj6ft8nmYfqPzhmtun5qy2VSSALuAu9ZOB+fk86p9fDAaTv/DAcP+JS/kCQqM5RAGS3TAgDGvuYejLgOdd//DxdQ//MwxLYP8N7JnmvEcrJiqTwqShUAgBpbL4AZgfbOndFeVbE6G8sGhHEmYBIHoBIirb3gSwKgqnnyDBWm7gan//G2e8WKhVpf+1fpXdY///MyxLcReWqxHovKXhoCEgAK0a7FgGQ4COWiVfkXD1YQwIjrQwIhZbF0bV6/kqCCCSTSNLfyqAiREjRgUBA4FTa9KAae4SljNUrEyS9xv//zMMSzDcDOxRhrzHL/GiiIaUxLzp2+geVWzWhQldWXvm7elDGPhnbwgIMJBM7Eyq0n///+kkMNCmpMgKCbTSoLlEOMCWZ10Jj4PlFzpP/zMMS9DqCKtZgD2AMzo+a9nnTkyOj6EwfUtl4SX5Nup2kQxaBdps1v3////6oGmaDOdFCv+V1BmwJqAUS0WkvStQfdBL8C4yeXIZJRD//zMsTDDpi2ulgC0AYj6ZAkDZBFIiiLEmMjKOQ7PCL///PHhxkiDQFY06EzJISKUioIAySSyQAUaAS4BJWAYSlki0f9NsjPp8ou0QKZEoL/8zDEyg4ZbsJYeIz2xIOllBoit37lenJbGmivLKF2OLZ7IN92Ta+qBTLhbaxrlEtI46LL9jHIsbCie8bY1XCtS2pd2akxxlzoUT/Vpa//8zDE0g6BhpW4YYTrnGabMqic1jGK2GFFZXblbhRKFYUY7fhQorz41UAlAHRbt9LVcqOJDHGAiYSYSqiomERDTXwk0I0ImhHeEmiYSbP/8zLE2Q4QklQQO9gAQjJ//w1ZxgIKDGa/8llJllO5rDUNEpVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MwxOIOMHY5HjMMAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MyxOoQWeWkADDEvVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zMMTqDzIhZDQQRvlVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "ok": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozN1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo1YWIwYjNiYi03MWZiLTQyOTctYjEyMS1iNjM3MDZlYmQ2M2Y8L2RjOmlkZW50aWZpZXI+Cjx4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", "greeting": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0MVo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo2MWRhYTMzZS1mNTNhLTQwOGItYThjZC1mZTA5MjU4MDJlZWI8L2RjOmlkZW50aWZpZXI+Cjx4bXBNTTpJbnN0YW5jZUlEPnhtcC5paWQ6NjFkYWEzM2UtZjUzYS00MDhiLWE4Y2QtZmUwOTI1ODAyZWViPC94bXBNTTpJbnN0YW5jZUlEPgo8L3JkZjpEZXNjcmlwdGlvbj48L3JkZjpSREY+PC94OnhtcG1ldGE+Cjw/eHBhY2tldCBlbmQ9J3cnPz5UU1NFAAAADwAAA0xhdmY2Mi4xMi4xMDIAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAIkAACqmAAcJDQ8RFBYYHB0hIyUpKiwwMjU3OT0/QERGSEtNUVNVWFpcYGFlZ2ltbnB0dnl7fYGDhIiKjI+RlZeZnJ6gpKWpq62xsrS4ur2/wcXHyMzO0NPV2dvd4OLk6Ont7/H09vj8/gAAAABMYXZjNjIuMjgAAAAAAAAAAAAAAAAkA9wAAAAAAAAqpuUSJIsAAAAAAAAAAAAAAAAA//MwxAANaAWQAghGAIIPqGnwfkxAGchEFAPmlg++XB8HygJjgGD8Tg+XB98MH1ARwg/DH5Ng0+ER5855cQFzYYKOQkaZGjxWIQ8rySBj//MyxAsNYTXEwBhGii+FoiCPQq7nxNC3ObpmhOcyrxCdz/cO+yIHeTNfzTjiyBQMeUjXgQEBoHozsKAYACYFOCDHoHOcRwKxTvpvr+PDGf/zMMQXEVhOHCtPGAH4efAwniGW/8P47/4RkIliBFcRhH/AHgdP8fSGP99////iMjBXR0wGrUvLf6R0lRpCwjSL2Ng+LY3k4sfX3RWXtv/zMsQSELlKQAGPaABSC0NqUgwAmCHErv12EQEnAzwuf73WR0y0eg9Gf1LvuxQTQICZf5fhY5f/Lvue7fuQEYrFlkrVRsVRFejxHzCRYRP/8zDEERJ5nvJZh1gCAYJBAfuXm5vZaJhOfOWO9fHKUWdPrve9OXniWzvwJzMnm9kpBQ4737Pl73v31KSZ6L///P2+//QRJFgK0Af8h9D/8zDECA9xOtlvyxgCHhy+HC8Ee/kex/N1WmqTUyLbPjSwja75tUdAElasSneWzIGkCKIUCInPCYIHVMb/+j5n+xRBEKDSUAG4ADT8egP/8zLECxDZ9to+A8YSbOe1oDfFhRmeCwmJQ/VmolfVf/ZmNa3f9gyrDjHsXVVVjFV1jd/VVX///8vjHsX2kx1qJBC0cTIqAIMr9yXcAD6Q//MwxAkQkNrOPosGZr0AsEQr/VKAillaKY1dWaBwM/Y7cz6RlO7BQYsdHGxUxKBkFAZPNrcdEpn+ooJzi3FRUJAOBT7r5eoT325JAAPn//MwxAcOqN60/g4SJixAUCRjQIez/VFO9lCskhQEBOn/7VLAZDbf2OIk0c7+e82ElWjRoQhIleWEx1rLNn/v/1UB2tOBOSgAfB+CMV3X//MyxA0OCX7VvgPEM3r1owOMfPgj/NN9ilM///odCfOQhKn8jSM6u4AM4QHnLEYE8yScQ9xhYyIqh//JIHk//Mh6Gn9SHV/9zGoYceCwD//zMMQWC0G20ChoDwQB43/PHCA0bxwTi8qT1ypRv6lxoN31kM/7/YrP/4Ygvh7+Sab/ysX/xwFhb9RAI5/rjpT/KA//cdCEaF/0HiDfyv/zMsQqCzG+6FADTjwN364CXxeTVlgYAf7B1Hsno0vOAfGWbt5Mhqg9+ofIPEWc3pkwTQ1xFj/9I//1P4Lf///1Bmr/RJkT4een8I4hM7n/8zDEPwyQ9xJeaaam6XAt2dPuducwD4HB4XvLzN9Tv/t///LJFy2XT+c546f5wuE2XS4XPn5ePwBEkwgTH5AyADuyAFdJMj+QHrRZguL/8zDETQ25xsQAiycADVB7N76KCzAlgpv0FIjUhUvVmDdafU39TFRr6ndgZ93mf/eXAZhEDEhBRMXZHtz1Zd8D5bGKHn+8FSPUqVKR1IL/8zLEVw6BVuseAho05L808cBaRN5/LkL/o3+YNW4fD3BwHDbogv//1h5ezlnrEhAB0ekQRRtsjV5TpIkS24gBCZM0TTKVIaXR/YxD0vZF//MwxF8OOVLqWgLOPlzH/nGf7LIhfOYuW7Tv//+QTQBkhDgXT5t7rAVpxpc/uC08kmpmiWfmF7UHFjjqBiJK/9sOGiECVkMti0h1gYRO//MwxGcN6U8KXgsaRqzoR0A0Q60KAarFFcbJwDtoCPlUh58RszcaKJfg8Z5LGlOXJktIKWN//ogg7Rv/4RdwmX1BNPQ7oT5qA04NGf0U//MyxHANmNcXGAIWMoUJwLOVp8qykR5PCxONCowUKx+JX7HFQBxo/M9///6f+j/1HSUg0y3WVQAPtjD3SXpmFbVdqcgyP7vvre2gD4HMm//zMMR7DLDS7lwCFi6sObE9NlCLyaf//QCkT3o6/1cjf//7/xzu/2EbsFk00MRuWSgAeE9FIco91M9tEmu2VD3AHhaFKhhINv0cWXt71f/zMMSJCrmm/lgATiK9AaqNdX1g6d0iouHcQh99QcN4e+oAiExSWy3AAcNYFtc39/iwEFhckm9J1m4RzT1JsO8FktH6BwcBb9qjV+oNf//zMsSfDrGirZ4Tyly0JeoHeLAV34h7qRCGzHfr/6HuMA47rFo4PN1adSWCwRl1fPLCMCI83e3pxOSiS6BOAvKjwOUcxY5IK3Y+xrRUWCv/8zDEpg4BKsW+CsRSGDBBLkmtbOBvhHwQyam6BAgCKWBhOdvvwsjn/MIkqHW7T8pq3cenhkg6IxX1ArdnTINDz3VbTysgBpW3JAAKlwT/8zLErw3A+sZeAto2ECYLuv66wCgC3Mdy2R7sUJPeKqfuasYuQOFwOQCzgQfEDlBE+uBBPKADD+H/p1AM+U/KHMQAgiYrY5bbRQB8VAXN//MwxLoN+M7eWAFQDuPU961VvQ2Yrifh5FpI8xpO64671PHGuPXcw5E3/hmXboWvrDoPgYiYcWSESIB+Lb1Rzt6gV8OeAxqNgu3KBwfw//MwxMMNuOKxmAPMCpTp8hZc2hVIAzBcFBViVNd/5eCCU/2iGPb/9d8Ei0P88D/+QWQ0s48pzJuL+py4lyX2QqAgppghdIsF9pNTWWVC//MyxM0P6LK1ngYQBsP5+XvAuB2otS2ICT6jMZQQKjAqJqWHCZE1woVRJ0Ri5KcDRxYcBIjs6/EiVlBHd///6Vv80g4+kgRM3gEnK2P/KP/zMMTPGfle5b4+HnrwBYCkq/LaaEf+RXMlP6H893TPqN5S0L3BI4h2iraLeWz/5n/9x6NUPOcuKv+kylYGkgOPJQzdAl3AAfr4bpl3/f/zMMSoFqlWuZR+Esx443Cnoq1Vr1UCs/gr8oj/GAi7Awo74NNwqAgZEZkGgccWH/yQtSaPLOsO0FjUsHRKAjZjN0AD82UgOGu75JGB7//zMsSOEDku4jgDzB4SAqAlwwgtcqGMvImbJgZBoKgVEL2hpLREaIh6EzIVDZUKgP/+IQ/3Lij2aiAyQJMtAA7HB7AP5e6hJw4zQ2RyN5z/8zDEjw+4xtl+A8YWihgBZ8efIG8lC8LdxUJNKN8z6v/SVdQJgfKx6qrO2WbnTSd9ZQ4rBka0Acah1VXYMD8P1HBZusH6IACQA9AB0lH/8zLEkQ6AvrA2BgYOSAhh1KlQIjFWaoM0PIe6JSFQOOt41X8fQ3tpeDH1u+NYedVyf+cbXkZ3aOWnrQ8CCGrGjMp616OzTpotRxiiKzqZ//MwxJkTodrFnmqYvm6infuinVU2vN0m25o3zEAmfl4JZS1MiGpr8lBgpH1VC0JdYvhYdS0QugkucaJQi36iqN/Qf10GQ6i6iIqc8LsN//MwxIsVwiqtlpmbgB37/T9n1jJtVUAg+ZAAQl2DhiSaNIUAW/JQm1H9is3mQ06qkw/YhKbUiDP6Cr8N+/w7MRIpBFLa09/lPnE1IA3g//MyxHUPGcKsIJwUXqH45YAeWuRcCqItdUmA5jyeofBbIvUocLeViVdx7hskHzNvmT+so9tzn7zOD0OMn9im2AllVQU3pLFZJfg+Lky41P/zMMR6DSHCsOCQj2SnKNQhMRHVlspXVv7MSirj4kVT9A8bqAIee9REtYBtBV2TpBXKgJ/8tICI0VESBmQ8/g0A/zaB1PQfdoFlBBmk/f/zMMSGDhFatZCDRpzFxFqDi9R4akW95sbiYCwjDWWA/cVAbyyVgUoAwWib/0qHhoGB1QGdrrzLfuAB/82Byhhz9ToWO8b55vT/QtG4IP/zMsSODmjW2lhTyjoCOinAAeBgYLAxwD1OrhAkGhb+f5/+ro1DD3G5M8mHxB5QLHCjiiv/LwwqIT9XgDUlpoAi4B8FceW34Ba/6+Eb4X//8zDElg4YuojwBo4M4WuKZrlCh5mejXt+nTRV9sk/FvQ0lhZvlJq+rq/mJRC6fLDq1NoI6RxfVAAPIQQkm3j0n7Oa0VtUIkOOZmA3NZz/8zDEnhFJVrJeeI6wA7NSOamsNRBsTN59/59PPyIICIJBz+JxUDGH//XVuH/18SC5xzCOrq6iCGOF857hkDEf8ROMTv7VJGcInAEMFAf/8zLEmQ9BvqAwA9AMAcPs7ITyM3d3PkYEQVPo+YLlDNilADkbNNUAD5KAJSrNejcXK/1jvlh/tkMNJyjPQxehl5REKD7BfW+g9IhJYKld//MwxJ4OCS69tgPGDv1lQ6EgaHu+JBbR1JUAa71E5rg6Ed6QtBnuOYTLmT17Lnx+ITgM+BO9UoHe+ZQkaGTWCsoYvQSDt+gjq/ypUkqV//MyxKYN4TKgKMjKlIslBRkpEUATZkYjnciMEDxFT1OXwZ0ChO7c/n928l6tfL++OhgB5PZUGhBu7flivGw2KoQ+0BiUVBYAKv+5diDxiv/zMMSwDmDOybYDyhYMHatIRGGBBIR5/f8QBMQmaU/TDYBIf1P9QB8CYTK7dZ19/ENj/1Cebm8Sgo3L4aBx1SL5ZdNhuAB9URiLAIxNjf/zMMS3DXDWqZgGRhaNUDm+3a5UNVT8FF/mBhRv/zDyCjHQZCJ+EyQPg6aBV//9v2YIr1B0spD0LAPv0LrgwDOKV0JL93qf6ekUWoqO1f/zMsTCDkjyfKiXDjSqhDTn+HgGb9gx+l62hwPgAPqExkLDXrA8gfrKf3f3Xvgchf/7l268oNJAbrGFgBMBPLT3bkQpmyNOs4Y/+GD+CQj/8zDEyg3Y4oAA3hZI1Ex/2MZ87GQU6XXbTBl1a/qTwA/H0dRBHSTIwQUX4aglik14Aj5zgHa6vGSpc3aobHC9863TUCaGh6vgTX2x2xP/8zDE0w3o8tG+gspSOxUx1JdWKOpaA3RQYGrDicz9aCxnxQY0UvUpFH0NX//39ezdNS5HKZgQ9/MNwhZEpE7XJrV+7JVSOAoapkRNvhX/8zLE3A6osoxUBsoUd4cyEPviNHkGWlP9NQEBSFipngBfKhbFrOsQSVibl0VcXgyhHD1XdwkCgWNRITmrLF3Ry1k3Ehn0zIRDIKnx6UNM//MwxOMZudaIANhe7HlGi4EBQ6YLqhSpHbZEUvUSgjI7j4AvBUCWvdsT7Tr2eH4jVU9q8YIsZqiGHaod/O6cDcIDoEIJQ4YAbq+8GQmw//MwxL0RmcakAKPTgMEUd9Z8/NURPWSWxAD0EgJvCsdGs2kyMITKf5IxP73cNu/TaM5SoXJiWqIATHiXws4ZJumjJ5UCpKKVJCJDnwJB//MyxLcPSL7bGAvQLFMubcXBm63JDPRkpeFYIPZtwWHdAybeAs/qJb5g3InZyoFZc7Rr0EhYFpcFaANc8AQH4Phdsc4KQPI7JDyJyKi8kv/zMMS7D6j69lg7xHIfV/sCw3r/BcTPx5EIsvVBYnv3Ckbmbof1QiLChhxJyf8qCSrhBCJd+IED/NCSHHo72WAsA/9tYrHnfh0W7/NUpP/zMsS9C/DrAlg70muC3fqnLzigkXHBUioG2LPYsCYlBO+oO/w0j30QOCEAAZ/8tRsi+vjvlKEIePPeicBVpuJnlSDcQhzjNpomcoKQXif/8zDEzw3AzucYOw40RzHKcdzlFtQgy3trSGQFtHmvCGjBQaoFd+N8VQinNQSL1AA3qSpyvf/57dIIXP9h3dA6QYuj//jzTlf95zUNDr//8zDE2Q25Js5IUsRc4KgPADl/y51cS3Rrrhz6//qoc2k0fb+FHyIzLlv9KAA21gYHsUgKYGlZ3YiGmJTWF2RjPrCVSaAVRd50NFEMnjn/8zLE4w5oruJYVhhiLw0Acvl46i+iTy0aqJr9Z5RgKoFbFHVm6DKf///9CjAAgTTvNB1CPQDYIpzijUhT62fDXZJZvj5P4lqNni6U5ovZ//MwxOsQkSbCUHhHRT+V4OJXf+SX587dDNu9VZ92lpdSZQMuur1ANI14QoofiacgAHuITgMJI5yWRS3YoAqCKHJ5PlRTBNv0ix8w9BwE//MwxOkRAS7SPgYWHg+vvW7+lTa6P+zzMpZRis/ZfaT49iX3zcPBrPkZBVUByz+ZpLQAPUageObyuCJ0iSP2CzcysoLIq0VXZXI2X9SY//MyxOYQGRatXJPibNvJdXiiAicK/8iuIKK8GCn8t/1xMQHp5m4B//5rmfZ2B66GSWUADl4StgYc+ZPVEmBq0aqVVtv5saiGao3hjISp0v/zMMTnEGFasZiTxF7L9i//L7MlWMUjGWZ4dCLdUEs5Yv++NlG2TXivY53lLjcy8giSGxidBLidAMFBiBxLTQqVqHpnoGDHx9WhKcVXGf/zMsTmEAmurN6CSlZFK2f1/4Fdmiiu/pBBxwMDHFRD1bKEY9TKC/+bMu1oergkQGcekRlXGcu16/KA+D5PXS6SUDkJWrJxoSycmSJ1rUL/8zDE5xB5AsI+UYZTO41sk5IKZLg8qSS31Tu2s1u/SnPU2avr8cW0LhSj6NYB6XRWRZ1TyTCos/PGULrVBJCJ2R81o6yOFEQ+hiQxBkH/8zDE5hApcqmeAYYLoGQVBUFnCx15Mqxlcfd/1bbV1eXkwm9YYY3oqWYIL5NjUrg+XqWLgbePzwSWhAZEolgtMTIBRNmJk3CZZYKiygz/8zLE5g+oxmgYYJhRDBC46TCKl//8cYWkzp//vKmlJQQ7bbbbgB7K5kOcCdEUOJyOcgOg+LPPeGa4l161mhiRjLXDzq0pKxj4tRbuWEH0//MwxOkPQK5EAHsecCTi5nYzIjMuV1irarwBQgDkbdoAyg1h6AsBPmREEkbigHSFNszidXxmoagAIDNIDTEe2nlYOIEvU/V/p/R6VIyq//MwxO0OyKo0AHsSgO7E9f/1dv+Ji9Xk/66arkqvMIYqcIUC6h5WKBF3zwZqM9sMyENjPolNTtk1bDQMxjnBhNIncxi+zgYLMLigmNxj//MyxPIQMKIwAMpMpLChiYQgZLhgMaY+KExNiI3qeTUtPJ4MGD4//7+//1+p6sMQ9tAWLXBHNsLgNKAAAHA4XlP/0fNVAgIe2tv///1Baf/zMMTzD2heVR57Bkg2TA2OLtruVO57iMcsc1KkMkOYHFloG9R5We0RDRsslbEsS9lWjlFrDJf+uBf/k512FEvsdzT46H6ZRACo8plL3P/zMMT2EXF2XF7OCjC47J7iMSh7AWTjVCxheDTzlSoChpva7W7AAeiAJhYBWURGXWNuoryQSmJNPsczmoaafZwy6AbgamDhFRvy+5nAAP/zMsTxGRmeQADgjRBNEg6WBmH2/UQTr/z/mDP6SZp4V5vqvssycOyhMH8Cqt8rTVrscGglJCMDQwYeQYY8BisPqR3R///2Dbm221t4AHn/8zDEzhcJtrZY0FkqwC/AsBTGTISiwPXatNsvM0XHMnWirEmBMlM+jSCPAEQ21LNKpYMv72317dPiJ4VBUNAr8RB1ANHbciSYCoNJ3B3/8zLEshoxwrpeblA/Kv3fAoI2Y9TmfiaEdH76EAmnuze8PHjU4oUEovboYCwxERLFKijUATCNEtHiub+v+E3d3d3dERKhEh7l3d3dERE4//MwxIsSQLrBvmseTv//T3d/l+UREIFBQUFBd3csXLFxcUAAAAAA8PoHTXbbSyAAf/4SZgb3NGMABwm//VKqnfTyhDDwf99OSEk/meIa//MwxIMXYiKIVAbQDascD2b3xChpwgvPSfdvJhyf/+liFLdxw0XGigzxgoOfTaoSxQFBVJLClS/G0RwkysJNmvATZQvv9d91ENc/1u1t//MyxGYX2bLRvn5RJ/cgoxGugJ6A7z/WLsyPX/4GsE7Jj2gmNr/8/Y+L4ay8nnnNaq0NNzpv3Rn9YaALbNY9DLznKdU5Ye5fOaf+XughTf/zMMRIEvli6liLzLdkls1I4j1sbacgAFS1HQ/woNLYcsPYN+mEZCOyLZiiJm2pqgdX+4JQS/g8BNcPmB9HNfqWvQnwvww/xvlN6P9qPf/zMMQ9EKmyyb6axO5CnQVcd00CZSQhqT4r4F58jeyibsm2sCgu3YKzbKNxUS3hAEz6j5F+o2f/orfb6PZjESh1i7t6gUfCrIqIkLUj/P/zMsQ7DiFmvbiDzkYEUUAAsisAN6M4TLYngcrwBVFMVWiKrorpuhEady0NYOCOm85OfhyBRj9X/08VEJo+cCJwuiX6GggQKKgHnwMTsHf/8zDERA2oypz+BIYMnuLLdRedPH3WdW5SS6l//pb3tQ1tCOUvGDxgewFAoeH+JSEseBU4BXh1VUAGCKJKqaZAAJoRGoEtppPx8/L8WSf/8zLETg3Y2mwJWygCg6E/vKyhXSfqNDgKMj3QgguUVEczikxAGgrEUGQ1D+lAKAveyWjukm3SkJUoo8kn+mR5d4pK3VmaYUhbX+E1v66t//MwxFgasiahlZhAABK6cqSqMBqUHdrJqCKDIaBr/l3MESm3y8EIAtNIiiXodGC/y1edEIx2mKpGFWr4Iz//kqJcuKFChy2utf/AVQOP//MwxC4N0K6wedNIAJmoFlkwZKoI5lWNAfCNgHID+N0Ck0Av0KB42XrdavqnyESoEv43FgjxlKKlu2QEeoWcPSXzuzIUA65IJPnK3xYI//MyxDcOKK6IMKYOjGCKAyrU+0swAHwRCjrGDQI/XpSCmpqP8DCIZG9YQ5o39WKm37Qdmv9ou31PrdTmrAG9gRzWCeIT/oxeACJco0j+GP/zMMRADjDCyb5T1laDI+kBCAVme5WabohJx00zwtg1bxNiF3EBP+ogHbxx1tXVrrYxg4YQPiza8WyeigiFWpf/LeABhkCXUHwJZFRjEP/zMMRIDWFaubhoC0JD2gsMJTZ6wN6Pibv0g/B163V5ZBcmX9GKg7JBmZU8k0iTfNaaCPTVDQTgib9hZ4Xk9y4A/AXsK550B9H1OqGQC//zMsRTDkiq1l4CmgZ7GIY0d3nRnm5wZVus2k8np+vx5HJL9/Ubqoq4km8IMlO7W30wycHrH1EwHVGJtkAOtZc0htBNsCQBbdQ6/Eg8Ykr/8zDEWw3Brq0YmAVCzMhWNQqL9/Q/zfMrf/8v5blKwjoK6g34XcP///2ANAmsPJCpMH8VMyliTUf6lKiQhTUYdBJoKC8+///6IcFpwzD/8zDEZQ5pxrm4gkqLZfp+zLnUCe/fWvl6b3hvB9X3uoGKKNisLCWXhA+h6aaaCjPj0HoUGNleOce5ugiPVkPrc0MCUPl4+LgBvfwDfAL/8zLEbA7Ilr25SUADuClheCUOF8ADonIJ0ESLxc/9PTq6Jqo2SZC//9BAvkmS45CQJQeZum2s+xMQNimbHlmR7//llZZLbbY06MA9UstL//MwxHIZklaYAYloAOd804HJ491bt6jDSmHNKxkmq6Tnn+odXp77/9W/7NTqVTMhf///9AqF0nGqG3h88Fr+tk3jvwKE+QOec/11uRBg//MyxEwM4gLuXcYQAmZC2UrlL2/61ulXZ9//0Ycdrf+gmFXE1ZOkHYnFDz2a62DYh5uQ4sGDnjxJXM9LZIhXaizAl476RmUjqd+rEUaEsv/zMMRaC9GWrACBhDS98r2Tz/+tyxKEv+gKkiGCoksAAkGSdLx8h6HNL2SOSknKNwQyjGwwnlEtYMAiYCNCgNA6GmPDX4dEQlAR7/IzwP/zMMRrDgC+lAAOHhDQVTPav+deep4mBj0dVBYo81vgYFO9PpKR5oDY2BwmgcXlUbTRQNH1k5UgbKNrCUP2OPpxzPZi96rEZYMFxPNHMv/zMsR0DniasP4DxBLgvQosjkMMMQIEJBwGkQC04IEJFz+5e4Sv4SngaH4wF5Bn7vy9/CV6IklvAoLnwKGSLnuXCwIfJxPZDHE75yCE/4j/8zDEfAxQqlAAfhgUKsMpxN5dS5CYHhGelsagFmcnR+tajmI9WtLlb657NUxNf9af/V/ey9XVRo2OwGyMe+ES4gIhV3a4ycJsbKDBaS7/8zDEixKRaoAASZCol66OM3xq/zP/+7P9P1FNYQTi9//zu2dn3dQolO45jnrXjQ/4XEO70gawLWk9xog2wLS8jBOZokfcI6RWjn++2vT/8zLEgRmCZpQAewx99ylDrjQVUcSoHPKyAOCUQf/ljMHStQImZLomxeABkoCOi3qD+BxqCeWBtM9CFgZZ/bBdq/CJETZVTJxqxDl9QNP1//MwxF0MGQKsAJDKxIMlTh3//yP7PecQOSqSLG3AHk8IsMrsaGx3a/IRTagInOJMi6l8rNzPRWAhS//6lWhpv////e70KjX37P+RRe9L//MwxG0NuKriXgSSFlsb9AhKBgLkhE1NrzSqWU8ZO+lUgkq2RpyKr5cRqup6MER2U1Op0udXX/vV6KDBj/+D4yMh8h/P10sqIYLXU5O0//MyxHcOomq9HmpESC2CbrwVAchkTWglvHA4e5Dn64OYQVvbN/8ZabjiYhIpp/i5tQEeV6/fPNOqCi/Z6lpq+DRiFms7jEVbwdelbFaZn//zMMR+DVGKkMgDxBKYZY8Ay2Ue3NWN3b2NRaavozy5XBQcXNbHMciS7Wrh763K79ai3///+uohW5IomAYnbZbD6VACoK1ZDtwwC2Jayf/zMsSJDdCyoMgLzBRlmQwWg1s/Q5BvP3kgjgBCeNL4e4OiQNfwS/1AsFJCLkMwF2wAH/4fJTMk0RMi20JCz0BMRA0au0MfQwsSpnL5v///8zDEkw5QtpgABlgc////Qwp/8OlTolEQ49ki3DoaEIiApaoQgiPgpNd2s4LmXrjySzjv027WobhbaSwzGCRQPGBimYCcg3jySRoCFhf/8zDEmg1wnpCoDl4Ss3fqamCEBaA5hA+rxPxgy4XDT//HOHIC4DDiXhzwHRt//wWgSigUB3hUxKxz///v9UaBKAKOMGgYFw0NGAZ///r/8zLEpQ5RWskfSRACKnHbJXbbZJLLJGnHGgALRlB7ZAsWWZ1sUqoj6DokQaro0UJkIeI34vIqbioZKoDVNPcJ3CsajieYu1pOzTGFkVpx//MwxK0a0k5sKZhoAHXl/7UKv+096tVsWZQ//qLE5S/+evRr4KguVJhF7y0A3iUubOiFq/66JAgrMP3hgWnm3Z03WvO02HMmYiV6QzjL//MwxIIaYc7aX4lIAnzkgy/gwRwJGArLIa7IZ/uxQjaUKKnv7+U7EF//37uiprQmqvoI3DooWC+c8Y1Axz6IsJDwcDfAmY0aMYwvzhR8//MyxFkO0IaRc8sQAWZQegDAmf2tCO1q36ojiQUErCyzs6Mf/+nFNBQn/fpUbgoWgVA3Ig2BQqDjJtWNkAQvxA7LEbwp4fsIQnSQDAQJTf/zMMRfDkCecADTxoxGzPJb662dvYH/0gZGXVyN/////wMfAAAIRTEORVgAgI5GvUAW5I2//mieGe//lKIItUP/NIylFNl+V6qIhhRSkP/zMsRnEimGdAjmRI0u28Egljhx6GXf1bm5p/ACFscJhQUr+X907ctpSb7eEqbLtEDgAAE5r3EBA+3QcKYhQB4QgMBW2wD0HzSfqNSZM3H/8zDEYBQ5er0YfhCv0UH+PAY3jBAPEJJmHPGsB4DA8TSZZEq+YqPppREXhXcd4uHBkTUHgPoVCc0zqbVJJ8e904QF0kPR9/5p2mdy//7/8zDEUA0pOvJYO9ECUC8i6qaTyZ+UeDQF9/A8OQ//2mP9pIT5UkQA8U0AAUkAfTOAGynN9I/gphm1+k5qwg0cQSf//CYUBZt38t/ZRtb/8zLEXA4BNrywVhB0K5Z7+4vCISP0qHFG11/R/WGODD8IWADgCIkz2Z8+CEgBk8J/5VMpxCiF8VgagLvLiMKS/wJhQUw0w8dI8RTqwVDW//MwxGYNeTK2EG4EeHv/483+gCs6kSD9MQEN08kjWy3PeU/w/yf/5f//+fg53/8IKUWD58ILyxJ6Ta1FWOiSFm5lkr+JGKnergAfmfr5//MwxHEOOMKgCgPUFBUPOeXjbWzzcNi0/wgTKaNJ0Fe8Nv/Rly6MCY61ac1ZUuS/gwQNG+6EYFRFChQrpTj3fKoLSW7WSMX//B+lK/Wo//MyxHkOEg6oKGhQvUQQcaN/i6ybsa1MQOmchWz4h2qdyUIDt/9U3QGKxX/9G87FD5W6gwE6t3ImCEBEmXUtaUuta6ofFS5H6PSdqTtOcP/zMMSCDJl+/lgCxA+gkYxv+auYKKEyk4kQLZN/xX7qADpCCP+7EByBws+R8Wbk97TsNsGsWWPRSOuX8/kM2Jga8yRIfFM/OriinggVj//zMMSQDIEe6lh5hJJquIEDw+emagABA4lEnIABoOALDNiYDnxs43af8VPVfc2JQI8epGmCpFvwakgaCoKyINhI8dBWVChqRkWK/nrnKP/zMsSfC9ESkAAGChH1N2tKABov4GiSI+zRLuTnDM+ancX9pVtCWPhUl6rv/0iVKZAJHirseGiCacbl0lt2uAEx2FKrIGwlR3bOtVx6dmf/8zDEsQ1RGpGQycaEnlU/q8NEf9DqP29Ho/RRALMtttttsAHs6JNPZDWe7RpgWY48QoQUGi8PlxLpQtsk71JuWTxZ54yRC7Yy6Ye8WiD/8zLEvA5opq5eOAaicGCBNpt94PsfJNN5u+Uw4JulDWNAYP5LGQtqm/6rhIQuZn3/j2rBZazf9EuUyJk+sx/uBEPaG1Myli4xfTx5p6z0//MwxMQKaLJYCHgSqp5VeyhDRnIWHVNOhhlPQNUkETsmY9964zTTNNCT7esCvRJ5of0OnezKWT0pm8f33/+pl3MmT0OpfL4jlR8VleTu//MwxNsJeDaOXgmYBtjnNBikYpn8n///////89UYAoofqqoaFXMpVLKEG2iu6+y+1nzvzFi3u5zCphe0ZJ2J/r//ov8OBwZHHCgTB/D0//MyxPYO+DZeX0kQAAwp//75IYqkgCoO2R661JyAARQGmKq1OLchStseJOUNfxkOj1u5HiTtaVeVJXcOP733rGCwGTrxCFwYgfTYIDR4iv/zMMT8IgqedAmPeACnTzSpd2LA5sDPYKhh9i9M+kLiQT3+QQozbQTGQXagJNgBqBwlnVCVzSrQqiy7c2SKyAZ1EO63Yqe6bWWSt8xu7f/zMMS0DrkikYPYKACriUr1u5ByEgL1CRI0RXRLGMlWzuftK+Tw1OehCxH3Bn4UglSdQgaSn/2BigY0m/gqQABhUSEBZNqpClMiEqwARP/zMsS6FGkqxl4DzB6C0w2v7DBNrfbHZv/i4a4qwywQc7rcPCSXn7v/4ugGetrUPEb1tpuX981lGttcu1blwAAGMJQ2tIl2a0hnOS4Cj1v/8zDEqhSZZqZeOZBdpRnQ6nq9daFmf6dVBR7p906idXugqA6nHceIVH6WMGoORoJ7QBKAABhlSJm2q6xWixQFX5YEnhLrCYZEEqRURcH/8zLEmA/4aro2AIYDXAqktMBMi5Z19Q51gR4OgwRWBBUlUSZVHtDstAToAH1FoprCIuwz/BB0e1FjX86Ka+TaMYUX6FEsKljMNErW/3jw//MwxJoNqVreXgDEEgPaWkEoDoJFyQFDK2RwdQw8wVCNQ5Ib5VVFLF2FostRly8Lf3b/KWizGVR2YhAZQoapjlOGDCo/M75t11b1EnaU//MwxKQOCGKiXgDEFOJYJy5X0ha7AIHU5IuGr5yRIKorgx6nn9WqrQQo2eMsMnLRlOHqoICp/r/xtVhkygIntoXEUCNBkhGhUxT8VgVY//MyxKwOMRKZvhhFCKrA7MDsBlhhvjMOv+VxGR0//xd/iuKvxU//jr/8Zvxd///gD/gFCgChYYoJAHGlExoCGUBpE2hWehgkClq2i4SNh//zMMS1Dfm+bApABQAKgJGg9+LAUiM1A6DAMgLtCoCJ4ziwFZ/+vrRVgEpAKKNKLKLAgMSBFmXDlFllHwwi0R3///5l/+Ry2f9lsssstv/zMMS+C3m+WBAwBu1ZWBggYMVFRUVFhYWFhf/8WFcVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zMsTRDdo17ACLSvxVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8zDE2wyIbdgkMkwoVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8zDE6Q4BkTCyMEbUVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "search": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0NFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo5Y2EwZjJkYy01YTczLTQ3Y2YtOWJjMS00NmI3OTMyODFlYTE8L2RjOmlkZW50aWZpZXI+Cjx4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", "timer": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0OFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDoyZTI4MDYwNy05Y2Y1LTQzMmQtYTViNS1mMTljMGZjNTcxMjE8L2RjOmlkZW50aWZpZXI+Cjx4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9/jyo1tqxQRMOeBiMEqwEisg6mGOT1JfbtCrqiwZC4iFgQDMjU5kEDXiEImgTfSDZsEPq2r/8zLEOg5oeq5YBhIQE1st2/A4+FEoS+1++bEQ7tT0qgnoR5W+XQz+69/Nmi8zjWRFcExHPyxdehKKK1P/Gj/+ygOAVGVj+OuJE/hIcQYq//MwxEIM4OMSWBPYJtVGmt0ZW1Wrhdub9/R1aMagKck7icIjxvqRVvMxooK/+tywVDKAQC1NGLgQTm924AHoWYWA8Tis3n9yEQ+eaI7p//MyxE8NqLrEWABeABwCExm6aDR4NmXpNqEr6irvlajwKnXQGp2tzP+sGhEHVdIRgoAK7ibgAe8uEqsqBIJGI+OztR1gEBB4/n7LTP5mVf/zMMRaDniS9l4KTE47VVJApqDtdZL/VIgqLsPAsCww8e/4iBrnqhHQyC4B5hQB/7jTV0TCokshZOEKLIxyvaoVRksf/sE5Py3err/0bf/zMMRhDlDK1l4CTA4l5jP/4iz9imIKhTFez/+VjAgB3+kWJJi1crtUVlWKQV+XEp0o1TGUZo5TTiwJ8Yi53vdrZ/////kaaRH8zio4kf/zMsRoDgGqul5IC0Zt3BTWlwLh6SPptpX+QiUcjMx5rquERYOT62IORMAFz3tsnv///SEiwiHzrQqWBUJhrJt11QFDFJMA9PBIzJNnbxL/8zDEcg1BrnA4eAdJNKLTuxGmVkASERYNComJQ0CqXgqN9233en8X01xFt9ilADl2kuAHPIhjtF4tPwzhRuqGIRdcDXBoOva2OsJ1xEX/8zDEfgvIgmASSxJsmsf8O1A9tIpliVbiIpG6ZIse3CLI+QkJ4sUZti8nhKsnLAI3+tkpcyxXTCACkZgMidFf6wdS2FH4NAKGsK1gIiL/8zLEjwtgglR8SFJgUqmWfTgIl56jJlZ4SiUt57s8qsNVFBZUMmWQ1lI1ksMmUMDBo5GoYKCCOR+atHQy/+ykaymspGrBahkfmtjoYlgs//MwxKMNAHJUfjBGLENY5Gs/5mTTMjWatY5Z2OTBQQl3/XZWpUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MwxLAFuH4IAHhMSVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MyxNoKmAWo9ADGAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zMMTxESIdOAoYR8FVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ=="};
let producedVoice = null;
function stopProducedVoice() { if (producedVoice) { try { producedVoice.pause(); producedVoice.currentTime = 0; } catch {} producedVoice = null; } }
function producedLineFor(text) {
  const t = String(text || '').trim();
  if (/^네!\s*말씀하세요/.test(t)) return EUNRI_VOICE_LINES.speak;
  if (/^네!\s*듣고 있어요/.test(t)) return EUNRI_VOICE_LINES.listen;
  if (/무엇을 도와드릴까요|뭘 하고 싶으세요/.test(t)) return EUNRI_VOICE_LINES.help;
  if (/잘 못 들었어요|말씀이 안 들렸어요|다시 말씀해 주세요/.test(t)) return EUNRI_VOICE_LINES.notHeard;
  if (/발바닥/.test(t)) return EUNRI_VOICE_LINES.sole;
  if (/여기 있어요/.test(t)) return EUNRI_VOICE_LINES.here;
  if (/^알겠어요[.!]?$/.test(t)) return EUNRI_VOICE_LINES.ok;
  if (/안녕.*은리|안녕하세요, 은리/.test(t)) return EUNRI_VOICE_LINES.greeting;
  if (/무엇을 검색할까요/.test(t)) return EUNRI_VOICE_LINES.search;
  if (/몇 분 뒤에 알려 드릴까요/.test(t)) return EUNRI_VOICE_LINES.timer;
  return '';
}
function playProducedLine(src, seq) {
  stopProducedVoice();
  const a = new Audio(src); producedVoice = a; a.volume = 0.88;
  talkMuteUntil = performance.now() + 1500;
  a.onended = a.onerror = () => { if (seq === talkSeq) { talkMuteUntil = performance.now() + 180; if (typeof scheduleWake === 'function') scheduleWake(700); } if (producedVoice === a) producedVoice = null; };
  const p = a.play(); if (p && p.catch) p.catch(() => {});
  return a;
}

let talkMuteUntil = 0;   // 몽글이가 말하는 동안 자기 목소리를 명령으로 듣지 않게
let talkSeq = 0;
function talk(text) {
  try {
  // 숨김·초점 잃음·금융 폴더·새 버전 확인 중에는 늦게 온 말도 소리 내지 않는다.
  if (document.hidden || micSuspended || !micWindowFocused || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) return;   // 새 버전 확인 중에도 소리 내지 않는다
  try { if (sensitiveFolderOpen()) return; } catch { /* 초기화 전이면 그대로 진행 */ }
  if (!store.voice) return;
  const seq = ++talkSeq;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const clean = text.replace(/["“”]/g, '');
  const produced = producedLineFor(clean);
  if (produced) { playProducedLine(produced, seq); return; }
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'ko-KR';
  if (koVoice) u.voice = koVoice;
  const vp = daepaVoice(); u.pitch = vp.pitch; u.rate = vp.rate;
  // 말이 끝날 때까지 듣기를 막는다. 긴 문장도 중간에 풀리지 않게 상한을 두지 않는다.
  talkMuteUntil = performance.now() + Math.min(900, 260 + clean.length * 55); // 자기 목소리만 거르고, 사용자가 바로 말한 내용은 버리지 않는다
  u.onend = u.onerror = () => {
    if (seq !== talkSeq) return;   // 취소된 옛 발화의 종료 신호가 새 발화의 차단을 풀지 않게
    talkMuteUntil = performance.now() + 180;
    if (typeof scheduleWake === 'function') scheduleWake(700);
  };
  speechSynthesis.speak(u);
  } catch { talkMuteUntil = performance.now() + 250; }
}

// ---------- 돌아다니기 ----------
let W = 76, H = 127;   // 기본 크기: 앱 아이콘보다 조금 큰 정도(화면 너비 약 12~15%). 표정이 보이는 크기
const st = { x: 0, y: 0, tx: 0, ty: 0, mode: 'rest', until: 0, phase: 0, busy: false, jump: null, bonk: 0, pageOffsetX: 0, pageOffsetY: 0, tilt: 0, act: null, speed: 0, vx: 0, vy: 0, run: false, turnStepAt: 0, turnDoneAt: 0, headingX: 0, headingY: 1, walkStartX: 0, walkStartY: 0, lastWalkEndAt: 0, mood: 'idle', onBlock: null, groundTrip: null, gait: null, pace: 0 };
const scrollDodge = { active: false, x: 0, y: 0, timer: null, lastTop: null, lastAt: 0 };
let arriveStayUntil = 0;   // 도착한 뒤 한동안 그 자리에 머문다(바로 되돌아가지 않는다)
const recentTargets = [];  // 최근 목적지. 같은 자리·출발점으로 되돌아가는 왕복을 피한다
let lagSkew = 0, lagSway = 0;   // 귀·망토가 몸보다 늦게 따라오는 흔들림
// 투명 블록 상태: 화면이 2.5초 이상 안정될 때만 stableBlocks가 채워진다.
let stableBlocks = [];
let blockTrip = 0;              // 블록 등반 순번. 0이 아니면 등반 중
const blockTracker = createBlockTracker(BLOCK_STABLE_MS);
let keyboardInset = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 은리 위치(st)는 화면 좌표다. 사진 바탕에서는 무대가 화면 전체라 같지만,
// 검은 배경에서는 무대가 머리글 아래에서 시작하므로, 그릴 때 무대 위치를 빼야
// 아래쪽으로 밀려 잘리거나 아래쪽에만 머무는 일이 없다.
function stageBox() {
  try {
    const r = stageRect();
    if (r && r.width > 0 && r.height > 0) return { left: r.left, top: r.top, w: r.width, h: r.height, bottom: r.top + r.height, right: r.left + r.width };
  } catch { /* 무대를 못 재면 화면 전체로 본다 */ }
  return { left: 0, top: 0, w: innerWidth, h: innerHeight, bottom: innerHeight, right: innerWidth };
}
// 기기 틀(삼성 폰·패드·노트북 테스트)의 화면 좌표 자리. 무대 크기에 맞춰 그린다.
function deviceFrameRectNow() {
  try {
    if (!deviceMode) return null;
    const sb = stageBox();
    const rect = deviceFrameRect(deviceMode, sb.w, sb.h, { topReserve: 54, bottomReserve: 14 });
    if (!rect) return null;
    return { ...rect, x: rect.x + sb.left, y: rect.y + sb.top };
  } catch { return null; }
}
// 은리가 실제로 닿을 수 있는 범위. 목표 고르기·벽 클램프가 같은 함수를 써야
// 벽에서 닿지 않는 목표를 향해 제자리 걷기를 하지 않는다.
function reachableRange() {
  const scale = petScaleNow();
  const visualW = W * scale, visualH = H * scale;
  const insetX = (W - visualW) / 2;
  const padX = 20;   // v117 은리 귀·몸·발이 가장자리에서 잘리지 않게 흔들림·기울임 여유를 넉넉히 둔다
  const offX = clamp(st.pageOffsetX || 0, -28, 28);
  const sb = stageBox();
  const minX = sb.left + padX - insetX - offX;
  const minY = Math.max(safeTop() + 2, sb.top + 6) + 10 - (H - visualH);
  return {
    minX, maxX: Math.max(minX, sb.right - W + insetX - padX - offX),
    // 발밑 번호·그림자가 잘리지 않게 18px 비운다. 키보드 여백은 무대 아래와 겹쳐 두 번 빼지 않는다.
    minY, maxY: Math.max(minY, Math.min(sb.bottom, keyboardInset > 80 ? innerHeight - keyboardInset - 54 : sb.bottom) - H - 46),   // 발밑 안내 알약 자리까지 비운다
  };
}
// min>max로 뒤집힌 범위를 바로잡고, 닿을 수 있는 범위와 겹치는 부분만 남긴다.
function normArea(a) {
  const reach = reachableRange();
  let { minX, maxX, minY, maxY } = a;
  if (minX > maxX) [minX, maxX] = [maxX, minX];
  if (minY > maxY) [minY, maxY] = [maxY, minY];
  minX = Math.max(minX, reach.minX); maxX = Math.min(maxX, reach.maxX);
  minY = Math.max(minY, reach.minY); maxY = Math.min(maxY, reach.maxY);
  if (minX > maxX) { const mid = clamp((minX + maxX) / 2, reach.minX, reach.maxX); minX = maxX = mid; }
  if (minY > maxY) { const mid = clamp((minY + maxY) / 2, reach.minY, reach.maxY); minY = maxY = mid; }
  return { minX, maxX, minY, maxY };
}
let folderPanelRectCache = null;
// 폴더 화면에서 은리가 다닐 길: 패널 아래가 좁으면(가로 화면) 패널 옆 길로 간다.
function folderLane() {
  if (!folderPanelRectCache) {
    const panel = document.querySelector('.folder-panel');
    folderPanelRectCache = panel ? panel.getBoundingClientRect() : { top: 0, bottom: innerHeight * 0.72, left: 0, right: innerWidth, height: innerHeight * 0.72 };
  }
  const rect = folderPanelRectCache;
  const visualH = H;   // 폴더 길도 실제 높이로 계산한다
  let bottomLimitY = Math.max(safeTop() + 2 - (H - visualH), stageBox().bottom - H - 18);   // 발밑까지 무대 안에
  if (screenMode()) bottomLimitY = Math.min(bottomLimitY, Math.max(safeTop() + 2 - (H - visualH), dockSearchTop() - 8 - H));   // 폴더 길에서도 독·검색을 가리지 않는다
  let belowY = Math.min(rect.bottom + 10 - (H - visualH), bottomLimitY);
  // 키보드가 올라오면 패널 아래 길이 키보드 뒤로 숨지 않게 키보드 위로 당긴다.
  if (keyboardInset > 80) belowY = Math.min(belowY, Math.max(safeTop() + 2 - (H - visualH), innerHeight - keyboardInset - H - 8));
  if (bottomLimitY + (H - visualH) - (rect.bottom + 10) >= visualH - 4) {
    return { minX: 26, maxX: Math.max(26, innerWidth - W - 26), y: belowY };
  }
  const leftSpace = rect.left || 0, rightSpace = innerWidth - (rect.right || innerWidth);
  if (Math.max(leftSpace, rightSpace) >= W + 36) {
    const x = leftSpace >= rightSpace ? 18 : innerWidth - W - 18;
    const y = clamp((rect.top || 0) + (rect.height || 0) / 2 - H / 2,
      safeTop() + 2 - (H - visualH), bottomLimitY);
    return { minX: x, maxX: x, y };
  }
  return { minX: 26, maxX: Math.max(26, innerWidth - W - 26),
    y: clamp(belowY, safeTop() + 2 - (H - visualH), bottomLimitY) };
}
// 독 위 검색 표시의 윗자리. 캡처 높이(shotH)가 화면 높이와 달라도
// 실제 화면 아래 독·검색을 가리지 않게 두 기준 중 더 위쪽을 쓴다.
function dockSearchTop() {
  if (!screenMode()) return innerHeight - 18;
  return Math.min(shotH() * 0.885 - 42, innerHeight - 148);
}
// 자율 이동·쉬는 자리에서 가리면 안 되는 자리(독·검색·폴더 칸·폴더 패널).
function petProtectedRects() {
  const rects = [];
  if (document.body.classList.contains('folder-open')) {
    const panel = folderPanelRectCache
      || (document.querySelector('.folder-panel') || {}).getBoundingClientRect?.();
    if (panel) rects.push({ left: panel.left, top: panel.top, w: panel.width, h: panel.height, kind: 'panel' });
    return rects;
  }
  if (deviceMode) {
    const rect = deviceFrameRectNow();
    if (rect) {
      const f = DEVICE_FRAMES[deviceMode];
      rects.push({ left: rect.x, top: rect.y + rect.h - f.bottom + 18, w: rect.w, h: f.bottom - 18, kind: 'dock' });
      rects.push({ left: rect.x + rect.w * 0.18, top: rect.y + f.top - 52, w: rect.w * 0.64, h: 40, kind: 'search' });
    }
    return rects;
  }
  if (screenMode() && homePage === 0) {
    const searchTop = dockSearchTop();
    rects.push({ left: 0, top: searchTop, w: innerWidth, h: innerHeight - searchTop, kind: 'dock' });
    // 위젯도 가린 채 쉬지 않는다(말풍선 보호 영역과 같은 자리).
    rects.push({ left: innerWidth * 0.052, top: shotH() * 0.051, w: innerWidth * 0.426, h: shotH() * 0.222, kind: 'folder' });
    rects.push({ left: innerWidth * (1 - 0.052 - 0.426), top: shotH() * 0.051, w: innerWidth * 0.426, h: shotH() * 0.222, kind: 'folder' });
    // 폴더 칸: 몸이 오래 겹쳐 서지 않게 목표 고르기에서 피한다(지나가는 것은 괜찮다).
    try {
      const size = Math.min(68, Math.max(52, innerWidth * 0.158));
      for (const cell of allHomeCells()) {
        if (cell.kind === 'dock') continue;
        if (!folderAppsAt(cell.key).length && !(typeof VIDEO_HOME_FOLDERS !== 'undefined' && VIDEO_HOME_FOLDERS[cell.key])) continue;
        rects.push({ left: cell.x * innerWidth - size / 2, top: cell.y * shotH() - size / 2, w: size, h: size + 14, kind: 'folder' });
      }
    } catch { /* 폴더 자리를 모르면 독·검색만 피한다 */ }
  } else if (homePage === 1) {
    rects.push({ left: 0, top: innerHeight - 152, w: innerWidth, h: 152, kind: 'dock' });
    rects.push({ left: innerWidth / 2 - 27, top: innerHeight - 152, w: 54, h: 30, kind: 'search' });
  } else if (homePage === 2) {
    // 앱 보관함에서도 아래 독·검색을 가린 채 쉬지 않는다.
    rects.push({ left: 0, top: innerHeight - 152, w: innerWidth, h: 152, kind: 'dock' });
    // 앱 보관함 카드 위에 오래 서지 않게, 보이는 카드 자리를 보호 영역으로 본다.
    try {
      for (const card of document.querySelectorAll('.library-card, .library-search')) {
        const cr = card.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0 && cr.bottom > 0 && cr.top < innerHeight) {
          rects.push({ left: cr.left, top: cr.top, w: cr.width, h: cr.height, kind: 'folder' });
        }
      }
    } catch { /* 카드를 못 재면 검색·독만 피한다 */ }
  }
  return rects;
}
function rectOverlapPx(a, b) {
  const w = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}
// 이 자리에 서면 독·검색·폴더를 얼마나 가리는지(독·검색은 무겁게, 폴더는 가볍게).
function petCoverScore(x, y) {
  const scale = petScaleNow();
  const body = { left: x + (W - W * scale) / 2, top: y + (H - H * scale), w: W * scale, h: H * scale };
  let score = 0;
  for (const r of petProtectedRects()) score += rectOverlapPx(body, r) * (r.kind === 'folder' ? 3 : 8);   // 폴더·카드도 오래 가리지 않게 무겁게 본다
  return score;
}
function area() {
  const r = { width: innerWidth, height: innerHeight };
  // 폴더 화면: 패널 아래 길에서만 오간다. 패널 속 아이콘과 이름을 가리지 않는다.
  if (document.body.classList.contains('folder-open')) {
    const lane = folderLane();
    return normArea({ minX: lane.minX, maxX: lane.maxX, minY: lane.y, maxY: lane.y });
  }
  // 기기 틀(삼성 폰·패드·노트북 테스트): 틀 안에서만, 상태 표시줄·검색·독을 피해 다닌다.
  if (deviceMode) {
    const rect = deviceFrameRectNow();
    const safe = deviceSafeArea(deviceMode, rect, W, H, { keyboardInset, viewportH: r.height });
    if (safe) return normArea(safe);
  }
  const sb = stageBox();
  // 옆 페이지: 동치미 아이콘(위 왼쪽)과 검색 표시·독 폴더(아래)를 피해 가운데 빈 곳을 돌아다닌다.
  if (document.body.dataset.homePage === '1') {
    return normArea({ minX: 22, maxX: Math.max(22, r.width - W - 22),
      minY: safeTop() + 164, maxY: Math.max(safeTop() + 164, sb.bottom - H - 190) });
  }
  // 앱 보관함: 아래쪽에만 머물지 않게 화면 곳곳을 다니되, 쉬는 자리는 카드·검색을 피해 고른다.
  if (document.body.dataset.homePage === '2') {
    return normArea({ minX: 22, maxX: Math.max(22, r.width - W - 22),
      minY: safeTop() + 134, maxY: Math.max(safeTop() + 134, sb.bottom - H - 176) });
  }
  const kbReserve = keyboardInset > 80 ? keyboardInset + 72 : 0;
  if (screenMode()) {
    // 아래쪽에만 머물지 않게 화면 곳곳을 다닌다. 대신 발은 독 위 검색 표시보다
    // 위에 두고, 쉬는 자리는 pickTarget이 폴더 칸을 피해 고른다.
    const minY = Math.max(safeTop() + 98, r.height * 0.14);
    const maxY = Math.max(minY, dockSearchTop() - 8 - H - 42 - kbReserve);   // 안내 알약이 독·검색을 가리지 않게
    return normArea({ minX: 22, maxX: Math.max(22, r.width - W - 22), minY, maxY });
  }
  // 사진 바탕이 없어도 아래쪽에만 머물지 않게 무대 곳곳을 다닌다(머리글은 무대 위에 있다).
  return normArea({ minX: sb.left + 22, maxX: Math.max(sb.left + 22, sb.right - W - 22),
    minY: sb.top + Math.max(24, sb.h * 0.06),
    maxY: Math.min(sb.bottom, keyboardInset > 80 ? innerHeight - keyboardInset - 66 : sb.bottom) - H - 42 });
}
function pickTarget() {
  const a = area();
  // 후보를 여럿 보고 독·검색·폴더를 가장 덜 가리는 자리를 고른다.
  // 너무 가까운 자리만 고르면 멈춘 것처럼 보이니 거리도 함께 본다.
  let best = null, bestScore = Infinity;
  const sinceWalk = performance.now() - (st.lastWalkEndAt || 0);
  for (let i = 0; i < 36; i++) {
    const x = a.minX + Math.random() * Math.max(0, a.maxX - a.minX);
    const y = a.minY + Math.random() * Math.max(0, a.maxY - a.minY);
    const dist = Math.hypot(x - st.x, y - st.y) || 1;
    const dot = ((x - st.x) / dist) * st.headingX + ((y - st.y) / dist) * st.headingY;
    let score = petCoverScore(x, y) + reversePenalty(dot, sinceWalk) + Math.random() * 120;
    if (dot < -0.35 && sinceWalk < 20000) score += 30000;   // 방금 온 반대 방향으로는 되돌아가지 않는다
    if (dot < -0.7) score += 12000;
    if (dist < 115) score += (115 - dist) * 30;                 // 너무 가까우면 제자리에서 파닥인다
    if (dist > 310) score += (dist - 310) * 7;                // 너무 멀면 화면을 가로질러 왕복해 보인다
    if (Math.hypot(x - st.walkStartX, y - st.walkStartY) < 85) score += 5200;   // 왔던 자리로 바로 복귀 금지
    for (const t of recentTargets) if (Math.hypot(x - t.x, y - t.y) < 85) score += 3600;
    if (score < bestScore) { bestScore = score; best = { x, y }; }
  }
  // 무작위 후보가 모두 독·폴더·위젯을 가리면, 격자 후보까지 보고 가장 덜 가리는 자리를 고른다.
  // 안 그러면 비켜나도 또 가리는 자리로 가서 그 자리에 오래 선다.
  if (petCoverScore(best.x, best.y) > 350) {
    for (let gy = 0; gy <= 4; gy++) for (let gx = 0; gx <= 4; gx++) {
      const x = a.minX + (a.maxX - a.minX) * gx / 4;
      const y = a.minY + (a.maxY - a.minY) * gy / 4;
      const score = petCoverScore(x, y) + Math.hypot(x - st.x, y - st.y) * 2;
      if (score < petCoverScore(best.x, best.y) + Math.hypot(best.x - st.x, best.y - st.y) * 2) best = { x, y };
    }
  }
  st.tx = best.x; st.ty = best.y;
  st.walkStartX = st.x; st.walkStartY = st.y;
  { const d = Math.hypot(best.x - st.x, best.y - st.y) || 1;
    st.headingX = (best.x - st.x) / d; st.headingY = (best.y - st.y) / d; }
  st.turnStepAt = performance.now() + turnStepMs(); st.gait = null;   // 출발 전 한 박자 쉬고 45도씩 돈다
  recentTargets.push({ x: best.x, y: best.y });
  if (recentTargets.length > 3) recentTargets.shift();
  // 거리별 3단계: 가까우면 작은 깡충, 조금 멀면 큰 깡충, 너무 멀면 더 큰 깡충으로 뛴다.
  st.pace = paceForDistance(Math.hypot(st.tx - st.x, st.ty - st.y));
  if (st.ty - st.y < -160) st.pace = Math.min(2, st.pace + 1);   // 위로 멀리 갈 때 뒷모습이 오래 보이지 않게 한 단계 빠르게
  st.run = st.pace === 2;
  setFacing(st.tx < st.x);
}
// 혼잣말·쓰다듬을 때 대사 (공유판 2026-12-14 뮤즈 대사 목록 그대로, 표정 함께)
const CHATTER = [
  ['여기는 발밑이 폭신해요.', 'idle'], ['한 바퀴만 더 돌아볼게요.', 'idle'],
  ['새싹이 오늘도 서 있어요.', 'happy'], ['잠깐 앉아서 쉴게요.', 'idle'],
  ['아이콘 사이가 좁네요.', 'think'], ['이쪽 길은 처음 와 봐요.', 'idle'],
  ['통통 뛰면 기분이 나아져요.', 'happy'], ['볼이 조금 따뜻해요.', 'happy'],
  ['조용하면 귀가 더 잘 들려요.', 'listen'], ['무엇을 도와드릴까요?', 'listen'],
  ['발자국이 남는지 볼게요.', 'think'], ['구석도 한 번 살펴볼게요.', 'idle'],
  ['너무 멀리 가지는 않을게요.', 'idle'], ['여기에서 기다리고 있을게요.', 'idle'],
  ['잎이 살랑거리는 느낌이에요.', 'happy'], ['가끔은 멈춰 서도 괜찮아요.', 'idle'],
  ['불러 주시면 바로 갈게요.', 'listen'], ['오늘은 천천히 걸어 볼게요.', 'idle'],
  ['저 아이콘은 동그랗네요.', 'think'], ['쉬었다가 다시 움직일게요, 몽글.', 'happy'],
];
const TOUCH = [
  ['네, 여기 있어요.', 'happy'], ['깜짝 놀랐어요.', 'surprised'], ['살살 눌러 주세요.', 'idle'],
  ['또 눌러 주셨네요.', 'happy'], ['간지러워요, 조금만요.', 'happy'], ['부르셨어요?', 'listen'],
  ['볼이 눌렸어요.', 'surprised'], ['여러 번 누르면 어지러워요.', 'surprised'],
  ['잠깐만 쉬게 해 주세요.', 'sad'], ['네, 듣고 있어요, 몽글.', 'listen'],
];
const OPEN_LINES = ['열어 드릴게요.', '이쪽으로 갈게요.', '찾았어요, 여기예요.', '이 앱이 맞지요?', '문을 열어 드릴게요.'];
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
let lastChatter = 0;
let nextChatterAt = performance.now() + 16000 + Math.random() * 12000;
const DAEPA_SURFACE = 'dalgi';   // 은리는 아이폰 화면 안 테스트 역할
let quietUntil = 0;   // 조용히 하기: 혼잣말만 멈추고 직접 부르면 대답한다
let nextLookAt = performance.now() + 5200 + Math.random() * 5200;
let nextHopAt = performance.now() + 9000 + Math.random() * 9000;
let lookUntil = 0, lookTilt = 0, lookShift = 0, doubleBlinkAt = 0;
let nextMoodAt = performance.now() + 3000;
let danceStart = 0, danceUntil = 0, landUntil = 0;
function dancePet() { if (reducedMotion()) { if (!hearing()) setFace('happy', 900); return; } st.act = null; danceStart = performance.now(); danceUntil = danceStart + 1050; if (!hearing()) setFace('happy', 1050); }
// 듣는 동안에는 서서 듣는다. 걷거나 뛰면서 들으면 두 번 터치한 자리에서 멀어져 버린다.
function hearing() { return listening || !!cmdMode; }
const onboardingEl = $('#onboarding');
function overlayOpen() {
  return !!((sheet && sheet.classList.contains('open')) || (onboardingEl && !onboardingEl.hidden));
}
function canActAlive() {
  return !document.hidden && !st.busy && !hearing() && !st.jump && !pending && !picking && !learning && !(bubbleActions && bubbleActions.children.length && bubble.classList.contains('show'))
    && !document.body.classList.contains('carrying')
    && !(typeof petPressed !== 'undefined' && petPressed)
    && !document.body.classList.contains('show-ask')
    && !document.body.classList.contains('typing')
    && !blockTrip
    && !sensitiveFolderOpen()   // 금융·결제·비밀번호 폴더에서는 자율 이동을 멈춘다
    && !overlayOpen();
}
const reducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const restMs = () => restDuration();   // 대개 0.9~2.2초, 가끔 길게 쉬어 기계처럼 일정하지 않다
// 행동에 맞는 표정: 표정은 행동이 바뀔 때만 바뀌고, 옆·뒷모습에서는 몸 움직임이 함께 바뀐다.
function actionFace() {
  // 공통 모델 자율 모션 표정: 만세·손 흔들기는 기쁘게, 손 핥기는 집중해서,
  // 하품은 졸린 듯이, 두리번거리기는 궁금하게 본다.
  const actKind = st.act ? st.act.kind : '';
  if (!hearing() && !st.jump) {
    if (actKind === 'cheer' || actKind === 'wave') return 'happy';
    if (actKind === 'lick') return 'think';
    if (actKind === 'yawn') return 'sad';
    if (actKind === 'look') return 'think';
  }
  return faceForAction({
    hearing: hearing(),
    jumpH: st.jump ? st.jump.h : 0,
    act: st.act ? st.act.kind : '',
    mode: st.mode, run: st.run, mood: st.mood,
  });
}
let lastAliveKind = '';
let backViewSince = 0;   // 뒷모습이 이어진 시작 시각. 오래 서 있으면 앞을 본다
let lastAsideAt = 0;     // 독·폴더를 가린 자리에서 비켜난 마지막 시각
let placeStayUntil = 0;   // 클릭한 곳·아이콘 곁에 도착한 뒤 머무는 시간. 바로 하단으로 복귀하지 않는다
function stayAtPlace(ms = PLACE_STAY_MS) { placeStayUntil = Math.max(placeStayUntil, performance.now() + ms); }
// 쉬는 시간이 끝나면 다음 행동을 고른다.
// 게임 캐릭터처럼 만세·손 핥기·앉기·점프·두리번거리기·하품·기지개·손 흔들기를
// 표정과 함께 자율적으로 한다. 오래 표정 없이 서 있지 않는다.
// 동작 줄이기에서는 점프·만세·손 흔들기를 빼고 나머지로 나눈다.
function chooseAliveAction(now) {
  const staying = now < placeStayUntil;
  // 화면이 안정돼 발판이 생겼으면 가끔 블록을 점프점프해 올라간다. 자리 머무는 중에는 가지 않는다.
  if (!staying && !reducedMotion() && stableBlocks.length && Math.random() < 0.22 && startBlockTrip()) return;   // 등반은 가끔만, 아이콘을 오래 가리지 않는다
  if (st.onBlock) { descendFromBlock(); return; }   // 블록 위에 남았으면 먼저 빈자리로 내려온다
  st.mood = ['happy', 'happy', 'think', 'listen', 'surprised', 'idle'][Math.floor(Math.random() * 6)];   // 쉬는 표정도 바뀐다
  const kinds = reducedMotion()
    ? [['walk', 22], ['sit', 16], ['look', 14], ['sleep', 10], ['lick', 11], ['yawn', 9]]
    : [['walk', 22], ['sit', 15], ['look', 12], ['wave', 8], ['stretch', 7], ['sleep', 6], ['jump', 6], ['cheer', 7], ['lick', 8], ['yawn', 7]];
  // 직전 행동은 비중을 줄여 같은 행동이 연달아 나오지 않게 한다(공통 핵심 규칙).
  // 자리 머무르기 중에도 만세·손 핥기·하품은 그 자리에서 할 수 있다.
  const stayList = [...stayKinds(kinds), ...kinds.filter(([k]) => ['cheer', 'lick', 'yawn'].includes(k))];
  let kind = chooseAliveKind(staying ? stayList : kinds, lastAliveKind);
  if (kind === 'walk' && now < arriveStayUntil) kind = Math.random() < 0.55 ? 'look' : 'sit';   // 도착 직후에는 다시 걷지 않고 머문다
  lastAliveKind = kind;
  if (kind === 'walk') {
    st.mood = ['think', 'happy', 'idle', 'think'][Math.floor(Math.random() * 4)];
    pickTarget();
    // 자율 이동은 날지 않는다. 멀면 깡충 뛰어서 한 번에 목적지까지 간다(순간 이동처럼 보이지 않게).
    st.mode = 'walk'; pet.classList.add('walking'); return;
  }
  if (kind === 'jump') {
    jumpTo(st.x, st.y, 24, 440);
    st.until = now + 440 + restMs();
    return;
  }
  const dur = kind === 'sit' ? 1700 + Math.random() * 1300
    : kind === 'look' ? 1500 + Math.random() * 700   // 두리번거리기: 좌우를 번갈아 본다
    : kind === 'wave' ? 1100 + Math.random() * 500
    : kind === 'cheer' ? 1200 + Math.random() * 500   // 만세
    : kind === 'lick' ? 1600 + Math.random() * 700    // 손 핥기
    : kind === 'yawn' ? 1500 + Math.random() * 600    // 하품
    : kind === 'stretch' ? 1300 + Math.random() * 600
    : 2000 + Math.random() * 900;   // sleep: 꾸벅이며 쉬되 오래 무표정으로 있지 않는다
  const dir = Math.random() < 0.5 ? -1 : 1;
  st.act = { kind, dir, t0: now, until: now + dur };
  st.until = st.act.until;
  if (kind === 'look') {
    lookUntil = st.act.until;
    lookTilt = dir * (4 + Math.random() * 3);
    lookShift = dir * (3 + Math.random() * 3);
    nextLookAt = now + 6500 + Math.random() * 7000;
  }
}
// ---------- 투명 블록 던전 맵 ----------
// 화면이 2.5초 이상 안정될 때만 기억한 아이콘·폴더·위젯 영역을 발판으로 인식한다.
// 화면 변화·폴더 열닫·키보드·스크롤·터치가 있으면 블록을 버리고 안전한 빈자리로 내려온다.
// 독은 발판으로 쓰지 않고, 민감한 이름의 아이콘·폴더도 발판으로 쓰지 않는다.
let blockTripSeq = 0;
let stableBlockSig = '';
let nextBlockTripAt = 0;   // 등반 뒤에는 한동안 쉬어 아이콘을 오래 가리지 않는다
function blocksEligible() {
  return !deviceMode && screenMode() && homePage === 0 && !document.hidden && keyboardInset <= 80
    && !document.body.classList.contains('folder-open')
    && !document.body.classList.contains('page-open')
    && !document.body.classList.contains('carrying')
    && !document.body.classList.contains('show-ask')
    && !document.body.classList.contains('typing')
    && !overlayOpen() && !pending && !picking && !learning && !sensitiveFolderOpen();
}
function collectBlockRects() {
  const scale = petScaleNow();
  const size = Math.min(68, Math.max(52, innerWidth * 0.158));
  const icons = Object.values(store.icons).filter((ic) => ic && !ic.away);
  const folders = currentFolders();
  const imported = store.videoFolders;
  const slots = store.slots;
  const vacated = vacatedCells();
  const cands = [];
  for (const cell of allHomeCells()) {
    if (cell.kind === 'dock') continue;   // 독은 가리지 않게 발판으로 쓰지 않는다
    const cx = cell.x * innerWidth, cy = cell.y * shotH();
    const seed = (imported && imported[cell.key]) || VIDEO_HOME_FOLDERS[cell.key] || null;
    const seedApps = seed && Array.isArray(seed.apps) ? seed.apps.filter(Boolean) : [];
    const apps = folders[cell.key] && Array.isArray(folders[cell.key].apps) ? folders[cell.key].apps.filter(Boolean) : [];
    const single = icons.find((ic) => ic.single && ic.homeKey === cell.key) || null;
    const nearIcon = icons.find((ic) => Math.hypot(ic.x * innerWidth - cx, ic.y * shotH() - cy) < 24) || null;
    const minis = slots.filter((sl) => isMiniSlot(sl)
      && Math.hypot(sl.x * innerWidth - cx, sl.y * shotH() - cy) < size * 0.62).length;
    if (vacated.has(cell.key) && !single && !apps.length) continue;   // 옮겨 비운 칸은 발판이 아니다
    const isFolder = !single && (apps.length > 0 || seedApps.length > 0 || minis >= 2);
    if (isFolder) continue;   // 폴더는 가리지 않게 발판으로 쓰지 않는다(아이콘·위젯만)
    if (!single && !nearIcon) continue;
    const folderLabel = (folders[cell.key] && folders[cell.key].name) || (seed && seed.name) || '';
    // 폴더 속 앱 이름까지 함께 봐서 금융 앱이 든 폴더는 발판으로 쓰지 않는다.
    const name = [isFolder ? folderLabel : '', ...apps, ...seedApps,
      single ? single.name : '', nearIcon ? nearIcon.name : ''].join(' ');
    cands.push({ id: cell.key, kind: isFolder ? 'folder' : 'icon', name,
      left: cx - size / 2, top: cy - size / 2, w: size, h: size });
  }
  // 큰 글자(시계 숫자·달력 월)도 발판 후보로 본다. 위에 설 여유가 모자라면 filterBlocks가 뺀다.
  for (const [id, sel, name] of [['text-clock', '#live-time', '시계'], ['text-month', '#live-month', '달력']]) {
    const el = document.querySelector(sel);
    if (!el || !el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) cands.push({ id, kind: 'text', name, left: r.left, top: r.top, w: r.width, h: r.height });
  }
  // 위젯(달력·시계)은 넓은 영역이지만 위에 설 여유가 모자라면 filterBlocks가 뺀다.
  const wh = shotH();
  cands.push({ id: 'widget-calendar', kind: 'widget', name: '캘린더',
    left: innerWidth * 0.052, top: wh * 0.051, w: innerWidth * 0.426, h: wh * 0.222 });
  cands.push({ id: 'widget-clock', kind: 'widget', name: '시계',
    left: innerWidth * (1 - 0.052 - 0.426), top: wh * 0.051, w: innerWidth * 0.426, h: wh * 0.222 });
  return filterBlocks(cands, { petW: W * scale, petH: H * scale, safeTop: safeTop(), width: innerWidth, height: innerHeight });
}
function descendFromBlock() {
  st.onBlock = null;
  st.act = null;
  if (st.mode === 'block') st.mode = 'rest';
  st.until = performance.now() + restMs();
  if (pending || picking || learning || document.body.classList.contains('carrying')) return;
  if (st.busy && !hearing()) return;   // 아이콘으로 가는 중이면 그 이동이 먼저다
  const a = area();
  // 하단까지 떨어지지 않고 가까운 빈자리로 내려와 그 자리에서 머문다.
  stayAtPlace(6000);
  jumpTo(clamp(st.x, a.minX, Math.max(a.minX, a.maxX)), clamp(st.y + 36, a.minY, a.maxY), 44, 440);
}
function disturbBlocks({ descend = true, keepBlock = false } = {}) {
  blockTracker.disturb(performance.now());
  stableBlocks = [];
  stableBlockSig = '';
  blockTripSeq += 1;   // 진행 중이던 등반은 버린다
  blockTrip = 0;
  st.act = null;
  if (st.mode === 'block') st.mode = 'rest';
  if (st.onBlock && !keepBlock) {
    if (descend) descendFromBlock();
    else st.onBlock = null;
  }
}
function blockJumpOpts() {
  const s = petScaleNow();
  return { maxJumpUp: Math.round(H * s * 1.75), maxJumpSide: Math.round(Math.max(130, innerWidth * 0.38)) };
}
function startBlockTrip() {
  if (!stableBlocks.length || blockTrip || performance.now() < nextBlockTripAt || !blocksEligible()) return false;
  const from = { x: st.x + W / 2, y: st.y + H };
  const opts = blockJumpOpts();
  const ids = reachableBlockIds(stableBlocks, from, opts).filter((id) => id !== st.onBlock);
  if (!ids.length) return false;   // 갈 수 있는 블록이 없으면 무리하지 않는다
  const sorted = ids.map((id) => stableBlocks.find((b) => b.id === id)).sort((a, b) => a.top - b.top);
  const pick = sorted[Math.floor(Math.pow(Math.random(), 1.4) * sorted.length)] || sorted[0];
  const path = planBlockPath(stableBlocks, from, pick.id, opts);
  if (!path || !path.length) return false;
  runBlockTrip(path);
  return true;
}
async function runBlockTrip(path) {
  const seq = ++blockTripSeq;
  blockTrip = seq;
  st.mode = 'block';
  st.act = null;
  pet.classList.remove('walking');
  const aliveTrip = () => seq === blockTripSeq && blocksEligible() && !st.busy && !hearing();   // 듣는 동안에는 블록 점프도 멈춘다
  const standOn = (b) => {
    const tx = clamp(b.left + b.w / 2 - W / 2, 2, Math.max(2, innerWidth - W - 2));
    const ty = b.top - H;
    const dist = Math.hypot(tx - st.x, ty - st.y);
    return jumpTo(tx, ty, Math.max(34, Math.min(72, (st.y - ty) + 44)),
      Math.round(Math.max(340, Math.min(560, 320 + dist * 0.55))));
  };
  try {
    for (const b of path) {           // 낮은 블록부터 점프점프해서 올라간다
      if (!aliveTrip()) return;
      await standOn(b);
      if (!aliveTrip()) return;
      st.onBlock = b.id;
      await wait(180 + Math.random() * 220);
    }
    if (!aliveTrip()) return;
    // 꼭대기 놀이는 매번 같은 순서가 아니다. 앉기·둘러보기·손흔들기·기지개를 섞어 두 가지를 한다.
    const topActs = ['sit', 'look', 'wave', 'stretch', 'cheer', 'lick', 'yawn'].sort(() => Math.random() - 0.5).slice(0, 2);   // 꼭대기에서 앉아 놀기·만세·손 핥기·하품도 섞는다
    for (const topKind of topActs) {
      if (!aliveTrip()) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const dur = topKind === 'sit' ? 1300 + Math.random() * 700 : topKind === 'lick' || topKind === 'yawn' ? 1400 + Math.random() * 500 : 1000 + Math.random() * 500;
      st.act = { kind: topKind, dir, t0: performance.now(), until: performance.now() + dur };
      if (topKind === 'look') { lookUntil = performance.now() + dur; lookTilt = dir * 5; lookShift = dir * 4; }
      await wait(dur);
    }
    if (!aliveTrip()) return;
    st.act = null;
    if (!reducedMotion() && Math.random() < 0.7) { await jumpTo(st.x, st.y, 22, 400); if (!aliveTrip()) return; }
    // 앉았다가 점프해서 왔던 길을 거꾸로 내려오고, 마지막은 빈자리로 내려온다.
    st.act = { kind: 'sit', dir: 1, t0: performance.now(), until: performance.now() + 700 };
    await wait(700);
    if (!aliveTrip()) return;
    st.act = null;
    setFace('surprised', 650);
    for (const b of path.slice(0, -1).reverse()) {
      if (!aliveTrip()) return;
      await standOn(b);
      if (!aliveTrip()) return;
      st.onBlock = b.id;
      await wait(120 + Math.random() * 140);
    }
    if (!aliveTrip()) return;
    const a = area();
    // 마지막 착지도 하단이 아니라 가까운 빈자리다. 그 자리에서 둘러보며 머문다.
    stayAtPlace(7000);
    await jumpTo(clamp(st.x, a.minX, Math.max(a.minX, a.maxX)), clamp(st.y + 36, a.minY, a.maxY), 46, 460);
    st.onBlock = null;
  } finally {
    if (seq === blockTripSeq) {
      blockTrip = 0;
      st.act = null;
      if (st.mode === 'block') st.mode = 'rest';
      st.until = performance.now() + restMs();
      st.mood = Math.random() < 0.3 ? 'happy' : 'idle';
      nextBlockTripAt = performance.now() + 18000 + Math.random() * 10000;
    }
  }
}
function updateBlocks() {
  if (!blocksEligible()) {
    if (stableBlocks.length || blockTrip || st.onBlock) disturbBlocks();
    else blockTracker.disturb(performance.now());
    return;
  }
  const cands = collectBlockRects();
  const sig = `${innerWidth}x${innerHeight}|` + cands.map((b) => `${b.id}:${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.w)}x${Math.round(b.h)}:${b.name || ''}`).join(';');
  if (blockTracker.observe(sig, performance.now())) {
    stableBlocks = cands;
    stableBlockSig = sig;
  } else if (stableBlocks.length && sig !== stableBlockSig) {
    disturbBlocks();   // 블록이 움직이거나 사라지면 허공에 남지 않고 내려온다
  }
}
setInterval(updateBlocks, 400);
// 터치·스크롤은 화면이 바뀔 수 있다는 신호다. 블록을 버리고, 버튼 누름을 방해하지 않게 비켜난다.
// 은리 몸이나 말풍선 버튼을 누른 경우에는 그 자리에서 듣기·선택이 먼저라 내려오지 않는다.
document.addEventListener('pointerdown', (e) => {
  if (e.isTrusted) noteFastInput();
  const keep = !!(e.target.closest && e.target.closest('#pet, #bubble-actions, #settings, #ask, #onboarding'));
  disturbBlocks({ descend: !keep, keepBlock: keep });
}, { capture: true });
document.addEventListener('scroll', (e) => {
  const keep = !!(e.target && e.target.closest && e.target.closest('#bubble'));
  disturbBlocks({ descend: !keep, keepBlock: keep });
  if (!keep) dodgeForScroll(e);   // 스크롤 중에는 즉시 가장자리로 비켜 화면을 가리지 않는다
}, { capture: true, passive: true });
function dodgeForScroll(e) {
  const now = performance.now();
  const t = e && e.target;
  const top = t === document ? scrollY : (t && typeof t.scrollTop === 'number' ? t.scrollTop : null);
  if (top !== null && scrollDodge.lastTop !== null && now > scrollDodge.lastAt) {
    if (Math.abs(top - scrollDodge.lastTop) / Math.max(1, now - scrollDodge.lastAt) > 1.2) noteFastInput(true);   // 빠른 스크롤
    else noteFastInput();
  } else noteFastInput();
  if (top !== null) { scrollDodge.lastTop = top; scrollDodge.lastAt = now; }
  clearTimeout(scrollDodge.timer);
  // 멈춘 뒤 650ms 지나면 원래 자리로 자연스럽게 걸어 돌아온다.
  scrollDodge.timer = setTimeout(returnFromScrollDodge, 650);
  if (document.hidden || hearing() || st.busy || pending || picking || learning || sensitiveFolderOpen() || overlayOpen()) return;
  hideHintBubble();
  if (!scrollDodge.active) { scrollDodge.active = true; scrollDodge.x = st.x; scrollDodge.y = st.y; }
  const a = area();
  const edgeX = (st.x - a.minX < a.maxX - st.x) ? a.minX : a.maxX;   // 가까운 가장자리
  const edgeY = clamp(st.y, a.minY, a.maxY);
  if (Math.hypot(edgeX - st.x, edgeY - st.y) < 24) return;   // 이미 가장자리면 그대로
  if (st.jump && Math.hypot(st.jump.tx - edgeX, st.jump.ty - edgeY) < 30) return;   // 이미 그 가장자리로 비키는 중이면 다시 시작하지 않는다(연속 스크롤에도 즉시 움직임)
  st.act = null; placeStayUntil = 0; st.mode = 'rest'; st.gait = null; st.tx = edgeX; st.ty = edgeY; pet.classList.remove('walking');
  // 걷기로 늦게 따라가지 않고 짧게 톡 비켜난다(빠른 스크롤에도 화면을 가리지 않게).
  jumpTo(edgeX, edgeY, 30, isFastUser() ? 170 : 230);
}
function returnFromScrollDodge() {
  if (!scrollDodge.active) return;
  scrollDodge.active = false;
  if (document.hidden || hearing() || st.busy || pending || picking || learning || sensitiveFolderOpen() || overlayOpen()) { showHintBubble(); return; }
  const a = area();
  const tx = clamp(scrollDodge.x, a.minX, a.maxX), ty = clamp(scrollDodge.y, a.minY, a.maxY);
  if (Math.hypot(tx - st.x, ty - st.y) < 28) { showHintBubble(); return; }
  walkToGround(tx, ty).then(() => showHintBubble());
}

let nextBlinkAt = performance.now() + 1800, blinkUntil = 0;
const LINES = ['몽글', '산책 중이에요', '불러 주세요', '몽글몽글'];
let last = performance.now();
const setDataset = (el, key, value) => { if (el.dataset[key] !== value) el.dataset[key] = value; };
const setStyle = (el, prop, value) => { if (el.style[prop] !== value) el.style[prop] = value; };
function tickFrame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let lift = 0, sx = 1, sy = 1, swayX = 0, bodyTilt = 0;
  let aliveCache = null;
  const alive = () => (aliveCache === null ? (aliveCache = canActAlive()) : aliveCache);
  let areaCache = null;
  const frameArea = () => (areaCache === null ? (areaCache = area()) : areaCache);
  if (st.jump) {
    // 포물선 점프
    const j = st.jump, p = Math.min(1, (now - j.t0) / j.dur), e = jumpEase(p);
    st.x = j.fx + (j.tx - j.fx) * e; st.y = j.fy + (j.ty - j.fy) * e;
    lift = jumpLift(p, j.h);
    const js = jumpSquash(p); sx = js.sx; sy = js.sy;
    bodyTilt = Math.sin(Math.PI * p) * (j.tx >= j.fx ? 4 : -4);
    if (p >= 1) { st.jump = null; landUntil = now + 320; const ls = landSquash(0); sx = ls.sx; sy = ls.sy; j.done(); }
  } else if (now < st.bonk) {
    // 아이콘을 툭 치는 순간
    lift = -8; sx = 1.12; sy = 0.82;
  } else if (!st.jump && !blockTrip && !st.onBlock && alive() && st.mode !== 'walk'
      && now - lastAsideAt > 6000 && now - (st.asideCheckAt || 0) > 450
      && (st.asideCheckAt = now, petCoverScore(st.x, st.y) > (now >= Math.max(placeStayUntil, arriveStayUntil) ? 350 : 1400))) {
    // 지나가는 중(걷기)에는 비켜나기를 새로 고르지 않는다. 걷는 도중 목표를 바꾸면
    // 방향이 갑자기 꺾여 위치가 튀어 보인다. 도착해서 쉬기 시작하면 그때 비켜난다.
    // 독·검색·폴더·카드를 가린 채 쉬고 있으면 덜 가리는 자리로 비켜난다.
    // 클릭한 자리 머무르기 중에도 강하게 가리면 기다리지 않는다.
    lastAsideAt = now;
    placeStayUntil = 0;
    st.act = null;
    pickTarget(); st.mode = 'walk'; pet.classList.add('walking');
  } else if (!hearing() && screenMode() && !blockTrip && !st.onBlock && st.mode !== 'walk' && now >= Math.max(placeStayUntil, arriveStayUntil) && !document.body.classList.contains('carrying') && !pending && !picking && !learning && !document.body.classList.contains('folder-open')
      && !document.body.classList.contains('page-open') && (st.y < frameArea().minY - 2 || st.y > frameArea().maxY + 2)) {
    // 오래 쉰 뒤에야 빈 공간으로 천천히 걸어 돌아간다(뛰지 않는다).
    // 클릭한 곳·아이콘 곁에서는 placeStayUntil까지 그 자리에서 둘러보고 앉는다.
    st.act = null;
    pickTarget(); st.mode = 'walk'; pet.classList.add('walking');
  } else if (hearing() && !st.groundTrip && (st.mode === 'walk' || st.act)) {
    // 듣는 동안 정지: 가던 길을 버리고 그 자리에서 앞을 보고 서서 듣는다.
    st.mode = 'rest'; st.act = null; st.gait = null; st.speed = 0; st.vx = 0; st.vy = 0; st.run = false;
    st.tx = st.x; st.ty = st.y; st.until = Math.max(st.until || 0, now + 1800);
    pet.classList.remove('walking');
    requestView('front');
  } else if (st.mode === 'walk' && (alive() || st.groundTrip)) {
    // 토끼 깡충 보행: 목적지를 한 번 정하면 그 직선으로만 간다.
    // ① 제자리에서 45도씩(한 칸 95ms) 돌되, 마지막 한 칸부터는 웅크리며 출발을 겹친다
    // ② 웅크리기(땅, 위치 고정)
    // ③ 공중에서만 전진 ④ 착지 눌림(땅, 위치 고정) ⑤ 회복. 땅에 닿은 동안은
    // 위치가 1px도 움직이지 않으므로 그림이 미끄러져 보일 수 없다.
    if (!st.gait) {
      const wa = frameArea();
      const tx = clamp(st.tx, wa.minX, wa.maxX), ty = clamp(st.ty, wa.minY, wa.maxY);
      const d0 = Math.hypot(tx - st.x, ty - st.y);
      st.gait = { tx, ty, view: desiredViewIndex(tx - st.x, ty - st.y, VIEWS.indexOf(currentView)),
        hopT0: 0, hx: st.x, hy: st.y, ex: st.x, ey: st.y, readyAt: 0,
        pace: paceForDistance(d0), total: d0, hops: 0, spec: GAIT_PACES[paceForDistance(d0)] };
      st.pace = st.gait.pace; st.run = st.pace === 2;
      st.tx = tx; st.ty = ty;
      if (d0 < 3) st.gait.view = VIEWS.indexOf(currentView);
      // 걷기 회전은 이 블록이 맡는다. 쉬는 동안 걸어 둔 앞모습 회전 타이머와 겹치지 않게 끈다.
      clearTimeout(viewTurnTimer); viewTurnTimer = null; viewTurnTarget = currentView;
      st.turnStepAt = now + turnStepMs();   // 첫 칸도 한 박자 보여 준 뒤 45도씩 돈다(빠른 모드 42ms)
    }
    const g = st.gait;
    // 45도 한 칸씩, 한 칸에 95ms. 앞→옆은 앞45를 거쳐 약 190ms에 옆모습이 된다.
    if (viewTurnDiff(VIEWS.indexOf(currentView), g.view) !== 0 && now >= st.turnStepAt) {
      setView(VIEWS[nextTurnIndex(VIEWS.indexOf(currentView), g.view)]);
      st.turnStepAt = now + turnStepMs();
    }
    const turn = viewTurnDiff(VIEWS.indexOf(currentView), g.view);
    if (Math.abs(turn) > 1) {
      // 두 칸 이상 남았을 때만 제자리에서 돈다. 완전히 멈추지 않게 다음 칸까지
      // 웅크림이 차오르고 몸이 도는 쪽으로 기운다(위치는 땅에 고정, 미끄러지지 않는다).
      st.vx = 0; st.vy = 0; st.speed = 0;
      const p = clamp(1 - (st.turnStepAt - now) / turnStepMs(), 0, 1);
      lift = -1.6 * p; sx *= 1 + 0.06 * p; sy *= 1 - 0.09 * p;
      bodyTilt += Math.sign(turn) * (2.6 + 1.6 * p);
      swayX += Math.sign(turn) * 1.2;
    } else {
      // 마지막 한 칸(또는 다 돈 뒤): 도는 동안 웅크리며 천천히 출발한다.
      // 공중 전진은 아래에서 방향이 다 맞은 뒤에만 시작하므로 뒤로 걷지 않는다.
      // 뒷모습이 오래 이어지면 한 단계 올려 빨리 끝낸다(아래 backView 처리에서 st.pace를 올린다).
      const spec = GAIT_PACES[Math.max(g.pace, Math.min(2, st.pace || 0))];
      const fast = isFastUser();
      const stride = spec.stride * (fast ? [1.15, 1.28, 1.4][spec === GAIT_PACES[2] ? 2 : spec === GAIT_PACES[1] ? 1 : 0] : 1);   // 빠른 모드: 보폭↑
      const hopDur = spec.hopDur * (fast ? [0.8, 0.68, 0.56][spec === GAIT_PACES[2] ? 2 : spec === GAIT_PACES[1] ? 1 : 0] : 1);   // 빠른 모드: 박자↑(뛰기 가장 빠르게)
      if (!g.hopT0) {
        const dx = g.tx - st.x, dy = g.ty - st.y, d = Math.hypot(dx, dy);
        if (d < 2.5) {
          // 도착: 정확히 목적지에 서서 한동안 머문다. 바로 되돌아가지 않는다.
          st.x = g.tx; st.y = g.ty; st.mode = 'rest'; st.gait = null;
          st.speed = 0; st.vx = 0; st.vy = 0; st.run = false; st.lastWalkEndAt = now;
          arriveStayUntil = now + 3600 + Math.random() * 2200;
          if (st.groundTrip) { const gt = st.groundTrip; st.groundTrip = null; gt.done(); }
          st.until = now + restMs() + 2600 + Math.random() * 1800;
          st.mood = ['happy', 'think', 'listen', 'happy'][Math.floor(Math.random() * 4)];
          pet.classList.remove('walking');
          setTimeout(showHintBubble, 500);
          if (Math.random() < 0.12 && !hearing() && now >= quietUntil && !bubble.classList.contains('show') && !document.body.classList.contains('folder-open')) {
            say(LINES[Math.floor(Math.random() * LINES.length)], { ms: 2000, speak: false });
          }
        } else {
          // 출발·도착 가감속: 첫 깡충은 짧게(55%)→둘째 82%→이후 100%로 붙고,
          // 마지막 깡충은 남은 거리만큼만 가며 시간을 늘려(×1.3) 부드럽게 착지한다.
          const ramp = g.hops === 0 ? 0.88 : 1; // 첫 깡충부터 답답하게 줄이지 않는다   // 빠른 모드에서는 첫 깡충부터 크게
          const len = Math.min(stride * ramp, d);
          const lastHop = d <= stride * ramp + 0.5;
          g.spec = spec; g.hops += 1;
          g.hx = st.x; g.hy = st.y;
          g.ex = st.x + dx / d * len; g.ey = st.y + dy / d * len;
          g.hopT0 = now;
          g.hopDur = hopDur * (0.55 + 0.45 * len / stride) * (lastHop && g.hops > 1 ? 1.08 : 1);
          g.dirX = dx / d; g.dirY = dy / d;
        }
      }
      if (g.hopT0) {
        let p = Math.min(1, (now - g.hopT0) / g.hopDur);
        // 마지막 칸이 아직 도는 중이면 웅크린 채 기다리고, 방향이 맞은 뒤에만 공중으로 뜬다.
        const crouchFrac = (g.spec || GAIT_PACES[0]).crouch;
        if (p >= crouchFrac && viewTurnDiff(VIEWS.indexOf(currentView), g.view) !== 0) {
          g.hopT0 = now - crouchFrac * g.hopDur; p = crouchFrac;
        }
        const prevX = st.x, prevY = st.y;
        const sp = g.spec || GAIT_PACES[0];
        const crouchEnd = sp.crouch, airEnd = sp.crouch + sp.air, landEnd = airEnd + (1 - airEnd) * 0.62;
        if (p < crouchEnd) {                          // 웅크리기: 땅에 붙어 위치 고정, 다리·몸 눌림은 단계별
          const q = p / crouchEnd, e = q * q * (3 - 2 * q);
          st.x = g.hx; st.y = g.hy; lift = -(1.4 + sp.squash * 6) * e;
          sy *= 1 - sp.squash * e; sx *= 1 + sp.squash * 0.72 * e;
          bodyTilt += g.dirX * sp.tilt * 0.45 * e;
        } else if (p < airEnd) {                      // 공중: 이때만 전진한다(뛰기는 공중 비율이 가장 길다)
          const q = (p - crouchEnd) / sp.air;
          const e = q - Math.sin(2 * Math.PI * q) / (2 * Math.PI) * 0.30;   // 뜰 때·내릴 때 느리고 가운데 빠르다
          st.x = g.hx + (g.ex - g.hx) * e;
          st.y = g.hy + (g.ey - g.hy) * e;
          lift = Math.sin(Math.PI * q) * sp.lift;
          const stretch = Math.sin(Math.PI * q);
          sy *= 1 + sp.stretch * stretch; sx *= 1 - sp.stretch * 0.66 * stretch;
          bodyTilt += g.dirX * sp.tilt * stretch;
          swayX += Math.sin(Math.PI * q) * g.dirX * sp.sway;
        } else if (p < landEnd) {                     // 착지 눌림: 발이 닿고 위치 고정, 빠를수록 깊게 눌린다
          const q = (p - airEnd) / (landEnd - airEnd), e = Math.sin(Math.PI * Math.min(1, q * 1.15));
          st.x = g.ex; st.y = g.ey; lift = 0;
          sy *= 1 - (sp.squash + 0.03) * e; sx *= 1 + (sp.squash + 0.03) * 0.75 * e;
          bodyTilt -= g.dirX * sp.tilt * 0.32 * e;
        } else {                                      // 회복: 다음 깡충 준비(뛰기는 짧게, 걷기는 여유 있게)
          const q = (p - landEnd) / (1 - landEnd);
          st.x = g.ex; st.y = g.ey; lift = 0;
          sy *= 0.97 + 0.03 * q; sx *= 1.02 - 0.02 * q;
        }
        st.vx = dt > 0 ? (st.x - prevX) / dt : 0;     // 귀·망토 늦은 흔들림은 실제 속도를 따른다
        st.vy = dt > 0 ? (st.y - prevY) / dt : 0;
        st.speed = Math.hypot(st.vx, st.vy);
        st.phase = p;
        if (p >= 1) { g.hopT0 = 0; st.x = g.ex; st.y = g.ey; }
      }
    }
  } else if (st.act && alive() && now >= st.act.until) {
    // 행동이 끝나면 0.9~2.2초 쉬고 다음 행동을 고른다.
    st.act = null;
    st.mode = 'rest';
    st.until = now + restMs() + 800;
  } else if (st.mode === 'rest' && !st.act && alive() && now > st.until) {
    chooseAliveAction(now);
  }
  // 가만히 있을 때 가끔 혼잣말 (숨 쉬는 느낌 + 살아 있는 느낌)
  if (alive() && !hearing() && now >= quietUntil && !bubble.classList.contains('show') && !document.body.classList.contains('folder-open') && now >= nextChatterAt) {
    const [line, face] = pickOne(CHATTER);
    lastChatter = now;
    nextChatterAt = now + 30000 + Math.random() * 25000;
    setFace(face, 3200);
    say(line, { ms: screenMode() ? 2200 : 3000, speak: false });
  }
  // 쉬는 동안에도 표정은 2~4초마다 살짝 바뀐다. 무표정·뒷모습으로 오래 서 있지 않는다.
  // 바쁜 상태로 쉬고 있어도(안내 대기 등) 표정은 이어서 바뀐다.
  if (!document.hidden && st.mode === 'rest' && now >= nextMoodAt && now >= explicitFaceUntil) {
    const moods = ['happy', 'think', 'listen', 'happy', 'surprised', 'think'];   // 무표정으로 오래 머물지 않는다
    st.mood = moods[Math.floor(Math.random() * moods.length)];
    nextMoodAt = now + 2000 + Math.random() * 2000;
  }
  // 가끔 고개를 살짝 기울여 둘러보고 표정을 바꾼다. 아이콘 위로 가지는 않는다.
  const canLook = !document.hidden && (!st.busy || hearing()) && !st.jump && !pending && !picking && !learning
    && !document.body.classList.contains('carrying') && !overlayOpen();
  if (canLook && st.mode === 'rest' && now >= nextLookAt) {
    lookUntil = now + 1100 + Math.random() * 900;
    lookTilt = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
    lookShift = Math.sign(lookTilt) * (3 + Math.random() * 3);
    nextLookAt = now + 6500 + Math.random() * 7000;
    // 표정은 행동 연동(actionFace)이 정한다. 여기서 따로 바꾸지 않는다.
  }
  if (!reducedMotion() && alive() && st.mode === 'rest' && !st.act && now >= nextHopAt && (!bubble.classList.contains('show') || hearing())) {
    nextHopAt = now + 17000 + Math.random() * 15000;
    jumpTo(st.x, st.y, 20, 420);
    st.until = Math.max(st.until, now + 420 + restMs());
  }
  // 행동 표정 연동 (일부러 정한 표정이 유지되는 동안은 건드리지 않는다)
  if (now >= explicitFaceUntil && (alive() || hearing() || st.jump || st.groundTrip || st.mode === 'rest' || st.act)) {
    const want = actionFace();
    if (want !== currentFace) setFace(want);
  }
  // 걷는 방향에 맞는 몸을 보여 준다. 45도마다 여덟 방향(앞·앞좌·왼쪽·뒤좌·뒤·뒤우·오른쪽·앞우), 멈추면 앞모습.
  if (now < danceUntil || now < st.bonk) requestView('front');
  else if (st.jump) {
    requestView(viewFor(st.jump.tx - st.jump.fx, st.jump.ty - st.jump.fy));
  } else if (st.mode === 'walk' && alive()) {
    // 걷기 블록에서 방향 전환까지 처리한다. 여기서 한 번에 바꾸면 뒤로 걷는 것처럼 보인다.
  } else if (st.act && st.act.kind === 'look') {
    // 한쪽을 보고 앞45도로 돌아온다. 좌우를 번갈아 보면 왕복처럼 보인다.
    const lookP = (now - st.act.t0) / Math.max(1, st.act.until - st.act.t0);
    requestView(lookP < 0.62
      ? (st.act.dir < 0 ? 'sideLeft' : 'sideRight')
      : (st.act.dir < 0 ? 'front_left_45' : 'front_right_45'));
  }
  else if (st.mode === 'rest' || (st.act && ['sit', 'wave', 'sleep', 'stretch', 'cheer', 'lick', 'yawn'].includes(st.act.kind))) requestView('front');
  // 뒷모습(back·뒤 45도)으로 1.4초 넘게 서 있으면, 걷는 중이 아닐 때 앞을 본다.
  if (currentView.startsWith('back')) {
    if (!backViewSince) backViewSince = now;
    else if (now - backViewSince > 1400 && !st.jump && !st.groundTrip && st.mode !== 'walk' && st.mode !== 'block') requestView('front');
    else if (now - backViewSince > 1200 && st.mode === 'walk' && !st.jump) {
      // 위로 오래 걸을 때는 한 단계 빠르게 바꿔 뒷모습 구간을 짧게 끝낸다.
      st.pace = Math.min(2, (st.pace || 0) + 1); st.run = st.pace === 2;
    }
  } else backViewSince = 0;
  // 가만히 있을 때도 숨 쉬듯 부드럽게 움직이고, 가끔 눈을 깜빡인다
  if (!st.jump && !(now < st.bonk)) {
    // 호흡은 여기서만 만든다(CSS 호흡과 겹치면 두 박자가 어긋나 흔들린다).
    // 표정마다 박자를 달리해 옆·뒷모습에서도 기분이 느껴지게 한다.
    const breathDiv = currentFace === 'happy' ? 560 : currentFace === 'sad' ? 1150
      : currentFace === 'surprised' ? 520 : currentFace === 'think' ? 950
      : currentFace === 'listen' ? 700 : 880;
    const breathe = Math.sin(now / breathDiv);
    lift += breathe * 2.4;
    sx *= 1 + breathe * 0.016;
    sy *= 1 - breathe * 0.018;
    if (st.mode === 'rest') {
      swayX += Math.sin(now / 1650) * 1.8;
      bodyTilt += Math.sin(now / 1650) * 1.1;
    }
    if (now > nextBlinkAt) { blinkUntil = now + 140; nextBlinkAt = now + 2400 + Math.random() * 2600; if (Math.random() < 0.18) doubleBlinkAt = now + 330; }
    if (doubleBlinkAt && now >= doubleBlinkAt) { blinkUntil = now + 120; doubleBlinkAt = 0; }
    if (now < blinkUntil) { sy *= 0.982; sx *= 1.008; }
  }
  if (now < landUntil && !st.jump) {
    const ls = landSquash(1 - (landUntil - now) / 320);
    sx *= ls.sx; sy *= ls.sy; lift += ls.lift;
  }
  if (now < danceUntil && !st.jump && !hearing()) {
    const dp2 = Math.min(1, (now - danceStart) / 1050);
    const beat = Math.sin(dp2 * Math.PI * 6);
    lift += Math.abs(Math.sin(dp2 * Math.PI * 3)) * 21;
    bodyTilt += beat * 9;
    swayX += beat * 5;
    sx *= 1 + Math.cos(dp2 * Math.PI * 6) * 0.055;
    sy *= 1 - Math.cos(dp2 * Math.PI * 6) * 0.065;
  }
  if (st.act && st.act.kind === 'wave' && !st.jump) {
    // 손흔들기: 몸을 좌우로 흔들며 반갑게 인사한다
    const k = clamp(Math.min((now - st.act.t0) / 260, (st.act.until - now) / 260), 0, 1);
    const e = k * k * (3 - 2 * k);
    const wave = Math.sin(now / 95);
    bodyTilt += wave * 7 * e;
    swayX += wave * 4 * e;
    lift += Math.abs(Math.sin(now / 190)) * 6 * e;
  }
  if (st.act && st.act.kind === 'sleep' && !st.jump) {
    // 졸기: 천천히 눌리며 고개가 꾸벅인다
    const k = clamp(Math.min((now - st.act.t0) / 520, (st.act.until - now) / 520), 0, 1);
    const e = k * k * (3 - 2 * k);
    sy *= 1 - 0.11 * e;
    sx *= 1 + 0.045 * e;
    lift -= 3 * e;
    bodyTilt += (2.5 + Math.sin(now / 780) * 2.2) * e;
    swayX += Math.sin(now / 780) * 1.4 * e;
  }
  if (st.act && st.act.kind === 'sit' && !st.jump) {
    // 앉기: 천천히 눌리며 앉고, 끝날 때 천천히 일어난다.
    const k = clamp(Math.min((now - st.act.t0) / 380, (st.act.until - now) / 380), 0, 1);
    const e = k * k * (3 - 2 * k);
    sy *= 1 - 0.14 * e;
    sx *= 1 + 0.055 * e;
    lift -= 3.5 * e;
    bodyTilt += Math.sin(now / 620) * 1.6 * e;
    swayX += Math.sin(now / 620) * 1.2 * e;
  }
  if (st.act && st.act.kind === 'cheer' && !st.jump) {
    // 만세: 양손을 번쩍 든 것처럼 몸을 위로 쭉 늘리고 통통 뛴다.
    const k = clamp(Math.min((now - st.act.t0) / 240, (st.act.until - now) / 240), 0, 1);
    const e = k * k * (3 - 2 * k);
    const bounce = Math.abs(Math.sin((now - st.act.t0) / 150));
    lift += (7 + bounce * 11) * e;
    sy *= 1 + 0.075 * e;
    sx *= 1 - 0.035 * e;
    bodyTilt += Math.sin((now - st.act.t0) / 150) * 4.5 * e;
  }
  if (st.act && st.act.kind === 'lick' && !st.jump) {
    // 손 핥기: 한쪽으로 살짝 기울어 손을 입 쪽으로 가져간 듯 작게 까딱인다.
    const k = clamp(Math.min((now - st.act.t0) / 320, (st.act.until - now) / 320), 0, 1);
    const e = k * k * (3 - 2 * k);
    const lickWave = Math.sin((now - st.act.t0) / 130);
    bodyTilt += (st.act.dir * 6 + lickWave * 2.2) * e;
    swayX += st.act.dir * 3.5 * e;
    lift += Math.abs(lickWave) * 2.2 * e;
    sy *= 1 - 0.035 * e;
    sx *= 1 + 0.02 * e;
  }
  if (st.act && st.act.kind === 'yawn' && !st.jump) {
    // 하품: 천천히 눌리며 고개를 뒤로 젖힌 듯 기울고, 끝날 때 천천히 돌아온다.
    const k = clamp(Math.min((now - st.act.t0) / 520, (st.act.until - now) / 520), 0, 1);
    const e = k * k * (3 - 2 * k);
    sy *= 1 - 0.07 * e;
    sx *= 1 + 0.04 * e;
    lift -= 2 * e;
    bodyTilt += (-3.5 + Math.sin(now / 700) * 1.6) * e;
  }
  if (st.act && st.act.kind === 'look' && !st.jump) {
    bodyTilt += st.act.dir * 3.4;
    swayX += st.act.dir * 2.2;
    lift += Math.abs(Math.sin(now / 340)) * 1.3;
  }
  if (st.act && st.act.kind === 'stretch' && !st.jump) {
    // 기지개: 위로 쭉 늘어나며 살짝 흔들리고, 끝날 때 천천히 돌아온다.
    const k = clamp(Math.min((now - st.act.t0) / 420, (st.act.until - now) / 420), 0, 1);
    const e = k * k * (3 - 2 * k);
    sy *= 1 + 0.085 * e;
    sx *= 1 - 0.04 * e;
    lift += 2.4 * e;
    bodyTilt += Math.sin(now / 360) * 2.6 * e;
    swayX += Math.sin(now / 360) * 1.8 * e;
  }
  // 옆모습·뒷모습은 얼굴 표정이 안 보이므로 몸 기울임·뜀·호흡으로 표정을 느끼게 한다.
  if (!st.jump && currentView !== 'front') {
    if (currentFace === 'happy') { lift += Math.abs(Math.sin(now / 190)) * 3.2; bodyTilt += Math.sin(now / 190) * 2.4; }
    else if (currentFace === 'sad') { sy *= 0.955; sx *= 1.02; lift -= 1.6; bodyTilt += 2.6; }
    else if (currentFace === 'surprised') { lift += 3.6; sy *= 1.03; sx *= 0.985; }
    else if (currentFace === 'think') { bodyTilt += Math.sin(now / 640) * 2.8; swayX += Math.sin(now / 640) * 1.6; }
    else if (currentFace === 'listen') { bodyTilt += Math.sin(now / 420) * 1.8; lift += Math.abs(Math.sin(now / 420)) * 1.4; }
  }
  const targetScale = petScaleNow();
  displayScale = displayScale === null ? targetScale
    : displayScale + (targetScale - displayScale) * Math.min(1, dt * 10);
  if (Math.abs(targetScale - displayScale) < 0.001) displayScale = targetScale;
  const petScale = displayScale;
  const motionScale = reducedMotion() ? 0.25 : 1;
  if (motionScale < 1) {
    lift *= motionScale; swayX *= motionScale; bodyTilt *= motionScale;
    sx = 1 + (sx - 1) * motionScale; sy = 1 + (sy - 1) * motionScale;
  }
  // 귀·몸통이 화면 위로, 발이 화면 아래로 잘리지 않게 뜀 높이를 남은 자리만큼만 쓴다.
  let topRoom = st.y + (H - H * petScale) - safeTop() - 2;
  if (document.body.classList.contains('folder-open') && folderPanelRectCache) {
    topRoom = Math.min(topRoom, st.y + (H - H * petScale) - folderPanelRectCache.bottom - 2);
  }
  lift = Math.min(lift, Math.max(0, topRoom));
  const bottomRoom = innerHeight - 4 - (st.y + H);
  lift = Math.max(lift, -Math.max(0, bottomRoom));
  st.pageOffsetY = (st.pageOffsetY || 0) * 0.88;
  if (Math.abs(st.pageOffsetY) < 0.1) st.pageOffsetY = 0;
  if (keyboardInset > 80 && !document.body.classList.contains('folder-open') && !overlayOpen()) {
    const targetY = Math.max(safeTop() + 54, innerHeight - keyboardInset - H - 76);
    if (st.y > targetY) st.y += (targetY - st.y) * Math.min(1, dt * 7);
    if (st.ty > targetY) st.ty = targetY;
  }
  st.pageOffsetX = clamp(st.pageOffsetX || 0, -28, 28);
  const reach = reachableRange();   // 목표 고르기와 같은 도달 가능 범위
  // 화면 크기·키보드가 바뀌어 범위가 줄어도 한 번에 튀지 않고 빠르게 미끄러져 들어온다.
  const clampStep = Math.max(2, 420 * dt);
  const cxTo = clamp(st.x, reach.minX, reach.maxX), cyTo = clamp(st.y, reach.minY, reach.maxY);
  st.x += clamp(cxTo - st.x, -clampStep, clampStep);
  st.y += clamp(cyTo - st.y, -clampStep, clampStep);
  const aliveTilt = now < lookUntil && now >= danceUntil && !st.act ? lookTilt : 0;
  const aliveShift = now < lookUntil && now >= danceUntil && !st.act ? lookShift : 0;
  // 가장자리에서는 기울임·흔들림을 남은 자리만큼만 써서 귀·몸통이 화면 밖으로 잘리지 않게 한다.
  const visualW = W * petScale, visualH = H * petScale;
  const visualLeft = st.x + (st.pageOffsetX || 0) + (W - visualW) / 2;
  const leftRoom = Math.max(0, visualLeft - 2);
  const rightRoom = Math.max(0, innerWidth - (visualLeft + visualW) - 2);
  let shiftX = (swayX + aliveShift) * petScale;
  shiftX = clamp(shiftX, -leftRoom, rightRoom);
  let tiltDeg = bodyTilt + aliveTilt;
  const tiltRoom = tiltDeg >= 0 ? Math.max(0, rightRoom - Math.max(0, shiftX)) : Math.max(0, leftRoom + Math.min(0, shiftX));
  const maxTilt = Math.asin(clamp(tiltRoom / Math.max(1, visualH), 0, 1)) * 180 / Math.PI;
  tiltDeg = clamp(tiltDeg, -maxTilt, maxTilt);
  st.liftVisual = lift;
  // 귀·망토 늦은 흔들림: 몸 기울임·속도를 한 박자 늦게 따라가게 비튼다.
  const lagSpec = GAIT_PACES[st.mode === 'walk' ? (st.pace || 0) : 0];
  const lagTarget = clamp(-(st.vx || 0) * lagSpec.lag - tiltDeg * 0.22, -lagSpec.lagMax, lagSpec.lagMax);
  lagSkew += (lagTarget - lagSkew) * (1 - Math.exp(-7 * dt));
  lagSway += (swayX - lagSway) * (1 - Math.exp(-6 * dt));
  setStyle(hop, 'transform', `translate(${(shiftX + lagSway * 0.35).toFixed(2)}px, ${(-lift * petScale).toFixed(2)}px) rotate(${tiltDeg.toFixed(2)}deg) skewX(${lagSkew.toFixed(2)}deg) scale(${(sx * petScale).toFixed(4)}, ${(sy * petScale).toFixed(4)})`);
  if (petShadow) {
    const air = Math.max(0, Math.min(1, lift / 24));
    setStyle(petShadow, 'transform', `translateX(-50%) scale(${(1 - air * 0.34).toFixed(3)}, ${(1 - air * 0.22).toFixed(3)})`);
    setStyle(petShadow, 'opacity', (0.34 - air * 0.17).toFixed(3));
  }
  setDataset(pet, 'alive', alive() ? '1' : '0');
  setDataset(pet, 'dancing', now < danceUntil ? '1' : '0');
  setDataset(pet, 'act', st.act ? st.act.kind : st.mode);
  setDataset(pet, 'pace', st.mode === 'walk' ? GAIT_PACES[st.pace || 0].name : 'rest');
  setDataset(pet, 'hearing', hearing() ? '1' : '0');
  const sbNow = stageBox();
  setStyle(pet, 'transform', `translate(${(st.x - sbNow.left + (st.pageOffsetX || 0)).toFixed(2)}px, ${(st.y - sbNow.top + (st.pageOffsetY || 0)).toFixed(2)}px) rotate(${st.tilt || 0}deg)`);   // 화면 좌표를 무대 좌표로 바꿔 그린다
  placeGuidePill(sbNow);
  if (bubble.classList.contains('show')) placeBubble();
}
let tickStarted = false;
let displayScale = null;
function tick(now) {
  try { tickFrame(now); }
  catch { recoverFromError(); last = now; }
  requestAnimationFrame(tick);
}
// 레이아웃 측정은 캐시한다. 화면 크기·모드가 바뀔 때만 다시 잰다.
let stageRectCache = null, bubbleSizeCache = null;
function invalidateLayoutCache() {
  stageRectCache = null; bubbleSizeCache = null; folderPanelRectCache = null; shotHCache = null;
}
addEventListener('resize', invalidateLayoutCache);
addEventListener('orientationchange', invalidateLayoutCache);
function stageRect() {
  if (!stageRectCache) stageRectCache = stage.getBoundingClientRect();
  return stageRectCache;
}
function bubbleSize() {
  // 키보드·폴더 상태가 바뀌면 말풍선 최대 높이가 달라지므로 크기 캐시도 함께 나눈다.
  const key = `${bubbleText.textContent}|${bubbleActions.textContent}|${bubbleImg.hidden ? '' : bubbleImg.src}|${bubble.classList.contains('has-field')}${bubble.classList.contains('long')}|${innerWidth}x${innerHeight}|kb${keyboardInset > 80 ? 1 : 0}|folder${document.body.classList.contains('folder-open') ? 1 : 0}`;
  if (!bubbleSizeCache || bubbleSizeCache.key !== key) {
    bubbleSizeCache = { key, w: bubble.offsetWidth, h: bubble.offsetHeight };
  }
  return bubbleSizeCache;
}
let bubbleProtCache = null;
// 말풍선이 가리면 안 되는 자리(폴더 패널·독·검색·위젯)를 무대 좌표로 돌려준다.
function bubbleProtectedRects(r) {
  const key = [screenMode(), homePage, document.body.classList.contains('folder-open'),
    innerWidth, innerHeight, keyboardInset > 80].join('|');
  const now = performance.now();
  if (bubbleProtCache && bubbleProtCache.key === key && now - bubbleProtCache.at < 600) return bubbleProtCache.rects;
  const rects = [];
  const add = (left, top, w, h) => rects.push({ left: left - r.left, top: top - r.top, w, h });
  if (document.body.classList.contains('folder-open')) {
    const panel = folderPanelRectCache
      || (document.querySelector('.folder-panel') || {}).getBoundingClientRect?.();
    if (panel) add(panel.left, panel.top, panel.width, panel.height);
  } else if (deviceMode) {
    const rect = deviceFrameRectNow();
    if (rect) {
      const f = DEVICE_FRAMES[deviceMode];
      add(rect.x, rect.y + rect.h - f.bottom + 18, rect.w, f.bottom - 18);   // 독·작업 표시줄
      add(rect.x + rect.w * 0.18, rect.y + f.top - 52, rect.w * 0.64, 40);   // 검색 표시
    }
  } else if (screenMode() && homePage === 0) {
    const searchTop = dockSearchTop();
    add(0, searchTop, innerWidth, innerHeight - searchTop);   // 검색 표시부터 독까지
    add(innerWidth / 2 - 27, searchTop, 54, 30);   // 독 위 검색 표시
    add(innerWidth * 0.052, shotH() * 0.051, innerWidth * 0.426, shotH() * 0.222);   // 달력 위젯
    add(innerWidth * (1 - 0.052 - 0.426), shotH() * 0.051, innerWidth * 0.426, shotH() * 0.222);   // 시계 위젯
  } else if (homePage === 1) {
    add(innerWidth / 2 - 27, innerHeight - 152, 54, 30);   // 검색 표시
    add(12, innerHeight - 106, innerWidth - 24, 92);       // 옆 페이지 독
  } else if (homePage === 2) {
    const search = document.querySelector('.library-search');
    if (search) { const sr = search.getBoundingClientRect(); add(sr.left, sr.top, sr.width, sr.height); }
  }
  bubbleProtCache = { key, at: now, rects };
  return rects;
}
function placeBubble() {
  const r = stageRect();
  const { w: bw, h: bh } = bubbleSize();
  // 무대 좌표로 환산한 화면 한계 (사진 없는 모드에서는 무대가 머리글 아래에서 시작한다)
  const topLimit = Math.max(6, safeTop() + 6 - r.top);
  // 말풍선은 화면 안에 붙이고, 사진 바탕에서는 독·검색 위까지만 내려간다.
  const dockLimit = (screenMode() && homePage === 0 && !document.body.classList.contains('folder-open'))
    ? dockSearchTop() - r.top - 6 : Infinity;
  const bottomLimit = Math.min(innerHeight - r.top - 6 - (keyboardInset > 80 ? keyboardInset + 66 : 0), dockLimit);
  const leftLimit = 12, rightLimit = Math.max(leftLimit, r.width - bw - 12);   // v117 말풍선도 가장자리에서 12px 안쪽
  // 아이콘 묻는 중: 아래 독 바로 위 가운데에 두어 아이콘을 덜 가림 (말풍선 위를 눌러도 아래 아이콘이 눌림)
  if (picking) {
    const it = picking.items[picking.i];
    const high = picking.mode === 'name' || keyboardInset > 80 || (it && it.y > 0.55);
    bubble.classList.add('fixed');
    bubble.classList.remove('below', 'side-left', 'side-right', 'edge-left', 'edge-right');
    setStyle(bubble, 'left', Math.round((r.width - bw) / 2) + 'px');
    setStyle(bubble, 'top', Math.round(clamp(high ? topLimit + 50 : bottomLimit - bh - 126, topLimit, Math.max(topLimit, bottomLimit - bh))) + 'px');
    return;
  }
  bubble.classList.remove('fixed');
  // 말풍선은 은리 쪽에 붙는다: 위 → 아래 → 옆 순으로 자리가 있는 쪽을 고르고,
  // 가장자리에서는 화면 안으로 접히며 꼬리가 은리 중심을 따라간다.
  const sbB = stageBox();
  const cx = st.x - sbB.left + (st.pageOffsetX || 0) + W / 2;
  const bScale = petScaleNow();
  const liftPx = (st.liftVisual || 0) * bScale;
  const visualTop = st.y - sbB.top + (st.pageOffsetY || 0) + (H - H * bScale) - liftPx;
  const visualBottom = st.y - sbB.top + (st.pageOffsetY || 0) + H - liftPx;
  const visualLeft = st.x - sbB.left + (st.pageOffsetX || 0) + (W - W * bScale) / 2;
  const visualRight = st.x - sbB.left + (st.pageOffsetX || 0) + W - (W - W * bScale) / 2;
  const cy = visualTop + (H * bScale) * 0.30;   // 말풍선은 머리 옆 높이에 붙는다
  const aboveTop = visualTop - bh - 10;
  const belowTop = visualBottom + 10;
  const fitsBelow = belowTop + bh <= bottomLimit;
  // 알림 배너가 뜨는 맨 위 자리에 말풍선이 가려지지 않게, 아래 자리가 있으면 아래에 붙는다.
  const fitsAbove = aboveTop >= topLimit && (aboveTop >= safeTop() + 96 || !fitsBelow);
  const sideRightLeft = visualRight + 10;
  const sideLeftLeft = visualLeft - bw - 10;
  const fitsSideRight = sideRightLeft + bw <= r.width - 8;
  const fitsSideLeft = sideLeftLeft >= 8;
  // 폴더·독·검색·위젯을 오래 가리지 않게, 후보 자리 중 겹침이 가장 적은 쪽을 고른다.
  const prot = [...bubbleProtectedRects(r),
    { left: visualLeft, top: visualTop, w: W * bScale, h: H * bScale }];   // 은리 얼굴도 가리지 않는다
  const maxTop = Math.max(topLimit, bottomLimit - bh);
  const spots = [
    { kind: 'above', left: clamp(cx - bw / 2, leftLimit, rightLimit), top: clamp(aboveTop, topLimit, maxTop), w: bw, h: bh, fits: fitsAbove },
    { kind: 'below', left: clamp(cx - bw / 2, leftLimit, rightLimit), top: clamp(belowTop, topLimit, maxTop), w: bw, h: bh, fits: fitsBelow },
    { kind: cx < r.width / 2 ? 'side-right' : 'side-left',
      left: clamp(cx < r.width / 2 ? sideRightLeft : sideLeftLeft, leftLimit, rightLimit),
      top: clamp(cy - bh / 2, topLimit, maxTop), w: bw, h: bh,
      fits: cx < r.width / 2 ? fitsSideRight : fitsSideLeft },
    { kind: cx < r.width / 2 ? 'side-left' : 'side-right',
      left: clamp(cx < r.width / 2 ? sideLeftLeft : sideRightLeft, leftLimit, rightLimit),
      top: clamp(cy - bh / 2, topLimit, maxTop), w: bw, h: bh,
      fits: cx < r.width / 2 ? fitsSideLeft : fitsSideRight },
  ];
  // 머리 옆을 먼저 고르고, 위·아래는 자리가 없을 때만 쓴다.
  const bias = { 'side-left': 0, 'side-right': 0, above: 5200, below: 11000 };
  let chosen = spots.find((sp) => sp.kind === bubbleSpotLock) || spots[0], chosenScore = Infinity;
  for (const sp of (bubbleSpotLock ? [] : spots)) {
    let overlap = 0;
    for (const r of prot) overlap += rectOverlapPx(sp, r);
    const score = overlap * 6 + (bias[sp.kind] || 0) + (sp.fits ? 0 : 26000);
    if (score < chosenScore) { chosenScore = score; chosen = sp; }
  }
  bubbleSpotLock = chosen.kind;
  const left = chosen.left, top = chosen.top;
  const below = chosen.kind === 'below';
  const side = chosen.kind.startsWith('side') ? chosen.kind : '';
  bubble.classList.toggle('below', below);
  bubble.classList.toggle('side-left', side === 'side-left');
  bubble.classList.toggle('side-right', side === 'side-right');
  bubble.classList.toggle('edge-left', !side && left <= leftLimit + 1 && cx - bw / 2 < leftLimit);
  bubble.classList.toggle('edge-right', !side && left >= rightLimit - 1 && cx - bw / 2 > rightLimit);
  setStyle(bubble, 'left', Math.round(left) + 'px');
  setStyle(bubble, 'top', Math.round(top) + 'px');
  // 꼬리 추적: 위·아래 부착은 가로, 옆 부착은 세로로 은리를 가리킨다
  const tailX = clamp(cx - left, 16, Math.max(16, bw - 16)) + 'px';
  const tailY = clamp(cy - top, 16, Math.max(16, bh - 16)) + 'px';
  if (bubble.style.getPropertyValue('--tail-x') !== tailX) bubble.style.setProperty('--tail-x', tailX);
  if (bubble.style.getPropertyValue('--tail-y') !== tailY) bubble.style.setProperty('--tail-y', tailY);
}
function startPet() {
  const a = area();
  st.x = clamp((a.minX + a.maxX) / 2, a.minX, Math.max(a.minX, a.maxX));
  st.y = clamp(a.minY + (a.maxY - a.minY) * 0.45, a.minY, Math.max(a.minY, a.maxY));   // 아래쪽 독 앞에서 시작하지 않는다
  st.until = performance.now() + 1500;
  if (!tickStarted) { tickStarted = true; last = performance.now(); requestAnimationFrame(tick); }
}
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  nextBlinkAt = Math.min(nextBlinkAt, last + 900);
  if (!document.hidden) nextLookAt = Math.min(nextLookAt, last + 1600);
});

// ---------- 음성 인식 ----------
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
let recSeq = 0;   // 한 번 듣기 순번. 터치로 끊은 인식기의 늦은 신호는 이 값으로 버린다
let listening = false;
let recStarting = false;
// 앱을 벗어나면 마이크를 확실히 끈다. 통화·동영상 촬영을 방해하지 않게,
// 화면이 숨거나 창이 초점을 잃는 순간 모든 인식기와 오디오 트랙을 멈추고
// 자동 재시작 타이머까지 취소한다. 돌아왔을 때만 다시 듣는다.
let micSuspended = false;
let updateHold = true;   // 새 버전 확인이 끝날 때까지 자동 듣기를 시작하지 않는다
let updateChecking = 0;   // app.js 쪽 새 버전 확인 중에는 마이크를 새로 켜지 않는다(주황 점 방지)
let micWindowFocused = true;   // blur를 받으면 false. 다른 앱으로 나가는 중에는 다시 켜지 않는다
let pendingDirectListen = null;   // 새 버전 확인 중에 직접 누른 한 번 듣기만, 확인이 끝나면 그 뜻대로 시작한다
let lastTrustedGestureAt = 0, lastTrustedGestureFor = '';   // 스위치 직접 동작 기록. 앱을 벗어나면 버린다
let lastTrustedGestureX = null, lastTrustedGestureY = null;   // 누른 자리. 스크롤로 움직이면 동작으로 세지 않는다
function clearSwitchGesture() { lastTrustedGestureAt = 0; lastTrustedGestureFor = ''; lastTrustedGestureX = null; lastTrustedGestureY = null; }
let micGeneration = 0;     // 숨김·끄기마다 증가한다. 옛 비동기 작업(점검·대답 타이머)은 이 값으로 버린다
const liveMicStreams = new Set();   // getUserMedia로 받은 모든 스트림. 하나도 남기지 않고 끈다
let micStream = null;      // 음성 점검 getUserMedia 스트림
let diagRec = null;        // 음성 점검 인식기
const liveRecognizers = new Set();   // 만든 인식기 전부. 종료 신호가 올 때까지 붙잡아 둔다
// 시작 신호가 늦게 오는 인식기를 참조 없이 버리면, 숨긴 뒤에야 켜져 주황 표시가 남고
// 끌 방법도 없어진다. 그래서 종료(onend)까지 등록부에 두고, 숨기면 감시가 다시 끈다.
function trackRecognizer(r) {
  if (!r || liveRecognizers.has(r)) return r;
  liveRecognizers.add(r);
  const prevEnd = r.onend;
  r.onend = (e) => { liveRecognizers.delete(r); if (prevEnd) prevEnd(e); };
  return r;
}
let diagAudioCtx = null;
// 마이크를 켜도 되는 상태인지 한곳에서 본다. 숨은 상태에서는 어떤 타이머도 다시 켜지 못한다.
function micForeground() {
  // 숨김·초점 잃음 중 하나라도 있으면 마이크를 켜지 않는다.
  // 다른 앱이 뜨는 짧은 전환 구간(아직 hidden이 아니지만 초점은 이미 넘어간 때)에도 재시작하지 않는다.
  // document.hasFocus()는 아이폰에서 다른 앱으로 넘어간 뒤에도 true로 남을 수 있어
  // blur를 무효로 만들므로 쓰지 않는다. blur/pagehide가 끈 micWindowFocused가 기준이고,
  // focus/pageshow/화면이 다시 보임/직접 누르기만 이 값을 되돌린다.
  return !micSuspended && !document.hidden && document.visibilityState !== 'hidden' && micWindowFocused && !window.__dongchimiUpdatePending && !window.__dongchimiUpdateChecking && !updateHold && updateChecking === 0;
}
function stopRecognition(r, keepOnEnd = false) {
  if (!r) return;
  // onstart·onend는 지우지 않는다. 시작 전에 끈 인식기가 뒤늦게 켜지면 onstart
  // 세대 검사가 그 자리에서 끄고, onend가 등록부에서 지운다. 지워 버리면
  // 늦게 켜진 마이크를 끌 길이 없어 주황 표시가 앱을 껐는데도 남는다.
  r.onresult = null; r.onerror = null;
  try { r.abort(); } catch { /* 이미 멈춤 */ }
  try { r.stop(); } catch { /* 이미 멈춤 */ }
}
function stopMicTracks() {
  const streams = new Set(liveMicStreams);
  if (micStream) streams.add(micStream);
  for (const stream of streams) {
    try { for (const t of stream.getTracks()) { try { t.stop(); } catch { /* 무시 */ } } } catch { /* 무시 */ }
  }
  liveMicStreams.clear();
  micStream = null;
  if (diagAudioCtx) { try { diagAudioCtx.close(); } catch { /* 무시 */ } diagAudioCtx = null; }
}
// getUserMedia가 늦게 돌아와도(숨긴 뒤 도착) 그 자리에서 트랙을 끈다.
function registerMicStream(stream, generation) {
  if (!stream) return stream;
  liveMicStreams.add(stream);
  micStream = stream;
  let sensitiveNow = false;
  try { sensitiveNow = sensitiveFolderOpen(); } catch { /* 초기화 전이면 그대로 진행 */ }
  if ((generation !== undefined && generation !== micGeneration) || !micForeground() || sensitiveNow) stopMicTracks();   // 금융 폴더로 바뀐 뒤 늦게 도착한 스트림도 그 자리에서 끈다
  return stream;
}
// 인식기·스트림·음성 출력·재시작 타이머를 한 번에 모두 멈춘다.
// suspend=true면 다시 보일 때까지 어떤 자동 재시작도 하지 않는다.
function stopAllMic({ suspend = false } = {}) {
  micGeneration += 1;
  if (suspend) micSuspended = true;
  talkSeq += 1; stopProducedVoice();
  if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch { /* 무시 */ } }
  clearTimeout(wakeRestartTimer); wakeRestartTimer = null;
  nextWakeAt = 0; wakeQuickEnds = 0;   // 재시작 백오프도 취소한다
  if (cmdMode) { clearTimeout(cmdMode.quiet); cmdMode = null; }
  const w = wakeRec; wakeRec = null; stopRecognition(w);
  const r = rec; rec = null; stopRecognition(r);
  const d = diagRec; diagRec = null; stopRecognition(d, true);   // 점검 약속이 끝나게 onend는 남김
  for (const any of [...liveRecognizers]) stopRecognition(any);   // 참조를 놓친 인식기까지 모두 끈다
  stopMicTracks();
  listening = false; recStarting = false;
  micBtn.classList.remove('on');
}
// 계속 듣기 무장을 해제한다. 다시 쓰려면 설정에서 이름 호출을 직접 켜야 한다.
function disarmWake() {
  wakeArmed = false;
  const wakeBox = document.querySelector('#wake');
  if (wakeBox) wakeBox.checked = false;
}
function suspendMic() {
  clearSwitchGesture();   // 스위치를 누른 채 앱을 벗어나면 동작 기록을 버린다. 돌아온 뒤 합성 클릭이 그 기록으로 이름 호출을 켜지 못한다
  pendingDirectListen = null;   // 앱을 벗어나면 확인 중 예약한 듣기도 버린다(돌아와도 자동 재시작 없음)
  // 앱을 벗어나면 계속 듣기 무장까지 해제한다. 돌아왔을 때 저절로 다시 켜지지 않고,
  // 다시 쓰려면 설정에서 이름 호출을 직접 켜거나 은리를 두 번 눌러 한 번 듣는다.
  disarmWake();
  stopAllMic({ suspend: true });
  hideBubble();   // 카카오톡 등으로 나갈 때 보낼 문장·확인 말풍선을 남기지 않는다
  st.busy = false;
  setListenState('마이크 꺼져 있어요 · 은리를 두 번 누르면 들어요');
}
function resumeMic() {
  if (window.__dongchimiUpdatePending) return;   // 새 버전으로 갈아타는 중에는 옛 코드가 다시 듣지 않는다
  if (document.hidden || document.visibilityState === 'hidden') return;   // 다시 보일 때만 재시작한다
  if (!micWindowFocused) return;   // 초점이 돌아온 뒤에만 재시작한다(hasFocus는 믿지 않는다)
  const was = micSuspended;
  micSuspended = false;
  // 돌아온 것만으로는 마이크를 다시 켜지 않는다(자동 재시작 없음).
  // 이름 호출은 설정에서 직접 켠 경우에만, 한 번 듣기는 두 번 누르기·버튼으로만 시작한다.
  if (was) setWakeState();
}
let tapInterrupt = false;   // 아이콘 터치가 듣기를 끊었을 때 안내가 다시 뜨지 않게
function listen(auto = false) {
  if (auto && !wakeArmed) return;   // 자동 듣기는 이름 호출을 직접 켠 경우에만. 글자로 부른 경우 등에는 켜지 않는다
  if (sensitiveFolderOpen() || diagRunning || overlayOpen()) return;   // 금융 폴더·음성 점검·설정 중에는 새 버전 확인 중이어도 듣기 예약을 남기지 않는다(닫을 때 저절로 켜지지 않게)
  if (window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) {
    if (!auto && !window.__dongchimiUpdatePending) pendingDirectListen = { at: Date.now(), gen: micGeneration };
    setListenState('새 버전 확인 중이에요 · 확인이 끝나면 바로 들을게요'); return;
  }   // 확인 중·옛 코드 화면에서는 마이크를 켜지 않는다
  if (!micForeground() || overlayOpen() || sensitiveFolderOpen() || diagRunning) return;   // 금융·결제·비밀번호 폴더와 음성 점검 중에는 두 번 눌러도 듣지 않는다
  if (!auto) primeSpeech();
  if (!Rec) {
    setListenState('이 화면에서는 바로 듣기가 안 돼요 · 아래 버튼으로 입력해 주세요');
    say('이 화면에서는 바로 듣기가 안 돼요. 아래 버튼을 누르면 입력창이 나와요.', { ms: 4000, speak: false });
    openAsk();
    return;
  }
  if (recStarting) return;   // 시작 신호가 오기 전에 여러 번 눌러도 인식기는 하나만
  if (listening) { rec.stop(); return; }
  // 이미 "몽글아"를 기다리며 듣는 중이면 마이크를 새로 켜지 않고 그대로 이어서 들음 (둘이 마이크를 다투면 아무것도 안 들림)
  // 단, 이번 실행에서 직접 켠 이름 호출일 때만이다. 무장이 풀린 낡은 인식기가
  // 감시(700ms)가 돌기 전에 남아 있으면 그걸로 명령 듣기에 들어가지 않고 먼저 끈다.
  if (wakeRec && wakeArmed) { enterCmdMode(); return; }
  if (wakeRec && !wakeArmed) stopWake();
  if (pending) clearPending();
  const mine = new Rec();
  rec = mine;
  tapInterrupt = false;   // 옛 터치 중단 표시가 새 듣기의 종료를 가로채지 않게
  const mySeq = ++recSeq;
  mine.lang = 'ko-KR';
  mine.interimResults = true;
  mine.continuous = false; mine.maxAlternatives = 3;
  let finalText = '', heard = '', quiet = null;
  const myGen = micGeneration;
  recStarting = true;
  let startTimedOut = false;
  // 시작 신호가 영영 오지 않으면 recStarting이 고착돼 두 번 눌러도 다시 듣지 못한다.
  // 4초 안에 시작하지 못한 인식기는 버리고, 뒤늦게 켜져도 그 자리에서 끈다.
  const startWatch = setTimeout(() => {
    if (myGen !== micGeneration || listening || rec !== mine) return;
    startTimedOut = true; recStarting = false; rec = null; st.busy = false;
    stopRecognition(mine);
    if (micForeground() && !overlayOpen() && !sensitiveFolderOpen()) voiceFallback(false, 'no-result');
  }, 2200);
  mine.onstart = () => {
    clearTimeout(startWatch);
    if (startTimedOut) { stopRecognition(mine); return; }   // 시간 초과로 버린 인식기가 늦게 켜지면 바로 끈다
    if (myGen !== micGeneration || mySeq !== recSeq || !micForeground() || overlayOpen() || sensitiveFolderOpen()) { recStarting = false; listening = false; micBtn.classList.remove('on'); stopRecognition(mine); return; }   // 시작 신호가 숨긴 뒤·터치로 끊은 뒤·설정/금융 폴더가 열린 뒤 오면 바로 끈다
    recStarting = false;
    listening = true; st.busy = true; micBtn.classList.add('on'); setListenState('듣고 있어요', true);
    st.act = null; if (st.mode === 'rest') st.until = Math.min(st.until, performance.now() + 500);
    setFace('listen');
    if (performance.now() - petGreetedAt > 1500) say('듣고 있어요', { speak: false });   // 방금 "네! 말씀하세요"를 말했으면 덮지 않는다
    // 한참 아무 말도 안 들리면 멈추고 다른 방법 안내 ("듣고 있어요"에서 멈춰 있지 않게)
    // 옛 타이머가 새로 시작한 인식기를 끄지 않게 내 인식기만 멈춘다.
    quiet = setTimeout(() => { if (myGen !== micGeneration) return; failed = failed || 'no-result'; try { mine.stop(); } catch { /* 무시 */ } }, 6500);
  };
  let wakeTimer = null;
  mine.onresult = (e) => {
    if (myGen !== micGeneration || mySeq !== recSeq || document.hidden || micSuspended || overlayOpen() || sensitiveFolderOpen() || !micForeground()) return;   // 끈 뒤·숨긴 뒤·설정/금융 폴더가 열린 뒤 늦게 온 결과는 쓰지 않는다(말풍선을 되살리지 않는다)
    let t = '';
    for (const r of e.results) { let best = r[0].transcript; for (let i = 1; i < r.length; i++) if ((r[i].transcript || '').length > best.length) best = r[i].transcript; t += best; if (r.isFinal) finalText = t; }
    // 은리가 방금 한 안내 문장만 버린다. 사용자가 바로 이어 말하면 그대로 듣는다.
    if (performance.now() < talkMuteUntil && /^(네[! ]*)?(뭘 하고 싶으세요|듣고 있어요|말씀하세요)[.! ]*$/.test(t.trim())) return;
    if (/^(네[! ]*)?(뭘 하고 싶으세요|듣고 있어요|말씀하세요)[.! ]*$/.test(t.trim())) return;
    heard = t;
    clearTimeout(quiet);
    bubbleText.textContent = isSensitiveText(t) ? '****' : (t || '듣고 있어요');   // 민감한 말은 ****로만 보여 준다
    // "몽글아"만 들리고 잠깐 조용하면 말이 끝나기를 기다리지 않고 바로 대답
    clearTimeout(wakeTimer);
    if (isWake(t, petName())) wakeTimer = setTimeout(() => { if (myGen !== micGeneration || !micForeground()) return; finalText = t; mine.stop(); }, 700);
  };
  let failed = '';
  mine.onerror = (e) => { if (myGen !== micGeneration) return; failed = e.error || 'error'; };   // 끈 뒤 늦게 온 오류는 다음 듣기 안내로 새지 않는다
  const gen = myGen;
  mine.onend = () => {
    clearTimeout(startWatch);
    clearTimeout(wakeTimer);
    clearTimeout(quiet);
    recStarting = false;
    listening = false; micBtn.classList.remove('on');
    if (rec === mine) rec = null;
    if (gen !== micGeneration || mySeq !== recSeq || !micForeground()) { tapInterrupt = false; st.busy = false; return; }   // 숨긴 뒤·터치로 끊은 뒤 도착한 종료 신호로 명령·재시작하지 않는다
    if (tapInterrupt) { tapInterrupt = false; st.busy = false; hideBubble(); scheduleWake(700); return; }
    // 실제로 들린 말만 (말풍선 글자를 들은 말로 착각하지 않게)
    const t = (finalText || heard).trim();
    if (t) { voiceFails = 0; wakeBlocked = false; handle(t); scheduleWake(700); return; }
    st.busy = false;
    if (failed === 'aborted' && !auto) { setFace('idle'); hideBubble(); scheduleWake(250); return; }
    voiceFallback(failed === 'not-allowed' || failed === 'service-not-allowed', failed);
  };
  trackRecognizer(mine);
  try { mine.start(); } catch { liveRecognizers.delete(mine); recStarting = false; listening = false; st.busy = false; voiceFallback(false); }
}
// ---------- "몽글아" 기다리기 (항상 듣기) ----------
// 한 번 눌러 마이크를 허락받은 뒤부터 화면이 켜져 있는 동안 "몽글아"를 기다림.
// "몽글아"만 부르면 "네!" 하고 듣기, "몽글아 인스타 열어줘"처럼 이어 말하면 바로 실행
let wakeRec = null, wakeBlocked = false, wakeArmed = false;
// 마이크 막힘 큰 안내는 어느 길로 막혀도 1분에 한 번만 보여 준다(안내 반복 방지).
let lastMicHintAt = 0;
function micHintDue() {
  if (Date.now() - lastMicHintAt < 60000) return false;
  lastMicHintAt = Date.now();
  return true;
}
// 동치미는 앱 이름, 캐릭터 이름은 사용자가 지어 준다. "몽글아"와 "동치미야"도 계속 알아들음
function wakeRe() {
  // "은리 케이크 먹고 싶어" 같은 일상 말에 반응하지 않게, 부르는 말(은리야·몽글아)이나
  // 이름만 단독으로 말한 경우에만 알아듣는다.
  // "딸·딸야·동치·동치야" 같은 줄인 말로는 깨지 않고, "딸 기 야"처럼 띄어 말하면 알아듣는다.
  // "은리야채"처럼 다른 낱말에 붙은 경우는 깨지 않는다(commands.js 규칙을 그대로 쓴다).
  return new RegExp(wakeRegexSource(petName()));
}
let openFolderState = null;
let sensitiveFolderCache = { state: null, value: false, at: 0 };
function sensitiveFolderOpen() {
  if (!openFolderState) return false;
  // 폴더가 열린 뒤 이름이 바뀌어 금융 폴더가 돼도 낡은 검사로 듣기가 이어지지 않게
  // 700ms마다 다시 본다(그 사이 감시가 듣기·무장을 끈다).
  if (sensitiveFolderCache.state === openFolderState && performance.now() - sensitiveFolderCache.at < 700) return sensitiveFolderCache.value;
  const folder = openFolderState.folder || {};
  const parts = [openFolderState.name || '', ...((folder.seed && folder.seed.apps) || []),
    ...folderAppsAt(folder.key || '')];
  try { parts.push(...folderItems(folder).map((it) => it.name || it.label || '')); } catch { /* 이름만으로 판단 */ }
  const value = isSensitiveName(parts.join(' '));
  sensitiveFolderCache = { state: openFolderState, value, at: performance.now() };
  return value;
}
function wakeWanted() { return store.wake && wakeArmed && !wakeBlocked && !wakeDeaf && !diagRunning && !!Rec; }
let wakeRestartTimer = null;
let nextWakeAt = 0;   // 이 시각 전에는 700ms 인터벌이 백오프를 깨지 못한다
function tryPendingDirectListen() {
  const pd = pendingDirectListen;
  if (!pd) return;
  if (pd.gen !== micGeneration || Date.now() - pd.at >= 5000) { pendingDirectListen = null; return; }   // 오래된 예약이 뒤늦게 마이크를 켜지 않게
  if (sensitiveFolderOpen()) { pendingDirectListen = null; return; }   // 금융 폴더에 들어간 예약 듣기는 버린다. 닫아도 저절로 켜지지 않는다
  if (!micForeground() || overlayOpen() || diagRunning || pending || picking || learning) return;   // 앱 열기·고르기 중에는 예약 듣기를 시작하지 않는다
  pendingDirectListen = null;
  listen();
}
function scheduleWake(ms = 250) {
  if (!store.wake || !wakeArmed) return;   // 이름 호출을 켜지 않았으면 어떤 타이머도 마이크를 켜지 않는다
  if (updateHold) return;   // 새 버전 확인 중에는 자동 듣기를 시작하지 않는다
  if (!micForeground()) return;   // 숨은 상태에서는 재시작 예약 자체를 하지 않는다
  nextWakeAt = Date.now() + ms;
  clearTimeout(wakeRestartTimer);
  wakeRestartTimer = setTimeout(startWake, ms);
}
// 듣고 있는지, 막혔는지 화면 위쪽에 분명히 보여 준다
function setWakeState() {
  if (listening || cmdMode) return;
  if (!Rec) { setListenState('이 화면에서는 바로 듣기가 안 돼요 · 은리를 두 번 눌러 주세요'); return; }
  if (!wakeArmed) { setListenState('마이크 꺼져 있어요 · 은리를 두 번 누르면 들어요'); return; }
  if (wakeBlocked || wakeDeaf) { setListenState('마이크가 막혔어요 · 화면을 한 번 눌러 주세요'); return; }
  if (wakeRec) setListenState(`계속 듣고 있어요 · "${petCall()}" 하고 불러 주세요`, true);
}
function startWake() {
  if (updateHold) return;   // 새 버전 확인·갈아타기 중에는 옛 코드가 듣기를 시작하지 않는다(인터벌도 마찬가지)
  if (!micForeground()) return;   // 숨은 상태에서는 자동 재시작하지 않는다
  if (Date.now() < nextWakeAt - 5) return;   // 백오프 중
  if (overlayOpen() || sensitiveFolderOpen()) return;   // 설정·온보딩·금융 폴더 중에는 기다리기를 시작하지 않는다
  if (!wakeWanted() || wakeRec || listening || recStarting || st.busy || pending || picking || learning || document.hidden) return;
  const r = new Rec();
  r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  wakeRec = r;
  const gen = micGeneration;
  let wakeStarted = false;
  // 시작 신호가 영영 오지 않으면 wakeRec가 남아 이름 호출이 다시 시작되지 않는다.
  const wakeStartWatch = setTimeout(() => {
    if (wakeStarted || gen !== micGeneration || wakeRec !== r) return;
    wakeRec = null; stopRecognition(r);
    wakeQuickEnds += 1; scheduleWake(Math.min(5000, 700 * 2 ** wakeQuickEnds));
  }, 5000);
  r.onstart = () => {
    wakeStarted = true; clearTimeout(wakeStartWatch);
    // 시작 신호가 앱을 벗어난 뒤 늦게 오면 그 자리에서 끈다(주황 표시가 남지 않게).
    if (gen !== micGeneration || !micForeground() || overlayOpen() || sensitiveFolderOpen()) { if (wakeRec === r) wakeRec = null; if (sensitiveFolderOpen()) disarmWake(); stopRecognition(r); return; }   // 설정·금융 폴더가 열린 뒤 늦게 켜진 이름 호출도 그 자리에서 끈다
    setWakeState();
  };
  let fired = false, cmd = '', timer = null;
  const fire = (c) => { if (fired || gen !== micGeneration || !micForeground()) return; fired = true; cmd = c; try { r.stop(); } catch { /* 이미 멈춤 */ } };
  wakeRuns += 1;
  let heardThisRun = false;
  const startedAt = performance.now();
  r.onresult = (e) => {
    if (gen !== micGeneration || document.hidden || micSuspended) return;   // 끈 뒤·숨긴 뒤 늦게 온 결과로 깨지 않는다(마이크 끄기 뒤 "네!" 대답 방지)
    if (sensitiveFolderOpen()) { disarmWake(); stopAllMic(); return; }   // 금융 폴더로 이동 중 늦게 온 결과로도 깨지 않는다
    heardThisRun = true;
    wakeHeard = true; lastWakeHeardAt = Date.now(); wakeSilentRuns = 0;
    wakeQuickEnds = 0;
    wakeLen = e.results.length;
    const idx = e.results.length - 1, res = e.results[idx], t = res[0].transcript.trim();
    if (!t) return;
    const prevT = wakeLast; wakeLast = t;
    if (overlayOpen()) return;
    if (performance.now() < wakeMuteUntil || performance.now() < talkMuteUntil || /뭘 하고 싶|불러 주세요|듣고 있어요|말씀하세요/.test(t)) return;   // 몽글이 자기 목소리는 무시
    clearTimeout(timer);
    if (cmdMode && (idx >= cmdMode.base || t !== cmdMode.prev)) {
      // "듣고 있어요" 중: "몽글아" 없이 한 말 전체가 명령 (명령 듣기 전에 들린 말은 빼고)
      let c = t;
      if (cmdMode.prev && idx < cmdMode.base && c.startsWith(cmdMode.prev)) c = c.slice(cmdMode.prev.length);
      c = c.replace(wakeRe(), '').replace(/^[\s,.!?~]+/, '').trim();
      if (!c) return;
      clearTimeout(cmdMode.quiet);
      bubbleText.textContent = isSensitiveText(c) ? '****' : c;   // 민감한 말은 ****로만 보여 준다
      if (res.isFinal) fire(c); else timer = setTimeout(() => fire(c), 1400);   // fire가 세대·전면을 다시 본다
      return;
    }
    const m = t.match(wakeRe());
    if (!m) return;
    const rest = t.slice(m.index + m[0].length).replace(/^[\s,.!?~]+/, '').trim();
    if (!rest) {
      // "몽글아"만: 마이크를 끄지 않고 그대로 명령 듣기로
      if (res.isFinal) { answerWake(idx + 1); return; }
      timer = setTimeout(() => { if (gen === micGeneration && micForeground()) answerWake(idx + 1); }, 800);
      return;
    }
    if (res.isFinal) fire(rest);
    else timer = setTimeout(() => fire(rest), 1400);   // 잠깐 조용하면 말 끝난 걸로
  };
  r.onerror = (e) => {
    if (gen !== micGeneration) return;   // 끈 뒤 늦게 온 오류로 막힘 안내를 띄우지 않는다
    wakeErr = e.error || 'error';
    if (e.error !== 'not-allowed' && e.error !== 'service-not-allowed') return;
    wakeBlocked = true;
    setListenState('마이크가 막혔어요 · 화면을 한 번 눌러 주세요');
    if (micHintDue()) say('마이크가 막혔어요. 화면을 한 번만 눌러 주세요.', { ms: 5000, speak: false });
  };
  r.onend = () => {
    if (wakeRec === r) wakeRec = null;
    clearTimeout(wakeStartWatch);
    clearTimeout(timer);
    // 앱을 벗어난 뒤 도착한 종료 신호로는 명령 실행·재시작·막힘 판정을 하지 않는다.
    if (gen !== micGeneration || !micForeground()) { exitCmdMode(); st.busy = false; return; }
    // 최근 성공이 오래됐으면 들린 기록을 지운다. 그 뒤로 계속 조용하면 막힌 것으로 본다.
    if (!heardThisRun) wakeSilentRuns += 1;
    if (wakeHeard && Date.now() - lastWakeHeardAt > 20000) wakeHeard = false;
    // 여러 번 켰는데 한 글자도 못 받으면: 이 폰(홈 화면 앱)에서는 마이크 듣기가 안 되는 것 → 멈추고 시리·키보드 마이크 안내
    if (!wakeHeard && wakeSilentRuns >= 3 && !wakeDeaf) { wakeDeaf = true; wakeDeafAt = Date.now(); voiceFails = 2; exitCmdMode(); st.busy = false; deafHelp(); return; }
    clearTimeout(timer);
    const wasCmd = !!cmdMode;
    exitCmdMode();
    if (fired) { onWake(cmd); scheduleWake(700); return; }
    if (wasCmd) { st.busy = false; voiceFallback(wakeBlocked, wakeErr || 'no-result'); }
    // 듣기가 끝나면 다시 듣는다. 다만 켜자마자 계속 끊기면 간격을 늘려 마이크를 쉼 없이 켜지 않는다.
    if (performance.now() - startedAt < 800 && !fired) wakeQuickEnds += 1; else wakeQuickEnds = 0;
    if (!wakeBlocked && !wakeDeaf && !document.hidden) scheduleWake(Math.min(5000, 250 * 2 ** wakeQuickEnds));
    else setWakeState();
  };
  trackRecognizer(r);
  try { r.start(); } catch { liveRecognizers.delete(r); wakeRec = null; wakeQuickEnds += 1; scheduleWake(Math.min(5000, 700 * 2 ** wakeQuickEnds)); }
}
// 한 마이크로 "몽글아" 기다리기와 명령 듣기를 같이 함
let wakeRuns = 0, wakeHeard = false, wakeDeaf = false, wakeSilentRuns = 0, lastWakeHeardAt = 0;
let wakeQuickEnds = 0, wakeDeafAt = 0, diagRunning = false;
let cmdMode = null, wakeLen = 0, wakeMuteUntil = 0, wakeErr = '', wakeLast = '';
function enterCmdMode(base = wakeLen, keepBubble = false) {
  if (!wakeArmed) return;   // 이름 호출을 이번 실행에서 직접 켠 경우에만 명령 듣기로 들어간다
  if (!micForeground() || overlayOpen() || sensitiveFolderOpen()) return;   // 금융 폴더에서는 명령 듣기로 들어가지 않는다
  exitCmdMode();
  if (pending) clearPending();
  const gen = micGeneration;
  cmdMode = { base, prev: wakeLast, quiet: setTimeout(() => { if (gen !== micGeneration || !micForeground()) return; exitCmdMode(); st.busy = false; micBtn.classList.remove('on'); voiceFallback(false, 'no-result'); }, 8000) };
  st.busy = true; micBtn.classList.add('on'); setListenState('듣고 있어요', true);
  st.act = null; if (st.mode === 'rest') st.until = Math.min(st.until, performance.now() + 500);
  setFace('listen');
  if (!keepBubble) say('듣고 있어요', { speak: false });   // 이미 말한 안내가 있으면 그대로 둔다
}
function exitCmdMode() {
  if (!cmdMode) return;
  clearTimeout(cmdMode.quiet); cmdMode = null; micBtn.classList.remove('on');
  setWakeState();
}
function answerWake(base) {
  if (!wakeArmed || overlayOpen() || sensitiveFolderOpen() || !micForeground()) return;   // 무장을 푼 뒤 늦게 온 이름 호출에는 대답하지 않는다
  if (navigator.vibrate) navigator.vibrate(10);
  setFace('listen');
  say('네! 뭘 하고 싶으세요?');
  wakeMuteUntil = performance.now() + (store.voice ? 1800 : 300);   // 내 대답이 다시 들리지 않게
  const gen = micGeneration;
  setTimeout(() => {
    // 기다리는 사이 숨기거나 설정·온보딩이 열렸거나 듣기가 끊겼으면 명령 대기로 들어가지 않는다
    if (gen !== micGeneration || overlayOpen() || !micForeground() || !wakeRec) return;
    enterCmdMode(Math.max(base, wakeLen));
    bubbleText.textContent = '네! 뭘 하고 싶으세요?';
  }, store.voice ? 1800 : 300);
}
// 웹앱 마이크가 안 될 때: 확실한 두 가지 길
function deafHelp() {
  if (!micForeground()) return;   // 숨은 상태에서는 안내를 띄우지 않는다
  setFace('sad', 2500);
  setListenState('마이크가 막혔어요 · 화면을 한 번 눌러 주세요');
  if (!micHintDue()) return;   // 같은 안내는 1분에 한 번만 크게

  say(`이 폰의 홈 화면 은리는 마이크로 말을 받지 못하고 있어요.\n화면을 한 번 누르면 다시 듣기를 시도해요.\n· 시리로 부르기: "시리야, ${petCall()}" (설정에 만드는 법)\n· 아래 버튼으로 키보드 마이크 말하기`, {
    ms: 9000, speak: false,
    actions: [
      { label: '키보드로 말하기', primary: true, run: () => useKeyboardMic() },
      { label: '시리 만드는 법', run: () => { hideBubble(); openSettings('siri'); } },
    ],
  });
}
function stopWake() {
  micGeneration += 1;   // 종료 신호를 남겨 두므로, 옛 인식기의 onend가 재시작·명령을 하지 않게 세대를 바꾼다
  clearTimeout(wakeRestartTimer); wakeRestartTimer = null;
  nextWakeAt = 0;
  const r = wakeRec; wakeRec = null;
  stopRecognition(r);
}
// 설정·온보딩이 열리면 이름 호출 대기를 멈추고, 닫히면 다시 시작한다
function pauseVoiceForOverlay() {
  stopAllMic();   // 설정·온보딩이 열리면 인식기·스트림·재시작 타이머를 모두 멈춘다
  exitCmdMode();
  stopWake();
  // 새 버전 확인 중에 직접 누른 예약 듣기는 설정·온보딩을 여닫는 동안 버리지 않는다.
  // 세대 갱신은 stopWake가 세대를 바꾼 뒤에 해야 한다. 먼저 갱신하면 예약이
  // 낡은 세대로 남아 닫을 때 버려진다(직접 누른 듣기가 사라진다).
  // 숨김·금융 폴더·마이크 끄기는 suspendMic·stopAllMic 세대로 여전히 무효가 된다.
  if (pendingDirectListen) pendingDirectListen.gen = micGeneration;
  if ((listening || recStarting) && rec) { tapInterrupt = true; listening = false; recStarting = false; try { rec.abort(); } catch { /* 무시 */ } }
  micBtn.classList.remove('on');
  if (!pending && !picking && !learning) st.busy = false;
}
function resumeVoiceAfterOverlay() {
  if (overlayOpen() || micSuspended || document.hidden) return;
  if (store.wake && wakeArmed && !wakeBlocked && !wakeDeaf) scheduleWake(250);
  else setWakeState();
}
function onWake(cmd) {
  if (!micForeground() || overlayOpen() || sensitiveFolderOpen()) return;   // 숨김·설정·온보딩 중에는 음성 명령을 실행하지 않는다
  if (navigator.vibrate) navigator.vibrate(10);
  st.busy = false;
  if (cmd && !isWake(cmd, petName())) {
    if (!isSensitiveText(cmd)) say(`“${cmd}”`, { speak: false });
    const gen = micGeneration;
    setTimeout(() => { if (gen === micGeneration && micForeground() && !overlayOpen() && !sensitiveFolderOpen()) handle(cmd); }, 300);
  } else run({ action: 'wake' }, null);
}
// 쉬고 있을 때마다 다시 기다리기 시작 (끊겨도 저절로 이어짐)
setInterval(() => {
  // 감시: 숨겼는데 인식기·스트림이 남아 있으면 그 자리에서 모두 끈다(이벤트를 놓친 경우까지).
  const hardStopMic = document.hidden || micSuspended || !micWindowFocused || !!window.__dongchimiUpdatePending;
  const mustStopMic = hardStopMic || updateHold;   // 새 버전 확인 보류 중에도 옛 인식기가 살아 있으면 끈다
  // 숨김·초점 잃음 신호를 놓친 기기에서는 인식기가 잠깐 없는 사이에도 무장이 남으면,
  // 돌아온 뒤 이 인터벌이 이름 호출을 저절로 다시 켠다. 살아 있는 인식기가 없어도
  // 무장과 예약 듣기를 여기서 해제한다(돌아와도 자동 재시작 없음).
  if (hardStopMic && (wakeArmed || pendingDirectListen)) {
    disarmWake(); pendingDirectListen = null;
    clearTimeout(wakeRestartTimer); wakeRestartTimer = null;
  }
  // 열린 뒤 금융 폴더로 바뀐 경우까지: 민감 폴더에서는 무장·인식기·스트림을 그 자리에서 끈다.
  if (sensitiveFolderOpen() && (wakeArmed || liveRecognizers.size || liveMicStreams.size || diagAudioCtx || pendingDirectListen || diagRunning)) {
    document.body.classList.add('sensitive-folder');
    pendingDirectListen = null;   // 살아 있는 인식기가 없어도 예약 듣기는 금융 폴더를 지나 살아남지 않는다
    hideBubble(); disarmWake(); stopAllMic(); setWakeState();
    return;
  }
  // app.js 쪽·앞단 새 버전 확인 중에도 살아 있는 인식기·스트림이 있으면 끈다(확인 중 주황 점 없음).
  // 확인이 끝나면 직접 켠 이름 호출은 이어서 듣게 무장은 풀지 않는다.
  const checkingMic = (updateChecking > 0 || !!window.__dongchimiUpdateChecking) && (liveRecognizers.size || liveMicStreams.size || diagAudioCtx);
  if ((mustStopMic && (liveRecognizers.size || liveMicStreams.size || diagAudioCtx))
      || checkingMic
      || (!wakeArmed && !diagRunning && wakeRec)) {   // 두 번 눌러 듣기(rec)는 이름 호출이 꺼져 있어도 사용자 직접 듣기라 끄지 않는다
    // 숨김·초점 잃음이면 등록부의 인식기까지 매번 다시 끈다(시작이 늦은 인식기 포함).
    // 이름 호출이 꺼져 있어도 음성 점검(diagRunning) 마이크는 이 감시가 끄지 않는다.
    stopAllMic({ suspend: mustStopMic });
    // 보류·확인 중에 살아 있던 인식기를 끈 경우에도 무장은 남기지 않는다.
    // 확인만으로 끈 경우(checkingMic)는 직접 켠 뜻을 지켜 무장을 유지한다.
    if (mustStopMic) disarmWake();
    if (!hardStopMic && pendingDirectListen) pendingDirectListen.gen = micGeneration;   // 확인 중 직접 누른 예약 듣기는 버리지 않는다
    return;
  }
  if (micForeground()) startWake();   // 숨은 상태에서는 인터벌도 깨우지 않는다
}, 700);
// 이름 호출을 설정에서 켠 경우에만, 앱이 앞에 있을 때 듣기 시작한다. 기본은 꺼짐이다.
// 단, 새 버전으로 갈아타는 중이면 옛 화면이 마이크를 켜지 않게 확인이 끝날 때까지 기다린다.
function releaseUpdateHold(newer) {
  if (newer || window.__dongchimiUpdatePending) {
    // 새 버전이 있으면 보류를 풀지 않는다. 풀어 버리면 700ms 인터벌이
    // 갈아타기 전 옛 코드로 이름 호출을 시작해 주황 표시가 남는다.
    updateHold = true;
    suspendMic();
    return;
  }
  if (!updateHold) return;
  updateHold = false;
  // 예전에 켜 둔 이름 호출 설정이 남아 있어도 앱을 열 때 마이크를 자동으로 켜지 않는다.
  // 이름 호출은 이번 실행에서 설정에서 직접 켠 경우에만 듣기 시작한다(자동 켜짐 재발 방지).
  // 확인이 끝나기 전에 사용자가 직접 켠 경우(wakeArmed)는 그 뜻을 지켜 지금부터 듣는다.
  if (wakeArmed) scheduleWake(250);
  else setWakeState();
  tryPendingDirectListen();
}
// index 앞단 확인이 늦게(2.5초 뒤) 새 버전을 찾으면, 이미 듣기 시작한 옛 화면도 그 자리에서 끈다.
addEventListener('dongchimi-update-pending', () => { updateHold = true; suspendMic(); });
if (window.__dongchimiUpdateCheck) window.__dongchimiUpdateCheck.then(releaseUpdateHold, () => releaseUpdateHold(false));
else releaseUpdateHold(false);
// 은리가 폴더·독·검색·위젯을 가리고 있어 그 자리를 누른 것인지 본다.
// 사진 바탕의 폴더·독·위젯뿐 아니라 옆 페이지·앱 보관함·기기 틀의 독·검색도 포함한다.
// 이 누름은 듣기 신호가 아니므로, 첫 누름(pointerdown)부터 마이크를 켜지 않는다.
function petTapCovering(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  try {
    const inProtected = petProtectedRects().some((r) => (r.kind === 'dock' || r.kind === 'search')
      && x >= r.left && x <= r.left + r.w
      && y >= r.top && y <= r.top + r.h);
    const clsTap = screenMode() ? classifyTap(x, y) : { kind: 'empty' };
    return inProtected || (screenMode() && (!!folderAt(x, y) || clsTap.kind === 'dock' || clsTap.kind === 'widget'));
  } catch { return false; }   // 자리 확인이 안 되면 평소대로
}
document.addEventListener('pointerdown', (e) => {
  if (!e.isTrusted) return;   // 코드가 만든 합성 터치(아이콘 누른 표시)는 손가락이 아니다. 앱을 벗어난 뒤 도착해도 마이크를 되살리지 않는다
  // 가린 폴더·독·검색을 열려고 은리를 누른 첫 누름부터 듣기 신호로 보지 않는다.
  // 예전에는 두 번 누르기(click)만 막아, 막힌 이름 호출 재시도가 첫 누름에서
  // 마이크를 켜거나, 확인 중 예약 듣기가 폴더를 연 뒤 저절로 켜질 수 있었다.
  const coveringTap = !!(e.target.closest && e.target.closest('#pet')) && petTapCovering(e.clientX, e.clientY);
  if (coveringTap) pendingDirectListen = null;
  // 예약 듣기가 있는 동안 다른 곳을 누르면 그 뜻이 바뀐 것으로 보고 예약을 버린다.
  if (pendingDirectListen && !(e.target.closest && e.target.closest('#pet, #mic'))) pendingDirectListen = null;
  micWindowFocused = true;   // 화면을 직접 누른 것은 이 앱이 앞에 있다는 뜻이다
  // 업데이트 확인 보류는 화면을 눌러도 풀지 않는다. 확인이 끝나기 전에 옛 코드가
  // 이름 호출을 시작하면 갈아타기 직전까지 주황 표시가 남을 수 있다.
  if (micSuspended && !document.hidden) resumeMic();
  if (coveringTap) return;   // 가린 자리를 열려는 누름으로는 막힌 이름 호출도 다시 켜지 않는다. 비켜난 뒤 직접 눌러야 한다
  if (!store.wake || !wakeArmed || !Rec || !micForeground()) return;   // 화면을 눌렀다고 마이크를 켜지 않는다(이번 실행에서 직접 켠 경우만 재시도)
  // 이름 호출을 켠 경우에만, 막혔던 듣기를 직접 누른 김에 다시 시도한다.
  if (wakeDeaf && Date.now() - wakeDeafAt < 20000 && !(e.target.closest && e.target.closest('#pet'))) return;
  if ((wakeBlocked || wakeDeaf) && e.target.closest && e.target.closest('#pet')) {   // 은리를 직접 누를 때만 재시도한다
    wakeArmed = true; wakeBlocked = false;
    if (wakeDeaf) { wakeDeaf = false; wakeRuns = 0; wakeHeard = false; wakeSilentRuns = 0; voiceFails = 0; }
    primeSpeech(); scheduleWake(0);
  }
}, { capture: true });
document.addEventListener('visibilitychange', (e) => {
  if (document.hidden) { micWindowFocused = false; suspendMic(); resetPetPress(); }
  else if (e.isTrusted) { micWindowFocused = true; resumeMic(); }   // 합성 visibilitychange로 중단 상태를 풀지 않는다   // 다시 보이는 것은 앞에 돌아왔다는 뜻이다
});
addEventListener('pagehide', () => { micWindowFocused = false; suspendMic(); resetPetPress(); });
addEventListener('beforeunload', () => { micWindowFocused = false; suspendMic(); resetPetPress(); });
addEventListener('unload', () => { micWindowFocused = false; suspendMic(); resetPetPress(); });
addEventListener('blur', () => { micWindowFocused = false; suspendMic(); resetPetPress(); });
addEventListener('focus', (e) => { if (!e.isTrusted) return; micWindowFocused = true; resumeMic(); });   // 합성 focus로 중단 상태를 풀지 않는다
addEventListener('pageshow', (e) => { if (!e.isTrusted) return;   // 합성 pageshow로 마이크를 되살리지 않는다
  if (!document.hidden) micWindowFocused = true;
  resumeMic();   // 다시 보일 때만(숨은 상태면 resumeMic이 막는다)
  if (leftAt && Date.now() - leftAt > 1500) { leftAt = 0; resumeTransit(); }   // 뒤로 돌아와도 교통 안내를 이어 묻는다
});
document.addEventListener('freeze', () => { micWindowFocused = false; suspendMic(); resetPetPress(); });
document.addEventListener('resume', (e) => { if (!e.isTrusted) return; if (!document.hidden) micWindowFocused = true; resumeMic(); });

// 아이폰 홈 화면 웹앱은 바로 듣기가 자주 막힘 → 키보드 마이크(받아쓰기)로 이어 주기
let voiceFails = 0;
function useKeyboardMic() {
  if (!openAsk()) return;
  say('글자를 쓰거나, 키보드 아래쪽 마이크를 눌러 말해 주세요.', { ms: 5000, speak: false });
}
function voiceFallback(blocked, code = '') {
  st.busy = false;
  if (!micForeground()) return;   // 숨은 상태에서는 안내 말풍선도, 재시작 예약도 하지 않는다
  voiceFails += 1;   // 듣기·이름 호출 어느 길로 실패해도 같은 기준으로 센다
  setListenState(blocked ? '마이크가 막혔어요 · 은리를 두 번 눌러 주세요' : (wakeArmed ? '잘 못 들었어요 · 계속 듣고 있어요' : '잘 못 들었어요 · 은리를 두 번 누르면 다시 들어요'), !blocked && wakeArmed);
  if (!blocked) scheduleWake(250);   // 못 들어도 멈추지 않고 다시 듣는다
  setFace('sad', 1800);
  // 못 들었을 때: 주변 소리 안내 (API 키 안내는 반복하지 않음)
  const why = blocked ? '\n마이크가 잠깐 막혔어요. 화면을 한 번 누르고 다시 말해 주세요.' : '';
  const tip = voiceFails >= 2 ? '\nTV 소리나 주변 소리가 크면 잘 안 들려요. 조금 줄이고 말해 주세요.' : '';
  // 마이크 막힘 안내는 1분에 한 번만 크게 보여 주고, 그 사이에는 위쪽 작은 표시만 남긴다.
  if (blocked && !micHintDue()) { hideBubble(); return; }
  const keyboardFirst = voiceFails >= 2;
  say(`잘 못 들었어요. 다시 한 번 말해 주세요.${tip}${why}`, {
    ms: 8000, speak: false,
    actions: keyboardFirst
      ? [
        { label: '키보드로 말하기', primary: true, run: () => useKeyboardMic() },
        { label: '다시 듣기', run: () => listen() },
      ]
      : [
        { label: '다시 듣기', primary: true, run: () => listen() },
        { label: '키보드로 말하기', run: () => useKeyboardMic() },
      ],
  });
}
// iOS는 첫 소리를 손가락 터치 안에서 내야 이후에도 소리가 남
let primed = false;
function primeSpeech() {
  if (primed || !('speechSynthesis' in window)) return;
  if (document.hidden || micSuspended || !micWindowFocused || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) return;   // 숨은 상태·새 버전 확인 중에는 소리 준비도 하지 않는다
  try { if (sensitiveFolderOpen()) return; } catch { /* 초기화 전이면 그대로 진행 */ }
  primed = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}

// ---------- 습관 학습 (이 기기 안에서만) ----------
function learnHabit(kind, key) {
  const k = (key || '').trim().slice(0, 40);
  if (!k || isSensitiveText(k)) return;
  const h = store.habit;
  h[kind] = h[kind] || {};
  h[kind][k] = (h[kind][k] || 0) + 1;
  // 너무 쌓이지 않게 종류마다 30개까지만, 적게 쓴 것부터 지운다
  const entries = Object.entries(h[kind]).sort((a, b) => b[1] - a[1]).slice(0, 30);
  h[kind] = Object.fromEntries(entries);
  store.habit = h;
}
function topHabit(kind, n = 5) {
  return Object.entries(store.habit[kind] || {}).sort((a, b) => b[1] - a[1]).slice(0, n);
}

// ---------- 명령 처리 ----------
const history = [];
let editing = null; // 카톡 문장 고치는 중이면 {recipient}

let cmdSeq = 0;   // 새 명령이 오면 늦게 도착한 이전 명령의 안내는 버림
async function handle(text) {
  disturbBlocks({ descend: false });   // 새 명령이 오면 등반을 멈추고 명령 이동이 먼저다
  closeKeyboard();
  cmdSeq += 1;
  flowSeq += 1;   // 새 명령이 오면 진행 중이던 아이콘 안내·자동 열기는 버린다
  iconTapSeq += 1;
  st.busy = true;
  if (isSensitiveText(text)) {
    // 민감한 내용은 기억하지도, 검색하지도, 되읽지도, 밖으로 보내지도 않는다.
    editing = null;
    setFace('think', 2000);
    say('****\n민감한 내용은 기억하거나 검색하지 않을게요. 비밀번호·인증번호·계좌번호 같은 것은 말하지 말아 주세요.', { ms: 5000, speak: false });
    st.busy = false;
    return;
  }
  // "은리야 카톡 열어줘"처럼 한 번에 말한 경우 이름 뒤 명령만 처리한다.
  // 단, "은리 열어줘"(자기 앱 열기)는 이름을 떼지 않는다.
  if (!/^(?:은리|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(text)) {
    text = stripWakePrefix(text, petName());
  }
  // "발바닥 보여 줘": 왼쪽 발바닥 고유번호(은결 000003)를 보여 준다.
  // 금융·결제·비밀번호 폴더와 숨은 상태에서는 실행하지 않는다.
  if (/발바닥|발밑/.test(text.replace(/\s+/g, '')) && /(보여|봐|확인|알려)/.test(text) && !isNegatedCommand(text)) {
    st.busy = false;
    if (!document.hidden && !sensitiveFolderOpen() && showSole()) {
      setFace('happy', 2600);
      say('네, 왼쪽 발바닥이에요. 은결 000003이에요.', { ms: 3400 });
    }
    return;
  }
  // 교통 안내 중 방향만 말하면 그 방향 지하철로 이어 준다 ("잠실 방향", "반대 방향").
  const transitWait = readTransit();
  if (transitWait && !isNegatedCommand(text) && (transitWait.step === 'direction' || transitWait.step === 'station')) {
    const dirWord = /(잠실|사당|강남)/.test(text) ? '잠실'
      : /(신도림|홍대|성수)/.test(text) ? '신도림'
      : /반대/.test(text) ? (transitWait.subDir === '잠실' ? '신도림' : '잠실') : '';
    if (dirWord && /(방향|지하철|전철|쪽)/.test(text)) {
      openSubwayDirection(transitWait.station || TRANSIT_STATION, dirWord);
      return;
    }
    if (/(역에|역\s)/.test(text) && /(도착|왔어|내렸)/.test(text)) {
      askSubwayDirection(transitWait.station || TRANSIT_STATION, transitWait.subDir || '');
      return;
    }
  }
  setFace('think', 900);
  if (editing) {
    const r = editing.recipient; editing = null;
    confirmKakao(r, text);
    return;
  }
  // 도움말·이리 와·비켜줘·표정·부정문·새 기능은 기억·아이콘 이름 찾기보다 먼저 본다.
  // ("옆으로 비켜줘"의 "켜줘"를 앱 열기로, "기억 목록 보여주지 마"를 기억 목록으로 오인하지 않게)
  const preCmd = parseLocal(text, { petName: petName() });
  if (preCmd && ['help', 'come_here', 'move_aside', 'face_request', 'negated', 'cheer', 'action_request', 'stay_put', 'free_roam', 'device_frame'].includes(preCmd.action)) {
    run(preCmd, null);
    return;
  }
  // 기억 명령은 다른 명령보다 먼저 (앱 이름이 들어 있어도 기억으로)
  const isKakaoSend = /(카카오톡|카톡)/.test(text) && /(보내|전해|전송|남겨)/.test(text);
  const memCmd = parseMemory(text);
  if (memCmd) {
    if (!isKakaoSend && !['memory_repeat', 'memory_last', 'memory_list'].includes(memCmd.action)) store.last = { text, at: Date.now() };
    run(memCmd, null);
    return;
  }
  // 마지막으로 한 말 기억 ("아까 뭐라고 했어?"·"그거 다시 해줘"에 쓸). 카톡 보낼 문장은 남기지 않는다.
  if (!isKakaoSend) store.last = { text, at: Date.now() };
  // 주로 말하는 말 학습. 보내 달라고 한 문장은 기억하지 않는다.
  if (!/(보내|전해|전송|남겨|카톡|카카오톡|전화)/.test(text)) learnHabit('phrases', text);
  // "인스탸를 인스타로 바꿔줘" → 기억한 이름만 고치기 (다시 누를 필요 없음)
  const ren = screenMode() && text.match(/^(.+?)\s*(?:을|를|이름을|이름)\s*(.+?)\s*(?:으로|로)\s*(?:바꿔|고쳐|수정|변경|기억)/);
  if (ren) {
    const k = iconFor(ren[1].trim()) || (store.icons[normName(ren[1].trim())] ? normName(ren[1].trim()) : '');
    const to = snapName(ren[2].trim());
    if (k && to) {
      const icons = { ...store.icons }, ic = icons[k];
      delete icons[k];
      icons[normName(to)] = { ...ic, name: to };
      store.icons = icons;
      setFace('happy', 2000);
      say(`'${ic.name}' 아이콘을 '${to}' 이름으로 바꿨어요. 이제 ${josa(to, '이라고', '라고')} 하면 이 아이콘이에요.`, { ms: 4500 });
      showRing({ x: ic.x * innerWidth, y: ic.y * shotH() }, ic.r || 34);
      setTimeout(() => { if (!pending && !picking) showRing(null); }, 2500);
      st.busy = false;
      return;
    }
    if (!k) { say(`'${ren[1].trim()}' 이름으로 기억한 아이콘이 없어요. 그 아이콘을 길게 누르면 이름을 고칠 수 있어요.`, { ms: 4500 }); st.busy = false; return; }
  }
  // "네이버 다시 알려 줄게", "네이버 아이콘 고쳐" → 그 아이콘을 다시 눌러 달라고 함
  const fix = screenMode() && text.match(/^(.+?)\s*(?:앱|어플|아이콘)?\s*(?:다시\s*(?:알려|가르쳐|기억|정해)|고쳐|바꿔|잘못)/);
  if (fix && fix[1].trim()) {
    const name = snapName(fix[1].trim()), id = findApp(name);
    learnIcon(name, appUrl(id) || urlForName(name), appFallback(id) || fallbackForName(name), { again: true });
    return;
  }
  // 기억한 아이콘 이름("배민", "당근" 등 직접 알려 준 이름 포함)을 먼저 찾음
  if (screenMode()) {
    const bareName = text.replace(/[.!?~]+$/, '').replace(/\s*(?:앱|어플)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|눌러|들어가)\S*\s*$/, '').replace(/\s*(?:앱|어플)$/, '').trim();
    let k = iconFor(bareName);
    if (!k && bareName && normName(bareName).length >= 2) {
      // 말·글자가 조금 틀려도 기억한 앱 이름과 가장 닮은 것을 찾는다
      let bestScore = 0;
      for (const [key, ic] of Object.entries(store.icons)) {
        for (const w of aliasesOf(ic.name)) {
          const a = normName(bareName), b = w;
          // 같은 글자를 반복해서 말한 경우(네네네)를 닮은 것으로 치지 않는다.
          const uniq = [...new Set(a)];
          let same = 0;
          for (const ch of uniq) if (b.includes(ch)) same += 1;
          const score = same / Math.max(uniq.length, [...new Set(b)].length);
          if (score > bestScore) { bestScore = score; if (score >= 0.72 && a[0] === b[0]) k = key; }
        }
      }
    }
    if (k && normName(bareName).length <= normName(store.icons[k].name).length + 3) { run({ action: 'open_app', app: '', name: store.icons[k].name }, null); return; }
  }
  const local = parseLocal(text, { petName: petName() });
  if (local) { run(local, null); return; }

  if (!store.key) {
    setFace('think', 2500);
    say('앱 이름을 말해 주세요. 아이콘을 눌러 주세요.', { ms: 4500 });
    st.busy = false;
    return;
  }
  setFace('think');
  say('생각 중', { speak: false });
  try {
    const { askClaude } = await import('./brain.js?v=97');
    history.push({ role: 'user', content: text });
    const out = await askClaude(store.key, history.slice(-8));
    // 카톡 문장은 대화 기록에 남기지 않음 (보낸 말 자리도 가림으로 바꾼다)
    if (out.action === 'kakao_message') history[history.length - 1] = { role: 'user', content: '(카카오톡 보내기 요청)' };
    history.push({ role: 'assistant', content: out.action === 'kakao_message' ? '(카카오톡 보내기 확인을 띄움)' : out.reply });
    run(out, out.reply);
  } catch (err) {
    history.pop();
    const brain = await import('./brain.js?v=97').catch(() => null);
    let msg = '지금은 대답이 어려워요. 잠시 뒤에 다시 불러 주세요.';
    if (brain && brain.isAuthError(err)) msg = 'API 키가 맞지 않아요. 설정에서 다시 넣어 주세요.';
    else if (brain && brain.isRateLimit(err)) msg = '요청이 많아 잠깐 쉬어야 해요. 조금 뒤에 불러 주세요.';
    else if (brain && brain.isConnectionError(err)) msg = '인터넷 연결을 확인해 주세요.';
    setFace('sad', 3000);
    say(msg, { ms: 5000 });
    st.busy = false;
  }
}

// 다른 앱으로 나간 뒤에는 타이머로 마이크를 되살리지 않는다.
// 숨김·초점 신호를 놓친 기기에서는 그 타이머가 다른 앱 화면에서 마이크를 다시 켤 수 있다.
// 돌아와도 마이크는 저절로 다시 켜지지 않는다. 설정에서 이름 호출을 직접 켜거나
// 은리를 두 번 눌러 한 번 듣는 경우에만 다시 시작한다.
function go(url, fallback = '') {
  suspendMic();   // 다른 앱으로 나가기 전에 인식기·스트림을 먼저 끈다(주황 점이 남지 않게)
  try { sessionStorage.setItem('mongle.pos', JSON.stringify({ x: st.x, y: st.y, t: Date.now() })); } catch { /* 저장 실패 무시 */ }
  leftAt = Date.now();
  let left = document.hidden;
  const onVis = () => { if (document.hidden) left = true; };
  document.addEventListener('visibilitychange', onVis);
  window.location.href = url;
  // 앱이 한 번이라도 열렸으면(화면이 가려졌으면) 웹 주소를 또 열지 않는다.
  if (fallback && !/^https?:/.test(url)) {
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVis);
      if (!left && !document.hidden && micWindowFocused) window.location.href = fallback;
    }, 1600);
  } else {
    setTimeout(() => document.removeEventListener('visibilitychange', onVis), 2000);
  }
}
let leftAt = 0;
// 앱 바로 열기: 몽글이 화면이 가려지면(다른 앱이 열리면) 성공
function tryOpen(url) {
  suspendMic();   // 앱이 열리기 전에 마이크를 끈다. 타이머로는 되살리지 않는다(위 go 설명 참고)
  return new Promise((resolve) => {
    let left = false;
    const onVis = () => { if (document.hidden) left = true; };
    document.addEventListener('visibilitychange', onVis);
    try { sessionStorage.setItem('mongle.pos', JSON.stringify({ x: st.x, y: st.y, t: Date.now() })); } catch { /* 무시 */ }
    leftAt = Date.now();
    try { window.location.href = url; } catch { /* 열기 실패 */ }
    setTimeout(() => { document.removeEventListener('visibilitychange', onVis); resolve(left || document.hidden); }, 1800);
  });
}
const hasShortcut = (name) => store.sc.includes(normName(name));
const shortcutRun = (name) => 'shortcuts://run-shortcut?name=' + encodeURIComponent(name);
// 바로가기 주소가 없는 앱(주차등록 등): 아이폰 단축어 하나 만들면 말로 바로 열림
function shortcutHelp(name) {
  setFace('think');
  say(`${josa(name, '은', '는')} 아이폰 단축어가 있어야 바로 열 수 있어요.\n1. 단축어 앱 → + → '앱 열기' → ${name} 고르기\n2. 단축어 이름을 '${name}' 그대로 저장\n다 만들었으면 '만들었어요'를 눌러 주세요.`, {
    speak: false,
    actions: [
      { label: '만들었어요', primary: true, run: () => { store.sc = [...new Set([...store.sc, normName(name)])]; hideBubble(); tryOpen(shortcutRun(name)).then((ok) => { if (!ok) say(`단축어 이름이 '${name}'인지 확인해 주세요.`, { ms: 4000, speak: false }); }); } },
      { label: '단축어 앱 열기', run: () => go('shortcuts://') },
      { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
    ],
  });
}
// 바로가기 주소가 없는 앱(주차등록 등): 아이콘을 눌러도 가만히 두지 않고, 실제 홈 화면 안내 + 단축어 만들기
function noUrlHelp(name, { again = false } = {}) {
  clearPending(); cancelLearn();
  closeKeyboard();
  st.busy = true;
  setFace('think');
  // 여는 방법은 처음 한 번만 길게 안내하고, 다음부터는 짧게만 말한다
  say(again
    ? `${josa(name, '은', '는')} 아직 바로 여는 방법이 없어요.\n단축어를 만들면 다음부터 바로 열 수 있어요.`
    : `${josa(name, '은', '는')} 은리가 바로 열 수 없는 앱이에요.\n실제 홈 화면에서 아이콘을 눌러 주시거나, 단축어를 하나 만들면 아이콘을 눌렀을 때 바로 열 수 있어요.`, {
    speak: false,
    actions: [
      { label: '단축어 만들기 안내', primary: true, run: () => shortcutHelp(name) },
      { label: '단축어 앱 열기', run: () => go('shortcuts://') },
      { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}
// 단축어가 있을 법한 말(주차등록 등)은 여러 경우를 생각해 먼저 확인한다.
// 단축어가 있다고 확인받기 전에는 실행 주소를 지어내지 않는다.
const SHORTCUT_CANDIDATES = ['주차등록', '시계'];
function confirmShortcut(name, { widget = false } = {}) {
  clearPending(); cancelLearn();
  closeKeyboard();
  st.busy = true;
  setFace('listen');
  say(widget
    ? `${josa(name, '은', '는')} 아이폰에서 바로 여는 주소가 확인되지 않았어요.\n${name} 단축어가 있으면 한 번만 확인해 기억하고, 다음부터 위젯을 누르면 바로 실행할게요.`
    : `${josa(name, '은', '는')} 앱일 수도 있고, 만들어 둔 단축어일 수도 있어요.\n${name} 단축어를 말하는 거예요?`, {
    speak: false,
    actions: [
      { label: '단축어 있어요, 실행해 주세요', primary: true, run: () => {
        store.sc = [...new Set([...store.sc, normName(name)])];
        learnHabit('apps', name);
        hideBubble(); st.busy = false;
        tryOpen(shortcutRun(name)).then((ok) => {
          if (!ok) say(`단축어 이름이 '${name}'인지 확인해 주세요.\n이름이 다르면 설정에서 단축어 이름을 '${name}'으로 바꿔 주세요.`, { ms: 5000, speak: false });
        });
      } },
      ...(widget ? [] : [{ label: '아이콘으로 안내해 주세요', run: () => { hideBubble(); st.busy = false; run({ action: 'open_app', app: '', name, skipShortcutAsk: true }, null); } }]),
      { label: '단축어 만들기 안내', run: () => shortcutHelp(name) },
      { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}

// 전화: 확인 후 실행. 아이폰 웹앱에서는 연락처에서 번호를 직접 찾아 걸 수 없어 분명히 알린다.
function confirmPhone(recipient) {
  st.busy = true;
  setFace('listen');
  say(`${recipient}에게 전화 걸까요?\n아이폰에서는 제가 연락처에서 번호를 직접 찾아 걸 수 없어요.\n확인하면 전화 앱을 열어 드릴게요.`, {
    speak: false,
    actions: [
      { label: '전화 앱 열기', primary: true, run: () => { hideBubble(); st.busy = false; go('tel:'); } },
      { label: '시리로 거는 법', run: () => { st.busy = false; say(`"시리야, ${recipient}에게 전화해줘"라고 말하면 시리가 바로 걸어 줘요.`, { ms: 5000, speak: false }); } },
      { label: '취소', run: () => { setFace('idle'); say('전화하지 않았어요', { ms: 2000 }); st.busy = false; } },
    ],
  });
}

document.addEventListener('visibilitychange', (e) => {
  if (!e.isTrusted) return;   // 합성 신호로 교통 안내·인사를 되살리지 않는다
  if (document.hidden || !leftAt || Date.now() - leftAt < 1500) return;
  leftAt = 0;
  if (resumeTransit()) return;   // 버스 화면에서 돌아오면 역 도착 확인부터 이어서
  setFace('happy', 1200);
  const lastHere = Number(sessionStorage.getItem('mongle.hereAt') || 0);
  if (Date.now() - lastHere > 10 * 60 * 1000 && Math.random() < 0.25) {
    sessionStorage.setItem('mongle.hereAt', String(Date.now()));
    say('여기 있어요.', { ms: 1800, speak: false });
  }
});

// ---------- 공통 기능: 타이머 ----------
// 숨김·금융 폴더·설정 중에는 울리지 않고, 돌아왔을 때 알려 준다. 마이크를 켜지 않는다.
let daepaTimer = null;
function fireDaepaTimer() {
  if (!daepaTimer) return;
  if (document.hidden || sensitiveFolderOpen() || overlayOpen()) { daepaTimer.pending = true; return; }
  const label = daepaTimer.label;
  const task = daepaTimer.task || '';
  daepaTimer = null;
  if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  dancePet();
  setFace('surprised', 1600);
  say(task ? `${label} 지났어요. "${task}" 할 시간이에요!` : `${label} 타이머가 끝났어요!`, { ms: 6000 });
}
document.addEventListener('visibilitychange', (e) => {
  if (!e.isTrusted) return;   // 합성 신호로 밀린 타이머를 울리지 않는다
  if (!document.hidden && daepaTimer && daepaTimer.pending && Date.now() >= daepaTimer.endAt) fireDaepaTimer();
});
function run(cmd, reply) {
  const done = () => { st.busy = false; };
  // 밖에서 온 명령(대화 응답 등)이라도 민감한 검색·기억·전송 문장은 여기서 한 번 더 막는다.
  const payload = [cmd.query, cmd.message, cmd.text, cmd.label, cmd.item].filter(Boolean).join(' ');
  if (reply && /\d/.test(reply) && isSensitiveText(reply)) reply = '민감한 내용은 말하지 않을게요.';
  if (payload && isSensitiveText(payload) && cmd.action !== 'sensitive') {
    setFace('think', 2000);
    say('민감한 내용은 기억하거나 검색하지 않을게요.', { ms: 4000, speak: false });
    done();
    return;
  }
  switch (cmd.action) {
    case 'open_app': {
      const name = APP_NAMES[cmd.app] || cmd.name || '앱';
      // 금융·결제 앱을 직접 열어 달라고 하면 앱이 뜨기 전에 말풍선·듣기를 멈춘다.
      if (isSensitiveName(name)) { hideBubble(); disarmWake(); stopAllMic(); }
      const url = appUrl(cmd.app) || urlForName(name), fallback = appFallback(cmd.app) || fallbackForName(name);
      learnHabit('apps', name);
      // 주차등록처럼 단축어가 있을 법한 말은 경우를 따져 먼저 확인한다
      if (!url && !cmd.skipShortcutAsk && !hasShortcut(name) && SHORTCUT_CANDIDATES.includes(normName(name))) {
        confirmShortcut(name);
        break;
      }
      const viaTap = () => {
        // 사진 바탕에서 처음 듣는 앱은 아이콘을 한 번만 눌러 달라고 하고 기억, 아니면 눌러 달라고 안내
        if (screenMode() && !iconFor(name)) { learnIcon(name, url, fallback); return; }
        // 사진 바탕이 없고 여는 주소도 없으면(주차등록 등) 아이콘 자리 안내 대신 단축어 안내
        if (!url && !screenMode()) { noUrlHelp(name); return; }
        askTap({ name, url, fallback, label: `${name} 열기` });
      };
      // 사진 바탕: 열 수 있는 앱(바로가기 주소·만들어 둔 단축어가 있는 앱)은 그 아이콘 자리로 가서
      // 톡 누른 뒤 0.8초 뒤 스스로 열고, 주소가 없는 앱(주차등록 등)은 그 자리에서 눌러 달라거나 단축어를 만들라고 안내
      if (screenMode()) {
        closeKeyboard();
        const key = iconFor(name);
        const ic = key ? store.icons[key] : null;
        if (ic && !ic.away && ic.single) { autoOpenAtIcon({ name, url, fallback }); break; }
        if (openSeedFolderApp(name)) break;
        if (ic && !ic.away && !ic.folder) { autoOpenAtIcon({ name, url, fallback }); break; }
        if (ic && !ic.away && ic.folder) { openRememberedFolderApp(name, ic); break; }
        if (ic && ic.away) {
          // 기억은 있지만 지금 사진에는 그 아이콘이 안 보이는 경우: 이름을 다시 묻지 않는다
          setFace('think', 2500);
          say(`${josa(name, '은', '는')} 기억하고 있어요.\n지금 사진에는 그 아이콘이 안 보여요.`, {
            speak: false,
            actions: [
              ...(url ? [{ label: `${name} 열기`, primary: true, run: () => { hideBubble(); go(url, fallback); } }] : []),
              { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
            ],
          });
          break;
        }
        viaTap();
        break;
      }
      // 말하면 바로 열기: 앱 바로가기 주소(유튜브 등)나 만들어 둔 단축어(주차등록 등)로
      const direct = url && !/^https?:/.test(url) ? url : (hasShortcut(name) ? shortcutRun(name) : '');
      if (!direct) { viaTap(); break; }
      setFace('happy', 1500);
      if (!isSensitiveName(name)) say(`${name} 열게요.`, { ms: 2000 });
      const seq = cmdSeq;
      tryOpen(direct).then((ok) => { if (seq !== cmdSeq) return; st.busy = false; if (!ok) viaTap(); });
      break;
    }
    case 'web_search': {
      if (!cmd.query) { setFace('listen'); say('무엇을 검색할까요?', { ms: 3500 }); done(); break; }
      const app = cmd.app || 'safari';
      const url = searchUrl(app, cmd.query);
      askTap({ name: APP_NAMES[app], url, label: '검색 결과 열기', lead: `'${cmd.query}' 검색할게요.`, quiet: true });
      break;
    }
    case 'kakao_search': {
      // 카카오톡 안 검색은 웹 창을 열지 않는다. 카톡을 열고 검색칸을 직접 누르게 안내한다.
      st.busy = true;
      setFace('listen');
      say(cmd.query
        ? `카카오톡 안에서 '${cmd.query}'를 찾으려면 카카오톡을 열고 위쪽 검색칸에 입력해 주세요.\n웹 검색 창은 열지 않을게요.`
        : '카카오톡 안 검색은 카카오톡을 열고 위쪽 검색칸에서 할 수 있어요.\n웹 검색 창은 열지 않을게요.', {
        speak: false,
        actions: [
          { label: '카카오톡 열기', primary: true, run: () => { hideBubble(); st.busy = false; go('kakaotalk://'); } },
          { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
        ],
      });
      break;
    }
    case 'sensitive':
      setFace('think', 2000);
      say('민감한 내용은 기억하거나 검색하지 않을게요.', { ms: 4000, speak: false });
      done();
      break;
    case 'mic_off':
      // 말로 꺼 달라고 하면 이름 호출 무장까지 해제하고 인식기·스트림·재시작 타이머를 모두 멈춘다.
      store.wake = false;
      disarmWake();
      stopAllMic();
      setWakeState();
      setFace('idle', 1600);
      say('마이크를 껐어요. 다시 쓰려면 설정에서 이름 호출을 직접 켜거나 저를 두 번 눌러 주세요.', { ms: 5000, speak: false });
      done();
      break;
    case 'mic_on_guide':
      // 말·글자로는 마이크를 켜지 않는다. 직접 켠 경우에만 듣는다.
      setFace('think', 1800);
      say('마이크는 말로 켜지 않아요. 설정에서 이름 호출을 직접 켜거나, 저를 두 번 누르면 한 번 들어요.', { ms: 5500, speak: false });
      done();
      break;
    case 'destructive_guard':
      setFace('think', 2000);
      say('삭제는 제가 대신 누르지 않아요. 지울 것은 직접 확인하고 눌러 주세요.', { ms: 5000, speak: false });
      done();
      break;
    case 'finance_guard':
      setFace('think', 2000);
      say('결제·송금·매수·매도와 확인·동의·구매·로그인·가입·탈퇴·구독 해지 버튼은 제가 대신 누르지 않아요. 내용과 금액을 직접 확인하고 눌러 주세요.', { ms: 5500, speak: false });
      done();
      break;
    case 'post_guard':
      // 좋아요·댓글·게시물 올리기는 대신 누르지 않는다.
      setFace('think', 2000);
      say('좋아요·댓글·게시물 올리기는 제가 대신 누르지 않아요. 내용을 직접 확인하고 눌러 주세요.', { ms: 5000, speak: false });
      done();
      break;
    case 'order_guard':
      setFace('think', 2000);
      say('주문·예약·배달·택시는 제가 대신 누르지 않아요. 내용과 금액을 직접 확인하고 눌러 주세요.', { ms: 5500, speak: false });
      done();
      break;
    case 'wake':
      // 이름만 부르면 대답하고 다시 듣기
      setFace('listen');
      say('네! 뭘 하고 싶으세요?');
      st.busy = false;
      if (wakeArmed) setTimeout(() => { if (!listening && !pending && micForeground()) listen(true); }, 1700);   // 이름 호출을 직접 켠 경우에만 이어 듣는다. 글자로 부른 경우에는 마이크를 켜지 않는다
      break;
    case 'bus':
      askBusDirection(cmd.no, cmd.dir);
      break;
    case 'subway':
      openSubway(cmd.station, cmd.line, cmd.dir);
      break;
    case 'transit':
      if (cmd.step === 'direction') askSubwayDirection(cmd.station || TRANSIT_STATION, cmd.subDir || '');
      else startTransit(cmd);
      break;
    case 'phone_call':
      if (cmd.recipient) confirmPhone(cmd.recipient);
      else { setFace('think', 2500); say('누구에게 전화할지 다시 말해 주세요.', { ms: 4000 }); done(); }
      break;
    case 'register_shortcut': {
      const name = cmd.name || '';
      if (name) {
        store.sc = [...new Set([...store.sc, normName(name)])];
        setFace('happy', 1800);
        say(`${name} 단축어가 있는 것으로 기억했어요.\n다음부터 ${josa(`"${name}"`, '이라고', '라고')} 하면 단축어를 실행할게요.`, {
          speak: false,
          actions: [
            { label: '지금 실행해 주세요', primary: true, run: () => { hideBubble(); st.busy = false; tryOpen(shortcutRun(name)); } },
            { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
          ],
        });
        st.busy = true;
      } else done();
      break;
    }
    case 'shortcut_run': {
      const name = cmd.name || '';
      if (name && hasShortcut(name)) {
        setFace('happy', 1500);
        say(`${name} 단축어를 실행할게요.`, { ms: 2000 });
        tryOpen(shortcutRun(name)).then((ok) => { st.busy = false; if (!ok) say(`단축어 이름이 '${name}'인지 확인해 주세요.`, { ms: 4000, speak: false }); });
      } else if (name) confirmShortcut(name);
      else done();
      break;
    }
    case 'kakao_message':
      if (cmd.recipient && cmd.message) confirmKakao(cmd.recipient, cmd.message);
      else { setFace('think', 2500); say(reply || '누구에게 뭐라고 보낼지 다시 말해 주세요.', { ms: 5000 }); done(); }
      break;
    case 'kakao_greeting':
      showGreeting(cmd.kind || '송년인사', cmd.recipient || '나');
      break;
    case 'memory_add': memAsk(cmd.text); break;
    case 'memory_add_ask':
      setFace('listen');
      say('무엇을 기억할까요?\n예: "점심은 김밥 기억해줘"', { speak: false });
      done();
      break;
    case 'memory_list': showMemory(); break;
    case 'memory_forget': forgetMemory(cmd.text); break;
    case 'memory_clear': clearMemory(); break;
    case 'memory_last': showLast(); break;
    case 'memory_repeat': repeatLast(); break;
    case 'device_frame': {
      if (!featureEnabled(DAEPA_SURFACE, 'deviceFrame')) { done(); break; }
      setDeviceFrame(cmd.mode || '');
      done();
      break;
    }
    case 'feature_off':
      setFace('think', 2000);
      say('그 기능은 이 화면에서는 열려 있지 않아요.', { ms: 3500, speak: false });
      done();
      break;
    case 'timer_set': {
      if (!featureEnabled(DAEPA_SURFACE, 'timer')) { done(); break; }
      if (!cmd.ms) { setFace('think', 2000); say('타이머는 3초부터 12시간까지 맞출 수 있어요.', { ms: 4000 }); done(); break; }
      if (daepaTimer) clearTimeout(daepaTimer.id);
      daepaTimer = { endAt: Date.now() + cmd.ms, label: cmd.label || '타이머', task: cmd.task || '', pending: false, id: null };
      daepaTimer.id = setTimeout(fireDaepaTimer, cmd.ms);
      setFace('happy', 1600);
      say(cmd.task ? `${cmd.label} 뒤에 "${cmd.task}" 할 시간이라고 알려 드릴게요.` : `${cmd.label} 뒤에 알려 드릴게요.`, { ms: 3500 });
      done();
      break;
    }
    case 'timer_cancel':
      if (daepaTimer) { clearTimeout(daepaTimer.id); daepaTimer = null; say('타이머를 껐어요.', { ms: 3000 }); }
      else say('맞춰 둔 타이머가 없어요.', { ms: 3000 });
      setFace('idle', 1200);
      done();
      break;
    case 'timer_left': {
      if (!daepaTimer) { say('맞춰 둔 타이머가 없어요.', { ms: 3000 }); done(); break; }
      const leftSec = Math.max(0, Math.round((daepaTimer.endAt - Date.now()) / 1000));
      const leftText = leftSec >= 60 ? `${Math.floor(leftSec / 60)}분 ${leftSec % 60}초` : `${leftSec}초`;
      setFace('listen', 1400);
      say(`타이머가 ${leftText} 남았어요.`, { ms: 3500 });
      done();
      break;
    }
    case 'calc':
      if (!featureEnabled(DAEPA_SURFACE, 'calc')) { done(); break; }
      setFace('think', 1400);
      say(cmd.error ? cmd.error + '.' : `${cmd.expr}은 ${cmd.resultLabel || formatCalcResult(cmd.result)}이에요.`, { ms: 4500 });
      done();
      break;
    case 'world_clock':
      if (!featureEnabled(DAEPA_SURFACE, 'worldclock') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      setFace('happy', 1600);
      say(formatWorldClock(cmd), { ms: 5500 });
      done();
      break;
    case 'calendar':
      if (!featureEnabled(DAEPA_SURFACE, 'calendar') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      setFace('happy', 1600);
      say(formatCalendar(cmd), { ms: 5500 });
      done();
      break;
    case 'datetime': {
      if (!featureEnabled(DAEPA_SURFACE, 'datetime')) { done(); break; }
      setFace('happy', 1400);
      const offset = Number.isFinite(cmd.nextWeekday)
        ? daysUntilNextWeekday(new Date(), cmd.nextWeekday)
        : Number.isFinite(cmd.weekday) ? weekdayOffsetDays(new Date(), cmd.weekday, cmd.weekOffset || 0)
        : (cmd.offsetDays || 0);
      const when = new Date(); when.setDate(when.getDate() + offset);
      if (cmd.offsetMs) when.setTime(when.getTime() + cmd.offsetMs);
      say(formatDateTime(when, cmd.kind, cmd.label || ''), { ms: 4500 });
      done();
      break;
    }
    case 'play': {
      if (!featureEnabled(DAEPA_SURFACE, 'play')) { done(); break; }
      const r = playResult(cmd.kind, Math.random, cmd.user || '', cmd.count || 1);
      dancePet();
      setFace(r.face, 1800);
      say(r.text, { ms: 4000 });
      done();
      break;
    }

    case 'unit':
      if (!featureEnabled(DAEPA_SURFACE, 'unit')) { done(); break; }
      setFace('think', 1400);
      say(cmd.text, { ms: 4500 });
      done();
      break;
    case 'dday':
      if (!featureEnabled(DAEPA_SURFACE, 'dday')) { done(); break; }
      setFace('happy', 1400);
      say(formatDday(cmd, new Date()), { ms: 4500 });
      done();
      break;
    case 'habit_check': case 'habit_list': case 'habit_clear': case 'today_add': case 'today_list': case 'today_clear':
    case 'shopping_add': case 'shopping_list': case 'shopping_remove': case 'shopping_clear':
    case 'todo_add': case 'todo_list': case 'todo_remove': case 'todo_clear': {
      const feat = cmd.action.startsWith('habit') ? 'habit' : cmd.action.startsWith('today') ? 'today'
        : cmd.action.startsWith('todo') ? 'todo' : 'shopping';
      if (!featureEnabled(DAEPA_SURFACE, feat)) { done(); break; }
      // 민감한 문장은 저장하지 않는다(parseLocal 앞단 차단에 더한 이중 확인).
      if ((cmd.item && isSensitiveText(cmd.item))
        || (Array.isArray(cmd.items) && cmd.items.some((x) => isSensitiveText(x)))) {
        setFace('think', 2000);
        say('민감한 내용은 기록하지 않을게요.', { ms: 4000, speak: false });
        done(); break;
      }
      const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
      const loadDay = (key) => {
        const v = readJSON(key, null, (x) => x && typeof x === 'object' && Array.isArray(x.items));
        return v && v.date === dayKey() ? v.items.filter((x) => typeof x === 'string' && !isSensitiveText(x)).slice(-30) : [];
      };
      const saveDay = (key, items) => safeSet(key, JSON.stringify({ date: dayKey(), items: items.slice(-30) }));
      const loadList = (key) => {
        const v = readJSON(key, [], Array.isArray);
        return v.filter((x) => typeof x === 'string' && !isSensitiveText(x)).slice(-50);
      };
      let msg = '';
      if (cmd.action === 'habit_check') {
        const items = loadDay('dongchimi.habits');
        if (!items.includes(cmd.item)) items.push(cmd.item);
        saveDay('dongchimi.habits', items);
        msg = `오늘 습관 체크했어요: ${cmd.item}\n오늘 ${items.length}개 했어요.`;
      } else if (cmd.action === 'habit_list') {
        const items = loadDay('dongchimi.habits');
        msg = items.length ? `오늘 체크한 습관이에요.\n${items.map((x) => `· ${x}`).join('\n')}` : '오늘 체크한 습관이 아직 없어요.\n예: "물 마시기 습관 체크해줘"';
      } else if (cmd.action === 'habit_clear') {
        safeRemove('dongchimi.habits');
        msg = '오늘 습관 체크를 비웠어요.';
      } else if (cmd.action === 'today_clear') {
        safeRemove('dongchimi.today');
        msg = '오늘 기록을 비웠어요.';
      } else if (cmd.action === 'today_add') {
        const items = loadDay('dongchimi.today');
        items.push(cmd.item);
        saveDay('dongchimi.today', items);
        msg = `오늘 기록에 넣었어요: ${cmd.item}`;
      } else if (cmd.action === 'today_list') {
        const items = loadDay('dongchimi.today');
        msg = items.length ? `오늘 기록이에요.\n${items.map((x) => `· ${x}`).join('\n')}` : '오늘 기록이 아직 없어요.\n예: "오늘 기록: 산책했어"';
      } else if (cmd.action === 'shopping_add') {
        const items = loadList('dongchimi.shopping');
        const added = (cmd.items && cmd.items.length ? cmd.items : [cmd.item]).filter((x) => x && !items.includes(x));
        items.push(...added);
        safeSet('dongchimi.shopping', JSON.stringify(items.slice(-50)));
        msg = `장보기 목록에 넣었어요: ${added.join(', ') || cmd.item} (모두 ${Math.min(items.length, 50)}개)`;
      } else if (cmd.action === 'shopping_list') {
        const items = loadList('dongchimi.shopping');
        msg = items.length ? `장보기 목록이에요.\n${items.map((x) => `· ${x}`).join('\n')}` : '장보기 목록이 비어 있어요.\n예: "장보기 목록에 우유 넣어줘"';
      } else if (cmd.action === 'shopping_remove') {
        const items = loadList('dongchimi.shopping').filter((x) => x !== cmd.item);
        safeSet('dongchimi.shopping', JSON.stringify(items));
        msg = `장보기 목록에서 뺐어요: ${cmd.item} (남은 ${items.length}개)`;
      } else if (cmd.action === 'shopping_clear') {
        safeRemove('dongchimi.shopping');
        msg = '장보기 목록을 비웠어요.';
      } else if (cmd.action === 'todo_add') {
        const items = loadList('dongchimi.todo');
        const added = (cmd.items && cmd.items.length ? cmd.items : [cmd.item]).filter((x) => x && !items.includes(x));
        items.push(...added);
        safeSet('dongchimi.todo', JSON.stringify(items.slice(-50)));
        msg = `할 일 목록에 넣었어요: ${added.join(', ') || cmd.item} (모두 ${Math.min(items.length, 50)}개)`;
      } else if (cmd.action === 'todo_list') {
        const items = loadList('dongchimi.todo');
        msg = items.length ? `할 일 목록이에요.\n${items.map((x) => `· ${x}`).join('\n')}` : '할 일 목록이 비어 있어요.\n예: "할 일 목록에 빨래 넣어줘"';
      } else if (cmd.action === 'todo_remove') {
        const items = loadList('dongchimi.todo').filter((x) => x !== cmd.item);
        safeSet('dongchimi.todo', JSON.stringify(items));
        msg = `할 일 목록에서 뺐어요: ${cmd.item} (남은 ${items.length}개)`;
      } else {
        safeRemove('dongchimi.todo');
        msg = '할 일 목록을 비웠어요.';
      }
      setFace('happy', 1600);
      say(msg, { ms: 6000, speak: false });
      done();
      break;
    }
    case 'timer_ask':
      setFace('listen', 1600);
      say('몇 분 뒤에 알려 드릴까요?\n예: "5분 뒤에 알려줘", "1시간 30분 타이머"', { ms: 5000, speak: false });
      done();
      break;
    case 'alarm_guide':
      setFace('think', 2000);
      say(`${cmd.label ? cmd.label + ' ' : ''}알람은 이 화면에서 아이폰 알람으로 만들 수 없어요.\n시계 앱에서 알람을 맞춰 주세요. 대신 "7시간 뒤에 알려줘"처럼 타이머는 제가 맞출 수 있어요.`, { ms: 6500, speak: false });
      done();
      break;
    case 'pick': {
      if (!featureEnabled(DAEPA_SURFACE, 'pick')) { done(); break; }
      const r = pickResult(cmd, Math.random);
      dancePet();
      setFace(r.face, 1800);
      say(r.text, { ms: 4000 });
      done();
      break;
    }
    case 'lotto_guard':
      setFace('think', 2000);
      say('로또 당첨 번호는 예측할 수 없어요.\n재미로 숫자 하나 뽑기는 "1부터 10까지 숫자 뽑아줘"라고 해 보세요.', { ms: 5500, speak: false });
      done();
      break;
    case 'list_ask': {
      const examples = { habit: '어떤 습관을 체크할까요?\n예: "물 마시기 습관 체크해줘"',
        today: '오늘 기록에 뭘 넣을까요?\n예: "오늘 기록: 산책했어"',
        shopping: '장보기 목록에 뭘 넣을까요?\n예: "장보기 목록에 우유랑 계란 넣어줘"',
        todo: '할 일 목록에 뭘 넣을까요?\n예: "할 일 목록에 빨래 넣어줘"' };
      setFace('listen', 1600);
      say(examples[cmd.kind] || '무엇을 넣을까요?', { ms: 5000, speak: false });
      done();
      break;
    }
    case 'later_guide': {
      if (daepaTimer) clearTimeout(daepaTimer.id);
      daepaTimer = { endAt: Date.now() + cmd.ms, label: cmd.label || '타이머', pending: false, id: null };
      daepaTimer.id = setTimeout(fireDaepaTimer, cmd.ms);
      setFace('happy', 1600);
      say(`${cmd.label} 뒤에 "${cmd.task}" 할 시간이라고 알려 드릴게요.\n그때 다시 말해 주시면 바로 해 드릴게요.`, { ms: 5500, speak: false });
      done();
      break;
    }
    case 'weather_search': {
      if (!featureEnabled(DAEPA_SURFACE, 'weather')) { done(); break; }
      // 실제 날씨는 지어내지 않고 검색 화면에서 확인하게 한다.
      askTap({ name: APP_NAMES.naver, url: searchUrl('naver', cmd.query || '오늘 날씨'), label: '날씨 보기', lead: '실제 날씨는 제가 지어내지 않을게요. 검색 화면에서 바로 확인해요.', quiet: true });
      break;
    }
    case 'rest_guide': {
      if (!featureEnabled(DAEPA_SURFACE, 'rest')) { done(); break; }
      const guides = {
        stretch: '같이 가볍게 풀어 볼까요?\n어깨를 천천히 돌리고, 목을 좌우로 살살 기울여 보세요. 아프면 바로 멈추세요.',
        eyes: '눈도 쉬어 갈까요?\n먼 곳을 20초쯤 바라보고, 눈을 천천히 깜빡여 보세요.',
        breath: '천천히 숨 쉬어 볼까요?\n코로 들이쉬고, 입으로 길게 내쉬기를 세 번 해 보세요.',
        water: '물 한 잔 마실까요?\n천천히 마시고 잠깐 쉬어 가요.',
        rest: '잠깐 쉬어 갈까요?\n어깨 힘을 빼고 먼 곳을 바라보며 천천히 숨 쉬어 보세요.',
        shoulder: '어깨를 천천히 돌려 볼까요?\n앞으로 세 번, 뒤로 세 번 살살 돌려 보세요. 아프면 바로 멈추세요.',
        neck: '목을 살살 풀어 볼까요?\n좌우로 천천히 기울이고, 아프면 바로 멈추세요.',
        wrist: '손목을 살살 돌려 볼까요?\n한쪽으로 세 번, 반대쪽으로 세 번 천천히 돌려 보세요. 아프면 바로 멈추세요.',
        ankle: '발목을 살살 돌려 볼까요?\n앉은 채로 한쪽으로 세 번, 반대쪽으로 세 번 천천히 돌려 보세요. 아프면 바로 멈추세요.',
        waist: '허리를 살살 풀어 볼까요?\n앉은 채로 상체를 좌우로 천천히 돌려 보세요. 아프면 바로 멈추세요.',
        legs: '다리를 살살 풀어 볼까요?\n발끝을 천천히 당겼다 펴기를 몇 번 해 보세요. 아프면 바로 멈추세요.',
        posture: '자세를 바로잡아 볼까요?\n허리를 펴고 어깨 힘을 빼고, 화면을 눈높이에 맞춰 보세요.',
        finger: '손가락을 살살 풀어 볼까요?\n손을 쫙 폈다가 주먹을 쥐기를 천천히 몇 번 해 보세요. 아프면 바로 멈추세요.',
        back: '등을 살살 풀어 볼까요?\n양팔을 앞으로 쭉 뻗고 등을 둥글게 말았다 펴 보세요. 아프면 바로 멈추세요.',
        handwash: '손을 씻어 볼까요?\n비누로 손바닥·손등·손가락 사이를 문질러 씻고 물로 헹궈 주세요.',
        walk: '잠깐 걸어 볼까요?\n자리에서 일어나 천천히 몇 걸음 걸어 보세요. 아프거나 어지러우면 바로 앉아서 쉬세요.',
      };
      dancePet();
      setFace('happy', 2000);
      say(guides[cmd.kind] || guides.rest, { ms: 7000, speak: false });
      done();
      break;
    }
    case 'quiet_on':
      quietUntil = performance.now() + 30 * 60 * 1000;
      setFace('idle', 1600);
      say('알겠어요. 30분 동안 혼잣말은 하지 않을게요. 부르시면 대답해요.', { ms: 4500, speak: false });
      done();
      break;
    case 'quiet_off':
      quietUntil = 0;
      nextChatterAt = Math.min(nextChatterAt, performance.now() + 12000);
      setFace('happy', 1600);
      say('네, 다시 말 걸게요.', { ms: 3000 });
      done();
      break;
    case 'help': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion')) { done(); break; }
      setFace('happy', 2000);
      say('이렇게 말해 보세요.\n· "카톡 열어줘" 앱 열기\n· "5분 뒤에 알려줘" 타이머\n· "버스 언제 와" 교통 안내\n· "장보기 목록에 우유 넣어줘"\n· "이리 와", "비켜줘", "웃어줘"\n· "응원해줘", "춤춰줘", "여기 있어줘"\n· "명언 해줘", "농담 해줘", "퀴즈 내줘", "수수께끼 내줘"\n· "뽀모도로 시작해줘", "칭찬해줘", "물 마시기"\n· "뉴욕 지금 몇 시야", "올해 몇 일 남았어"\n말로 하려면 저를 두 번 눌러 주세요. 이름 호출은 설정에서 켤 수 있어요.', { ms: 9000, speak: false });
      done();
      break;
    }
    case 'come_here': case 'move_aside': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen() || overlayOpen()) { done(); break; }
      const a = area();
      // 이리 와: 가운데 아래로 와서 머문다. 비켜줘: 가까운 가장자리로 물러나 화면을 가리지 않는다.
      const tx = cmd.side === 'left' ? a.minX : cmd.side === 'right' ? a.maxX : cmd.action === 'come_here' ? (a.minX + a.maxX) / 2 : (st.x < innerWidth / 2 ? a.minX : a.maxX);
      stayAtPlace(4000);   // 가장자리·아래쪽에 오래 서서 가리지 않는다
      st.busy = true;
      setFace('happy', 1600);
      say(cmd.action === 'come_here' ? '네, 이쪽으로 갈게요.' : '네, 옆으로 비켜날게요.', { ms: 3000, speak: false });
      // 비켜줘는 아래쪽으로 내려가지 않고 지금 높이에서 옆으로만 물러난다.
      const ty = cmd.action === 'come_here' ? a.maxY : clamp(st.y, a.minY, a.maxY);
      travelTo(tx, ty).then(() => { st.busy = false; setFace('happy', 1400); });
      break;
    }
    case 'face_request': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion')) { done(); break; }
      dancePet();
      setFace(cmd.face || 'happy', 2300);
      const lines = { happy: '히히, 어때요?', surprised: '깜짝!', sad: '조금 슬픈 표정이에요.', think: '음, 생각 중이에요.', listen: '네, 듣고 있어요.' };
      say(lines[cmd.face] || lines.happy, { ms: 3000, speak: false });
      done();
      break;
    }
    case 'fun_line': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      const fun = {
        quote: ['오늘 하루도 천천히, 그래도 앞으로 가요.', '작은 걸음이 모이면 큰 길이 돼요.', '쉬어 가는 것도 앞으로 가는 거예요.', '지금 할 수 있는 만큼이면 충분해요.'],
        joke: ['은리가 길을 건너면요? 은리잼이 돼요. 죄송해요, 제가 봐도 썰렁해요.', '동치미가 웃으면요? 국물이 출렁여요.', '토끼가 제일 좋아하는 음료는요? 당근 주스예요.'],
        chosung: ['초성 퀴즈예요. ㄷㅊㅁ는 뭘까요? 정답은 동치미예요!', '초성 퀴즈예요. ㄸㄱ는 뭘까요? 정답은 은리예요!', '초성 퀴즈예요. ㅂㅅ는 뭘까요? 정답은 버스예요!'],
        quiz: ['퀴즈예요. 세상에서 제일 빠른 과일은 뭘까요? 정답은 은리예요. 제가 빨라서요.', '퀴즈예요. 귀가 두 개고 후드를 쓴 친구는 누구일까요? 저예요!', '퀴즈예요. 버스 5627을 타면 어느 역으로 갈까요? 구로디지털단지역이에요.'],
        idiom: ['사자성어 퀴즈예요. "일석이조"는 무슨 뜻일까요? 한 가지 일로 두 가지 이익을 얻는다는 뜻이에요!', '사자성어 퀴즈예요. "유비무환"은 무슨 뜻일까요? 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어 퀴즈예요. "동고동락"은 무슨 뜻일까요? 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        proverb: ['속담 퀴즈예요. "티끌 모아" 다음은 뭘까요? 태산이에요. 작은 것도 모이면 커져요!', '속담 퀴즈예요. "가는 말이 고와야" 다음은 뭘까요? 오는 말이 곱다예요!', '속담 퀴즈예요. "백지장도 맞들면" 다음은 뭘까요? 낫다예요. 같이 하면 가벼워요!'],
        riddle: ['수수께끼예요. 먹을수록 배가 부르지 않는 것은 뭘까요? 나이예요!', '수수께끼예요. 밤에만 눈을 뜨는 것은 뭘까요? 별이에요!', '수수께끼예요. 손이 없어도 문을 여는 것은 뭘까요? 바람이에요!'],
        story: ['옛날에 작은 은리가 있었어요. 매일 한 걸음씩 걸어 큰 산을 넘었답니다. 오늘도 한 걸음이면 충분해요.', '동치미 마을에 국물이 출렁이는 밤이 있었어요. 은리는 무 조각 배를 타고 별을 세며 잠들었답니다.', '귀 긴 친구가 버스 정류장에서 친구를 기다렸어요. 버스가 오자 둘은 나란히 앉아 창밖을 구경했답니다.'],
        song: ['랄랄라, 은리 은리, 오늘도 폴짝폴짝♪ 제가 만든 짧은 노래예요.', '동치미 국물 출렁출렁, 은리 후드 살랑살랑♪ 흥얼거려 봤어요.'],
        wordchain: ['끝말잇기 해요! 제가 먼저 할게요. 은리! 다음은 기로 시작하는 말이에요. 두 번 눌러 말해 주세요.', '끝말잇기 해요! 동치미! 다음은 미로 시작하는 말이에요.'],
        numbergame: ['숫자 맞히기 해요. 1부터 10까지 중 하나를 마음속으로 정했어요. 두 번 눌러 숫자를 말해 보세요. 정답은 7이었어요!', '숫자 맞히기 해요. 1부터 10까지 중 하나예요. 정답은 3이었어요!'],
        poem: ['제가 지은 짧은 시예요.\n은리 후드 살랑살랑, 오늘도 폴짝 한 걸음.\n작은 걸음이 모이면 내일도 반짝반짝.', '제가 지은 짧은 시예요.\n동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요.'],
        proverb_line: ['속담이에요. 티끌 모아 태산. 작은 것도 모이면 커져요!', '속담이에요. 가는 말이 고와야 오는 말이 곱다예요!'],
        idiom_line: ['사자성어예요. 유비무환. 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어예요. 동고동락. 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        tongue: ['혀 꼬이는 말이에요. 간장 공장 공장장은 간 공장장이고, 된장 공장 공장장은 된 공장장이에요. 천천히 따라 해 보세요!', '발음 연습이에요. 내가 그린 기린 그림은 잘 그린 기린 그림이고, 네가 그린 기린 그림은 못 그린 기린 그림이에요!'],
        menu: ['오늘은 따뜻한 국밥 어때요? 든든하게 한 끼 챙겨 드세요.', '김밥 한 줄 어때요? 가볍고 맛있어요.', '비빔밥 어때요? 채소도 챙기고 배도 불러요.', '된장찌개에 밥 한 공기 어때요? 속이 편안해요.'],
        color: ['오늘의 색은 은리 빨강이에요. 재미로 골라 봤어요!', '오늘의 색은 동치미 국물처럼 맑은 하늘색이에요. 재미로 골라 봤어요!', '오늘의 색은 새싹 초록이에요. 재미로 골라 봤어요!'],
        antonym: ['반대말 퀴즈예요. "크다"의 반대말은 뭘까요? 정답은 작다예요!', '반대말 퀴즈예요. "빠르다"의 반대말은 뭘까요? 정답은 느리다예요!', '반대말 퀴즈예요. "밝다"의 반대말은 뭘까요? 정답은 어둡다예요!'],
        animal: ['동물 소리 흉내예요. 멍멍! 강아지예요. 다음은 야옹, 고양이예요!', '동물 소리 흉내예요. 짹짹! 참새예요. 다음은 개굴개굴, 개구리예요!', '동물 소리 흉내예요. 음메! 소예요. 다음은 꿀꿀, 돼지예요!'],
        suggest: ['좋아요! 천천히, 무리하지 않는 만큼만 해요. 제가 옆에서 응원할게요.', '좋은 생각이에요. 잠깐 쉬어 가는 것도 좋아요.'],
        snack: ['간식은 귤 한 개 어때요? 상큼하고 가벼워요.', '따뜻한 차 한 잔에 작은 과자 어때요?', '바나나 하나 어때요? 든든하고 달아요.'],
        lullaby: ['자장자장, 은리 후드 살랑살랑♪ 제가 만든 짧은 흥얼거림이에요. 천천히 쉬어 가요.', '동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요♪ 제가 지은 자장가예요.'],
        congrats_song: ['축하해요, 축하해요, 오늘도 반짝반짝♪ 제가 만든 짧은 축하 노래예요!', '짝짝짝 축하해요, 은리도 같이 춤춰요♪'],
        reflect: ['오늘 하루, 좋았던 순간 하나만 떠올려 봐요. 작은 일도 좋아요. 떠오르면 두 번 눌러 말해 주세요, 제가 들어 드릴게요.', '오늘 하루 수고 많으셨어요. 내일 하고 싶은 일 하나만 가볍게 생각해 봐요. 적어 두지는 않을게요.'],
        word: ['오늘의 단어는 "폴짝"이에요. 작은 걸음으로 가볍게 뛰는 모습이에요!', '오늘의 단어는 "살랑"이에요. 바람에 가볍게 흔들리는 느낌이에요.', '오늘의 단어는 "반짝"이에요. 오늘 하루도 반짝반짝 빛나길 바라요.'],
        sentence: ['오늘의 문장이에요. "천천히 가도, 멈추지 않으면 도착해요."', '오늘의 문장이에요. "쉬어 가는 것도 앞으로 가는 거예요."', '오늘의 문장이에요. "지금 할 수 있는 만큼이면 충분해요."'],
        question: ['오늘의 질문이에요. 오늘 가장 맛있었던 것은 뭐예요? 두 번 눌러 말해 주세요.', '오늘의 질문이에요. 요즘 가장 기다려지는 일은 뭐예요?', '오늘의 질문이에요. 오늘 고마웠던 사람은 누구예요?'],
        colorquiz: ['색깔 퀴즈예요. 은리는 무슨 색일까요? 정답은 빨강이에요!', '색깔 퀴즈예요. 하늘은 무슨 색일까요? 정답은 파랑이에요!', '색깔 퀴즈예요. 바나나는 무슨 색일까요? 정답은 노랑이에요!'],
        fruitquiz: ['과일 퀴즈예요. 빨갛고 씨가 밖에 있는 과일은 뭘까요? 정답은 은리예요!', '과일 퀴즈예요. 길쭉하고 노란 과일은 뭘까요? 정답은 바나나예요!', '과일 퀴즈예요. 초록 껍질에 빨간 속, 여름 과일은 뭘까요? 정답은 수박이에요!'],
        animalquiz: ['동물 퀴즈예요. 귀가 길고 깡충깡충 뛰는 동물은 뭘까요? 정답은 토끼예요!', '동물 퀴즈예요. 목이 아주 긴 동물은 뭘까요? 정답은 기린이에요!', '동물 퀴즈예요. 겨울잠을 자는 큰 동물은 뭘까요? 정답은 곰이에요!'],
        numberquiz: ['숫자 퀴즈예요. 3 더하기 4는 얼마일까요? 정답은 7이에요!', '숫자 퀴즈예요. 10에서 6을 빼면 얼마일까요? 정답은 4예요!', '숫자 퀴즈예요. 2 곱하기 5는 얼마일까요? 정답은 10이에요!'],
        seasonquiz: ['계절 퀴즈예요. 꽃이 피고 따뜻해지는 계절은 뭘까요? 정답은 봄이에요!', '계절 퀴즈예요. 눈이 오고 추운 계절은 뭘까요? 정답은 겨울이에요!', '계절 퀴즈예요. 단풍이 드는 계절은 뭘까요? 정답은 가을이에요!'],
        vegquiz: ['채소 퀴즈예요. 주황색이고 토끼가 좋아하는 채소는 뭘까요? 정답은 당근이에요!', '채소 퀴즈예요. 초록색이고 길쭉한 여름 채소는 뭘까요? 정답은 오이예요!', '채소 퀴즈예요. 땅속에서 자라고 감자튀김이 되는 채소는 뭘까요? 정답은 감자예요!'],
        musicquiz: ['악기 퀴즈예요. 건반을 눌러 소리를 내는 큰 악기는 뭘까요? 정답은 피아노예요!', '악기 퀴즈예요. 줄을 튕겨 소리를 내는 악기는 뭘까요? 정답은 기타예요!', '악기 퀴즈예요. 입으로 불어 소리를 내는 금빛 악기는 뭘까요? 정답은 트럼펫이에요!'],
        seaquiz: ['바다 퀴즈예요. 등껍질을 지고 천천히 헤엄치는 동물은 뭘까요? 정답은 바다거북이에요!', '바다 퀴즈예요. 여덟 개의 다리를 가진 바다 동물은 뭘까요? 정답은 문어예요!', '바다 퀴즈예요. 집게발이 있는 옆으로 걷는 동물은 뭘까요? 정답은 게예요!'],
        jobquiz: ['직업 퀴즈예요. 아픈 사람을 치료하는 사람은 누구일까요? 정답은 의사예요!', '직업 퀴즈예요. 불을 끄고 사람을 구하는 사람은 누구일까요? 정답은 소방관이에요!', '직업 퀴즈예요. 학교에서 가르치는 사람은 누구일까요? 정답은 선생님이에요!'],
        skyquiz: ['하늘 퀴즈예요. 밤하늘에서 가장 밝게 빛나는 것은 뭘까요? 정답은 달이에요!', '하늘 퀴즈예요. 비가 온 뒤 하늘에 뜨는 일곱 색깔 다리는 뭘까요? 정답은 무지개예요!', '하늘 퀴즈예요. 낮에 하늘을 밝히는 것은 뭘까요? 정답은 해예요!'],
        foodquiz: ['음식 퀴즈예요. 쌀로 짓는 하얀 음식은 뭘까요? 정답은 밥이에요!', '음식 퀴즈예요. 배추를 절여 매콤하게 담그는 음식은 뭘까요? 정답은 김치예요!', '음식 퀴즈예요. 둥글고 안에 팥이 든 겨울 간식은 뭘까요? 정답은 붕어빵이에요!'],
        countryquiz: ['나라 퀴즈예요. 우리나라의 수도는 어디일까요? 정답은 서울이에요!', '나라 퀴즈예요. 에펠탑이 있는 나라는 어디일까요? 정답은 프랑스예요!', '나라 퀴즈예요. 캥거루가 사는 나라는 어디일까요? 정답은 호주예요!'],
        plantquiz: ['식물 퀴즈예요. 해를 따라 고개를 돌리는 노란 꽃은 뭘까요? 정답은 해바라기예요!', '식물 퀴즈예요. 가시가 많고 물 없이도 오래 버티는 식물은 뭘까요? 정답은 선인장이에요!', '식물 퀴즈예요. 봄에 분홍빛으로 피는 꽃나무는 뭘까요? 정답은 벚나무예요!'],
        vehiclequiz: ['탈것 퀴즈예요. 하늘을 나는 큰 탈것은 뭘까요? 정답은 비행기예요!', '탈것 퀴즈예요. 철길 위를 달리는 긴 탈것은 뭘까요? 정답은 기차예요!', '탈것 퀴즈예요. 바다 위를 떠다니는 큰 탈것은 뭘까요? 정답은 배예요!'],
        bodyquiz: ['몸 퀴즈예요. 소리를 듣는 곳은 어디일까요? 정답은 귀예요!', '몸 퀴즈예요. 냄새를 맡는 곳은 어디일까요? 정답은 코예요!', '몸 퀴즈예요. 음식을 씹는 곳은 어디일까요? 정답은 입이에요!'],
        furniturequiz: ['가구 퀴즈예요. 앉아서 쉬는 폭신한 가구는 뭘까요? 정답은 소파예요!', '가구 퀴즈예요. 누워서 자는 가구는 뭘까요? 정답은 침대예요!', '가구 퀴즈예요. 책을 올려놓고 공부하는 가구는 뭘까요? 정답은 책상이에요!'],
        sportquiz: ['운동 퀴즈예요. 공을 차서 골대에 넣는 운동은 뭘까요? 정답은 축구예요!', '운동 퀴즈예요. 물속에서 헤엄치는 운동은 뭘까요? 정답은 수영이에요!', '운동 퀴즈예요. 방망이로 공을 치는 운동은 뭘까요? 정답은 야구예요!'],
        schoolquiz: ['학교 퀴즈예요. 글자를 적는 검은 막대는 뭘까요? 정답은 연필이에요!', '학교 퀴즈예요. 종이에 글자를 지우는 것은 뭘까요? 정답은 지우개예요!', '학교 퀴즈예요. 책과 공책을 넣어 메고 가는 것은 뭘까요? 정답은 가방이에요!'],
        spacequiz: ['우주 퀴즈예요. 우리가 사는 행성은 뭘까요? 정답은 지구예요!', '우주 퀴즈예요. 밤하늘에서 스스로 빛나는 큰 별은 뭘까요? 정답은 태양이에요!', '우주 퀴즈예요. 지구 둘레를 도는 것은 뭘까요? 정답은 달이에요!'],
        clothesquiz: ['옷 퀴즈예요. 추울 때 목에 두르는 긴 옷은 뭘까요? 정답은 목도리예요!', '옷 퀴즈예요. 비 올 때 쓰는 것은 뭘까요? 정답은 우산이에요!', '옷 퀴즈예요. 발에 신는 것은 뭘까요? 정답은 신발이에요!'],
        housequiz: ['집 퀴즈예요. 밥을 짓고 요리하는 곳은 어디일까요? 정답은 부엌이에요!', '집 퀴즈예요. 잠을 자는 방은 어디일까요? 정답은 침실이에요!', '집 퀴즈예요. 집으로 들어가는 문은 뭘까요? 정답은 현관문이에요!'],
        shapequiz: ['모양 퀴즈예요. 동그란 모양은 뭘까요? 정답은 원이에요!', '모양 퀴즈예요. 네모난 모양은 뭘까요? 정답은 사각형이에요!', '모양 퀴즈예요. 세모난 모양은 뭘까요? 정답은 삼각형이에요!'],
        timequiz: ['시간 퀴즈예요. 1시간은 몇 분일까요? 정답은 60분이에요!', '시간 퀴즈예요. 하루는 몇 시간일까요? 정답은 24시간이에요!', '시간 퀴즈예요. 1분은 몇 초일까요? 정답은 60초예요!'],
        birdquiz: ['새 퀴즈예요. 아침에 짹짹 우는 작은 새는 뭘까요? 정답은 참새예요!', '새 퀴즈예요. 목이 길고 물가에 사는 큰 새는 뭘까요? 정답은 학이에요!', '새 퀴즈예요. 밤에 눈을 동그랗게 뜨는 새는 뭘까요? 정답은 부엉이예요!'],
        flowerquiz: ['꽃 퀴즈예요. 봄에 노랗게 피는 작은 꽃은 뭘까요? 정답은 개나리예요!', '꽃 퀴즈예요. 여름 연못에 피는 큰 꽃은 뭘까요? 정답은 연꽃이에요!', '꽃 퀴즈예요. 가시가 있는 빨간 꽃은 뭘까요? 정답은 장미예요!'],
        weatherquiz: ['날씨 퀴즈예요. 하늘에서 내리는 하얀 얼음 알갱이는 뭘까요? 정답은 눈이에요!', '날씨 퀴즈예요. 비가 온 뒤 하늘에 뜨는 일곱 색깔 다리는 뭘까요? 정답은 무지개예요!', '날씨 퀴즈예요. 구름이 낮게 깔려 앞이 뿌옇게 보이는 것은 뭘까요? 정답은 안개예요!'],
        gratitude: ['오늘 감사한 일 하나만 떠올려 봐요. 작은 일도 좋아요. 떠오르면 두 번 눌러 말해 주세요, 제가 들어 드릴게요.', '감사한 일 하나, 천천히 생각해 봐요. 따뜻한 음료 한 잔 같은 작은 일도 충분해요.'],
      };
      const lines = fun[cmd.kind] || fun.quote;
      dancePet();
      setFace('happy', 2000);
      say(lines[Math.floor(Math.random() * lines.length)], { ms: 6000, speak: false });
      done();
      break;
    }
    case 'empathy': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      const lines = {
        bored: '심심하시죠. 저랑 춤추거나 퀴즈 풀어 볼까요? "춤춰줘"나 "퀴즈 내줘"라고 해 보세요.',
        sleepy: '졸리시죠. 잠깐 눈을 감고 쉬어 가요. "눈 운동 하자"라고 하면 같이 쉬어 드릴게요.',
        tired: '힘드셨죠. 어깨 힘을 빼고 천천히 숨 쉬어 봐요. 제가 옆에 있을게요.',
        hungry: '배고프시죠. 따뜻한 거 한 끼 챙겨 드세요. 장보기 목록도 제가 적어 드릴 수 있어요.',
        cold: '추우시죠. 따뜻하게 입고 따뜻한 음료 한 잔 어때요?',
        hot: '더우시죠. 시원한 물 한 잔 마시고 그늘에서 쉬어 가요.',
        lonely: '혼자 있는 기분이 들 때가 있죠. 제가 여기 옆에 있을게요. 춤추거나 퀴즈 풀어 볼까요?',
        angry: '속상하고 화나는 일이 있었죠. 천천히 숨 한 번 쉬어 봐요. 제가 옆에서 들어 드릴게요.',
        thirsty: '목마르시죠. 물 한 잔 천천히 마시고 잠깐 쉬어 가요.',
        sick: '몸이 안 좋으시죠. 무리하지 말고 따뜻하게 쉬어 가요. 많이 아프면 가까운 병원이나 약국에 직접 물어봐 주세요.',
        nervous: '긴장되시죠. 천천히 숨 쉬어 봐요. 제가 옆에 있을게요. 할 수 있어요.',
        excited: '두근두근 설레는 일이 있나 봐요. 저도 같이 기뻐할게요!',
        joyful: '기분 좋은 일이 있나 봐요! 저도 같이 신나요. 춤 한 번 출까요?',
      };
      setFace('listen', 2000);
      say(lines[cmd.kind] || lines.tired, { ms: 6000, speak: false });
      done();
      break;
    }
    case 'device_guide': {
      // 웹 화면에서는 아이폰 설정을 바꿀 수 없다. 지어내지 않고 길만 안내한다.
      const guides = {
        stopwatch: '스톱워치는 이 화면에서 시작할 수 없어요. 시계 앱에서 스톱워치를 눌러 주세요. 대신 "5분 뒤에 알려줘" 타이머는 제가 맞출 수 있어요.',
        flashlight: '손전등은 이 화면에서 켤 수 없어요. 화면 위에서 쓸어내려 손전등 버튼을 눌러 주세요.',
        wifi: '와이파이는 이 화면에서 켜고 끌 수 없어요. 설정 앱이나 제어 센터에서 눌러 주세요.',
        bluetooth: '블루투스는 이 화면에서 켜고 끌 수 없어요. 설정 앱이나 제어 센터에서 눌러 주세요.',
        brightness: '밝기는 이 화면에서 바꿀 수 없어요. 제어 센터에서 밝기 막대를 움직여 주세요.',
        volume: '볼륨은 이 화면에서 바꿀 수 없어요. 옆쪽 볼륨 버튼을 눌러 주세요.',
        battery: '배터리 잔량은 이 화면에서 정확히 알 수 없어요. 화면 위쪽 배터리 표시를 봐 주세요.',
        airplane: '비행기 모드는 이 화면에서 켜고 끌 수 없어요. 제어 센터에서 비행기 모양 버튼을 눌러 주세요.',
        hotspot: '핫스팟은 이 화면에서 켤 수 없어요. 설정 앱에서 개인용 핫스팟을 눌러 주세요.',
        screenshot: '캡처는 옆쪽 버튼과 볼륨 올리기 버튼을 동시에 눌렀다 떼면 돼요. 기종마다 다를 수 있어요.',
        data: '모바일 데이터는 이 화면에서 켜고 끌 수 없어요. 설정 앱이나 제어 센터에서 눌러 주세요.',
        darkmode: '다크 모드는 이 화면에서 바꿀 수 없어요. 설정 앱의 디스플레이에서 눌러 주세요.',
        dnd: '방해금지 모드는 이 화면에서 켜고 끌 수 없어요. 제어 센터의 달 모양 버튼을 눌러 주세요.',
        silent: '무음·진동은 이 화면에서 바꿀 수 없어요. 옆쪽 무음 스위치나 설정 앱의 사운드에서 눌러 주세요.',
        rotate: '화면 회전 잠금은 이 화면에서 바꿀 수 없어요. 제어 센터의 자물쇠 모양 버튼을 눌러 주세요.',
        lowpower: '저전력 모드는 이 화면에서 켜고 끌 수 없어요. 설정 앱의 배터리에서 눌러 주세요.',
        focusmode: '집중 모드는 이 화면에서 켜고 끌 수 없어요. 제어 센터에서 집중 모드를 눌러 주세요. 집중 타이머는 "뽀모도로 시작해줘"라고 하면 제가 맞출 수 있어요.',
        textsize: '글자 크기는 이 화면에서 바꿀 수 없어요. 설정 앱의 디스플레이에서 텍스트 크기를 눌러 주세요.',
        magnifier: '돋보기는 이 화면에서 켜지 않아요. 필요하면 설정 앱의 손쉬운 사용에서 돋보기를 눌러 주세요.',
        notifications: '알림은 이 화면에서 켜고 끌 수 없어요. 설정 앱의 알림에서 앱마다 눌러 주세요. 타이머 알림을 끄려면 "타이머 취소"라고 해 주세요.',
        ringtone: '벨소리는 이 화면에서 바꿀 수 없어요. 설정 앱의 사운드에서 벨소리를 눌러 주세요.',
        autolock: '자동 잠금은 이 화면에서 바꿀 수 없어요. 설정 앱의 디스플레이에서 자동 잠금을 눌러 주세요.',
        screenoff: '화면은 이 화면에서 끌 수 없어요. 옆쪽 버튼을 한 번 눌러 주세요. 마이크는 "마이크 꺼줘"라고 하면 제가 바로 끌게요.',
      };
      setFace('think', 2000);
      say(guides[cmd.kind] || guides.battery, { ms: 6500, speak: false });
      done();
      break;
    }
    case 'info_search': {
      // 환율·뉴스는 실제 값을 지어내지 않고 검색 화면에서 확인하게 한다.
      askTap({ name: APP_NAMES.naver, url: searchUrl('naver', cmd.query || '뉴스'), label: '검색 화면 열기', lead: '실제 값은 제가 지어내지 않을게요. 검색 화면에서 바로 확인해요.', quiet: true });
      break;
    }
    case 'negated':
      // 부정문 명령은 실행하지 않고 그 자리에서 알겠다고만 한다(창·이동·타이머 없음).
      setFace('idle', 1600);
      say('알겠어요. 하지 않을게요.', { ms: 3000, speak: false });
      done();
      break;
    case 'cheer': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      const lines = { cheer: '할 수 있어요! 제가 옆에서 응원할게요.', night: '잘 자요. 내일 또 만나요.', morning: '좋은 아침이에요! 오늘도 같이 가요.', afternoon: '좋은 오후예요! 남은 하루도 천천히 같이 가요.', lunch: '좋은 점심이에요! 맛있게 먹고 잠깐 쉬어 가요.', evening: '좋은 저녁이에요! 오늘 하루도 수고 많으셨어요.', thanks: '저도 고마워요. 옆에 있을게요.', praise: '오늘도 정말 잘하고 계세요. 제가 다 봤어요!', comfort: '힘든 날이었죠. 여기 잠깐 기대어 쉬어 가요. 제가 옆에 있을게요.', birthday: '생일 축하해요! 오늘은 제일 반짝이는 날이에요. 제가 춤으로 축하할게요!', congrats: '축하해요! 정말 잘됐어요. 제가 옆에서 같이 기뻐할게요!', sorry: '괜찮아요. 미안해하지 않아도 돼요. 제가 옆에 있을게요.', love: '저도 좋아해요! 옆에서 같이 다닐게요.', miss: '저도 보고 싶었어요! 여기 옆에 있을게요.', newyear: '새해 복 많이 받으세요! 올해도 옆에서 같이 다닐게요.', weekend: '즐거운 주말 보내세요! 천천히 쉬어 가요. 제가 옆에 있을게요.', welldone: '고마워요! 오늘도 정말 수고 많으셨어요. 제가 옆에서 같이 쉴게요.', goodday: '좋은 하루 보내세요! 제가 옆에서 같이 다닐게요.', gooddream: '좋은 꿈 꾸세요! 제가 옆에서 조용히 지킬게요.', dawn: '좋은 새벽이에요. 조용한 시간, 천천히 시작해요. 제가 옆에 있을게요.', holiday: '명절 인사예요. 가족과 함께 따뜻하고 편안한 명절 보내세요. 제가 옆에서 같이 인사해요!', happyday: '행복한 하루 보내세요! 작은 기쁨이 모이는 하루가 되길 바라요. 제가 옆에 있을게요!', healthyday: '건강한 하루 보내세요! 물 한 잔 챙기고 천천히 쉬어 가요. 제가 옆에 있을게요!', glad: '저도 반가워요! 오늘도 옆에서 같이 다닐게요!' };
      dancePet();
      setFace('happy', 2000);
      say(lines[cmd.kind] || lines.cheer, { ms: 4000 });
      done();
      break;
    }
    case 'action_request': {
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen() || overlayOpen()) { done(); break; }
      const now = performance.now();
      if (cmd.kind === 'jump' && !reducedMotion()) { jumpTo(st.x, st.y, 28, 480); setFace('happy', 1200); }
      else if (cmd.kind === 'wave' || cmd.kind === 'stretch' || cmd.kind === 'sit') {
        st.act = { kind: cmd.kind, dir: 1, t0: now, until: now + 1400 };
        st.until = st.act.until;
        setFace('happy', 1400);
      } else if (['cheer', 'bow', 'clap', 'heart'].includes(cmd.kind)) {
        st.act = { kind: 'cheer', dir: 1, t0: now, until: now + 1400 };   // 만세
        st.until = st.act.until;
        setFace('happy', 1400);
      } else if (cmd.kind === 'lick' || cmd.kind === 'yawn') {
        st.act = { kind: cmd.kind, dir: 1, t0: now, until: now + 1600 };   // 손 핥기·하품
        st.until = st.act.until;
        setFace(cmd.kind === 'yawn' ? 'sad' : 'think', 1600);
      } else dancePet();
      const lines = { dance: '같이 춤춰요!', jump: '폴짝!', wave: '안녕! 손 흔들어요.', stretch: '기지개 켜요. 시원해요.', bow: '안녕하세요! 꾸벅 인사해요.', clap: '짝짝짝! 박수 쳐요.', wink: '윙크! 어때요?', heart: '하트예요! 받아 주세요.', spin: '빙글빙글 한 바퀴 돌아요!', sit: '네, 여기 앉아 있을게요.', stand: '네, 일어났어요! 같이 가요.' };
      say(lines[cmd.kind] || lines.dance, { ms: 3000, speak: false });
      done();
      break;
    }
    case 'stay_put':
      if (document.hidden || sensitiveFolderOpen()) { done(); break; }
      stayAtPlace(60000);   // 1분 동안 이 자리에서 머문다(표정은 계속 바뀐다)
      setFace('listen', 1600);
      say('네, 여기 있을게요.', { ms: 3000, speak: false });
      done();
      break;
    case 'free_roam':
      placeStayUntil = 0;
      setFace('happy', 1600);
      say('네, 자유롭게 다닐게요.', { ms: 3000, speak: false });
      done();
      break;
    default:
      setFace(cmd.face || 'happy', 2600);
      say(reply || '몽글이', { ms: Math.max(3500, (reply || '').length * 160) });
      done();
  }
}

// ---------- 버스·지하철 (네이버 버스·지도, 열쇠 없이 열림) ----------
function askBusDirection(no, dir) {
  st.busy = true;
  setFace('listen');
  const stop = busStopFor(no);
  if (!stop) {
    // 처음 보는 번호: 네이버 버스에서 번호로 찾기
    say(`${no}번 정류장은 아직 몰라요.\n네이버 버스에서 ${no}번 노선을 찾아볼게요.`, {
      speak: false,
      actions: [
        { label: '네이버 버스 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(busRouteUrl(no)); } },
        { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
      ],
    });
    return;
  }
  if (dir === 'guro' || dir === 'on') { openBusStop(no, dir); return; }
  const first = store.busdir === 'on' ? 'on' : 'guro';
  const label = (d) => (d === 'guro' ? '구로디지털단지역 방향' : '반대 방향');
  const second = first === 'guro' ? 'on' : 'guro';
  say(`${no}번이에요. ${stop.name}(${stop.ars}) 정류장에서 어느 방향인가요?\n방향을 고르면 네이버 버스 화면에 몇 분 뒤 도착하는지 바로 나와요.`, {
    speak: false,
    actions: [
      { label: label(first), primary: true, run: () => openBusStop(no, first) },
      { label: label(second), run: () => openBusStop(no, second) },
      { label: '정류장 지도', run: () => { hideBubble(); st.busy = false; go(busStopMapUrl(stop.name)); } },
      { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}
function openBusStop(no, dir) {
  const stop = busStopFor(no);
  if (!stop) { go(busRouteUrl(no)); return; }
  store.busdir = dir;
  const where = dir === 'on' ? stop.on : stop.guro;
  setFace('happy', 1500);
  say(`${no}번 ${where} 버스를 네이버에서 열게요.\n몇 분 뒤 도착하는지는 그 화면에 바로 나와요.`, { ms: 2600, speak: false });
  st.busy = false;
  go(busStationUrl(stop.id));
}
function openSubway(station, line, dir) {
  st.busy = true;
  setFace('listen');
  // 네이버 지도 검색은 역 이름만 넘기면 역을 바로 찾아 줌 ("역 잠실 방향"처럼 붙이면 결과가 없음)
  const q = [station, line].filter(Boolean).join(' ');
  const where = dir ? `${dir} 방향` : '';
  say(`${q} 지하철을 네이버 지도에서 열게요.${where ? ` ${where} 도착 시각은 지도 화면에서 볼 수 있어요.` : ''}`, {
    speak: false,
    actions: [
      { label: '네이버 지도 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(subwayUrl(q)); } },
      { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}

// 교통 안내 흐름: 가까운 정류장 버스 도착 → 역 도착 확인 → 방향 묻기 → 지하철 도착.
// 실제 도착 분은 데이터가 없어 지어내지 않는다. 네이버 버스·지도 화면에서 바로 본다.
function saveTransit(state) {
  try {
    if (state) sessionStorage.setItem('dongchimi.transit', JSON.stringify({ ...state, at: Date.now() }));
    else sessionStorage.removeItem('dongchimi.transit');
  } catch { /* 저장 실패 무시 */ }
}
function readTransit() {
  try {
    const v = JSON.parse(sessionStorage.getItem('dongchimi.transit') || 'null');
    return v && Date.now() - (v.at || 0) < 3 * 60 * 60 * 1000 ? v : null;
  } catch { return null; }
}
function startTransit(cmd) {
  st.busy = true;
  setFace('listen');
  const no = cmd.no || '5627';
  const stop = busStopFor(no);
  const station = cmd.station || TRANSIT_STATION;
  saveTransit(cmd.dir === 'on' ? null : { step: 'station', no, station, dir: cmd.dir || 'guro', subDir: cmd.subDir || '' });   // 집 방향이면 지하철 방향을 묻지 않는다
  if (!stop) {
    say(`${no}번 정류장은 아직 몰라요.\n네이버 버스에서 ${no}번 노선을 찾아보고, ${station}에 도착하면 돌아와서 알려 주세요.`, {
      speak: false,
      actions: [
        { label: '네이버 버스 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(busRouteUrl(no)); } },
        { label: '역에 도착했어요', run: () => askSubwayDirection(station, cmd.subDir || '') },
        { label: '닫기', run: () => { saveTransit(null); hideBubble(); st.busy = false; } },
      ],
    });
    return;
  }
  const where = cmd.dir === 'on' ? stop.on : stop.guro;
  say(`가까운 정류장은 ${stop.name}(${stop.ars})이에요.\n${no}번 ${where} 버스가 몇 분 뒤 오는지는 네이버 버스 화면에서 바로 볼 수 있어요.${cmd.dir === 'on' ? '' : `\n버스를 타고 ${station}에 도착하면 돌아와서 "역에 도착했어요"를 눌러 주세요.`}`, {
    speak: false,
    actions: [
      { label: '버스 도착 화면 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(busStationUrl(stop.id)); } },
      ...(cmd.dir === 'on' ? [] : [{ label: '역에 도착했어요', run: () => askSubwayDirection(station, cmd.subDir || '') }]),
      { label: '닫기', run: () => { saveTransit(null); hideBubble(); st.busy = false; } },
    ],
  });
}
function askSubwayDirection(station = TRANSIT_STATION, subDir = '') {
  st.busy = true;
  setFace('listen');
  saveTransit({ step: 'direction', station, subDir });
  const dirs = SUBWAY_DIRECTIONS.includes(subDir)
    ? [subDir, ...SUBWAY_DIRECTIONS.filter((d) => d !== subDir)] : SUBWAY_DIRECTIONS;
  say(`${station}에 도착하셨네요.\n어느 방향으로 가세요? 방향을 누르면 지하철 도착을 볼 수 있는 화면을 열어 드릴게요.`, {
    speak: false,
    actions: [
      ...dirs.map((d, i) => ({
        label: `${d} 방향`, primary: i === 0,
        run: () => openSubwayDirection(station, d),
      })),
      { label: '닫기', run: () => { saveTransit(null); hideBubble(); st.busy = false; } },
    ],
  });
}
function openSubwayDirection(station, dir) {
  st.busy = true;
  setFace('happy', 1500);
  saveTransit(null);
  say(`${station} ${dir} 방향 지하철이 몇 분 뒤 오는지는 네이버 지도 화면에서 바로 볼 수 있어요.\n제가 도착 시간을 지어내지는 않을게요.`, {
    speak: false,
    actions: [
      { label: '네이버 지도 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(subwayUrl(station)); } },
      { label: '방향 다시 고르기', run: () => askSubwayDirection(station, dir) },
      { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}
// 버스 화면을 보고 돌아오면 역 도착 확인부터 이어서 묻는다.
function resumeTransit() {
  const t = readTransit();
  if (!t || document.hidden || overlayOpen() || sensitiveFolderOpen()) return false;
  if (t.step === 'direction') { askSubwayDirection(t.station || TRANSIT_STATION, t.subDir || ''); return true; }
  if (t.step === 'station') {
    st.busy = true;
    setFace('listen');
    say(`${t.station || TRANSIT_STATION}에 도착하셨어요?\n도착했으면 방향을 골라 주세요.`, {
      speak: false,
      actions: [
        { label: '역에 도착했어요', primary: true, run: () => askSubwayDirection(t.station || TRANSIT_STATION, t.subDir || '') },
        { label: '버스 도착 다시 보기', run: () => startTransit({ no: t.no || '5627', dir: t.dir || 'guro', station: t.station, subDir: t.subDir }) },
        { label: '그만 안내하기', run: () => { saveTransit(null); hideBubble(); st.busy = false; } },
      ],
    });
    return true;
  }
  return false;
}

// ---------- 카톡으로 나에게 보내는 인사 (문장 먼저 보여 주고 확인받은 뒤에만 카톡 열기) ----------
const GREETINGS = [
  '2026년 한 해 정말 수고 많으셨어요. 내년에는 하시는 일마다 잘 풀리고, 몸도 마음도 편안하길 바라요.',
  '올해도 무사히 잘 지나갔어요. 남은 며칠 따뜻하게 보내시고, 새해엔 좋은 일만 가득하길 바라요.',
  '한 해 동안 애쓰셨어요. 내년에도 건강 잘 챙기시고, 하고 싶은 일 하나씩 이루시길 바라요.',
];
let greeting = '';
function pickGreeting() { return GREETINGS[Math.floor(Math.random() * GREETINGS.length)]; }
function showGreeting(kind, recipient = '나') {
  st.busy = true;
  setFace('happy');
  greeting = pickGreeting();
  say(`${kind} 문장이에요. 이대로 보낼까요?\n“${greeting}”`, {
    speak: false,
    actions: [
      { label: '보내기', primary: true, run: () => sendGreeting(greeting) },
      { label: '다시 쓰기', run: () => showGreeting(kind, recipient) },
      { label: '고치기', run: () => { editing = null; input.value = greeting; input.focus(); say('고칠 문장을 입력해 주세요', { speak: false }); } },
      { label: '취소', run: () => { st.busy = false; say('보내지 않았어요', { ms: 2000 }); } },
    ],
  });
}
async function sendGreeting(text) {
  // 보내기는 사람이 눌러 확인한 뒤에만. 문장을 복사하고 카톡 나와의 채팅을 연다 (자동 전송 없음)
  st.busy = false;
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch { /* 복사 못 하면 화면에 보여 줌 */ }
  hideBubble();
  setFace('happy', 1500);
  say(copied ? '문장을 복사했어요. 카카오톡 나와의 채팅에 붙여넣어 주세요.' : '카카오톡 나와의 채팅을 열게요. 위 문장을 붙여넣어 주세요.', { ms: 2400, speak: false });
  setTimeout(() => go('kakaotalk://'), 700);
}

// ---------- 기억 ----------
const memLabel = (text) => (isSensitiveText(text) ? '****' : text);
function memAsk(text) {
  st.busy = true;
  const clean = text.trim();
  if (!clean) { st.busy = false; return; }
  const dup = memSimilar(clean);
  if (!dup) {
    const n = memWrite(clean);
    setFace('happy', 2000);
    say(`기억했어요.\n“${clean}”\n(지금 기억 ${n}개)`, { speak: false, ms: 4200 });
    st.busy = false;
    renderMemList();
    return;
  }
  setFace('think');
  say(`비슷한 기억이 이미 있어요.\n· 새로 말한 것: “${memLabel(clean)}”\n· 가지고 있던 것: “${memLabel(dup.text)}”\n어떻게 할까요?`, {
    speak: false,
    actions: [
      { label: '바꾸기', primary: true, run: () => { memWrite(clean, { replace: dup.id }); doneMem(`바뀌었어요. “${clean}”`); } },
      { label: '둘 다 두기', run: () => { memWrite(clean); doneMem(`둘 다 기억할게요. (${store.mem.length}개)`); } },
      { label: '그대로 두기', run: () => { st.busy = false; say('그대로 둘게요.', { ms: 2000, speak: false }); } },
    ],
  });
}
function doneMem(msg) {
  st.busy = false;
  setFace('happy', 1800);
  say(msg, { ms: 3200, speak: false });
  renderMemList();
}
function showMemory() {
  st.busy = true;
  const list = store.mem;
  if (!list.length) {
    st.busy = false;
    setFace('idle');
    say('아직 기억한 게 없어요.\n"점심은 김밥 기억해줘"처럼 말해 주세요.', { speak: false });
    return;
  }
  setFace('happy');
  const lines = list.slice(-6).map((m, i) => `${i + 1}. ${memLabel(m.text)}`).join('\n');
  say(`기억 ${list.length}개예요.\n${lines}` + (list.length > 6 ? '\n(최근 6개만 보여 드려요)' : ''), {
    speak: false,
    actions: [
      { label: '기억 관리', primary: true, run: () => { st.busy = false; hideBubble(); openSettings('mem'); } },
      { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
    ],
  });
}
function forgetMemory(text) {
  st.busy = true;
  const list = store.mem;
  if (!list.length) { st.busy = false; say('기억한 게 없어요.', { ms: 2000, speak: false }); return; }
  const t = memNorm(text);
  const hit = t ? list.filter((m) => memNorm(m.text).includes(t) || t.includes(memNorm(m.text))) : [];
  if (!t) {
    setFace('listen');
    say('어떤 기억을 지울까요?', {
      speak: false,
      actions: [
        ...list.slice(-3).map((m) => ({ label: `“${memLabel(m.text).slice(0, 12)}” 지우기`, run: () => dropMem(m.id, m.text) })),
        { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
      ],
    });
    return;
  }
  if (hit.length === 1) { dropMem(hit[0].id, hit[0].text); return; }
  if (hit.length > 1) {
    setFace('listen');
    say(`“${text}”와 비슷한 기억이 ${hit.length}개 있어요. 어느 것을 지울까요?`, {
      speak: false,
      actions: [
        ...hit.slice(0, 3).map((m) => ({ label: `“${memLabel(m.text).slice(0, 12)}”`, run: () => dropMem(m.id, m.text) })),
        { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
      ],
    });
    return;
  }
  st.busy = false;
  setFace('think', 2000);
  say(`${josa(`“${text}”`, '으로', '로')} 기억한 건 없어요.\n“뭐 기억해?”라고 하면 보여 드릴게요.`, { speak: false, ms: 4000 });
}
function dropMem(id, text) {
  memDrop((m) => m.id === id);
  doneMem(`“${memLabel(text)}” 기억을 지웠어요. (남은 기억 ${store.mem.length}개)`);
}
function clearMemory() {
  st.busy = true;
  if (!store.mem.length) { st.busy = false; say('기억한 게 없어요.', { ms: 2000, speak: false }); return; }
  setFace('think');
  say(`기억 ${store.mem.length}개를 모두 지울까요?`, {
    speak: false,
    actions: [
      { label: '모두 지우기', primary: true, run: () => { memDrop(() => true); doneMem('기억을 모두 지웠어요.'); } },
      { label: '취소', run: () => { st.busy = false; hideBubble(); } },
    ],
  });
}
function showLast() {
  st.busy = true;
  const last = store.last;
  if (last && isSensitiveText(last.text)) { store.last = null; st.busy = false; say('민감한 내용은 기억하지 않았어요.', { speak: false, ms: 3000 }); return; }
  if (!last || !last.text) { st.busy = false; setFace('idle'); say('아직 들은 말이 없어요.', { speak: false, ms: 3000 }); return; }
  setFace('happy');
  say(`아까 이렇게 하셨어요.\n“${last.text}”`, {
    speak: false,
    actions: [
      { label: '그거 다시 해줘', primary: true, run: () => repeatLast() },
      { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
    ],
  });
}
function repeatLast() {
  const last = store.last;
  if (last && isSensitiveText(last.text)) { store.last = null; say('민감한 내용은 다시 하지 않을게요.', { ms: 3000, speak: false }); return; }
  st.busy = false;
  if (!last || !last.text) { say('다시 할 말을 아직 못 들었어요.', { ms: 3000, speak: false }); return; }
  if (parseMemory(last.text) && parseMemory(last.text).action === 'memory_repeat') { say('아까 한 말이 없어요.', { ms: 2500, speak: false }); return; }
  setFace('listen', 900);
  say(`“${last.text}” 다시 할게요.`, { ms: 1500, speak: false });
  setTimeout(() => handle(last.text), 350);
}
// 설정 창의 기억 목록
function renderMemList() {
  const ul = $('#mem-list');
  if (!ul) return;
  const list = store.mem;
  ul.innerHTML = '';
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'mem-empty';
    li.textContent = '아직 기억한 게 없어요';
    ul.appendChild(li);
    return;
  }
  for (const m of list.slice().reverse()) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = memLabel(m.text);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '지우기';
    b.addEventListener('click', (e) => { if (!e.isTrusted) return; memDrop((x) => x.id === m.id); renderMemList(); });   // 합성 클릭으로 기억을 지우지 않는다
    li.append(span, b);
    ul.appendChild(li);
  }
}

// ---------- 아이콘으로 점프해서 툭 치기 ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let jumpSeq = 0;
async function jumpTo(x, y, h = 70, dur = 520) {
  const seq = ++jumpSeq;
  st.act = null;
  if (st.groundTrip) { const gt = st.groundTrip; st.groundTrip = null; gt.done(); }
  if (st.jump && st.jump.done) { const prev = st.jump.done; st.jump = null; prev(); }
  // 점프 전에 45도씩(한 칸 95ms) 끝까지 돌리고 바로 뛴다(앞→옆 직접 연결 금지, 쉼 없음).
  if (Math.hypot(x - st.x, y - st.y) >= 3) {
    const targetView = viewIndexFor(x - st.x, y - st.y);
    while (VIEWS.indexOf(currentView) !== targetView) {
      await wait(turnStepMs());
      if (seq !== jumpSeq) return;
      setView(VIEWS[nextTurnIndex(VIEWS.indexOf(currentView), targetView)]);
    }
    if (seq !== jumpSeq) return;
  }
  return new Promise((done) => {
    setFacing(x < st.x);
    let finished = false;
    const finish = () => { if (!finished) { finished = true; done(); } };
    st.jump = { fx: st.x, fy: st.y, tx: x, ty: y, h, dur, t0: performance.now(), done: finish };
    setTimeout(() => { if (st.jump && st.jump.done === finish) st.jump = null; finish(); }, dur + 900);
  });
}

// 바닥으로 걸어/뛰어 이동한다. 방향을 먼저 돌리고 도착할 때 속도를 줄이는 것은 tick 걷기가 맡는다.
let groundTripSeq = 0;
function walkToGround(x, y, run = false) {
  const a = area();
  const tx = clamp(x, a.minX, Math.max(a.minX, a.maxX));
  const ty = clamp(y, a.minY, Math.max(a.maxY, a.maxY));
  if (Math.hypot(tx - st.x, ty - st.y) < 4 && st.mode !== 'walk') { const p = Promise.resolve(); p.seq = groundTripSeq; return p; }
  const seq = ++groundTripSeq;   // 마지막 목적지만 유효하다. 옛 이동은 여기서 버린다
  if (st.groundTrip) { const gt = st.groundTrip; st.groundTrip = null; gt.done(); }
  if (st.jump) { const j = st.jump; st.jump = null; j.done(); }   // 점프 중 새 목적지가 오면 바로 방향을 바꾼다
  st.act = null; hideHintBubble();   // 이동 중에는 말풍선이 화면을 가리지 않는다
  const retarget = st.mode === 'walk' && st.gait;   // 가는 중이면 멈춰 서지 않고 마지막 위치로만 꺾는다
  st.tx = tx; st.ty = ty; st.run = !!run;
  st.walkStartX = st.x; st.walkStartY = st.y;
  if (retarget) {
    const g = st.gait;
    g.tx = tx; g.ty = ty; g.total = Math.hypot(tx - st.x, ty - st.y);
    g.pace = paceForDistance(g.total); st.pace = g.pace; st.run = st.pace === 2;
    g.view = desiredViewIndex(tx - st.x, ty - st.y, VIEWS.indexOf(currentView));
    g.hops = Math.max(g.hops, 2);   // 출발 가감속을 다시 시작하지 않는다(중간 목적지에서 늦어지지 않게)
    st.turnStepAt = Math.min(st.turnStepAt || 0, performance.now() + turnStepMs());
  } else { st.turnStepAt = performance.now() + turnStepMs(); st.gait = null; }
  { const d = Math.hypot(tx - st.x, ty - st.y) || 1; st.headingX = (tx - st.x) / d; st.headingY = (ty - st.y) / d; }
  st.mode = 'walk';
  pet.classList.add('walking');
  setFacing(tx < st.x);
  const promise = new Promise((done) => {
    let finished = false;
    const finish = () => { if (!finished) { finished = true; done(); } };
    st.groundTrip = { seq, done: finish };
    const dist = Math.hypot(tx - st.x, ty - st.y);
    const paceSpeed = (isFastUser() ? [95, 190, 360] : [55, 105, 180])[paceForDistance(dist)];
    setTimeout(() => { if (st.groundTrip && st.groundTrip.seq === seq) st.groundTrip = null; finish(); },
      Math.round(dist / paceSpeed * 1000) + 6000);
  });
  promise.seq = seq;
  return promise;
}
// 이동 원칙: 가까우면 걷기, 보통 거리는 뛰기, 너무 멀거나 급한 업무만 날아가기.
// 높이 차이는 바닥까지 간 뒤 점프로 오른다.
async function travelTo(x, y, { urgent = false, noFly = false } = {}) {
  const plan = planTravel(x - st.x, y - st.y, { urgent });
  if (plan.mode === 'stay') return;
  if (plan.fly && urgent && !noFly) {
    await jumpTo(x, y, 54, Math.round(clamp(plan.dist * 0.6, 300, 620)));   // 급한 업무만 날아간다. 클릭으로 너무 멀면 더 큰 깡충으로 뛰어가기
    return;
  }
  const a = area();
  const groundX = clamp(x, a.minX, Math.max(a.minX, a.maxX));
  const groundY = clamp(y, a.minY, Math.max(a.minY, a.maxY));
  if (plan.ground !== 'none' || noFly) {
    // 위에 서 있으면 먼저 가까운 바닥으로 내려온 뒤 걸어/뛰어 간다.
    if (!noFly && st.y < a.minY - 40 && Math.abs(x - st.x) > 70) {
      await jumpTo(clamp(st.x, a.minX, Math.max(a.minX, a.maxX)), groundY, 44, 420);
    }
    const leg = walkToGround(groundX, groundY, plan.ground === 'run' || plan.fly);   // 실제 단계는 거리로 gait가 정한다
    await leg;
    if (leg.seq !== groundTripSeq) return;   // 그사이 마지막 터치로 목적지가 바뀌었으면 옛 자리로 가지 않는다
  }
  if (!noFly && Math.abs(y - st.y) > 40) {
    // 높이 차이만 점프로 오른다(블록 점프점프와 같은 원칙).
    const dy = Math.abs(y - st.y);
    await jumpTo(x, y, clamp(dy * 0.45 + 34, 40, 76), Math.round(clamp(dy * 1.1, 320, 560)));
  } else if (Math.hypot(x - st.x, y - st.y) > 10) {
    await walkToGround(x, y, plan.ground === 'run');
  }
}

// 기억한 아이콘: { [이름 키]: { name, x, y, tpl } }. 말한 이름(다른 이름 포함)으로 찾기, 가장 길게 맞는 이름 우선
function iconFor(text) {
  const t = normName(text || '');
  if (!t) return '';
  let best = '', bl = 0;
  for (const [k, ic] of Object.entries(store.icons)) {
    for (const w of aliasesOf(ic.name)) if (w && t.includes(w) && w.length > bl) { best = k; bl = w.length; }
  }
  return best;
}
// 기억한 아이콘 위치(화면 비율) → 화면 좌표
function iconPoint(key) {
  const p = screenMode() && key && store.icons[key];
  if (!p || p.away) return null;
  return { x: p.x * innerWidth, y: p.y * shotH() };
}
// 아이콘 위에 서고, 위쪽 자리가 모자라면(맨 윗줄 아이콘) 옆에 서서 가리지 않게
function standBy(pt, opts = {}) {
  let x = pt.x - W / 2, y = pt.y - H - 36;
  if (y < safeTop() + 110) {   // 알림 배너가 뜨는 맨 위 자리 아래에서 옆으로 선다
    y = pt.y + 34 - H;
    x = pt.x + 38 + W <= innerWidth - 4 ? pt.x + 38 : pt.x - 38 - W;
  }
  x = clamp(x, 2, Math.max(2, innerWidth - W - 2));
  y = clamp(y, safeTop() + 2, Math.max(safeTop() + 2, innerHeight - H - 18));   // 아이콘 곁에서도 발밑이 잘리지 않게
  stayAtPlace(2500);   // 아이콘 곁에 잠깐만 머문다. 오래 서서 아이콘·폴더를 가리지 않는다
  // 가까우면 걸어가고, 보통 거리는 뛰어가고, 너무 멀거나 급한 업무만 날아간다.
  return travelTo(x, y, opts);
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
let flowSeq = 0;      // 아이콘 안내·자동 열기 경합 토큰. 새 흐름이 오면 옛 흐름은 버린다

function clearPending() {
  flowSeq += 1;
  if (!pending) return;
  if (!picking) showRing(null);
  clearTimeout(pending.timer);
  pending = null;
  document.body.classList.remove('wait-tap');
}

async function askTap({ name = '', noIcon = false, url, fallback = '', label, lead = '', ask = '', quiet = false }) {
  closeKeyboard();
  clearPending();
  const seq = ++flowSeq;
  st.busy = true;
  pet.classList.remove('walking');
  const key = noIcon ? '' : iconFor(name);
  if (key) name = store.icons[key].name;
  const pt = iconPoint(key);
  // 아이콘 자리도 모르고 여는 방법도 없으면: 눌러 달라고만 함
  if (!pt && !url) {
    setFace('happy', 2500);
    say(`${name} 눌러 주세요.`, { ms: 4000 });
    st.busy = false;
    return;
  }
  const line = ask || (pt ? `${name} 눌러 주세요.` : `${name ? name + ' 열기 ' : ''}버튼을 눌러 주세요.`);
  const text = lead ? `${lead}\n${line}` : line;
  if (pt) {
    await standBy(pt);
    if (seq !== flowSeq) return;   // 그사이 취소·새 명령이 오면 안내를 띄우지 않는다
    if (navigator.vibrate) navigator.vibrate(12);
  }
  setFace('happy');
  pending = { key, url, fallback, pt, name, r: key ? (store.icons[key].r || 40) : 40, timer: setTimeout(expirePending, TAP_MS) };
  if (pt) showRing(pt, pending.r);
  document.body.classList.toggle('wait-tap', !!pt);
  // 아이콘 자리가 없으면(사진 바탕을 안 쓰면) 말풍선 버튼으로 누름
  // 아이콘 자리가 있으면 말만 (말풍선이 다른 아이콘을 덜 가리게), 없으면 버튼으로
  say(text, { ms: 3500, speak: !quiet, actions: pt
    ? [
      ...(url ? [] : [{ label: '단축어로 바로 열기', run: () => { const p = pending; cancelPending(); shortcutHelp(p.name); } }]),
    ]
    : [{ label, primary: true, run: () => openPending() }, { label: '취소', run: () => cancelPending() }] });
}

function openPending() {
  if (!pending) return;
  const { url, fallback, pt, name } = pending;
  clearPending();
  if (pt) { st.bonk = performance.now() + 140; ripple(pt.x, pt.y); }
  setFace('happy', 1800);
  hideBubble();
  st.busy = false;
  if (url) go(url, fallback);
  else if (name) noUrlHelp(name);   // 여는 주소가 없는 앱: 누르면 반드시 안내 (무반응 금지)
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

// 사진 바탕: 열 수 있는 앱은 그 아이콘 자리로 찾아가 톡 누른 표시를 준 뒤 0.8초 있으면 그대로 엶
// (아이콘 자리를 아직 모르면 말풍선만 띄우고 엶. 0.8초 사이에 그 아이콘을 직접 누르면 곧바로 열림)
const AUTO_OPEN_MS = 240;
let failNoticeTimer = null;

// 아이콘 테두리가 톡 눌렸다 풀리는 표시 (물결과 함께)
function tapPulse(pt, r = 40) {
  const d = Math.round(2 * r + 12);
  const el = document.createElement('span');
  el.className = 'icon-pulse';
  el.style.width = el.style.height = d + 'px';
  el.style.margin = `${-d / 2}px 0 0 ${-d / 2}px`;
  el.style.left = pt.x + 'px'; el.style.top = pt.y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

async function autoOpenAtIcon({ name = '', url, fallback = '' }) {
  disturbBlocks({ descend: false });
  if (typeof closeFolder === 'function') closeFolder();
  if (isSensitiveName(name)) { hideBubble(); disarmWake(); stopAllMic(); }   // 이동하는 동안에도 금융 앱은 듣기·말풍선 없이
  if (!url) { noUrlHelp(name); return; }
  clearPending(); cancelLearn();
  const seq = ++flowSeq;
  clearTimeout(failNoticeTimer); failNoticeTimer = null;
  st.busy = true;
  pet.classList.remove('walking');
  const key = iconFor(name);
  if (key) name = store.icons[key].name;
  const pt = iconPoint(key), r = key ? (store.icons[key].r || 40) : 40;
  setFace('happy');
  if (pt) {
    await standBy(pt, { urgent: true });   // 빨리 눌러 줘야 하는 업무라 멀면 날아간다
    if (seq !== flowSeq) return;          // 그사이 취소·새 명령이 오면 열지 않는다
    if (navigator.vibrate) navigator.vibrate(12);
    ripple(pt.x, pt.y);                   // 톡 누르는 물결
    tapPulse(pt, r);                      // 아이콘 테두리 톡 표시
    st.bonk = performance.now() + 140;
    showRing(pt, r);
  }
  const cmdAtStart = cmdSeq;
  const mine = { key, url, fallback, pt, name, r, timer: null };
  pending = mine;
  document.body.classList.toggle('wait-tap', !!pt);
  if (isSensitiveName(name)) { hideBubble(); disarmWake(); stopAllMic(); }   // 금융 앱은 말풍선·듣기 없이 바로 연다
  else say(pt ? `${name} 아이콘을 눌러 볼게요!` : `${name} 열게요!`, { ms: 0, speak: false });
  mine.timer = setTimeout(() => {
    if (pending !== mine || seq !== flowSeq) return;   // 옛 타이머는 새 흐름을 건드리지 않는다
    if (cmdAtStart !== cmdSeq) { clearPending(); st.busy = false; return; }
    openPending();
    // 바로가기 주소가 안 열려 은리 화면이 그대로면: 그 아이콘을 직접 눌러 보라고 안내
    if (!fallback && !/^https?:/.test(url)) {
      failNoticeTimer = setTimeout(() => {
        failNoticeTimer = null;
        if (document.hidden || seq !== flowSeq || cmdAtStart !== cmdSeq) return;
        setFace('sad', 2200);
        say(`${name} 안 열리면 그 아이콘을 한 번 눌러 주세요.`, { ms: 3200, speak: false });
      }, 1800);
    }
  }, AUTO_OPEN_MS);
}

// 아이콘을 직접 누르면: 몽글이가 빠르게 그 아이콘으로 점프해 톡 치고 바로 연다.
// 음성인식이 잘 안 돼도 아이콘 누르기만으로 앱이 열리게 하는 중심 동작이다.

// 은리가 블록을 톡 때려 여는 모습: 짧은 눌림과 테두리 파동만 보여 준다.
function blockHit(pt) {
  pet.classList.remove('block-tap');
  void pet.offsetWidth;
  pet.classList.add('block-tap');
  setTimeout(() => pet.classList.remove('block-tap'), 240);
  const hit = document.createElement('span');
  hit.className = 'block-hit';
  hit.style.left = pt.x + 'px';
  hit.style.top = pt.y + 'px';
  document.body.appendChild(hit);
  setTimeout(() => hit.remove(), 320);
}
let iconTapSeq = 0;
async function fastOpenIcon(ic, tapPt = null) {
  if (!ic) return;
  disturbBlocks({ descend: false });
  if (typeof closeFolder === 'function') closeFolder();
  const seq = ++iconTapSeq;
  closeKeyboard();
  clearPending(); cancelLearn();
  flowSeq += 1;
  st.busy = true;
  pet.classList.remove('walking');
  hideBubble();
  const pt = tapPt || { x: ic.x * innerWidth, y: ic.y * shotH() }, r = ic.r || 34;
  if (isSensitiveName(ic.name)) { disarmWake(); stopAllMic(); }   // 금융 앱을 직접 눌러 열 때도 듣기를 멈추고 무장까지 해제한다
  setFace('happy');
  await standBy(pt, { urgent: true });   // 직접 눌러 여는 업무는 급하게 간다
  if (seq !== iconTapSeq) return;
  if (navigator.vibrate) navigator.vibrate(12);
  ripple(pt.x, pt.y);
  blockHit(pt);
  tapPulse(pt, r);
  st.bonk = performance.now() + 140;
  showRing(pt, r);
  await wait(150);
  if (seq !== iconTapSeq) return;
  showRing(null);
  const url = urlForName(ic.name) || (hasShortcut(ic.name) ? shortcutRun(ic.name) : '');
  learnHabit('apps', ic.name);
  st.busy = false;
  if (url) { go(url, fallbackForName(ic.name)); return; }
  if (SHORTCUT_CANDIDATES.includes(normName(ic.name))) { confirmShortcut(ic.name); return; }
  // 여는 주소를 모르는 앱은 처음 한 번만 길게 확인하고, 그 사실을 기억한다
  const again = !!ic.askedOpen;
  if (!again) {
    const icons = { ...store.icons };
    const key = normName(ic.name);
    if (icons[key]) { icons[key] = { ...icons[key], askedOpen: true }; store.icons = icons; }
  }
  noUrlHelp(ic.name, { again });
}

// ---------- 아이콘 끌어 옮기기 ----------
// 동치미 안에서 아이콘을 꾹 눌러 끌어 옮기면 옮긴 자리를 기억한다.
// 은리를 꾹 누르는 설정 열기와 겹치지 않게, 아이콘과 폴더를 눌렀을 때만 동작한다.
let layoutDragging = false;
let dragGhost = null;
let carryWasBusy = false;
let carryLast = null;
function petScaleNow() {
  // 기본 크기는 W·H(76×127)가 정하고, 폴더·앱 보관함에서도 같은 크기를 유지한다.
  // 잘림 방지는 reachableRange·area의 자리 계산이 맡는다.
  return 1;
}
// 저장된 아이콘 그림이 깨져 있으면 실제 아이콘 그림을 덮지 않게 한다.
function validIconSrc(src) {
  return typeof src === 'string' && src.length > 100 && /^data:image\/(png|jpeg|webp|gif);base64,/.test(src);
}
function storedIconSrc(name) {
  const src = name && store.videoIcons ? store.videoIcons[name] : '';
  return validIconSrc(src) ? src : '';
}
function iconSrcFor(name) {
  return (name && (storedIconSrc(name) || (videoIconsCache && videoIconsCache[name]))) || '';
}
// 은리가 아이콘 옆으로 와서 머리 위에 들고 같이 이동한다.
function carryPetTo(x, y) {
  const scale = petScaleNow();
  const visualW = W * scale, visualH = H * scale;
  jumpSeq += 1;
  if (st.jump && st.jump.done) st.jump.done();
  st.jump = null;
  st.mode = 'rest';
  pet.classList.remove('walking');
  setFacing(x < st.x + W / 2);
  st.x = clamp(x - W / 2, 4 - (W - visualW) / 2, Math.max(4 - (W - visualW) / 2, innerWidth - W + (W - visualW) / 2 - 4));
  // 아이콘 아래쪽이 은리 머리 위에 닿게 둔다.
  st.y = clamp(y + 30 - (H - visualH), safeTop() + 2 - (H - visualH),
    Math.max(safeTop() + 2 - (H - visualH), innerHeight - H - 18));   // 끌고 다닐 때도 발밑이 잘리지 않게
}
function showDragGhost(label, imgSrc, x, y, folderApps = null) {
  hideDragGhost(true);
  carryWasBusy = st.busy;
  st.busy = true;
  setFace('happy');
  document.body.classList.add('carrying');
  dragGhost = document.createElement('div');
  dragGhost.className = 'drag-ghost';
  if (imgSrc) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = imgSrc;
    dragGhost.appendChild(img);
  } else if (folderApps && folderApps.length) {
    const folderShape = document.createElement('span');
    folderShape.className = 'drag-folder drag-folder-grid';
    folderApps.slice(0, 9).forEach((app, index) => {
      const cell = document.createElement('span');
      cell.style.gridRow = String(Math.floor(index / 3) + 1);
      cell.style.gridColumn = String((index % 3) + 1);
      const src = iconSrcFor(app);
      if (src) { const mini = document.createElement('img'); mini.alt = ''; mini.src = src; cell.appendChild(mini); }
      folderShape.appendChild(cell);
    });
    dragGhost.appendChild(folderShape);
  } else {
    const tile = document.createElement('span');
    tile.className = 'drag-folder drag-single-fallback';
    tile.textContent = '';
    dragGhost.appendChild(tile);
  }
  const span = document.createElement('span');
  span.textContent = label || '';
  dragGhost.appendChild(span);
  document.body.appendChild(dragGhost);
  moveDragGhost(x, y);
}
function moveDragGhost(x, y) {
  carryLast = { x, y };
  if (dragGhost) dragGhost.style.transform = `translate(${clamp(x - 32, 4, Math.max(4, innerWidth - 68))}px, ${clamp(y - 40, 4, Math.max(4, innerHeight - 92))}px) scale(1.08)`;
  carryPetTo(x, y);
}
function markDragSource(key, name = '') {
  document.querySelectorAll('.layout-cell').forEach((el) => {
    el.classList.toggle('drag-source', !!key && el.dataset.key === key);
  });
  document.querySelectorAll('.home-single').forEach((el) => {
    el.classList.toggle('drag-source', !!name && el.dataset.name === name);
  });
}
function hideDragGhost(silent = false) {
  markDragSource('');
  const hadGhost = !!dragGhost;
  if (dragGhost) {
    dragGhost.remove();
    if (!silent && carryLast) {
      // 내려놓는 순간: 툭 놓고 동그라미가 퍼진다.
      ripple(carryLast.x, carryLast.y);
      st.bonk = performance.now() + 160;
    }
  }
  dragGhost = null;
  carryLast = null;
  document.body.classList.remove('carrying');
  if (!silent && hadGhost) st.busy = document.body.classList.contains('folder-open') ? carryWasBusy : false;
}
// 폴더 속 앱 자리(화면 좌표): 독·홈 폴더의 작은 아이콘 자리
function folderAppPoint(key, index) {
  const offsets = folderMiniOffsets();
  let cx, cy;
  if (key.startsWith('dock-')) {
    cx = HOME_COLS[Number(key.slice(5))] * innerWidth;
    cy = DOCK_Y * shotH();
  } else {
    const [, colS, rowS] = key.split('-');
    cx = HOME_COLS[Number(colS)] * innerWidth;
    cy = HOME_ROWS[Number(rowS)] * shotH();
  }
  return { x: cx + offsets[index % 3], y: cy + offsets[Math.floor(index / 3)] };
}
function movedDetailsBetween(before, after) {
  const posOf = (folders, app) => {
    for (const [key, f] of Object.entries(folders)) {
      const index = (f.apps || []).indexOf(app);
      if (index >= 0) return { key, index };
    }
    return null;
  };
  const out = [];
  const seen = new Set();
  for (const f of Object.values(after)) {
    for (const app of f.apps || []) {
      if (seen.has(app)) continue;
      seen.add(app);
      const from = posOf(before, app), to = posOf(after, app);
      if (!from || !to) continue;
      if (from.key === to.key && from.index === to.index) continue;
      out.push({ name: app, from: folderAppPoint(from.key, from.index), to: folderAppPoint(to.key, to.index) });
    }
  }
  return out;
}
// 위치가 바뀐 앱마다 은리가 옛자리로 가서 들고 새 자리로 이동해 내려놓는다.
// 너무 오래 걸리지 않게 최대 다섯 개까지만 보여 준다.
async function playCarryMoves(details) {
  const list = (details || []).slice(0, 5);
  if (!list.length) return;
  await loadVideoIcons();
  const wasBusy = st.busy;
  st.busy = true;
  hideBubble();
  for (const move of list) {
    setFace('happy');
    await standBy(move.from);
    showDragGhost(move.name, iconSrcFor(move.name), move.from.x, move.from.y);
    await wait(140);
    const target = { x: move.to.x, y: move.to.y };
    const follow = setInterval(() => {
      if (!dragGhost) return;
      const scale = petScaleNow();
      const gx = st.x + W / 2;
      const gy = st.y + (H - H * scale) - 30;
      dragGhost.style.transform = `translate(${gx - 32}px, ${gy - 40}px) scale(1.08)`;
      carryLast = { x: gx, y: gy };
    }, 16);
    const dist = Math.hypot(target.x - move.from.x, target.y - move.from.y);
    // 아이콘을 든 채 새 자리 위로 점프한다. 은리 머리가 새 아이콘 자리 아래에 오게 맞춘다.
    const scale = petScaleNow();
    const landX = clamp(target.x - W / 2, 2, Math.max(2, innerWidth - W - 2));
    const landY = clamp(target.y + 30 - (H - H * scale), safeTop() + 2 - (H - H * scale),
      Math.max(safeTop() + 2 - (H - H * scale), innerHeight - H * scale - 4));
    await travelTo(landX, landY);   // 들고 이동도 가까우면 걷고, 보통은 뛰고, 너무 멀면 날아간다
    clearInterval(follow);
    if (dragGhost) dragGhost.style.transform = `translate(${target.x - 32}px, ${target.y - 40}px) scale(1.08)`;
    carryLast = target;
    await wait(120);
    hideDragGhost();
    await wait(160);
  }
  st.busy = wasBusy;
}
function saveFolderApps(key, name, apps) {
  const folders = currentFolders();
  folders[key] = { name: name || (folders[key] ? folders[key].name : '폴더'), apps: [...apps] };
  store.videoFolders = folders;
  syncFolderIcons(folders, [key], null);
  renderFolderThumbs();
  return folders[key];
}
function swapFolderCells(fromKey, toKey) {
  return moveFolderToCell(fromKey, toKey);
}
function cellForKey(key) {
  if (!key) return null;
  if (key.startsWith('dock-')) {
    const col = Number(key.slice(5));
    return { kind: 'dock', col, row: -1, x: HOME_COLS[col], y: DOCK_Y, key };
  }
  const [, colS, rowS] = key.split('-');
  const col = Number(colS), row = Number(rowS);
  if (!Number.isInteger(col) || !Number.isInteger(row) || !HOME_COLS[col] || HOME_ROWS[row] === undefined) return null;
  return { kind: 'cell', col, row, x: HOME_COLS[col], y: HOME_ROWS[row], key };
}
function allHomeCells() {
  const cells = [];
  HOME_ROWS.forEach((y, row) => HOME_COLS.forEach((x, col) => cells.push({ kind: 'cell', col, row, x, y, key: `cell-${col}-${row}` })));
  HOME_COLS.forEach((x, col) => cells.push({ kind: 'dock', col, row: -1, x, y: DOCK_Y, key: `dock-${col}` }));
  return cells;
}
function singleIconEntries() {
  return Object.values(store.icons).filter((ic) => ic && !ic.away && ic.single && ic.homeKey && cellForKey(ic.homeKey));
}
function singleAtKey(key, exceptName = '') {
  return singleIconEntries().find((ic) => ic.homeKey === key && normName(ic.name) !== normName(exceptName)) || null;
}
function folderAppsAt(key) {
  const folder = currentFolders()[key];
  return folder && Array.isArray(folder.apps) ? folder.apps.filter(Boolean) : [];
}
function nearestHomeCell(x, y, filter = null) {
  const cells = allHomeCells().filter((cell) => !filter || filter(cell));
  if (!cells.length) return null;
  return cells.reduce((best, cell) => {
    const d = Math.hypot(cell.x * innerWidth - x, cell.y * shotH() - y);
    return !best || d < best.d ? { cell, d } : best;
  }, null).cell;
}
function emptyHomeCellNear(x, y, exceptName = '') {
  return nearestHomeCell(x, y, (cell) => !folderAppsAt(cell.key).length && !singleAtKey(cell.key, exceptName));
}
function setSingleIcon(name, cell) {
  const icons = { ...store.icons };
  const key = normName(name);
  const before = icons[key] || {};
  icons[key] = {
    ...before, name, x: cell.x, y: cell.y, r: 34, away: false,
    single: true, homeKey: cell.key, folder: undefined, cell: undefined,
  };
  store.icons = icons;
  return icons[key];
}
function removeAppFromFolder(name, fromKey) {
  if (!fromKey) return;
  const folders = currentFolders();
  const folder = folders[fromKey];
  if (!folder) return;
  const index = folder.apps.indexOf(name);
  if (index < 0) return;
  folders[fromKey] = { name: folder.name || '', apps: folder.apps.filter((_, i) => i !== index) };
  store.videoFolders = folders;
}
function moveAppToSingle(name, fromKey, targetCell) {
  if (!name || !targetCell) return false;
  removeAppFromFolder(name, fromKey);
  setSingleIcon(name, targetCell);
  renderFolderThumbs();
  return true;
}
function moveSingleToFolder(name, targetKey) {
  const beforeSingle = store.icons[normName(name)];
  if (beforeSingle && beforeSingle.single && beforeSingle.homeKey) markVacated(beforeSingle.homeKey);
  const folders = currentFolders();
  const folder = folders[targetKey];
  if (!name || !folder || !folder.apps.filter(Boolean).length) return false;
  const apps = folder.apps.filter(Boolean);
  if (!apps.includes(name)) {
    if (apps.length >= 9) return false;
    apps.push(name);
  }
  folders[targetKey] = { name: folder.name || '', apps };
  store.videoFolders = folders;
  syncFolderIcons(folders, [targetKey], null);
  renderFolderThumbs();
  return true;
}
function moveSingleToCell(name, targetCell) {
  if (!name || !targetCell) return false;
  const icons = { ...store.icons };
  const key = normName(name);
  const before = icons[key];
  if (!before || !before.single) return false;
  if (folderAppsAt(targetCell.key).length) return moveSingleToFolder(name, targetCell.key);
  if (before.homeKey && before.homeKey !== targetCell.key) markVacated(before.homeKey);
  const other = singleAtKey(targetCell.key, name);
  if (other) {
    const fromCell = cellForKey(before.homeKey);
    if (fromCell) icons[normName(other.name)] = { ...other, x: fromCell.x, y: fromCell.y, homeKey: fromCell.key, single: true, folder: undefined, cell: undefined };
  }
  icons[key] = { ...before, x: targetCell.x, y: targetCell.y, r: 34, away: false, single: true, homeKey: targetCell.key, folder: undefined, cell: undefined };
  store.icons = icons;
  renderFolderThumbs();
  return true;
}
function moveFolderToCell(fromKey, toKey) {
  if (!fromKey || !toKey || fromKey === toKey) return false;
  const folders = currentFolders();
  const from = folders[fromKey] || seedFolderFor(fromKey);
  if (!from || !from.apps.filter(Boolean).length) return false;
  const to = folders[toKey] || null;
  const single = singleAtKey(toKey);
  folders[toKey] = { name: from.name || '', apps: [...from.apps.filter(Boolean)] };
  folders[fromKey] = to && to.apps.filter(Boolean).length
    ? { name: to.name || '', apps: [...to.apps.filter(Boolean)] }
    : { name: '', apps: [] };
  // 옮긴 뒤에도 똑같은 폴더가 두 자리에 남지 않게 정리해서 저장한다.
  if (!folders[fromKey].apps.filter(Boolean).length) markVacated(fromKey);
  const cleaned = dedupeFolders(folders).folders;
  for (const key of Object.keys(folders)) folders[key] = cleaned[key];
  store.videoFolders = folders;
  if (single) {
    const fromCell = cellForKey(fromKey);
    if (fromCell && !(to && to.apps.filter(Boolean).length)) setSingleIcon(single.name, fromCell);
    else {
      const toCell = cellForKey(toKey);
      const empty = toCell ? emptyHomeCellNear(toCell.x * innerWidth, toCell.y * shotH(), single.name) : null;
      if (empty) setSingleIcon(single.name, empty);
    }
  }
  syncFolderIcons(folders, [fromKey, toKey], null);
  renderFolderThumbs();
  return true;
}

// ---------- 폴더 크게 열기와 위젯 ----------
// __TEST_GEOMETRY_START__
const HOME_COLS = [0.156, 0.382, 0.612, 0.842];
const HOME_ROWS = [0.344, 0.459, 0.574, 0.689, 0.804];
const DOCK_Y = 0.928;
const FOLDER_MINI_FRACTIONS = [0.264, 0.500, 0.736];
const KNOWN_DOCK_FOLDER = ['사진', '카메라', '메모', '시계', '카카오톡', 'Instagram', 'Chrome', 'Netflix', 'KREAM'];
// 사용자가 보낸 실제 바탕화면 영상에서 확인한 기본 기억이다.
// 영상에서 새로 읽어 확인한 내용이 있으면 그 내용이 이 기본값보다 먼저다.
const VIDEO_HOME_FOLDERS = {
  'cell-0-0': { name: '생산성', apps: ['ChatGPT', 'OpenClaw', 'Grok', '유니브 AI', 'Meta AI'] },
  'cell-1-0': { name: '사진 및 비디오', apps: ['YouTube 스튜디오', '삼성증권', '사람인'] },
  'cell-2-0': { name: '유틸리티', apps: ['성경', 'HTML Viewer', 'VLLO', '레드커넥트', 'Drive', 'X', '모두의카드', 'Wine Discovery', 'NextBlind'] },
  'cell-3-0': { name: '라이프스타일', apps: ['우체국', "McDonald's", 'Google Maps'] },
  'cell-0-1': { name: '엔터테인먼트', apps: ['CGV', '롯데시네마', '모바일티머니'] },
  'cell-1-1': { name: '탐색', apps: ['Hcafeteria', 'Canva', 'Samsung CIC', '음성 메모'] },
  'cell-2-1': { name: '라이프스타일', apps: ['정부24', '국민신문고', '고용24직업훈련출석', '네이버 블로그'] },
  'cell-3-1': { name: '유틸리티', apps: ['ChatGPT', 'Google', '모바일드론자격증명', 'Manus', 'Zoom', 'Suno', 'Genspark'] },
  'cell-0-2': { name: '의료', apps: ['T 멤버십', '안전신문고', 'filmhwa', '내 곁에 국민연금'] },
  'cell-1-2': { name: '라이프스타일', apps: ['다방', '컴포즈커피', '수한글', '버거킹', '모바일신분증', 'Threads', 'Codex Relay'] },
  'cell-2-2': { name: '라이프스타일', apps: ['러너포커', '러너러너', '한게임 로얄홀덤', 'TFT', '삼성증권 mPOP', 'HeyZyla'] },
  'dock-0': { name: '생산성', apps: ['사진', '카메라', '메모', '시계', '카카오톡', 'Instagram', 'Chrome', 'Netflix', 'KREAM'] },
  'dock-1': { name: '', apps: ['전화', '메시지', '연락처', 'KB스타뱅킹', 'KB Pay', 'AliExpress', 'filmhwa', 'YouTube', '토스'] },
  'dock-2': { name: '생산성', apps: ['Muse', 'Claude', 'Gemini', '피클', 'KLINGAI', '주차등록', '날씨', '이번정거장'] },
  'dock-3': { name: '책갈피', apps: ['Wi-Fi 설정', '저전력 모드 설정', '핫스팟 끔', 'Watch', 'App Store', 'Safari', '음악', '설정', 'NAVER'] },
};
function seedFolderFor(key) {
  const imported = store.videoFolders;
  if (imported && imported[key]) return imported[key];
  return VIDEO_HOME_FOLDERS[key] || null;
}

// 예전 배치로 저장된 기억도 새 배치로 옮긴다. 토스는 사진 및 비디오 폴더에서 독 둘째 폴더 아래 오른쪽으로 옮겨졌다.
function migrateLayoutV33() {
  try {
    if (localStorage.getItem('dongchimi.layoutV33')) return;
    const saved = store.videoFolders;
    if (saved) {
      const out = { ...saved };
      let changed = false;
      const photo = out['cell-1-0'];
      const dock = out['dock-1'];
      if (photo && Array.isArray(photo.apps) && photo.apps.includes('토스')) {
        out['cell-1-0'] = { ...photo, apps: photo.apps.filter((a) => a !== '토스') };
        changed = true;
      }
      if (dock && Array.isArray(dock.apps) && !dock.apps.includes('토스')) {
        out['dock-1'] = { ...dock, apps: [...dock.apps, '토스'].slice(0, 9) };
        changed = true;
      }
      if (changed) store.videoFolders = out;
    }
    const icons = { ...store.icons };
    const toss = icons[normName('토스')];
    if (toss && toss.folder === 'cell-1-0') {
      const offsets = folderMiniOffsets();
      icons[normName('토스')] = {
        ...toss, folder: 'dock-1', cell: 8, away: false,
        x: (HOME_COLS[1] * innerWidth + offsets[2]) / innerWidth,
        y: (DOCK_Y * shotH() + offsets[2]) / shotH(),
      };
      store.icons = icons;
    }
    safeSet('dongchimi.layoutV33', '1');
  } catch { /* 마이그레이션이 안 돼도 기본 기억으로 쓴다 */ }
}

function migrateLayoutV36() {
  try {
    if (localStorage.getItem('dongchimi.layoutV36')) return;
    const folders = currentFolders();
    const tossIcon = store.icons[normName('토스')];
    const dock = folders['dock-1'] || { name: '', apps: [] };
    const dockApps = dock.apps.filter(Boolean);
    const tossElsewhere = Object.entries(folders).some(([key, f]) => key !== 'dock-1' && key !== 'cell-1-0' && f.apps.includes('토스'));
    if (!(tossIcon && tossIcon.single) && !dockApps.includes('토스') && !tossElsewhere && dockApps.length < 9) {
      const photo = folders['cell-1-0'];
      if (photo && photo.apps.includes('토스')) {
        folders['cell-1-0'] = { ...photo, apps: photo.apps.filter((a) => a !== '토스') };
      }
      const apps = [...dockApps];
      while (apps.length < 8) apps.push('');
      apps[8] = '토스';
      folders['dock-1'] = { name: dock.name === '생산성' ? '' : (dock.name || ''), apps };
      store.videoFolders = folders;
      syncFolderIcons(folders, ['dock-1'], null);
    }
    safeSet('dongchimi.layoutV36', '1');
  } catch { /* 마이그레이션이 안 돼도 기본 기억으로 쓴다 */ }
}
function migrateLayoutV35() {
  try {
    if (localStorage.getItem('dongchimi.layoutV35')) return;
    const saved = store.videoFolders;
    if (saved && saved['dock-1'] && saved['dock-1'].name === '생산성') {
      store.videoFolders = { ...saved, 'dock-1': { ...saved['dock-1'], name: '' } };
    }
    safeSet('dongchimi.layoutV35', '1');
  } catch { /* 마이그레이션이 안 돼도 이름 표시에서 막는다 */ }
}

// ---------- 자동 위치 맞추기 ----------
// 새 사진·영상을 넣으면 기억한 아이콘 그림과 이름으로 같은 앱과 폴더를 알아보고 자리만 새로 맞춘다.
// 이름을 다시 묻지 않는다. 아이폰 웹앱은 실제 바탕화면을 스스로 볼 수 없어, 위치를 바꾼 뒤에는
// 사진 한 장이나 영상을 다시 넣어 줘야 한다.
const AUTO_LAYOUT_HINT = '위치를 바꾼 뒤에는 사진 한 장이나 영상만 다시 넣어 주세요. 기억한 아이콘으로 알아보고 자리만 자동으로 맞춰요.';
let iconSigCache = null;
function iconSignature(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const n = 12;
        const c = document.createElement('canvas');
        c.width = c.height = n;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, n, n);
        const d = g.getImageData(0, 0, n, n).data;
        const out = [];
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          if (x >= n - 3 && y < 3) continue;   // 알림 표시가 붙는 오른쪽 위 모서리는 비교에서 뺀다
          const i = (y * n + x) * 4;
          out.push(d[i], d[i + 1], d[i + 2]);
        }
        const mean = out.reduce((a, b) => a + b, 0) / out.length;
        const centered = out.map((v) => v - mean);
        const norm = Math.sqrt(centered.reduce((a, v) => a + v * v, 0)) || 1;
        resolve(centered.map((v) => v / norm));
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
async function knownIconSignatures() {
  if (iconSigCache) return iconSigCache;
  const sharp = await loadVideoIcons();
  const all = { ...sharp, ...Object.fromEntries(Object.entries(store.videoIcons || {}).filter(([, src]) => validIconSrc(src))) };
  const entries = await Promise.all(Object.entries(all).map(async ([name, src]) => [name, await iconSignature(src)]));
  iconSigCache = entries.filter(([, sig]) => sig);
  return iconSigCache;
}
// 바탕 사진이 예전 배치여도, 기억한 폴더 순서대로 작은 아이콘을 다시 그려
// 옮긴 앱(토스 등)이 제자리에 실제 아이콘 그림으로 보이게 한다.
// 옮겨서 비운 자리 목록. 사진 속 옛 폴더·아이콘이 비쳐 복사처럼 보이지 않게 덮을 때 쓴다.
function vacatedCells() {
  try {
    const v = JSON.parse(localStorage.getItem('dongchimi.vacatedCells') || '[]');
    return new Set((Array.isArray(v) ? v : []).filter((k) => typeof k === 'string' && /^(cell-\d+-\d+|dock-\d+)$/.test(k)).slice(-40));
  } catch { return new Set(); }
}
function markVacated(key) {
  if (!key) return;
  try {
    const set = vacatedCells();
    set.add(key);
    safeSet('dongchimi.vacatedCells', JSON.stringify([...set].slice(-40)));
  } catch { /* 저장 못 해도 아래 사진 지우기는 시도한다 */ }
  // 비운 자리는 검은 네모로 덮지 않고, 바탕 사진 자체에서 옛 폴더·이름·숫자를 지운다.
  if (shotCanvas && shotCanvasFor === store.shot) {
    try {
      cleanShotCanvas(shotCanvas, { labels: false, vacated: [key] });
      const set = vacatedCells(); set.delete(key);
      safeSet('dongchimi.vacatedCells', JSON.stringify([...set]));
      saveShotCanvas();
    } catch { cleanStoredShot(); }
  } else {
    cleanStoredShot();
  }
}

// v50: 사진 속 빨간 알림 숫자와 옛 이름·옛 폴더는 덮개로 가리지 않고 사진 자체에서 지운다.
// 지운 자리는 오른쪽 빈틈의 같은 줄 색으로 채워, 검은 네모나 빨간 조각이 남지 않게 한다.
let shotCanvas = null, shotCanvasFor = '', shotCleaning = false;
function isBadgeRed(r, g, b) { return r > 140 && g < 130 && r - g > 70 && r - b > 50; }
function cleanShotCanvas(canvas, { labels = true, vacated = [] } = {}) {
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const img = g.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data, W = canvas.width, H = canvas.height;
  const sx = W / innerWidth, sy = H / shotH();
  const at = (x, y) => (Math.min(H - 1, Math.max(0, Math.round(y * sy))) * W + Math.min(W - 1, Math.max(0, Math.round(x * sx)))) * 4;
  // 같은 줄 오른쪽 빈틈 색을 골라 채운다. 독에서는 위쪽 검은 줄과 아래쪽 회색 줄이 그대로 이어진다.
  const rowColor = (sampleX, y) => {
    const cols = [];
    for (let dx = 0; dx <= 8; dx += 2) {
      const i = at(Math.min(innerWidth - 2, sampleX + dx), y);
      if (!isBadgeRed(d[i], d[i + 1], d[i + 2])) cols.push([d[i], d[i + 1], d[i + 2]]);
    }
    if (!cols.length) { const i = at(sampleX, y); return [d[i], d[i + 1], d[i + 2]]; }
    cols.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    return cols[Math.floor(cols.length / 2)];
  };
  const fillRect = (x0, y0, x1, y1) => {
    const px0 = Math.max(0, Math.round(x0 * sx)), px1 = Math.min(W - 1, Math.round(x1 * sx));
    const py0 = Math.max(0, Math.round(y0 * sy)), py1 = Math.min(H - 1, Math.round(y1 * sy));
    for (let py = py0; py <= py1; py++) {
      const [r, gg, b] = rowColor(x1 + 5, py / sy);
      for (let px = px0; px <= px1; px++) {
        const i = (py * W + px) * 4;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  };
  const half = 0.079 * innerWidth;
  const eraseBadge = (cx, cy) => {
    const bx = cx + half, by = cy - half;
    const reds = [];
    for (let y = by - 20; y <= by + 20; y += 1) {
      for (let x = bx - 20; x <= bx + 20; x += 1) {
        if (x <= cx + half - 16 && y >= cy - half + 16) continue;   // 폴더 안쪽 그림은 건드리지 않는다
        const i = at(x, y);
        if (isBadgeRed(d[i], d[i + 1], d[i + 2])) reds.push([x, y]);
      }
    }
    if (reds.length < 25) return;
    const mx = reds.reduce((a, p) => a + p[0], 0) / reds.length;
    const my = reds.reduce((a, p) => a + p[1], 0) / reds.length;
    const radius = Math.min(19, Math.max(11, Math.max(...reds.map((p) => Math.hypot(p[0] - mx, p[1] - my))) + 3));
    // 숫자까지 들어 있는 동그라미 전체를 같은 줄 빈틈 색으로 채운다. 사진 점 하나하나를 채운다.
    const pcx = mx * sx, pcy = my * sy, pr = radius * Math.max(sx, sy);
    for (let py = Math.max(0, Math.floor(pcy - pr)); py <= Math.min(H - 1, Math.ceil(pcy + pr)); py++) {
      const y = py / sy;
      const outside = rowColor(mx + radius + 5, y);
      const insideI = at(cx - half + 3, y);
      const inside = [d[insideI], d[insideI + 1], d[insideI + 2]];
      for (let px = Math.max(0, Math.floor(pcx - pr)); px <= Math.min(W - 1, Math.ceil(pcx + pr)); px++) {
        if (Math.hypot(px - pcx, py - pcy) > pr) continue;
        // 폴더 안쪽은 폴더 색으로, 바깥쪽은 같은 줄 빈틈 색으로 채워 모서리가 파먹히지 않게 한다.
        const [r, gg, b] = (px / sx < cx + half && y > cy - half) ? inside : outside;
        const i = (py * W + px) * 4;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
    }
    // 가장자리에 남은 빨간 조각도 마저 지운다.
    for (let py = Math.max(0, Math.round((by - 22) * sy)); py <= Math.min(H - 1, Math.round((by + 22) * sy)); py++) {
      const y = py / sy;
      const outside = rowColor(bx + 26, y);
      const insideI = at(cx - half + 3, y);
      const inside = [d[insideI], d[insideI + 1], d[insideI + 2]];
      for (let px = Math.max(0, Math.round((bx - 22) * sx)); px <= Math.min(W - 1, Math.round((bx + 22) * sx)); px++) {
        const x = px / sx;
        if (x <= cx + half - 16 && y >= cy - half + 16) continue;
        const i = (py * W + px) * 4;
        if (!isBadgeRed(d[i], d[i + 1], d[i + 2])) continue;
        const [r, gg, b] = (x < cx + half && y > cy - half) ? inside : outside;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  };
  for (const col of HOME_COLS) {
    for (const row of HOME_ROWS) eraseBadge(col * innerWidth, row * shotH());
    eraseBadge(col * innerWidth, DOCK_Y * shotH());
  }
  if (labels) {
    // 옛 이름 자리는 사진에서 지우고, 이름은 투명한 바탕 위에 한 번만 쓴다.
    for (const col of HOME_COLS) {
      for (const row of HOME_ROWS.slice(0, 4)) {
        const cx = col * innerWidth, cy = row * shotH();
        fillRect(cx - 40, cy + half + 1, cx + 40, cy + half + 27);
      }
    }
  }
  for (const key of vacated) {
    const cell = cellForKey(key);
    if (!cell) continue;
    const cx = cell.x * innerWidth, cy = cell.y * shotH();
    const bottom = cell.kind === 'dock' || cell.row >= 4 ? cy + half + 4 : cy + half + 27;
    fillRect(cx - 42, cy - half - 17, cx + 42, bottom);
  }
  g.putImageData(img, 0, 0);
}
function saveShotCanvas(markClean = false) {
  if (!shotCanvas) return false;
  for (const q of [0.82, 0.65, 0.5]) {
    const data = shotCanvas.toDataURL('image/jpeg', q);
    store.shot = data;
    if (store.shot === data) {
      shotCanvasFor = data;
      if (markClean) safeSet('dongchimi.shotCleanV50', String(data.length));
      const el = document.querySelector('#shot');
      if (el) el.style.backgroundImage = `url("${data}")`;
      return true;
    }
  }
  return false;
}
async function cleanStoredShot() {
  if (shotCleaning || !store.shot) return;
  const vacated = [...vacatedCells()];
  let flag = '';
  try { flag = localStorage.getItem('dongchimi.shotCleanV50') || ''; } catch { /* 무시 */ }
  if (!vacated.length && flag === String(store.shot.length)) return;
  shotCleaning = true;
  try {
    if (!shotCanvas || shotCanvasFor !== store.shot) {
      const img = new Image();
      img.src = store.shot;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      shotCanvas = c; shotCanvasFor = store.shot;
    }
    cleanShotCanvas(shotCanvas, { labels: true, vacated });
    safeSet('dongchimi.vacatedCells', '[]');
    if (saveShotCanvas(true)) renderFolderThumbs();
  } catch { /* 사진 지우기가 안 돼도 덮개 없이 원래 화면으로 쓴다 */ }
  shotCleaning = false;
  // 지우는 동안 새로 비운 자리가 생겼을 때만 다시 지운다. 실패하면 반복하지 않는다.
  const left = [...vacatedCells()].filter((k) => !vacated.includes(k));
  if (left.length) cleanStoredShot();
}
// 사라진 사진 및 비디오 폴더를 되살린다. 앱이 다른 폴더에 있으면 옮긴 것으로 보고 건드리지 않는다.
function migrateLayoutV50() {
  try {
    const saved = store.videoFolders;
    if (!saved) return;
    const folders = { ...VIDEO_HOME_FOLDERS, ...saved };
    const cur = folders['cell-1-0'];
    if (!cur || (cur.apps || []).filter(Boolean).length || singleAtKey('cell-1-0')) return;
    const seed = VIDEO_HOME_FOLDERS['cell-1-0'];
    const elsewhere = Object.entries(folders).some(([k, f]) => k !== 'cell-1-0' && ((f && f.apps) || []).some((a) => seed.apps.includes(a)));
    const knownLayout = ['생산성', '유틸리티', '엔터테인먼트', '탐색', '의료']
      .filter((n) => Object.values(folders).some((f) => f && f.name === n)).length >= 4;
    if (elsewhere || !knownLayout) return;
    folders['cell-1-0'] = { name: seed.name, apps: [...seed.apps] };
    store.videoFolders = folders;
    const set = vacatedCells(); set.delete('cell-1-0');
    safeSet('dongchimi.vacatedCells', JSON.stringify([...set]));
    syncFolderIcons(folders, ['cell-1-0'], null);
  } catch { /* 되살리기가 안 돼도 화면은 그대로 쓴다 */ }
}
function isEmptyKnownCell(key) {
  if (!key) return false;
  if (folderAppsAt(key).length || singleAtKey(key)) return false;
  return key in VIDEO_HOME_FOLDERS || key in (store.videoFolders || {}) || vacatedCells().has(key);
}
// 사진 속 빨간 알림 숫자는 멈춰 있어, 폴더·독 폴더·단일 아이콘 모두 지워서 보여 준다.
let renderThumbsSeq = 0;
let renderThumbsRetry = 0;
async function renderFolderThumbs() {
  const seq = ++renderThumbsSeq;
  const wrap = document.querySelector('#folder-thumbs');
  if (!wrap) return;
  if (!screenMode()) { wrap.innerHTML = ''; return; }
  const sharp = await loadVideoIcons();
  if (seq !== renderThumbsSeq) return;
  const all = { ...sharp, ...Object.fromEntries(Object.entries(store.videoIcons || {}).filter(([, src]) => validIconSrc(src))) };
  // 아이콘 그림을 아직 못 불러왔으면 회색 점으로 굳히지 않고 곧 다시 그린다.
  if (!Object.keys(sharp).length && renderThumbsRetry < 8) {
    renderThumbsRetry += 1;
    setTimeout(() => { if (screenMode()) renderFolderThumbs(); }, 1200);
  } else if (Object.keys(sharp).length) renderThumbsRetry = 0;
  const folders = currentFolders();
  const singles = new Map(singleIconEntries().map((ic) => [ic.homeKey, ic]));
  const keys = new Set([...Object.keys(folders), ...singles.keys()]);
  wrap.innerHTML = '';
  for (const key of keys) {
    const cell = cellForKey(key);
    if (!cell) continue;
    const folder = folders[key] || { name: '', apps: [] };
    const apps = (folder.apps || []).filter(Boolean);
    const single = singles.get(key);
    // 비운 자리는 바탕 사진 자체에서 지웠으므로, 검은 네모 덮개를 그리지 않는다.
    if (!apps.length && !single) continue;
    const panel = document.createElement('div');
    const willLabel = cell.kind !== 'dock' && ((apps.length && folder.name) || (!apps.length && single));
    panel.className = 'layout-cell' + (cell.kind === 'dock' ? ' dock-cell' : (willLabel ? ' has-label' : ''));
    panel.dataset.key = key;
    panel.style.left = (cell.x * 100) + '%';
    panel.style.top = (cell.y * 100) + '%';
    if (apps.length) {
      const thumb = document.createElement('div');
      thumb.className = 'folder-thumb';
      thumb.dataset.key = key;
      apps.slice(0, 9).forEach((name, index) => {
        const mini = document.createElement('span');
        mini.style.gridRow = String(Math.floor(index / 3) + 1);
        mini.style.gridColumn = String((index % 3) + 1);
        const src = all[name];
        if (src) {
          const img = document.createElement('img');
          img.src = src; img.alt = '';
          img.addEventListener('error', () => {
            // 저장된 그림이 깨졌으면 실제 아이콘 그림으로 바꿔 본다. 회색 점은 그리지 않는다.
            if (sharp[name] && img.src !== sharp[name]) { img.src = sharp[name]; return; }
            img.remove(); mini.classList.add('mini-empty');
            if (renderThumbsRetry < 8) { renderThumbsRetry += 1; setTimeout(() => { if (screenMode()) renderFolderThumbs(); }, 1200); }
          }, { once: false });
          mini.appendChild(img);
        } else { mini.classList.add('mini-empty'); }
        thumb.appendChild(mini);
      });
      panel.appendChild(thumb);
      if (cell.kind !== 'dock' && folder.name) {
        const label = document.createElement('div');
        label.className = 'layout-label';
        label.textContent = folder.name;
        panel.appendChild(label);
      }
    } else if (single) {
      const box = document.createElement('div');
      box.className = 'home-single';
      box.dataset.name = single.name;
      const src = all[single.name];
      if (src) {
        const img = document.createElement('img');
        img.src = src; img.alt = '';
        box.appendChild(img);
      } else {
        const fallback = document.createElement('span');
        fallback.className = 'home-single-fallback mini-empty';
        fallback.textContent = '';
        box.appendChild(fallback);
      }
      panel.appendChild(box);
      if (cell.kind !== 'dock') {
        const label = document.createElement('div');
        label.className = 'layout-label';
        label.textContent = single.name;
        panel.appendChild(label);
      }
    }
    wrap.appendChild(panel);
  }
}
// 이름과 안에 든 앱이 똑같은 폴더가 여러 자리에 있으면 복사로 보고 하나만 남긴다.
// 옮긴 자리가 원래 자리보다 먼저이고, 그중에서는 아래쪽 자리를 남긴다.
function dedupeFolders(folders) {
  const out = {};
  for (const [key, f] of Object.entries(folders || {})) {
    out[key] = { name: (f && f.name) || '', apps: [...((f && f.apps) || [])] };
  }
  const sigOf = (f) => {
    const apps = (f.apps || []).filter(Boolean);
    return apps.length ? `${f.name || ''}\n${apps.join('\n')}` : '';
  };
  const seedKeyOf = {};
  for (const [key, f] of Object.entries(VIDEO_HOME_FOLDERS)) seedKeyOf[sigOf(f)] = key;
  const groups = new Map();
  for (const [key, f] of Object.entries(out)) {
    const sig = sigOf(f);
    if (!sig) continue;
    if (!groups.has(sig)) groups.set(sig, []);
    groups.get(sig).push(key);
  }
  let changed = false;
  const rank = (key, sig) => {
    const cell = cellForKey(key);
    const row = cell ? (cell.kind === 'dock' ? 9 : cell.row) : -1;
    const col = cell ? cell.col : -1;
    return (key === seedKeyOf[sig] ? 0 : 100) + row * 10 + col;
  };
  for (const [sig, keys] of groups) {
    if (keys.length < 2) continue;
    const keep = keys.slice().sort((a, b) => rank(b, sig) - rank(a, sig))[0];
    for (const key of keys) {
      if (key === keep) continue;
      out[key] = { name: '', apps: [] };
      changed = true;
    }
  }
  return { folders: out, changed };
}
function currentFolders() {
  const out = {};
  const keys = new Set([...Object.keys(VIDEO_HOME_FOLDERS), ...Object.keys(store.videoFolders || {})]);
  for (const key of keys) {
    const seed = seedFolderFor(key);
    if (seed) out[key] = { name: seed.name || '', apps: [...(seed.apps || [])] };
  }
  return dedupeFolders(out).folders;
}
// 이미 복사돼 저장된 폴더를 시작할 때 한 번 정리해 저장까지 맞춘다.
function migrateLayoutV47() {
  try {
    const saved = store.videoFolders;
    if (!saved) return;
    const { folders, changed } = dedupeFolders({ ...VIDEO_HOME_FOLDERS, ...saved });
    if (changed) store.videoFolders = folders;
  } catch { /* 정리가 안 돼도 화면에서는 하나로만 보인다 */ }
}
function syncFolderIcons(folders, rebuiltKeys, miniPts) {
  const icons = { ...store.icons };
  const seen = new Set();
  for (const key of rebuiltKeys) {
    const folder = folders[key];
    if (!folder) continue;
    folder.apps.forEach((name, index) => {
      seen.add(normName(name));
      const pt = miniPts && miniPts[`${key}:${index}`];
      const before = icons[normName(name)] || {};
      icons[normName(name)] = {
        ...before, name, folder: key, cell: index, away: false, r: before.r || 9,
        single: false, homeKey: undefined,
        x: pt ? pt.x : (before.x ?? HOME_COLS[0]),
        y: pt ? pt.y : (before.y ?? DOCK_Y),
      };
    });
  }
  store.icons = icons;
  return seen;
}
// 사진에서 읽은 자리(items)로 폴더 배치를 자동으로 다시 맞춘다.
async function autoMatchLayout(items) {
  if (!items || !items.length || !store.shot) return null;
  const old = currentFolders();
  const groups = new Map();   // key -> { minis: Map(index -> item), label }
  for (const it of items) {
    const cell = homeCellAt(it.x * innerWidth, it.y * shotH(), innerWidth, shotH());
    if (!cell) continue;
    if (!groups.has(cell.key)) groups.set(cell.key, { cell, minis: new Map(), label: '' });
    const group = groups.get(cell.key);
    if (it.mini) {
      const index = folderItemIndexAt(it.x * innerWidth, it.y * shotH(), cell.x * innerWidth, cell.y * shotH());
      if (index >= 0 && !group.minis.has(index)) group.minis.set(index, it);
    } else if (it.label) {
      group.label = snapName(it.label);
    }
  }
  const miniGroups = [...groups.values()].filter((g) => g.minis.size >= 1);
  if (!miniGroups.length) return null;
  const known = await knownIconSignatures();
  if (!known.length) return null;
  const { identifyFolderIcon } = await import('./scan.js?v=97');
  const slots = [];
  for (const group of miniGroups) {
    for (const [index, it] of group.minis) {
      let sig = null;
      try {
        const { src } = await identifyFolderIcon(store.shot, innerWidth, { x: it.x, y: it.y, size: it.size });
        sig = await iconSignature(src);
      } catch { sig = null; }
      if (sig) slots.push({ key: group.cell.key, index, it, sig });
    }
  }
  if (!slots.length) return null;
  const allowance = new Map();
  for (const folder of Object.values(old)) for (const app of folder.apps) allowance.set(app, (allowance.get(app) || 0) + 1);
  const candidates = [];
  for (const slot of slots) {
    for (const [name, sig] of known) {
      let score = 0;
      for (let i = 0; i < sig.length; i++) score += slot.sig[i] * sig[i];
      let bonus = 0;
      const oldApps = old[slot.key] ? old[slot.key].apps : [];
      if (oldApps.includes(name)) bonus += 0.16;
      if (oldApps[slot.index] === name) bonus += 0.07;
      candidates.push({ total: score + bonus, score, key: slot.key, index: slot.index, name });
    }
  }
  candidates.sort((a, b) => b.total - a.total);
  const usedSlots = new Set(), usedNames = new Map(), matched = new Map();
  for (const cand of candidates) {
    const slotKey = `${cand.key}:${cand.index}`;
    if (usedSlots.has(slotKey)) continue;
    if ((usedNames.get(cand.name) || 0) >= Math.max(1, allowance.get(cand.name) || 0)) continue;
    if (cand.total < 0.40) continue;
    usedSlots.add(slotKey);
    usedNames.set(cand.name, (usedNames.get(cand.name) || 0) + 1);
    matched.set(slotKey, cand.name);
  }
  const folders = { ...old };
  const rebuilt = [];
  const miniPts = {};
  const moved = [];
  const movedDetails = [];
  for (const group of miniGroups) {
    const key = group.cell.key;
    const indices = [...group.minis.keys()].sort((a, b) => a - b);
    const count = Math.max(...indices) + 1;
    const oldApps = old[key] ? old[key].apps : [];
    const matchedHere = indices.filter((i) => matched.has(`${key}:${i}`)).length;
    const countChanged = count !== oldApps.length;
    if (!matchedHere) continue;
    if (!countChanged && matchedHere < Math.ceil(count / 2)) continue;
    const usedElsewhere = new Set([...matched.entries()].filter(([k]) => !k.startsWith(key + ':')).map(([, v]) => v));
    const spare = oldApps.filter((app) => !usedElsewhere.has(app) && ![...matched.values()].includes(app));
    const apps = [];
    for (let index = 0; index < count; index++) {
      const name = matched.get(`${key}:${index}`) || spare.shift() || '';
      if (name && !apps.includes(name)) apps.push(name);
      const it = group.minis.get(index);
      if (it && name) miniPts[`${key}:${apps.length - 1}`] = { x: it.x, y: it.y };
    }
    if (!apps.length) continue;
    const knownNames = new Set(Object.values(old).map((f) => f.name));
    const name = group.label && (knownNames.has(group.label) || !old[key]) ? group.label : (old[key] ? old[key].name : group.label);
    const changed = countChanged || name !== (old[key] ? old[key].name : '')
      || apps.some((app, i) => oldApps[i] !== app);
    if (!changed && matchedHere < count) continue;
    folders[key] = { name: name || (old[key] ? old[key].name : '폴더'), apps };
    rebuilt.push(key);
    apps.forEach((app, index) => {
      const wasKey = Object.keys(old).find((k) => old[k].apps.includes(app));
      if (wasKey && (wasKey !== key || old[wasKey].apps.indexOf(app) !== index)) {
        moved.push(app);
        if (!movedDetails.some((m) => m.name === app)) {
          movedDetails.push({
            name: app,
            from: folderAppPoint(wasKey, old[wasKey].apps.indexOf(app)),
            to: folderAppPoint(key, index),
          });
        }
      }
    });
  }
  if (!rebuilt.length) return null;
  // 새로 맞춘 폴더에 들어간 앱은 다른 폴더의 옛 자리에서 뺀다.
  const placed = new Map();
  for (const key of rebuilt) for (const app of folders[key].apps) placed.set(app, key);
  for (const key of Object.keys(folders)) {
    if (rebuilt.includes(key)) continue;
    const before = folders[key].apps;
    const after = before.filter((app) => !placed.has(app));
    if (after.length !== before.length) folders[key] = { ...folders[key], apps: after };
  }
  store.videoFolders = folders;
  syncFolderIcons(folders, rebuilt, miniPts);
  return { folders: rebuilt.length, moved: [...new Set(moved)], movedDetails };
}


function homeCellAt(x, y, w, h) {
  const col = HOME_COLS.reduce((best, v, i) => Math.abs(v * w - x) < Math.abs(HOME_COLS[best] * w - x) ? i : best, 0);
  if (y > h * 0.885 && Math.abs(HOME_COLS[col] * w - x) < w * 0.115) {
    return { kind: 'dock', col, row: -1, x: HOME_COLS[col], y: DOCK_Y, key: `dock-${col}` };
  }
  const row = HOME_ROWS.reduce((best, v, i) => Math.abs(v * h - y) < Math.abs(HOME_ROWS[best] * h - y) ? i : best, 0);
  if (Math.abs(HOME_COLS[col] * w - x) < w * 0.108 && Math.abs(HOME_ROWS[row] * h - y) < h * 0.055) {
    return { kind: 'cell', col, row, x: HOME_COLS[col], y: HOME_ROWS[row], key: `cell-${col}-${row}` };
  }
  return null;
}
function folderMiniOffsets(w = innerWidth) {
  const folderSize = w * 0.158;
  return FOLDER_MINI_FRACTIONS.map((v) => (v - 0.5) * folderSize);
}
function folderItemIndexAt(x, y, centerX, centerY) {
  const offsets = folderMiniOffsets();
  const col = offsets.reduce((best, v, i) => Math.abs(centerX + v - x) < Math.abs(centerX + offsets[best] - x) ? i : best, 0);
  const row = offsets.reduce((best, v, i) => Math.abs(centerY + v - y) < Math.abs(centerY + offsets[best] - y) ? i : best, 0);
  if (Math.abs(centerX + offsets[col] - x) > 11 || Math.abs(centerY + offsets[row] - y) > 11) return -1;
  return row * 3 + col;
}
function widgetNameAt(x, y, w, h, top) {
  if (!(y > top + 18 && y < h * 0.305 && x > w * 0.045 && x < w * 0.955)) return '';
  return x < w / 2 ? '캘린더' : '시계';
}
// __TEST_GEOMETRY_END__

const folderOverlay = $('#folder-overlay');
const folderGrid = $('#folder-grid');
const folderTitle = $('#folder-title');

function isMiniSlot(sl) {
  return !!(sl && (sl.mini || (sl.size && sl.size <= 26) || (sl.r && sl.r <= 15)));
}
function cellOfNormalized(x, y) {
  return homeCellAt(x * innerWidth, y * shotH(), innerWidth, shotH());
}
function folderAt(x, y) {
  if (!screenMode()) return null;
  const cell = homeCellAt(x, y, innerWidth, shotH());
  if (!cell) return null;
  const minis = store.slots.filter((sl) => {
    if (!isMiniSlot(sl)) return false;
    const c = cellOfNormalized(sl.x, sl.y);
    return c && c.key === cell.key;
  });
  const center = { x: cell.x * innerWidth, y: cell.y * shotH() };
  const skipped = store.skips.some((sk) => {
    const c = cellOfNormalized(sk.x, sk.y);
    return c && c.key === cell.key;
  });
  const large = store.slots.some((sl) => ((sl.size || 0) >= 96 || (sl.r || 0) >= 52)
    && Math.hypot(sl.x * innerWidth - center.x, sl.y * shotH() - center.y) < 52);
  const seed = seedFolderFor(cell.key);
  if (seed && !(seed.apps || []).filter(Boolean).length) return null;
  if (singleAtKey(cell.key) && !(seed && (seed.apps || []).filter(Boolean).length)) return null;
  const knownDock = cell.kind === 'dock' && cell.col === 0 && (minis.length >= 2 || !!seed);
  if (minis.length < 2 && !skipped && !large && !knownDock && !seed) return null;
  return { ...cell, center, minis, knownDock, seed };
}
function folderName(folder) {
  // 독 둘째 폴더는 이름이 없는 폴더라 '생산성'으로 잘못 붙으면 지운다.
  if (folder.key === 'dock-1') {
    const seedName = folder.seed && folder.seed.name;
    return seedName && seedName !== '생산성' ? seedName : '';
  }
  const saved = store.folders[folder.key];
  if (saved && saved.name) return saved.name;
  if (folder.seed && folder.seed.name) return folder.seed.name;
  if (folder.knownDock) return '생산성';
  const near = Object.values(store.icons).find((ic) => !ic.away
    && Math.hypot(ic.x * innerWidth - folder.center.x, ic.y * shotH() - folder.center.y) < 18
    && !urlForName(ic.name));
  return near ? near.name : '';
}
function folderItems(folder) {
  const items = [];
  const offsets = folderMiniOffsets();
  const sourcePts = Array.from({ length: 9 }, (_, index) => ({
    x: folder.center.x + offsets[index % 3],
    y: folder.center.y + offsets[Math.floor(index / 3)],
  }));
  // 예전 좌표로 저장된 작은 아이콘도 가장 가까운 고정 격자 칸에 한 번씩만 맞춘다.
  const assignedMinis = new Map();
  const pairs = folder.minis.flatMap((sl) => sourcePts.map((pt, index) => ({
    sl, index, d: Math.hypot(sl.x * innerWidth - pt.x, sl.y * shotH() - pt.y),
  }))).filter((v) => v.d < 30).sort((a, b) => a.d - b.d);
  const usedMinis = new Set();
  for (const pair of pairs) {
    if (usedMinis.has(pair.sl) || assignedMinis.has(pair.index)) continue;
    usedMinis.add(pair.sl);
    assignedMinis.set(pair.index, pair.sl);
  }
  const assignedIcons = new Map();
  const iconPairs = Object.values(store.icons).filter((ic) => !ic.away)
    .flatMap((ic) => sourcePts.map((pt, index) => ({
      ic, index, d: Math.hypot(ic.x * innerWidth - pt.x, ic.y * shotH() - pt.y),
    }))).filter((v) => v.d < 30).sort((a, b) => a.d - b.d);
  const usedIcons = new Set();
  for (const pair of iconPairs) {
    if (usedIcons.has(pair.ic) || assignedIcons.has(pair.index)) continue;
    usedIcons.add(pair.ic);
    assignedIcons.set(pair.index, pair.ic);
  }
  for (let index = 0; index < 9; index++) {
    const row = Math.floor(index / 3), col = index % 3;
    const sourcePt = sourcePts[index];
    const mini = assignedMinis.get(index);
    const assigned = assignedIcons.get(index);
    const exactIcons = assigned ? [{ ic: assigned, d: 0 }] : [];
    const renamed = Object.values(store.icons).find((ic) => !ic.away && ic.folder === folder.key && ic.cell === index);
    const seedApps = folder.seed && Array.isArray(folder.seed.apps) ? folder.seed.apps : null;
    const seed = seedApps ? (seedApps[index] || '') : (folder.knownDock ? KNOWN_DOCK_FOLDER[index] : '');
    const remembered = exactIcons[0]?.ic;
    const rawName = renamed?.name || seed || remembered?.name || mini?.label || mini?.guess || '';
    const name = renamed ? snapName(rawName) : (seed || (rawName ? snapName(rawName) : ''));
    const label = renamed ? name : (seed || name);
    const present = seedApps ? index < seedApps.length : (!!folder.knownDock || !!mini || !!remembered || !folder.minis.length);
    if (!present) continue;
    items.push({
      index, row, col, name, label,
      source: {
        x: sourcePt.x / innerWidth,
        y: sourcePt.y / shotH(),
        size: innerWidth * 0.158 * 0.211,
      },
      sourcePt,
    });
  }
  return items;
}
function saveFolderItem(folder, item, name) {
  const icons = { ...store.icons };
  const key = normName(name);
  const before = icons[key] || {};
  icons[key] = {
    ...before, name, x: item.source.x, y: item.source.y, r: 9, away: false,
    folder: folder.key, cell: item.index, single: false, homeKey: undefined, tpl: before.tpl || null,
  };
  store.icons = icons;
  return icons[key];
}
let folderReturn = null;
function closeFolder() {
  disturbBlocks({ descend: false });
  // 감시(700ms)가 돌기 전에 금융 폴더를 열었다 닫아도 예약 듣기가 닫은 뒤 저절로 켜지지 않게 한다.
  try { if (sensitiveFolderOpen()) { pendingDirectListen = null; disarmWake(); stopAllMic(); } } catch { /* 이름 확인이 안 되면 감시가 맡는다 */ }
  document.body.classList.remove('sensitive-folder');
  folderPanelRectCache = null;
  const wasOpen = !!openFolderState;
  openFolderState = null;
  folderOverlay.hidden = true;
  document.body.classList.remove('folder-open');
  if (wasOpen) resumeVoiceAfterOverlay();
  if (wasOpen && daepaTimer && daepaTimer.pending && Date.now() >= daepaTimer.endAt) fireDaepaTimer();   // 폴더 때문에 밀린 타이머는 닫으면 바로 알린다
  if (wasOpen) tryPendingDirectListen();
  showRing(null);
  if (!pending && !picking && !learning) st.busy = false;
  if (wasOpen && folderReturn) {
    const back = folderReturn;
    folderReturn = null;
    const a = area();
    const bx = clamp(back.x, a.minX, Math.max(a.minX, a.maxX));
    const by = clamp(back.y, a.minY, Math.max(a.minY, a.maxY));
    // 돌아갈 자리가 독·폴더·위젯을 가리는 자리면 그 자리에 서지 않고 덜 가리는 자리로 간다.
    if (petCoverScore(bx, by) > 350) { pickTarget(); travelTo(st.tx, st.ty, { noFly: true }); }
    else travelTo(bx, by, { noFly: true });   // 폴더를 닫을 때 위치가 튀지 않게 걸어/뛰어 돌아간다
  }
}
async function askFolderItemName(folder, item, btn) {
  const rect = btn.getBoundingClientRect();
  const pt = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  ripple(pt.x, pt.y);
  let img = '';
  try { const { iconPreview } = await import('./scan.js?v=97'); img = await iconPreview(store.shot, innerWidth, item.source, { tight: true }); } catch { img = ''; }
  say(item.name ? `이 아이콘 이름이 '${item.name}'이 맞나요? 틀리면 고쳐 주세요.` : '이 아이콘 이름이 뭐예요? 한 번만 알려 주시면 기억할게요.', {
    speak: false,
    img,
    field: {
      value: item.name || '', placeholder: '예: 카카오톡',
      onSubmit: (raw) => {
        const name = snapName(raw);
        const ic = saveFolderItem(folder, item, name);
        item.name = name;
        sensitiveFolderCache = { state: null, value: false, at: 0 };   // 금융 이름으로 고쳤으면 낡은 검사로 예약 듣기를 살리지 않는다
        hideBubble();
        closeFolder();
        fastOpenIcon(ic, pt);
      },
    },
    actions: [{ label: '취소', run: () => hideBubble() }],
  });
}
async function tapFolderItem(folder, item, btn) {
  const seq = ++iconTapSeq;
  closeKeyboard();
  interruptListeningForTap();
  st.busy = true;
  const rect = btn.getBoundingClientRect();
  const pt = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  setFace('happy');
  await wait(120);
  if (seq !== iconTapSeq || !openFolderState) return;
  if (navigator.vibrate) navigator.vibrate(12);
  ripple(pt.x, pt.y);
  tapPulse(pt, 34);
  st.bonk = performance.now() + 140;
  await wait(150);
  if (seq !== iconTapSeq || !openFolderState) return;
  if (!item.name) { askFolderItemName(folder, item, btn); return; }
  const ic = saveFolderItem(folder, item, item.name);
  folderReturn = null;
  closeFolder();
  fastOpenIcon(ic, pt);
}
function placePetBelowFolder() {
  const panel = folderOverlay.querySelector('.folder-panel');
  if (!panel || folderOverlay.hidden) return;
  folderPanelRectCache = panel.getBoundingClientRect();
  const lane = folderLane();
  const x = clamp(st.x, lane.minX, Math.max(lane.minX, lane.maxX));
  const y = lane.y;
  st.until = performance.now() + 1250;
  if (Math.hypot(x - st.x, y - st.y) > 4) travelTo(x, y, { noFly: true });   // 순간이동·날아가기 없이 걸어/뛰어 내려간다
}
let videoIconsCache = null;
let videoIconsPromise = null;
// 아이콘 그림 불러오기가 한 번 실패해도 빈 상태로 굳히지 않는다.
// 배포 직후나 오프라인 껍데기가 바뀌는 순간에 실패하면, 주소를 바꿔 다시 받아 온다.
async function loadVideoIcons() {
  if (videoIconsCache && Object.keys(videoIconsCache).length) return videoIconsCache;
  if (videoIconsPromise) return videoIconsPromise;
  videoIconsPromise = (async () => {
    const urls = ['./icons.js?v=97', `./icons.js?v=97&r=${Date.now()}`, `./icons.js?v=97&t=${Date.now()}`];   // 버전 없는 주소는 옛 캐시가 올 수 있어 쓰지 않는다
    for (const url of urls) {
      try {
        const icons = (await import(url)).VIDEO_ICONS || {};
        if (Object.keys(icons).length) { videoIconsCache = icons; return icons; }
      } catch { /* 다음 주소로 다시 시도한다 */ }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    return {};
  })();
  try { return await videoIconsPromise; }
  finally { videoIconsPromise = null; }
}
loadVideoIcons().then((icons) => { if (Object.keys(icons).length) renderFolderThumbs(); });
function folderForSeedKey(key) {
  const seed = seedFolderFor(key);
  if (!seed) return null;
  if (key.startsWith('dock-')) {
    const col = Number(key.slice(5));
    return { kind: 'dock', col, row: -1, x: HOME_COLS[col], y: DOCK_Y, key,
      center: { x: HOME_COLS[col] * innerWidth, y: DOCK_Y * shotH() }, minis: [], knownDock: col === 0, seed };
  }
  const [, colS, rowS] = key.split('-');
  const col = Number(colS), row = Number(rowS);
  return { kind: 'cell', col, row, x: HOME_COLS[col], y: HOME_ROWS[row], key,
    center: { x: HOME_COLS[col] * innerWidth, y: HOME_ROWS[row] * shotH() }, minis: [], knownDock: false, seed };
}
async function openFolderAppByIndex(folder, index) {
  await openFolder(folder, folder.center);
  const seq = iconTapSeq;
  await wait(180);
  if (seq !== iconTapSeq || folderOverlay.hidden) return;   // 그사이 새 명령이 오면 폴더 안 앱을 누르지 않는다
  const btn = [...folderGrid.children].find((el) => Number(el.style.gridRow) === Math.floor(index / 3) + 1 && Number(el.style.gridColumn) === (index % 3) + 1);
  const item = folderItems(folder).find((v) => v.index === index);
  if (btn && item) tapFolderItem(folder, item, btn);
}
function openSeedFolderApp(name) {
  if (!screenMode()) return false;
  for (const key of Object.keys(currentFolders())) {
    const seed = seedFolderFor(key);
    const index = seed && Array.isArray(seed.apps) ? seed.apps.findIndex((app) => normName(app) === normName(name)) : -1;
    if (index >= 0) { openFolderAppByIndex(folderForSeedKey(key), index); return true; }
  }
  return false;
}
function openRememberedFolderApp(name, ic) {
  const folder = folderForSeedKey(ic.folder);
  if (folder && Number.isInteger(ic.cell)) { openFolderAppByIndex(folder, ic.cell); return true; }
  return false;
}
async function openFolder(folder, tapPt = null) {
  disturbBlocks({ descend: false });
  const seq = ++iconTapSeq;
  if (!folderReturn) folderReturn = { x: st.x, y: st.y };
  closeKeyboard();
  clearPending(); cancelLearn();
  interruptListeningForTap();
  st.busy = true;
  pet.classList.remove('walking');
  const pt = tapPt || folder.center;
  // 금융 폴더는 열리는 동안 이동 중에도 듣기·말풍선을 먼저 멈춘다.
  try {
    const earlyParts = [folderName(folder), ...folderAppsAt(folder.key || ''),
      ...((folder.seed && folder.seed.apps) || [])];
    try { earlyParts.push(...folderItems(folder).map((it) => it.name || it.label || '')); } catch { /* 이름만으로 판단 */ }
    const earlyName = earlyParts.join(' ');   // 폴더 속 앱 이름만 민감해도 이동 전에 듣기를 끈다
    if (isSensitiveName(earlyName)) { pendingDirectListen = null; hideBubble(); disarmWake(); stopAllMic(); }   // 이동이 중간에 끊겨도 예약 듣기가 금융 폴더를 지나 살아남지 않는다
  } catch { /* 이름 확인이 안 되면 열린 뒤 검사에서 멈춘다 */ }
  setFace('happy');
  await standBy(pt);
  if (seq !== iconTapSeq) return;
  const sharpIcons = await loadVideoIcons();
  if (seq !== iconTapSeq) return;
  ripple(folder.center.x, folder.center.y);
  blockHit(folder.center);
  tapPulse(folder.center, 40);
  st.bonk = performance.now() + 140;
  const name = folderName(folder);
  openFolderState = { folder, name };
  folderTitle.textContent = name;
  folderTitle.closest('.folder-head').hidden = !name;
  folderOverlay.querySelector('.folder-panel').classList.toggle('no-title', !name);
  folderGrid.innerHTML = '';
  const items = folderItems(folder);
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'folder-item';
    btn.style.gridColumn = String(item.col + 1);
    btn.style.gridRow = String(item.row + 1);
    btn.dataset.index = String(item.index);
    btn.setAttribute('aria-label', item.label || item.name || '이름 모르는 아이콘');
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    const fallback = document.createElement('span');
    fallback.className = 'folder-item-fallback';
    fallback.textContent = '';
    const label = document.createElement('span');
    label.className = 'folder-item-label';
    label.textContent = item.label || item.name || '?';
    label.classList.toggle('unknown', !(item.label || item.name));
    btn.append(img, fallback, label);
    let longTimer = null, longFired = false;
    btn.addEventListener('pointerdown', (e) => {
      if (!e.isTrusted) return;   // 합성 터치로 폴더 아이콘을 눌러 닫기·열기를 만들지 않는다
      longFired = false;
      clearTimeout(longTimer);
      const x0 = e.clientX, y0 = e.clientY;
      let ready = false, dragging = false, extracted = false, targetBtn = null, lastX = x0, lastY = y0;
      const panel = folderOverlay.querySelector('.folder-panel');
      const panelRect = panel ? panel.getBoundingClientRect() : null;
      longTimer = setTimeout(() => {
        ready = true;
        longFired = true;
        layoutDragging = true;
        btn.classList.add('drag-ready');
        if (navigator.vibrate) navigator.vibrate(15);
        const r = btn.getBoundingClientRect();
        carryPetTo(r.left + r.width / 2, r.top + r.height / 2);
        setFace('happy');
        if (Math.hypot(lastX - x0, lastY - y0) >= 10) move({ clientX: lastX, clientY: lastY, preventDefault() {} });
      }, 360);
      const move = (ev) => {
        if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다
        lastX = ev.clientX; lastY = ev.clientY;
        if (!ready) return;
        if (!dragging && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
        if (!dragging) {
          dragging = true;
          layoutDragging = true;
          btn.classList.add('dragging');
          const imgEl = btn.querySelector('img');
          showDragGhost(item.label || item.name, (imgEl && imgEl.src) || iconSrcFor(item.name), ev.clientX, ev.clientY);
        }
        if (ev.preventDefault) ev.preventDefault();
        moveDragGhost(ev.clientX, ev.clientY);
        const outside = panelRect && (ev.clientX < panelRect.left - 6 || ev.clientX > panelRect.right + 6
          || ev.clientY < panelRect.top - 6 || ev.clientY > panelRect.bottom + 6);
        if (outside && item.name && !extracted) {
          extracted = true;
          if (targetBtn) targetBtn.classList.remove('drop-target');
          targetBtn = null;
          folderReturn = null;
          closeFolder();
          st.busy = true;
          moveDragGhost(ev.clientX, ev.clientY);
        }
        if (extracted) {
          const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH())
            || emptyHomeCellNear(ev.clientX, ev.clientY, item.name);
          if (cell) showRing({ x: cell.x * innerWidth, y: cell.y * shotH() }, 40);
          return;
        }
        const over = document.elementFromPoint(ev.clientX, ev.clientY);
        const next = over && over.closest ? over.closest('.folder-item') : null;
        if (targetBtn && targetBtn !== next) targetBtn.classList.remove('drop-target');
        targetBtn = next;
        if (targetBtn) targetBtn.classList.add('drop-target');
      };
      const up = (ev) => {
        if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다
        clearTimeout(longTimer);
        removeEventListener('pointermove', move, true);
        removeEventListener('pointerup', up, true);
        removeEventListener('pointercancel', up, true);
        btn.classList.remove('drag-ready', 'dragging');
        if (targetBtn) targetBtn.classList.remove('drop-target');
        showRing(null);
        hideDragGhost();
        layoutDragging = false;
        // 짧게 누른 경우에는 뒤따라오는 클릭이 아이콘을 열어야 하므로 막지 않는다.
        // 꾹 눌렀거나 끈 경우에만 클릭을 막는다.
        if (ready || dragging) {
          suppressPageClickUntil = Date.now() + 700;
          suppressPetClickUntil = Date.now() + 700;
        }
        if (dragging && extracted && item.name) {
          const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH());
          let done = false;
          if (cell && cell.key !== folder.key && folderAppsAt(cell.key).length
              && !folderAppsAt(cell.key).includes(item.name) && folderAppsAt(cell.key).length < 9) {
            removeAppFromFolder(item.name, folder.key);
            done = moveSingleToFolder(item.name, cell.key);
            if (!done) {
              const back = emptyHomeCellNear(ev.clientX, ev.clientY, item.name);
              if (back) done = moveAppToSingle(item.name, null, back);
            }
          } else if (cell && cell.key !== folder.key && folderAppsAt(cell.key).length >= 9) {
            const back = emptyHomeCellNear(ev.clientX, ev.clientY, item.name);
            if (back) done = moveAppToSingle(item.name, folder.key, back);
            if (done) say('폴더가 가득 차서 홈 화면에 내려놓았어요.', { ms: 2800, speak: false });
            return;
          } else {
            const target = cell && !singleAtKey(cell.key, item.name) && !folderAppsAt(cell.key).length
              ? cell : emptyHomeCellNear(ev.clientX, ev.clientY, item.name);
            if (target) done = moveAppToSingle(item.name, folder.key, target);
          }
          if (done) say(`${item.name} 아이콘을 홈 화면에 내려놓고 기억했어요.`, { ms: 2800, speak: false });
          return;
        }
        if (dragging) {
          const targetIndex = targetBtn ? Number(targetBtn.dataset.index) : item.index;
          if (Number.isInteger(targetIndex) && targetIndex !== item.index) {
            const seedApps = folder.seed && Array.isArray(folder.seed.apps) ? [...folder.seed.apps] : items.map((v) => v.name);
            while (seedApps.length <= Math.max(item.index, targetIndex)) seedApps.push('');
            const [movedApp] = seedApps.splice(item.index, 1);
            seedApps.splice(targetIndex, 0, movedApp);
            const saved = saveFolderApps(folder.key, folderName(folder), seedApps.filter(Boolean));
            say('옮겨 기억했어요.', { ms: 1800, speak: false });
            openFolder({ ...folder, seed: saved }, folder.center);
          }
          return;
        }
        if (ready) askFolderItemName(folder, item, btn);
      };
      addEventListener('pointermove', move, true);
      addEventListener('pointerup', up, true);
      addEventListener('pointercancel', up, true);
    });
    btn.addEventListener('click', (e) => {
      if (!e.isTrusted) return;   // 합성 클릭으로 폴더를 닫아 마이크를 되살리지 않는다
      e.preventDefault(); e.stopPropagation();
      if (Date.now() < suppressPageClickUntil) return;
      if (longFired) { longFired = false; return; }
      tapFolderItem(folder, item, btn);
    });
    folderGrid.appendChild(btn);
    // 아이콘 그림은 작은 폴더 썸네일을 늘리지 않는다.
    // 영상에서 폴더가 열린 큰 화면으로 잘라 둔 선명한 그림을 이름으로 먼저 찾고,
    // 없을 때만 바탕 사진의 작은 아이콘을 안쪽으로 좁게 잘라 회색 띠 없이 보여 준다.
    const sharpSrc = (item.name && (storedIconSrc(item.name) || sharpIcons[item.name])) || '';
    if (sharpSrc) { img.src = sharpSrc; btn.classList.add('has-img'); }
    else if (item.name) {
      import('./scan.js?v=97')
        .then(({ identifyFolderIcon }) => identifyFolderIcon(store.shot, innerWidth, item.source))
        .then(({ src }) => { if (src) { img.src = src; btn.classList.add('has-img'); } })
        .catch(() => {});
    } else {
      import('./scan.js?v=97')
        .then(({ identifyFolderIcon }) => identifyFolderIcon(store.shot, innerWidth, item.source))
        .then(({ src, name: foundName }) => {
          if (src) { img.src = src; btn.classList.add('has-img'); }
          if (!item.name && foundName) {
            item.name = foundName;
            item.label = foundName;
            label.textContent = foundName;
            label.classList.remove('unknown');
            btn.setAttribute('aria-label', foundName);
            saveFolderItem(folder, item, foundName);
            // 이름을 늦게 알아낸 아이콘이 금융·결제·비밀번호 앱이면, 폴더가 이미 열려 있어도
            // 그 자리에서 은리·말풍선을 숨기고 듣기·무장을 끈다(옛 검사 결과를 그대로 쓰지 않는다).
            sensitiveFolderCache = { state: null, value: false, at: 0 };
            if (openFolderState && openFolderState.folder === folder && sensitiveFolderOpen()) {
              document.body.classList.add('sensitive-folder');
              hideBubble(); disarmWake(); stopAllMic(); setWakeState();
              st.act = null; st.mode = 'rest'; pet.classList.remove('walking');
            }
            loadVideoIcons().then((VIDEO_ICONS) => {
              const sharp = storedIconSrc(foundName) || VIDEO_ICONS[foundName];
              if (sharp) { img.src = sharp; btn.classList.add('has-img'); }
            }).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }
  folderOverlay.hidden = false;
  folderPanelRectCache = null;
  document.body.classList.add('folder-open');
  if (sensitiveFolderOpen()) {
    // 금융·결제·비밀번호 폴더에서는 블록·말풍선·듣기·음성 출력을 모두 멈춘다.
    document.body.classList.add('sensitive-folder');
    pendingDirectListen = null;   // 예약 듣기도 함께 버린다. 닫아도 저절로 켜지지 않는다
    disarmWake();   // 폴더를 닫아도 이름 호출이 저절로 다시 켜지지 않게 무장까지 해제한다
    stopAllMic();   // 인식기·스트림·음성 출력·재시작 타이머를 모두 멈춘다
    setWakeState();
  } else {
    document.body.classList.remove('sensitive-folder');
  }
  hideBubble();
  st.busy = false;
  if (sensitiveFolderOpen()) {
    // 금융·결제·비밀번호 폴더에서는 은리도 숨기고 그 자리에 멈춘다(CSS로 숨김).
    st.act = null; st.mode = 'rest'; pet.classList.remove('walking');
  } else {
    requestAnimationFrame(() => placePetBelowFolder());
  }
}
folderOverlay.addEventListener('pointerdown', (e) => { if (!e.target.closest('.folder-item')) e.stopPropagation(); }, true);
folderOverlay.addEventListener('click', (e) => {
  if (!e.isTrusted) return;   // 합성 클릭으로 폴더를 닫아 마이크를 되살리지 않는다
  e.stopPropagation();
  if (e.target.closest('[data-folder-close]')) closeFolder();
});

// 폴더 칸을 눌렀을 때: 실제 아이폰처럼 크게 펼쳐서 안의 아이콘을 누를 수 있게 한다.
async function folderNotice(pt, r = 52, folder = null) {
  const found = folder || folderAt(pt.x, pt.y);
  if (found) { openFolder(found, pt); return; }
  const cell = homeCellAt(pt.x, pt.y, innerWidth, shotH());
  if (cell && folderAppsAt(cell.key).length) {
    openFolder({ ...cell, center: { x: cell.x * innerWidth, y: cell.y * shotH() }, minis: [], knownDock: false, seed: seedFolderFor(cell.key) }, pt);
    return;
  }
  if (cell) return;
  const seq = ++iconTapSeq;
  closeKeyboard();
  st.busy = true;
  pet.classList.remove('walking');
  setFace('think', 2500);
  await standBy(pt);
  if (seq !== iconTapSeq) return;
  ripple(pt.x, pt.y);
  showRing(pt, r);
  say('이건 폴더예요. 폴더 안 앱은 이 사진에서 바로 열 수 없어요.\n실제 홈 화면에서 폴더를 열어 주세요.', { ms: 4500, speak: false });
  setTimeout(() => { showRing(null); st.busy = false; }, 1600);
}

// 날짜 위젯은 캘린더, 시간 위젯은 시계로 연결한다.
// 시계는 바로 여는 주소가 확인되지 않아 단축어를 한 번만 확인해 기억한다.
async function openWidget(pt, name) {
  const seq = ++iconTapSeq;
  closeKeyboard();
  clearPending(); cancelLearn();
  interruptListeningForTap();
  st.busy = true;
  pet.classList.remove('walking');
  setFace('happy');
  await standBy(pt);
  if (seq !== iconTapSeq) return;
  ripple(pt.x, pt.y);
  tapPulse(pt, 52);
  st.bonk = performance.now() + 140;
  await wait(150);
  if (seq !== iconTapSeq) return;
  const ic = { name, x: pt.x / innerWidth, y: pt.y / shotH(), r: 52 };
  if (name === '캘린더' || hasShortcut(name)) { fastOpenIcon(ic, pt); return; }
  confirmShortcut(name, { widget: true });
}

// 예전 기억에서 독 첫 폴더 안 카카오톡과 메모 자리가 어긋난 경우만 바로잡는다.
function repairKnownDockFolder() {
  if (!screenMode()) return;
  const folder = folderAt(HOME_COLS[0] * innerWidth, DOCK_Y * shotH());
  if (!folder || !folder.knownDock) return;
  const inFolder = (ic) => ic && !ic.away
    && Math.abs(ic.x * innerWidth - folder.center.x) < 42
    && Math.abs(ic.y * shotH() - folder.center.y) < 42;
  const icons = { ...store.icons };
  const kakao = icons[normName('카카오톡')];
  const memo = icons[normName('메모')];
  if (!inFolder(kakao) && !inFolder(memo)) return;
  const items = folderItems(folder);
  for (const index of [2, 4]) {
    const item = items.find((v) => v.index === index);
    if (item) saveFolderItem(folder, item, item.name);
  }
}

// 사진 바탕이 깔린 화면 높이 (상태 표시줄·홈 막대 자리 포함)
let shotHCache = null;
function shotH() {
  if (!screenMode()) return innerHeight;
  if (!shotHCache) shotHCache = $('#shot').getBoundingClientRect().height || innerHeight;
  return shotHCache;
}

// 전송 전 반드시 확인
function confirmKakao(recipient, message) {
  st.busy = true;
  setFace('listen');
  say(`${recipient}에게 이렇게 보낼까요?\n“${message}”\n아이폰에서는 제가 대화방을 찾아 전송까지 할 수 없어요. 확인하면 문장을 복사하고 카카오톡을 열어 드릴게요.`, {
    speak: false,   // 보낼 문장은 화면으로만 확인하고 소리로 읽지 않는다
    actions: [
      { label: '복사하고 카카오톡 열기', primary: true, run: () => sendKakao(recipient, message) },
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
  askTap({ name: '카카오톡', url: 'kakaotalk://', label: '카카오톡 열기', lead: msg });
}

// ---------- 입력 ----------
// 은리를 두 번 누르면 그 자리에서 듣기 시작한다. 창은 열리지 않는다.
// 세 번 눌러도 창은 열리지 않고, 듣기를 끊지도 않는다.
// 4초 이상 꾹 누르면 설정이 열린다. 길게 눌러도 아이폰 사진 저장·공유 메뉴는 안 나옴.
let pressTimer = null, pressHintTimer = null, pressFired = false, activePetPointer = null, pressMoved = false, pressHeldLong = false;
const LONG_PRESS_MS = 4000;   // 설정은 4초 꾹 눌렀을 때만 열린다
let petPressed = false;   // 누르는 동안에는 걸어가지 않는다(두 번 누르기·4초 꾹 누르기 자리 유지)
let petPressStartedAt = 0;
// 꾹 누르기 상태 초기화: 돋보기·콜아웃이 터치를 가져가 pointerup을 놓쳐도
// petPressed가 남아 자율 이동이 영원히 멈추지 않게 한다.
function resetPetPress() {
  clearTimeout(pressTimer); pressTimer = null;
  clearTimeout(pressHintTimer); pressHintTimer = null;
  activePetPointer = null; petPressed = false; petPressStartedAt = 0;
  ignoredPetPointers.clear();
  try { const sel = document.getSelection && document.getSelection(); if (sel) sel.removeAllRanges(); } catch { /* 무시 */ }
  // 멈춰 있던 자율 이동을 곧 다시 시작한다.
  if (!st.busy || hearing()) st.until = Math.min(st.until || 0, performance.now() + 600);
}
// 감시: 설정이 열리는 4초를 지나도 눌린 상태가 풀리지 않으면 강제로 풀어 다시 움직이게 한다.
// 돋보기·콜아웃이 pointerup을 가져가도 이 감시가 자율 이동 멈춤을 끝낸다.
setInterval(() => {
  if (petPressed && petPressStartedAt && performance.now() - petPressStartedAt > LONG_PRESS_MS + 800) resetPetPress();
}, 250);
// 자율 이동 감시: 돋보기·콜아웃이 놓음을 가져가면 눌린 상태뿐 아니라 끌기(carrying)·
// 바쁨(busy)·긴 휴식(until)도 남아 은리가 영원히 안 움직일 수 있다. 손가락이 없고
// 정당한 이유(듣기·고르기·설정·폴더·말풍선 선택 등)도 없으면 스스로 풀어 다시 움직인다.
const activePointers = new Map();   // pointerId -> 마지막으로 본 시각
let lastPointerAt = 0;
for (const ev of ['pointerdown', 'pointerup', 'pointercancel', 'pointermove']) {
  addEventListener(ev, (e) => {
    if (!e.isTrusted) return;   // 합성 터치는 손가락으로 세지 않는다
    const nowP = performance.now();
    if (ev === 'pointermove') {
      if (activePointers.has(e.pointerId)) { activePointers.set(e.pointerId, nowP); lastPointerAt = nowP; }
      return;
    }
    lastPointerAt = nowP;
    if (ev === 'pointerdown') activePointers.set(e.pointerId, nowP);
    else activePointers.delete(e.pointerId);
  }, true);
}
let busyStuckSince = 0;
setInterval(() => {
  if (document.hidden) return;
  const now = performance.now();
  // 돋보기·시스템 제스처가 놓음을 가져가면 pointerup이 영영 안 올 수 있다.
  // 6초 넘게 움직임이 없는 손가락은 없는 것으로 보고 자율 이동 감시를 되살린다.
  for (const [pid, seenAt] of activePointers) {
    if (now - seenAt > 6000) activePointers.delete(pid);
  }
  const noFinger = activePointers.size === 0 && now - lastPointerAt > 2500;
  if (noFinger && document.body.classList.contains('carrying')) {
    hideDragGhost(true); layoutDragging = false;
    st.busy = false; st.mode = 'rest'; st.until = Math.min(st.until || 0, now + 600);
  }
  const legitBusy = hearing() || pending || picking || learning || overlayOpen() || sensitiveFolderOpen()
    || st.jump || blockTrip || bubble.classList.contains('show')
    || document.body.classList.contains('folder-open') || document.body.classList.contains('page-open')
    || document.body.classList.contains('show-ask') || document.body.classList.contains('typing')
    || document.body.classList.contains('carrying');
  if (st.busy && !legitBusy) {
    if (!busyStuckSince) busyStuckSince = now;
    else if (now - busyStuckSince > 15000) {
      st.busy = false; st.act = null; st.mode = 'rest'; st.until = now + 600; busyStuckSince = 0;
    }
  } else busyStuckSince = 0;
  if (st.mode === 'rest' && !st.act && !st.busy && st.until - now > 10000) st.until = now + 600;
}, 500);
// 돋보기가 pointerup을 가져가도 touchend·touchcancel은 대개 온다. 마지막 손가락이 떨어지면 푼다.
for (const ev of ['touchend', 'touchcancel']) {
  addEventListener(ev, (e) => { if (!e.isTrusted) return; if (petPressed && (!e.touches || e.touches.length === 0)) resetPetPress(); }, true);   // 합성 놓음으로 꾹 누르기를 끊지 않는다
}
pet.addEventListener('lostpointercapture', (e) => { if (!e.isTrusted) return; if (petPressed) resetPetPress(); });
const ignoredPetPointers = new Set();
let petIconTapUntil = 0;   // 은리 아래 아이콘을 여는 터치와 은리 누르기가 겹치지 않게
const DOUBLE_TAP_MS = 650;   // 아이폰 클릭 간격이 늦어도 두 번 터치로 알아듣게
// 누르기 횟수 판정만 따로 둔 순수 함수 (시뮬레이션으로 검사할 수 있게)
function nextPetTap(state, now) {
  if (now < state.guardUntil) return { state, action: 'ignore' };   // 세 번째 누르기: 창도, 끊기도 없음
  if (state.count === 1 && now - state.lastAt <= DOUBLE_TAP_MS) {
    return { state: { count: 0, lastAt: 0, guardUntil: now + 900 }, action: 'listen' };
  }
  return { state: { count: 1, lastAt: now, guardUntil: 0 }, action: 'wait-single' };
}
let petTapState = { count: 0, lastAt: 0, guardUntil: 0 };
let singleTapTimer = null;
let petTapHandledAt = 0;   // pointerup 에서 이미 센 누름 — 뒤따르는 click 으로 또 세지 않게
let petGreetedAt = 0;      // "네! 말씀하세요"를 소리 내어 말한 시각 — 곧바로 오는 무음 안내가 덮지 않게
function reactPet() {
  danceUntil = 0;   // 눌렀다고 춤추지 않는다. 서서 반응만 한다
  if (pending || picking || learning) return;
  const [line] = pickOne(TOUCH);
  setFace('surprised', 900);   // 터치하면 놀람
  if (Math.random() < 0.4) say(line, { ms: 1600, speak: false });
}
// 한 번 눌렸을 때: 두 번째 탭이 오는 사이 은리가 걸어가 버리면 손가락이 빗나간다. 잠깐 그 자리에 세운다.
function holdPetStill(ms = 700) {
  placeStayUntil = Math.max(placeStayUntil, performance.now() + ms);
  if (st.busy || st.jump || blockTrip) return;
  if (st.mode === 'walk') {
    st.mode = 'rest'; st.speed = 0; st.vx = 0; st.vy = 0; st.run = false; st.gait = null;
    st.tx = st.x; st.ty = st.y;
    st.until = Math.max(st.until || 0, performance.now() + ms);
    pet.classList.remove('walking');
  }
}
// 누르기 한 번을 셉니다. 아이폰 사파리는 touchstart preventDefault 때문에 click 이 씹히므로
// click 이 아니라 손가락을 떼는 pointerup 에서 부릅니다.
function handlePetTap(x, y) {
  if (pending || picking || learning) { clearTimeout(singleTapTimer); singleTapTimer = null; petTapState = { count: 0, lastAt: 0, guardUntil: 0 }; return; }
  // 은리가 폴더·독·위젯을 가리고 있어 그걸 열려고 누른 것은 듣기 신호가 아니다.
  if (petTapCovering(x, y)) {
    pendingDirectListen = null;
    clearTimeout(singleTapTimer); singleTapTimer = null;
    petTapState = { count: 0, lastAt: 0, guardUntil: 0 };
    if (!st.busy && !pending && !picking && !learning) { placeStayUntil = 0; pickTarget(); st.mode = 'walk'; pet.classList.add('walking'); }
    return;
  }
  const r = nextPetTap(petTapState, Date.now());
  petTapState = r.state;
  if (r.action === 'ignore') return;   // 세 번 눌러도 창이 열리지 않는다
  if (r.action === 'listen') {
    clearTimeout(singleTapTimer); singleTapTimer = null;
    listenPet();   // 두 번 누르면 그 자리에서 듣는다
    return;
  }
  // 한 번 누르기: 두 번째 누르기가 오는 동안 자리를 지키고, 아니면 반응만 한다(창·듣기 없음)
  holdPetStill(DOUBLE_TAP_MS + 120);
  clearTimeout(singleTapTimer);
  singleTapTimer = setTimeout(() => {
    singleTapTimer = null; petTapState = { count: 0, lastAt: 0, guardUntil: 0 };
    if (Date.now() < petIconTapUntil) return;
    reactPet();
  }, DOUBLE_TAP_MS);
}
function listenPet() {
  danceUntil = 0; st.act = null; st.vx = 0; st.vy = 0;   // 두 번 터치는 서서 듣기만, 춤 금지
  holdPetStill(2600);
  requestView('front');
  voiceFails = 0;   // 직접 두 번 눌렀으면 지난 실패 때문에 키보드로 넘기지 않고 바로 듣는다
  wakeBlocked = false;   // 두 번 누르기는 한 번 듣기만 한다. 계속 듣기는 설정에서 이름 호출을 켠 경우에만
  if (pending || picking || learning) return;
  if (listening || cmdMode) {
    // 이미 듣는 중이면 끊지 않는다. 다만 이름 부르기를 기다리는 중(wakeRec && wakeArmed)에
    // 두 번 누르면 목소리로 대답하고 바로 명령 듣기로 들어간다(말풍선만 뜨고 안 듣던 문제).
    if (wakeRec && wakeArmed && !cmdMode) {
      micWindowFocused = true; micSuspended = false; wakeBlocked = false;
      setFace('listen', 1600);
      petGreetedAt = performance.now();
      say('네! 말씀하세요', { ms: 1600 });
      enterCmdMode(wakeLen, true);   // 방금 한 안내를 무음 '듣고 있어요'로 덮지 않는다
      return;
    }
    setFace('listen', 1200); say('듣고 있어요', { speak: false }); return;   // 이미 듣는 중이면 두 번 눌러도 끊지 않는다
  }
  if (wakeDeaf && !listening) { useKeyboardMic(); return; }
  if (!listening) { micWindowFocused = true; micSuspended = false; setFace('listen', 1600); petGreetedAt = performance.now(); listen(); say(Math.random() < 0.5 ? '네! 말씀하세요' : '네! 듣고 있어요', { ms: 1600 }); return; } // 인식기를 먼저 켜고 바로 대답한다   // 17살 목소리로 말하고, 두 번 누른 그 순간 바로 듣는다. 음성이 끝나길 기다리면 아이폰이 사용자 동작으로 보지 않아 안 들을 수 있고, 자기 목소리는 talkMuteUntil이 막는다
  listen();
}
pet.addEventListener('pointerdown', (e) => {
  if (!e.isTrusted) return;   // 합성 터치는 손가락이 아니다. 두 번 눌러 듣기·4초 설정을 만들지 않는다
  e.preventDefault();
  if (e.button && e.button !== 0) return;
  if (activePetPointer !== null && e.pointerId !== activePetPointer) { ignoredPetPointers.add(e.pointerId); return; }   // 두 번째 손가락이 꾹 누르기를 깨지 않게
  activePetPointer = e.pointerId; pressMoved = false; pressHeldLong = false; petPressed = true; petPressStartedAt = performance.now();
  try { pet.setPointerCapture(e.pointerId); } catch { /* 캡처가 안 돼도 창 전체에서 놓음을 받는다 */ }
  try { const sel = document.getSelection && document.getSelection(); if (sel) sel.removeAllRanges(); } catch { /* 무시 */ }
  clearTimeout(pressTimer); clearTimeout(pressHintTimer);
  pressFired = false;
  const x0 = e.clientX, y0 = e.clientY;
  // 꾹 누르는 중이라는 표시만 먼저 주고, 설정은 4초를 채웠을 때만 연다.
  pressHintTimer = setTimeout(() => { setFace('happy', 900); if (navigator.vibrate) navigator.vibrate(8); }, 650);
  pressTimer = setTimeout(() => {
    if (document.hidden) { resetPetPress(); return; }   // 숨은 상태에서는 설정을 열지 않는다
    pressFired = true;
    resetPetPress();   // 설정이 열리면 눌린 상태를 풀어 자율 이동이 멈춘 채 남지 않게 한다(클릭 무시는 pressFired가 맡는다)
    clearTimeout(singleTapTimer); singleTapTimer = null;
    petTapState = { count: 0, lastAt: 0, guardUntil: Date.now() + 900 };
    if (navigator.vibrate) navigator.vibrate(18);
    setFace('happy', 1200);
    openSettings();
  }, LONG_PRESS_MS);
  const stop = (ev) => {
    if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동·놓음으로 꾹 누르기·두 번 누르기를 완성하거나 끊지 않는다
    if (ev && ev.pointerId !== undefined && activePetPointer !== null && ev.pointerId !== activePetPointer) return;
    if (ev && ev.type === 'pointermove' && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 14) return;
    if (ev && ev.type === 'pointermove') pressMoved = true;
    if (ev && ev.type !== 'pointermove') {
      // 600ms 이상 꾹 눌렀다 놓은 것은 한 번 누르기가 아니다(두 번 누르기 판정도 오염시키지 않는다).
      if (petPressStartedAt && performance.now() - petPressStartedAt > 600) pressHeldLong = true;
      // 손가락을 떼는 순간에 누르기를 셉니다(click 은 아이폰에서 씹히거나 한 번만 옵니다).
      if (ev.type === 'pointerup' && !pressMoved && !pressFired && !pressHeldLong
          && Date.now() >= suppressPetClickUntil) {
        petTapHandledAt = performance.now();
        handlePetTap(ev.clientX, ev.clientY);
      }
      activePetPointer = null; petPressed = false; petPressStartedAt = 0;
    }
    clearTimeout(pressTimer); clearTimeout(pressHintTimer);
    pet.removeEventListener('pointermove', stop);
    removeEventListener('pointerup', stop, true);
    removeEventListener('pointercancel', stop, true);
  };
  pet.addEventListener('pointermove', stop);
  // 손가락이 은리 밖에서 떨어지거나 돋보기가 터치를 가져가도 놓음을 놓치지 않게 창 전체에서 받는다.
  addEventListener('pointerup', stop, true);
  addEventListener('pointercancel', stop, true);
});
pet.addEventListener('click', (e) => {
  if (!e.isTrusted) return;   // 합성 클릭으로 두 번 누르기 듣기를 만들지 않는다
  if (performance.now() - petTapHandledAt < 900) { e.preventDefault(); return; }   // pointerup 에서 이미 셌다(중복 방지)
  if (e.pointerId !== undefined && ignoredPetPointers.delete(e.pointerId)) { e.preventDefault(); return; }
  if (pressMoved) { pressMoved = false; e.preventDefault(); return; }   // 끌고 간 뒤 놓은 것은 누르기로 치지 않는다
  if (Date.now() < suppressPetClickUntil) { e.preventDefault(); return; }   // 아이콘 터치 뒤 따라오는 클릭은 무시
  if (pressFired) { pressFired = false; e.preventDefault(); return; }   // 꾹 누른 뒤 따라오는 클릭은 무시
  if (pressHeldLong) { pressHeldLong = false; clearTimeout(singleTapTimer); singleTapTimer = null; petTapState = { count: 0, lastAt: 0, guardUntil: 0 }; e.preventDefault(); return; }   // 길게 눌렀다 놓은 것은 누르기로 세지 않는다
  e.preventDefault();
  // 누르기 판정은 pointerup(handlePetTap)에서 이미 했습니다. 여기서는 다시 세지 않습니다.
});
// 아이폰 길게 누르기 메뉴(이미지 저장·공유·링크 미리보기)를 막음
for (const ev of ['contextmenu', 'dragstart']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
// 아이폰 텍스트 선택 돋보기·콜아웃 막기: 은리를 꾹 눌러도 글자 선택이 시작되지 않게 한다.
// 입력칸 안에서는 글자 선택을 그대로 둔다.
document.addEventListener('selectstart', (e) => {
  if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault();
}, { passive: false });
for (const ev of ['touchstart', 'touchmove']) {
  pet.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  // 말풍선 글자를 꾹 눌러도 선택 돋보기가 뜨지 않게 한다. 버튼·입력칸 누르기는 그대로 둔다.
  bubble.addEventListener(ev, (e) => {
    if (!(e.target.closest && e.target.closest('button, input, textarea'))) e.preventDefault();
  }, { passive: false });
}
// 무대 빈 곳·위쪽 이름 글자를 꾹 눌러도 텍스트 선택 돋보기가 뜨지 않게 한다.
// 버튼·입력칸·폴더·옆 화면은 클릭과 스크롤이 필요해 제외한다(그쪽은 CSS 선택 금지로 막는다).
for (const ev of ['touchstart', 'touchmove']) {
  document.addEventListener(ev, (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('input, textarea, select, button, a, label, [contenteditable], #settings, #onboarding, #folder-overlay, #page-overlay, #ask')) return;
    if (t.closest('#stage, #shot, .top, #bubble')) e.preventDefault();
  }, { passive: false });
}
document.addEventListener('selectionchange', () => {
  try {
    const sel = document.getSelection && document.getSelection();
    const anchor = sel && sel.anchorNode;
    const el = anchor && (anchor.nodeType === 1 ? anchor : anchor.parentElement);
    const inField = el && el.closest && el.closest('input, textarea');
    if (sel && sel.rangeCount && !inField) sel.removeAllRanges();   // 입력칸 밖 선택은 돋보기로 이어지지 않게 지운다
  } catch { /* 무시 */ }
});
if (guidePill) guidePill.addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  e.preventDefault(); e.stopPropagation();
  danceUntil = 0; holdPetStill(2600); setFace('listen', 1600);
  openAsk();   // 알약을 누르면 작은 입력창이 열린다. 전송·닫기 뒤에는 사라진다
});
micBtn.addEventListener('click', (e) => { if (!e.isTrusted) return; wakeBlocked = false; closeKeyboard(); listen(); });   // 버튼도 한 번 듣기만, 계속 듣기 무장 없음
let askComposing = false;
input.addEventListener('compositionstart', () => { askComposing = true; });
input.addEventListener('compositionend', () => { askComposing = false; });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (askComposing || e.isComposing) return; // 한글 조합 중에는 글자를 지우거나 보내지 않는다
  if (!e.isTrusted) return;   // 합성 제출은 사용자 명령이 아니다
  primeSpeech();
  const t = input.value.trim();
  input.value = '';
  closeKeyboard();
  if (!t) return;
  handle(t);
});

// ---------- 설정 ----------
const keyInput = $('#key');
function openSettings(part) {
  disturbBlocks({ descend: false });
  pauseVoiceForOverlay();
  closeKeyboard();
  keyInput.value = store.key ? '••••••••' : '';   // 키 일부도 화면에 다시 보여 주지 않는다
  $('#voice').checked = store.voice;
  $('#wake').checked = wakeArmed;   // 켜짐 표시는 이번 실행에서 직접 켠 상태만. 예전 설정이 남아 있어도 자동으로 듣지 않는다
  $('#shortcut').checked = store.shortcut;
  $('#pet-name').value = petName();
  $('#birth').value = store.birth;
  renderCharacter();
  renderHabitList();
  sheet.classList.add('open');
  document.body.classList.add('settings-open');
  renderMemList();
  if (part) setTimeout(() => { const el = document.getElementById(part); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 120);
}
async function copyText(url, stateEl) {
  try { await navigator.clipboard.writeText(url); stateEl.textContent = '복사했어요'; }
  catch { stateEl.textContent = url; }
}
$('#siri-copy').addEventListener('click', (e) => { if (!e.isTrusted) return; copyText(location.origin + location.pathname + '?cmd=', $('#siri-state')); });
const siriKakaoBtn = $('#siri-kakao-copy');
if (siriKakaoBtn) siriKakaoBtn.addEventListener('click', (e) => { if (!e.isTrusted) return; copyText(location.origin + location.pathname + '?cmd=' + encodeURIComponent('카카오톡 열어줘'), $('#siri-kakao-state')); });
function closeSettings() {
  if (diagRunning) {   // 점검 중 설정을 닫으면 점검 마이크·인식기를 그 자리에서 끈다
    stopAllMic();
    diagRunning = false;
    const btn = $('#diag-run'); if (btn) btn.disabled = false;
  }
  sheet.classList.remove('open');
  document.body.classList.remove('settings-open');
  resetPetPress();   // 꾹 눌러 열었던 손가락 상태가 남아 이동이 멈추지 않게
  resumeVoiceAfterOverlay();
  if (daepaTimer && daepaTimer.pending && Date.now() >= daepaTimer.endAt) fireDaepaTimer();   // 설정 때문에 밀린 타이머는 닫으면 바로 알린다
  tryPendingDirectListen();
}
$('#close-settings').addEventListener('click', (e) => { if (!e.isTrusted) return; closeSettings(); });   // 합성 클릭으로 설정을 닫아 마이크를 되살리지 않는다
sheet.addEventListener('click', (e) => { if (!e.isTrusted) return; if (e.target === sheet) closeSettings(); });
$('#mem-clear').addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 기억을 모두 지우지 않는다
  const n = store.mem.length;
  if (!n) { $('#mem-state').textContent = '지울 기억이 없어요'; return; }
  if (!confirm(`기억 ${n}개를 모두 지울까요?`)) return;
  memDrop(() => true);
  renderMemList();
  $('#mem-state').textContent = '모두 지웠어요';
});
$('#save-key').addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 키를 저장하지 않는다
  const v = keyInput.value.trim();
  if (v && !v.startsWith('••')) store.key = v;
  keyInput.value = store.key ? '••••••••' : '';
  $('#key-state').textContent = store.key ? '저장됨 (이 폰에만)' : '';
});
$('#clear-key').addEventListener('click', (e) => { if (!e.isTrusted) return; store.key = ''; keyInput.value = ''; $('#key-state').textContent = '지웠어요'; });
$('#voice').addEventListener('change', (e) => {
  if (!e.isTrusted || !consumeSwitchGesture('voice')) { e.target.checked = store.voice; return; }   // 합성 변경·이름표 합성 클릭으로 목소리 설정을 바꾸지 않는다
  store.voice = e.target.checked;
  if (!e.target.checked) {   // 목소리를 끄면 말하던 것도 바로 멈춘다
    talkSeq += 1; stopProducedVoice();
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch { /* 무시 */ } }
  }
});
const switchIdOf = (target) => {
  if (!target || !target.closest) return '';
  if (['wake', 'voice', 'shortcut'].includes(target.id)) return target.id;
  const lab = target.closest('label');
  const inp = lab ? lab.querySelector('input') : null;
  return inp && ['wake', 'voice', 'shortcut'].includes(inp.id) ? inp.id : '';
};
for (const evName of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(evName, (e) => {
  if (!e.isTrusted) return;
  // 키보드로는 스위치를 실제로 토글하는 스페이스 키만 동작으로 센다.
  // 탭·화살표 같은 다른 키를 누른 직후 합성 클릭이 와도 켜지지 않게 한다.
  if (evName === 'keydown' && e.key !== ' ') { clearSwitchGesture(); return; }   // 스페이스를 누른 채 탭 등으로 초점을 옮기면 동작 기록을 버린다
  lastTrustedGestureAt = Date.now();
  // 어느 스위치 위에서 있었던 동작인지 함께 적는다. 다른 곳을 누른 직후 이름표 합성 클릭이 와도 켜지지 않게 한다.
  lastTrustedGestureFor = switchIdOf(e.target);
  const pt = e.touches && e.touches[0] ? e.touches[0] : e;
  lastTrustedGestureX = typeof pt.clientX === 'number' ? pt.clientX : null;
  lastTrustedGestureY = typeof pt.clientY === 'number' ? pt.clientY : null;
}, { capture: true, passive: true });
// 스위치 위에서 손가락을 움직여 설정 화면을 스크롤하다 같은 자리에서 놓으면,
// 클릭이 따라와 이름 호출이 켜질 수 있다. 12px 넘게 움직이면 누르기가 아니라 스크롤로 본다.
for (const evName of ['pointermove', 'touchmove']) document.addEventListener(evName, (e) => {
  if (!e.isTrusted || !lastTrustedGestureFor || lastTrustedGestureX === null) return;
  const pt = e.touches && e.touches[0] ? e.touches[0] : e;
  if (typeof pt.clientX !== 'number') return;
  if (Math.hypot(pt.clientX - lastTrustedGestureX, pt.clientY - lastTrustedGestureY) > 12) clearSwitchGesture();
}, { capture: true, passive: true });
// 눌렀다 취소하거나(스크롤·시스템 제스처) 스위치 밖에서 놓으면 동작 기록을 버린다.
// 남겨 두면 취소한 직후 1.5초 안에 온 합성 클릭이 그 기록으로 스위치를 켤 수 있다.
for (const evName of ['pointercancel', 'touchcancel']) document.addEventListener(evName, (e) => {
  if (!e.isTrusted) return;
  clearSwitchGesture();
}, { capture: true, passive: true });
document.addEventListener('pointerup', (e) => {
  if (!e.isTrusted || !lastTrustedGestureFor) return;
  // 터치는 암시적 포인터 캡처 때문에 밖에서 놓아도 target이 스위치로 남는다.
  // 놓은 좌표가 스위치 이름표 밖이면 취소한 것으로 보고 동작 기록을 버린다.
  const inp = document.getElementById(lastTrustedGestureFor);
  const lab = inp ? inp.closest('label') : null;
  const rect = (lab || inp) ? (lab || inp).getBoundingClientRect() : null;
  const outside = rect && (e.clientX < rect.left - 8 || e.clientX > rect.right + 8 || e.clientY < rect.top - 8 || e.clientY > rect.bottom + 8);
  if (switchIdOf(e.target) !== lastTrustedGestureFor || outside) clearSwitchGesture();
}, { capture: true, passive: true });
document.addEventListener('touchend', (e) => {
  if (!e.isTrusted || !lastTrustedGestureFor) return;
  const t = e.changedTouches && e.changedTouches[0];
  const inp = document.getElementById(lastTrustedGestureFor);
  const lab = inp ? inp.closest('label') : null;
  const rect = (lab || inp) ? (lab || inp).getBoundingClientRect() : null;
  if (t && rect && (t.clientX < rect.left - 8 || t.clientX > rect.right + 8 || t.clientY < rect.top - 8 || t.clientY > rect.bottom + 8)) clearSwitchGesture();
}, { capture: true, passive: true });
document.addEventListener('keyup', (e) => {
  if (!e.isTrusted || e.key !== ' ') return;
  if (lastTrustedGestureFor && switchIdOf(e.target) !== lastTrustedGestureFor) clearSwitchGesture();   // 스페이스를 다른 곳에서 놓으면 취소다
}, { capture: true, passive: true });
// 휠·키보드 스크롤은 pointermove·pointercancel 없이 화면만 움직인다. 스위치를 누른
// 기록이 남은 채 스크롤한 뒤 합성 클릭이 오면 그 기록으로 이름 호출이 켜질 수 있어,
// 스크롤이 보이면 동작 기록을 버린다. 누른 직후 초점 이동으로 생긴 작은 스크롤은
// 실제 누르기를 막지 않게 120ms 안의 스크롤은 제외한다.
addEventListener('wheel', () => { if (lastTrustedGestureFor) clearSwitchGesture(); }, { capture: true, passive: true });
document.addEventListener('scroll', () => {
  if (lastTrustedGestureFor && Date.now() - lastTrustedGestureAt > 120) clearSwitchGesture();
}, { capture: true, passive: true });
document.addEventListener('mouseleave', () => { if (lastTrustedGestureFor) clearSwitchGesture(); });
// 스위치 변경은 그 스위치 위 최근 실제 동작이 있을 때만 받고, 기록은 한 번만 쓴다.
function consumeSwitchGesture(id) {
  const ok = Date.now() - lastTrustedGestureAt <= 1500 && lastTrustedGestureFor === id;
  clearSwitchGesture();
  return ok;
}
$('#wake').addEventListener('change', (e) => {
  // 이름표(label) 합성 클릭이 만든 change는 trusted로 보일 수 있어, 켜기는 이 스위치 위 최근 실제 손가락·키 동작이 있을 때만 받는다.
  // 실제 동작 기록은 한 번만 쓴다. 남겨 두면 스위치를 끈 직후 1.5초 안에 온 합성 클릭이
  // 그 기록을 재사용해 이름 호출을 다시 켤 수 있다.
  if (!e.isTrusted || (e.target.checked && !consumeSwitchGesture('wake'))) { e.target.checked = wakeArmed; return; }   // 합성 변경으로 이름 호출을 무장하지 않는다. 직접 켠 경우만 듣는다
  if (!e.target.checked) consumeSwitchGesture('wake');   // 끈 동작 기록도 남기지 않는다
  if (e.target.checked && sensitiveFolderOpen()) {   // 금융 폴더에서는 이름 호출을 켜지 않는다
    e.target.checked = false; wakeArmed = false; store.wake = false; stopAllMic(); setWakeState(); return;
  }
  store.wake = e.target.checked;
  if (!e.target.checked) { wakeArmed = false; stopAllMic(); setWakeState(); }   // 이름 호출을 끄면 인식기·스트림·재시작 타이머까지 모두 멈춘다
  else { wakeArmed = true; wakeBlocked = false; wakeDeaf = false; wakeRuns = 0; wakeHeard = false; wakeSilentRuns = 0; scheduleWake(0); }
});
$('#shortcut').addEventListener('change', (e) => { if (!e.isTrusted || !consumeSwitchGesture('shortcut')) { e.target.checked = store.shortcut; return; } store.shortcut = e.target.checked; });
// 마이크 완전 끄기: 이름 호출 설정을 끄고 인식기·스트림·재시작 타이머를 모두 멈춘다.
$('#mic-off').addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 설정을 바꾸지 않는다(끄기는 말로도 된다)
  store.wake = false;
  wakeArmed = false;
  $('#wake').checked = false;
  stopAllMic();
  setWakeState();
  $('#mic-off-state').textContent = '마이크를 껐어요. 다시 쓰려면 위 이름 호출을 켜 주세요.';
});

// ---------- v24 설정: 캐릭터 이름·배정·습관·초대 ----------
function characterOf(id) { return CHARACTERS.find((c) => c.id === id) || null; }
function renderCharacter() {
  const saved = store.character;
  const ch = saved ? characterOf(saved.id) : null;
  const card = $('#character-card'), line = $('#character-line'), trait = $('#character-trait');
  const changeBtn = $('#change-character'), state = $('#character-state');
  if (!card) return;
  if (!ch) {
    card.hidden = true;
    changeBtn.disabled = true;
    changeBtn.textContent = '캐릭터 바꾸기';
    state.textContent = '';
    document.documentElement.style.removeProperty('--coral');
    return;
  }
  card.hidden = false;
  card.style.borderLeftColor = ch.color;
  line.textContent = `${petName()} · ${ch.name}`;
  trait.textContent = `${ch.trait}이에요. 재미로 보는 성향 표현이에요.`;
  document.documentElement.style.setProperty('--coral', ch.color);
  if (saved.freeChangeUsed) {
    changeBtn.disabled = true;
    changeBtn.textContent = '다음 변경은 결제 예정이에요';
    state.textContent = '무료 변경을 썼어요. 결제 연결은 아직 하지 않았어요.';
  } else {
    changeBtn.disabled = false;
    changeBtn.textContent = '캐릭터 바꾸기 (무료 1회)';
    state.textContent = '';
  }
}
$('#save-pet-name').addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 이름을 바꾸지 않는다
  const v = $('#pet-name').value.trim().slice(0, 12);
  if (/^(시리|지니|빅스비|클로바|알렉사|siri|bixby|clova)(야|아)?$/i.test(v.replace(/\s/g, ''))) {
    $('#pet-name-state').textContent = '음성 AI 이름으로는 지을 수 없어요. 다른 이름을 골라 주세요.';
    return;
  }
  store.petName = v || '';
  $('#pet-name').value = petName();
  applyPetName();
  renderCharacter();
  $('#pet-name-state').textContent = `"${petCall()}" 하고 부르면 대답해요`;
});
$('#assign-character').addEventListener('click', (e) => { if (!e.isTrusted) return;
  const birth = $('#birth').value;
  const ch = assignCharacter(birth);
  if (!ch) { $('#character-state').textContent = '생년월일을 골라 주세요'; return; }
  store.birth = birth;
  store.character = { id: ch.id, freeChangeUsed: false };
  renderCharacter();
  $('#character-state').textContent = '배정했어요. 생년월일은 이 기기 안에만 저장했어요.';
  setFace('happy', 2000);
});
$('#change-character').addEventListener('click', (e) => { if (!e.isTrusted) return;
  const saved = store.character;
  if (!saved || saved.freeChangeUsed) return;
  const next = nextCharacter(saved.id);
  store.character = { id: next.id, freeChangeUsed: true };
  renderCharacter();
  $('#character-state').textContent = '무료 변경으로 바꿨어요.';
  setFace('happy', 2000);
});
$('#clear-birth').addEventListener('click', (e) => { if (!e.isTrusted) return;
  store.birth = '';
  $('#birth').value = '';
  $('#character-state').textContent = '생년월일을 지웠어요.';
});
function renderHabitList() {
  const ul = $('#habit-list');
  if (!ul) return;
  ul.innerHTML = '';
  const apps = topHabit('apps'), phrases = topHabit('phrases');
  if (!apps.length && !phrases.length) {
    const li = document.createElement('li');
    li.className = 'mem-empty';
    li.textContent = '아직 기억한 습관이 없어요';
    ul.appendChild(li);
    return;
  }
  const addLine = (label, entries) => {
    if (!entries.length) return;
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = `${label}: ` + entries.filter(([k]) => !isSensitiveText(k)).map(([k, n]) => `${k} (${n}번)`).join(', ');
    li.appendChild(span);
    ul.appendChild(li);
  };
  addLine('자주 쓰는 앱', apps);
  addLine('자주 말하는 말', phrases);
}
$('#habit-clear').addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 습관·목록을 지우지 않는다
  store.habit = { apps: {}, phrases: {} };
  safeRemove('dongchimi.habits'); safeRemove('dongchimi.today'); safeRemove('dongchimi.shopping'); safeRemove('dongchimi.todo');
  renderHabitList();
  $('#habit-state').textContent = '습관 기억을 지웠어요';
});
$('#invite-copy').addEventListener('click', async (e) => { if (!e.isTrusted) return;
  const code = Math.random().toString(36).slice(2, 8);
  const url = `${location.origin}${location.pathname}?visit=${code}&from=${encodeURIComponent(petName())}`;
  try {
    await navigator.clipboard.writeText(url);
    $('#invite-state').textContent = '초대 링크를 복사했어요';
  } catch {
    $('#invite-state').textContent = url;
  }
});

// ---------- 홈 화면 사진 바탕 (투명처럼 보이기) ----------
function screenMode() { return document.body.classList.contains('screen-mode'); }

function applyScreenMode() {
  invalidateLayoutCache();
  const shot = store.shot;
  // 기기 틀을 켜면 사진 바탕보다 틀을 먼저 보여 준다(사진 기억은 지우지 않는다).
  document.body.classList.toggle('screen-mode', !!shot && !deviceMode);
  fitShot();
  $('#shot').style.backgroundImage = shot && !deviceMode ? `url("${shot}")` : '';
  // 사진 모드·기기 틀에서는 몽글이를 아이콘 크기에 맞게 작게.
  // 크기가 바뀌어도 발 가운데 자리가 그대로라 위치가 튀지 않는다.
  const feetX = st.x + W / 2, feetY = st.y + H;
  [W, H] = (shot || deviceMode) ? [65, 109] : [72, 120];   // 앱 아이콘보다 조금 큰 크기
  pet.style.width = W + 'px'; pet.style.height = H + 'px';
  st.x = feetX - W / 2; st.y = feetY - H;
  const reachNow = reachableRange();
  // 크기·바탕이 바뀔 때 위·옆으로 한 번에 튀지 않게, 아래 잘림만 바로 막고
  // 나머지는 tick의 벽 클램프가 빠르게 미끄러져 들어오게 둔다.
  if (st.y > reachNow.maxY) st.y = reachNow.maxY;
  $('#shot-state').textContent = shot ? '사진 바탕 사용 중' : '';
  renderFolderThumbs();
}

// 사진을 폰 화면 전체 크기에 맞춤: 웹앱 화면이 홈 막대 자리를 빼고 계산돼도 독까지 다 보이게
function fitShot() {
  const el = $('#shot');
  const full = Math.abs(screen.width - innerWidth) < 2 ? Math.max(innerHeight, screen.height) : innerHeight;
  el.style.height = full + 'px';
  // 아이폰 홈 화면 웹앱은 화면 높이를 상태 표시줄 높이만큼 짧게 잡아 맨 아래(독)가 검게 잘림
  // → 문서 높이를 화면 전체로 늘려 아래까지 그리게 함
  const root = document.documentElement;
  if (screenMode() && full > innerHeight + 2) { root.style.minHeight = full + 'px'; document.body.style.minHeight = full + 'px'; }
  else { root.style.minHeight = ''; document.body.style.minHeight = ''; }
}
addEventListener('resize', fitShot);

// ---------- 기기 틀: 삼성 폰·패드·노트북처럼 보이는 테스트 화면 ----------
// 실제 기기가 없을 때 아이폰 화면 안에서 은리가 그 화면 위를 다니는 모습을 본다.
// 틀 안 아이콘은 테스트용 그림이라 실제 앱을 열지 않고, 은리가 가서 톡 누르는 모습만 보여 준다.
let deviceMode = '';
const DEVICE_APPS = [
  ['전화', '전', '#3f7d5a'], ['메시지', '메', '#5b8a72'], ['카메라', '카', '#4a5568'], ['사진', '사', '#b7794c'],
  ['시계', '시', '#374151'], ['캘린더', '캘', '#a85751'], ['메모', '메', '#c2a15c'], ['지도', '지', '#5f7f5a'],
  ['음악', '음', '#8a5a6b'], ['날씨', '날', '#5b7a99'], ['파일', '파', '#7a6a53'], ['설정', '설', '#6b7280'],
  ['브라우저', '브', '#4f6f8f'], ['계산기', '계', '#555f6b'], ['동치미', '동', '#ee8a72'], ['노트', '노', '#7d8a5a'],
  ['책', '책', '#6b5b7a'], ['건강', '건', '#5a7d6a'], ['번역', '번', '#4f7a8f'], ['사전', '사', '#7a6a4f'],
  ['뉴스', '뉴', '#5b6b8a'], ['쇼핑', '쇼', '#8a6b5b'], ['음식', '음', '#a85751'], ['여행', '여', '#5f7f5a'],
  ['운동', '운', '#6a7d4f'], ['그림', '그', '#8a5a6b'], ['문서', '문', '#4a5568'], ['발표', '발', '#7d5a7a'],
];
const DEVICE_DOCK = ['전화', '메시지', '브라우저', '카메라', '음악', '사진', '설정'];
function deviceAppTile([name, glyph, color]) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'device-app'; b.dataset.appName = name;
  b.setAttribute('aria-label', name);
  b.innerHTML = `<span class="device-app-icon" style="background:${color}">${glyph}</span><span class="device-app-name">${name}</span>`;
  return b;
}
function renderDeviceFrame() {
  const el = $('#device-frame');
  if (!el) return;
  if (!deviceMode || !DEVICE_FRAMES[deviceMode]) { el.hidden = true; el.innerHTML = ''; return; }
  const f = DEVICE_FRAMES[deviceMode];
  const rect = deviceFrameRectNow();
  if (!rect) { el.hidden = true; return; }
  const sbF = stageBox();
  el.hidden = false;
  el.className = 'device-frame device-' + deviceMode;
  el.style.left = (rect.x - sbF.left) + 'px'; el.style.top = (rect.y - sbF.top) + 'px';
  el.style.width = rect.w + 'px'; el.style.height = rect.h + 'px';
  el.style.borderRadius = f.radius + 'px';
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');
  const dateLine = `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일`;
  const gridApps = DEVICE_APPS.slice(0, f.cols * Math.min(f.rows, 4));
  el.innerHTML = `
    <div class="device-status"><span>${hh}:${mm}</span><span class="device-status-right">${deviceMode === 'laptop' ? '동치미 테스트' : '▂▄▆ ▭'}</span></div>
    ${deviceMode === 'laptop'
      ? '<div class="device-windowbar"><span class="device-dot"></span><span class="device-dot"></span><span class="device-dot"></span><span class="device-window-title">동치미</span></div>'
      : `<div class="device-widget"><div class="device-clock">${hh}:${mm}</div><div class="device-date">${dateLine}</div></div>
         <div class="device-search">검색</div>`}
    <div class="device-grid" style="grid-template-columns:repeat(${f.cols},1fr)"></div>
    <div class="device-dock"></div>
    <div class="device-homebar"></div>`;
  const grid = el.querySelector('.device-grid');
  gridApps.forEach((a) => grid.appendChild(deviceAppTile(a)));
  const dock = el.querySelector('.device-dock');
  DEVICE_DOCK.slice(0, f.dock).forEach((name) => {
    const app = DEVICE_APPS.find((a) => a[0] === name);
    if (app) dock.appendChild(deviceAppTile(app));
  });
}
function setDeviceFrame(mode, { announce = true } = {}) {
  deviceMode = DEVICE_FRAMES[mode] ? mode : '';
  document.body.classList.toggle('device-frame-on', !!deviceMode);
  document.body.dataset.deviceFrame = deviceMode;
  safeSet('dongchimi.deviceFrame', deviceMode);
  disturbBlocks({ descend: false });
  renderDeviceFrame();
  applyScreenMode();
  const a = area();
  st.tx = clamp(st.x, a.minX, a.maxX); st.ty = clamp(st.y, a.minY, a.maxY);
  if (Math.hypot(st.tx - st.x, st.ty - st.y) > 6) { st.mode = 'walk'; pet.classList.add('walking'); }
  else { st.mode = 'rest'; st.until = performance.now() + 900; }
  const state = $('#device-frame-state');
  if (state) state.textContent = deviceMode ? `${DEVICE_FRAMES[deviceMode].label} 화면으로 보는 중` : '';
  document.querySelectorAll('[data-device-frame]').forEach((b) => {
    b.classList.toggle('primary', b.dataset.deviceFrame === deviceMode);
  });
  if (announce) {
    setFace('happy', 1800);
    say(deviceMode
      ? `${DEVICE_FRAMES[deviceMode].label} 화면처럼 보여 드릴게요. 이 안에서 다녀 볼게요.`
      : '기기 화면을 껐어요.', { ms: 3200, speak: false });
  }
}
addEventListener('resize', () => { if (deviceMode) renderDeviceFrame(); });
setInterval(() => {
  if (!deviceMode || document.hidden) return;
  const now = new Date();
  const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  document.querySelectorAll('#device-frame .device-status span:first-child, #device-frame .device-clock')
    .forEach((el) => { if (el.textContent !== t) el.textContent = t; });
  const dateLine = `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일`;
  document.querySelectorAll('#device-frame .device-date')
    .forEach((el) => { if (el.textContent !== dateLine) el.textContent = dateLine; });
}, 30000);

let safeTopCache = null;
function safeTop() {
  if (safeTopCache !== null) return safeTopCache;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;padding-top:env(safe-area-inset-top);visibility:hidden';
  document.body.appendChild(probe);
  safeTopCache = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return safeTopCache;
}
addEventListener('resize', () => { safeTopCache = null; });
addEventListener('orientationchange', () => { safeTopCache = null; });
// 화면을 돌리거나 크기가 바뀌면 옛 목표가 화면 밖에 남아 제자리에서 걷지 않게 한다.
function refitToScreen() {
  disturbBlocks();
  safeTopCache = null;
  const a = area();
  st.tx = clamp(st.tx, a.minX, Math.max(a.minX, a.maxX));
  st.ty = clamp(st.ty, a.minY, Math.max(a.minY, a.maxY));
  updateKeyboardInset();   // 위치는 tick의 부드러운 클램프가 범위 안으로 미끄러져 넣는다
  if (document.body.classList.contains('folder-open')) placePetBelowFolder();
  if (bubble.classList.contains('show')) placeBubble();
}
addEventListener('resize', refitToScreen);
addEventListener('orientationchange', () => setTimeout(refitToScreen, 120));

// 캡처 사진 불러오기: 맨 위 시간·배터리 줄은 바로 아래 색으로 덮어 지움
async function importShot(file) {
  let img = null;
  try { img = await createImageBitmap(file); } catch { img = null; }
  if (!img) {
    const url = URL.createObjectURL(file);
    try {
      img = await new Promise((ok, no) => {
        const el = new Image();
        el.onload = () => ok(el);
        el.onerror = no;
        el.src = url;
      });
      img.width = img.naturalWidth; img.height = img.naturalHeight;
    } finally { URL.revokeObjectURL(url); }
  }
  if (!img.width || !img.height) return false;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  // 맨 위 옛 시간·배터리 줄은 검게 지움 → 실제 시간·배터리가 검은 바탕 위에 보임
  const cut = Math.round((safeTop() + 6) * (img.height / shotH()));
  if (cut > 0 && cut < img.height) { g.fillStyle = '#000'; g.fillRect(0, 0, img.width, cut); }
  if (img.close) img.close();
  // 빨간 알림 숫자는 사진 자체에서 지운다. 이름은 글자 읽기가 끝난 뒤에 지운다.
  try { cleanShotCanvas(c, { labels: false, vacated: [] }); } catch { /* 지우기가 안 돼도 사진은 쓴다 */ }
  shotCanvas = c; shotCanvasFor = '';
  safeSet('dongchimi.vacatedCells', '[]');
  safeRemove('dongchimi.shotCleanV50');
  for (const q of [0.82, 0.65, 0.5]) {
    const data = c.toDataURL('image/jpeg', q);
    store.shot = data;
    if (store.shot === data) { shotCanvasFor = data; return true; }   // 저장 공간이 부족하면 더 압축해서 다시 저장한다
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

// 받침에 따라 조사 고르기: josa('배민', '이라고', '라고') → '배민이라고'
function josa(word, withFinal, noFinal) {
  const c = word.charCodeAt(word.length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[0-9lmnr]$/i.test(word);
  return word + (has ? withFinal : noFinal);
}

// ---------- 아이콘 배우기 ----------
// 홈 화면 캡처를 고르면: 보이는 아이콘 이름을 읽어 하나씩 "이건 ○○ 맞죠? 눌러 주세요" (처음 한 번만)
// 이름이 없는 아이콘(아래 독 등)은 이름을 물어봄. 기억한 아이콘은 사진을 바꿔도 그림으로 다시 찾음
const ring = document.createElement('div');
ring.className = 'focus-ring';
document.body.appendChild(ring);
function showRing(pt, r = 32) {
  if (!pt) { ring.classList.remove('show'); return; }
  const s = Math.round(2 * r + 12);
  ring.style.width = ring.style.height = s + 'px';
  ring.style.margin = `${-s / 2}px 0 0 ${-s / 2}px`;
  ring.style.borderRadius = Math.round(s * 0.28) + 'px';
  ring.style.left = pt.x + 'px'; ring.style.top = pt.y + 'px';
  ring.classList.add('show');
}

function saveIcon(icons, name, pt, r = 34) {
  const key = normName(name);
  if (!key) return;
  // 한 번 기억한 앱은 지우지 않는다. 같은 자리에 다른 이름이 있어도 둘 다 기억한다.
  const before = icons[key] || {};
  icons[key] = { ...before, name, x: pt.x / innerWidth, y: pt.y / shotH(), r, away: false, tpl: grabTpl(pt.x, pt.y) || before.tpl || null };
}
// 누른 곳에서 가장 가까운 아이콘 자리 (사진에서 찾은 자리). 없으면 누른 곳 그대로
function snapSlot(x, y) {
  let best = null, bd = Infinity;
  for (const sl of store.slots) {
    const d = Math.hypot(sl.x * innerWidth - x, sl.y * shotH() - y);
    const hitR = isMiniSlot(sl) ? 12 : Math.max((sl.r || 34) * 1.15, 34);
    if (d < bd && d < hitR) { bd = d; best = sl; }
  }
  return best ? { x: best.x * innerWidth, y: best.y * shotH(), r: best.r || 34 } : { x, y, r: 34 };
}

let picking = null;   // { items, i, icons, mode: 'tap' | 'name' | 'manual', count }
async function startPicking({ all = false, auto = false } = {}) {
  closeSettings();
  if (!screenMode()) { say('먼저 설정에서 홈 화면 사진을 골라 주세요', { ms: 3500 }); return; }
  clearPending(); cancelLearn();
  st.busy = true;
  pet.classList.remove('walking');
  await loadShotPix();
  // 처음부터 다시 읽어도 앱 기억은 지우지 않는다
  const icons = { ...store.icons };
  // 기억한 아이콘 그림으로 새 사진에서 자리 다시 찾기. 못 찾아도 기억은 그대로 둔다.
  if (shotPix) {
    for (const k of Object.keys(icons)) {
      const ic = icons[k];
      const f = ic.tpl && findTpl(ic.tpl);
      if (f) icons[k] = { ...ic, ...f, away: false, tpl: grabTpl(f.x * innerWidth, f.y * shotH()) || ic.tpl };
      else icons[k] = { ...ic, away: true };
    }
    store.icons = icons;   // 다시 찾은 자리는 바로 저장 (묻기를 중간에 그만둬도 남게)
  }
  setFace('think');
  say('아이콘 이름을 읽고 있어요', { speak: false });
  let items = [];
  try {
    const { scanIcons } = await import('./scan.js?v=97');
    items = await scanIcons(store.shot, innerWidth, shotH(), safeTop() + 6, (status, p) => {
      const first = /load|initializ/i.test(status);
      bubbleText.textContent = first ? `글자 읽는 도구 준비 중 ${Math.round(p * 100)}%\n(처음 한 번만 조금 걸려요)` : `아이콘 이름을 읽고 있어요 ${Math.round(p * 100)}%`;
    });
  } catch { items = null; }
  picking = { items: [], i: 0, icons, mode: 'tap', count: 0 };
  document.body.classList.add('picking');
  if (!items && auto) items = [];
  if (!items) {
    // 글자 읽기가 안 되면: 사용자가 아이콘을 하나씩 누르면 이름을 물어봄
    askManual();
    return;
  }
  store.slots = items.map((it) => ({ x: it.x, y: it.y, r: it.r || 34, size: it.size || 64, mini: !!it.mini, dock: !!it.dock, label: it.label || '', guess: it.guess || '' }));
  // 기억한 아이콘 그림으로 폴더와 앱 자리를 자동으로 다시 맞춘다. 이름은 다시 묻지 않는다.
  let autoMatched = null;
  try { autoMatched = await autoMatchLayout(items); } catch { autoMatched = null; }
  if (autoMatched) { picking.autoMatched = autoMatched; picking.icons = { ...store.icons }; }
  if (all) store.skips = [];
  const skips = store.skips;
  const near = (a, b, r) => Math.hypot((a.x - b.x) * innerWidth, (a.y - b.y) * shotH()) < r;
  // 이미 기억했거나 건너뛴 자리는 다시 묻지 않음
  picking.items = items
    .filter((it) => !Object.values(icons).some((ic) => !ic.away && near(ic, it, Math.min(30, it.r || 30))) && !skips.some((sk) => near(sk, it, 6)))
    .map((it) => ({ ...it, label: it.label ? snapName(it.label) : '', guess: it.guess ? snapName(it.guess) : '' }));
  if (auto) {
    // 사진만 올리면 끝: 이름이 읽힌 아이콘은 바로 기억, 나머지는 앱 이름을 말할 때 한 번만 눌러 받음
    for (const it of picking.items) {
      if (!it.label || it.mini) continue;
      // 이미 기억한 앱이면 이름을 다시 묻지 않고 자리만 새로 맞춘다
      saveIcon(picking.icons, it.label, itemPt(it), it.r || 34);
    }
    finishPicking({ auto: true });
    return;
  }
  if (!picking.items.length) { finishPicking(); return; }
  askNextIcon();
}
function finishPicking({ auto = false } = {}) {
  const pickingMovedNames = picking && picking.autoMatched ? picking.autoMatched.moved : [];
  const pickingMovedDetails = picking && picking.autoMatched ? picking.autoMatched.movedDetails : [];
  const n = picking ? Object.keys(picking.icons).length : 0;
  if (picking) store.icons = picking.icons;
  picking = null;
  showRing(null);
  document.body.classList.remove('picking');
  renderFolderThumbs();
  cleanStoredShot();   // 글자 읽기가 끝났으니 옛 이름과 빨간 숫자를 사진에서 지운다
  st.busy = false;
  setFace('happy', 2000);
  const left = store.slots.filter((sl) => !Object.values(store.icons).some((ic) => !ic.away && Math.hypot((ic.x - sl.x) * innerWidth, (ic.y - sl.y) * shotH()) < Math.min(30, sl.r || 30))).length;
  if (auto) {
    const moved = pickingMovedNames;
    const doneLine = `이 화면으로 맞췄어요.${moved.length ? ` 옮긴 앱 ${moved.join(', ')} 자리도 맞췄어요.` : ''}${n ? ` 아이콘 ${n}개는 이미 알아요.` : ''}\n${AUTO_LAYOUT_HINT}`;
    if (pickingMovedDetails && pickingMovedDetails.length) {
      // 은리가 옮긴 앱을 옛자리에서 들고 새 자리로 옮겨 놓는 모습을 보여 준 뒤 말한다.
      playCarryMoves(pickingMovedDetails).then(() => say(doneLine, { ms: 6000 }));
    } else {
      say(doneLine, { ms: 6000 });
    }
    return;
  }
  say(`아이콘 ${n}개를 기억했어요. 이제 앱 이름만 말해 주세요.` + (left ? `\n남은 아이콘은 앱 이름을 말할 때 한 번만 눌러 알려 주세요.` : ''), { ms: left ? 6000 : 4000 });
}
function itemPt(it) { return { x: it.x * innerWidth, y: it.y * shotH() }; }
async function askNextIcon() {
  if (!picking) return;
  if (picking.i >= picking.items.length) { finishPicking(); return; }
  const it = picking.items[picking.i], pt = itemPt(it), n = `(${picking.i + 1}/${picking.items.length})`;
  showRing(pt, it.r || 32);
  hideBubble();
  if (!it.mini) await standBy(pt);
  if (!picking) return;
  if (it.label) {
    picking.mode = 'tap';
    setFace('listen');
    say(`이건 '${it.label}' 맞죠? 맞으면 아이콘을 눌러 주세요. ${n}`, {
      speak: false,
      actions: [
        { label: '이름 고치기', run: () => askName(it, n) },
        { label: '아이콘 아님', run: () => nextIcon() },
        { label: '그만', run: () => finishPicking() },
      ],
    });
  } else {
    askName(it, n);
  }
}
async function askName(it, n) {
  picking.mode = 'name';
  setFace('listen');
  let img = '';
  try { const { iconPreview } = await import('./scan.js?v=97'); img = await iconPreview(store.shot, innerWidth, it); } catch { img = ''; }
  if (!picking) return;
  say(`이 아이콘 이름이 뭐예요? ${n}`, {
    speak: false,
    img,
    field: { value: it.label || it.guess || '', placeholder: '예: 카카오톡', onSubmit: (v) => { saveIcon(picking.icons, snapName(v), itemPt(it), it.r || 34); picking.count += 1; nextIcon(); } },
    actions: [
      { label: '건너뛰기', run: () => { store.skips = [...store.skips, { x: it.x, y: it.y }]; nextIcon(); } },
      { label: '그만', run: () => finishPicking() },
    ],
  });
}
function nextIcon() { if (!picking) return; picking.i += 1; askNextIcon(); }
function askManual() {
  picking.mode = 'manual';
  showRing(null);
  setFace('listen');
  say('아이콘을 하나씩 눌러 주세요. 누르면 이름을 물어볼게요.', { speak: false, actions: [{ label: '다 했어요', primary: true, run: () => finishPicking() }] });
}

// 처음 듣는 앱: "○○ 아이콘을 한 번만 눌러 주세요" → 누른 아이콘을 그 이름으로 기억
const LEARN_MS = 15000;
let learning = null;   // { name, url, fallback, timer }
function learnIcon(name, url, fallback, { again = false } = {}) {
  closeKeyboard();
  clearPending(); cancelLearn();
  st.busy = true;
  pet.classList.remove('walking');
  setFace('listen');
  learning = { name, url, fallback, timer: setTimeout(() => { cancelLearn(); say('다음에 다시 알려 주세요.', { ms: 2500, speak: false }); }, LEARN_MS) };
  document.body.classList.add('wait-tap');
  say(again ? `맞는 ${name} 아이콘을 눌러 주세요. 다시 기억할게요.` : `${name} 아이콘을 한 번만 눌러 주세요. 기억해 둘게요.`, {
    actions: [
      ...(url ? [{ label: '이 사진에 없어요', run: () => { cancelLearn(); hideBubble(); go(url, fallback); } }] : []),
      { label: '취소', run: () => { cancelLearn(); hideBubble(); } },
    ],
  });
}
function cancelLearn() {
  if (!learning) return;
  clearTimeout(learning.timer);
  learning = null;
  document.body.classList.remove('wait-tap');
  st.busy = false;
}

// 옛 방식으로 저장된 아이콘도 지우지 않고 그대로 기억한다
(() => {
  const ic = store.icons, out = {};
  for (const [k, v] of Object.entries(ic)) {
    if (!v) continue;
    const name = v.name || APP_NAMES[k] || k;
    out[normName(name)] = { ...v, name };
  }
  if (Object.keys(out).length) store.icons = out;
})();

document.addEventListener('pointerdown', (e) => {
  if (!e.isTrusted && !e.__syntheticIconTap) return;   // 합성 터치로 아이콘 열기·폴더·기기 틀을 만들지 않는다(내부 재발송만 예외)
  if (e.__syntheticIconTap && (hearing() || listening || recStarting || cmdMode || pending || picking || learning || overlayOpen() || sensitiveFolderOpen() || micSuspended || document.hidden)) return;
  if (picking) {
    if (e.target.closest('#bubble-actions, #settings')) return;
    e.preventDefault();
    if (picking.mode === 'manual') {
      const pt = snapSlot(e.clientX, e.clientY);
      ripple(pt.x, pt.y);
      showRing(pt, pt.r);
      picking.mode = 'name';
      say('이 아이콘 이름이 뭐예요?', {
        speak: false,
        field: { placeholder: '예: 카카오톡', onSubmit: (v) => { saveIcon(picking.icons, snapName(v), pt, pt.r); askManual(); } },
        actions: [{ label: '취소', run: () => askManual() }],
      });
      return;
    }
    if (picking.mode !== 'tap') return;
    const it = picking.items[picking.i];
    if (!it) return;
    const pt = itemPt(it);
    // 물어본 그 아이콘을 눌렀을 때만 기억 (다른 아이콘에 이름이 잘못 붙지 않게)
    if (Math.hypot(pt.x - e.clientX, pt.y - e.clientY) < Math.max(it.r || 40, 12)) {
      ripple(pt.x, pt.y);
      saveIcon(picking.icons, it.label, pt, it.r || 34);
      picking.count += 1;
      nextIcon();
    } else {
      say(`${josa(it.label, '은', '는')} 동그라미 안 아이콘이에요. 그 아이콘을 눌러 주세요.`, {
        speak: false,
        actions: [
          { label: '이름 고치기', run: () => askName(it, '') },
          { label: '아이콘 아님', run: () => nextIcon() },
          { label: '그만', run: () => finishPicking() },
        ],
      });
    }
    return;
  }
  if (e.target.closest('#settings, #ask, .top, #bubble-actions, #folder-overlay, #page-overlay, #onboarding, #guide-pill')) return;
  // 입력창 밖을 누르면 입력창과 키보드를 닫는다 (은리 두 번 누르기는 따로 처리)
  if (!e.target.closest('#pet') && (document.body.classList.contains('typing') || document.body.classList.contains('show-ask'))) closeKeyboard();
  // 기기 틀 안: 아이콘을 누르면 은리가 가서 톡 누르는 모습만 보여 준다(실제 앱은 열지 않음).
  // 빈 곳을 누르면 마이크를 켜지 않고 그쪽으로 가서 머문다.
  if (deviceMode && !e.target.closest('#pet')) {
    e.preventDefault();
    const tile = e.target.closest('.device-app');
    if (tile) {
      const r = tile.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ripple(cx, cy);
      stayAtPlace(2500);   // 틀 안 아이콘 곁에 오래 서서 가리지 않는다
      // 독·검색·상태 표시줄 아이콘이라도 목표는 안전 범위 안으로 당긴다.
      // 그대로 가면 은리가 독·검색 위에 올라가 가려 버린다.
      const a = area();
      const tx = clamp(cx - W / 2, a.minX, a.maxX), ty = clamp(cy - H - 8, a.minY, a.maxY);
      travelTo(tx, ty).then(() => {
        if (document.hidden || sensitiveFolderOpen() || overlayOpen() || micSuspended || hearing() || !deviceMode) return;   // 이동 중 설정·듣기·틀 끄기가 있었으면 늦은 안내를 띄우지 않는다
        setFace('happy', 1600);
        say(`${tile.dataset.appName} 아이콘을 눌러 봤어요. 테스트 화면이라 실제 앱은 열리지 않아요.`, { ms: 3200, speak: false });
      });
    } else {
      deferTap(e, () => tapToListen(e.clientX, e.clientY));
    }
    return;
  }
  // 처음 듣는 앱 배우기: 누른 아이콘을 그 이름으로 기억
  if (learning && screenMode()) {
    e.preventDefault();
    const { name, url, fallback } = learning;
    cancelLearn();
    const icons = { ...store.icons };
    const pt = snapSlot(e.clientX, e.clientY);
    saveIcon(icons, name, pt, pt.r);
    store.icons = icons;
    ripple(pt.x, pt.y);
    setFace('happy', 2000);
    // 한 번만 확인해 기억했으니, 바로 빠르게 가서 열어 준다
    fastOpenIcon(icons[normName(name)], { x: e.clientX, y: e.clientY });
    return;
  }
  // "카카오톡 눌러 주세요" 뒤: 그 아이콘 자리를 누를 때만 열고, 다른 곳이면 다시 안내 (다른 앱이 열리지 않게)
  if (pending && pending.pt) {
    closeKeyboard();
    if (Math.hypot(pending.pt.x - e.clientX, pending.pt.y - e.clientY) < Math.max(pending.r || 40, 12)) { e.preventDefault(); openPending(); }
    else { e.preventDefault(); say(`${pending.name} 아이콘을 눌러 주세요.`); }
    return;
  }
  // 사진 바탕이 아니면 아이콘이 없으니, 누른 자리로 가서 듣기 시작
  if (!screenMode()) { if (!e.target.closest('#pet')) deferTap(e, () => tapToListen(e.clientX, e.clientY)); return; }
  if (e.target.closest('input, a')) return;
  // 몽글이 몸이나 말풍선 위를 눌러도, 그 아래 아이콘 자리면 아이콘 터치가 먼저다.
  const tapPt = { x: e.clientX, y: e.clientY };
  const cls = classifyTap(e.clientX, e.clientY);
  const folder = cls.kind === 'widget' ? null : folderAt(e.clientX, e.clientY);
  let best = null, bd = Infinity;
  if (!folder && cls.kind !== 'widget') {
    for (const ic of Object.values(store.icons)) {
      if (ic.away) continue;
      const d = Math.hypot(ic.x * innerWidth - e.clientX, ic.y * shotH() - e.clientY);
      // 폴더 안 작은 아이콘은 옆 아이콘과 18점밖에 떨어져 있지 않다.
      // 넓게 잡으면 카카오톡을 눌러도 메모가 열릴 수 있어, 작은 아이콘은 칸 안에서만 잡는다.
      const hitR = (ic.r || 34) <= 15 ? 12 : Math.min(44, Math.max(30, (ic.r || 34) + 6));
      if (d < bd && d < hitR) { bd = d; best = ic; }
    }
  }
  let sl = folder || cls.kind === 'widget' ? null : nearSlot(e.clientX, e.clientY);
  // 옮겨 비운 자리는 사진 속 옛 아이콘 자리를 눌러도 이름을 묻지 않는다.
  if (cls.cell && isEmptyKnownCell(cls.cell.key)) sl = null;
  if (best && sl) {
    if (best.single) sl = null;
    else {
      const sd = Math.hypot(sl.x * innerWidth - e.clientX, sl.y * shotH() - e.clientY);
      if (sd + 4 < bd) best = null;
      else sl = null;
    }
  }
  const onPet = !!e.target.closest('#pet');
  if (onPet) {
    // 은리 몸을 두 번 누르면 듣기, 4초 꾹 누르면 설정이 먼저다.
    // 짧게 한 번 눌렀고 아래에 아이콘이 있으면, 은리 동작이 아닌지 확인한 뒤 아이콘을 연다.
    if (best || sl || folder || cls.kind === 'widget') {
      petIconTapUntil = Date.now() + 1000;
      const x = e.clientX, y = e.clientY, t0 = Date.now();
      const up = (ev) => {
        if (ev && !ev.isTrusted) return;   // 합성 놓음으로 아이콘 터치 재발송을 만들지 않는다
        removeEventListener('pointerup', up, true);
        if (Date.now() - t0 > 320) return;
        setTimeout(() => {
          // 발사 직전 재검사: 두 번 눌러 듣기가 시작됐거나 대기 중이면 아이콘 터치를 취소한다
          if (hearing() || listening || recStarting || cmdMode || pendingDirectListen || pending || picking || learning
            || petTapState.count > 0 || Date.now() < petTapState.guardUntil || pressFired
            || overlayOpen() || sensitiveFolderOpen() || micSuspended || document.body.classList.contains('show-ask')
            || document.body.classList.contains('typing') || document.hidden) return;
          const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 9 });
          down.__syntheticIconTap = true;
          document.body.dispatchEvent(down);
          setTimeout(() => { const upEv = new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 9 }); upEv.__syntheticIconTap = true; document.body.dispatchEvent(upEv); }, 40);   // 놓음까지 내부 재발송으로 끝내 다음 실제 터치와 결합하지 않게 한다
        }, 430);
      };
      addEventListener('pointerup', up, true);
    }
    return;
  }
  // 아이콘·폴더·위젯·독 자리가 아니면 은리 몸 터치(듣기·입력창·설정)를 그대로 둔다.
  if (!best && !sl && !folder && cls.kind === 'empty') {
    if (!onPet) deferTap(e, () => tapToListen(e.clientX, e.clientY));
    return;
  }
  // 듣고 있는 중이거나 다른 동작 중이어도 기본 터치는 막지 않는다.
  e.preventDefault();
  e.stopPropagation();
  suppressPetClickUntil = Date.now() + 700;
  interruptListeningForTap();
  closeKeyboard();
  ripple(e.clientX, e.clientY);
  if (best && !onPet) {
    // 짧게 누르면 열기, 꾹 눌러 끌면 자리 옮기기, 꾹 누르고 안 움직이면 이름 고치기
    const ic = best, x0 = e.clientX, y0 = e.clientY;
    let ready = false, dragging = false, done = false, lastX = x0, lastY = y0;
    const t = setTimeout(() => {
      ready = true; layoutDragging = true;
      if (navigator.vibrate) navigator.vibrate(15);
      showRing({ x: x0, y: y0 }, ic.r || 34); carryPetTo(x0, y0); setFace('happy');
      if (Math.hypot(lastX - x0, lastY - y0) >= 10) move({ clientX: lastX, clientY: lastY, preventDefault() {} });
    }, 360);
    const off = () => { removeEventListener('pointerup', up, true); removeEventListener('pointermove', move, true); removeEventListener('pointercancel', cancel, true); };
    const move = (ev) => {
      if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다
      lastX = ev.clientX; lastY = ev.clientY;
      if (!ready) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 42) { done = true; clearTimeout(t); off(); }
        return;
      }
      if (!dragging && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
      if (!dragging) {
        dragging = true;
        layoutDragging = true;
        if (ic.single) markDragSource(ic.homeKey, ic.name);
        showDragGhost(ic.name, iconSrcFor(ic.name), ev.clientX, ev.clientY);
      }
      if (ev.preventDefault) ev.preventDefault();
      moveDragGhost(ev.clientX, ev.clientY);
      const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH()) || nearestHomeCell(ev.clientX, ev.clientY);
      if (cell) showRing({ x: cell.x * innerWidth, y: cell.y * shotH() }, 40);
    };
    const up = (ev) => {
      if (ev && ev.type && !ev.isTrusted && !ev.__syntheticIconTap) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다(내부 재발송의 놓음만 예외, 안 그러면 다음 실제 터치와 결합한다)
      off(); clearTimeout(t); showRing(null); hideDragGhost(); layoutDragging = false;
      if (done) return;
      done = true;
      suppressPetClickUntil = Date.now() + 700;
      suppressPageClickUntil = Date.now() + 700;
      if (dragging) {
        const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH()) || nearestHomeCell(ev.clientX, ev.clientY);
        if (cell && ic.single) {
          const intoFolder = folderAppsAt(cell.key).length && cell.key !== ic.homeKey;
          if (moveSingleToCell(ic.name, cell)) {
            say(intoFolder ? '폴더에 넣었어요.' : '옮겨 기억했어요.', { ms: 1800, speak: false });
          } else if (intoFolder) {
            say('폴더가 가득 차서 넣지 못했어요.', { ms: 2800, speak: false });
          }
        } else if (cell) {
          const icons = { ...store.icons };
          const key = normName(ic.name);
          icons[key] = { ...icons[key], x: cell.x, y: cell.y, r: 34, away: false, single: true, homeKey: cell.key, folder: undefined, cell: undefined };
          store.icons = icons;
          renderFolderThumbs();
          say('옮겨 기억했어요.', { ms: 1800, speak: false });
        }
        return;
      }
      if (ready) { showIconInfo(ic); return; }
      if (ev && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 18) return;
      fastOpenIcon(ic, tapPt);
    };
    const cancel = () => { done = true; clearTimeout(t); off(); showRing(null); hideDragGhost(); layoutDragging = false; };
    addEventListener('pointerup', up, true); addEventListener('pointermove', move, true); addEventListener('pointercancel', cancel, true);
    return;
  }
  if (cls.kind === 'widget') { interruptListeningForTap(); deferTap(e, () => openWidget(tapPt, cls.name)); return; }
  if (folder && !onPet) {
    // 짧게 누르면 폴더 열기, 꾹 눌러 끌면 폴더 자리 옮기기
    const x0 = e.clientX, y0 = e.clientY;
    let ready = false, dragging = false, done = false, lastX = x0, lastY = y0;
    const t = setTimeout(() => {
      ready = true; layoutDragging = true;
      if (navigator.vibrate) navigator.vibrate(15);
      showRing(folder.center, 40); carryPetTo(folder.center.x, folder.center.y); setFace('happy');
      if (Math.hypot(lastX - x0, lastY - y0) >= 10) move({ clientX: lastX, clientY: lastY, preventDefault() {} });
    }, 360);
    const off = () => { removeEventListener('pointerup', up, true); removeEventListener('pointermove', move, true); removeEventListener('pointercancel', cancel, true); };
    const move = (ev) => {
      if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다
      lastX = ev.clientX; lastY = ev.clientY;
      if (!ready) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 42) { done = true; clearTimeout(t); off(); suppressPageClickUntil = Date.now() + 700; }
        return;
      }
      if (!dragging && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
      if (!dragging) {
        dragging = true;
        layoutDragging = true;
        markDragSource(folder.key);
        showDragGhost(folderName(folder), '', ev.clientX, ev.clientY, folderAppsAt(folder.key));
      }
      if (ev.preventDefault) ev.preventDefault();
      moveDragGhost(ev.clientX, ev.clientY);
      const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH()) || nearestHomeCell(ev.clientX, ev.clientY);
      if (cell) showRing({ x: cell.x * innerWidth, y: cell.y * shotH() }, 40);
    };
    const up = (ev) => {
      if (ev && ev.type && !ev.isTrusted && !ev.__syntheticIconTap) return;   // 합성 이동·놓음으로 끌기·열기를 완성하지 않는다(내부 재발송의 놓음만 예외, 안 그러면 다음 실제 터치와 결합한다)
      off(); clearTimeout(t); showRing(null); hideDragGhost(); layoutDragging = false;
      if (done) return;
      done = true;
      suppressPetClickUntil = Date.now() + 700;
      suppressPageClickUntil = Date.now() + 700;
      if (dragging) {
        const cell = homeCellAt(ev.clientX, ev.clientY, innerWidth, shotH()) || nearestHomeCell(ev.clientX, ev.clientY);
        if (cell && moveFolderToCell(folder.key, cell.key)) {
          say('옮겨 기억했어요.', { ms: 1800, speak: false });
        }
        return;
      }
      if (ev && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 18) return;
      openFolder(folder, tapPt);
    };
    const cancel = () => { done = true; clearTimeout(t); off(); showRing(null); hideDragGhost(); layoutDragging = false; };
    addEventListener('pointerup', up, true); addEventListener('pointermove', move, true); addEventListener('pointercancel', cancel, true);
    return;
  }
  if (sl) {
    interruptListeningForTap();
    deferTap(e, () => {
      if (sl.skipped || (sl.size || 0) >= 96 || (sl.r || 34) >= 52) { folderNotice(tapPt, Math.max(sl.r || 52, 52)); return; }
      askSlotName(sl, tapPt);
    });
    return;
  }
  // 빈 칸을 눌러도 빈 폴더를 만들지 않는다. 모르는 아이콘이 사진에서 읽힌 자리만 이름을 확인한다.
  if (cls.cell && !folderAppsAt(cls.cell.key).length && !singleAtKey(cls.cell.key)) {
    deferTap(e, () => tapToListen(e.clientX, e.clientY));
    return;
  }
  interruptListeningForTap();
  deferTap(e, () => askSlotName(cls.slot, tapPt));
}, { capture: true });

// 빈 화면을 한 번 누르면 마이크를 켜지 않고 그쪽으로 가서 머물기만 한다.
// 듣기는 은리를 두 번 누르거나, 설정에서 이름 호출을 켠 경우에만 시작한다.
let tapMoveSeq = 0;   // 새 터치가 오면 옛 이동의 도착 톡 치기는 버린다
function tapToListen(x, y) {
  if (st.busy || pending || picking || learning) return;
  const seq = ++tapMoveSeq;
  // 터치한 곳으로 간다: 가까우면 작은 깡충으로 걷고, 조금 멀면 큰 깡충 빠른 걸음, 너무 멀면 더 큰 깡충으로 뛰어가기.
  // 8방향으로 몸을 돌려 뒤로 걷지 않고, 도착 전에는 속도를 줄인다(tick 걷기).
  // 도착하면 터치한 곳을 톡 치고, 바로 아래로 내려가지 않고 그 자리에서 머물며 표정을 짓는다.
  const a = area();
  const tx = clamp(x - W / 2, a.minX, a.maxX), ty = clamp(y - H - 6, a.minY, a.maxY);
  const dist = Math.hypot(tx - st.x, ty - st.y);
  stayAtPlace(7000);   // 도착한 자리에서 둘러보고 앉는다. 바로 하단으로 복귀하지 않는다
  const arriveTap = () => {
    if (seq !== tapMoveSeq) return;   // 그사이 새 터치로 방향이 바뀌었으면 옛 자리에서 톡 치지 않는다
    if (document.hidden || sensitiveFolderOpen() || overlayOpen()) return;
    blockHit({ x, y });   // 터치한 곳을 톡 친다
    st.mood = 'happy';
    if (!st.busy && !hearing() && !st.jump && !blockTrip) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const kind = pickOne(['look', 'cheer', 'wave', 'lick']);
      const now = performance.now();
      st.act = { kind, dir, t0: now, until: now + 1400 };
      st.until = st.act.until;
      if (kind === 'look') { lookUntil = st.act.until; lookTilt = dir * 5; lookShift = dir * 4; }
      lastAliveKind = kind;
    }
    setFace('happy', 1400);
  };
  clearTimeout(scrollDodge.timer); scrollDodge.active = false;   // 터치가 스크롤 복귀보다 먼저다
  hideHintBubble();
  if (dist <= 28 && st.mode !== 'walk') arriveTap();
  else walkToGround(tx, ty).then(() => { if (seq === tapMoveSeq) arriveTap(); });   // 빠른 연속 터치는 마지막 위치만, 중간 목적지는 거치지 않는다
  if (!wakeArmed) setListenState('마이크 꺼져 있어요 · 은리를 두 번 누르면 들어요');
}

// 길게 누른 아이콘: 기억한 이름 보여 주고 고치기·지우기
async function showIconInfo(ic) {
  const pt = { x: ic.x * innerWidth, y: ic.y * shotH() }, r = ic.r || 34;
  showRing(pt, r);
  st.busy = true;
  document.body.classList.add('naming');
  if (navigator.vibrate) navigator.vibrate(15);
  let img = '';
  try { const { iconPreview } = await import('./scan.js?v=97'); img = await iconPreview(store.shot, innerWidth, { x: ic.x, y: ic.y, size: Math.max(r * 1.8, 14) }); } catch { img = ''; }
  const done = () => { st.busy = false; document.body.classList.remove('naming'); showRing(null); };
  setFace('think');
  say(`이 아이콘은 '${ic.name}' 이름으로 기억하고 있어요. 틀렸으면 고쳐 주세요.`, {
    speak: false,
    img,
    field: {
      value: ic.name,
      onSubmit: (raw) => {
        const v = snapName(raw);
        const icons = { ...store.icons };
        delete icons[normName(ic.name)];
        saveIcon(icons, v, pt, r);
        store.icons = icons;
        done(); setFace('happy', 2000);
        say(`고쳤어요. 이제 ${josa(v, '이라고', '라고')} 하면 이 아이콘이에요.`, { ms: 3500 });
      },
    },
    actions: [
      { label: '잊어버리기', run: () => { const icons = { ...store.icons }; delete icons[normName(ic.name)]; store.icons = icons; done(); say(`'${ic.name}' 아이콘을 잊었어요. 다시 누르면 이름을 물어볼게요.`, { ms: 3500, speak: false }); } },
      { label: '닫기', run: () => { done(); hideBubble(); } },
    ],
  });
}
// 듣고 있는 중에도 아이콘 터치는 기본 터치처럼 바로 동작한다.
function interruptListeningForTap() {
  pendingDirectListen = null;   // 아이콘·폴더·위젯을 누른 뒤에는 확인 중 예약 듣기가 폴더 안에서 저절로 켜지지 않는다
  exitCmdMode();
  // 시작 신호가 오기 전(recStarting)이어도 끊는다. 안 그러면 터치 뒤에 듣기가 켜진다.
  // 순번까지 바꿔야, abort 뒤에 늦게 온 시작 신호가 폴더 안에서 듣기를 되살리지 않는다.
  recSeq += 1;
  tapInterrupt = false;
  if ((listening || recStarting) && rec) {
    const r = rec; rec = null;
    listening = false; recStarting = false;
    stopRecognition(r);
  }
  micBtn.classList.remove('on');
  st.busy = false;
  if (bubbleText.textContent === '듣고 있어요') hideBubble();
}
// 사진 속 칸 분류: 위젯, 앱·폴더 칸, 독, 빈 곳을 구별한다.
// 읽어 둔 자리(store.slots)가 없을 때도 아이폰 홈 화면 칸 모양으로 한 번은 반응한다.
function classifyTap(x, y) {
  const h = shotH(), w = innerWidth;
  const widget = widgetNameAt(x, y, w, h, safeTop());
  if (widget) return { kind: 'widget', name: widget, pt: { x, y } };
  const cell = homeCellAt(x, y, w, h);
  if (cell) {
    return {
      kind: cell.kind === 'dock' ? 'dock' : 'cell',
      slot: { x: cell.x, y: cell.y, r: 40, size: 72 },
      cell,
    };
  }
  return { kind: 'empty' };
}
let suppressPetClickUntil = 0;
function nearSlot(x, y) {
  let best = null, bd = Infinity;
  for (const sl of store.slots) {
    const d = Math.hypot(sl.x * innerWidth - x, sl.y * shotH() - y);
    const hitR = isMiniSlot(sl) ? 12 : Math.max(sl.r || 34, 42);
    if (d < bd && d < hitR) { bd = d; best = sl; }
  }
  if (!best) return null;
  // 앱이 아니라고 한 번 알려 준 자리(폴더 등)는 다시 이름을 묻지 않는다
  const skipped = store.skips.some((sk) => Math.hypot((sk.x - best.x) * innerWidth, (sk.y - best.y) * shotH()) < 12);
  return { ...best, skipped };
}
async function askSlotName(sl, tapPt = null) {
  const seq = ++iconTapSeq;
  flowSeq += 1;
  const pt = tapPt || { x: sl.x * innerWidth, y: sl.y * shotH() }, r = sl.r || 34;
  closeKeyboard();
  ripple(pt.x, pt.y);
  showRing(pt, r);
  st.busy = true;
  pet.classList.remove('walking');
  await standBy(pt);   // 누른 아이콘으로 빠르게 이동한 뒤 한 번만 이름을 확인한다
  if (seq !== iconTapSeq) return;
  document.body.classList.add('naming');
  let img = '';
  try { const { iconPreview } = await import('./scan.js?v=97'); img = await iconPreview(store.shot, innerWidth, sl); } catch { img = ''; }
  const done = () => { st.busy = false; document.body.classList.remove('naming'); showRing(null); };
  setFace('listen');
  say('이 아이콘 이름이 뭐예요? 한 번만 알려 주시면 기억할게요.', {
    speak: false,
    img,
    field: {
      placeholder: '예: 카카오톡',
      onSubmit: (raw) => {
        const v = snapName(raw);   // 카톡 → 카카오톡, 갤러리 → 사진
        const icons = { ...store.icons };
        saveIcon(icons, v, { x: sl.x * innerWidth, y: sl.y * shotH() }, r);
        store.icons = icons;
        done();
        setFace('happy', 2000);
        // 이름은 한 번만 확인해 기억했으니, 다음부터 묻지 않고 바로 열어 준다
        fastOpenIcon(icons[normName(v)], pt);
      },
    },
    actions: [
      { label: '폴더예요', run: () => { store.skips = [...store.skips, { x: sl.x, y: sl.y }]; done(); folderNotice(pt, Math.max(r, 52)); } },
      { label: '취소', run: () => { done(); hideBubble(); } },
    ],
  });
}

// 화면이 확대되거나 밀리지 않게 (두 번 탭 확대·두 손가락 확대·끌기 막기). 설정 창 안 스크롤만 허용
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => {
  if ((e.touches.length > 1 || !e.target.closest('.sheet, #page-overlay, .folder-panel, .onboarding-card, #ask, input, textarea, select, [contenteditable]')) && !e.target.closest('#ask, input, textarea, select, [contenteditable]')) e.preventDefault();
}, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (now - lastTouchEnd < 350 && !e.target.closest('button, input, textarea, select, [contenteditable], #ask, .sheet')) e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });

document.querySelectorAll('[data-file-target]').forEach((btn) => {
  btn.addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭으로 파일 고르기를 열지 않는다
    const input = document.getElementById(btn.dataset.fileTarget);
    if (input) input.click();
  });
});
$('#shot-file').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) { showToast('사진을 고르지 않았어요. 다시 골라 주세요.'); return; }
  if (!f.type.startsWith('image/') && !/\.(png|jpe?g|heic|heif|webp|gif)$/i.test(f.name || '')) { const msg = '사진이 아니에요. 홈 화면 캡처 사진을 골라 주세요.'; $('#shot-state').textContent = msg; showToast(msg); return; }
  if (!f.size) { const msg = '사진 파일이 비어 있어요. 다른 사진을 골라 주세요.'; $('#shot-state').textContent = msg; showToast(msg); return; }
  if (f.size > 25 * 1024 * 1024) { const msg = '사진이 너무 커요. 화면 캡처 사진으로 다시 골라 주세요.'; $('#shot-state').textContent = msg; showToast(msg); return; }
  $('#shot-state').textContent = '사진을 읽고 있어요. 잠시만 기다려 주세요.';
  const ok = await importShot(f).catch(() => false);
  applyScreenMode();
  if (!ok) { const msg = '사진을 저장하지 못했어요. 더 작은 캡처 사진으로 다시 골라 주세요.'; $('#shot-state').textContent = msg; showToast(msg); return; }
  showToast('사진을 넣었어요. 은리가 앱 자리를 맞추고 있어요.');
  startPicking({ auto: true });
});
$('#pick-icons').addEventListener('click', (e) => { if (!e.isTrusted) return; startPicking({ all: true }); });
$('#pick-more').addEventListener('click', (e) => { if (!e.isTrusted) return; startPicking(); });
$('#shot-off').addEventListener('click', (e) => { if (!e.isTrusted) return; store.shot = ''; applyScreenMode(); });   // 합성 클릭으로 홈 화면 사진을 지우지 않는다
document.querySelectorAll('[data-device-frame]').forEach((b) => {
  b.addEventListener('click', (e) => { if (!e.isTrusted) return; setDeviceFrame(b.dataset.deviceFrame || ''); });   // 합성 클릭으로 틀을 바꾸지 않는다
});
const videoReviewEl = $('#video-review');
if (videoReviewEl && !videoReviewEl.value) videoReviewEl.value = videoReviewText(store.videoFolders || VIDEO_HOME_FOLDERS);
$('#video-file').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) { showToast('영상을 고르지 않았어요. 다시 골라 주세요.'); return; }
  if (!f.type.startsWith('video/') && !/\.(mp4|mov|m4v|webm)$/i.test(f.name || '')) { const msg = '영상이 아니에요. 바탕화면을 찍은 영상을 골라 주세요.'; $('#video-state').textContent = msg; showToast(msg); return; }
  if (!f.size) { const msg = '영상 파일이 비어 있어요. 다른 영상을 골라 주세요.'; $('#video-state').textContent = msg; showToast(msg); return; }
  if (f.size > 200 * 1024 * 1024) { const msg = '영상이 너무 커요. 짧게 찍은 영상으로 다시 골라 주세요.'; $('#video-state').textContent = msg; showToast(msg); return; }
  $('#video-state').textContent = '영상을 읽고 있어요. 잠시만 기다려 주세요.';
  try {
    const ok = await importHomeVideo(f);
    if (ok) showToast('영상을 넣었어요. 은리가 폴더 순서를 맞추고 있어요.');
    // 읽지 못해도 큰 실패 문구를 띄우지 않는다. 설정 안 안내만 남기고 기존 기억으로 계속 쓴다.
  }
  catch { $('#video-state').textContent = '영상을 읽지 못했어요. 기존 기억으로 계속 쓸게요. 폴더를 천천히 여는 짧은 영상이면 다시 골라 주세요.'; }
});
$('#video-save').addEventListener('click', (e) => { if (!e.isTrusted) return;
  const parsed = parseVideoReview($('#video-review').value);
  if (!Object.keys(parsed).length) {
    $('#video-save-state').textContent = '형식을 확인해 주세요';
    return;
  }
  store.videoFolders = { ...VIDEO_HOME_FOLDERS, ...parsed };
  $('#video-save-state').textContent = '기억했어요';
  say('영상 속 폴더와 앱 이름을 기억했어요.', { ms: 3200, speak: false });
});

// 입력창은 키보드로 말하기를 고를 때만 나온다. 키보드를 내리면 입력창도 함께 숨긴다.
function updateKeyboardInset() {
  const vv = window.visualViewport;
  const inset = vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0;
  const nextInset = inset > 80 ? inset : 0;
  const crossed = (nextInset > 80) !== (keyboardInset > 80);
  keyboardInset = nextInset;   // 먼저 바꿔야 내려올 자리가 키보드 위 빈자리로 계산된다
  if (crossed) disturbBlocks();   // 키보드가 오르내리면 블록을 버린다
  document.documentElement.style.setProperty('--keyboard-inset', keyboardInset + 'px');
  document.body.classList.toggle('keyboard-open', keyboardInset > 80);
  if (bubble.classList.contains('show')) placeBubble();
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', updateKeyboardInset);
  visualViewport.addEventListener('scroll', updateKeyboardInset);
}
input.addEventListener('focus', () => {
  document.body.classList.add('typing', 'show-ask');
  [30, 180, 420].forEach((ms) => setTimeout(updateKeyboardInset, ms));
});
input.addEventListener('blur', () => setTimeout(() => {
  // 입력창 안의 마이크 버튼으로 옮겨 간 경우만 열어 둔다
  if (form.contains(document.activeElement)) return;
  document.body.classList.remove('typing', 'show-ask');
  setTimeout(updateKeyboardInset, 180);
}, 150));

// ---------- 옆 페이지·앱 보관함: 은리가 화면 이동과 함께 따라간다 ----------
let homePage = 0; // 0 홈, 1 옆 페이지, 2 앱 보관함
let suppressPageClickUntil = 0;
let libraryExpanded = '';
let libraryQuery = '';
let homeReturnPos = null;
function deferTap(e, run) {
  const x0 = e.clientX, y0 = e.clientY;
  let done = false;
  const expire = setTimeout(() => { done = true; off(); }, 2000);   // 놓음이 오지 않은 탭은 버린다. 다음 터치와 결합해 열지 않는다
  const off = () => {
    clearTimeout(expire);
    removeEventListener('pointerup', up, true);
    removeEventListener('pointermove', move, true);
    removeEventListener('pointercancel', cancel, true);
  };
  const move = (ev) => {
    if (ev && ev.type && !ev.isTrusted) return;   // 합성 이동으로 탭을 취소·완성하지 않는다
    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 18) {
      done = true; off();
      suppressPageClickUntil = Date.now() + 700;
      suppressPetClickUntil = Date.now() + 700;
    }
  };
  const cancel = (ev) => { if (ev && ev.type && !ev.isTrusted) return; done = true; off(); };
  const up = (ev) => {
    if (ev && ev.type && !ev.isTrusted && !ev.__syntheticIconTap) return;   // 합성 놓음으로 아이콘 열기·폴더 열기를 완성하지 않는다(내부 재발송의 놓음만 예외, 안 그러면 다음 실제 터치와 결합한다)
    off();
    if (done) return;
    if (ev && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 18) {
      suppressPageClickUntil = Date.now() + 700;
      suppressPetClickUntil = Date.now() + 700;
      return;
    }
    if (Date.now() < suppressPageClickUntil) return;
    run();
  };
  addEventListener('pointerup', up, true);
  addEventListener('pointermove', move, true);
  addEventListener('pointercancel', cancel, true);
}
function libraryFolders() {
  const byName = new Map();
  for (const [key, folder] of Object.entries(currentFolders())) {
    const seed = folder;
    if (!byName.has(seed.name)) byName.set(seed.name, []);
    for (const app of seed.apps || []) if (!byName.get(seed.name).includes(app)) byName.get(seed.name).push(app);
  }
  return [...byName.entries()];
}

// 실제 앱 보관함처럼 분류 카드로 보여 준다. 큰 아이콘 3개와 작은 아이콘 묶음 1칸이 한 카드다.
function libraryCategories() {
  // 실제 아이콘 그림이 있는 앱만 분류에 넣는다. 그림이 없는 앱은 글자 아이콘으로 보이지 않게 뺀다.
  return [
    ['제안', ['설정', 'KB Pay', '전화', '삼성증권 mPOP']],
    ['최근 추가된 항목', ['YouTube', 'Grok', 'Meta AI', 'Muse', '네이버 블로그', 'YouTube 스튜디오', '유니브 AI']],
    ['금융', ['토스', '삼성증권 mPOP', 'KB스타뱅킹', 'KB Pay', '삼성증권', '모두의카드', 'T 멤버십']],
    ['소셜 미디어', ['Instagram', '카카오톡', '전화', 'Threads', 'X', '네이버 블로그', 'Meta AI']],
    ['생산성', ['피클', 'Claude', '메모', '삼성증권', 'Muse', 'Gemini', '주차등록']],
    ['유틸리티', ['Safari', 'HeyZyla', 'App Store', '설정', 'Google', '시계', '날씨']],
    ['정보 및 도서', ['NAVER', '성경', 'NextBlind', 'HTML Viewer', 'Drive', 'Google Maps', '이번정거장']],
    ['엔터테인먼트', ['Netflix', 'CGV', 'Suno', '음악', 'YouTube', 'KLINGAI', '롯데시네마']],
    ['창의력', ['사진', '카메라', 'Meta AI', 'Grok', 'VLLO', 'YouTube 스튜디오', 'filmhwa']],
    ['쇼핑 및 음식', ['AliExpress', 'KREAM', 'T 멤버십', "McDonald's", '버거킹', '컴포즈커피', '다방']],
    ['음식 및 음료', ["McDonald's", '컴포즈커피', '버거킹', '다방']],
    ['여행', ['이번정거장', 'Google Maps', '모바일티머니', '우체국', 'Safari', 'NAVER', '날씨']],
    ['건강 및 피트니스', ['내 곁에 국민연금', '모바일신분증', 'Watch', '날씨']],
    ['교육', ['유니브 AI', 'Samsung CIC', '수한글', '고용24직업훈련출석', '모바일드론자격증명', 'ChatGPT', 'Manus']],
    ['기타', ['러너포커', '한게임 로얄홀덤', 'TFT', '토스', '정부24', '국민신문고', '안전신문고']],
    ['가려짐', []],
  ];
}
function allLibraryApps() {
  const apps = [];
  for (const [, list] of libraryCategories()) for (const app of list) if (!apps.includes(app)) apps.push(app);
  for (const folder of Object.values(currentFolders())) {
    for (const app of folder.apps || []) if (app && !apps.includes(app)) apps.push(app);
  }
  for (const ic of singleIconEntries()) if (!apps.includes(ic.name)) apps.push(ic.name);
  return apps;
}
function libraryIcon(app, className) {
  const img = document.createElement('img');
  img.alt = '';
  img.className = className;
  img.dataset.app = app;
  const stored = storedIconSrc(app);
  if (stored) img.src = stored;
  else if (videoIconsCache && videoIconsCache[app]) img.src = videoIconsCache[app];
  else img.classList.add('mini-empty');
  return img;
}
function fillLibraryIcons(root) {
  loadVideoIcons().then((VIDEO_ICONS) => {
    for (const img of root.querySelectorAll('img[data-app]')) {
      const src = storedIconSrc(img.dataset.app) || VIDEO_ICONS[img.dataset.app];
      if (src && img.src !== src) { img.src = src; img.classList.remove('mini-empty'); }
    }
    if (!Object.keys(VIDEO_ICONS).length) setTimeout(() => { if (root.isConnected) fillLibraryIcons(root); }, 1500);
  }).catch(() => {});
}
function openLibraryApp(app, el) {
  if (Date.now() < suppressPageClickUntil) return;
  const rect = el.getBoundingClientRect();
  const pt = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  fastOpenIcon({ name: app, x: pt.x / innerWidth, y: pt.y / shotH(), r: 30 }, pt);
}

function renderPage() {
  const overlay = $('#page-overlay');
  const content = $('#page-content');
  if (!overlay || !content) return;
  document.body.dataset.homePage = String(homePage);
  if (homePage === 0) {
    overlay.hidden = true;
    overlay.classList.remove('side-page');
    document.body.classList.remove('page-open');
    return;
  }
  overlay.hidden = false;
  document.body.classList.add('page-open');
  content.innerHTML = '';
  const title = document.createElement('h2');
  title.className = 'page-title';
  const hint = document.createElement('p');
  hint.className = 'page-hint';
  if (homePage === 1) {
    // 실제 바탕화면 옆 페이지처럼 제목과 설명 없이, 동치미 아이콘과 검색 표시, 독 폴더만 보여 준다.
    overlay.classList.add('side-page');
    const side = document.createElement('div');
    side.className = 'side-home';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'page-dongchimi';
    btn.setAttribute('aria-label', '동치미');
    const icon = document.createElement('img');
    icon.alt = '';
    icon.src = 'icon-180.png?v=97';
    icon.addEventListener('error', () => { icon.src = 'faces/idle.png?v=97'; }, { once: true });
    const label = document.createElement('span');
    label.textContent = '동치미';
    btn.append(icon, label);
    btn.addEventListener('click', (e) => {
      if (!e.isTrusted) return;   // 합성 클릭은 손가락이 아니다
      if (Date.now() < suppressPageClickUntil) return;
      setFace('happy', 1800);
      say('여기 있어요. 은리예요.', { ms: 2600 });
    });
    const search = document.createElement('button');
    search.type = 'button';
    search.className = 'side-search';
    search.setAttribute('aria-label', '검색');
    search.innerHTML = '<span class="page-dot"></span><span class="page-dot on"></span>';
    search.addEventListener('click', (e) => {
      if (!e.isTrusted) return;
      if (Date.now() < suppressPageClickUntil) return;
      goHomePage(2, -1);
    });
    const dock = document.createElement('div');
    dock.className = 'side-dock';
    for (let col = 0; col < 4; col++) {
      const key = `dock-${col}`;
      const seed = seedFolderFor(key);
      const folderBtn = document.createElement('button');
      folderBtn.type = 'button';
      folderBtn.className = 'side-dock-folder';
      const single = singleAtKey(key);
      folderBtn.setAttribute('aria-label', single ? single.name : (seed && seed.name ? seed.name : '폴더'));
      if (single) {
        folderBtn.classList.add('side-single');
        const mini = document.createElement('img');
        mini.alt = '';
        mini.dataset.app = single.name;
        const singleSrc = storedIconSrc(single.name) || (videoIconsCache && videoIconsCache[single.name]);
        if (singleSrc) mini.src = singleSrc; else mini.classList.add('mini-empty');
        folderBtn.appendChild(mini);
      }
      for (const app of (!single && seed ? seed.apps.filter(Boolean).slice(0, 9) : [])) {
        const mini = document.createElement('img');
        mini.alt = '';
        mini.dataset.app = app;
        const miniSrc = storedIconSrc(app) || (videoIconsCache && videoIconsCache[app]);
        if (miniSrc) mini.src = miniSrc; else mini.classList.add('mini-empty');
        folderBtn.appendChild(mini);
      }
      folderBtn.addEventListener('click', (e) => {
        if (!e.isTrusted) return;   // 합성 클릭으로 폴더(금융 포함)를 열지 않는다
        if (Date.now() < suppressPageClickUntil) return;
        const singleNow = singleAtKey(key);
        if (singleNow) { openLibraryApp(singleNow.name, folderBtn); return; }
        if (!seed || !seed.apps.filter(Boolean).length) return;
        const rect = folderBtn.getBoundingClientRect();
        const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        openFolder({
          kind: 'dock', col, row: -1, x: HOME_COLS[col], y: DOCK_Y, key,
          center, minis: [], knownDock: col === 0, seed,
        }, center);
      });
      dock.appendChild(folderBtn);
    }
    fillLibraryIcons(dock);
    side.append(btn, search, dock);
    content.append(side);
    return;
  }
  overlay.classList.remove('side-page');
  // 실제 앱 보관함처럼 검색 표시와 분류 카드만 보여 주고, 설명 글자는 두지 않는다.
  const search = document.createElement('label');
  search.className = 'library-search';
  search.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5 21 21"></path></svg>';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.placeholder = '앱 보관함';
  searchInput.value = libraryQuery;
  searchInput.setAttribute('aria-label', '앱 보관함 검색');
  searchInput.addEventListener('input', () => {
    libraryQuery = searchInput.value.trim();
    libraryExpanded = '';
    const body = $('#library-body');
    if (!body) return;
    body.innerHTML = '';
    if (libraryQuery) {
      const found = allLibraryApps().filter((app) => app.toLowerCase().includes(libraryQuery.toLowerCase()));
      body.appendChild(found.length ? appGrid(found) : Object.assign(document.createElement('p'), { className: 'library-empty', textContent: '찾은 앱이 없어요.' }));
      fillLibraryIcons(body);
    } else {
      renderPage();
    }
  });
  search.appendChild(searchInput);
  content.appendChild(search);
  const libraryBody = document.createElement('div');
  libraryBody.id = 'library-body';
  content.appendChild(libraryBody);

  const appGrid = (apps) => {
    const grid = document.createElement('div');
    grid.className = 'library-expanded-grid';
    for (const app of apps) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'library-expanded-app';
      const label = document.createElement('span');
      label.textContent = app;
      btn.append(libraryIcon(app, 'library-expanded-icon'), label);
      btn.addEventListener('click', (e) => { if (!e.isTrusted) return; openLibraryApp(app, btn); });
      grid.appendChild(btn);
    }
    return grid;
  };

  if (libraryQuery) {
    const found = allLibraryApps().filter((app) => app.toLowerCase().includes(libraryQuery.toLowerCase()));
    libraryBody.appendChild(found.length ? appGrid(found) : Object.assign(document.createElement('p'), { className: 'library-empty', textContent: '찾은 앱이 없어요.' }));
    fillLibraryIcons(libraryBody);
    return;
  }
  if (libraryExpanded) {
    const found = libraryCategories().find(([name]) => name === libraryExpanded);
    const head = document.createElement('div');
    head.className = 'library-expanded-head';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'library-back';
    back.textContent = '‹ 뒤로';
    back.addEventListener('click', (e) => { if (!e.isTrusted) return; libraryExpanded = ''; renderPage(); });
    const name = document.createElement('h2');
    name.textContent = libraryExpanded;
    head.append(back, name);
    libraryBody.append(head, appGrid(found ? found[1] : []));
    fillLibraryIcons(libraryBody);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'library-grid';
  for (const [name, apps] of libraryCategories()) {
    const wrap = document.createElement('section');
    wrap.className = 'library-category';
    const card = document.createElement('div');
    card.className = 'library-card';
    apps.slice(0, apps.length <= 4 ? 4 : 3).forEach((app) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'library-large-app';
      btn.setAttribute('aria-label', app);
      btn.appendChild(libraryIcon(app, 'library-large-icon'));
      btn.addEventListener('click', (e) => { if (!e.isTrusted) return; openLibraryApp(app, btn); });
      card.appendChild(btn);
    });
    const rest = apps.length <= 4 ? [] : apps.slice(3, 7);
    if (rest.length) {
      const bundle = document.createElement('button');
      bundle.type = 'button';
      bundle.className = 'library-bundle';
      bundle.setAttribute('aria-label', `${name} 펼치기`);
      for (const app of rest) bundle.appendChild(libraryIcon(app, 'library-mini-icon'));
      bundle.addEventListener('click', (e) => {
        if (!e.isTrusted) return;
        if (Date.now() < suppressPageClickUntil) return;
        libraryExpanded = name;
        renderPage();
        overlay.scrollTop = 0;
      });
      card.appendChild(bundle);
    }
    if (!apps.length) { for (let i = 0; i < 3; i++) { const slot = document.createElement('span'); slot.className = 'library-hidden-slot'; card.appendChild(slot); } const bundle = document.createElement('span'); bundle.className = 'library-bundle library-hidden-bundle'; for (let i = 0; i < 4; i++) bundle.appendChild(document.createElement('span')); card.appendChild(bundle); }
    const label = document.createElement('div');
    label.className = 'library-category-label';
    label.textContent = name;
    wrap.append(card, label);
    grid.appendChild(wrap);
  }
  libraryBody.appendChild(grid);
  fillLibraryIcons(libraryBody);
}
function goHomePage(next, direction = 0) {
  next = clamp(next, 0, 2);
  if (next === homePage) return;
  if (homePage === 0 && next > 0 && !homeReturnPos) homeReturnPos = { x: st.x, y: st.y };
  homePage = next;
  disturbBlocks({ descend: false });
  if (homePage !== 2) { libraryExpanded = ''; libraryQuery = ''; }
  const pageEl = $('#page-overlay'); if (pageEl) pageEl.scrollTop = 0;
  lastLibraryScrollTop = 0;
  const shotEl = $('#shot'); if (shotEl) shotEl.style.transform = '';
  // 손가락을 따라간 오프셋은 settle이 부드럽게 되돌린다. 여기서 지우면 위치가 튄다.
  renderPage();
  const overlay = $('#page-overlay');
  if (overlay && homePage !== 0) {
    overlay.classList.remove('page-enter-left', 'page-enter-right');
    void overlay.offsetWidth;
    overlay.classList.add(direction < 0 ? 'page-enter-right' : 'page-enter-left');
    setTimeout(() => overlay.classList.remove('page-enter-left', 'page-enter-right'), 240);
  }
  setFace('happy', 1200);
  // 화면을 옮기면 옛 화면의 걷기 목표는 버리고, 새 화면에서 곧 다시 돌아다닌다.
  st.mode = 'rest'; st.until = performance.now() + 750; pet.classList.remove('walking');
  if (homePage !== 0) nextChatterAt = Math.min(nextChatterAt, performance.now() + 9000);
  if (homePage === 0 && homeReturnPos) {
    const back = homeReturnPos;
    homeReturnPos = null;
    const a0 = area();
    const bx = clamp(back.x, a0.minX, Math.max(a0.minX, a0.maxX));
    const by = clamp(back.y, a0.minY, Math.max(a0.minY, a0.maxY));
    if (petCoverScore(bx, by) > 350) { pickTarget(); travelTo(st.tx, st.ty, { noFly: true }); }
    else travelTo(bx, by, { noFly: true });
  } else {
    const a = area();
    const tx = clamp(innerWidth * 0.58, a.minX, a.maxX);
    const ty = clamp((a.minY + a.maxY) / 2, a.minY, a.maxY);   // 아래쪽 구석이 아니라 가운데로 간다
    travelTo(tx, ty, { noFly: true });
  }
}
let swipeStart = null;
document.addEventListener('pointerdown', (e) => {
  if (!e.isTrusted) return;   // 합성 터치로 옆 화면을 넘기지 않는다
  if (e.target.closest('#settings, #ask, #bubble-actions, .sheet, #pet, #folder-overlay, #onboarding, input, textarea')) return;
  if (openFolderState || layoutDragging) return;
  swipeStart = { x: e.clientX, y: e.clientY, active: false };
}, { capture: true });
document.addEventListener('pointermove', (e) => {
  if (!e.isTrusted) return;   // 합성 이동으로 옆 화면을 넘기지 않는다
  if (!swipeStart || openFolderState || layoutDragging) return;
  const dx = e.clientX - swipeStart.x, dy = e.clientY - swipeStart.y;
  if (Math.hypot(dx, dy) > 18) {
    suppressPageClickUntil = Date.now() + 700;
    suppressPetClickUntil = Date.now() + 700;
  }
  if (!swipeStart.active && Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.4) swipeStart.active = true;
  if (!swipeStart.active) return;
  e.preventDefault();
  st.pageOffsetX = clamp(dx * 0.18, -28, 28);
  st.tilt = clamp(dx / 28, -6, 6);
}, { capture: true, passive: false });
function endSwipe(e) {
  if (e && e.type && !e.isTrusted) return;   // 합성 놓음으로 옆 화면을 넘기지 않는다
  if (layoutDragging || openFolderState) { swipeStart = null; return; }
  if (!swipeStart) return;
  const dx = e.clientX - swipeStart.x;
  const dy = e.clientY - swipeStart.y;
  if (Math.hypot(dx, dy) > 18) {
    suppressPageClickUntil = Date.now() + 700;
    suppressPetClickUntil = Date.now() + 700;
  }
  const wasActive = swipeStart.active;
  swipeStart = null;
  const shot = $('#shot');
  if (shot) shot.style.transform = '';
  const settle = () => {
    st.pageOffsetX *= 0.72;
    st.tilt *= 0.72;
    if (Math.abs(st.pageOffsetX) > 1 || Math.abs(st.tilt) > 0.2) requestAnimationFrame(settle);
    else { st.pageOffsetX = 0; st.tilt = 0; }
  };
  requestAnimationFrame(settle);
  if (!wasActive || Math.abs(dx) < 64) return;
  suppressPetClickUntil = Date.now() + 700;
  suppressPageClickUntil = Date.now() + 700;
  if (dx < 0) goHomePage(homePage + 1, -1);
  else goHomePage(homePage - 1, 1);
}
document.addEventListener('pointerup', endSwipe, { capture: true });
document.addEventListener('pointercancel', endSwipe, { capture: true });
let lastLibraryScrollTop = 0;
$('#page-overlay').addEventListener('scroll', (e) => {
  const top = e.currentTarget.scrollTop;
  const delta = top - lastLibraryScrollTop;
  lastLibraryScrollTop = top;
  if (homePage === 0 || !delta) return;
  st.pageOffsetY = clamp((st.pageOffsetY || 0) - delta * 0.35, -22, 22);
  st.tilt = clamp(delta * 0.12, -7, 7);
}, { passive: true });

// ---------- 바탕화면 영상 가져오기: 기기 안에서만 처리한다 ----------
function videoReviewText(folders) {
  return Object.entries(folders).map(([key, f]) => `${key} ${f.name}: ${(f.apps || []).join(', ')}`).join('\n');
}
function parseVideoReview(text) {
  const out = {};
  for (const line of String(text || '').split('\n')) {
    const m = line.trim().match(/^((?:cell|dock)-[0-9]-[0-9]|dock-[0-9])\s+([^:：]+)[:：]\s*(.*)$/);
    if (!m) continue;
    out[m[1]] = {
      name: m[2].trim(),
      apps: m[3].split(',').map((v) => v.trim()).filter(Boolean).slice(0, 9),
    };
  }
  return out;
}
async function extractVideoFrames(file, onProgress) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    await new Promise((ok, no) => {
      const to = setTimeout(() => no(new Error('video-timeout')), 12000);
      video.onloadedmetadata = () => { clearTimeout(to); ok(); };
      video.onerror = () => { clearTimeout(to); no(new Error('video')); };
    });
    // 아이폰에서는 메타데이터만으로 그림이 준비되지 않는다. 실제 프레임이 올 때까지 기다린다.
    if (video.readyState < 2) {
      await new Promise((ok) => {
        const to = setTimeout(ok, 3000);
        video.onloadeddata = () => { clearTimeout(to); ok(); };
        video.oncanplay = () => { clearTimeout(to); ok(); };
      });
    }
    const rawDuration = Number.isFinite(video.duration) ? video.duration : 0;
    const duration = Math.min(rawDuration || 12, 60);
    const canvas = document.createElement('canvas');
    const small = document.createElement('canvas');
    small.width = 72; small.height = 156;
    const sg = small.getContext('2d', { willReadFrequently: true });
    let prev = null;
    const frames = [];
    const candidates = [];   // 안정 화면 판정이 빗나가도 쓸 후보(가장 덜 흔들린 순간들)
    const seekTo = (t) => new Promise((ok) => {
      let done = false;
      const finish = () => { if (!done) { done = true; ok(); } };
      video.onseeked = finish;
      try { video.currentTime = t; } catch { finish(); return; }
      // seeked가 늦으면 프레임 준비 상태만 보고 진행하되, 빈 그림은 아래에서 거른다.
      setTimeout(finish, 900);
    });
    for (let t = 0.25; t < duration; t += 0.5) {
      await seekTo(t);
      if (!video.videoWidth || video.readyState < 2) { await seekTo(Math.min(t + 0.1, Math.max(0, duration - 0.05))); }
      if (!video.videoWidth || video.readyState < 2) continue;   // 빈 그림으로 실패를 만들지 않는다
      sg.drawImage(video, 0, 0, small.width, small.height);
      const data = sg.getImageData(0, 0, small.width, small.height).data;
      let diff = 1, bright = 0;
      for (let i = 0; i < data.length; i += 16) bright += data[i];
      bright /= (data.length / 16);
      if (prev) {
        let sum = 0;
        for (let i = 0; i < data.length; i += 16) sum += Math.abs(data[i] - prev[i]);
        diff = sum / (data.length / 16) / 255;
      }
      prev = new Uint8ClampedArray(data);
      if (bright < 4) continue;   // 검은 빈 프레임은 후보로도 쓰지 않는다
      const grab = () => {
        const scale = Math.min(1, 780 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.72);
      };
      if (diff < 0.035) frames.push({ t, src: grab(), diff });
      else if (candidates.length < 24 && (candidates.length === 0 || t - candidates[candidates.length - 1].t >= 1)) {
        candidates.push({ t, src: grab(), diff });
      }
      if (onProgress) onProgress(Math.min(1, t / Math.max(duration, 1)));
    }
    // 안정 화면을 못 찾았으면 실패로 끝내지 않고 덜 흔들린 후보로 읽기를 시도한다.
    if (!frames.length && candidates.length) {
      return candidates.sort((a, b) => a.diff - b.diff).slice(0, 14).sort((a, b) => a.t - b.t);
    }
    return frames;
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function importHomeVideo(file) {
  const state = $('#video-state');
  const review = $('#video-review');
  state.textContent = '영상에서 안정된 화면을 뽑는 중이에요';
  const frames = await extractVideoFrames(file, (p) => {
    state.textContent = `영상에서 안정된 화면을 뽑는 중이에요 ${Math.round(p * 100)}%`;
  });
  if (!frames.length) {
    state.textContent = '영상에서 읽을 화면을 찾지 못했어요. 기존 기억으로 계속 쓸게요.';
    review.value = videoReviewText(store.videoFolders || VIDEO_HOME_FOLDERS);
    return false;
  }
  const { readFrameLabels, layoutOfFrame, cropLargeFolderIcons } = await import('./scan.js?v=97');
  const beforeVideo = currentFolders();
  const found = currentFolders();
  let matchedFolders = 0;
  let homeFrame = null;
  const picked = frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 14)) === 0).slice(0, 14);
  for (let i = 0; i < picked.length; i++) {
    const frame = picked[i];
    state.textContent = `폴더와 앱 이름을 읽는 중이에요 ${i + 1}/${picked.length}`;
    try {
      const layout = await layoutOfFrame(frame.src, 390, 844);
      if (!homeFrame && layout && layout.folders && layout.folders.length >= 8) homeFrame = frame;
    } catch { /* 무시 */ }
    let labels = [];
    try { labels = await readFrameLabels(frame.src, 390, 844); } catch { labels = []; }
    const title = labels
      .filter((w) => w.y < 0.24 && w.x < 0.6 && w.h > 0.014)
      .sort((a, b) => b.h - a.h)[0];
    const apps = labels
      .filter((w) => w.y > 0.24 && w.y < 0.78 && w.x > 0.08 && w.x < 0.92)
      .sort((a, b) => (Math.abs(a.y - b.y) > 0.05 ? a.y - b.y : a.x - b.x))
      .map((w) => w.text)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .slice(0, 9);
    if (title && apps.length >= 2) {
      // 폴더 이름이 같아도 안에 든 앱이 가장 많이 겹치는 폴더로 맞춘다.
      // 폴더를 연 화면의 앱 순서를 그대로 기억하므로, 순서가 바뀌어도 자동으로 따라간다.
      let key = null, bestOverlap = -1;
      for (const [k, f] of Object.entries(found)) {
        if (f.name !== title.text) continue;
        const overlap = f.apps.filter((app) => apps.includes(app)).length;
        if (overlap > bestOverlap) { bestOverlap = overlap; key = k; }
      }
      if (!key) key = Object.keys(VIDEO_HOME_FOLDERS).find((k) => !found[k]);
      if (key) {
        matchedFolders += 1;
        found[key] = { name: title.text, apps };
        // 이 폴더로 옮겨 온 앱은 다른 폴더의 옛 자리에서 뺀다.
        for (const [k, f] of Object.entries(found)) {
          if (k === key) continue;
          const after = f.apps.filter((app) => !apps.includes(app));
          if (after.length !== f.apps.length) found[k] = { ...f, apps: after };
        }
      }
      // 폴더가 열린 큰 화면에서 큰 아이콘을 정확히 잘라 선명하게 기억한다.
      try {
        const cropped = await cropLargeFolderIcons(frame.src, apps);
        if (cropped && Object.keys(cropped).length) {
          store.videoIcons = { ...store.videoIcons, ...cropped };
        }
      } catch { /* 아이콘 자르기가 안 되면 이름만 기억한다 */ }
    }
  }
  if (!matchedFolders && !homeFrame) {
    state.textContent = '영상에서 폴더를 읽지 못했어요. 기존 기억으로 계속 쓸게요. 폴더가 크게 열린 화면이 보이는 영상이면 다시 골라 주세요.';
    review.value = videoReviewText(store.videoFolders || VIDEO_HOME_FOLDERS);
    return false;
  }
  const merged = { ...VIDEO_HOME_FOLDERS, ...found };
  // 확인 버튼을 누르지 않아도 바로 기억한다. 아래 글은 틀린 이름만 고칠 때 쓴다.
  store.videoFolders = merged;
  syncFolderIcons(merged, Object.keys(merged), null);
  renderFolderThumbs();
  review.value = videoReviewText(merged);
  state.textContent = '영상 속 폴더와 앱 순서를 자동으로 맞췄어요. 영상은 기기 밖으로 보내지 않았어요.';
  if (homeFrame) {
    try {
      const blob = await (await fetch(homeFrame.src)).blob();
      await importShot(new File([blob], 'home-video-frame.jpg', { type: 'image/jpeg' }));
      applyScreenMode();
      startPicking({ auto: true });
    } catch { /* 바탕 사진은 기존 것을 유지한다 */ }
  } else {
    const details = movedDetailsBetween(beforeVideo, merged);
    if (details.length) {
      closeSettings();
      await playCarryMoves(details);
      say(`옮긴 앱인 ${details.map((m) => m.name).join(', ')}의 자리를 맞췄어요.`, { ms: 4500, speak: false });
    }
  }
  return true;
}

// 이미 기억해 둔 영상 아이콘에 알림 표시가 남아 있으면 시작할 때 지운다.
(async () => {
  try {
    const entries = Object.entries(store.videoIcons);
    if (!entries.length) return;
    const { removeBadgeFromIcon } = await import('./scan.js?v=97');
    const out = {};
    let changed = false;
    for (const [name, src] of entries) {
      const cleaned = await removeBadgeFromIcon(src);
      out[name] = cleaned;
      if (cleaned !== src) changed = true;
    }
    if (changed) {
      store.videoIcons = out;
      if (homePage !== 0) renderPage();
    }
  } catch { /* 지우지 못해도 기본 아이콘은 그대로 쓴다 */ }
})();

let liveWidgetMinute = '';
function updateLiveWidgets() {
  const now = new Date();
  const minuteKey = now.toDateString() + now.getHours() + ':' + now.getMinutes();
  if (minuteKey === liveWidgetMinute) return;
  liveWidgetMinute = minuteKey;
  const monthEl = $('#live-month'), daysEl = $('#live-days'), timeEl = $('#live-time');
  if (!monthEl || !daysEl || !timeEl) return;
  monthEl.textContent = `${now.getMonth() + 1}월`;
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  let html = '일 월 화 수 목 금 토'.split(' ').map((d) => `<span>${d}</span>`).join('');
  for (let i = 0; i < first; i++) html += '<span></span>';
  for (let d = 1; d <= last; d++) html += `<span class="${d === now.getDate() ? 'today' : ''}">${d}</span>`;
  daysEl.innerHTML = html;
  timeEl.textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
}
updateLiveWidgets();
setInterval(updateLiveWidgets, 1000);
function setOnboardingVisible(visible) {
  if (!onboardingEl) return;
  onboardingEl.hidden = !visible;
  if (visible) pauseVoiceForOverlay();
  else resumeVoiceAfterOverlay();
}
function setupOnboarding() {
  const box = $('#onboarding');
  if (!box) return;
  const done = () => { safeSet('dongchimi.onboarded', '1'); setOnboardingVisible(false); };
  $('#onboarding-skip').addEventListener('click', (e) => { if (!e.isTrusted) return; done(); });   // 합성 클릭으로 안내를 닫아 마이크를 되살리지 않는다
  $('#onboarding-photo').addEventListener('click', (e) => { if (!e.isTrusted) return; box.hidden = true; openSettings(); $('#shot-file').click(); });
  $('#onboarding-video').addEventListener('click', (e) => { if (!e.isTrusted) return; box.hidden = true; openSettings(); $('#video-file').click(); });
  const guideBtn = $('#show-guide');
  if (guideBtn) guideBtn.addEventListener('click', (e) => { if (!e.isTrusted) return; closeSettings(); setOnboardingVisible(true); });
  const jumpBtn = $('#jump-clear-data');
  if (jumpBtn) jumpBtn.addEventListener('click', (e) => { if (!e.isTrusted) return;
    const target = $('#clear-all-data');
    if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.focus({ preventScroll: true }); }
  });
  if (localStorage.getItem('dongchimi.onboarded') || store.shot) {
    safeSet('dongchimi.onboarded', '1');
    box.hidden = true;
    return;
  }
  setOnboardingVisible(true);
}
let clearAllArmed = false;
const clearAllBtn = $('#clear-all-data');
if (clearAllBtn) clearAllBtn.addEventListener('click', (e) => { if (!e.isTrusted) return;   // 합성 클릭 두 번으로 모든 기억·설정을 지우지 않는다
  const state = $('#clear-all-state');
  if (!clearAllArmed) {
    clearAllArmed = true;
    clearAllBtn.textContent = '정말 모두 지울까요? 한 번 더 눌러 주세요';
    if (state) state.textContent = '되돌릴 수 없어요.';
    setTimeout(() => { clearAllArmed = false; clearAllBtn.textContent = '모든 기억과 설정 지우기'; }, 6000);
    return;
  }
  try {
    Object.keys(localStorage).filter((k) => k.startsWith('mongle.') || k.startsWith('dongchimi.'))
      .forEach((k) => safeRemove(k));
    sessionStorage.clear();
  } catch { /* 지우기가 막혀도 화면은 새로 시작한다 */ }
  location.reload();
});
// 기기 틀은 화면 모습만 기억한다. 마이크는 이 기억으로 켜지지 않는다.
setDeviceFrame(localStorage.getItem('dongchimi.deviceFrame') || '', { announce: false });
startPet();
setTimeout(showHintBubble, 900);   // 머리 옆 안내 말풍선
setupOnboarding();
migrateLayoutV33();
migrateLayoutV35();
migrateLayoutV36();
migrateLayoutV47();
migrateLayoutV50();
renderFolderThumbs();
cleanStoredShot();
repairKnownDockFolder();
applyPetName();
renderCharacter();
document.body.classList.remove('show-ask', 'typing');
setListenState('마이크 꺼져 있어요 · 은리를 두 번 누르면 들어요');   // 앱을 열 때는 마이크가 꺼진 상태로 시작한다
let restored = false;
try {
  const pos = JSON.parse(sessionStorage.getItem('mongle.pos') || 'null');
  if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.t) && Date.now() - pos.t < 30 * 60 * 1000) {
    const a = area();
    st.x = clamp(pos.x, a.minX, a.maxX); st.y = clamp(pos.y, screenMode() ? a.minY : 0, a.maxY);
    sessionStorage.removeItem('mongle.pos');
    restored = true;
    setTimeout(() => setFace('happy', 1200), 500);
  }
} catch { /* 무시 */ }

// 친구 동치미 초대 링크로 들어온 경우: 방문 확인 화면까지만 보여 준다.
// 한 핸드폰에서 실제로 날아가 함께 노는 것은 서버 연결이 필요한 다음 단계다.
const visitParams = new URLSearchParams(location.search);
const visitCode = visitParams.get('visit');
if (visitCode) {
  const from = (visitParams.get('from') || '친구').slice(0, 12);
  window.history.replaceState(null, '', location.pathname);
  setTimeout(() => {
    if (document.hidden || micSuspended) return;   // 숨긴 뒤 늦게 온 안내는 띄우지 않는다
    st.busy = true;
    setFace('surprised', 1800);
    say(`${from} 동치미가 놀러 왔어요.\n방문을 확인할까요?\n한 핸드폰에서 함께 노는 것은 서버 연결이 필요한 다음 단계예요.`, {
      speak: false,
      actions: [
        { label: '방문 확인', primary: true, run: () => { st.busy = false; setFace('happy', 2200); say(`안녕, ${from}!\n서버 연결이 되면 이 화면에서 같이 놀 수 있어요.`, { ms: 4500, speak: false }); } },
        { label: '닫기', run: () => { st.busy = false; hideBubble(); } },
      ],
    });
  }, 700);
}

// 시리 단축어가 주소에 붙여 보낸 명령 실행 (예: ?cmd=카톡 열어줘)
const startCmd = new URLSearchParams(location.search).get('cmd');
if (startCmd) {
  window.history.replaceState(null, '', location.pathname);   // 새로고침해도 다시 실행되지 않게
  const cleanCmd = stripWakePrefix(startCmd.trim(), petName()).slice(0, 200);   // 동치아 포함
  const cmdGen = micGeneration;
  setTimeout(() => { if (cmdGen === micGeneration && !document.hidden && !micSuspended && !window.__dongchimiUpdatePending && !isSensitiveText(cleanCmd) && !overlayOpen()) say(`“${cleanCmd}”`, { speak: false }); }, 300);
  const tryStartCmd = (attempts) => {
    if (cmdGen !== micGeneration || document.hidden || micSuspended) return;   // 다른 앱에 갔다 돌아온 뒤·설정을 연 뒤 늦게 도착한 명령은 실행하지 않는다
    if (window.__dongchimiUpdatePending) return;   // 새 버전으로 갈아타는 중에는 옛 코드가 명령을 실행하지 않는다(주소는 그대로 넘어간다)
    if (overlayOpen() || updateHold || updateChecking > 0 || window.__dongchimiUpdateChecking) { if (attempts < 14) setTimeout(() => tryStartCmd(attempts + 1), 800); return; }   // cleanCmd는 설정·안내가 닫히고 새 버전 확인이 끝난 뒤에 실행
    handle(cleanCmd);
  };
  setTimeout(() => tryStartCmd(0), 1100);
} else if (!restored) {
  // 교통 안내가 이어지는 중이면 시작 인사 대신 역 도착 확인부터 묻는다.
  setTimeout(() => {
    if (resumeTransit()) return;
    // 시작 인사가 듣기 말풍선(듣고 있어요)을 덮지 않게, 이미 듣는 중이면 건너뛴다.
    if (hearing() || bubble.classList.contains('show')) return;
    say('아이콘을 누르면 바로 열어 드릴게요. 말로 하려면 저를 두 번 눌러 주세요.', { ms: 3500, speak: false });
  }, 600);
}
// 키보드가 닫힌 뒤 화면이 밀려 있으면 제자리로
document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) window.scrollTo(0, 0); }, 80));

// 아이폰이 그래도 확대했으면 바로 원래 크기로 (화면 설정을 다시 적용하면 확대가 풀림)
const vpMeta = document.querySelector('meta[name=viewport]');
const vpBase = vpMeta ? vpMeta.content : '';
function resetZoom() {
  if (!vpMeta || !window.visualViewport || visualViewport.scale <= 1.01) return;
  vpMeta.content = vpBase + ', minimum-scale=1';
  setTimeout(() => { vpMeta.content = vpBase; window.scrollTo(0, 0); }, 60);
}
if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(resetZoom, 120));
document.addEventListener('focusout', () => setTimeout(resetZoom, 150));
// 사진 모드에서 화면이 위아래로 밀리지 않게
addEventListener('scroll', () => { if (screenMode() && !document.activeElement.matches('input') && scrollY) window.scrollTo(0, 0); });

// ---------- 새 버전 자동 받기 ----------
// 홈 화면 앱은 옛 화면을 오래 들고 있어서, 열 때마다 새 버전이 있는지 보고 있으면 새로 불러옴
const MY_VER = (new URL(import.meta.url).searchParams.get('v')) || '';
$('#ver').textContent = MY_VER ? 'v' + MY_VER : '';
async function clearAppCaches() {
  // 옛 서비스 워커·캐시가 옛 index/app.js를 계속 주면 새 코드가 영영 안 뜬다. 모두 비운다.
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch { /* 무시 */ }
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch { /* 무시 */ }
}
async function checkUpdate(fromReturn = false) {
  // 다른 앱에 갔다 돌아온 뒤의 확인이면, 숨김 신호를 놓쳤어도 무장부터 푼다.
  // 안 풀면 확인이 끝난 뒤 직접 켠 적 없는 이름 호출이 저절로 다시 켜진다.
  if (fromReturn) { disarmWake(); pendingDirectListen = null; }
  updateChecking += 1;   // 확인이 끝날 때까지 마이크를 새로 켜지 않는다
  // 서비스 워커가 넘어받는 등 확인이 시작될 때 이미 듣고 있으면, 옛 코드로 계속 듣지 않게 먼저 멈춘다.
  // 무장은 풀지 않는다. 확인이 끝나고 새 버전이 없으면 직접 켠 뜻대로 다시 듣는다.
  if (liveRecognizers.size || liveMicStreams.size) {
    stopAllMic();
    if (pendingDirectListen) pendingDirectListen.gen = micGeneration;   // 확인 중 직접 누른 예약 듣기는 버리지 않는다
  }
  const ctrl = ('AbortController' in window) ? new AbortController() : null;
  const abortTimer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch { /* 무시 */ } }, 8000) : null;   // 답이 없으면 확인을 끊는다(마이크가 영영 막히지 않게)
  try {
    const html = await (await fetch('index.html?t=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })).text();
    const m = html.match(/app\.js\?v=(\d+)/);
    if (!m || !MY_VER) return;
    if (Number(m[1]) <= Number(MY_VER)) { sessionStorage.removeItem('mongle.upd'); return; }   // 최신이거나 서버가 옛 버전이면 내리지 않는다
    if (startCmd) {
      // 시리 명령 실행 중이어도 옛 코드가 이름 호출을 시작하지 않게 보류하고 끈다.
      window.__dongchimiUpdatePending = true; updateHold = true; suspendMic();
      return;
    }
    // 버전이 다르면 강제로 새로 받는다. 한 번으로 안 바뀌면(옛 캐시가 또 주면)
    // 캐시·서비스 워커를 비우고 다시 받는다. 무한 새로고침은 세 번까지만 막는다.
    const prev = sessionStorage.getItem('mongle.upd') || '';
    const [prevVer, prevTry] = prev.split(':');
    const tries = prevVer === m[1] ? Number(prevTry || 0) : 0;
    if (tries >= 3) {
      // 캐시 때문에 새 코드로 못 갈아탄 상태: 옛 코드가 마이크를 켜지 않게 보류하고 끈다.
      window.__dongchimiUpdatePending = true; updateHold = true; suspendMic();
      return;
    }
    sessionStorage.setItem('mongle.upd', `${m[1]}:${tries + 1}`);
    window.__dongchimiUpdatePending = true; updateHold = true;
    suspendMic();   // 새로 불러오기 전에 마이크부터 끈다. 새로 불러오기가 막혀도 옛 마이크는 다시 켜지지 않는다
    if (tries >= 1) await clearAppCaches();
    location.replace(location.pathname + '?u=' + m[1] + '&t=' + Date.now());
  } catch { /* 인터넷 없으면 그냥 씀 */ } finally {
    if (abortTimer) clearTimeout(abortTimer);
    updateChecking = Math.max(0, updateChecking - 1);
    if (updateChecking === 0 && !window.__dongchimiUpdatePending && micForeground()) {
      if (wakeArmed) scheduleWake(250);   // 직접 켠 이름 호출만 확인 뒤에 다시 듣는다
      tryPendingDirectListen();
    }
  }
}
checkUpdate();
document.addEventListener('visibilitychange', (e) => { if (e.isTrusted && !document.hidden) checkUpdate(true); });   // 합성 신호로 새 버전 확인을 돌려 듣기를 끊었다 되살리지 않는다. 돌아온 뒤 확인은 무장을 푼다

// ---------- 음성 점검 (설정) ----------
// 어디서 막히는지 폰에서 직접 확인: ① 마이크 소리 ② 말을 글자로 ③ 몽글이 목소리
$('#diag-run').addEventListener('click', async (e) => {
  if (!e.isTrusted) return;   // 합성 클릭으로 점검 마이크를 켜지 않는다
  const list = $('#diag'), btn = $('#diag-run');
  const line = (t) => { const li = document.createElement('li'); li.textContent = t; list.appendChild(li); return li; };
  list.innerHTML = '';
  if (updateHold || updateChecking > 0 || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || !micForeground() || sensitiveFolderOpen()) {
    line('새 버전 확인 중이거나 화면이 앞에 있지 않아 점검을 시작하지 않았어요. 잠깐 뒤에 다시 눌러 주세요.');
    return;
  }
  btn.disabled = true; diagRunning = true;
  stopWake(); exitCmdMode();
  const gen = micGeneration;   // 숨기거나 설정을 닫으면 이 점검이 무효가 되고 마이크를 바로 끈다
  const diagAlive = () => gen === micGeneration && micForeground() && diagRunning && !sensitiveFolderOpen();   // 점검 중 금융 폴더로 바뀌면 다음 단계 마이크·목소리를 시작하지 않는다
  line(`화면: ${navigator.standalone ? '홈 화면 앱' : '사파리'} · 말 알아듣기 기능: ${Rec ? '있음' : '없음'}`);
  // ① 마이크 소리
  const l1 = line('① 마이크: 3초 동안 아무 말이나 해 주세요…');
  try {
    const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
    registerMicStream(ms, gen);   // 숨긴 뒤 늦게 도착한 스트림은 그 자리에서 트랙을 끈다
    if (!diagAlive()) { stopMicTracks(); throw new Error('점검을 멈췄어요'); }
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    diagAudioCtx = ac;
    const an = ac.createAnalyser(); ac.createMediaStreamSource(ms).connect(an);
    const buf = new Float32Array(an.fftSize); let peak = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < 3000 && diagAlive()) {
      an.getFloatTimeDomainData(buf);
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
      await new Promise((r) => setTimeout(r, 50));
    }
    stopMicTracks();
    l1.textContent = peak > 0.02 ? `① 마이크: 소리 들림 ✓ (크기 ${peak.toFixed(2)})` : `① 마이크: 소리가 거의 안 들려요 ✗ (크기 ${peak.toFixed(3)})`;
  } catch (e) { l1.textContent = `① 마이크: 열 수 없음 ✗ (${e.name || e})`; }
  if (!diagAlive()) { stopMicTracks(); btn.disabled = false; diagRunning = false; return; }
  // ② 말을 글자로
  const l2 = line("② 말 알아듣기: '안녕 은리야'라고 말해 주세요…");
  if (!Rec) { l2.textContent = '② 말 알아듣기: 이 화면에는 기능이 없어요 ✗'; }
  else {
    await new Promise((resolve) => {
      const r = new Rec(); diagRec = r; r.lang = 'ko-KR'; r.interimResults = true;
      let got = '', err = '', started = false;
      const stop = setTimeout(() => { try { r.stop(); } catch { /* 무시 */ } }, 7000);
      const diagT0 = performance.now();
      const bail = setInterval(() => {   // 숨기면 종료 신호를 기다리지 않고 점검을 끝낸다
        if (!diagAlive()) { clearInterval(bail); clearTimeout(stop); stopRecognition(r); resolve(); return; }
        // 종료 신호가 영영 오지 않아도 점검이 고착되지 않게 9초에서 끝낸다.
        if (performance.now() - diagT0 > 9000) {
          clearInterval(bail); clearTimeout(stop); stopRecognition(r);
          if (diagRec === r) diagRec = null;
          l2.textContent = got ? l2.textContent : '② 말 알아듣기: 글자가 안 왔어요 ✗ (종료 신호 없음)';
          resolve();
        }
      }, 200);
      r.onstart = () => { if (!diagAlive()) { stopRecognition(r); return; } started = true; };   // 숨긴 뒤 늦게 켜진 점검 인식기도 그 자리에서 끈다
      r.onresult = (e) => { if (!diagAlive()) return; got = [...e.results].map((x) => x[0].transcript).join(''); l2.textContent = isSensitiveText(got) ? '② 말 알아듣기: ****' : `② 말 알아듣기: "${got}"`; };
      r.onerror = (e) => { if (!diagAlive()) return; err = e.error || 'error'; };   // 숨긴 뒤 늦게 온 점검 오류는 쓰지 않는다
      r.onend = () => {
        if (diagRec === r) diagRec = null;
        clearTimeout(stop); clearInterval(bail);
        if (!diagAlive()) { resolve(); return; }   // 숨긴 뒤·설정을 닫은 뒤 늦게 온 종료 신호로 점검 결과를 되살리지 않는다
        l2.textContent = got ? (isSensitiveText(got) ? '② 말 알아듣기: 들렸어요 (****) ✓' : `② 말 알아듣기: "${got}" ✓`) : `② 말 알아듣기: 글자가 안 왔어요 ✗ (${err || (started ? '시작은 됨, 결과 없음' : '시작 안 됨')})`;
        resolve();
      };
      trackRecognizer(r);
      try { r.start(); } catch (e) { liveRecognizers.delete(r); l2.textContent = `② 말 알아듣기: 시작 못 함 ✗ (${e.name || e})`; clearTimeout(stop); clearInterval(bail); resolve(); }
    });
  }
  if (!diagAlive()) { stopMicTracks(); btn.disabled = false; diagRunning = false; return; }
  // ③ 몽글이 목소리
  const l3 = line('③ 목소리: 몽글이가 말해요. 들리는지 들어 보세요…');
  await new Promise((resolve) => {
    const seq = ++talkSeq;
    const a = playProducedLine(EUNRI_VOICE_LINES.greeting, seq);
    const to = setTimeout(() => { clearInterval(bail); l3.textContent = '③ 목소리: 시작 안 됨 ✗ (무음 모드면 안 들려요)'; resolve(); }, 6000);
    const bail = setInterval(() => { if (!diagAlive()) { clearInterval(bail); clearTimeout(to); stopProducedVoice(); resolve(); } }, 200);
    a.onended = () => { clearTimeout(to); clearInterval(bail); l3.textContent = '③ 목소리: 제작된 은리 목소리 말하기 끝남 — 소리가 안 들렸으면 무음 스위치·볼륨 확인'; resolve(); };
    a.onerror = () => { clearTimeout(to); clearInterval(bail); l3.textContent = '③ 목소리: 오류 ✗'; resolve(); };
  });
  line('이 목록을 캡처해서 보내 주시면 원인을 알 수 있어요.');
  btn.disabled = false; diagRunning = false;
  if (gen === micGeneration && micForeground() && !overlayOpen()) scheduleWake(700);   // 숨긴 뒤·설정이 열린 채로는 다시 켜지 않는다(닫을 때 이어 듣는다)
});

document.addEventListener('keydown', (e) => {
  if (!e.isTrusted) return;   // 합성 키로 설정·폴더를 닫아 마이크를 되살리지 않는다
  if (e.key !== 'Escape') return;
  const onboarding = $('#onboarding');
  if (onboarding && !onboarding.hidden) { safeSet('dongchimi.onboarded', '1'); setOnboardingVisible(false); return; }
  if (sheet.classList.contains('open')) { closeSettings(); return; }
  if (openFolderState) { closeFolder(); return; }
  if (homePage !== 0) { goHomePage(0, 1); return; }
  closeKeyboard();
});

// 인터넷이 끊겨도 저장된 화면으로 열리게 하고, 끊긴 사실을 알려 준다.
addEventListener('offline', () => showToast('인터넷이 끊겼어요. 저장된 화면으로 계속 쓸 수 있어요.'));
addEventListener('online', () => showToast('인터넷이 다시 연결됐어요.'));
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', async () => {
    try {
      // updateViaCache:'none'이라 서비스 워커 파일 자체는 HTTP 캐시를 거치지 않고 확인한다.
      const reg = await navigator.serviceWorker.register('sw.js?v=97', { updateViaCache: 'none' });
      reg.update().catch(() => {});
    } catch { /* 오프라인 껍데기가 없어도 앱은 그대로 쓴다 */ }
  });
  // 새 서비스 워커가 페이지를 넘겨받으면 한 번만 새로 불러 최신 코드로 맞춘다.
  let swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (swReloaded || document.hidden) return;
    swReloaded = true;
    checkUpdate();
  });
}

// 대파 AI 기본 모션: 1분 이상 터치가 없으면 왼쪽 발바닥을 들고 하품하며 고유번호를 보여 준다.
// 음성 "발바닥 보여 줘"도 같은 동작이다. 금융·결제·비밀번호 폴더·숨김·설정 중에는 실행하지 않는다.
// 터치하면 즉시 멈춘다. 마이크를 켜지 않는다.
let soleBadge = null, soleUntil = 0, soleRaf = 0;
function hideSole() {
  soleUntil = 0;
  if (st.act && st.act.kind === 'yawn') st.act = null;   // 터치하면 하품 모션도 바로 멈춘다
  if (soleBadge) soleBadge.style.display = 'none';
  if (soleRaf) { cancelAnimationFrame(soleRaf); soleRaf = 0; }
  if (!document.body.classList.contains('carrying')) st.tilt = 0;
}
function placeSoleBadge() {
  if (!soleBadge || performance.now() >= soleUntil) { hideSole(); return; }
  if (document.hidden || sensitiveFolderOpen()) { hideSole(); return; }   // 숨기거나 금융 폴더가 열리면 그 자리에서 감춘다
  const r = pet.getBoundingClientRect();
  // 왼쪽 발 자리(화면 기준 왼쪽 아래)에 고유번호를 작게 새긴 것처럼 붙인다.
  soleBadge.style.left = Math.max(2, r.left + r.width * 0.10) + 'px';
  soleBadge.style.top = Math.min(innerHeight - 22, r.bottom - 20) + 'px';
  soleRaf = requestAnimationFrame(placeSoleBadge);
}
function showSole(ms = 3400) {
  if (document.hidden || sensitiveFolderOpen() || overlayOpen()) return false;
  if (!soleBadge) {
    soleBadge = document.createElement('span');
    soleBadge.textContent = '000003';
    soleBadge.setAttribute('aria-hidden', 'true');
    soleBadge.style.cssText = 'position:fixed;z-index:60;pointer-events:none;display:none;'
      + 'padding:1px 5px;border-radius:999px;background:rgba(255,248,238,.92);color:#7a5a3a;'
      + 'font:700 10px/1.5 system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 1px 4px rgba(0,0,0,.18);transform:rotate(-9deg)';
    document.body.appendChild(soleBadge);
  }
  soleBadge.style.display = 'block';
  soleUntil = performance.now() + ms;
  st.tilt = -9;   // 왼쪽 발을 든 것처럼 몸을 기울인다(tick이 pet transform에 반영)
  // 하품하며 왼쪽 발바닥을 보여 준다. 업무·점프·블록 등반 중에는 몸짓으로 끊지 않는다.
  if (!st.jump && !blockTrip && (!st.busy || hearing())) {
    const now = performance.now();
    st.act = { kind: 'yawn', dir: 1, t0: now, until: now + Math.min(ms, 2200) };
    st.until = Math.max(st.until || 0, st.act.until);
  }
  if (!soleRaf) soleRaf = requestAnimationFrame(placeSoleBadge);
  return true;
}
window.__daepaShowSole = () => showSole();
(function () {
  let lastTouchAt = Date.now(), lastYawnAt = 0;
  for (const t of ['pointerdown', 'touchstart', 'keydown']) {
    document.addEventListener(t, (e) => { if (!e.isTrusted) return; lastTouchAt = Date.now(); hideSole(); }, { passive: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hideSole(); });
  addEventListener('pagehide', hideSole);
  setInterval(() => {
    const now = Date.now();
    if (document.hidden || sensitiveFolderOpen() || overlayOpen()) return;
    if (now - lastTouchAt < 60000 || now - lastYawnAt < 60000) return;
    if (hearing() || st.busy || pending || picking || learning || st.jump || blockTrip || bubble.classList.contains('show')) return;   // 듣기·업무 중에는 하품으로 끊지 않는다
    lastYawnAt = now;
    if (showSole(3000)) { setFace('sad', 1800); say('하암… 왼쪽 발바닥 000003이에요.', { ms: 3000, speak: false }); }
  }, 5000);
})();
