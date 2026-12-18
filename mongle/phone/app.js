// 동치미 폰 버전: 화면 안에서 돌아다니고, 말을 알아듣고, 앱을 열어 줌
import { isWake, isSensitiveText, callName, wakeForms, wakeCallForms, wakeBareForms, wakeRegexSource, stripWakePrefix, CHARACTERS, assignCharacter, nextCharacter, parseLocal, parseDailyChat, isNegatedCommand, formatWorldClock, formatCalendar, appUrl, appFallback, searchUrl, kakaoShortcutUrl, APP_NAMES, normName, aliasesOf, urlForName, fallbackForName, snapName, findApp, parseMemory, busStopFor, busStationUrl, busRouteUrl, busStopMapUrl, subwayUrl, nearbyTransitUrl, TRANSIT_STATION, SUBWAY_DIRECTIONS, BLOCK_STABLE_MS, isSensitiveName, filterBlocks, createBlockTracker, planBlockPath, reachableBlockIds, chooseBubbleSpot, faceForAction, jumpEase, jumpLift, jumpSquash, landSquash, approachSpeed, restDuration, chooseAliveKind, PLACE_STAY_MS, stayKinds, planTravel, featureEnabled, formatCalcResult, formatDateTime, playResult, formatDday, pickResult, daysUntilNextWeekday, weekdayOffsetDays, DEVICE_FRAMES, deviceFrameRect, deviceSafeArea, resolveViewImage } from './commands.js?v=155';
import { FACE_3D } from './faces3d.js?v=155';
import { QUAD_FRAMES } from './quad.js?v=164';

// 공통 대파 AI 모델: 루나와 은리는 같은 움직임·표정·자율 행동을 쓰고,
// 대표 캐릭터는 루나(은결 고양이)·고유번호 000001이다.
const VER = '155';            // 표정 그림·코드 캐시를 한꺼번에 새로 받게 하는 버전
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
function isMinorError(event) {
  // v155: 그림·영상 같은 자원 로딩 오류, 중단된 요청, ResizeObserver 알림은
  // 앱이 고장 난 게 아니므로 '잠깐 문제가 생겼지만' 문구를 띄우지 않는다.
  try {
    const target = event && event.target;
    if (target && target !== window && target !== document && target.tagName) return true;
    const reason = event && (event.reason || event.error);
    const msg = String((reason && (reason.message || reason.name)) || (event && event.message) || '');
    if (/ResizeObserver loop|AbortError|aborted|Load failed|Failed to fetch|NetworkError|service ?worker/i.test(msg)) return true;
    if (event && event.type === 'unhandledrejection' && !msg) return true;
  } catch { return true; }
  return false;
}
function recoverFromError(event) {
  if (isMinorError(event)) return;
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
// v167: 루나·알약·말풍선은 화면에 하나씩만 둔다. 옛 캐시·복원 과정에서 같은 요소가
// 겹쳐 생기면 뒤에 생긴 것을 지워 두 마리로 보이지 않게 한다.
for (const sel of ['#pet', '#guide-pill', '#bubble']) {
  document.querySelectorAll(sel).forEach((el, i) => { if (i > 0) el.remove(); });
}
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
  if (!guidePillW) guidePillW = guidePill.offsetWidth || 150; // v142: 매 프레임 재면 레이아웃이 끊긴다. 너비는 캐시하고 화면이 바뀔 때만 다시 잰다
  const cx = st.x - sb.left + (st.pageOffsetX || 0) + W / 2;          // 몸 중심 바로 아래
  // v142: 발은 상자 아래(st.y+H)에 있다. 예전 식은 발보다 16px 위에 붙어 망토·발에 겹쳐 가려졌다.
  const top = st.y - sb.top + (st.pageOffsetY || 0) + H + 5 - (st.liftVisual || 0) * petScaleNow();
  const x = clamp(cx, guidePillW / 2 + 8, Math.max(guidePillW / 2 + 8, sb.w - guidePillW / 2 - 8));
  const y = clamp(top, 8, Math.max(8, sb.h - 34));
  setStyle(guidePill, 'transform', `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateX(-50%)`);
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
  try { hideHintBubble(); } catch { /* 초기화 전이면 그대로 */ }
  try { invalidateLayoutCache(); } catch { /* 초기화 전이면 그대로 */ }
  // 두 번 누른 손가락 동작 안에서 바로 초점을 줘야 아이폰 키보드가 올라온다
  input.focus();
  return true;
}

// 루나 그림(8방향+표정)을 바로 붙인다. 옛 후드 코드 그림은 쓰지 않는다.
const FACES = ['idle', 'listen', 'think', 'happy', 'sad', 'surprised'];
const VIEWS_EARLY = ['front', 'front_left_45', 'sideLeft', 'back_left_45', 'back', 'back_right_45', 'sideRight', 'front_right_45'];
// v144: 방향·표정 그림을 시작하자마자 한꺼번에 풀면 아이폰이 눌려 움직임이 끊긴다.
// 화면이 한가할 때 한 장씩만 미리 풀어 둔다.
(function preloadFacesSlowly() {
  const keys = VIEWS_EARLY.concat(['listen', 'happy']).filter((f) => FACE_3D[f]);   // v147: 자주 쓰는 그림만, 나머지는 쓸 때 푼다
  let i = 0;
  const step = () => {
    if (i >= keys.length) return;
    // v147: 걷는 중 그림을 풀면 그 프레임이 끊긴다. 멈춰 있을 때만 한 장씩 푼다.
    if (typeof st !== 'undefined' && (st.mode === 'walk' || st.jump)) { setTimeout(step, 700); return; }
    const im = new Image(); im.src = FACE_3D[keys[i++]];
    const next = () => setTimeout(step, 900);
    if (im.decode) im.decode().then(next, next); else next();
  };
  setTimeout(() => { if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 4000 }); else step(); }, 5000);   // v147: 첫 움직임이 자리 잡은 뒤에 시작한다
})();
// v163: 네 발 그림도 한꺼번에 풀지 않고, 멈춰 있을 때 한 장씩 미리 풀어 둔다.
(function preloadQuadSlowly() {
  const srcs = Object.values(QUAD_FRAMES).flat();
  let i = 0;
  const step = () => {
    if (i >= srcs.length) return;
    if (typeof st !== 'undefined' && (st.mode === 'walk' || st.jump)) { setTimeout(step, 700); return; }
    const im = new Image(); im.src = srcs[i++];
    const next = () => setTimeout(step, 350);
    if (im.decode) im.decode().then(next, next); else next();
  };
  setTimeout(step, 2500);
})();
let faceImg = document.createElement('img');
faceImg.className = 'mongle-img';
faceImg.alt = ''; faceImg.draggable = false;
faceImg.addEventListener('contextmenu', (e) => e.preventDefault());
faceImg.dataset.key = 'idle';
faceImg.src = FACE_3D.idle;
let faceImgFailed = false;
const brokenFaceKeys = new Set();   // 깨진 표정·45도 그림만 따로 기억한다
faceImg.onerror = () => {
  const brokenKey = faceImg && faceImg.dataset.key;
  if (brokenKey && brokenKey.startsWith('quad-')) { quadBroken = true; applyPetImage(); return; }   // 네 발 그림이 깨지면 두 발 그림으로 돌아간다
  if (brokenKey) brokenFaceKeys.add(brokenKey);
  if (brokenKey && brokenKey !== 'idle' && !brokenFaceKeys.has('idle')) { applyPetImage(); return; }
  faceImgFailed = true; faceImgActive = false;   // 기본 그림까지 깨지면 빈 몸으로 두지 않고 안내만 남긴다
};
faceImgActive = true;
flip.classList.remove('left');   // 방향 그림과 거울 뒤집기를 겹치지 않는다
hop.appendChild(faceImg);
hop.querySelectorAll('img.mongle-img').forEach((el) => { if (el !== faceImg) el.remove(); });   // v167: 루나 그림은 한 장만

// ---------- 설정 (이 폰에만 저장) ----------
// 저장 공간이 가득 차도 명령과 초기화가 멈추지 않게, 모든 저장은 실패를 삼킨다.
function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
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
  // API 키는 오래 남기지 않는다: 예전 저장본은 지우고, 이번 화면에서만 잠깐 보관한다.
  get key() { safeRemove('mongle.key'); try { return sessionStorage.getItem('mongle.key') || ''; } catch { return ''; } },
  set key(v) { safeRemove('mongle.key'); try { v ? sessionStorage.setItem('mongle.key', v) : sessionStorage.removeItem('mongle.key'); } catch { /* 보관 실패 시 키 없이 동작 */ } },
  get voice() { return safeGet('mongle.voice') !== 'off'; },
  set voice(v) { safeSet('mongle.voice', v ? 'on' : 'off'); },
  get shortcut() { return safeGet('mongle.shortcut') === 'on'; },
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
  get shot() { try { return localStorage.getItem('mongle.shot') || ''; } catch { return ''; } },
  get wake() { try { return localStorage.getItem('mongle.wake') === 'on'; } catch { return false; } },   // 기본 꺼짐: 설정에서 이름 호출을 직접 켠 경우에만 계속 듣는다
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
    let saved = null; try { saved = localStorage.getItem('dongchimi.petName'); } catch { saved = null; }
    // v124: 대표 캐릭터를 루나로 교체. 옛 기본 이름(은리·딸기 등)만 루나로 바꾸고,
    // 사용자가 직접 지은 다른 이름은 유지한다.
    if (!safeGet('dongchimi.lunaV124')) {
      safeSet('dongchimi.lunaV124', '1');
      if (!saved || ['몽글이','호랑이','딸기','은리'].includes(saved)) {
        safeSet('dongchimi.petName', '루나');
        return '루나';
      }
    }
    const name = typeof saved === 'string' ? saved.trim().slice(0, 12) : '';
    return name || '루나';
  },
  set petName(v) { v ? safeSet('dongchimi.petName', v) : safeRemove('dongchimi.petName'); },
  // 생년월일은 이 기기 안에만 저장한다. 밖으로 보내지 않는다.
  get birth() {
    const v = safeGet('dongchimi.birth') || '';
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
    const v = safeGet('mongle.busdir') || '';
    return v === 'guro' || v === 'on' ? v : '';
  },
  set busdir(v) { v ? safeSet('mongle.busdir', v) : safeRemove('mongle.busdir'); },
};

// v160: 실제 앱 로고·이름은 공개 화면(다운로드 전 창·미리보기·남에게 보여 주는 화면)에서는 가린다.
// 개인폰 홈 화면 앱으로 열고, 사용자가 자기 배경 사진/영상에서 앱·폴더 클릭을 직접 넣은 뒤에만
// 그 개인폰 안에서 앱과 이름이 보인다. 넣은 자료는 이 기기 안에만 저장된다.
function isStandaloneHome() {
  return !!navigator.standalone || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
}
function personalAppsVisible() {
  try { return isStandaloneHome() && !!store.shot; } catch { return false; }
}

// ---------- 캐릭터 이름 ----------
const petName = () => store.petName;
const petCall = () => callName(petName());
function applyPetName() {
  const label = $('#pet-name-label');
  if (label) label.textContent = petName() + ' · 은결';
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
const TURN_STEP_MS = 62;   // v118: 45도 한 칸 62ms(46~95ms 범위). 앞→옆 두 칸 약 124ms, 중간 45도 그림을 그대로 거친다
// v114 빠른 사용자: 스크롤·터치가 연달아 오면 한동안 빠른 모드다. 회전 42ms, 뛰기 보폭·박자↑.
let fastUntil = 0, lastFastInputAt = 0, fastInputStreak = 0;
const isFastUser = () => performance.now() < fastUntil;
const turnStepMs = () => isFastUser() ? 46 : TURN_STEP_MS;
const directedTurnStepMs = () => (typeof st !== 'undefined' && st.groundTrip) ? 38 : turnStepMs();   // v162: 터치·폴더로 갈 때 방향 전환도 빠르게
function noteFastInput(force = false) {
  const now = performance.now();
  fastInputStreak = now - lastFastInputAt < 900 ? fastInputStreak + 1 : 0;
  lastFastInputAt = now;
  if (force || fastInputStreak >= 2) fastUntil = now + 6000;
}
// 거리별 속도 3단계(전체 거리로 정한다): 가까우면 작은 깡충으로 걷고,
//  조금 멀면 큰 깡충으로 빠르게 걷고, 많이 멀면 더 큰 깡충으로 뛰며 공중 시간이 길다.
// 단계마다 보폭·한 깡충 시간·공중 비율·뜀 높이·웅크림/착지 눌림(다리·몸 오르내림)·기울임·
// 귀/망토 흔들림(lag)이 함께 달라져, 그림만 빠르게 미끄러지지 않는다. 땅에 닿은 동안 위치 고정.
// 루나 공통 모델 거리별 3단계: 200px 이하 걷기(64px/s), 201~450px 빠른 걸음(108px/s), 450px 초과 뛰기(168px/s).
// 보폭 42/58/78px, 뜀 높이 14/22/32px, 웅크림 구간은 빠를수록 짧아진다. 공중에서만 전진한다.
const GAIT_PACES = [
  { name: 'walk', stride: 42, hopDur: 656, crouch: 0.22, air: 0.42, lift: 14, squash: 0.11, stretch: 0.06, tilt: 3.5, sway: 1.0, lag: 0.016, lagMax: 3.5 },
  { name: 'fast', stride: 58, hopDur: 537, crouch: 0.16, air: 0.52, lift: 22, squash: 0.15, stretch: 0.09, tilt: 6, sway: 1.6, lag: 0.020, lagMax: 5 },
  { name: 'run', stride: 78, hopDur: 464, crouch: 0.10, air: 0.62, lift: 32, squash: 0.19, stretch: 0.13, tilt: 9, sway: 2.4, lag: 0.024, lagMax: 7 },
];
const paceForDistance = (d) => isFastUser() ? (d <= 140 ? 0 : d <= 320 ? 1 : 2) : (d <= 200 ? 0 : d <= 450 ? 1 : 2); // 가까우면 걷고, 조금 멀면 빠르게 걷고, 많이 멀면 뛴다 // 빠른 사용자는 더 일찍 빠른 걸음·뛰기
// v155: 폴더·아이콘을 열러 직접 가는 이동은 산책보다 빠르게 한다.
// 가까우면 걷고(120px 이하), 조금 멀면 빠른 걸음(260px 이하), 너무 멀면 뛴다.
const directedPace = (d) => d <= 90 ? 0 : d <= 200 ? 1 : 2;   // v162: 터치·폴더로 직접 갈 때는 더 일찍 빠른 걸음·뛰기로 바꾼다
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
// v163: 루나는 고양이라 이동할 때는 네 발로 걷고 뛰고, 도착해 안내·대화할 때는
// 두 발로 서서 말한다. 네 발 박자는 이동한 거리로 넘겨 발이 땅에서 미끄러지지 않게 한다.
let quadFrame = 0, quadDist = 0, quadLastX = null, quadLastY = null, petImageSig = '', quadBroken = false;
let quadLastMovedAt = 0;
function isStandaloneApp() {
  try { return !!navigator.standalone || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches); }
  catch { return false; }
}
function browserPreview() {
  // v164: 링크로 연 브라우저 화면에서만 몸이 깨져 보였다. 홈 화면 앱 모습은 건드리지 않는다.
  try { return !isStandaloneApp() && !document.body.classList.contains('screen-mode'); }
  catch { return false; }
}
function quadMoving() {
  try {
    if (typeof st === 'undefined' || !st) return false;
    if (st.jump || (typeof blockTrip !== 'undefined' && !!blockTrip)) return true;
    if (st.mode !== 'walk') return false;
    // v167: 걷는 동안 웅크림·착지로 잠깐 멈춰도 네 발 자세를 유지한다.
    // 짧은 시간 기준으로 두 발 그림과 오가면 사라졌다 나타나는 것처럼 보인다.
    return true;
  } catch { return false; }
}
function quadImage() {
  if (quadBroken || !quadMoving()) return null;
  const pace = st.jump ? 2 : (st.pace || 0);
  // v164: 브라우저 미리보기에서는 앞·뒤 네 발 그림의 몸통·다리가 갈라져 보여,
  // 그 방향만 몸이 하나로 붙은 두 발 그림으로 보여 준다. 옆·45도는 네 발 교차 그대로다.
  if (browserPreview() && (currentView === 'front' || currentView === 'back')) return null;
  let view = currentView, mirror = false;
  if (view === 'sideLeft') { view = 'sideRight'; mirror = true; }
  else if (view === 'front_left_45') { view = 'front_right_45'; mirror = true; }
  else if (view === 'back_left_45') { view = 'back_right_45'; mirror = true; }
  const setName = (view === 'sideRight' && pace >= 2) ? 'sideRightRun' : view;
  const frames = QUAD_FRAMES[setName];
  if (!frames || !frames.length) return null;
  const frame = ((quadFrame % frames.length) + frames.length) % frames.length;
  return { src: frames[frame], mirror, key: 'quad-' + setName + '-' + frame };
}
function applyPetImage() {
  if (!faceImg) return;
  const quad = quadImage();
  if (quad) {
    faceImg.classList.add('quad');
    faceImg.dataset.key = quad.key;
    faceImg.style.transform = quad.mirror ? 'scaleX(-1)' : '';
    if (faceImg.getAttribute('src') !== quad.src) faceImg.src = quad.src;
    faceImg.style.display = '';
    petImageSig = quad.key + (quad.mirror ? '-m' : '');
    return;
  }
  faceImg.classList.remove('quad');
  const key = currentView === 'front' ? currentFace : currentView;
  const available = Object.keys(FACE_3D).filter((k) => FACE_3D[k] && !brokenFaceKeys.has(k));
  const resolved = resolveViewImage(key, available);
  const src = resolved.key ? FACE_3D[resolved.key] : FACE_3D.idle;
  faceImg.dataset.key = resolved.key || 'idle';
  // 반대쪽 45도 그림을 쓸 때만 거울로 뒤집는다. face-pop 애니메이션이 끝나면 이 값이 남는다.
  faceImg.style.transform = resolved.mirror ? 'scaleX(-1)' : '';
  if (src && faceImg.getAttribute('src') !== src) faceImg.src = src;
  faceImg.style.display = '';
  petImageSig = 'stand-' + currentView + '-' + currentFace;
}
function updateQuadFrame() {
  if (typeof st === 'undefined' || !st) return;
  if (quadLastX === null) { quadLastX = st.x; quadLastY = st.y; }
  const moved = Math.hypot(st.x - quadLastX, st.y - quadLastY);
  quadLastX = st.x; quadLastY = st.y;
  if (moved > 0.15) quadLastMovedAt = performance.now();
  if (quadMoving() && moved > 0 && moved < 40) {
    // 발 교차 박자를 속도가 아니라 이동 거리에 맞춘다. 가까우면 천천히,
    // 빠르게 뛸 때는 갤럽 그림이 그만큼 빨리 넘어가 발이 미끄러지지 않는다.
    const stepPx = st.jump || (st.pace || 0) >= 2 ? 30 : (st.pace || 0) === 1 ? 24 : 19;
    quadDist += moved;
    while (quadDist >= stepPx) { quadDist -= stepPx; quadFrame = (quadFrame + 1) % 4; }
  }
  const quad = quadImage();
  const sig = quad ? quad.key + (quad.mirror ? '-m' : '') : 'stand-' + currentView + '-' + currentFace;
  if (sig !== petImageSig) applyPetImage();
}
// v143: 큰 방향 그림을 한꺼번에 미리 열면 아이폰 메모리가 눌려 움직임이 끊긴다. 필요한 그림만 쓴다.
function setView(view) {
  if (!VIEWS.includes(view)) view = 'front';
  if (view === currentView) return;
  currentView = view;
  pet.dataset.view = view;
  applyPetImage();
}
// 방향을 바꿀 때는 한 번에 튀지 않고 45도씩 한 장씩 돌려 보여 준다.
// 몸 크기·귀·망토·발 방향이 이어져 보이게, 모든 방향 그림은 같은 상자·같은 발 위치를 쓴다.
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
    applyPetImage();
    // 표정이 바뀔 때만 아주 작게 톡 튀어, 그림이 툭 갈리는 느낌을 줄인다.
    const faceEl = faceImg;
    if (faceEl && faceEl.classList) {
      faceEl.classList.remove('face-pop');
      void faceEl.offsetWidth;
      faceEl.classList.add('face-pop');
    }
  }
  clearTimeout(faceTimer);
  if (holdMs) faceTimer = setTimeout(() => { explicitFaceUntil = 0; setFace('idle'); }, holdMs);
}
// 눈 깜빡임은 tick의 호흡·눌림이 맡는다(표정 그림과 겹치지 않게).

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
  try { if (document.hidden || sensitiveFolderOpen() || overlayOpen() || hearing() || st.busy || st.mode === 'walk' || st.jump || pending || picking || learning || scrollDodge.active) return; } catch { return; }   // v167: 이동 중 안내 말풍선이 알약과 겹치지 않게
  // v133: 자판으로 입력하는 동안에는 안내 말풍선이 입력칸 위로 떠오르지 않는다.
  if (document.body.classList.contains('typing') || document.body.classList.contains('show-ask')
      || document.body.classList.contains('keyboard-open')
      || (document.activeElement && document.activeElement.closest && document.activeElement.closest('input, textarea, [contenteditable]'))) return;
  if (bubble.classList.contains('show') && !bubble.classList.contains('hint')) return;
  bubbleText.textContent = HINT_BUBBLE;
  bubbleActions.innerHTML = ''; bubbleImg.hidden = true;
  bubble.classList.remove('long', 'has-field'); bubble.classList.add('hint', 'show');
  bubbleSpotLock = ''; placeBubble();
}
function hideHintBubble() { if (bubble.classList.contains('hint')) { bubble.classList.remove('show', 'hint'); bubbleSpotLock = ''; } }
function say(text, { ms = 0, actions = [], speak = true, field = null, img = '', onDone = null } = {}) {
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
  if (speak) talk(text, onDone); else if (onDone) onDone();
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
// 루나 기준: 제작된 17살 한국말 동물 안내 목소리만 소리 낸다.
// 제작 대사가 없는 답변은 기기 기계음으로 읽지 않고 말풍선으로만 보여 준다.
const LUNA_VOICE_LINES = {"speak": "data:audio/mpeg;base64,SUQzAwAAAAEbWkdFT0IAAEnPAAAAYXBwbGljYXRpb24vYzJwYQBjMnBhAGMycGEgbWFuaWZlc3Qgc3RvcmUAAABJpGp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAAEl+anVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYTowZTQ4YWRmNy0xYWI4LTE4MTAtMmJjOC00MGRkODZjMDQ5MzYAAABDV2p1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAABDJ2Nib3LShFkCraIBJhghWQKlMIICoTCCAkagAwIBAgIGICYQAgICMAoGCCqGSM49BAMCMIGYMQswCQYDVQQGEwJVUzETMBEGA1UECAwKQ2FsaWZvcm5pYTETMBEGA1UEBwwKTWVubG8gUGFyazENMAsGA1UECgwETWV0YTEnMCUGA1UECwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMScwJQYDVQQDDB5NZXRhIE1lZGlhIFByb2Nlc3NpbmcgU2VydmljZXMwHhcNMjYxMDAyMjIwMTUzWhcNMjcxMDAyMjIwMTUzWjCBmDELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxvIFBhcmsxDTALBgNVBAoMBE1ldGExJzAlBgNVBAsMHk1ldGEgTWVkaWEgUHJvY2Vzc2luZyBTZXJ2aWNlczEnMCUGA1UEAwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE09ECySvPeJpuh/sgbMMTAdz+7rVPZXik51sEdf/wnWjkuLCShjPN2fc6OzyLW+apNKJm624PqWeBnnvBxJOxyKN6MHgwDAYDVR0TAQH/BAIwADAOBgNVHQ8BAf8EBAMCB4AwGAYDVR0lAQH/BA4wDAYKKwYBBAGD6F4CATAdBgNVHQ4EFgQUT886UA06fM7a1oV348ZsrgUfwQMwHwYDVR0jBBgwFoAUsg71fRlc3YaV76YywCbMgQhWTvswCgYIKoZIzj0EAwIDSQAwRgIhAI5r34aitqLAL2MFEL493pSPAHdS3FfNhyIp3Xbc3r/CAiEA6NRQkUG1Z4M6ScQt9KfS6hlHPxkbxhYwlde+xYOYXbmiY3BhZFlAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRwYWQyQgAA9lhAtSW//jNctJpPEUPGuKOrTvtjmCyFx3LPbNscx9WBwxVcfAmU8HFYcCTO8ht2nCQ+7xfsgVfqH/bM14+9LdXI9AAAAilqdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAAB+mNib3Kmamluc3RhbmNlSUR4JDA2MWM4MTUzLTQwNDEtNGJmZi01NGU2LTQyMmUzNjcxM2FhM3RjbGFpbV9nZW5lcmF0b3JfaW5mb6JkbmFtZXVNZXRhIE1lZGlhIEZvdW5kYXRpb25rc3BlY1ZlcnNpb25lMi40LjByY3JlYXRlZF9hc3NlcnRpb25zgqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFgg4SUK1I8PPsoFTG9kCQmwlXNRqPdWhcJ991X2Y6z05IiiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFgg7ZJsl7idLZv+t2tuggY08AJnqiBO32SldxN6Tgl8afJzZ2F0aGVyZWRfYXNzZXJ0aW9uc4GiY3VybHhHc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGFkaGFzaFggoC6RAFuhMUEQlICokFfloYSsSFYT/YzzF9lW3sLKIbBpc2lnbmF0dXJleBlzZWxmI2p1bWJmPWMycGEuc2lnbmF0dXJlY2FsZ2ZzaGEyNTYAAAOvanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAABrmp1bWIAAABeanVtZGpzb24AEQAQgAAAqgA4m3ETY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGEAAAAAGGMyc2juJSdP34E+H//opfX16B/wAAABSGpzb257IkBjb250ZXh0Ijp7IkB2b2NhYiI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6IiwibWV0YSI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6In0sIkB0eXBlIjoibWV0YTpHZW5lcmF0ZWRNZWRpYVByb3ZlbmFuY2UiLCJtZXRhOnByb3ZlbmFuY2VVcm4iOiJ1cm46dXVpZDpjY2ZmMmIyNS01NmJjLTQ4NTEtODBlZC1kMjgwNGEwY2MwOWIiLCJtZXRhOnNjaGVtYSI6ImNvbS5tZXRhLmdlbmVyYXRlZC1tZWRpYS1wcm92ZW5hbmNlIiwibWV0YTpzY2hlbWFWZXJzaW9uIjoxfQAAALRqdW1iAAAAQGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaGFzaC5kYXRhAAAAABhjMnNozy7M6KI83m9a05jfXDZzDgAAAGxjYm9ypGpleGNsdXNpb25zgaJlc3RhcnQYP2ZsZW5ndGgZSaRjYWxnZnNoYTI1NmRoYXNoWCAhMIVBhMVeVXoV8dPUjXGdl+/iohKFbxu2xbX02FcrkmNwYWRNAAAAAAAAAAAAAAAAAAAAARxqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaFzOZt+xtQC8shgJNHqoJtQAAADTY2JvcqJnYWN0aW9uc4GkZmFjdGlvbmxjMnBhLmNyZWF0ZWRxZGlnaXRhbFNvdXJjZVR5cGV4Rmh0dHA6Ly9jdi5pcHRjLm9yZy9uZXdzY29kZXMvZGlnaXRhbHNvdXJjZXR5cGUvdHJhaW5lZEFsZ29yaXRobWljTWVkaWFtc29mdHdhcmVBZ2VudKJkbmFtZWRNdXNlZ3ZlcnNpb25hMWR3aGVuwHQyMDI2LTEyLTE3VDEwOjU0OjAwWnJhbGxBY3Rpb25zSW5jbHVkZWT1Q09NTQAAABEAAABlbmcAQUkgR2VuZXJhdGVkUFJJVgAAA9wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo1MFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDowMGQyYzJlZC1lOGU2LTQwZTUtYTFkYy0xODY5NjU2YzQxNmY8L2RjOmlkZW50aWZpZXI+Cjx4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", "listen": "data:audio/mpeg;base64,SUQzAwAAAAEbWkdFT0IAAEnPAAAAYXBwbGljYXRpb24vYzJwYQBjMnBhAGMycGEgbWFuaWZlc3Qgc3RvcmUAAABJpGp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAAEl+anVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYTozYjg1YmY1ZC1kZmNmLTY3ZGMtMzU0OS00ZmY3OTY5YjU1YzgAAABDV2p1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAABDJ2Nib3LShFkCraIBJhghWQKlMIICoTCCAkagAwIBAgIGICYQAgICMAoGCCqGSM49BAMCMIGYMQswCQYDVQQGEwJVUzETMBEGA1UECAwKQ2FsaWZvcm5pYTETMBEGA1UEBwwKTWVubG8gUGFyazENMAsGA1UECgwETWV0YTEnMCUGA1UECwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMScwJQYDVQQDDB5NZXRhIE1lZGlhIFByb2Nlc3NpbmcgU2VydmljZXMwHhcNMjYxMDAyMjIwMTUzWhcNMjcxMDAyMjIwMTUzWjCBmDELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxvIFBhcmsxDTALBgNVBAoMBE1ldGExJzAlBgNVBAsMHk1ldGEgTWVkaWEgUHJvY2Vzc2luZyBTZXJ2aWNlczEnMCUGA1UEAwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE09ECySvPeJpuh/sgbMMTAdz+7rVPZXik51sEdf/wnWjkuLCShjPN2fc6OzyLW+apNKJm624PqWeBnnvBxJOxyKN6MHgwDAYDVR0TAQH/BAIwADAOBgNVHQ8BAf8EBAMCB4AwGAYDVR0lAQH/BA4wDAYKKwYBBAGD6F4CATAdBgNVHQ4EFgQUT886UA06fM7a1oV348ZsrgUfwQMwHwYDVR0jBBgwFoAUsg71fRlc3YaV76YywCbMgQhWTvswCgYIKoZIzj0EAwIDSQAwRgIhAI5r34aitqLAL2MFEL493pSPAHdS3FfNhyIp3Xbc3r/CAiEA6NRQkUG1Z4M6ScQt9KfS6hlHPxkbxhYwlde+xYOYXbmiY3BhZFlAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRwYWQyQgAA9lhAUGf76cwom/At3V0U0xl63f1elQ5YsjHwzUZlSQrWwf5MVur5O4nJXwV4rQDvlLdnIQjsL4MKQuCsD4oO9qCxQgAAAilqdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAAB+mNib3Kmamluc3RhbmNlSUR4JDI4MmM4OGNhLWQ5OWUtYWY4Ny01ZmI2LTQ5NjY4NGJkY2JjYnRjbGFpbV9nZW5lcmF0b3JfaW5mb6JkbmFtZXVNZXRhIE1lZGlhIEZvdW5kYXRpb25rc3BlY1ZlcnNpb25lMi40LjByY3JlYXRlZF9hc3NlcnRpb25zgqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFgg5NxnGvPacnYUDhFV8mAoMS6NXGLJI+6XSBQA3royRgKiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggdL3Vqvb653lEkBN5JgBQcr0ZbaHWvWHNdsyu5z/uo4dzZ2F0aGVyZWRfYXNzZXJ0aW9uc4GiY3VybHhHc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGFkaGFzaFggppTSYeHWdpjwpxg0gWPacdVKhqr5Lo8cgC6qeAXXooRpc2lnbmF0dXJleBlzZWxmI2p1bWJmPWMycGEuc2lnbmF0dXJlY2FsZ2ZzaGEyNTYAAAOvanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAABrmp1bWIAAABeanVtZGpzb24AEQAQgAAAqgA4m3ETY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGEAAAAAGGMyc2gOB9dirfgLjIWimA1+NjHuAAABSGpzb257IkBjb250ZXh0Ijp7IkB2b2NhYiI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6IiwibWV0YSI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6In0sIkB0eXBlIjoibWV0YTpHZW5lcmF0ZWRNZWRpYVByb3ZlbmFuY2UiLCJtZXRhOnByb3ZlbmFuY2VVcm4iOiJ1cm46dXVpZDo1ZGM2MDZhNy00ZDQ3LTRmNDctODdhYi1jNDU5ZDFiMjBjZjUiLCJtZXRhOnNjaGVtYSI6ImNvbS5tZXRhLmdlbmVyYXRlZC1tZWRpYS1wcm92ZW5hbmNlIiwibWV0YTpzY2hlbWFWZXJzaW9uIjoxfQAAALRqdW1iAAAAQGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaGFzaC5kYXRhAAAAABhjMnNor0LsD/6Rtp2sE+n0I8YeVgAAAGxjYm9ypGpleGNsdXNpb25zgaJlc3RhcnQYP2ZsZW5ndGgZSaRjYWxnZnNoYTI1NmRoYXNoWCCyXrzr6ua/BuFpZxdvaYe+yQKeSa9pLcqH+UH1uuD73mNwYWRNAAAAAAAAAAAAAAAAAAAAARxqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaK9wIgXtZZlrKW/hZQ/qGFAAAADTY2JvcqJnYWN0aW9uc4GkZmFjdGlvbmxjMnBhLmNyZWF0ZWRxZGlnaXRhbFNvdXJjZVR5cGV4Rmh0dHA6Ly9jdi5pcHRjLm9yZy9uZXdzY29kZXMvZGlnaXRhbHNvdXJjZXR5cGUvdHJhaW5lZEFsZ29yaXRobWljTWVkaWFtc29mdHdhcmVBZ2VudKJkbmFtZWRNdXNlZ3ZlcnNpb25hMWR3aGVuwHQyMDI2LTEyLTE3VDEwOjU0OjAwWnJhbGxBY3Rpb25zSW5jbHVkZWT1Q09NTQAAABEAAABlbmcAQUkgR2VuZXJhdGVkUFJJVgAAA9wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo1M1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo0NzIyYjYxMC0zZTM5LTQwY2YtYTlmYy1lYmUzYjkzYWUyYjM8L2RjOmlkZW50aWZpZXI+Cjx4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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", "help": "data:audio/mpeg;base64,SUQzAwAAAAEbWkdFT0IAAEnPAAAAYXBwbGljYXRpb24vYzJwYQBjMnBhAGMycGEgbWFuaWZlc3Qgc3RvcmUAAABJpGp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAAEl+anVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYTpmMGNiYTg0Ni1jNjBkLWZhYzEtMzIzNC00NDQ0YzY4ZjhhMGIAAABDV2p1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAABDJ2Nib3LShFkCraIBJhghWQKlMIICoTCCAkagAwIBAgIGICYQAgICMAoGCCqGSM49BAMCMIGYMQswCQYDVQQGEwJVUzETMBEGA1UECAwKQ2FsaWZvcm5pYTETMBEGA1UEBwwKTWVubG8gUGFyazENMAsGA1UECgwETWV0YTEnMCUGA1UECwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMScwJQYDVQQDDB5NZXRhIE1lZGlhIFByb2Nlc3NpbmcgU2VydmljZXMwHhcNMjYxMDAyMjIwMTUzWhcNMjcxMDAyMjIwMTUzWjCBmDELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxvIFBhcmsxDTALBgNVBAoMBE1ldGExJzAlBgNVBAsMHk1ldGEgTWVkaWEgUHJvY2Vzc2luZyBTZXJ2aWNlczEnMCUGA1UEAwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE09ECySvPeJpuh/sgbMMTAdz+7rVPZXik51sEdf/wnWjkuLCShjPN2fc6OzyLW+apNKJm624PqWeBnnvBxJOxyKN6MHgwDAYDVR0TAQH/BAIwADAOBgNVHQ8BAf8EBAMCB4AwGAYDVR0lAQH/BA4wDAYKKwYBBAGD6F4CATAdBgNVHQ4EFgQUT886UA06fM7a1oV348ZsrgUfwQMwHwYDVR0jBBgwFoAUsg71fRlc3YaV76YywCbMgQhWTvswCgYIKoZIzj0EAwIDSQAwRgIhAI5r34aitqLAL2MFEL493pSPAHdS3FfNhyIp3Xbc3r/CAiEA6NRQkUG1Z4M6ScQt9KfS6hlHPxkbxhYwlde+xYOYXbmiY3BhZFlAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRwYWQyQgAA9lhAu/AYKS+Ky8OnfMYdfk3H6FzttjnWSvrLqSiVWKt4eJrpibTNoXB7ft7CsyZMdyI0aib2sig7uJwr0pinSt+vAgAAAilqdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAAB+mNib3Kmamluc3RhbmNlSUR4JGY4MmY4ZGUzLWE1ODUtYmEyNS01NWQ0LTRhOWVmMDQ3NTY1N3RjbGFpbV9nZW5lcmF0b3JfaW5mb6JkbmFtZXVNZXRhIE1lZGlhIEZvdW5kYXRpb25rc3BlY1ZlcnNpb25lMi40LjByY3JlYXRlZF9hc3NlcnRpb25zgqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFggGFaQgZmS0dN2YtWtaZE7v/PIyi0iW0ncJ0mHX+1TmpuiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggy2wmeN/RznBphVOMdgkUQaHeP8iKq5p35jAjXnktyv9zZ2F0aGVyZWRfYXNzZXJ0aW9uc4GiY3VybHhHc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGFkaGFzaFgg3zBP8aV/gHiOnS8U65xgIuErlDSynYbR15o8Oon4DTBpc2lnbmF0dXJleBlzZWxmI2p1bWJmPWMycGEuc2lnbmF0dXJlY2FsZ2ZzaGEyNTYAAAOvanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAABrmp1bWIAAABeanVtZGpzb24AEQAQgAAAqgA4m3ETY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGEAAAAAGGMyc2iZWDY+715iD1SGhoXPkOdGAAABSGpzb257IkBjb250ZXh0Ijp7IkB2b2NhYiI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6IiwibWV0YSI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6In0sIkB0eXBlIjoibWV0YTpHZW5lcmF0ZWRNZWRpYVByb3ZlbmFuY2UiLCJtZXRhOnByb3ZlbmFuY2VVcm4iOiJ1cm46dXVpZDpkOGFiZjNjZi1mYTExLTQ4ZTItYjA2ZC0yNTY3YjdhNzNlMWEiLCJtZXRhOnNjaGVtYSI6ImNvbS5tZXRhLmdlbmVyYXRlZC1tZWRpYS1wcm92ZW5hbmNlIiwibWV0YTpzY2hlbWFWZXJzaW9uIjoxfQAAALRqdW1iAAAAQGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaGFzaC5kYXRhAAAAABhjMnNoVR5jDRVVbzeFhjiiLbzGXgAAAGxjYm9ypGpleGNsdXNpb25zgaJlc3RhcnQYP2ZsZW5ndGgZSaRjYWxnZnNoYTI1NmRoYXNoWCA+yoVRQhuKDvAZU15u1meGWp7UiJdonvuWJYeFdv5fqGNwYWRNAAAAAAAAAAAAAAAAAAAAARxqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaPZEIjVvYnZw8HzAts7Ls1sAAADTY2JvcqJnYWN0aW9uc4GkZmFjdGlvbmxjMnBhLmNyZWF0ZWRxZGlnaXRhbFNvdXJjZVR5cGV4Rmh0dHA6Ly9jdi5pcHRjLm9yZy9uZXdzY29kZXMvZGlnaXRhbHNvdXJjZXR5cGUvdHJhaW5lZEFsZ29yaXRobWljTWVkaWFtc29mdHdhcmVBZ2VudKJkbmFtZWRNdXNlZ3ZlcnNpb25hMWR3aGVuwHQyMDI2LTEyLTE3VDEwOjU0OjAwWnJhbGxBY3Rpb25zSW5jbHVkZWT1Q09NTQAAABEAAABlbmcAQUkgR2VuZXJhdGVkUFJJVgAAA9wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo1Nlo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpiMTllZDgwYy03ODIzLTQ1MzYtYmQwMS02ZDY5ZDRmMmU3ODg8L2RjOmlkZW50aWZpZXI+Cjx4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", "notHeard": "data:audio/mpeg;base64,SUQzAwAAAAEbWkdFT0IAAEnPAAAAYXBwbGljYXRpb24vYzJwYQBjMnBhAGMycGEgbWFuaWZlc3Qgc3RvcmUAAABJpGp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAAEl+anVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYTo2NmEzODFlNC04M2JlLTkxYjItMGVmZS00MDgyNGRjYTk5NzUAAABDV2p1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAABDJ2Nib3LShFkCraIBJhghWQKlMIICoTCCAkagAwIBAgIGICYQAgICMAoGCCqGSM49BAMCMIGYMQswCQYDVQQGEwJVUzETMBEGA1UECAwKQ2FsaWZvcm5pYTETMBEGA1UEBwwKTWVubG8gUGFyazENMAsGA1UECgwETWV0YTEnMCUGA1UECwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMScwJQYDVQQDDB5NZXRhIE1lZGlhIFByb2Nlc3NpbmcgU2VydmljZXMwHhcNMjYxMDAyMjIwMTUzWhcNMjcxMDAyMjIwMTUzWjCBmDELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxvIFBhcmsxDTALBgNVBAoMBE1ldGExJzAlBgNVBAsMHk1ldGEgTWVkaWEgUHJvY2Vzc2luZyBTZXJ2aWNlczEnMCUGA1UEAwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE09ECySvPeJpuh/sgbMMTAdz+7rVPZXik51sEdf/wnWjkuLCShjPN2fc6OzyLW+apNKJm624PqWeBnnvBxJOxyKN6MHgwDAYDVR0TAQH/BAIwADAOBgNVHQ8BAf8EBAMCB4AwGAYDVR0lAQH/BA4wDAYKKwYBBAGD6F4CATAdBgNVHQ4EFgQUT886UA06fM7a1oV348ZsrgUfwQMwHwYDVR0jBBgwFoAUsg71fRlc3YaV76YywCbMgQhWTvswCgYIKoZIzj0EAwIDSQAwRgIhAI5r34aitqLAL2MFEL493pSPAHdS3FfNhyIp3Xbc3r/CAiEA6NRQkUG1Z4M6ScQt9KfS6hlHPxkbxhYwlde+xYOYXbmiY3BhZFlAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRwYWQyQgAA9lhAXL0JPnh0TS2ieChDwJHC7lbVi5zQrCpelAXzpQdPRhWZ0ZcPHbvedmTIFoa0jBkD62Z/f7xbFEKl1o9pvw5D3AAAAilqdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAAB+mNib3Kmamluc3RhbmNlSUR4JDk0Njk5MGY5LTFkMTYtMjAyYi0xMTMwLTQyZDUwZTZlYTg0N3RjbGFpbV9nZW5lcmF0b3JfaW5mb6JkbmFtZXVNZXRhIE1lZGlhIEZvdW5kYXRpb25rc3BlY1ZlcnNpb25lMi40LjByY3JlYXRlZF9hc3NlcnRpb25zgqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFgg2aXegmYLgjR5DAX+r1ri6pPjfDdRoy8U1YyOVSfjiFCiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggWRyMgLYIUokodIQlaWTUK6s+U6pJTsfUFPsPbp9FwYJzZ2F0aGVyZWRfYXNzZXJ0aW9uc4GiY3VybHhHc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGFkaGFzaFggl1+U+ockZzF1PlyATrjjXl7YYOEhIT41fgmtd1lc1QRpc2lnbmF0dXJleBlzZWxmI2p1bWJmPWMycGEuc2lnbmF0dXJlY2FsZ2ZzaGEyNTYAAAOvanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAABrmp1bWIAAABeanVtZGpzb24AEQAQgAAAqgA4m3ETY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGEAAAAAGGMyc2hNLSxboDNxssnNndBkXqCkAAABSGpzb257IkBjb250ZXh0Ijp7IkB2b2NhYiI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6IiwibWV0YSI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6In0sIkB0eXBlIjoibWV0YTpHZW5lcmF0ZWRNZWRpYVByb3ZlbmFuY2UiLCJtZXRhOnByb3ZlbmFuY2VVcm4iOiJ1cm46dXVpZDpmOGNiYWNiNi05N2IyLTRjZjMtYjQxNy0yYzVmM2MxZGQ4N2EiLCJtZXRhOnNjaGVtYSI6ImNvbS5tZXRhLmdlbmVyYXRlZC1tZWRpYS1wcm92ZW5hbmNlIiwibWV0YTpzY2hlbWFWZXJzaW9uIjoxfQAAALRqdW1iAAAAQGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaGFzaC5kYXRhAAAAABhjMnNoZekaR4koBxop+b2o+r0pJwAAAGxjYm9ypGpleGNsdXNpb25zgaJlc3RhcnQYP2ZsZW5ndGgZSaRjYWxnZnNoYTI1NmRoYXNoWCCJfnvwcithm6x46LXEKP8ExMkoBpZpedXYHKKuj4QOkWNwYWRNAAAAAAAAAAAAAAAAAAAAARxqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaKQtuVgHOaRBBsj2cBBgWqAAAADTY2JvcqJnYWN0aW9uc4GkZmFjdGlvbmxjMnBhLmNyZWF0ZWRxZGlnaXRhbFNvdXJjZVR5cGV4Rmh0dHA6Ly9jdi5pcHRjLm9yZy9uZXdzY29kZXMvZGlnaXRhbHNvdXJjZXR5cGUvdHJhaW5lZEFsZ29yaXRobWljTWVkaWFtc29mdHdhcmVBZ2VudKJkbmFtZWRNdXNlZ3ZlcnNpb25hMWR3aGVuwHQyMDI2LTEyLTE3VDEwOjU1OjAwWnJhbGxBY3Rpb25zSW5jbHVkZWT1Q09NTQAAABEAAABlbmcAQUkgR2VuZXJhdGVkUFJJVgAAA9wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NTowMFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo3YTZkZGEzYy0yNWI0LTRkNDUtYTQ4Ni1kYTZlM2MyOTYzNDE8L2RjOmlkZW50aWZpZXI+Cjx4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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", "sole": "data:audio/mpeg;base64,SUQzAwAAAAEbWkdFT0IAAEnPAAAAYXBwbGljYXRpb24vYzJwYQBjMnBhAGMycGEgbWFuaWZlc3Qgc3RvcmUAAABJpGp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAAEl+anVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYTpiNTMwYmNhZC1iZTQ4LTQwMmEtNjdjMS00Mzk5MDBmMThiMDEAAABDV2p1bWIAAAAoanVtZGMyY3MAEQAQgAAAqgA4m3EDYzJwYS5zaWduYXR1cmUAAABDJ2Nib3LShFkCraIBJhghWQKlMIICoTCCAkagAwIBAgIGICYQAgICMAoGCCqGSM49BAMCMIGYMQswCQYDVQQGEwJVUzETMBEGA1UECAwKQ2FsaWZvcm5pYTETMBEGA1UEBwwKTWVubG8gUGFyazENMAsGA1UECgwETWV0YTEnMCUGA1UECwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMScwJQYDVQQDDB5NZXRhIE1lZGlhIFByb2Nlc3NpbmcgU2VydmljZXMwHhcNMjYxMDAyMjIwMTUzWhcNMjcxMDAyMjIwMTUzWjCBmDELMAkGA1UEBhMCVVMxEzARBgNVBAgMCkNhbGlmb3JuaWExEzARBgNVBAcMCk1lbmxvIFBhcmsxDTALBgNVBAoMBE1ldGExJzAlBgNVBAsMHk1ldGEgTWVkaWEgUHJvY2Vzc2luZyBTZXJ2aWNlczEnMCUGA1UEAwweTWV0YSBNZWRpYSBQcm9jZXNzaW5nIFNlcnZpY2VzMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE09ECySvPeJpuh/sgbMMTAdz+7rVPZXik51sEdf/wnWjkuLCShjPN2fc6OzyLW+apNKJm624PqWeBnnvBxJOxyKN6MHgwDAYDVR0TAQH/BAIwADAOBgNVHQ8BAf8EBAMCB4AwGAYDVR0lAQH/BA4wDAYKKwYBBAGD6F4CATAdBgNVHQ4EFgQUT886UA06fM7a1oV348ZsrgUfwQMwHwYDVR0jBBgwFoAUsg71fRlc3YaV76YywCbMgQhWTvswCgYIKoZIzj0EAwIDSQAwRgIhAI5r34aitqLAL2MFEL493pSPAHdS3FfNhyIp3Xbc3r/CAiEA6NRQkUG1Z4M6ScQt9KfS6hlHPxkbxhYwlde+xYOYXbmiY3BhZFlAGgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGRwYWQyQgAA9lhAYU9S/UyfUl3LXT06+acEumAmyVOQufi1BNL2zDx+3dMWayZBddw5j9OiSprIP45OB67W4xvfJmClmEMUWsJRfAAAAilqdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAAB+mNib3Kmamluc3RhbmNlSUR4JGViODU5ZmY4LTg2YjMtZGFmZS1lNGY5LTRhMDYyNzM1OGQ4ZnRjbGFpbV9nZW5lcmF0b3JfaW5mb6JkbmFtZXVNZXRhIE1lZGlhIEZvdW5kYXRpb25rc3BlY1ZlcnNpb25lMi40LjByY3JlYXRlZF9hc3NlcnRpb25zgqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFggCF/uW29FHtaFlg2M1I/YV20nn/DMk3y0lxdLZhSWDyWiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggDmRwN7DQICPBF4za5zLyUmqHVUYKn4k5PiPhXaSw99hzZ2F0aGVyZWRfYXNzZXJ0aW9uc4GiY3VybHhHc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGFkaGFzaFggjHWynmJHOlcJBvhAR+BYswFPYtHFjcade1RYfWD2pTlpc2lnbmF0dXJleBlzZWxmI2p1bWJmPWMycGEuc2lnbmF0dXJlY2FsZ2ZzaGEyNTYAAAOvanVtYgAAAClqdW1kYzJhcwARABCAAACqADibcQNjMnBhLmFzc2VydGlvbnMAAAABrmp1bWIAAABeanVtZGpzb24AEQAQgAAAqgA4m3ETY29tLm1ldGEuZ2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2UubWV0YWRhdGEAAAAAGGMyc2jt8kyBcvJl3ycR4g+uXEs1AAABSGpzb257IkBjb250ZXh0Ijp7IkB2b2NhYiI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6IiwibWV0YSI6InRhZzptZXRhLmNvbSwyMDI2OmMycGE6Z2VuZXJhdGVkLW1lZGlhLXByb3ZlbmFuY2U6In0sIkB0eXBlIjoibWV0YTpHZW5lcmF0ZWRNZWRpYVByb3ZlbmFuY2UiLCJtZXRhOnByb3ZlbmFuY2VVcm4iOiJ1cm46dXVpZDo0Yjg0MTM2OC0xZmM5LTRhOTEtYTA0Mi0zMDFiNGRlMTI4N2YiLCJtZXRhOnNjaGVtYSI6ImNvbS5tZXRhLmdlbmVyYXRlZC1tZWRpYS1wcm92ZW5hbmNlIiwibWV0YTpzY2hlbWFWZXJzaW9uIjoxfQAAALRqdW1iAAAAQGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaGFzaC5kYXRhAAAAABhjMnNoqml3724K+zsFzWVIhqKYaAAAAGxjYm9ypGpleGNsdXNpb25zgaJlc3RhcnQYP2ZsZW5ndGgZSaRjYWxnZnNoYTI1NmRoYXNoWCDujoIMi+OKY8+mP1Ak7nzpv9aKj1PueELJRuWIVemYB2NwYWRNAAAAAAAAAAAAAAAAAAAAARxqdW1iAAAAQWp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuYWN0aW9ucy52MgAAAAAYYzJzaM7e6RmEiL4zmw6ujf3UhKIAAADTY2JvcqJnYWN0aW9uc4GkZmFjdGlvbmxjMnBhLmNyZWF0ZWRxZGlnaXRhbFNvdXJjZVR5cGV4Rmh0dHA6Ly9jdi5pcHRjLm9yZy9uZXdzY29kZXMvZGlnaXRhbHNvdXJjZXR5cGUvdHJhaW5lZEFsZ29yaXRobWljTWVkaWFtc29mdHdhcmVBZ2VudKJkbmFtZWRNdXNlZ3ZlcnNpb25hMWR3aGVuwHQyMDI2LTEyLTE3VDEwOjU1OjAwWnJhbGxBY3Rpb25zSW5jbHVkZWT1Q09NTQAAABEAAABlbmcAQUkgR2VuZXJhdGVkUFJJVgAAA9wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NTowNFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDowYzUwZDE3NC05NjQ1LTQ0MGMtYTUxYy1kMjA4YWEwNDMzZTc8L2RjOmlkZW50aWZpZXI+Cjx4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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/88TEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", "here": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozNFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo2Y2U0NWRhZS01MGU2LTRhNmQtYTIxNi1mNjRlMzcxYjRhYWI8L2RjOmlkZW50aWZpZXI+Cjx4bXBNTTpJbnN0YW5jZUlEPnhtcC5paWQ6NmNlNDVkYWUtNTBlNi00YTZkLWEyMTYtZjY0ZTM3MWI0YWFiPC94bXBNTTpJbnN0YW5jZUlEPgo8L3JkZjpEZXNjcmlwdGlvbj48L3JkZjpSREY+PC94OnhtcG1ldGE+Cjw/eHBhY2tldCBlbmQ9J3cnPz5UU1NFAAAADwAAA0xhdmY2Mi4xMi4xMDIAAAAAAAAAAAAAAP/zpMAAAAAAAAAAAABJbmZvAAAADwAAAGQAAHGgAAcKDA8RFBYZGx4gIyYoKy0wMjU3Ojw/QURGSUxOUVNWWFtdYGJlZ2psb3J0d3l8foGDhoiLjZCTlZianZ+ipKeprK6xs7a5u77Aw8XIys3P0tTX2dzf4eTm6evu8PP1+Pr9/wAAAABMYXZjNjIuMjgAAAAAAAAAAAAAAAAkAx0AAAAAAABxoJfBpUwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/zpMQAOIQ1AAjDzayD/v/DcPv+/7W3aLYJ1AIC0S47E2duW78PyyURiMUlJGIxLJfK43TxuNxuNxt3HIchhimAAAghB04cXyCjrwU0UEGSnOZWUtIx9Hc37NoWzxODE2wwbcC1kMy6cRDM5VnKCLrScNSFQZXssPpTFM33jWY/995j++4FM33fv7/53mGxsmqUp8U19/N/Sn1m92NnH2HO+OcW8TNRoezv36vZHjx5SBEpEj3u/TPSRSHhFw5mXz0/vu73xjRBDIvfd7d2hkR/+1//n7mpx//e5zyabTZ6ZhDO9k9j3e9nTdC4xoMQYJAIAQLHQEh0IPghFpAaFhJESwJgfLd/k4ERQ2dvydq2304JjvY4PF49jvlTt4wYcv/zpMQxOVw1gABhmET2PKTMpFBMhv6wTwDlo8pAYCQJCg4BoTD+dssbTA0LGHBYL5P+YRDA4oylV69+dO1ZxFenXbX+wSBIEg87bwOXls7MxIEhzDg8hjxt4QB0nMOBAAmW8oXwJm9OTg3HdITFixDBuWIX9O1ZUJnaVxLJ5m+xVfC/mHAkGCxxhxuyziuDdBJZ++2S1bCxy5nHSZYMCmARS/nHaul1jpm/M0WLI2HL3fgMHMWVMz/9udiQTIr2WHnKFOJ7mMI6A3CHSmkK6gIAHPZ8gEQcaAytnxgIHAbA6lduhcAvAmA+T/uwqRglLHk5EiHyd9+LzpqBtDUoSIgSbdxaBaRTyw7hKaPS26aaC8WiKPal89ynsSiw3NIuBv/zpMReUgQ5yALD36BnDC0H3FTHeZQB5UMwMNK+HzkVDeqzsE0FsHoPCRFiFknRCwX845RbCWHuPWTs01Gz7Y0+h8ZWSuakWC2Jot6KEILBM8VlnjArIKvXicIRaKT8I+GGqjoO8NWHITgghwDnAhmsJIJgWNXqvJK0sWxxsrz8MiCc7SShDULH2JuQst4m5Y2pQSoY4UgU7Go9qcubkch0KyIpEAcisZTrgItPC4GQijwIOli4Mor4h49Y4FKXNRxyfiHibkvcIK3Q/0LYG00yEKjMisil/E3HGlH9kMVDec5bydkseJxDFBpgOiCwlvdxU+o2ezwMG4I2mloi3IzBIBAGAO7Kos4VmGpU/kI5CKziUtt55qamZcwMz5UOcf/zpMQpQ/Q57ArT2PxUrbR/DuuTtZSeKKp/qh6ror9EwpZmlQRI7EoGVxZ2VcNMeKxOUZdMzAwoQ1rS4iuOXFcotfYHRxqdTQbrLXBTkpuw1Ifhki3pcmjK8SSvXaFm4/T0KEajYXlZar+NDOjkfigrMDU1EgdQdIxwZwEhHtVjxUBivK5uE1AbFIuh1Vl50ViWUjw0N3S4XwTao4zvlc/LQ4Mp+NIkN9sjFgqwrzgUvpkMwNiIQhiaIQ0iWLyyVX0Jk6Kpk4VxDKg5qxKlyM/PlO4eNobK1KcrEUBT8kJ6KS8WVByeQLiyVFh6cr152emdPNZAkYLEZhYJmozOY0eRxYAHH7Ka3LBqgdGVikYZJIBGRjIEJDvAyydtUM9GKv/zpMQsRMw6BADjHty0udgNWVkTFdL5bWmHuwKfYeLF0rf2SpDhLCodMz7l1grbMCQZkBQZrDpW2Zksfzk+xtcaAmTgtHYBBFBAK1gTo2pHUm6shJxrP9pUkzjt+8mgqt61QGHDjZw3ErHhwJHmLvX0POaQcy2t31X8ObUtmuAtVsr35yMifnZzoOhZb1PaVjLv0UqEMV7enJkWzofeErE4nB6DrjVkYEio4UFcRC+JxSneWOd/IiUKV6HqRgT5dyaIyRgRK6bmF5VbcDfJeX8404yUZIcN9MwXfqhwU6rYGBwfx9oZXcVkY3aoV+3PcCI9bkpVBrZgAC4QUFwZMBQIEQumN47GJhFnYVTGhb8nNq+mUoMmlhpGS5jmB4tGHP/zpMQrRww6QkruWPwFJiGB/tYbGRAaCgDacriJxZyKLsryvU9+UWO2KmGGqTdyxXll23nb1GJLPOuwBuKlxfgAjlQhA1D44YRpdnphgjBCRKlwCAVlIgAKCwZlKfacjkqbz7gQ7RqKLcceBkiIjFV1tYdNk7cINTQdSApN8olLlwPMtfpaZyJzdPbqcx15md+Zmb3+fpZimZNOvv6/f7OMW6ana6FCct8BwXwbtJT9PGwTLxEtUtERtIlJ9zt9e6d2PKsGCiixIsYud/lPMDCHRDCcjRaCZRXrB4HShwfKRL9h2brP297yw5mOQq87GTswiyt/WNqzOCtjB36RqgA5I4pJEofNvAwYCAGZDiakWYUAKYFhsYBFYax1Gbrkmf/zpMQhROwedlruUPyCA+BBkGB4GgEMjFALCqDphoBSJpZIwiDww4DYwgABxkHTBMDTSMNZJJiTKBr6bivdyG/CgQWBNMdBEmqY5Zfo0ji/RiDA4BWwzHjYGIRTPFBCQhkPa4QXmqADSzgODzhwsQUCMkK3ARsInCS1YTW8IBT0sOesUAAwwGJC6RjHCzrXF1wQ1xrD1QHHXHks4pi4yE9AWDi1h2sPPFHfjdSlwllJy1LIYorsxGWvs7AXEV7l/6//eP///+f/eE+u30jNkXPKjl7p7TRXGDnLuTI5idOEl1uXVnNUvKzz3FiEGLxUkNxfX8W/x/GlVSQkJ/IxkB0AA6JmrhKgAfy3KGJmHgWA4Q0rYLfswWHU0kDoyIB0DP/zpMQgQitagnbrB6gcq+L/mGooHYSwGjYtmJIMMWMGRQNIxCPYpWNAhQMIwDMMwfMJz2NDXJNFT7MwRZMKgIMZg9MreZPyYvNDSJMRhAMFAoM2NZMwqMMz2nEQxmP6WGwLqG16MGF4kmbACGDwSSpwm2fyJwy7SEpV8olssuuy+mUmdkuSkCBgDTEVssukuaKyKFSeZij94dGUJgdnIclkQQSNVJUOh5HIfbPwuv5Pc6dHR8cpDurQAqm5gZI6dt5mf0uuZ/5v//lZefk7m4YMVLHACY4DFmyIHCE4xrDaLM5nv7ah0Bsf0gpkRosrv+vzGyMfQoA4Z3qNjRg6twOQ9BRmKboIAYx3sI5KLQFDiGAUlODAMJkPBSjgYE0wlf/zpMQqQywKaKLuXxF5gECoNHs0iLoHEiBgzSHCommfgiGK4JqyGDIWHGESIg6U5iKVmr8mGgAlnpgbKUwQ205VlOoeZVAFJSzuqaU1a0MvyoarAj02Uu6XFCgZeeUONG77sNCtX2J8fy/0tDV6GIBfRZ5F7R4ShnhrDK8S/1rUGDuv0yJZ7p8+fzfH+tf/Xn/+P//84x9518PtUgPo65mowNqaPhP2bF2rBwHgShFrpvjOCEFm36RZY3JcOT5XuD+7jPLBlZ40sOR/32qXeQNSaxp5NHve29///OP9U1q3+9ax//imM6zjcPEL7do1TYQBqmqNVL2GGT0clTxqIdF0AsCDCQVM9u4wbSTYyiDi6lemWYCGZhkAmKhAYrFIOP/zpMQwOlQ6bAzj0RgO2Mw4FTITfOAB00GKSwIRUImFxIY3CTjJVlOihjB/BdHaXSLAfRre98Rn1/eDSnxfHtqSH/GfSvZS2qUmp/LcRhyzRq2v84jQmJ9bGqMRbicm6hC1uZbeapesrXafK2Pf/mm/eGv4b/////8rdZhSxgfABigFjQePCcNDagQijhAx4QiYFJYs8HGJ0H2NFhCHoqNnY4R5e3hEyxHFz1dLfGTCpXzcTdRc24wyEaUVBAFYqBlIhAoWw5VmfArUkojKLwVIx+oPmdiKVgJewXBhVDhihJmli6CAQLLQYIg2ZmK4aqSxwqAg8FNSwwbJ5OODnS2ymKYrEVpMhk1NFYU/o0hQLtBNZOmTbHe8URWVRnipEv/zpMRZNcQ6ZBTmUpCpDKUIO6T0IIoGt8tvN/zf4xji0kUvuYmzFUlyeEJCyQ0hNo0Cr2CNZU+ToLlGdXu+/fz//3fy/4et204opVOOXmeOV/UpUtKSIm3xW31uxr1svUrizcSFmTVIorPlFYVSajiqFCyhyS2b//H1GNbUt25faRIpLasKia820KEN2s9QH63hdHSAFohC+Y7CmnNjVhpN2eyW9y7NSqjdeJ/KJTGcL/MsK27NrPlJKX+l0/ea8pisgRgW5VF2Irq8MSDBgAqDShsZwIjEak6YJYZA2acYcIsZcqY5oZIeDmRt0oqGMMALQEoNEtTtV66Igt7OPtB5UiZcl5CGOZVoZBtEXzzdHOtOJdDgNDDtrTjSahrowv/zpMSVO3tuiD7Tx61YQ0HWDBApkjJGIEMUO4HEPEV8mRMTCQ12wKRXsiH5vHrHxEvJEx8UtW9/RvZ7++M71/4mim5e+ZS6Qi1YvZYXvYmAfKgAhLn3LZh4YATjyMCA7fOZttuj0qAAnJVYQMb/c7D7J6mTQNKMgbyU0MFQO/lSr2lpaK/q5a+5XnJXb//pbsxSXP/H88//PvLVuYubrStnL0K5SHn2noThAmZAAhHP0UXvK4zMQF7BttPhUxhHGUMvEDDBxpoEF2BGOZYrhBYoWBXsoImHPP+yMFBvo8rI1TrCJCWX4xduR0l6jwq3MLudCUkghH5TJiGMF0ByebGljWutL3o7NzStvcylTOl9vuHBMMyWqO2RLEs3Q+QW7f/zpMS6OoPWlf7LDeVn/delsTTe/nuM9/P/8zf+xZt4eeZrNXLMzJqbwmWft9EfclSnbwinKCJax2zXM/tMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqgAQLKsMbUA698CELMXtxodnn6nJ/OG2A/vms7lNVymd75lK36/LLLCovp+dUksqyGwkTF8O93yy/V6329q1B7JrVuWdjwgIRAdmNkyPr6OG3jaNHQXKAGRS+fYMo45QXEEoaWNzsPv7DocAQ9ekcad1pRUAi2sYo+SyW0Lobx7nlr2NdLf1aq/5vqfbeoyv9y138tlO3uVF+YnkBdfYQjcSbdWYlkWY5H6j7NxhHwg/6pvU2MzUWjbi5ReaSE0iJxApricittARIRP/zpMTKN3wijkja0+Ql1caIemQyl1jbp/w6qkpffDWFW0xBTUUzLjEwMFVVVVXADOdiX0j7l9CEfOcUgMNoJxoVZo5bwLAiwFR/y99eL2d/vCURWXbwy1nAEFuLhu729G3Ki1fn3LMqt4VvrzEllkipcn1c9IQt+fGnJ50jNnRgcUHqQQi2BsI9AIYVRgdIN0aWiCJkyQZTKAVB75nQylJFlib7lJ0hCiQq/mxDKkRGyiICX66YVUn5qrq7+dP61bW+a0ztpDaKXsqw7ttc6PJnLpP2z1njuTZOcB4YHjAcjkfHDZXk9AigL6nV2kS1jsejVUhJx9VR03LLTz8v9A4kTMkBBMY8QnCqUBPHWwbqLoZJGnSwgkpetLEr7+Tnhf/zpMTyQVQyfWDeGP1FkmOUiXe9j8soh67Uevv/HLll1UxBTYAMAxpqWs8iUZnemboTrYljJjAQkwMjARcj082NtuDy24a/d2ekF7VNWpMe8pv7N1qXLLDDWO9bq36lefm6fOit2cqN9JS+ypVLjNFHXVDB8Q1mjrbBBo/uNviIogFMGBLg2xRCqJWGAKJDCTJbxzgSa6xfqTJ9KBzapI0DQEJYwfXROp1ZUIF0rMgLCzrDmfM6xbHr/in19/HtjH+pouLPcUpSrDFu8zSBo81PKhsjaiy8Kc93NqnoZ8ld3UB8G0elHt6NtsKaDphj5pNNiNDfb8zx8qX7gxq9lUBfk2ezwXc3kYJKzzJJZkfqo+D2cVlPRarD2CqmFaq1vv/zpMT8Q+QyeYDeXvxjiLUkd82XjVllqnYr6Pe1I0kOZQYA3nL2xKJmBy+dJCRQJoFkmQyTzKYWRHrRWWQ3Sdk/Zh0Guxmc5lGM//lR/ICjV/Ggxtcwzzp8rWXP7S3t0MrwgmHn2i7CkAAhDkSFkgspMc3NCdMLHExBlyDqEiEwocyBQ14gEAVkhYekit0AgkFkMkUmbv3AipmXSKZjLREfnpU1QVSFFQiUaYra1abuNrPG9vFL2r85166+t/1+fp7X1lgtsS9rt+J6vp9MjFcghNhWq0/jvF4HMPpthGCSEyiiclQpT83HTzihh+LaqXV5YCvU8BRQaaeKHG9v8J59AYzvpFfE4HcmnIno3h3Iok6uL1iijJedKiL8fRmQTP/zpMT/RqwycODmnv1mu0GAd55wrurOctYG9SodBjw+/nhWr5fa9YqiTEFNRaqqqoIcylNqwk4apFG1hTOLDJAaDjAEq7Keg2HCFEK0DSGBxmKJqfnKAZXRmiyUvD5X/UgoQG3Jv21wNRXKyMdJ0mihAXwAeADR7nePESYBKCuSbpiZUVuLvW8Rs//3xNu0HMCusbx83v9fWd0vDvv6vP6fN8Zx5X8Odk9mCaAyabGSBExpOPYbYXw0GwvjgkFQfyGMsqfhHePgnCGmW9Yz/T7knjIscjaulK5MsxznOdc+WLTlaZqLYgE8fisVimOU40OZMsiHAsBxq87CQGAXgxycEsR8NFm8voK62oy2KAwEYQcesx1BDs4MLknyxrycJ//zpMTwQOw6fODaXpiCHo/DyqQHoQhtJwaDI/fp9nY03QUary3FMkCWBFRVDVynNIp2NU1NuW6+9z6mVqrljjZxw5cllZwj6h5wjCfXZQkqJb8vEsFRxlI1Fgam5t6JGwhgZm5uLpwj4o9pqSKkbC+Immm1fKFGFlF6W3KPX0KxMRqM7ImiT6ysA49BKtKY7WoINdNpL+OrEHyYM37SYNZLTs+g13Zl0lAYfTsf1ykIpiK11RP08TuNSZsxJpLDYfYYTFJ+Kta8/UmiENvg0e8JDrEc1AYwFP9K9sSMreJ8MqYYFBEyxQMvkpQIg2HTIXFb4xRxkYQHphJquo4he4wwS7hbtgShQgELuBwxWI8hCEusFHJGjUAOOS+V2BiGuP/zpMT/SgQ6dMDKcxxQGwwSHAQI8cKkoHJQHEATVl21Y0g0GA4JHFU6FZULXMmg4bcRoJPeD0K+V9r0iAKQmT6toDqe0kaFfepffWHruDJnER7v0GkLMa61zkl/DZVk9FZTzjZaKJtTOkzqXFPrFxj4nhceJu61u+yjKnV/hLDEqyieJK7ubsaq7aBJGiLZjKqtLelru2ZHSPvMvs/25qB5u3GallxGuvUxJ6oZayyqGZJZh10XJYi2J07SfM25kTXk0iJqrO9IWuMPY5AUBtQSbR9UkqRc78MnYuNAXUu5ymMoPQAyd0WiJCMwhiGHeQSotioVLQolmwjE6QECCkRhnq8hoxqaQWhKxEdVLAAguMqSGUNEfEODXho6/DQBNP/zpMTqQbw6dYB5sRyGBg1CPy9nGfZDk11L1KJTpAazaCVUF3P0qm0GTgRoQujw4RvAUlkomCQvFCaUiLzWZu9SOIW7mrbxUnQlmO8Wqjsm6S9e1UYfUARPIg93c4YnzELk4jEYdsb/NnJFbtGmnJiikjXRg4Gppoi6PLQs4KcEpxMlLVKgZK7hnd32M1ojLKWOwJKM4tFargxR+mtvlFIRKXAaE/8CQFRUtLDr1PO7LwO07jstOX3BznQ5CXKYyuafirh22rLykNKqsoDALTEvEjmBRJR0Sc+ag69GpvvkBhAhZepHchaiYn0weSKqigkVRgCk0bjSl+BIIXYgOfAFFWsLkCJy9myh7K4mJuC4nUT2BTxJoKqmyRSFiApa7P/zpMT2QqQ6aYBJsRxXyUocdm6FYgEhKT0aUytS9QyLKfqBB4Aq1nAdxZJvyLSNBi1iOb4md5cY0AbDGpyGHeWI/GOb6RV+4bikvjkpcumxgp1WKlm3KcRyHxh6A4s6EbbgtHcuKCeTzU7N6O62dvw/K+z1O7crajceQuXcx6q9c7N9u38tzl18da2ys735Xey07+Qy9nfN7TM5S0VpjeabMIUiNV47nR568ei4040YNWJjj697FLRULh8y8tLaGCEBiIZYsLTwhnogvjUFAhHB6ITvzTLM30pWsNjk0Zdh9WC11jSxQ+tA0af5WNB1SLBWFBDWjqZK5uobItt3UJUMR5gpyGUJusOQhTOUxQfgJKNba80QmXJJrPxkrJWAF//zpMT+RKw6dPDDMVyot2NBSIS8WcLGToc9fzM3TYg9cHWAaEI6lMiM+pgEBYAJU0NGwIAtgs6XCMGhXMkqcNpDZHmbMWgWJAOBoTmWGwa0IxigGK9WIBQqZrWYcwjCwEWq6jwmMSeYcJiQqKRgAGGBBGY8ERsqOBE4MSgtbKrgAEBoYEQTaXDzd2LqHyOkn+MPLjxKdmL1G5DM5XflKQ6YZgMEp7O7Ki2bBk5VRxr4Yoppb8WRSMEOLAl3NaZ7AOQuBe3BsOwnCEHpPu7xsk3inz85pm2NUxiTdY1a2l8KfMKFB0xNiOUSeUjGPMnrY1tB2o5Sw3qpMMl5pB1l1OlDEAxt0CCmEUuYjOk0szRzsYHrcxH+zPVhcRXFqPtn6v/zpMT+U6Q6aYDvHryaopVRlp+wG8tLtrULxTkJTo+gkRervkiQlgZ3wrxJkSN0GyDdH7RqQ5DleTl4rjmPkW4lzlFkFeHEokOZWFJFycy+pUtx1HKZwsSuOqHqdoWChh74abiYRnKECGxSS3hkBDAQTDVAnTAIPgcGZWBxgyH5kapJyEgZiwAMAWi3RBGmTgQgDTBAVehiZyb/PmFA4CDW9SbEacaofnba5yiaDjgxcKMWPDdHoMR1LrzzAwGBAGYOBLGiUwrYYMAJ80NiAEBCdKQyon6bEXgBoXKTCQBOodDTDwkxIeQSGRiBgogtMEg4iAINTpclRsR4L0lIiLZtt0JXrSaPZjM8t4tYzBjD5HpWWBnc5daz61rv7pj/dP/zpMTCSKNibKDu3trevndc/O7bhzYg60zK2J8Sm/C34iHm+qFUq2kGIS96rsp4hjAtKk5kOHgnn7W0HuzK5CobWuVRJE1djaGqPAcXrGxTwNvb1w/vGlkxXUHANMJgqTEBmesVjkAqAz0jpUHVAPeErnEQzDCxDGmnA09lRVCZnN8goQtiaqmgKE01BTDLgMYMmq3AZCZo0aMucqHoZABfMbiZm7UKBmJgJSGdw0kgrUtKKiyHHnoyqRUq+wUKnCoezzVETYpLf6oowWmypslVE+pHfrMOBIXWSpauZgyNzZXfYjGX9fUcEVkOEMnZrbh32ampNJIeAmUlrZL2utt///PFfxVfMtutsq8Xaktqnwehhyy1ddCUhBj88hRCPP/zpMSyOxQydATix7FLOLHjYeiUVjYXDYPI2j2QSQfEWmjTJRnyyXBw5MhmCgxcMNX14Wl6c/p8jLBHkmX9I4syfh73kOi6lUAIEgDQTKallUAjIAMjJAOLzXYUzJGg04gjGIHEgIXnWCSVONFMwGFECU80cwKMQ4Gu7QyROww0BxgCtBl0TcMw2HjAYAZpKnSEAAMdHExwA2oP6uQChV1ojapX/YdFsv3fhdTPGvbhq1bwoHrZ84cxJ3jbozaY7ljSxwVXv1yLaQ12V68tgV99hYc02lP2e6ZsnTk9+AtGhmvlctYqd7N3WOfg+f///+XpP87GDm5unI4PLoEAIJsGiilIWoHB8NRm8QkvMOSJw/0gY+3K0sgZ4MZX11vf+P/zpMTYO3Q2fi7jDajwzNSVbdc9/sP8zLfEbjt9+avTDJLxqx7kjEANnAJNGCwUGAIHruGQkMdG6Ouj1MLAQBwDmDwGGN6Hm6uWmlwamAiQ1TiAJNPiTLhIMD3QCoCoEYeeGPkwcNSJLcw8bLsgolQ0LOGBARlC8ZeXGgiRhwKYSZmXu5yYgaWUCQumWYOEmPjI0OrCylwAEHggIAwU47E4GWHY6+rZS4ZgoGYIHGKhwOEkJhgwgYEGmLEYCDWcuBAo0Fl8VeuYxqNQu4iGREuaJrnkvlzLAHERoqCECzD3CUkShDionsWZrgP4LzbWpozE2p+d7rDp+6pbd42dZzmA+hY+WaK9r9K+GqG/SrNCVxgLgzyldNKFtJf2M6DeVP/zpMT9VDw6WADu3rydavgNxKS2PXyjSjEmVXMn084rcRXuOqK6DJXadSDmrWVldPYqYkmmYV2vHK2ObG5KlKQnjvCmcnla/ebeS17+PFiz/3rA3aFvepI89sSRZawbv3SGYaaSXmHhADs9GgtMDwgHgBLAtmtKMmaAGl6lsAELzJeWzW9CjAEIy4ZhgCpgmNqBg8BjsoTDAQCRUchIoUBEN2/BKmNLMXyEBzJRjdMxpSIDBWWMqHPscOemCotDgZw8JUTLkkznMQwQsMSCcV0U0wKDSUUGhtc6J4MBl3ZwFBEABiCgQWDgaQzTndSKLxPVA7uMvaS89NNyh9ovJNvhWdKxakKuoPYo9j/ulTQDD9PfxpdY8y7z8Y7KvumaQ//zpMS/SfQ6YADumPy9+ayZnKV/++OswXzdlqassM2LpfJrBaPVYUonjNwmXJ5fPRBaKkoBcGVI07Jk5dPBhnlN99Vbu2yFA5qqJ9uyE/BGfHSbV8CFzjL1SM/HSNu+wtTzvWp19tevTNZhdq/2R+sZhYvjlH4oAsA5Nw4yMwQzjYgxSWMFAEFDkEIk3YPDFgVSqLbBYAHRmkFQaPAAOAIhDxrxcgoJIgQSWrMfscxQEXzae1owoNgEOlzJpq3GJgkZAE6e6NZIDTRLbNFC0wwAVjQaOAhorkPtgp0rVGpTaqkwNjMzckhEAaWvZVRIheoKji/0DgUJrDO9T2EjGJOtasuHDsVsZyt3YzS6jrjRqNW5av7WdWmhEunvsWLu///zpMSqRbwyZLTjB+09X+W9L6lnlqVIqmln/nqWyHXoZm8zs59q55/x16miwdqQMnZoOjacTanUCY8Sl1Mk4sl5bc+QUJw4Mlw5ldDrhPqyfnZUPFy3fOMe/bwLvdi/XXk35elKXccYYGb2ztB8YVykd6FR9UWHVIFXpqF0kCxleDBsQRCBBb5Q0wiBY3sD0mFkaAMcBEwGNA0EQMwEC4vOWSABDnVJMGJ4Eg0BWiiAEzJA+ESEXSgMS3ZkiF48Az8TxUHc1vBwMDF9nGEYBFcj4tlErjRbqktbuKzMG7lSwpLmxR1VGrtWzolWNxgC29QqcAgYpLoegBnc7hamDwtbWTliyXnKBVTanM5VekGHq29WmeT5znX3/vfzaS94l//zpMSmRXvWWADuHy3NPiPWmvE3Pr1xE39wHsKhbIKeZk8TuWqvUywqoakRyAum2pkMpQIxmKQUozEIamYkKEuSRJk+bWR4dsZPR0ov7nkdrzqM+jKBzevXFV401rFrwNOT7yZVkTC7XFKUuz1pmkfFK4gzjARmMuGmeuoqppS6SOpgigxo+F5fJOIiDYCmEY5Cug404FAQYVhwcbiqYkgCKAECQgMAhJOnkEBRYGCoCqahUIAaed2EAIJhEABmsUw0HsNIMDIVmNQGEADiwC4vMYGg8lxC8KZssVy5yCpRzlWZajatV4I5jaoaUWAm9DTS1hBoKXDpKCncqfq8tP/d5l2PX94Urp3fzxpwvD3RVKZNTezouqM+502Ie3mR+//zpMSjP7wSXADomcQNrHV9rqU7mSVqnvKyaIQAXnKxcHTLBXUl1E+Wh1eLCxSfCSkkcTMqmZgWLUaSUetqG4cxNUYPo2ZW2vVFZ6aN/bdcVHtUeGzurZWwWvaPmK7W3bM3o5035xyVUQChaisDq9MIxcN4QHBwZsqAwNGEopG3I8iQxIUmAYDAgmTJZnjBQB1NwqAJg2LxubLYsM4sAilBgWDBgE4RjQBAABQFA4YAAwZpryl+oOpq5IJBwmEuL3HhEQFlYNV+4wDSZ/qCqH+/trt7XKz9WbnzSw7uyuq6AQAxEE8i+8mTA89zGq5++cjrJLHNylu07vtCAQKVKiAMIKlsyhKZo76tmMnNLbyC3zWtKzY6XTBrzlcOC8bH9//zpMS3QNQSWBLqmcRQwapcUDgT0NZuhjDhcE5Q1GJzR6hPOEYuvLC9sUmUfWopcrjDT2ay6smuwOJ1x4XDyly56xwroaP72t+UjZa9zrf1Mv/Uh77t3dDa1Qw3KHTQwMFoM5iNhIRlAwLshYcmEIcHDFi6vxEITO3zGm+3pbgw6MTZSyN4jUwUDltrYGiUcyJwNDEfDh2Y0LIs0om/z+qNAEGM0t5xEtDB+ubfW33WUSp//5VK+/urIMt6cF5Ifqy1YMt1IInPvDYh/mF3C1Yz1nKZfnfgGQxvvAKHHIjCFdNqGNt/U7lbY3r89Q7rhX36s5uKrlnFSUouOsIwMxFfRoRclQ22Ztfqjlpspwu7yfqq/lL+0mbzrLxWU06/JP/zpMTGNqPCYArgk8WEoxFI80YSP7e1P+a6MamX27Ci38WHYGWFAIAGFBkm9SVGHAEgYZgwITAYITE6vzGkGV7xQwpBQx2cg5BD0DCpZEYPmN7DHgplmLICmBwAGAYMmDQqGnjnm7AwGazCgIGkJwyWbCBy+KLuEROZsETs8kkKAjOM7+ChEel4RvQ8xp3xL9y3TyEYjMCeFeOA1TfAkgOwnqdFaRJO15WLzaqE6r1U4pAtlkguVdCQ9ctkG8akW3v9Y1asf5+v9Yz/87+91+Nevpi8K23uLvmqDTUWW1I7m6YW5CYatmbScuTU6bBZGo/IaQwXpVI3MdXYqwO0y6nvGniSbU7DhnfbVqcZVK1OShOdtXnb5odoN24WXVYqvf/zpMT+RuQCUADu3uWatlKm4UFqiMeYu8v4rhdwhxZo14+/W/nkfrSuFdVMlUMtgQ6iITjNJ0wcEYoF4BAQDB0ZWNYDqrEgoaeYOAUY4oQfnouY8g2YNgqYLAeBQuMXqAMnAqMCgZCoLmCorGTtxGcxQCgVkAJruMJQoMfwYSJafADATAoRWBO3hSshdTlJqmeaKfrrcs7mWUMwxhu1MP1LJ3GBWJMQlLeMiXIPAEvaUNBfyPxvKSQ9Gbdx6IahcC1ok+0jnAMUAlVip/1eq8jSku1puxcireev8LrMeZy4/TOMi0iGy+MqCPAhmgiGKGUmzoyfo6VX1By17ywql9XaHfVK18WU+y595QctHxi8iXLHkFKtLpPKiRNCqQVJXf/zpMT0QgPeUADomcVHH0a6Lcq3V3Mf35ilams2Sd/JGkxBTUUIBYDytcfcQA8aj0wYXAiJCUlqXUMS5sNvRJGg8RFiRhSBJwp1BkgFgoARhsI4AB8ynio3oD0YAcwfAUHAIZJokd7O+ZVg4oILAsYEgKYMB6bgSvG2doRAh4DU4Pk8faytTKg+ldm3d5ah2e5+daV9vamX1kkOYVG5M/fh0YGSVEiWtz87VmpPB0t24LZoDkcjgB4o7R1L4qCTSU0kRB4VUtRQ8oL2H6irFlWamuljK7CVqMsSnl+tikt4wZO5YyEAk8FYDQX1GhLggHAVEQpAZJ4mJ2XvnSlKSSitSGPUk1OVSpZFtIlZK1qIaFWJsIGUSzJIQm0YlIKRHv/zpMT7Q5QKTDTuUxVeLLrVvVbz+Pld12NlOK84Xf9IlQw1UhpeqQxjGI2iABUMByT/BwDpgwkdGdyAWBgIhgBcAgYGA0JCaFJYocdiYDIIxg8hRGCEBGDSbDHbE1MC0AACARhYF4kD9MR9NQwCAMjAOABZsDQDAwCAwZgHVeOlkocDQNKSNw1I39FQBWDU9i/WkWFNPZubGc6sPWcabOzKZhfPKaSigAhcx9G2ZnOJMKwuXDDiPsUtUrTGaAA4FJZDzeF/ELboidcc31nPnm190/9YsjY9gTSrUaP7OLhm+Ie5av4MfWc2+MRoOmHUmKGk+X4zMjBwv4qlUMiNezN7UGusrhdFvQSEqrq1hgOLjLdmgSwbf5YYTPQ7q6tUNf/zpMT/S1wqQCLz2bOVV5HjyDU6gTE4rkwc1Z4SWwEIK0lD4rXu/vZh57nS3bbfajdHJX5uXf61YLDSSkxBTUUzLjEwMKqqqqqqAKHX8bcLAAYDj6bQvwEEuOAOJAeMB0ZfOoavigWAJXeCBMMPBLPAAbMNhFMFQTMHgKMdhcMnouNByAMQQREQBGBYmme6ymlylhCErHRNMBwLEhXQgkOS7EBBcGxJTKIn16bn+5IjFu/1Pb/eZN2lZ0QHEOlOjnH0pSCmsnkWwqmVvZ2CCf6qYzOYXqXlqIQitbfM3N3E8M3Ertpzdx9f81X8vXTnxMTfKyNW190DwSjkJCYQwaCUOxJcB5DndGi5zZ13DvcX/wQYWnajBcu6QQXIfMDgmv/zpMTWOoO6UBLr0TEwPiQb2I1j52MJgI5bsupsZdVf/Ex/Y0nuDA2Cq3n9hAmMwOmFYbCQrmCBIHPJnGTIrIGkQDmUSuGO+Vm7hllQHjAAezQdUzuF6zfg5zCAGDBsLTEIejHGRzUApTLUYjBUIxUFzBsSQwBC2SqaZ4JAVFder5svfCZiMM53oewrXKWmyqY096mrdt2KbmpyRRXCLt0ZmydCSFAN4uRRhdUVgeXZ1Y4/Mpkq/GBKY1JPMPtWqBxgYUpQlci24a8ry5Fp9xmZSz5k89vvPP01naM0ssWwPP3o6pWEE5odFEfXCT60WJsV0L7Cu9k9Ng1aosuWrYz5ya1xp9cpYc2W8aYElsPw7OVSQULG0I6OwjhLp8sXe//zpMT+RFQSQADo2cWLdlala+Na3Wuvwsos5zIO7vs/akxBsOAI8hmMAYYOkybJ92bsGaIgAdExEGIzLS4yxEQwuAEwbAcx2Bk27cY1fLwMEALCuYSMWYVJEZhgAYsCOb+anFSR/PcducGZEx1cCbIVGknxjIgBABClQ5k0ZpXHmX4h12LcRm5Rvki+tV3VsSa7Xn8tz1uc5GYJjMNxWIwmBnGm1I0sOcneJKRsurrLiSRh4V9V1GYqHy/F6ZcVGsggituQ2+M4pHFLzzMXrYLW3maXcnP6mzOdN5jtXUvVnUV6IFuUkM7aIPDmhnEEV1T3NOczc99cc1V3aYgZaQmHurSdvMo33XuhXtum5btDYaCsuNxOLxcQIlaGhD/Trv/zpMT9RCwuQBTu2Nn1MguxlaPefwN3jtzEDlVVGOd9PUxBTUUMYO0kaOgEKH+c4QQOg2YGgwLAkZDjQTBqYEBaYAAMYRBsZ6lEYmhWYjAWYSFMZpMOZfisYZiEKC+ZFpyZsFqYpAGYBBkY6BcZUh8YDA2DgpEYYhgrLMlzQW3LsttD7AlFXpvP/IIXjKq9XZW0msnv9DTc2Jui6NKmYOU4gDczHNW5DiaE7Y1a2TiaJMVrSjXw1nnXX6znzn7P7WzP/Obb7XggiYR9alrM7MzOWW5vZkzM9jFawKM5xNRq44xpnJdMSa1m7XJyrMz7bOycNUgsjuHCYpup5IxsoNlXLIzKxnQcZQsKTP03j2ZGFUNpHj+joUqXUZehrCLg1f/zpMT7Q5QyPCrrH1xFGmiL1dT5rp5iXcOLaWM9te8l1UxBTUUzLjEwMFVVVVVVVVVVVYweYBQAhgJgemD4MMaHw5pg/A1FZiIA054nMDHAgtBxMZneGjg4MAxkGNv/jazRrJhLUYcVnA3Bn58PJxljwf+HmSH4cHmBi5irMZCFsmYOndF6lMlqsV4rGJuxZFWH6Id52dvPTSa87s05UuOEAfVofIAkHx+dJU6hStbgke0iHVznf6KVuxUa3Znp3fn/rv7P/fbPXyd3ezJpa270zkzNpmtMl56bxy+Vt4r8avn1kPf2kFnpYs1Balrz8Fn0rqEJBk2K7E1onGQJiSTR6CcyODRGsMlo8KxkWGE2F1NrRqJp4DY0Wg130JYrEv/zpMTtQCw6MAj22DxatZ85MbHtnHL836xU016yL9atGkxBTUWBZ0wnCgweGsxv7Q+fLkweD8xQTDAswEoCgsYoIoXCIDMGEyIGAwSY+Zg48M0BjH0Y2dMBRGbDJBcdNxfjW244M6NVEzQHc1gtgYaC0DXUwZLYoIYaPgiASeQKxYfnetQLnYsmXZ5CtaendPRJaLS4/FJyCy9wpgdgNg5IpWiJiAepy3hp5X3+pX9p2ff5tNIvyeW3jWMNnic/LhgtM0awzksHj7exOasm/xIewPZ8KO6xd8XF2GjjRuZPlY+PcebRe009lceg2Na0dKmj46OiaamJyIoqEpk9HlSSmmRzOmjiMsCWSWHXFyM7DlIVKimASiK6cLicdHsm8f/zpMT7Q6w6IAju2DxHKReVT0qNKouvBNa6tvWFjNbszUwCcoKmCAEmFQXmf7lHG7vCQKmNINDINmDQUAraF1hz0TvGQGgIqBp4yGL/CFsbOALbiYeEfDulmYJvCJ+BT4OWmHACMUteLJ3M6SKh2WqbLeYDFaOo7javDSF09bPUR20OzI8xE9z1cUCUcC2ZQWatWBkpgiPp62uKQuYL7qZYJTrwklNSSicqsvOR4Soh2Lqcs294xXMpnrWswbW6FCumLRdUl4DxaOSyXRBPVzTbqXfOCcuvRlmtPlOyJJZd2z10PUR0VR1fJtYNdZWWi6aNNS9SsVYOtNly2h0n5bsrfhgQiUhgJEXkuqj0xmzJ7c5Ek8TIyStICJM9qKM+df/zpMT+RHQ6CEjumFxMmNLJTlTMZUMnlsEda9z18+P4MRggMhBjJcbxMmoD5lWSbChE18YcZggwMLAjFQIwMRMMA0SEywEMmHgDKwSJBBYYyKGdCYJRhCCmMAKdSiorSpH6qFEjy2kAMc4pdKNiVbDFlVhzItGWUywtq9PKmYzkPP5XH8XZyTbPtJKdpim8Yoxj1Sy0fpbSHF3Yh1k8Dyh1pVIRyWz7Dg3SFZV+3kskQ8H4+Wr/JJ+VkhbEkivkMPQ6ZGK4svIyG2dmyGYLIySsHJOIhSPnVGpmuaWy0OR2c81r1C6PRweHpuW2D1EZWQeMFmGTyc2Ldd4+LDT3pFa/h2Wx3admmwF3cJZUJa45bW3HFQv90/fvEVV73xM2lv/zpMT/Ruw59BLb2PQNDhjFiEdIN0VVnnaxDfQS8cRv2xZFC0VGi664wkxBTUUzLjEwMG/gB/BQmMAjQYhG9phqIwXCRlJgCHHsftszpS1B1YtIsEWWLhQ8qJnUrlFDDsW5FYNiqhnfNqhlknan719SJOru2F/STS9dm5CWjlZDrfspTOTY6JmZDYjFUhSwdR3u0McRjkhQudMG8hw+kblIvT5D5IUcLWumJCBfn+/ZFlvazeejDPPDc6cXM6T/MvVZoCpUCLQlctOp9Pn0ioUj1VdVm9EIuEV/6kku4bWBBBAU2njkEQKo1orJXILjjpqlSAyjhSFtDWokmQwdYIDkMUWRJmYDDw2UaJz0cSj010lVZn1oqUo298u3p9uGMP/zpMTtQBw5+BTb0xy9vPFUTmU9xJNZclSUaPG7OtIEFUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ4VTbmrwAFwTvxC0J6jkQcXcOH5VllI5+ZsU1ibic1nlS/V3CliubXCj1rMuFeswnj14zPay1lsukw5yo5ffLLxCfdpuQq8GVdJtT5sxJ16/iVbU0nlTk51CroaRLZFfMr18aaHqxnHIaYjLedhcChcHOOeiPUxCG97A0Tn25YHBwwSul44xMlHgtgGFZeN67V5n3XYjpdWH62yNzcOIs55NUxW1suaiq1tbqqLjpKigyCDu5hpa8qZYSZdxCjXc+5x+ifPVLb9bwasOLHq/7OP1fWxvlM9u1Km4/JDqP/zpMTePIQ6APzL2PwJmXxhqx2fltZHAcpD5chNNq64WSAkIBBcajkmJGhpIGAkZdComhNBUEZaw1tYLkLjtvNzTvNAbK16EPq6NlEpUmmDQczlcy2Jcb0BtVJdWFMyc4FKcCoP1NHE3LuEhHgqdiYzGfpZbLcMZYPNJnShy8yQzcTqmZDvhNyqwq9Rm1QzF7cHHrlagFQ4KlbVKvSJSOb9NP9Nu6KEJzwQyQ86twDgpJhUOh+QxFOTU7Kixw+oYnJuY2KgYFVKCJ3YPjwmmwlkI+A+vFRwQyxRIiO6LHjclQQFpKoJpbDyV+LoqFQ6DweS0268RVUMKIBR2HQlj0AoQlgNyUgFgfVBgZbhzEeGSGRztkzeXIhBElaNJ+TCqv/zpMT/R0w55Ajb2Px2CsrXHUCAXDMKlaopskuwmNrzw6SCyJCUxCU2LCUqhoxluBH+dnOmYmgOHTHxdTtrpIBtngc7XiOLeuS9GKaSuOdhcm1Qup3he0ynzxhFKiHEuj+AqIRbZGYtprxz9LgikAmUZ6i5i09OQKJzseTMPjpYcGJEH/3T4M0IirLJkES9HJaIohE+99XolxykMYS0EQLCOk5K+Yhm2ZrTkrUxKPx6QqPtHD5DOhjJaMVx+epKHYxTEyDH5HtspjowdFJYsMyk0PJ+IIEjpMYGCWJIWyIkhOEh/8CxDeNzug/HpCwcGDhO6mK4NQbm7aMmCQOgkRndx1x4cDvXBeZAyJEQ/rHqsKNHkerKaIJTUvjlKpW6cP/zpMT0Q8w56ADb2HyQ+MVJeiPj4/tyVSugXGqZasXDx8nTZquZI6FVCUUAZg8ZGvlecCpBmELGdDGIhsPHdlQcI77SE+WGxphz1Sk9GFBoonx+I5HNzcdEiChdDk4r4ytiuB1KhiOdVMqeZUcbqFqg8zAnQ+Jnb5PJdTRGE/0inKqFKq1IIeSUWkxToui6FcwKqppswASExgUjB0ORBWjE9hfJQOFIMhjG0YhuNSgqGg4EBqic1bUqjzkruCUgnG+d3fManiVDPTqEvHSYzWkklvuJYV56UzQayovHw7orM0sRejLZZZQ3UdFZYPjzkpzAXEtTI/SorGTUEC0mspz1IfRlQjvHR+Si63okLSWYnixAII8nzsB6rs0uTNFWDf/zpMT3RQQ57BDj2LxVVGr6M/PT1YVjaF2i0qFyxeJokL7IcI/zyVCRolGzFGI51yN5hSKJAAiqR0QQCijaQ/UQbpfFGpzCwWJWvUQ4PIsRsq0Hx1Qf7QkFMhUSNOYyvQ1OphoJAEyI8eXEkquJmCcmBg444CovJdjNEwhHpbHFeTzsSyePJyYsPE0gjurHV8rB28VUBuqQtjI8EkfUrLQrKaUez4pQB2hj+ICRCKBIuNfrz+A6EgxNL8cI7HsMKMlnxKPFis/NzZ06o+YEo5JJqTj0tCCXBNAqkEUgHInl6yVvXrH5fJDhMLigpFg2reKip89RKFZELB6elhStE1GiWE2MslVRp9JRO1Q82ILhTN3CdAlZJSpeaPa4k1muFf/zpMT2Q7Q56ADb2FzHaOqXEgCC5ZxGuPychwkpUuPGBOBuVENpTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVmVOt8tKh0I4BDnoBRKiz7PZOuxXsUNPV3av087Y5Ur09JjjS0Nq9arSi3WllPP0Naah6e7PVaaHJqUZZzMhlkjiNJE5TL4c+xJKefZG4jjSKSPk8diMUcIm166kJUVPZp2vEUsqD5k/LoQk6B0zJbZhGSlp8uNSwesEO2K4Ttgcy8WS6rpG3Y8qqQ0IzXL5d2JMqXLZWO0dw4iqrXoiekexxeslDVCTELP01N5STZFNiohOoPwTlMdxjMR29Te8UPNWUQFwYdZzpQU57COpgMGk56v/zpMTTOZQ6CFzLDaxCDT3RpwaSJ2JlBKcwRsqyBVE0lW/kFHUw6g5VcwpgAGYdT1YhPMoYMvFkr6S17Xolj6xqvKn3ldqLU9Z/5iRVZdIsJbTv3SyhANZ1MFkWtuCBW1WyIQOxDbp4uT9ubFSEYPwzkmTM63FDjMXDQLoS8vqGj3QZjLlUnOwjdNY42F+F3FfXJIno0FCS6IWbVVGwlECMDqJGcqnO2rDGqV6CY2VyJ0gUulnTKcjagUUMpOoQ2N6DWXjmwmwvrg7VU8nT93Tku1CmVbNlFP0/QmKWUSWaXHSEqmJjI4i2yhQz4pNClgPiAmRixwbJALm2NZMmRkgTITR5GSS68DMeTlRs+oBQLsNvYIDDk+RICEk4sYJ2S//zpMT/RiQ58BTT0zwwHTaJcUXKlwYFZ4uoJCdURBRCVEpjhUTCVVqgoaZKUbwC8xgwiRaYqCij7RGdNfoGgJdvpKXWd93G9d2C86R2ZTNQBAb/xV/W5uDH4i5Vl/1Almw2DXUaHFyJyyoFiLYtkFGsSNmRFSyOBVG6piaosxRqFMyhtOY9kwa6nQkTU7WUvKOTyawVR3DvWC5DQH+f57F3UZpsK4Oswz0HnKyl/E+A5p8mjrZpDhVLgIQsLtQxEKc45hrlRMjNIuFcerce6bNBdq30MRC3YQD84eH0isHRZGxcLCYr+gDqZQH45KBSMiQidhw2XklaVCscngkHJyjWXQ1rFVJbSEgtn5wRyeV4TVaoOB+BqrXl8+H14cTZQf/zpMT5Scw56BLT2Tg8luGCcRqFg30eyAfMJeeSrzmitCNI3Vl/VGRKXnCRYWHGxzLb9lSdEXuPLj+ZKkUyIuHhwaYNAgBQwtAhgrA98apFMFLGSQDKpbSwpx9tLXWpu4bzrsnY/yZm8HAAKBcGsFIIY/FfJXFfJp0W9XnjAZGBlZWvJuKI4Ji6pxzrFaEEr2dGKZZS8SQ/2ldEoLASxEKaI9jmmPW+LYTghZdhwE4OB43On65SLEumBvhtZLGVlljUjtsGM4rOkynydxnza/XDfZ8higRiiST9QK9PqNSsyvYU42x3jXIu49FsozfNcx50+7IW0tROGpeSJ6m+aFUPfp5ZTjEuVerlSnGZ4fjIxsKfXzncj9Qscbeu1Q9cXv/zpMTkS9w58AFaeACeSpeqA70WfxK1OtEkOg8DgJYSxpWT+mOZcsCgguV1OhbYrE/BSzX7osf5PykUjowlao1O1pAt7SQcR8y4xfBXCUEnZ0omWdPoe/gVCQDIQQVJZMBMDIwTgHCACkxaQqI3AbRzAzAjMwYf40DC6JZiDgBgEBIYiwQhgGAN40FhwH1UvMcgECjUAia5DEVi6ByAUwyBTD4FMbMAQy012PDKJyt9tZWEMJNR3KUxcCSzBetFeX5f+WHIo4c+3dWOiUQUEwKwCDgCZBG9PE7/LNZ/AwERN/5febdXZikbgwCRBC8VBJeYwMPp361+7y5P0kERR5H3kb9zUUcgSHBgEDuCBgQ8SQS7051p595vut9/t6phR//zpMTHX2w6NNGe4ABXtS/bzp8/poEtQ3BjW43dgiBsHIXnZoLGPLFih1ztT89VJzG3y3Xjj8VIcvPkre48y7aA9+C3YcEwgEEQhEg8kiEDAFA8wgAAgXgoWhhLAQmDCLR1tbtYW6Wi/C5jjT1rNPy/jnRsLUuLsCQA3DjUIaTABQcEYBFgGHANrFd+X/3SYeY1BoyXTJYEMbksHBsyQLDEIrBxhMSFwYHpioAg4+mNwIZdBgCBIGCaE8wQFkq0WkDSsDqGAQzBKfK8QUEhlrH5kmKIsQZbcEhgYJjgaKlSGKyMgCos/UoGgeYcphA0YWWiAWwdKFvAFSAdCkKhaX1VCZGZRfBaakOzjN01H4s4zcAYU0opW6sya419x5qtOf/zpMRcS8Q6XDHdyAAbp/rRmB7k2465UMGcpOqBCQ6lroYwPA7vztLN0s7Kofg5u7hroIgE0l4qBx1lMWZ7BcnoK+pdOW5fYxwzz7f/vfx/Wv5hj//r+Za/fcef+OeX/3uWNfv71br0mUNOdEpPelsVjjrV+4x1YWzLqCNQazSilW6ser2qGi7zd/VNav0lC/stjM6r2CFYmXr1nn3LOw81NbTarldJYViLXFE/Wi2kDu888bX+g6yVitt4kTpHOUMoWAWGhMAw1BDQWeTVyX7qRS/R1qmNNzGtUvYapu/Uh5zW3TxBwZmWFKmxzjGLgFl8i3pgqAxkUa5wINxhkFQkCr9sQMBAVDhHQMbvKpTDojHl1FqxJaBhRBjyAsNWs//zpMRAS6wyWADunt0MFAJgi5s5whlm9VmfAqkbNClIsTdTUacKG5iUVbUFtkkr9z1DRy7F6HEa60dXqY6miOywwUCg46JGgMQQAMQjC8n/dty4jAKmrPIiyt41ZhwOEFCYm68T2nk2jorJExEjNUCfMHflv8Xf///FdfX+9f/3/9LTeHe/zD8tI70n6nXTa4P1lOtifVEJggpOFLGcIVGBdqRCWdQR0/b7+rtu4F5W+E8Y40F8pkgThPkgDgJsSRGlidiPFAZIyTGP0+z8PQ5UixK00VWT+iUH4l2t0snyCTLFM2sxuGI4wz0VlkqwdGezffNoF92XmrUNDYIArUFHADymCRRmcFumUYRmCYEqhEIGmB4IGKpsGSZIgYQ26f/zpMQkQ3wyZKTqGckig5QEwKCsiA+R0syyEtSNBAgpuUzCPRgGARVAla8SijAzAIBzAcSASH5hiCaI8DtGXi1yJw/P3ZTZboy+3qji0rdicmqeSsFXMqB90bS4KZrYyABgMDCvWvvK2j0R1pleUSiu+rfskfl/XNgpgKgb8QcKKwdiMJJ0gUlG6j7pIiP1j0X6m8l/l7br/Sr3JQJgflHFXixizY+oYqulun4hL4ly61Zmtatbe8EN3qL4Wzk5DlINYGQPLAHLRrPQVEkucwR8R61YxHao4Fa5fJLRyeCAQgPiLFAhgZUKojpG7WcrrUx5WtcrDrQOAS2FQykMHACYBDWYYdIAQlMVBMEhUCwimBQMmBYdGO5zEAIKWsvlzP/zpMQpQ5Q6WAzqH8yoYA9EhUDXn+ht3ACBhg4ALOIpI4jDDhO/2HZKX9GAKMEwoMKwIEgCeFltZW4uk60uheFBAVme7d5VoGHO9S6lMYL3F2m+a0xK0z4s8Xyd9dqpYOdqSOU/0ujVG4L80sNRaJQ80ldMCjQhFhDAVD3xU0Ysz3MNcD5kVpJ8qXaNrkuCLtePr76rE9rJw0BUPSmGitD5HbDxUndXoile4u/cnPki1nCgZ1GatV2WioFoVpkrkuxuPGliSLFKqYsKO73BbGxxnTxwKVJthIzdwTFrVkz5hpBlmjSxZvnOcRtvca3v/5gvagAwwp4o09AAGAeYOAcZUtwfSy2Z5iqYTheYAgkYCgAk0IwUMERLBQFhgBsqr//zpMQtOOwqWUrqH10PLRS4fRxJXNULclVhEAoQB8ulkjrddWTzFE9SQz/XbbIGgUg4ccoE7DgQBssSH5bwcOZSAaCMGlINKTjl/qmdPZp+rrU5Ej+brv+lOr/6+l+bmqv+6+W57q9+kRkoYko9WZ/E5fU8rFwwxINjEUSA3FohJEueB0IWah4J9yMkOgn5qRD7LiXyYxzgbFY2MagjVTSmPp2nFI0CME/fNzDHFjV7+r9xjzKvECHbWPT5x/EiwqxLsTWBq8YifuGYCAYYehOa3BocIjeYUkKOB2YAAFHWoggHwERjjU9Ju1DS7lF2n93QR5xhkAjBUC1L7FHf3XdmX15dKcK7MjAECVbGcqc2L76tdgmmsivkiZBQRO7xgP/zpMRcN2QaXBDqH3lob2YfaV1VX861PD2iJcqNKINtPlqr/oVuv+ua/m4f7+7/a6vet3Lqz+R5ZyxSvRsLQ67pa+4eNSrGI4hGidMuDIZhgludDQmH2VITI5SbPopfDBPRLndOuWo7Ea16TbQo6FAlB/jpGCWAaLEe4rnpFT8GG35vfVP4kO+/r7iCxGl1AwBofTQJBKExIswCAQyFUQ8rLUwkFMVAJYeAopsEgkYMgauPHO1O08+sh1LeX3n2ZQRBkHAQwd/JZXpGe5c1KcJOrKIgjMCAICwEBwCc5Xr3cYuWpoBSH4+RiB8EgNBY1/Zqe/m2uZqKllMSY6Eo6Gl9CP+ab/4r+fi+nj4j6/m+eVUQRGUeH/Y4nmx0dXW47f/zpMSRORwiYFLqH3nHvEDR6kRVyLi4HiOILoclxdoSGuKUO45i1VxwjcNMUtC5CFF0IQShUoNuMhrRUyubEcc5yiwF6H2bmCtLiddkORqNqqXHn4w2kgYtjd9/7/j4usqABoaoYCn18KGgwDGEUeedrQICQQLUIo+69DAAqBB4Dymhpo7KbrgCQQpamP6l6WpQLJdzW975R619LbZi+ha4eErW5bffzO9g3auIeg+BoOs1kwWiQdN7zVv138QlTduJCRPytrdH3X/ob//Uf9fpf/fQ+46vqUdZGDMfE0tQPm83//9s7+9vYkSGo4jyHtWHahSFsDTAdoVOripV0cwT8FWMcuAiKFEShsx3q1WnowKsoktEYYbcmVaXxuH8tv/zpMS/NUvuaLLiH3WfVSEnVZXI9wY2Z43QXvZdQIMT/ED91SdvSV4Fjp6tuYAwKppzFnhUJkEADl+S7TElMEUxEAwTBDL1avCI5HI0jYYFIHqcS23Kfafj7gAUDISAPlv7tX/lMN1d6tyt0UcAYAyFQG0vmZ0j7vomuM065aW2vgCkso7QQRLh/XEEGdXZhetSfn5z+r+LPfXLmJQiz3TCYExRTu2zkXdndMze1M/L36Z/ljxfet0P3Y+PK+vbowICgzvJX1GMpmMyi5d/uFL2lzoZDatzLNVaojAEoTloBEFbzG4Mgt2omny09E1jTVkNHeWYR5UtjazE3i/wyAtSwZiQdWPDTqBANef682TCMuXAD9l+ZSl6vdZaPKiqdv/zpMT8RXwuUCDzMXYvd2G/cuExIlLDUZtXJzGa+1vK527n+t4WkAw3UeOHFKy0AjBUwUGY9hxYytIQMBtcCSc2udjDIhYm1NZj4AgJ1IGMFAkKAKQXSpbFQ1WFKZA4O3Xu3P3zJ2Yf/WrNBRwowKDZYjrYXKIlCePgjmSG9eCzo4XpAtrhJK4JB9X7zSzu7Ws59Kux1tFmmcELnz9z5Q70zfT+HrT87N5frFtuWU7fvrUaqmdDWGFa73lOpWXHT0LSZqllPZTXr5fdpN57q3+dnLcSicOyeJzUPs4X4sCisqpIlhVp0y92VPA6CEyHSVCAQhSPAVpky80KnuYO/6815J9UDivqwR8KSJyJ64QviohLeeX1WmFoV0uMvp2oZv/zpMT5Q6wiVEDrMXVqCIcgV3pZlTwJIMKueVe33G3YAE6lTEFNRTMuMTCAMCUETWI9y8KoIAQBISpi5JMmJkBEYFQB5EAE2rAnmXuSgJmBCAw6jayqHZHDLPRUFQWAIVQXtff+H3hdMwAgDJZuU4f/xuHt2OduULWTAJAHEgFYVnflWdyal3OYZbr3Jpf9LW1u9y7M0tFcW2oX+nGjk4woKFozlAo7a/2R7bdDOCGzISXPfq2w7RdXlrfyRocDFoibZGBn3PZTKjblXFbW3ePfcdnq5xdOCNVeJXIgRLkaWRVmqoDgGqLYFcK6gSEAwzjJEDCJ2LMXE6EJFfRZfFg2n4ykOOHanqomxEnJGPRyOgR1UHEUzYpx6UQciiO8vv/zpMT1QjQ2VOjw36iuibn8n2BWwH87brtre1KTwnvy/YAs5A6Pj9BwAA0CzA4NgIK5iJFxwkTwsFKu2euUgZHX1MFA/MVg4AwKqXKwO27DJQuMMGtNkQhmmqbpKEv8v1UlWfsZ6maVpasFu9X2sGy0iEgIuCTYCbsoiooCMQAMEELkmbQm8iHMfDTBFOVmLBjo4OUGbanWfGeCAQMDhi2y35IUNtENoMEApDExIdC9CRBzoMMgEwQhULAkrJS7inZc2MBIF4c8ZrUZKFRAc5qTxGN9E3HgSzzK9q1HvJpT41SSqvneN6Fx388WsN/Mf6Pb2diPM0FOuC0RcdXm2n4SVT5pw48tlHtWZhIYhDzCsZWdeiZqdLculQr0Q3p9Ov/zpMT/U9Q6XLDuntykORWFwDnRZYI5bFUJdbSTEI0xQVMmEeOh+xlErx9vlKn9P35zl5KsRtaIWdJf1Gf/Vpb1GtruIsKpIHAi0fHZMqRwT8ZxQ9ijJxnV+9uEOdUcN2aexF4q0lEwxFQQ6mCQSCVFKcTrnJHOI/mTAEwDT17PKKPNzMAHYCisuyqfuVJNYXJU73cr2Kslqnt03KtGzELgCP8DN3ZUYSECxOOBRZUlbDy30SnFKTBwcFDggJDHj0mGjGD43Q9NzFDTgweBQwXDAwy5lMWDgxdDEwv2iohS1xmcPzWMOwY5stkV9Isom6tALDFgq102nsOeAXyLj1vCjuFP9xXJwdTP5+zXtZwgu/FpGgWZWVsqdpzzxFOrzf/zpMTCTMQyZBDu3t0UUbpwhdjCRpXNeMQxYRCptsScgOo+lEZIhZlI5XnS1v6UntI3tAFcURcUs+gaUzamYc7cpySqZGK6Z4sVm7xsfvXzZpSVVjB0ycBdiDOhvGQLGcynQ0mRYoxflIqoDa1rhact0fobD29tu+ZsSv9RpICE/P7VNuJICTE5BPxCtuC535g/mbZgqPwcBWpY5QBL8mULMDHUH4Z49xzbgx2z3n/zF22u8jkH8yv8tttSRL/lM0v1Gwwp4t+Yge7DAQwNBaewUKk7cDFCqLS5T0LUFqFqDAE7YIMcsLTV7F1MmqMMWk7vbcNUPWJDA1A1ixHQn3NXvj8Phmg0z94n1PfH+K0g73bV4Ei5bcSPY0T2w3Q4iv/zpMSiQqQ6bODmntwjlWosaOzRZm46w4QyVbHdvJ2CpRlifNa5ZVE+gPVovTPDnfxGf19YbG/RirXWYnvqVWqp5l+/b9RIrM9Y46jW4lFYyO3Pa7U5k+aSG06hyltmpeGxfdXsHF2tslxe3dQfT/WMOEP0h1XAAl2GGt0U/ARCBjJUfd3HsK4CNlWuM7tNLBQWNGGXEX/qvYm4aCgYKCKB0rnt/hlUjVnmO87kMRnC3W3R71jTxmnpc7coVsXo+cGQuJPWv8UFzEFQxwAMaLTQlcAloYYISDAw9fxkIatcyIFARyXUNw2DnAyFzRiIOWEuz8ThwWXgfQP6IaQ/DoLwecYRY6tRK3mzW2P/E+Lag4pK2N8Q3oeJY8rljESDjP/zpMSqRMQqbWDb07HHZ6O3FwZlK9nkbpELhukK6+rD+XYjalVbusjAh0c9TpYGZ3FuYkDdUMhSIlW4Qrp2sooQNiQCm2bAsvMXJIDvUGyp4omDwRIQGQxDCUR4odqMzZtnaj9I3rka5Bc7uLIrXq53BNQzA5bAAJKWVPrJJhaBADZh2PJwaPxdUukpbDUHTQjBEwrChQaIOVDk5BCVBjGCSS6pNA1vmn85/56rvuyt0tazv1NV5Rf/PfYovhgrjPtG3vYg5csHGwKwZQJpJmQSDUxgUIsVpOME9AglYSHStpUx1igJtFCAIGhVNAjkQ88sNRpsTOHkyqycg2lWPAhDIy1R5jITWHTGcQd+2df2lzNNXUGd7JFZFfGgz5o3Uf/zpMSqR6w6bYDuXtxKc0qmmUL6HCn2+DlGLY/WVn2nFYzvhcV6PBUD819zNx/NW47krjlXnFthzIfMi0kpYb1kn2qGxMsloCpUTUoGMlyqeZY1YwZjtqdhQUKhSbYVK+UiOYFCodbpAkSsZZao0XMSLn12wNzE4R7WjQGyRojyR9KgACFhkb6yuotMxBaPGBDTwIVAy0LE2FGFBBgQoZIFoGzmUxCXLXhA01D2My/8jpLXK9M/jlx6M2LdiMRiWRCPzsmnKkMR2Bn+hiWw0rYrhYF1lYzLFM9M2ezfVMR4FKhiQIzNCszBEl0Q0LAQuEJKzqUlgFXpathyTDpPK2rWaexKKGVSqQR1BMEY93EYsRc/vZbZmZmevszk9Xeve//zpMSeQVQ2egDeWNxSZrOb85mbCyzc+YbzoOLq0qjXpIeFSCvPl9lgllgvLIDYkmglq2H0v0YdLdzaA7hMIapnUfjSpS5lE5cHkuq2zokqlGEyhL3kjpwhUZhWeursUMUblmItvudZ7u7ei9Uz/Ua76dMNKsACVpl9qV0i/hhVUHCwGCpao0CREy1TORYQEiyyZeNYhbheLTZbTK2IBGrMRmMKrtw9FX+l0N/MuPGLVDG7bkRGNW4cfh3KWNM8eMVBQnsnMIAvOJAhGRiEGxYNaBd01BANGFDQgRDRhSgoNMGmWNoXAZYlUFhS2qfTlzbssD638Zu13IgV9K+5+DHnljlvxNWJvKihzff53nbffP+Pvf+M3HyN7+e7y26/mf/zpMSrOcuihWDeTPymjCTu5LEGOqgWTr47syaVMXrZUvJ3KLxVbaykkkmMSVDIGGgoFhy4PYnWVvOrtqijRCfPLMLahQi0rVTVTEFNRTMuMTAwVVVVVVVVgh/cL7wCpI+xlmkblYhCmr6mJ1HDFPHJXaRBAxGK2pQ/hcBLt1alO773u7SzMrd94I440NPpCHfkMNRKG6aKv9nXnm6NFaWxFtFVRDMlgSlFuDjiotCYg6jUpWlqkOsAhiyxuAjAXQfsCqTLWeo+qNtnFfSVS17qCIyPGAp2hmpFyAOPU1tkvJXfjURv91/f7qKj5nmK/iUj+v/pJjTjSbQQxALHMGkDm5QR4JWrTSJaavRf29uf7bi5ThjDpKmBxwhxXImI+f/zpMTHNovCjKLWEP3HlstXZY6KuiEHI7dUznW/cT94KoPsXJKIwQBaSZaCrKLQVCZitjmMQwYYAo6BBECTC5JMilAwyFkrH7X2LAozDVYGJOQXAYYuqbikwvFyXJkNZ1UHnWdqHqdWxY0VeXOIMhQdWFgCAwcCDVDXeNEwLMGAuaJxolgZFuCIjniAMyxgEMl+n6CAxmU2jzYLaoaIBltnEGDCS1LzrJWUlctZ3qsJaU8LsvzJLUtcUkrCaPRlGPwlkAPi1O1hrPdbsy29M2pabzm2n779KvutdHsvqS9nPLrD4saTC8AoMAavqQPDuT8WnIYJ/QkMJdtWT42/G2Ff2rDWr1VMD6/o8LSlYyenMcKi7ZozETZhrQqsuUVJF//zpMT/RoQicKDmWN2Ynzj6g+S4dFvm1jtUb9ouxpbswVhnMi9803Gmsw0xkwuMzqo2QrRRScMQo8yCXDD4RFAolOYvJo9HQUEUnkiS04YgmnVnmtkQd4orL1z3KaXXH8f2PSqCGmV5S5L+sHd+IqYtZavB1OoEXuaILAAqOMaOGSRliBwTr7oSgMNMUMTvghaSxjBhwoGBAUBBkEwVFmJKCAWgFdVHJxCfv53KKuGzKllpA2u2y8HTe1Ie9jPrPvaT2x86viudf/Go1c5r7f+kbOt5i10/lq8j2w8uxqaKiEUWEyAwmhDDxNwmyrR4/3NCkEdSjguNFQhlnS8sQIV7w8PvbMaXLPa82X75rdMkqeVr1WRIEdVLyzI+cmOeA//zpMT4RpQ6aADmnrwy3B2xI6LGiuL7DuLEowuC1fFYF4ucSz+tu41rNWlLa34OqiAFgNLDS8RCBjOCgNPhIsqnOYAA5oYBlgDtOCoAMJGY4MbzEgZfxv3iPA2szkGLcQDPNHWcKWSKh1LX6lWUMO463dU7/xmU2pY7cOymVrHgB2pxL5A9MYtMQlLRix1gElRIheynfaNoSCoWJqrM+DJB0WgvxYXRFnD5hQkd7fUbS6nzLk/UaPlKQWRrZstjhS3xl+6zmFe/vZ8mHmd5t4UXT7EKuNbr86y9rffhMiEKKWFPDi5UjidbC5DwUxvR29cUOaq4guZ4zIr7rJDj31SrzzPVau79vZG2NZqYpGZUHYpEXdj0pGFucEIdQnsZx//zpMTwQwQeaDTmHr0QmjELbG+e9g1JuBlg2/tv51/9a1fdmCXwg4WIAgJC/LHzIgScPkQFESKaPhgsxhA+MEgwvESCs4CAANGTDoGXa0sxUC3UeaUkin+n7Saatrq94wxg1u9UYtTfch1/p7GIO1D1HKWlw5dotIKI/MGIInGp6cZyWAYYVYlSrxK8wjLuAEikmVhZhZ8yDUfBoUHmsyF2mpcpOWNjWY7pmniNja+dtMVm3R5pXTxs2vjGbX+Pqm/WD5v77p8alpnWL43nOr0xeVcu6xltRJBVFopzHMk4STpFKvIDeq4qdRbO7VzcqYcFhP869RMOb/calJ2PDOjbH43Rz9XJzLTtHL6hrI1sMQerTdI+gqWI3H9NAopG2f/zpMT3RYw6XWLmHtgQt+unz+O3MrauUups988e6hx9wo8zysmZ728X7t9TVUxBTUUzLjEwMFVVEAiH1X/njl0/DASkWmWSJcKhAuu9hABjtTZMXA1TOIBYCCYYXZcA0DnK1Om66u8IIcedvZM7Vis1r6n+2OwF37k3MZduMYfyag5kYDSuCGmnkGEaaZ/h1rlJEQ6mWZ+SpkUjR1Ry3Iobhopmqs7pFOHlOlepZcbRbuj2pt+11muxTOZ21/ZmCPtnNnp/u+s2mtLVy5Y1cfJYGXUpFUADBV4NDwZ2WE0XFpo4QxmfnrBSK0W8vfPYvPtfdhq9K2heU8yT037S5YSlkvGEe4doCG0fHEUVaojlaQG6mi05K4hk1CL54OkIkv/zpMToPtwiWOLmGL09l8iVgOnEOWlbil5mkVrSsFiiyrO1k9OH3ACAOL9p6mERXiRqlyZ0ZFY49M4u01JuQhF5SmFSNmQnOy+VSJRQeEq3IaR+kFW+lPUncHRWhAmrjZZ+rcoU6IYhh/FBhoNl7K32PpQKDI3lyTYrMRFWB4C3INaMgFLEu+bxpOo54AGMUBQ+KMmUpTAUD2O4mMoavU6hEjCoVM8bbnKXiG+veJeK9ZNZ99UvWJ/fFcRXefvyfGZ9/OLV+p86vGiwm2204u5+XZCjpmUSlIYJMU+SLNo6aOjauhuFeX1YcY6Gqhlh7bTwevIEkV9GlTrhSZ60OUFhM09i8sB6D2tGQ8/1eWFpfNSYTS5Sa0SVXqY7GIGqcv/zpMT/SUw6SADuXrzIwPRN9GgSAIwD9MtRmib798rE0rJ1uaGq8RFYrHeYmIShnjR1qtVUAZTbSmlnksaYFAqDbLwaaTFAFS7acSjk21sTMYFd+EioeMwCxWiNszAYJQG0/Fh48bOVqUlFu0sUYSJD2I1KUJ8gk+34Gi7UES1Wuw+zDxAAPdsljTgiqagDBocUbATbW4HbGKzsVewmRaIahrMWHUFt2596IMJMd+Gkf65cvqiUYiaohZXhqrV6hxX5pL07sUdKL2OnYvepeZnot/My89OT8zu176pTI5QGjQcW4dhE4eB5SCQnFZ0pMGGWVkaVUenJUYnYIz0s98J3vUTsWoYRRLRJIpYXLoz0dD6ibiYXRFHwcDY9pWhmSf/zpMTsRDQ6TCTmWNgxKg/lUxEoQi+tQicTyStEIlR5bDtUtxhs/1UW1Rxf7mf6lQ0JEhuhSVLOm6sVQhgyRZgCV5g4BBg6DCqwyCxhknhiuATVU9TBMgzTgAw4JEL1LDAkYELKOIiEERpCJ2k9DQYfKA0OxmBEZas7WjCeF+Ew2xLzIrwd83CPEo51F0DInbABIGefFis2Yyq9bEOwIiNYcJQ8yCQSK2CKPYiWztQV44m5b6W5SLu8ukktuey9VqxV01bSgaOH4dv01/eme3UbCH9ma8tT0tWs/NJ+dnNnZmZ+81x/LnScnF5MWvNCqWiOVzgcgPeeOCOlLSMRB+GOFVaWV3LsUu3iKdoz9COW8vYlL423g5oYriEXV9CiXf/zpMTuRvQ6RKLuWPYgnpnQvHdVVF6YyaWJXrxUXLmIkMsr2lWK1EEBZMzsqFYbnidJUaT46ZT03ojl3OtdBIXHSVgmCIBjoGCoIjiRlAmg4K2gl3DRVCyUGgwAgACxhy9poQKYVAgSAgwFAA1rvA0HALTjAZ83QYEgVc5iI6cbChDUnOYsWHD9pRYmOgwhLjWWQAhMVQSl7TDBOlc154EbeVzkfhmN2evEoNL7tdkTWY9L5CIw4a4/TdBlCxErKI5yqsqDqIFGtWChjdWBUvB+R8lJSLIfEOe14WL19N/VM7hY8T1pn4xT5+Pn5z8698anz4fi7jODBM1N6dZWxXPDCfwH6+bzgcyfOZaSiGHAXoDyQAcY61WX18iFouCcPP/zpMTlSuQyPADu3tXQ+G4sDdu7du+21WQGyY/HFXsbqMgVlPQyUoVhWvFmdynaFpwkjtGZ3rx2+pWI7ZfSGot5zO6kjP3NehaizRYltQrzVbHo9YVYIjIVCw1pjQSGxJtQ0KEmKhClXEgSAJk0IQCDtiJdcLIKbFniYogAAgQZ0YCKAYSBYNAIAQLMCRPMtzVARJmAwHGBYhmCZyGGAOFwDB8EgECRgcDag8wosCQKV3hcvy/XN2abalYtSywYHziaeR49MlXzDYEAIOhRPBMWRwunnkG0CaJvDAwx2h1dUP8wK61913qBrf8/+dbtvP/zfGd/Vq/e83z/rF3OXcCLilLOTbqZ6pmdUNz854B0LKcNlJqRHjtPJ2MVlIK8eP/zpMTMQcQqSALr01380U4mVC2xVQ1aixLXprC3nOk3Us1K1216KboWqUjowieTqe6oochPJZ6w599Ul9f/HKyCayPxhFbykgs6TJBoFGBgsmCPGmTIqg0EgCBJgEHJpGJpheCJf1VpimowcIZh0BQ4CYOF0xso4ySGQOIQHAAYAI8alp+ZQh6YCgyDA3MZEQNAQnHgZMOATJhIMDw1FgcVTcdrQGCpcD6tyQnMrl/MbMvt57uVNY9nMP5d72tSy65WvyRlLAWdOWuBKlK2ERCA68MZXpfdldPHMK2Mbj1bl4SDjqm3crTNc/vP1VwWr8+aB2L5dlxt67KovQsXVsMsGAIDiTEAEHye2B4vEIJD4aBL4PIhHPEEoVJ5w8+fuv/zpMTYQ4PaRAjo2cW+O7/0WvJCltb5WBLrtlzZyYGqVYcELCfFUtqTxtw+Xq3XzNMWTxt+1JmymJmZB+cEYN//tfFMAKGDxpUAoHmkhifdJZgYAAkFmAAIZKSZqkStsgJMHiA0W+jYw0CgKMVjIwafDa8pMgkMaG5g0WGHx6YOmhqIkCwAMJjwwmmDW6dMOh8WAy7xAEzCAQV429CzFGxkmEumpXLP7AbtHes10tyJBLFVao5Qoh2FwvDAd22GSQ3CtXHa6Ft5Kg35mPb9a8znTMeT25u5Wf3sy1t/un+2c6Zndp9Vi132LxLWxwJF7PAVKBF4mBATobEgcFbCOLWFljxYksen8KhwwhysCVH0F1i+YfrlXbrIWPslVRtNbP/zpMTcPAOuUBLg2UVsw0eyde76rWOfNEjPy59qWr5SJExBTUWAoQCp0juFAwMTwvP2TPMgwdAwqJghUATJtIAxBAMBYMBctQZ4RWbBnGYggEYVCIgh53oSnmZ2a1HphIBiAXGFqObYnBysphcbBUzmZAEZxBaKCKqQyMQOCwAAwcBKJTNjrL5XL5uK0buRSvPUsrsVJdj/NYYfSWuau28Z7lDTNYcdUzlSh+Snd3k753WEaVRubXXqDxRHaLMi29GqZ9NZrNX7Tsz7WUnZ6fz+93e/I79OG1smNeoXIj4aDc0D98OiiSBNKhmUloCSkLD+RMFZ0obTDi68SBDEBbhktVGCLsycR2Y15q7GL111TdlqjzsymO0C2Tt9xbRjZf/zpMT7Q4weSBLvGL28j6tJtf+bncrO1pXGLVt3PZ8EqhCgC/RUaQhgOMZ4BRgEDgtyXZCgSmFgznCBjGIwFGBQFmAwjGH4amUEFGOoImKovqAGJYrGE4WHEomGKwXkw3AgWzFwpzSmTjNIBzB4NkuR0BzCQLT8Q5jft6WsjBwERYkUm3BcB/LMzSxmGKSpd+rcpN6wmN8yuVa1JS2aSlkc64LOYEZHHoIIrVlqvTp8qmhXOj5aeJy2t+E6SLq9eufmTSm5qylvme9uKl2svjmS5XPmZz10VFlIUh4kdJxNMvDxO+THl5iKR0EUtlARwYIxIMH0iyvHDl2D0uFxxlO7GJSyVzBUXMHS9QcxehLUbtSyeL2/XvLaqpeXNnivr//zpMT/RTwSSBTuGRHsbW3H79HtdUe1szv07nXJvRdLTLWvhhY4KAEMBUB0wYgqDLxROMzIJQwTQGQEBYIgBDACAvMdknEwQgCEaB4DcFBomHiHYa14u4EBYwYB4u4YFB6agXefdMYIAHMKQAMZwiMN0SNLfWN3gWZqGBskaDQACg6I+wOyfT4GB4Lu3TTdqQCwIZNd6lQgKsOW035+/8dU2cYsy4YYzhK3jZOijyOaJG0pa2Jh6IOGduWid426hO0fmJetnDPx5c2ziDPmDj38/vhkcqageZz8DEqrrVdWiMKKeXVEI/WpkQ03zPJQZ7Gyk2BMjTFeLoO8fYGY/y5HQ2A+C+opkO5XD0HvFeulGX95BTqos1NusRmtZZHqrf/zpMT9ThwyPAD3XrHNUIdKfivhv3FkQ1cRnFWvNtKuQpHejHBhKhPKt45PXCFNuJaPmK9dY+pWpygQHkK8v875/Z7uFBpmUepMQU1FqgiFKX2X2SAEBRtM8cvM2BJMAAGYGz4VFEygJYwlAGGGhmCYamO69mRpUGCAQs3CgKmK5TmrMFmrxCgoIDB8AQKBxhaLZo+XJkACJd5iq8AQByZb2Q01pciwqYU9QXJp5or+OOvTnS3FPUm8eMavg+P4XjFTMFVbfZRDt99oqmOPOuoe44herFP92Ttsf+d7Z/JnPr3TO9+0/J7Nar/ZZDirSF9/4DNgTC0vUCEeOn0BSfdXXyI7rRim+xeWtbrvd8a2pD3rghIRw7SqBK+rgQqM8f/zpMTSOVweVDDrB1y8OyqLRJXia0uk5lqwf4hFkNxVNc1SBUBTAYMDAs/zl56DaotDgoXDMTiMy3kTdhdJgCYRD5j04mk+GanbRgAql8jEh9NulM9YJQy5GcCSZRdJ2H2n5xIf33RulAGEg6YTCZgIXAAXqhfRaYBAojBA8BmnOZslyJShMNgcVdrUCJO5Rqx6X997pPd5LqkOW15VQhhxQXyG1Yn9nmG5hYU7LAxuM5wrWtCv/n7/xjOLX1i3vXXxaPrOsa3nVoNt4/nfx1w52nbdwYERkrctp4GNlOoxCVMMFVJwuR5HOYCpbJWNicWZ8/iwX0t16C4M+tKduZX7PIqWOAwK1JOMr9jZJWayy+YZG51HiNWYHw1LcRbiQP/zpMT/RpQiRADvHj1SxoD+Hhw3KpsuMFpiXpnNtbl1Eng0tmNe4ZGVJF0mZhQDAuMJrLTZxYS5UHBICxEDjMCkM4hYMFLrmJT+Z8dBvlCGDRSZABpk6SHZsScQU5kgHGkXidrfp4hGhyrNADE2WvTN4RM9FkxoJxIUBgAKAcDACAgaDgHK3cUyDVJ9bmTydli7q25pGjM0KXU8bEfenFlzHj+TOaRYay1rhwZp817Fi9JZswMQZI98WewYGvr6r/j4/vv/78Jkz/nHx9azXHxe08aXEFljQ2ZjjQWNUlUhsUvqnMQY50o4naEH62GElmlRvIr56y9jmtZu3Dc3N5Hg1leOpqNCoatxasrqSC/jP22A8VWXOsOPD8RweQqWXP/zpMT3RJwaRBDvHjw+Z22ejzEKEoaMU8vme5fQ23HmxC3iaA+j6H0KTAFIXfSUMGRHPDG7MTBDKBmAQ6FDsHPgIEZgkAGCQ8cCb5jYSiIIGBg0a4gh2I/gaEmbQWZpgZrgHGTSyShEqH822hgFJygjEQUAAoMSggMDwoxaQ6zpNlPByBqi9LTg+mg3mYp9+Sta/eM4j1i/cXV6WrTOWlSNbEW9PMC5knnmlrvHhQNRIkW2K5gxZtWr8437Y8XeZs4o11mmml/iZpX5gxceuMwYuqWtBcZmvSlQmiFM66UyeFmbWDZnFSrjEVyiVpKj7eQIyeZnkJPRn0mGpi95LODNLdPIcqotGdhRShmunTrPKAaSqeVw0wsublCfQYE7cf/zpMT3RUQyPAzvHjmTFholybraYYj2LD3SXTaywJ/nWN63vNYjlbGY9AZYVBsQhQYECwbi8AZQgyYUGGWjBhI0YIBggZHhcxIQNzjAFdgEsMDIjOX44K3NeGgdZHRG5mFsNBhsYMYo2miFJsxyX2MPMQIAAYCpTvQQgY/RMhKF6JEeyHK5CJ9McKNDeW1TWaY+vEtLr4xvUTH3VdEqPMkuVau0atZcplm2c5fU0wQYW49n3vL841j/d/j/NM+WHB+cUrbGr3zrVdy59otMyf+FAu3K45iDOyRGkialxYjmjJY5UMMMgrrnU1vNxZ5m2K+Yq/doOM40zWQ1jZW5jiRoClYTqjKlmgxF6N06vXhNrxmhuES7gzVtmDFmpvEesP/zpMT1QmwyMADu3jlbry3vVmYr95FrEhtWbwrWx41fEG1MQU1FMy4xMDBVVVVVAKMlxJRxgIBmHBpljKd1OmiBhjo0hEKgAAAZWglTsS/BoMFQh3gQemThg8DBQOMVFwVGjJGYUDmAEBh4MY0EIpEgCl2jgzYoDrHyhqCij5PYUpCTcuqJNodOd4dS68jlPHmeQUNlc4EZijahzY15svFvCSXK6Y0SUSVVS0eh9t0WdlVsNuIBcCjApDRNdbOVxdtqOm+CiCYobVMnDDJt4kZI95tnpLbezl5+KmdWSyKVweCQhJYYQ0hFKYjEpC/lSpmO9FWZ6usn8aIUMYYijFiai6bK7Ipolu6nKMqcQwdG7RLBoqgETolA+tbajjRADv/zpMTxQSw6MF7b0xSwhw6w2hVFQyGhMRITG7MuKmBEqkMhFQ4yKVM+Cjbo0xQGMOGw4AYKoQFQUWJAUHEISY4MihwKjCGTFIMZs2KT6rHZAM+CiDjqO+4iMM94FZAQkMBgp4mTLtlatreuVXdllMJa1DtytHn+i0Zyz13+Rl0lrRGlpJdf3S2gvK1SZPnsVpvAvElw6Mnnm3yS4ExbAFJgVAqbgiWAPHYktCUQycKSKExbBqoBJOTh5LIhG4kunRaIQfCSXi0SSwB5L5WNyyVjMDpSMoCUjWsEpOoEovKlRiQgqdJLmLqqrHzmstuRraH0JimgRnpkymeWuTS7S/iU30t4dN5Nlu4+6unLGVNm03ouXfAqZWtNbM1yzz7NG//zpMT/RPw6CAjeWJ5cnUPHJi70y8y7aE9oteUnSM5yzT1AjChMw0qMSjzsmUw00HC8IKEOYJIAsYRpAgDmBorPENhANLhB10GTUrSlTKmeZrLPVBWuxCBrzWoeZVBEjdlnMMLDMSh7KUy2zLKkyVFYxJJZHoCQ7QunRi7xKJ3zVo5JIknrX0OmyUJRkutq13uKx9Zkkk1gyysB9+jiOsFUoglmBcfHQhKfOXc1bAIRNJJNMYjo+vA60IQHi1ZDEE9a+AEhGEoyHIAY1OrDkWjlYfWWoQNnySAKFLR0YnAlLly4lKxBVLchJINSydHzR8liMmz1pGdCVH1rnINRFjJKnzlS8yYrj5KajkOxkTkt+KqJ8QTAQh2gMntnNgEIxP/zpMT+RTQ50AreGFz1CMly5c8ljJI60e1bAZRHTZi6mEo+eSBMKQEOM8MFZ2fp0rsQkxU85kFQk/UJYp2wSYvVVMhxKh6R6UJhNYtqEFynUo3RDUoW5RL6NOZuUrjCTxpLTi+XSiay2oTpuFeBTEJVOGsgpYEpVWFSExPA65CSVByoTbwyctDWqT9OFPIlEFiUp+nihqmctNpBTJaoymFuJcokOZmIlQhSE2tvokTVQKJOrLaTlxq3OTCro2WGJHL6TlUqVQoawM1cXbENgMxuoTC3Bi6fGCLi6spnbjRPOTaSkXEuKhitw3hckKlrSO4uKu9lKpCdKq2XqdNGbOJWQ5WByttuZvbJfUanma1uijpexbSl9JbqDtEiEkJOmv/zpMT8R2w5cKh7H4BKhrIN0sNrJ5jLivOVmI/h6jKnkjltJUWKCuhXgIQ4i5OSYYDt7ClpGgyxJ3r6WBeE3S6xHVJ1D5HcRov50Ktwn1Bbl0xqhpRp1EpGEMkjJPD/Ui7UivVjG3uDM2sDShJbiQmaciPWVU9hQYUKWmcS4lbm5+6cnr5han8ea7xbRpCghoPoKEI+Pwx0qqq1bm5vgR4sauHmiIoWQDo4RFE1VUlH2iSNkhxGZlYV0u04jzFIUHCGMHcQcyEusxtZkk3mjtUnUSkdxVF/QhbdT0vSsjGqE2WETYGCBuCiELJIbaNZnuN//F5mZOopdMbI7i229Ym6XGbRVcX0uxhHenFe8hrpEnskkyvLtSJ9UI5DVywM7v/zpMTxQnw4/AB5n+AOStYmuBSNKyNKEk6FdEWGkSsyEe4R4keLTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "ok": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozN1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo1YWIwYjNiYi03MWZiLTQyOTctYjEyMS1iNjM3MDZlYmQ2M2Y8L2RjOmlkZW50aWZpZXI+Cjx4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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/zpMQAAGAEAAB4AAATFMQU1FMy4xMDCqqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==", "greeting": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xNlQxMjowMDo0MVo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDowMmZkYjQ2NS0xZjUxLTQ5MGItYjJmNS1kMDlhN2Q2ZGM5ZjE8L2RjOmlkZW50aWZpZXI+Cjx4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taFpnlaTo0EoAZCggZfBxDxKURmAWIlqUZleTlrUKG2qkV83CmaFCyj0p1TISrkLVDyGaq7L6VpdgD0S6lBZiwpIusBFmWc65WV2b0R0zKOOjlEWMijhNRRFNtSVSIwTq8OWjoBkqEQSqJ2iovaJMRrHEIwTCcIRVcBxWSSmHKlfEqYB0fC1CUhmvcUS1kQHYy8JJ6JQlCALhMNyquoIpOXARCYl1KwvbEY5HWpJDpgfjxxJEeKkqAJJZVHl6IqlM3NRCNi3Euq32yS21QAYABRICFQolquiK9QFmeC6OFTqw4tMSHF1QxZS46UueLkuThYnGM2qgyop+nsr7E6V//uSxO6CHKFs7mxh68sVLZ5Y97G5StjsjMvnDCq7ZUNUqUZ147m/R3JZXREsuEw3qZrHMh6YfoauXjGXlvM4uR5PT8YksqQlpFc5joqWiCxErPC8uJ1D5gfh1gUm6AjdJQpKR0cKyEh2UlMKYiSariqWC2eEkSj4kiSJJSTrAPFgGsBysJQfLmR2EpCJYxjdiVUTGLyxtrL6FYcQjuGJ3J6uW2JMGRxfkQAAAQACEpcQteRKIQY4RhGwLx9XWZSKzFeB0Oh7HQfhJQka5eemRdKhuOpKKR+amSVYqMS8YDsPJYHYkpH3IlxykLY+iUXSosf5lIbElCXx1WkormpKXlkQQeEMMQJCksFpbCxdheaiUVS4eFpl2i5Kw+fFU4NiSXCMDUFiAP4+nzMF++cu6ubUE4kl9QfMutRmKaBe7h0XSwFQCRpJhbUI1J8cl48Jw8mA/ElIbEkplAnJVipbTM+lTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7ksTfgBi1ePNHvY/K5KyapMewGVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "search": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0NFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo5Y2EwZjJkYy01YTczLTQ3Y2YtOWJjMS00NmI3OTMyODFlYTE8L2RjOmlkZW50aWZpZXI+Cjx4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", "timer": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0OFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDoyZTI4MDYwNy05Y2Y1LTQzMmQtYTViNS1mMTljMGZjNTcxMjE8L2RjOmlkZW50aWZpZXI+Cjx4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"};
let producedVoice = null;
function stopProducedVoice() { if (producedVoice) { try { producedVoice.pause(); producedVoice.currentTime = 0; } catch {} producedVoice = null; } }
function producedLineFor(text) {
  const t = String(text || '').trim();
  if (/^네!\s*말씀하세요/.test(t)) return LUNA_VOICE_LINES.speak;
  if (/^네!\s*듣고 있어요/.test(t)) return LUNA_VOICE_LINES.listen;
  if (/무엇을 도와드릴까요|뭘 하고 싶으세요/.test(t)) return LUNA_VOICE_LINES.help;
  if (/잘 못 들었어요|말씀이 안 들렸어요|다시 말씀해 주세요/.test(t)) return LUNA_VOICE_LINES.notHeard;
  if (/발바닥/.test(t)) return LUNA_VOICE_LINES.sole;
  if (/여기 있어요/.test(t)) return LUNA_VOICE_LINES.here;
  if (/^알겠어요[.!]?$/.test(t) || /^네, 알겠어요/.test(t)) return LUNA_VOICE_LINES.ok;
  if (/안녕.*루나|안녕하세요, 루나|안녕.*은리|안녕하세요, 은리|반가워요|좋은 아침|좋은 저녁/.test(t)) return LUNA_VOICE_LINES.greeting;
  if (/무엇을 검색할까요|검색해 드릴까요|찾아볼게요/.test(t)) return LUNA_VOICE_LINES.search;
  if (/몇 분 뒤에 알려 드릴까요|타이머를 맞췄어요|알려 드릴게요/.test(t) && /타이머|분 뒤/.test(t)) return LUNA_VOICE_LINES.timer;
  return '';
}
function playProducedLine(src, seq, onDone) {
  stopProducedVoice();
  const a = new Audio(src); producedVoice = a; a.volume = 0.88;
  talkMuteUntil = performance.now() + 1500;
  let doneFired = false;
  const fireDone = () => { if (doneFired) return; doneFired = true; if (onDone) onDone(); };
  a.onended = a.onerror = () => { if (seq === talkSeq) { talkMuteUntil = performance.now() + 120; if (typeof scheduleWake === 'function') scheduleWake(700); } if (producedVoice === a) producedVoice = null; fireDone(); };
  setTimeout(fireDone, 1800);   // 소리가 막혀도 듣기는 늦지 않게 연다
  const p = a.play(); if (p && p.catch) p.catch(() => fireDone());
  return a;
}

let talkMuteUntil = 0;   // 몽글이가 말하는 동안 자기 목소리를 명령으로 듣지 않게
let talkSeq = 0;
function talk(text, onDone) {
  try {
  // 숨김·초점 잃음·금융 폴더·새 버전 확인 중에는 늦게 온 말도 소리 내지 않는다.
  if (document.hidden || micSuspended || !micWindowFocused || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) { if (onDone) onDone(); return; }   // 새 버전 확인 중에도 소리 내지 않는다
  try { if (sensitiveFolderOpen()) { if (onDone) onDone(); return; } } catch { /* 초기화 전이면 그대로 진행 */ }
  if (!store.voice) { if (onDone) onDone(); return; }
  const seq = ++talkSeq;
  const clean = text.replace(/["“”]/g, '');
  const produced = producedLineFor(clean);
  if (produced) { playProducedLine(produced, seq, onDone); return; }
  // 제작 대사가 없으면 말풍선만 보여 준다(기기 기계음 금지).
  talkMuteUntil = performance.now() + 180;
  if (onDone) onDone();
  } catch { talkMuteUntil = performance.now() + 250; if (onDone) onDone(); }
}

// ---------- 돌아다니기 ----------
let W = 98, H = 120;   // 루나 디자인 비율(360:440). 큰 머리·작은 몸이 찌그러지지 않는 크기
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
let petProtCache = null;
function petProtectedRects() {
  // v142: 폴더 칸 계산을 매번 다시 하지 않는다. 1초 캐시로 렉을 줄인다.
  const cacheKey = [screenMode(), homePage, deviceMode, document.body.classList.contains('folder-open'), innerWidth, innerHeight].join('|');
  const nowMs = performance.now();
  if (petProtCache && petProtCache.key === cacheKey && nowMs - petProtCache.at < 1000) return petProtCache.rects;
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
        rects.push({ left: cell.x * innerWidth - size / 2, top: cell.y * shotH() - size / 2, w: size, h: Math.round(size * 1.45) + 22, kind: 'folder' });   // v144: 폴더 카드는 너비보다 높고 이름 글자까지 있다. 옛 계산은 아래쪽을 놓쳐 겹쳤다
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
  petProtCache = { key: cacheKey, at: nowMs, rects };
  return rects;
}
function rectOverlapPx(a, b) {
  const w = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}
// 이 자리에 서면 독·검색·폴더를 얼마나 가리는지(독·검색은 무겁게, 폴더는 가볍게).
function petCoverScore(x, y, prot = null) {
  const scale = petScaleNow();
  const body = { left: x + (W - W * scale) / 2, top: y + (H - H * scale), w: W * scale, h: H * scale };
  let score = 0;
  for (const r of (prot || petProtectedRects())) score += rectOverlapPx(body, r) * (r.kind === 'folder' ? 3 : 8);   // 폴더·카드도 오래 가리지 않게 무겁게 본다
  return score;
}
// v143: 자율 산책은 폴더 칸 아래 빈자리에서만 한다. 폴더 얼굴 위를 가로질러 다니지 않는다.
// v142 식은 머리 높이를 잘못 빼서 몸 윗부분이 폴더 아래쪽에 45px 넘게 겹쳤다.
// 몸 윗자리 = st.y + (H - H*scale) 이므로, 폴더 아래에서 시작하려면 그만큼 더 내려가야 한다.
// (사용자가 눌러서 가는 directed 이동은 area() 그대로라 아이콘 곁까지 갈 수 있다.)
function wanderBand(a, prot) {
  if (!screenMode() || homePage !== 0 || document.body.classList.contains('folder-open')) return a;
  let occupiedBottom = 0;
  for (const r of prot) if (r.kind === 'folder') occupiedBottom = Math.max(occupiedBottom, r.top + r.h);
  if (!occupiedBottom) return a;
  const visualH = H * petScaleNow();
  // v144: 폴더 이름 글자 아래까지 비운다. 이름에 머리가 닿으면 폴더에 겹쳐 보인다.
  const minY = occupiedBottom + 8 - (H - visualH);      // 머리 윗부분이 폴더 이름 아래에서 시작하게
  const maxY = dockSearchTop() - 42 - H;                // 발+알약이 검색 표시를 가리지 않게
  if (maxY < minY) {
    // 빈 띠가 몸보다 좁으면 폴더를 가리는 쪽보다 검색 표시 쪽으로 붙인다(폴더 겹침이 더 나쁘다).
    const y = clamp(minY, a.minY, Math.max(a.minY, innerHeight - H - 150));
    return { ...a, minY: y, maxY: y };
  }
  return { ...a, minY: Math.max(a.minY, Math.min(minY, a.maxY)), maxY: Math.min(a.maxY, Math.max(maxY, a.minY)) };
}
function autonomousArea() { return wanderBand(area(), petProtectedRects()); }
// 자율 이동 시작: 폴더 위쪽에 있으면 폴더를 가로질러 걷지 않고 빈 띠로 한 번에 뛰어내린다.
function startAutonomousWalk() {
  pickTarget();
  // v144: 빈 띠 밖에 있으면 조금 위여도 걸어서 폴더를 가로지르지 않고 한 번에 뛰어내린다.
  const band = autonomousArea();
  if (screenMode() && homePage === 0 && !document.body.classList.contains('folder-open')
      && (st.y < band.minY - 2 || st.y > band.maxY + 2)) {
    st.mode = 'rest'; pet.classList.remove('walking');
    jumpTo(st.tx, st.ty, 46, 460);
    st.until = performance.now() + 460 + restMs();
    return;
  }
  st.mode = 'walk'; pet.classList.add('walking');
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
  const prot = petProtectedRects();
  const a = wanderBand(area(), prot);
  // 후보를 여럿 보고 독·검색·폴더를 가장 덜 가리는 자리를 고른다.
  // 너무 가까운 자리만 고르면 멈춘 것처럼 보이니 거리도 함께 본다.
  let best = null, bestScore = Infinity;
  const sinceWalk = performance.now() - (st.lastWalkEndAt || 0);
  for (let i = 0; i < 36; i++) {
    const x = a.minX + Math.random() * Math.max(0, a.maxX - a.minX);
    const y = a.minY + Math.random() * Math.max(0, a.maxY - a.minY);
    const dist = Math.hypot(x - st.x, y - st.y) || 1;
    const dot = ((x - st.x) / dist) * st.headingX + ((y - st.y) / dist) * st.headingY;
    let score = petCoverScore(x, y, prot) + reversePenalty(dot, sinceWalk) + Math.random() * 120;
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
  if (petCoverScore(best.x, best.y, prot) > 350) {
    for (let gy = 0; gy <= 4; gy++) for (let gx = 0; gx <= 4; gx++) {
      const x = a.minX + (a.maxX - a.minX) * gx / 4;
      const y = a.minY + (a.maxY - a.minY) * gy / 4;
      const score = petCoverScore(x, y, prot) + Math.hypot(x - st.x, y - st.y) * 2;
      if (score < petCoverScore(best.x, best.y, prot) + Math.hypot(best.x - st.x, best.y - st.y) * 2) best = { x, y };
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
    startAutonomousWalk();
    // 자율 이동은 날지 않는다. 멀면 깡충 뛰어서 한 번에 목적지까지 간다(순간 이동처럼 보이지 않게).
    return;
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
  // v143: 홈 화면에서는 위젯·아이콘 위로 오르는 블록 놀이를 하지 않는다. 폴더 위를 가로지르는 것처럼 보였다.
  return false && !deviceMode && screenMode() && homePage === 0 && !document.hidden && keyboardInset <= 80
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
  const a = autonomousArea();
  // 하단까지 떨어지지 않고 폴더 아래 빈자리로 내려와 그 자리에서 머문다.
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
setInterval(updateBlocks, 3000);   // v142: 블록 계산은 1초마다면 충분하다(렉 줄이기)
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
  const a = autonomousArea();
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
  const a = autonomousArea();
  const tx = clamp(scrollDodge.x, a.minX, a.maxX), ty = clamp(scrollDodge.y, a.minY, a.maxY);
  if (Math.hypot(tx - st.x, ty - st.y) < 28) { showHintBubble(); return; }
  walkToGround(tx, ty).then(() => showHintBubble());
}

let nextBlinkAt = performance.now() + 1800, blinkUntil = 0;
const LINES = ['산책 중이에요', '불러 주세요', '여기 있어요', '두 번 터치해 주세요'];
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
    lift = -3; sx = 1.04; sy = 0.94;   // v167: 톡 칠 때 몸이 옆으로 눌려 깨져 보이지 않게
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
    startAutonomousWalk();
  } else if (!hearing() && screenMode() && !blockTrip && !st.onBlock && st.mode !== 'walk' && now >= Math.max(placeStayUntil, arriveStayUntil) && !document.body.classList.contains('carrying') && !pending && !picking && !learning && !document.body.classList.contains('folder-open')
      && !document.body.classList.contains('page-open') && (st.y < frameArea().minY - 2 || st.y > frameArea().maxY + 2)) {
    // 오래 쉰 뒤에야 빈 공간으로 천천히 걸어 돌아간다(뛰지 않는다).
    // 클릭한 곳·아이콘 곁에서는 placeStayUntil까지 그 자리에서 둘러보고 앉는다.
    st.act = null;
    startAutonomousWalk();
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
      const wa = st.groundTrip && st.groundTrip.direct ? reachableRange() : st.groundTrip ? frameArea() : autonomousArea();   // v152: 누른 폴더·아이콘으로는 빈 띠로 우회하지 않고 바로 간다
      const tx = clamp(st.tx, wa.minX, wa.maxX), ty = clamp(st.ty, wa.minY, wa.maxY);
      const d0 = Math.hypot(tx - st.x, ty - st.y);
      st.gait = { tx, ty, view: desiredViewIndex(tx - st.x, ty - st.y, VIEWS.indexOf(currentView)),
        hopT0: 0, hx: st.x, hy: st.y, ex: st.x, ey: st.y, readyAt: 0,
        pace: st.groundTrip ? directedPace(d0) : paceForDistance(d0), total: d0, hops: 0, spec: GAIT_PACES[st.groundTrip ? directedPace(d0) : paceForDistance(d0)] };
      st.pace = st.gait.pace; st.run = st.pace === 2;
      st.tx = tx; st.ty = ty;
      if (d0 < 3) st.gait.view = VIEWS.indexOf(currentView);
      // 걷기 회전은 이 블록이 맡는다. 쉬는 동안 걸어 둔 앞모습 회전 타이머와 겹치지 않게 끈다.
      clearTimeout(viewTurnTimer); viewTurnTimer = null; viewTurnTarget = currentView;
      st.turnStepAt = now + directedTurnStepMs();   // 첫 칸도 한 박자 보여 준 뒤 45도씩 돈다(직접 이동은 38ms)
    }
    const g = st.gait;
    // 45도 한 칸씩, 한 칸에 95ms. 앞→옆은 앞45를 거쳐 약 190ms에 옆모습이 된다.
    if (viewTurnDiff(VIEWS.indexOf(currentView), g.view) !== 0 && now >= st.turnStepAt) {
      setView(VIEWS[nextTurnIndex(VIEWS.indexOf(currentView), g.view)]);
      st.turnStepAt = now + directedTurnStepMs();
    }
    const turn = viewTurnDiff(VIEWS.indexOf(currentView), g.view);
    if (Math.abs(turn) > 1) {
      // 두 칸 이상 남았을 때만 제자리에서 돈다. 완전히 멈추지 않게 다음 칸까지
      // 웅크림이 차오르고 몸이 도는 쪽으로 기운다(위치는 땅에 고정, 미끄러지지 않는다).
      st.vx = 0; st.vy = 0; st.speed = 0;
      const p = clamp(1 - (st.turnStepAt - now) / directedTurnStepMs(), 0, 1);
      // v150: 돌 때 몸을 눌리고 기울이면 터치에 뒤로 밀렸다 앞으로 나가는 것처럼 보인다. 눌림·기울임을 아주 작게만 둔다.
      lift = -0.5 * p; sx *= 1 + 0.018 * p; sy *= 1 - 0.028 * p;
      bodyTilt += Math.sign(turn) * (0.8 + 0.5 * p);
      swayX += Math.sign(turn) * 0.35;
    } else {
      // 마지막 한 칸(또는 다 돈 뒤): 도는 동안 웅크리며 천천히 출발한다.
      // 공중 전진은 아래에서 방향이 다 맞은 뒤에만 시작하므로 뒤로 걷지 않는다.
      // 뒷모습이 오래 이어지면 한 단계 올려 빨리 끝낸다(아래 backView 처리에서 st.pace를 올린다).
      const spec = GAIT_PACES[Math.max(g.pace, Math.min(2, st.pace || 0))];
      const fast = isFastUser();
      const paceIdx = spec === GAIT_PACES[2] ? 2 : spec === GAIT_PACES[1] ? 1 : 0;
      // v162: 터치한 곳·폴더로 직접 가는 이동은 보폭을 더 키우고 박자를 더 줄인다.
      // 걷기 약 119px/s, 빠른 걸음 약 229px/s, 뛰기 약 420px/s. 산책 속도는 그대로다.
      const stride = spec.stride * (st.groundTrip ? [1.30, 1.40, 1.50][paceIdx] : fast ? [1.07, 1.10, 1.16][paceIdx] : 1);
      const hopDur = spec.hopDur * (st.groundTrip ? [0.70, 0.66, 0.60][paceIdx] : fast ? [0.93, 0.90, 0.80][paceIdx] : 1);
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
        // v142: 웅크림·착지 동안 위치가 멈추면 렉처럼 끊겨 보인다. 몸 눌림·뜀은 그대로 두고
        // 전진만 한 박자 전체에 부드럽게 나눠 고양이 걸음처럼 이어지게 한다.
        const eAll = p - Math.sin(2 * Math.PI * p) / (2 * Math.PI) * 0.22;
        st.x = g.hx + (g.ex - g.hx) * eAll;
        st.y = g.hy + (g.ey - g.hy) * eAll;
        const crouchEnd = sp.crouch, airEnd = sp.crouch + sp.air, landEnd = airEnd + (1 - airEnd) * 0.62;
        if (p < crouchEnd) {                          // 웅크리기: 땅에 붙어 위치 고정, 다리·몸 눌림은 단계별
          const q = p / crouchEnd, e = q * q * (3 - 2 * q);
          lift = -(0.6 + sp.squash * 2.4) * e;   // v150: 웅크림 눌림이 크면 뒤로 밀린 것처럼 보인다
          sy *= 1 - sp.squash * 0.42 * e; sx *= 1 + sp.squash * 0.3 * e;
          bodyTilt += g.dirX * sp.tilt * 0.45 * e;
        } else if (p < airEnd) {                      // 공중: 이때만 전진한다(뛰기는 공중 비율이 가장 길다)
          const q = (p - crouchEnd) / sp.air;
          lift = Math.sin(Math.PI * q) * sp.lift * (paceIdx === 2 ? 0.45 : 0.32);   // v163: 네 발 걸음이라 몸은 살짝만 오르내리고 다리가 교차한다
          const stretch = Math.sin(Math.PI * q);
          sy *= 1 + sp.stretch * stretch; sx *= 1 - sp.stretch * 0.66 * stretch;
          bodyTilt += g.dirX * sp.tilt * stretch;
          swayX += Math.sin(Math.PI * q) * g.dirX * sp.sway;
        } else if (p < landEnd) {                     // 착지 눌림: 발이 닿고 위치 고정, 빠를수록 깊게 눌린다
          const q = (p - airEnd) / (landEnd - airEnd), e = Math.sin(Math.PI * Math.min(1, q * 1.15));
          lift = 0;
          sy *= 1 - (sp.squash + 0.03) * e; sx *= 1 + (sp.squash + 0.03) * 0.75 * e;
          bodyTilt -= g.dirX * sp.tilt * 0.32 * e;
        } else {                                      // 회복: 다음 깡충 준비(뛰기는 짧게, 걷기는 여유 있게)
          const q = (p - landEnd) / (1 - landEnd);
          lift = 0;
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
  updateQuadFrame();   // v163: 이동 중 네 발 박자·도착 뒤 두 발 자세 전환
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
  if ((keyboardInset > 80 || document.body.classList.contains('typing') || document.body.classList.contains('show-ask'))
      && !document.body.classList.contains('folder-open') && !overlayOpen()) {
    // v133: 입력칸 실제 윗자리보다 위로 비켜나 자판·입력칸 뒤에 숨지 않는다.
    let askTop = innerHeight - keyboardInset - 58;
    // v147: 입력칸 자리는 매 프레임 재지 않는다. 250ms 캐시로 레이아웃 강제 계산을 없앤다.
    if (!askTopCache || now - askTopCache.at > 250) {
      try { const ar = form.getBoundingClientRect(); askTopCache = { at: now, top: ar && ar.height > 0 ? ar.top : askTop }; }
      catch { askTopCache = { at: now, top: askTop }; }
    }
    askTop = askTopCache.top;
    const targetY = Math.max(safeTop() + 54, Math.min(innerHeight - keyboardInset - H - 76, askTop - H - 14));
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
  // v164: 브라우저 화면에서는 몸 눌림·비틀림을 절반 이하로 줄여 몸·다리·꼬리가
  // 떨어져 보이지 않게 한다. 홈 화면 앱의 움직임은 그대로 둔다.
  const bodyDamp = (browserPreview() || quadMoving()) ? 0.35 : 1;   // v167: 네 발 이동 중 눌림·비틀림을 줄여 몸이 눕거나 깨져 보이지 않게
  const drawSx = 1 + (sx - 1) * bodyDamp;
  const drawSy = 1 + (sy - 1) * bodyDamp;
  const drawSkew = lagSkew * bodyDamp;
  setStyle(hop, 'transform', `translate3d(${(shiftX + lagSway * 0.35).toFixed(1)}px, ${(-lift * petScale).toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(2)}deg) skewX(${drawSkew.toFixed(2)}deg) scale(${(drawSx * petScale).toFixed(4)}, ${(drawSy * petScale).toFixed(4)})`);
  if (petShadow) {
    const air = Math.max(0, Math.min(1, lift / 24));
    setStyle(petShadow, 'transform', `translateX(-50%) scale(${(1 - air * 0.34).toFixed(3)}, ${(1 - air * 0.22).toFixed(3)})`);
    setStyle(petShadow, 'opacity', (0.34 - air * 0.17).toFixed(2));
  }
  setDataset(pet, 'alive', alive() ? '1' : '0');
  setDataset(pet, 'dancing', now < danceUntil ? '1' : '0');
  setDataset(pet, 'act', st.act ? st.act.kind : st.mode);
  setDataset(pet, 'pace', st.mode === 'walk' ? GAIT_PACES[st.pace || 0].name : 'rest');
  setDataset(pet, 'hearing', hearing() ? '1' : '0');
  const sbNow = stageBox();
  setStyle(pet, 'transform', `translate3d(${(st.x - sbNow.left + (st.pageOffsetX || 0)).toFixed(1)}px, ${(st.y - sbNow.top + (st.pageOffsetY || 0)).toFixed(1)}px, 0) rotate(${st.tilt || 0}deg)`);   // 화면 좌표를 무대 좌표로 바꿔 그린다
  placeGuidePill(sbNow);
  if (bubble.classList.contains('show')) placeBubble();
}
let tickStarted = false;
let askTopCache = null;   // v147: 입력칸 윗자리 캐시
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
  guidePillW = 0; petProtCache = null; bubbleProtCache = null;
}
addEventListener('resize', invalidateLayoutCache);
addEventListener('orientationchange', invalidateLayoutCache);
function stageRect() {
  if (!stageRectCache) stageRectCache = stage.getBoundingClientRect();
  return stageRectCache;
}
function bubbleSize() {
  // 키보드·폴더 상태가 바뀌면 말풍선 최대 높이가 달라지므로 크기 캐시도 함께 나눈다.
  const key = `${bubbleText.textContent}|${bubbleActions.textContent}|${bubbleImg.hidden ? '' : bubbleImg.src}|${bubble.classList.contains('has-field')}${bubble.classList.contains('long')}${bubble.classList.contains('hint')}|${innerWidth}x${innerHeight}|kb${keyboardInset > 80 ? 1 : 0}|folder${document.body.classList.contains('folder-open') ? 1 : 0}`;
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
  // '무엇을 도와드릴까요?' 알약도 말풍선에 가려지지 않게 보호 구역에 넣는다(v123).
  // 알약 보호 구역은 placeBubble이 몸 좌표로 따로 계산한다(v142).
  bubbleProtCache = { key, at: now, rects };
  return rects;
}
// v147: 말풍선은 left/top(레이아웃)으로 옮기지 않고 transform으로 옮긴다.
// 매 프레임 left/top을 바꾸면 아이폰이 화면 전체 배치를 다시 계산해 렉이 걸렸다.
let bubblePosCache = '';
function setBubblePos(left, top) {
  const key = Math.round(left) + ',' + Math.round(top);
  if (key === bubblePosCache) return;
  bubblePosCache = key;
  bubble.style.setProperty('--bx', Math.round(left) + 'px');
  bubble.style.setProperty('--by', Math.round(top) + 'px');
}
let bubbleClassCache = '';
function setBubbleSpotClass(kind) {
  if (kind === bubbleClassCache) return;
  bubbleClassCache = kind;
  bubble.classList.toggle('fixed', kind === 'fixed');
  bubble.classList.toggle('below', kind === 'below');
  bubble.classList.toggle('side-left', kind === 'side-left');
  bubble.classList.toggle('side-right', kind === 'side-right');
  bubble.classList.toggle('edge-left', kind === 'edge-left');
  bubble.classList.toggle('edge-right', kind === 'edge-right');
}
function placeBubble() {
  const r = stageRect();
  // v130: 안내 말풍선은 캐시된 옛 너비로 재지 않는다. 실제 너비로 재야 오른쪽 끝에서 잘리지 않는다.
  const isHintBubble = bubble.classList.contains('hint');
  const measured = bubbleSize();   // v142: 안내 말풍선도 캐시된 크기로 잰다(매 프레임 측정 제거)
  const bw = measured.w, bh = measured.h;
  // 무대 좌표로 환산한 화면 한계 (사진 없는 모드에서는 무대가 머리글 아래에서 시작한다)
  // 빠른 기능 버튼(#quick-actions)이 위쪽에 있을 때만 그 아래를 말풍선의 위 한계로 삼아
  // 말풍선이 버튼 뒤로 가려지지 않게 한다(v123).
  const quickBottom = 0;   // v142: 빠른 기능 버튼은 아래쪽 고정이라 매 프레임 재지 않는다
  const topLimit = Math.max(6, Math.max(safeTop() + 6, quickBottom) - r.top);
  // 말풍선은 화면 안에 붙이고, 사진 바탕에서는 독·검색 위까지만 내려간다.
  const dockLimit = (screenMode() && homePage === 0 && !document.body.classList.contains('folder-open'))
    ? dockSearchTop() - r.top - 6 : Infinity;
  let bottomLimit = Math.min(innerHeight - r.top - 6 - (keyboardInset > 80 ? keyboardInset + 66 : 0), dockLimit);
  // v133: 입력 중 말풍선이 입력칸을 덮지 않게 입력칸 윗자리까지만 내려간다.
  if (document.body.classList.contains('typing') || document.body.classList.contains('show-ask')) {
    bottomLimit = Math.min(bottomLimit, innerHeight - keyboardInset - 72 - r.top);   // v142: 입력칸 자리 계산으로 대신한다
  }
  // v130: 무대 좌표로 바꿔도 화면 왼쪽·오른쪽 12px 안쪽을 넘지 않는다.
  const leftLimit = 12 - r.left;
  const rightLimit = Math.max(leftLimit, innerWidth - 12 - bw - r.left);
  // 아이콘 묻는 중: 아래 독 바로 위 가운데에 두어 아이콘을 덜 가림 (말풍선 위를 눌러도 아래 아이콘이 눌림)
  if (picking) {
    const it = picking.items[picking.i];
    const high = picking.mode === 'name' || keyboardInset > 80 || (it && it.y > 0.55);
    setBubbleSpotClass('fixed');
    setBubblePos((r.width - bw) / 2, clamp(high ? topLimit + 50 : bottomLimit - bh - 126, topLimit, Math.max(topLimit, bottomLimit - bh)));
    return;
  }
  // v129: '저를 두 번 터치하고 말씀해 주세요'도 '산책 중이에요'처럼 머리 옆 말풍선으로 붙는다.
  // 아래 알약 자리에 떨어뜨리지 않으며, '텍스트로 말하기' 알약을 덮지 않는다.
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
  // v134: 그림 상자 속 투명 여백을 빼고 실제 몸 가장자리에 말풍선을 붙인다.
  // 상자 기준으로 재면 꼬리와 몸 사이에 큰 빈틈이 생겨 떨어져 보였다.
  const bodyLeft = visualLeft + W * bScale * 0.20;
  const bodyRight = visualRight - W * bScale * 0.20;
  const bodyTop = visualTop + H * bScale * 0.08;
  const bodyBottom = visualBottom - H * bScale * 0.03;   // v142: 발 바로 아래가 알약 자리다
  const cy = visualTop + (H * bScale) * 0.30;   // 말풍선은 머리 옆 높이에 붙는다
  const aboveTop = bodyTop - bh - 6;
  const belowTop = bodyBottom + 6;
  const fitsBelow = belowTop + bh <= bottomLimit;
  // 알림 배너가 뜨는 맨 위 자리에 말풍선이 가려지지 않게, 아래 자리가 있으면 아래에 붙는다.
  const fitsAbove = aboveTop >= topLimit && (aboveTop >= safeTop() + 96 || !fitsBelow);
  const sideRightLeft = bodyRight + 6;
  const sideLeftLeft = bodyLeft - bw - 6;
  const fitsSideRight = sideRightLeft + bw <= r.width - 8;
  const fitsSideLeft = sideLeftLeft >= 8;
  // v130: 안내 말풍선은 점수·잠금으로 고르지 않는다. 루나가 오른쪽에 있으면 머리 왼쪽으로 접고,
  // 왼쪽에 있으면 머리 오른쪽에 붙인다. 어느 쪽이든 화면 12px 안쪽으로 가둬 오른쪽 끝까지 뻗지 않게 한다.
  // '텍스트로 말하기' 알약은 몸 아래에 있으므로, 말풍선 아래쪽이 알약 위쪽을 넘지 않게 올린다.
  if (isHintBubble) {
    const roomLeft = bodyLeft - leftLimit;
    const roomRight = (rightLimit + bw) - bodyRight;
    const pillTop = bodyBottom + 3;
    // 양옆 다 좁으면(가운데) 루나를 덮지 않게 머리 위에 붙인다. 알약은 몸 아래라 가려지지 않는다.
    const aboveFits = bodyTop - bh - 6 >= topLimit;
    if (roomLeft < bw + 6 && roomRight < bw + 6 && aboveFits) {
      const left = clamp(cx - bw / 2, leftLimit, rightLimit);
      const top = bodyTop - bh - 6;
      bubbleSpotLock = 'above';
      setBubbleSpotClass('above');
      setBubblePos(left, top);
      const tailX = Math.round(clamp(cx - left, 16, Math.max(16, bw - 16))) + 'px';
      const tailY = Math.round(clamp(cy - top, 16, Math.max(16, bh - 16))) + 'px';
      if (bubble.style.getPropertyValue('--tail-x') !== tailX) bubble.style.setProperty('--tail-x', tailX);
      if (bubble.style.getPropertyValue('--tail-y') !== tailY) bubble.style.setProperty('--tail-y', tailY);
      return;
    }
    const onLeft = roomLeft >= bw + 6 ? roomLeft >= roomRight : roomRight < bw + 6 && roomLeft >= roomRight;
    const rawLeft = onLeft ? bodyLeft - bw - 6 : bodyRight + 6;
    const left = clamp(rawLeft, leftLimit, rightLimit);
    let top = clamp(cy - bh / 2, topLimit, Math.max(topLimit, bottomLimit - bh));
    if (top + bh > pillTop - 4) top = clamp(pillTop - 4 - bh, topLimit, Math.max(topLimit, bottomLimit - bh));
    bubbleSpotLock = onLeft ? 'side-left' : 'side-right';
    setBubbleSpotClass(bubbleSpotLock);
    setBubblePos(left, top);
    const tailX = Math.round(clamp(cx - left, 16, Math.max(16, bw - 16))) + 'px';
    const tailY = Math.round(clamp(cy - top, 16, Math.max(16, bh - 16))) + 'px';
    if (bubble.style.getPropertyValue('--tail-x') !== tailX) bubble.style.setProperty('--tail-x', tailX);
    if (bubble.style.getPropertyValue('--tail-y') !== tailY) bubble.style.setProperty('--tail-y', tailY);
    return;
  }
  // 폴더·독·검색·위젯을 오래 가리지 않게, 후보 자리 중 겹침이 가장 적은 쪽을 고른다.
  const prot = [...bubbleProtectedRects(r),
    { left: bodyLeft, top: bodyTop, w: bodyRight - bodyLeft, h: bodyBottom - bodyTop }];   // 루나 얼굴도 가리지 않는다
  // v129: 안내 알약은 루나를 따라 움직이므로 캐시된 자리 말고 지금 자리로 다시 잰다.
  // 말풍선이 알약을 덮으면 '텍스트로 말하기'가 가려지므로 겹침에 큰 벌점을 준다.
  // v142: 알약 자리는 몸 좌표로 계산한다(매 프레임 실제 측정 제거).
  const pillW = guidePillW || 150;
  const pillRect = { left: cx - pillW / 2 - 4, top: bodyBottom + 2, w: pillW + 8, h: 36 };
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
  const isHint = bubble.classList.contains('hint');
  const usableSpots = isHint ? spots.filter((sp) => sp.kind !== 'below') : spots;
  // v130: 잠근 쪽이 지금 자리에서 안 맞으면 잠금을 풀고 다시 고른다(오른쪽 끝으로 이동한 경우).
  if (bubbleSpotLock && !usableSpots.some((s) => s.kind === bubbleSpotLock && s.fits)) bubbleSpotLock = '';
  let chosen = usableSpots.find((sp) => sp.kind === bubbleSpotLock) || usableSpots[0], chosenScore = Infinity;
  for (const sp of (bubbleSpotLock && usableSpots.some((s) => s.kind === bubbleSpotLock) ? [] : usableSpots)) {
    let overlap = 0;
    for (const r of prot) overlap += rectOverlapPx(sp, r);
    const pillOverlap = pillRect ? rectOverlapPx(sp, pillRect) : 0;
    const score = overlap * 6 + pillOverlap * 60 + (bias[sp.kind] || 0) + (sp.fits ? 0 : 26000);
    if (score < chosenScore) { chosenScore = score; chosen = sp; }
  }
  bubbleSpotLock = chosen.kind;
  const left = chosen.left, top = chosen.top;
  const side = chosen.kind.startsWith('side') ? chosen.kind : '';
  setBubbleSpotClass(side || (chosen.kind === 'below' ? 'below'
    : left <= leftLimit + 1 && cx - bw / 2 < leftLimit ? 'edge-left'
    : left >= rightLimit - 1 && cx - bw / 2 > rightLimit ? 'edge-right' : chosen.kind));
  setBubblePos(left, top);
  // 꼬리 추적: 위·아래 부착은 가로, 옆 부착은 세로로 은리를 가리킨다
  const tailX = Math.round(clamp(cx - left, 16, Math.max(16, bw - 16))) + 'px';
  const tailY = Math.round(clamp(cy - top, 16, Math.max(16, bh - 16))) + 'px';
  if (bubble.style.getPropertyValue('--tail-x') !== tailX) bubble.style.setProperty('--tail-x', tailX);
  if (bubble.style.getPropertyValue('--tail-y') !== tailY) bubble.style.setProperty('--tail-y', tailY);
}
function startPet() {
  const a = wanderBand(area(), petProtectedRects());   // v142: 처음부터 폴더 아래 빈자리에서 시작한다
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
  // 다시 쓰려면 설정에서 이름 호출을 직접 켜거나 루나를 두 번 눌러 한 번 듣는다.
  disarmWake();
  stopAllMic({ suspend: true });
  hideBubble();   // 카카오톡 등으로 나갈 때 보낼 문장·확인 말풍선을 남기지 않는다
  st.busy = false;
  setListenState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요');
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
let directListenRetry = 0;   // 두 번 터치 듣기가 소리 없이 끝나면 한 번 더 바로 듣는다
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
  }, 6000);   // 마이크 허용 창을 누르는 동안 인식기를 버리지 않는다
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
    quiet = setTimeout(() => { if (myGen !== micGeneration) return; failed = failed || 'no-result'; try { mine.stop(); } catch { /* 무시 */ } }, 10000);
  };
  let wakeTimer = null;
  mine.onresult = (e) => {
    if (myGen !== micGeneration || mySeq !== recSeq || document.hidden || micSuspended || overlayOpen() || sensitiveFolderOpen() || !micForeground()) return;   // 끈 뒤·숨긴 뒤·설정/금융 폴더가 열린 뒤 늦게 온 결과는 쓰지 않는다(말풍선을 되살리지 않는다)
    let t = '';
    for (const r of e.results) { let best = r[0].transcript; for (let i = 1; i < r.length; i++) if ((r[i].transcript || '').length > best.length) best = r[i].transcript; t += best; if (r.isFinal) finalText = t; }
    // 은리가 방금 한 안내 문장만 버린다. 사용자가 바로 이어 말하면 그대로 듣는다.
    t = t.replace(/^\s*(네[! ]*)?(뭘 하고 싶으세요|듣고 있어요|말씀하세요)[.! ]+/, '').trim();
    if (!t) { clearTimeout(quiet); quiet = setTimeout(() => { if (myGen !== micGeneration) return; failed = failed || 'no-result'; try { mine.stop(); } catch { /* 무시 */ } }, 8000); return; }   // 자기 인사만 들렸으면 끊지 않고 계속 듣는다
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
    if (t) { voiceFails = 0; directListenRetry = 0; wakeBlocked = false; handle(t); scheduleWake(700); return; }
    st.busy = false;
    if (!auto && directListenRetry < 2 && failed !== 'not-allowed' && failed !== 'service-not-allowed') {
      directListenRetry += 1;
      setListenState('듣고 있어요', true); say('듣고 있어요', { ms: 3000, speak: false });
      setTimeout(() => { if (micForeground() && !overlayOpen() && !sensitiveFolderOpen()) listen(); }, 250);
      return;
    }
    directListenRetry = 0;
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
  if (pd.gen !== micGeneration || Date.now() - pd.at >= 20000) { pendingDirectListen = null; return; }   // 오래된 예약이 뒤늦게 마이크를 켜지 않게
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
  if (!Rec) { setListenState('이 화면에서는 바로 듣기가 안 돼요 · 루나를 두 번 눌러 주세요'); return; }
  if (!wakeArmed) { setListenState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요'); return; }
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

  say(`이 폰의 홈 화면 루나는 마이크로 말을 받지 못하고 있어요.\n화면을 한 번 누르면 다시 듣기를 시도해요.\n· 시리로 부르기: "시리야, ${petCall()}" (설정에 만드는 법)\n· 아래 버튼으로 키보드 마이크 말하기`, {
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
// 사진 바탕의 폴더·독·위젯뿐 아니라 옆 페이지·기기 틀의 독·검색도 포함한다.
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
  setListenState(blocked ? '마이크가 막혔어요 · 루나를 두 번 눌러 주세요' : (wakeArmed ? '잘 못 들었어요 · 계속 듣고 있어요' : '잘 못 들었어요 · 루나를 두 번 누르면 다시 들어요'), !blocked && wakeArmed);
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
  // iOS 첫 소리는 손가락 터치 안에서 준비한다. 기기 기계음은 쓰지 않으므로
  // 제작 목소리 파일만 미리 풀어 두고, 소리는 두 번 터치 대답 때 낸다.
  if (primed) return;
  if (document.hidden || micSuspended || !micWindowFocused || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) return;
  try { if (sensitiveFolderOpen()) return; } catch { /* 초기화 전이면 그대로 진행 */ }
  primed = true;
  try { const a = new Audio(LUNA_VOICE_LINES.speak); a.preload = 'auto'; a.load(); } catch { /* 준비 실패해도 대답 때 다시 시도한다 */ }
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
  if (!/^(?:루나|은리|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(text)) {
    text = stripWakePrefix(text, petName());
  }
  // "발바닥 보여 줘": 왼쪽 발바닥 고유번호(은결 000001)를 보여 준다.
  // 금융·결제·비밀번호 폴더와 숨은 상태에서는 실행하지 않는다.
  if (/발바닥|발밑/.test(text.replace(/\s+/g, '')) && /(보여|봐|확인|알려)/.test(text) && !isNegatedCommand(text)) {
    st.busy = false;
    if (!document.hidden && !sensitiveFolderOpen() && showSole()) {
      setFace('happy', 2600);
      say('네, 왼쪽 발바닥이에요. 은결 000001이에요.', { ms: 3400 });
    }
    return;
  }
  // v164: 말·글로도 쓰담쓰담·밥 주기·피곤/휴식·오늘의 한마디를 알아듣는다.
  if (!isNegatedCommand(text)) {
    const careText = text.replace(/\s+/g, '');
    const careKind = /쓰담|쓰다듬/.test(careText) ? 'stroke'
      : /밥줘|밥주기|밥먹어|밥줄게/.test(careText) ? 'feed'
      : /피곤|졸려|쉬어|휴식/.test(careText) && /루나|쉬|휴식|피곤/.test(careText) ? 'rest'
      : /오늘의한마디|한마디해줘|한마디/.test(careText) ? 'line' : '';
    if (careKind) { st.busy = false; carePet(careKind); return; }
  }
  // v132: 검색에 '설정'을 넣으면(말로 해도) 동치미 설정을 켠다.
  if (!isNegatedCommand(text) && /^(?:동치미\s*)?설정(?:창)?\s*(검색해\s*줘|검색|열어\s*줘|켜\s*줘|보여\s*줘|열어|켜|보여|으로\s*가\s*줘|가\s*줘)?$/.test(text.trim())) {
    st.busy = false;
    setFace('happy', 1400);
    say('설정을 열게요.', { ms: 1800, speak: false });
    openSettings();
    return;
  }
  // v137: 장소 검색은 parseLocal의 place_search가 현재 위치와 장소 이름을 구분한다.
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
  if (preCmd && ['help', 'come_here', 'move_aside', 'face_request', 'negated', 'cheer', 'action_request', 'stay_put', 'free_roam', 'device_frame', 'daily_chat', 'empathy'].includes(preCmd.action)) {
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
    : `${josa(name, '은', '는')} 루나가 바로 열 수 없는 앱이에요.\n실제 홈 화면에서 아이콘을 눌러 주시거나, 단축어를 하나 만들면 아이콘을 눌렀을 때 바로 열 수 있어요.`, {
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

// 전화: 확인 후 실행. 시리·빅스비에게 대신 말하게 하지 않고 동치미가 전화 화면을 열어 준다.
// 연락처 번호를 임의로 만들거나 저장하지 않으며, 실제 통화 시작은 사용자가 전화 앱에서 확인한다.
function confirmPhone(recipient, dueLabel = '') {
  st.busy = true;
  setFace('listen');
  const who = recipient ? `${recipient}에게` : '';
  say(`${dueLabel ? `${dueLabel} 지났어요. ` : ''}${who ? `${who} 전화할까요?` : '전화 화면을 열까요?'}\n전화 앱 열기를 누르면 전화 화면이 열려요.\n연락처에서 ${recipient || '상대'}를 골라 통화 시작은 직접 확인해 주세요.`, {
    speak: false,
    actions: [
      { label: '전화 앱 열기', primary: true, run: () => { hideBubble(); st.busy = false; go('tel:'); } },
      { label: '취소', run: () => { setFace('idle'); say('전화하지 않았어요', { ms: 2000 }); st.busy = false; } },
    ],
  });
}
// v137: "5분 뒤에 엄마에게 전화해 줘" 예약. 시간이 되면 전화 화면을 열 수 있게 확인 말풍선을 띄운다.
function schedulePhoneLater(ms, label, recipient) {
  if (!ms) { setFace('think', 2000); say('전화 예약은 3초부터 12시간까지 맞출 수 있어요.', { ms: 4000 }); st.busy = false; return; }
  if (daepaTimer) clearTimeout(daepaTimer.id);
  daepaTimer = { endAt: Date.now() + ms, label, task: '', phoneRecipient: recipient || '', pending: false, id: null };
  daepaTimer.id = setTimeout(fireDaepaTimer, ms);
  setFace('happy', 1600);
  st.busy = true;
  say(`${label} 뒤에 ${recipient ? `${recipient}에게 전화할 수 있게 ` : ''}전화 화면을 열어 드릴게요.\n동치미 화면을 열어 두세요. 연락처 번호는 만들거나 저장하지 않아요.`, {
    speak: false,
    actions: [
      { label: '예약 취소', run: () => { if (daepaTimer) { clearTimeout(daepaTimer.id); daepaTimer = null; } setFace('idle'); say('전화 예약을 취소했어요.', { ms: 2500 }); st.busy = false; } },
      { label: '알겠어요', primary: true, run: () => { hideBubble(); st.busy = false; } },
    ],
  });
}
function askPhoneLater(recipient) {
  st.busy = true;
  setFace('listen');
  say(`${recipient ? `${recipient}에게 ` : ''}몇 분 뒤에 전화 화면을 열어 드릴까요?`, {
    speak: false,
    actions: [5, 10, 30].map((min) => ({ label: `${min}분 뒤`, primary: min === 5, run: () => schedulePhoneLater(min * 60000, `${min}분`, recipient || '') }))
      .concat([{ label: '취소', run: () => { setFace('idle'); say('전화 예약을 하지 않았어요.', { ms: 2500 }); st.busy = false; } }]),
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
  const phoneRecipient = daepaTimer.phoneRecipient;
  daepaTimer = null;
  if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  if (phoneRecipient !== undefined) { confirmPhone(phoneRecipient, label); return; }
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
      askBusDirection(cmd.no, cmd.dir, cmd.stop);
      break;
    case 'dongchimi_settings':
      setFace('happy', 1400);
      say('설정을 열게요.', { ms: 1800, speak: false });
      openSettings();
      done();
      break;
    case 'place_search': {
      // 주변·근처·맛집만 말하면 현재 위치 주변으로, 잠실 맛집처럼 장소 이름을
      // 말하면 그 장소로 네이버 지도에서 찾는다. 위치를 단정하지 않는다.
      if (cmd.nearby) { startNearbyPlaceSearch(cmd.category || cmd.query); break; }
      st.busy = true;
      setFace('happy', 1500);
      say(`${cmd.query}을(를) 네이버 지도에서 찾을게요.`, {
        speak: false,
        actions: [
          { label: '네이버 지도에서 보기', primary: true, run: () => { hideBubble(); st.busy = false; go(`https://map.naver.com/p/search/${encodeURIComponent(cmd.query)}`); } },
          { label: '네이버 검색으로 보기', run: () => { hideBubble(); st.busy = false; go(searchUrl('naver', cmd.query)); } },
          { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
        ],
      });
      break;
    }
    case 'subway':
      openSubway(cmd.station, cmd.line, cmd.dir);
      break;
    case 'transit':
      if (cmd.step === 'nearby') startNearbyTransit(cmd);
      else if (cmd.step === 'direction') askSubwayDirection(cmd.station || TRANSIT_STATION, cmd.subDir || '');
      else startTransit(cmd);
      break;
    case 'phone_call':
      if (cmd.recipient) confirmPhone(cmd.recipient);
      else { setFace('think', 2500); say('누구에게 전화할지 다시 말해 주세요.', { ms: 4000 }); done(); }
      break;
    case 'phone_later':
      schedulePhoneLater(cmd.ms, cmd.label || '타이머', cmd.recipient || '');
      break;
    case 'phone_later_ask':
      askPhoneLater(cmd.recipient || '');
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
      say('이렇게 말해 보세요.\n· "카톡 열어줘" 앱 열기\n· "5분 뒤에 알려줘" 타이머\n· "교통 안내" 현재 위치 근처 버스·지하철\n· "검색" 버튼을 눌러 자판으로 맛집처럼 원하는 것 검색\n· "이리 와", "비켜줘", "웃어줘"\n· "응원해줘", "춤춰줘", "여기 있어줘"\n· "명언 해줘", "농담 해줘", "퀴즈 내줘", "수수께끼 내줘"\n· "뽀모도로 시작해줘", "칭찬해줘", "물 마시기"\n· "뉴욕 지금 몇 시야", "올해 몇 일 남았어"\n말로 하려면 저를 두 번 눌러 주세요. 이름 호출은 설정에서 켤 수 있어요.', { ms: 9000, speak: false });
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
        joke: ['루나가 달을 보면요? 달빛이 반짝여요. 죄송해요, 제가 봐도 썰렁해요.', '동치미가 웃으면요? 국물이 출렁여요.', '고양이가 제일 좋아하는 음료는요? 따뜻한 우유예요.'],
        chosung: ['초성 퀴즈예요. ㄷㅊㅁ는 뭘까요? 정답은 동치미예요!', '초성 퀴즈예요. ㄹㄴ는 뭘까요? 정답은 루나예요!', '초성 퀴즈예요. ㅂㅅ는 뭘까요? 정답은 버스예요!'],
        quiz: ['퀴즈예요. 달빛을 좋아하는 검은 고양이는 누구일까요? 저, 루나예요.', '퀴즈예요. 금빛 초승달과 청록 망토를 입은 친구는 누구일까요? 저, 루나예요!', '퀴즈예요. 버스 5627을 타면 어느 역으로 갈까요? 구로디지털단지역이에요.'],
        idiom: ['사자성어 퀴즈예요. "일석이조"는 무슨 뜻일까요? 한 가지 일로 두 가지 이익을 얻는다는 뜻이에요!', '사자성어 퀴즈예요. "유비무환"은 무슨 뜻일까요? 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어 퀴즈예요. "동고동락"은 무슨 뜻일까요? 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        proverb: ['속담 퀴즈예요. "티끌 모아" 다음은 뭘까요? 태산이에요. 작은 것도 모이면 커져요!', '속담 퀴즈예요. "가는 말이 고와야" 다음은 뭘까요? 오는 말이 곱다예요!', '속담 퀴즈예요. "백지장도 맞들면" 다음은 뭘까요? 낫다예요. 같이 하면 가벼워요!'],
        riddle: ['수수께끼예요. 먹을수록 배가 부르지 않는 것은 뭘까요? 나이예요!', '수수께끼예요. 밤에만 눈을 뜨는 것은 뭘까요? 별이에요!', '수수께끼예요. 손이 없어도 문을 여는 것은 뭘까요? 바람이에요!'],
        story: ['옛날에 작은 루나가 있었어요. 매일 한 걸음씩 걸어 큰 산을 넘었답니다. 오늘도 한 걸음이면 충분해요.', '동치미 마을에 국물이 출렁이는 밤이 있었어요. 루나는 무 조각 배를 타고 별을 세며 잠들었답니다.', '작은 고양이가 버스 정류장에서 친구를 기다렸어요. 버스가 오자 둘은 나란히 앉아 창밖을 구경했답니다.'],
        song: ['랄랄라, 루나 루나, 오늘도 사뿐사뿐♪ 제가 만든 짧은 노래예요.', '동치미 국물 출렁출렁, 루나 망토 살랑살랑♪ 흥얼거려 봤어요.'],
        wordchain: ['끝말잇기 해요! 제가 먼저 할게요. 루나! 다음은 기로 시작하는 말이에요. 두 번 눌러 말해 주세요.', '끝말잇기 해요! 동치미! 다음은 미로 시작하는 말이에요.'],
        numbergame: ['숫자 맞히기 해요. 1부터 10까지 중 하나를 마음속으로 정했어요. 두 번 눌러 숫자를 말해 보세요. 정답은 7이었어요!', '숫자 맞히기 해요. 1부터 10까지 중 하나예요. 정답은 3이었어요!'],
        poem: ['제가 지은 짧은 시예요.\n루나 망토 살랑살랑, 오늘도 폴짝 한 걸음.\n작은 걸음이 모이면 내일도 반짝반짝.', '제가 지은 짧은 시예요.\n동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요.'],
        proverb_line: ['속담이에요. 티끌 모아 태산. 작은 것도 모이면 커져요!', '속담이에요. 가는 말이 고와야 오는 말이 곱다예요!'],
        idiom_line: ['사자성어예요. 유비무환. 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어예요. 동고동락. 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        tongue: ['혀 꼬이는 말이에요. 간장 공장 공장장은 간 공장장이고, 된장 공장 공장장은 된 공장장이에요. 천천히 따라 해 보세요!', '발음 연습이에요. 내가 그린 기린 그림은 잘 그린 기린 그림이고, 네가 그린 기린 그림은 못 그린 기린 그림이에요!'],
        menu: ['오늘은 따뜻한 국밥 어때요? 든든하게 한 끼 챙겨 드세요.', '김밥 한 줄 어때요? 가볍고 맛있어요.', '비빔밥 어때요? 채소도 챙기고 배도 불러요.', '된장찌개에 밥 한 공기 어때요? 속이 편안해요.'],
        color: ['오늘의 색은 루나 달빛 금색이에요. 재미로 골라 봤어요!', '오늘의 색은 동치미 국물처럼 맑은 하늘색이에요. 재미로 골라 봤어요!', '오늘의 색은 새싹 초록이에요. 재미로 골라 봤어요!'],
        antonym: ['반대말 퀴즈예요. "크다"의 반대말은 뭘까요? 정답은 작다예요!', '반대말 퀴즈예요. "빠르다"의 반대말은 뭘까요? 정답은 느리다예요!', '반대말 퀴즈예요. "밝다"의 반대말은 뭘까요? 정답은 어둡다예요!'],
        animal: ['동물 소리 흉내예요. 멍멍! 강아지예요. 다음은 야옹, 고양이예요!', '동물 소리 흉내예요. 짹짹! 참새예요. 다음은 개굴개굴, 개구리예요!', '동물 소리 흉내예요. 음메! 소예요. 다음은 꿀꿀, 돼지예요!'],
        suggest: ['좋아요! 천천히, 무리하지 않는 만큼만 해요. 제가 옆에서 응원할게요.', '좋은 생각이에요. 잠깐 쉬어 가는 것도 좋아요.'],
        snack: ['간식은 귤 한 개 어때요? 상큼하고 가벼워요.', '따뜻한 차 한 잔에 작은 과자 어때요?', '바나나 하나 어때요? 든든하고 달아요.'],
        lullaby: ['자장자장, 루나 망토 살랑살랑♪ 제가 만든 짧은 흥얼거림이에요. 천천히 쉬어 가요.', '동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요♪ 제가 지은 자장가예요.'],
        congrats_song: ['축하해요, 축하해요, 오늘도 반짝반짝♪ 제가 만든 짧은 축하 노래예요!', '짝짝짝 축하해요, 루나도 같이 춤춰요♪'],
        reflect: ['오늘 하루, 좋았던 순간 하나만 떠올려 봐요. 작은 일도 좋아요. 떠오르면 두 번 눌러 말해 주세요, 제가 들어 드릴게요.', '오늘 하루 수고 많으셨어요. 내일 하고 싶은 일 하나만 가볍게 생각해 봐요. 적어 두지는 않을게요.'],
        word: ['오늘의 단어는 "폴짝"이에요. 작은 걸음으로 가볍게 뛰는 모습이에요!', '오늘의 단어는 "살랑"이에요. 바람에 가볍게 흔들리는 느낌이에요.', '오늘의 단어는 "반짝"이에요. 오늘 하루도 반짝반짝 빛나길 바라요.'],
        sentence: ['오늘의 문장이에요. "천천히 가도, 멈추지 않으면 도착해요."', '오늘의 문장이에요. "쉬어 가는 것도 앞으로 가는 거예요."', '오늘의 문장이에요. "지금 할 수 있는 만큼이면 충분해요."'],
        question: ['오늘의 질문이에요. 오늘 가장 맛있었던 것은 뭐예요? 두 번 눌러 말해 주세요.', '오늘의 질문이에요. 요즘 가장 기다려지는 일은 뭐예요?', '오늘의 질문이에요. 오늘 고마웠던 사람은 누구예요?'],
        colorquiz: ['색깔 퀴즈예요. 루나는 무슨 색일까요? 정답은 검은색이에요!', '색깔 퀴즈예요. 하늘은 무슨 색일까요? 정답은 파랑이에요!', '색깔 퀴즈예요. 바나나는 무슨 색일까요? 정답은 노랑이에요!'],
        fruitquiz: ['과일 퀴즈예요. 빨갛고 씨가 밖에 있는 과일은 뭘까요? 정답은 딸기예요!', '과일 퀴즈예요. 길쭉하고 노란 과일은 뭘까요? 정답은 바나나예요!', '과일 퀴즈예요. 초록 껍질에 빨간 속, 여름 과일은 뭘까요? 정답은 수박이에요!'],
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
    case 'daily_chat': {
      // v138: 감정·일상 말은 검색하지 않고 말풍선으로 공감한다.
      // 집·퇴근이면 집 가는 교통 안내를 할지 물어본다.
      if (!featureEnabled(DAEPA_SURFACE, 'companion') || document.hidden || sensitiveFolderOpen()) { done(); break; }
      const lines = {
        go_home: '집에 가고 싶으시죠. 오늘도 수고 많으셨어요.\n집 가는 교통 안내해 드릴까요?',
        leave_work: '퇴근하고 싶으시죠. 오늘도 정말 수고 많으셨어요.\n집 가는 교통 안내해 드릴까요?',
        tired: '피곤하시죠. 어깨 힘을 빼고 천천히 숨 쉬어 봐요. 제가 옆에 있을게요.',
        sleepy: '졸리시죠. 잠깐 눈을 감고 쉬어 가요. 제가 옆에 있을게요.',
        hungry: '배고프시죠. 따뜻한 거 한 끼 챙겨 드세요. 주변 맛집을 찾아 드릴까요?',
        rest_want: '쉬고 싶으시죠. 잠깐 기대어 쉬어 가요. 제가 옆에 있을게요.',
        bored: '심심하시죠. 저랑 춤추거나 퀴즈 풀어 볼까요? "춤춰줘"나 "퀴즈 내줘"라고 해 보세요.',
        cold: '추우시죠. 따뜻하게 입고 따뜻한 음료 한 잔 어때요?',
        hot: '더우시죠. 시원한 물 한 잔 마시고 그늘에서 쉬어 가요.',
        lonely: '혼자 있는 기분이 들 때가 있죠. 제가 여기 옆에 있을게요.',
        angry: '속상하고 화나는 일이 있었죠. 천천히 숨 한 번 쉬어 봐요. 제가 옆에서 들어 드릴게요.',
        thirsty: '목마르시죠. 물 한 잔 천천히 마시고 잠깐 쉬어 가요.',
      };
      setFace('listen', 2200);
      if (cmd.kind === 'go_home' || cmd.kind === 'leave_work') {
        st.busy = true;
        say(lines[cmd.kind], {
          speak: false,
          actions: [
            { label: '집 가는 교통 안내', primary: true, run: () => { hideBubble(); st.busy = false; handle('교통 안내'); } },
            { label: '그냥 이야기할래요', run: () => { setFace('happy', 1600); say('네, 여기 옆에 있을게요. 천천히 이야기해요.', { ms: 4000, speak: false }); st.busy = false; } },
          ],
        });
      } else if (cmd.kind === 'hungry') {
        st.busy = true;
        say(lines.hungry, {
          speak: false,
          actions: [
            { label: '주변 맛집 찾기', primary: true, run: () => { hideBubble(); st.busy = false; handle('맛집'); } },
            { label: '괜찮아요', run: () => { hideBubble(); st.busy = false; } },
          ],
        });
      } else {
        say(lines[cmd.kind] || lines.tired, { ms: 6000, speak: false });
        done();
      }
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
      say(reply || '루나예요', { ms: Math.max(3500, (reply || '').length * 160) });
      done();
  }
}

// ---------- 버스·지하철 (네이버 버스·지도, 열쇠 없이 열림) ----------
function askBusDirection(no, dir, stopName = '') {
  st.busy = true;
  setFace('listen');
  const stop = busStopFor(no);
  if (!stop) {
    // 처음 보는 번호: 네이버 버스에서 번호로 찾기
    say(stopName
      ? `${stopName} 정류장 ${no}번 버스가 몇 분 뒤 오는지는 제가 확인하지 못했어요.\n네이버 버스에서 ${no}번 노선과 정류장을 찾아볼게요.`
      : `${no}번 정류장은 아직 몰라요.\n네이버 버스에서 ${no}번 노선을 찾아볼게요.`, {
      speak: false,
      actions: [
        { label: '네이버 버스 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(busRouteUrl(no)); } },
        ...(stopName ? [{ label: '정류장 지도', run: () => { hideBubble(); st.busy = false; go(busStopMapUrl(stopName)); } }] : []),
        { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
      ],
    });
    return;
  }
  if (dir === 'guro' || dir === 'on') { openBusStop(no, dir); return; }
  const first = store.busdir === 'on' ? 'on' : 'guro';
  const label = (d) => (d === 'guro' ? '구로디지털단지역 방향' : '반대 방향');
  const second = first === 'guro' ? 'on' : 'guro';
  say(`${no}번이에요. ${stopName || stop.name}(${stop.ars}) 정류장에서 어느 방향인가요?\n방향을 고르면 네이버 버스 화면에 몇 분 뒤 도착하는지 바로 나와요.`, {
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
  // v137: 검색 질문 경우의 수 학습. 출발역에서 방향역으로 가는 열차 안내다. 방향역만 검색하지 않고 출발역 화면을 연다.
  // 실시간 도착 분은 읽을 수 있는 출처·키가 없어 확인 안 됐으므로 지어내지 않는다.
  say(where
    ? `${station}에서 ${where} 열차가 몇 분 뒤 ${station}에 도착하는지는 제가 확인하지 못했어요.\n${station} ${where} 도착 정보를 확인할 수 있는 화면을 열어 드릴게요.`
    : `${q} 지하철 도착 정보는 제가 확인하지 못했어요.\n확인할 수 있는 화면을 열어 드릴게요.`, {
    speak: false,
    actions: [
      { label: '도착 정보 화면 열기', primary: true, run: () => { hideBubble(); st.busy = false; go(subwayUrl(station)); } },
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
// 일반 교통 안내: 특정 정류장·역으로 단정하지 않고, 사용자가 누른 이 순간에만
// 현재 위치를 확인해 가까운 버스 정류장과 지하철역을 함께 찾는다.
// 위치 좌표는 저장하지 않는다. 지도 열기를 누를 때만 지도 주소의 중심 좌표로 넘어간다.
// 실시간 도착 분은 읽을 수 있는 출처·키가 없어 지어내지 않고 지도 화면에서 보게 한다.
// v131: 장소 검색(맛집 등)은 이 순간에만 현재 위치를 확인해 네이버 지도에서 주변으로 찾는다.
// 위치 좌표는 저장하지 않는다. 위치를 확인하지 못하면 특정 동네로 단정하지 않고
// 네이버 검색으로 넘겨, 네이버가 자기 위치 기준으로 찾게 한다.
function startNearbyPlaceSearch(query) {
  st.busy = true;
  setFace('listen');
  const q = String(query || '').trim();
  if (!q) { st.busy = false; return; }
  const naverSearch = () => { hideBubble(); st.busy = false; go(searchUrl('naver', `주변 ${q}`)); };
  const fallback = (reason) => {
    setFace('think');
    say(`${reason}\n특정 동네로 단정하지 않을게요. 네이버에서 '주변 ${q}'로 찾아볼까요?`, {
      speak: false,
      actions: [
        { label: '네이버에서 주변 찾기', primary: true, run: naverSearch },
        { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
      ],
    });
  };
  if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== 'function') {
    fallback('이 화면에서는 현재 위치를 확인할 수 없어요.');
    return;
  }
  say(`현재 위치 주변 ${q}을(를) 네이버에서 찾을게요.\n위치 확인을 허용해 주세요. 위치는 저장하지 않아요.`, { speak: false, ms: 8000 });
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (document.hidden || sensitiveFolderOpen()) { st.busy = false; return; }
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(q)}?c=${lng.toFixed(6)},${lat.toFixed(6)},15,0,0,0,dh`;
      setFace('happy', 1600);
      say(`현재 위치 주변 ${q}이에요.\n네이버 지도에서 가까운 곳부터 골라 보세요.`, {
        speak: false,
        actions: [
          { label: '네이버 지도에서 주변 보기', primary: true, run: () => { hideBubble(); st.busy = false; go(mapUrl); } },
          { label: '네이버 검색으로 보기', run: naverSearch },
          { label: '닫기', run: () => { hideBubble(); st.busy = false; } },
        ],
      });
    },
    () => fallback('현재 위치를 확인하지 못했어요. 위치 허용을 확인해 주세요.'),
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
  );
}
function startNearbyTransit(cmd = {}) {
  st.busy = true;
  setFace('listen');
  saveTransit(null);   // 옛 구로디지털단지역 안내가 뒤늦게 되살아나지 않게 한다
  const mode = ['bus', 'subway'].includes(cmd.mode) ? cmd.mode : 'both';
  const openNearby = (kind, latitude, longitude) => {
    const url = nearbyTransitUrl(kind, latitude, longitude);
    if (!url) { showNearbyTransitFallback(mode, '현재 위치를 확인하지 못했어요.'); return; }
    hideBubble(); st.busy = false; go(url);
  };
  const showNearby = (latitude, longitude) => {
    const actions = [];
    if (mode !== 'subway') actions.push({ label: '가까운 버스 정류장', primary: true, run: () => openNearby('bus', latitude, longitude) });
    if (mode !== 'bus') actions.push({ label: '가까운 지하철역', primary: mode === 'subway', run: () => openNearby('subway', latitude, longitude) });
    actions.push({ label: '닫기', run: () => { hideBubble(); st.busy = false; } });
    const dirText = cmd.subDir ? `\n${cmd.subDir} 방향 열차는 가까운 역을 연 뒤 지도 화면에서 확인해 주세요.` : '';
    say(`현재 위치 근처에서 찾을게요.\n버스와 지하철 중 볼 것을 골라 주세요. 도착 분은 지도 화면에서 바로 확인해 주세요.${dirText}`, {
      speak: false,
      actions,
    });
  };
  if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== 'function') {
    showNearbyTransitFallback(mode, '이 화면에서는 현재 위치를 확인할 수 없어요.');
    return;
  }
  say('현재 위치 근처 교통을 찾을게요.\n위치 확인을 허용해 주세요. 위치는 저장하지 않아요.', { speak: false, ms: 8000 });
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (document.hidden || sensitiveFolderOpen()) { st.busy = false; return; }
      showNearby(pos.coords.latitude, pos.coords.longitude);
    },
    () => showNearbyTransitFallback(mode, '현재 위치를 확인하지 못했어요. 위치 허용을 확인해 주세요.'),
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
  );
}
function showNearbyTransitFallback(mode, reason) {
  st.busy = true;
  setFace('think');
  const actions = [];
  if (mode !== 'subway') actions.push({ label: '네이버에서 버스 찾기', primary: true, run: () => { hideBubble(); st.busy = false; go(busStopMapUrl('가까운 버스정류장')); } });
  if (mode !== 'bus') actions.push({ label: '네이버에서 지하철역 찾기', primary: mode === 'subway', run: () => { hideBubble(); st.busy = false; go(subwayUrl('가까운 지하철역')); } });
  actions.push({ label: '닫기', run: () => { hideBubble(); st.busy = false; } });
  say(`${reason}\n특정 역으로 단정하지 않을게요. 지도에서 현재 위치 근처를 찾아 주세요.`, { speak: false, actions });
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
  say(`${station}에서 ${dir} 방향 열차가 몇 분 뒤 ${station}에 도착하는지는 제가 확인하지 못했어요.\n도착 정보를 확인할 수 있는 화면을 열어 드릴게요. 도착 시간을 지어내지는 않을게요.`, {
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
function walkToGround(x, y, run = false, direct = false) {
  const a = direct ? reachableRange() : area();   // v152: 직접 누른 곳은 산책 빈 띠에 가두지 않고 그 자리로 바로 간다
  const tx = clamp(x, a.minX, Math.max(a.minX, a.maxX));
  const ty = clamp(y, a.minY, Math.max(a.minY, a.maxY));
  const seq = ++groundTripSeq;   // 마지막 목적지만 유효하다. 옛 이동은 여기서 버린다(가까워도 옛 목적지로 계속 가지 않는다)
  if (Math.hypot(tx - st.x, ty - st.y) < 4) {
    if (st.groundTrip) { const gt = st.groundTrip; st.groundTrip = null; gt.done(); }
    if (st.jump) { const j = st.jump; st.jump = null; j.done(); }
    st.mode = 'rest'; st.gait = null; pet.classList.remove('walking');
    const p = Promise.resolve(); p.seq = seq; return p;
  }
  if (st.groundTrip) { const gt = st.groundTrip; st.groundTrip = null; gt.done(); }
  if (st.jump) { const j = st.jump; st.jump = null; j.done(); }   // 점프 중 새 목적지가 오면 바로 방향을 바꾼다
  st.act = null; hideHintBubble();   // 이동 중에는 말풍선이 화면을 가리지 않는다
  const retarget = st.mode === 'walk' && st.gait;   // 가는 중이면 멈춰 서지 않고 마지막 위치로만 꺾는다
  st.tx = tx; st.ty = ty; st.run = !!run;
  st.walkStartX = st.x; st.walkStartY = st.y;
  if (retarget) {
    const g = st.gait;
    g.tx = tx; g.ty = ty; g.total = Math.hypot(tx - st.x, ty - st.y);
    g.pace = directedPace(g.total); st.pace = g.pace; st.run = st.pace === 2;
    g.view = desiredViewIndex(tx - st.x, ty - st.y, VIEWS.indexOf(currentView));
    // v167: 가는 중 새 폴더·터치가 오면 옛 깡충 끝점까지 먼저 가지 않고,
    // 지금 자리에서 새 목적지 쪽으로 바로 꺾는다.
    if (g.hopT0) {
      const remain = Math.max(0, 1 - (performance.now() - g.hopT0) / Math.max(1, g.hopDur || 1));
      const dx = tx - st.x, dy = ty - st.y, d = Math.hypot(dx, dy) || 1;
      const len = Math.min(d, Math.max(18, (g.spec ? g.spec.stride : 40) * remain));
      g.hx = st.x; g.hy = st.y;
      g.ex = st.x + dx / d * len; g.ey = st.y + dy / d * len;
      g.dirX = dx / d; g.dirY = dy / d;
    }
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
    st.groundTrip = { seq, done: finish, direct: !!direct };
    const dist = Math.hypot(tx - st.x, ty - st.y);
    const paceSpeed = [119, 229, 420][directedPace(dist)];   // v162: 직접 이동 실제 속도와 맞춘다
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
  // v152: 다른 데로 먼저 내려갔다가 거기로 가지 않는다. 누른 자리까지 한 번에 곧장 간다.
  const leg = walkToGround(x, y, plan.ground === 'run' || plan.fly, true);
  await leg;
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
  // v144: 폴더 아래 빈 띠에 몸과 '텍스트로 말하기' 알약이 함께 들어가게 조금 줄인다.
  // 원래 크기에서는 빈 띠보다 몸이 커서 폴더 이름이나 검색 표시와 겹칠 수밖에 없었다.
  return 0.88;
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
  // v162: 선명하게 잘라 둔 그림을 먼저 쓴다. 영상에서 새로 자른 그림이 검게 깨졌으면
  // 그 깨진 그림이 사진·시계 같은 선명한 그림을 덮어 검게 보이던 문제를 막는다.
  return (name && ((videoIconsCache && videoIconsCache[name]) || storedIconSrc(name))) || '';
}
// 검게 깨진 아이콘 그림인지 본다. 거의 전부 검으면 잘못 잘린 그림으로 보고 쓰지 않는다.
function iconLooksBroken(src) {
  return new Promise((resolve) => {
    if (!validIconSrc(src)) { resolve(true); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const n = 24;
        const c = document.createElement('canvas'); c.width = c.height = n;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, n, n);
        const d = g.getImageData(0, 0, n, n).data;
        let dark = 0, total = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 16) continue;
          total += 1;
          if (Math.max(d[i], d[i + 1], d[i + 2]) < 24) dark += 1;
        }
        resolve(!total || dark / total > 0.88);
      } catch { resolve(false); }
    };
    img.onerror = () => resolve(true);
    img.src = src;
  });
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
  // v160: 공개 화면에서는 끌 때도 실제 앱 그림과 이름을 가리고, 개인폰에 직접 넣은 배경에서만 보인다.
  if (personalAppsVisible() && imgSrc) {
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
      cell.appendChild(oursMini(app));   // v157: 폴더를 끌 때도 다른 회사 로고 그림은 쓰지 않는다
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
  span.textContent = personalAppsVisible() ? (label || '') : '';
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
// v162: 손을 뗀 신호를 놓쳐도 끌던 그림이 화면에 남아 겹쳐 보이지 않게 한다.
addEventListener('blur', () => { if (dragGhost) { hideDragGhost(true); layoutDragging = false; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && dragGhost) { hideDragGhost(true); layoutDragging = false; } });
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
  const all = { ...Object.fromEntries(Object.entries(store.videoIcons || {}).filter(([, src]) => validIconSrc(src))), ...sharp };   // v162: 선명한 그림이 깨진 저장 그림을 덮는다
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
function cleanShotCanvas(canvas, { labels = true, vacated = [], personal = personalAppsVisible() } = {}) {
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
  // v160: 공개 화면용 사진은 실제 앱 로고·이름이 남지 않게 지운다.
  // 개인폰 홈 화면에서 사용자가 직접 넣은 배경은 앱·이름을 지우지 않는다(빨간 숫자·옛 이름 자리만 정리).
  if (!personal) for (const col of HOME_COLS) {
    for (const row of [...HOME_ROWS, DOCK_Y]) {
      const cx = col * innerWidth, cy = row * shotH();
      fillRect(cx - half - 3, cy - half - 3, cx + half + 3, cy + half + 3);
    }
  }
  // 위젯 자리와 그 아래 이름 글자도 공개 화면에서만 지운다. 날짜·시간은 우리 화면이 다시 그린다.
  if (!personal) for (const x0 of [innerWidth * 0.052, innerWidth * (1 - 0.052 - 0.426)]) {
    fillRect(x0 - 3, shotH() * 0.051 - 3, x0 + innerWidth * 0.426 + 3, shotH() * (0.051 + 0.222) + 30);
  }
  if (labels) {
    // 옛 이름 자리는 사진에서 지우고, 이름은 투명한 바탕 위에 한 번만 쓴다.
    for (const col of HOME_COLS) {
      for (const row of HOME_ROWS) {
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
      if (markClean) safeSet('dongchimi.shotCleanV159', String(data.length));
      const el = document.querySelector('#shot');
      if (el) { el.style.backgroundImage = `url("${data}")`; if (markClean) el.style.visibility = ''; }
      return true;
    }
  }
  return false;
}
async function cleanStoredShot() {
  if (shotCleaning || !store.shot) return;
  const vacated = [...vacatedCells()];
  let flag = '';
  try { flag = localStorage.getItem('dongchimi.shotCleanV159') || ''; } catch { /* 무시 */ }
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
// v159: 실제 앱과 관련 없는 우리 그림. 이름 글자도 쓰지 않고 차분한 색과 별 표시만 쓴다.
const OURS_TILE_COLORS = ['#3f6b5c', '#54677f', '#7a5c4f', '#5c5570', '#6b6f4a', '#74565e', '#476b6b', '#66584a'];
function oursTileColor(name) {
  let h = 0;
  for (const ch of String(name || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return OURS_TILE_COLORS[h % OURS_TILE_COLORS.length];
}
function oursMini(name) {
  const tile = document.createElement('span');
  tile.className = 'ours-mini';
  tile.style.background = oursTileColor(name);
  tile.textContent = personalAppsVisible() ? (String(name || '?').trim().charAt(0) || '?') : '✦';
  tile.setAttribute('aria-hidden', 'true');
  return tile;
}
function isDockKey(key) { return typeof key === 'string' && key.startsWith('dock-'); }
async function renderFolderThumbs() {
  const seq = ++renderThumbsSeq;
  const wrap = document.querySelector('#folder-thumbs');
  if (!wrap) return;
  if (!screenMode()) { wrap.innerHTML = ''; return; }
  // v160: 개인폰에 직접 넣은 배경에서는 실제 앱 그림을 다시 그려 보여 주고, 공개 화면에서는 우리 타일만 쓴다.
  const personal = personalAppsVisible();
  let all = {};
  if (personal) {
    const sharp = await loadVideoIcons();
    if (seq !== renderThumbsSeq) return;
    all = { ...Object.fromEntries(Object.entries(store.videoIcons || {}).filter(([, src]) => validIconSrc(src))), ...sharp };   // v162: 선명한 그림 우선
    if (!Object.keys(sharp).length && renderThumbsRetry < 8) {
      renderThumbsRetry += 1;
      setTimeout(() => { if (screenMode()) renderFolderThumbs(); }, 1200);
    } else if (Object.keys(sharp).length) renderThumbsRetry = 0;
  }
  if (seq !== renderThumbsSeq) return;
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
    if (!apps.length && !single) continue;
    const panel = document.createElement('div');
    const willLabel = cell.kind !== 'dock' && ((apps.length && folder.name) || (personal && !apps.length && single));
    panel.className = 'layout-cell' + (cell.kind === 'dock' ? ' dock-cell' : (willLabel ? ' has-label' : ''));
    panel.dataset.key = key;
    panel.style.left = (cell.x * 100) + '%';
    panel.style.top = (cell.y * 100) + '%';
    if (apps.length) {
      const thumb = document.createElement('div');
      thumb.className = 'folder-thumb';
      thumb.dataset.key = key;
      thumb.style.background = '#4a4a4c';
      apps.slice(0, 9).forEach((name, index) => {
        const mini = document.createElement('span');
        mini.style.gridRow = String(Math.floor(index / 3) + 1);
        mini.style.gridColumn = String((index % 3) + 1);
        const src = personal ? all[name] : '';
        if (src) {
          const img = document.createElement('img');
          img.src = src; img.alt = '';
          img.addEventListener('error', () => { img.remove(); mini.appendChild(oursMini(name)); }, { once: true });
          mini.appendChild(img);
        } else mini.appendChild(oursMini(name));
        thumb.appendChild(mini);
      });
      panel.appendChild(thumb);
      if (willLabel) {
        const label = document.createElement('div');
        label.className = 'layout-label';
        label.textContent = folder.name;   // 분류 이름만 보이고 앱 이름은 보이지 않는다
        panel.appendChild(label);
      }
    } else if (single) {
      const box = document.createElement('div');
      box.className = 'home-single';
      if (personal) box.dataset.name = single.name;
      const src = personal ? all[single.name] : '';
      if (src) {
        const img = document.createElement('img');
        img.src = src; img.alt = '';
        box.appendChild(img);
      } else {
        const tile = oursMini(single.name);
        tile.style.fontSize = '24px';
        box.appendChild(tile);
      }
      panel.appendChild(box);
      if (personal && cell.kind !== 'dock') {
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
  const { identifyFolderIcon } = await import('./scan.js?v=162');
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
// v152: 폴더가 열리면 배경 영상은 패널 뒤에 가려 보이지 않으므로 멈춰 렉을 막고, 닫으면 다시 재생한다.
function pauseBgVideo() { try { const v = document.getElementById('bg-video'); if (v && !v.paused) v.pause(); } catch { /* 영상 없으면 무시 */ } }
function resumeBgVideo() { try { const v = document.getElementById('bg-video'); if (v && v.paused && !document.hidden) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } } catch { /* 재생 실패 무시 */ } }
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
  resumeBgVideo();
  if (wasOpen) resumeVoiceAfterOverlay();
  if (wasOpen && daepaTimer && daepaTimer.pending && Date.now() >= daepaTimer.endAt) fireDaepaTimer();   // 폴더 때문에 밀린 타이머는 닫으면 바로 알린다
  if (wasOpen) tryPendingDirectListen();
  showRing(null);
  if (!pending && !picking && !learning) st.busy = false;
  if (wasOpen && folderReturn) {
    const back = folderReturn;
    folderReturn = null;
    const a = autonomousArea();   // v144: 폴더를 닫고 돌아올 때도 폴더 아래 빈 띠로만 돌아온다
    const bx = clamp(back.x, a.minX, Math.max(a.minX, a.maxX));
    const by = clamp(back.y, a.minY, Math.max(a.minY, a.maxY));
    if (petCoverScore(bx, by) > 350) { pickTarget(); jumpTo(st.tx, st.ty, 46, 460); }
    else if (st.y < a.minY - 2 || st.y > a.maxY + 2) jumpTo(bx, by, 46, 460);   // 폴더 위를 걸어 가로지르지 않는다
    else travelTo(bx, by, { noFly: true });
  }
}
async function askFolderItemName(folder, item, btn) {
  const rect = btn.getBoundingClientRect();
  const pt = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  ripple(pt.x, pt.y);
  let img = '';
  if (personalAppsVisible()) { try { const { iconPreview } = await import('./scan.js?v=162'); img = await iconPreview(store.shot, innerWidth, item.source, { tight: true }); } catch { img = ''; } }
  say(personalAppsVisible() && item.name ? `이 아이콘 이름이 '${item.name}'이 맞나요? 틀리면 고쳐 주세요.` : '이 자리 이름을 확인해 주세요. 한 번만 알려 주시면 기억할게요.', {
    speak: false,
    img,
    field: {
      value: item.name || '', placeholder: personalAppsVisible() ? '예: 카카오톡' : '이름을 적어 주세요',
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
  if (!layoutDragging) hideDragGhost(true);   // v162: 끌던 아이콘 그림이 남아 다른 아이콘 위에 겹쳐 보이지 않게 한다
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
  const items = folderItems(folder);   // v152: 폴더 항목은 한 번만 계산한다(예전에는 열 때 두 번 계산해 렉이 걸렸다)
  try {
    const earlyParts = [folderName(folder), ...folderAppsAt(folder.key || ''),
      ...((folder.seed && folder.seed.apps) || [])];
    try { earlyParts.push(...items.map((it) => it.name || it.label || '')); } catch { /* 이름만으로 판단 */ }
    const earlyName = earlyParts.join(' ');   // 폴더 속 앱 이름만 민감해도 이동 전에 듣기를 끈다
    if (isSensitiveName(earlyName)) { pendingDirectListen = null; hideBubble(); disarmWake(); stopAllMic(); }   // 이동이 중간에 끊겨도 예약 듣기가 금융 폴더를 지나 살아남지 않는다
  } catch { /* 이름 확인이 안 되면 열린 뒤 검사에서 멈춘다 */ }
  setFace('happy');
  // v167: 폴더는 루나 도착을 끝까지 기다리지 않고 바로 연다. 루나는 폴더 옆으로
  // 곧장 가고, 폴더 화면이 렉처럼 늦게 열리는 일을 없앤다.
  await Promise.race([standBy(pt), new Promise((r) => setTimeout(r, 420))]);
  if (seq !== iconTapSeq) return;
  pauseBgVideo();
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
  const personal = personalAppsVisible();
  const sharpIcons = personal ? (videoIconsCache || {}) : {};
  const folderScanQueue = [];
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'folder-item';
    btn.style.gridColumn = String(item.col + 1);
    btn.style.gridRow = String(item.row + 1);
    btn.dataset.index = String(item.index);
    btn.setAttribute('aria-label', personal ? (item.label || item.name || '이름 모르는 아이콘') : '자리');
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    const fallback = document.createElement('span');
    fallback.className = 'folder-item-fallback';
    fallback.textContent = '';
    const label = document.createElement('span');
    label.className = 'folder-item-label';
    label.textContent = personal ? (item.label || item.name || '?') : '';
    label.hidden = !personal;
    label.classList.toggle('unknown', personal && !(item.label || item.name));
    btn.append(img, fallback, label);
    img.addEventListener('error', () => {   // v162: 그림이 깨지면 검은 칸 대신 이름 첫 글자 타일
      btn.classList.remove('has-img');
      if (personalAppsVisible()) { fallback.classList.add('ours-tile'); fallback.style.background = oursTileColor(item.name || item.label); fallback.textContent = String(item.name || item.label || '?').trim().charAt(0) || '?'; }
    });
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
    if (!personal) {
      // 공개 화면: 실제 앱 그림·이름 없이 우리 타일만 보여 준다.
      fallback.classList.add('ours-tile');
      fallback.style.background = oursTileColor(item.name || item.label);
      fallback.textContent = '✦';
      img.remove();
    } else {
      // 개인폰에 직접 넣은 배경: 실제 앱 그림과 이름을 보여 준다.
      const sharpSrc = (item.name && (sharpIcons[item.name] || storedIconSrc(item.name))) || '';   // v162: 선명한 그림 우선
      if (sharpSrc) { img.src = sharpSrc; btn.classList.add('has-img'); }
      else folderScanQueue.push(() => import('./scan.js?v=162')
        .then(({ identifyFolderIcon }) => identifyFolderIcon(store.shot, innerWidth, item.source))
        .then(async ({ src, name: foundName }) => {
          // v162: 바탕 사진에서 잘라 온 그림이 검게 깨졌으면 쓰지 않는다. 이름 첫 글자 타일로 보여 준다.
          const bundled = (item.name && videoIconsCache && videoIconsCache[item.name]) || (foundName && videoIconsCache && videoIconsCache[foundName]) || '';
          if (bundled) { img.src = bundled; btn.classList.add('has-img'); }
          else if (src && !(await iconLooksBroken(src))) { img.src = src; btn.classList.add('has-img'); }
          else if (personal) { fallback.classList.add('ours-tile'); fallback.style.background = oursTileColor(item.name || foundName); fallback.textContent = String(item.name || foundName || '?').trim().charAt(0) || '?'; }
          if (!item.name && foundName) {
            item.name = foundName; item.label = foundName;
            label.textContent = foundName; label.hidden = false;
            label.classList.remove('unknown');
            btn.setAttribute('aria-label', foundName);
            saveFolderItem(folder, item, foundName);
            sensitiveFolderCache = { state: null, value: false, at: 0 };
            if (openFolderState && openFolderState.folder === folder && sensitiveFolderOpen()) {
              document.body.classList.add('sensitive-folder');
              hideBubble(); disarmWake(); stopAllMic(); setWakeState();
              st.act = null; st.mode = 'rest'; pet.classList.remove('walking');
            }
            loadVideoIcons().then((VIDEO_ICONS) => {
              const sharp = VIDEO_ICONS[foundName] || storedIconSrc(foundName);   // v162: 선명한 그림 우선
              if (sharp) { img.src = sharp; btn.classList.add('has-img'); }
            }).catch(() => {});
          }
        })
        .catch(() => {}));
    }
  }
  if (personal) {
    if (!videoIconsCache) loadVideoIcons().then((icons) => {
      if (seq !== iconTapSeq || folderOverlay.hidden) return;
      for (const btn of folderGrid.children) {
        const label = btn.querySelector('.folder-item-label')?.textContent || '';
        const src = icons[label] || storedIconSrc(label);   // v162: 선명한 그림이 깨진 그림을 덮는다
        const img = btn.querySelector('img');
        if (src && img && img.src !== src) { img.src = src; btn.classList.add('has-img'); }
      }
    }).catch(() => {});
    (async () => {
      for (const job of folderScanQueue) {
        if (seq !== iconTapSeq || folderOverlay.hidden) return;
        await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 90)));
        if (seq !== iconTapSeq || folderOverlay.hidden) return;
        try { await job(); } catch { /* 그림 못 찾으면 이름만 보여 준다 */ }
      }
    })();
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
// v164: 피클이 타로 웹 루나·제작소에 넣은 쓰담쓰담·밥 주기·피곤/휴식·오늘의 한마디를
// 아이폰 동치미 루나에도 같은 방식으로 넣는다. 루나를 한 번 누르면 고를 수 있다.
const CARE_LINES = [
  '오늘도 한 걸음이면 충분해요. 루나가 옆에서 같이 걸을게요.',
  '작은 걸음이 모이면 내일도 반짝반짝해요.',
  '쉬어 가는 것도 앞으로 가는 거예요. 천천히 해요.',
  '오늘의 달빛은 조용히 응원하는 빛이에요.',
  '밥 잘 먹고, 물 한 모금 마시고, 어깨 한 번 펴 볼까요?',
];
function careHold(ms) {
  holdPetStill(ms);
  requestView('front');
  placeStayUntil = Math.max(placeStayUntil, performance.now() + ms);
}
function carePet(kind) {
  if (pending || picking || learning) return;
  danceUntil = 0;
  if (kind === 'stroke') {
    careHold(3200); setFace('happy', 2800);
    say('쓰담쓰담 고마워요. 하트가 몽글몽글 올라와요. 💛', { ms: 3200, speak: false });
    return;
  }
  if (kind === 'feed') {
    careHold(4200); setFace('happy', 3800);
    say('🍚 밥 주셔서 고마워요. 냠냠, 밥그릇 비우는 중이에요.', { ms: 4200, speak: false });
    return;
  }
  if (kind === 'rest') {
    careHold(5200); setFace('sad', 4600);
    st.act = { kind: 'yawn', dir: 1, t0: performance.now(), until: performance.now() + 2600 };
    say('조금 피곤해요. zZ 잠깐 쉬었다가 다시 안내할게요.', { ms: 5200, speak: false });
    return;
  }
  careHold(4200); setFace('happy', 3600);
  const day = Math.floor(Date.now() / 86400000);
  say('오늘의 한마디예요. ' + CARE_LINES[day % CARE_LINES.length], { ms: 5200, speak: false });
}
function reactPet() {
  danceUntil = 0;   // 눌렀다고 춤추지 않는다. 서서 반응만 한다
  if (pending || picking || learning) return;
  setFace('happy', 1400);
  say('루나예요. 쓰담쓰담해 주실래요?', {
    ms: 9000, speak: false,
    actions: [
      { label: '쓰담쓰담', run: () => carePet('stroke') },
      { label: '🍚 밥 주기', run: () => carePet('feed') },
      { label: '피곤/휴식', run: () => carePet('rest') },
      { label: '오늘의 한마디', run: () => carePet('line') },
    ],
  });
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
    if (!st.busy && !pending && !picking && !learning) { placeStayUntil = 0; startAutonomousWalk(); }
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
      directListenRetry = 0;
      say('네! 말씀하세요', { ms: 1600, onDone: () => enterCmdMode(wakeLen, true) });
      return;
    }
    setFace('listen', 1200); say('듣고 있어요', { speak: false }); return;   // 이미 듣는 중이면 두 번 눌러도 끊지 않는다
  }
  if (wakeDeaf && !listening) { wakeDeaf = false; wakeRuns = 0; wakeHeard = false; wakeSilentRuns = 0; }   // 두 번 터치하면 키보드로 넘기지 않고 다시 듣기를 시도한다
  if (!listening) { micWindowFocused = true; micSuspended = false; setFace('listen', 1600); petGreetedAt = performance.now(); directListenRetry = 0; let began = false; const begin = () => { if (began) return; began = true; listen(); }; say('네! 말씀하세요', { ms: 2200, onDone: begin }); setTimeout(begin, 1500); return; }   // 제작 목소리로 대답한 바로 뒤에 듣는다. 인사 소리와 인식이 겹치면 아이폰에서 인식이 끊긴다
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
  // v133: 입력칸에 초점이 있거나 한글 조합 중이면 선택을 절대 건드리지 않는다.
  // 아이폰에서는 입력칸 안 선택이 문서 선택으로 보일 수 있어, 지우면 조합이 끊겨
  // 첫 자음(ㅁ) 뒤로 글자가 이어지지 않는다.
  const ae = document.activeElement;
  if (document.body.classList.contains('typing') || document.body.classList.contains('composing')
      || (ae && ae.closest && ae.closest('input, textarea, [contenteditable]'))) return;
  try {
    const sel = document.getSelection && document.getSelection();
    const anchor = sel && sel.anchorNode;
    const el = anchor && (anchor.nodeType === 1 ? anchor : anchor.parentElement);
    const inField = el && el.closest && el.closest('input, textarea');
    if (sel && sel.rangeCount && !inField) sel.removeAllRanges();   // 입력칸 밖 선택은 돋보기로 이어지지 않게 지운다
  } catch { /* 무시 */ }
});
// v127: 빠른 기능 버튼은 계속 켜 두지 않는다. 알약을 누를 때만 나오고,
// 다른 곳을 누르거나 기능을 고르거나 말을 보내면 닫힌다.
// v139: 알약은 '텍스트로 말하기'. 누르면 빠른 기능과 함께 자판 입력이 열리고,
// 자판으로 써서 보내면 대파 AI가 그 말에 반응한다(검색으로 보내지 않는다).
const quickActions = document.getElementById('quick-actions');
function setQuickActions(open) {
  if (!quickActions) return;
  quickActions.classList.toggle('open', !!open);
  quickActions.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (guidePill) guidePill.setAttribute('aria-expanded', open ? 'true' : 'false');
}
if (guidePill) guidePill.addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  e.preventDefault(); e.stopPropagation();
  danceUntil = 0; holdPetStill(2600); setFace('listen', 2600);
  setQuickActions(true);
  searchAskMode = false;   // 알약으로 연 자판은 검색이 아니라 루나에게 말하기다
  input.placeholder = '여기에 써서 말해 주세요';
  input.setAttribute('enterkeyhint', 'send');
  hideHintBubble();   // 안내 말풍선이 입력칸을 가리지 않게 먼저 치운다
  openAsk();   // 누른 동작 안에서 바로 초점을 줘야 아이폰 자판이 올라온다
});
document.addEventListener('click', (e) => {
  if (!quickActions || !quickActions.classList.contains('open')) return;
  if (e.target.closest && e.target.closest('#quick-actions, #guide-pill')) return;
  setQuickActions(false);
});
micBtn.addEventListener('click', (e) => { if (!e.isTrusted) return; wakeBlocked = false; closeKeyboard(); listen(); });   // 버튼도 한 번 듣기만, 계속 듣기 무장 없음
let askComposing = false;
let searchAskMode = false;   // v131: 검색 버튼으로 연 자판은 입력한 것을 검색으로 이어 준다
input.addEventListener('compositionstart', () => { askComposing = true; document.body.classList.add('composing'); });
input.addEventListener('compositionend', () => { askComposing = false; document.body.classList.remove('composing'); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (askComposing || e.isComposing) return; // 한글 조합 중에는 글자를 지우거나 보내지 않는다
  if (!e.isTrusted) return;   // 합성 제출은 사용자 명령이 아니다
  primeSpeech();
  const t = input.value.trim();
  input.value = '';
  const wasSearch = searchAskMode;
  searchAskMode = false;
  input.placeholder = '여기에 써서 말해 주세요';
  input.setAttribute('enterkeyhint', 'send');
  closeKeyboard();
  setQuickActions(false);
  if (!t) return;
  // v138: 검색으로 연 자판이어도 감정·일상 말("집에 가고 싶어", "피곤해")은
  // 검색으로 보내지 않고 대화로 받는다. 이미 알아듣는 명령(설정·맛집·교통 등)도
  // 그대로 하고, 검색이 필요한 말만 검색해 도와준다.
  const asSearch = wasSearch && !/검색|찾아/.test(t) && !parseDailyChat(t) && !parseLocal(t, { petName: petName() });
  handle(asSearch ? `${t} 검색해줘` : t);
});
// 자주 쓰는 기능은 말하거나 길게 찾지 않고 한 번 눌러 바로 쓴다.
document.querySelectorAll('#quick-actions [data-quick], #quick-actions [data-quick-search]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    primeSpeech();
    setQuickActions(false);
    if (btn.hasAttribute('data-quick-search')) {
      // v131: 검색은 자판으로 원하는 것을 입력하게 연다. 입력하면 그 말을 검색해 도와준다.
      searchAskMode = true;
      input.placeholder = '검색할 것을 입력해 주세요';
      input.setAttribute('enterkeyhint', 'search');
      setFace('listen', 2600);
      hideHintBubble();   // v133: 안내 말풍선이 입력칸을 가리지 않게 먼저 치운다
      openAsk();   // 누른 동작 안에서 바로 초점을 줘야 아이폰 자판이 올라온다
      return;
    }
    closeKeyboard();   // v139: 자판이 열린 채 빠른 기능을 고르면 자판을 닫고 반응한다
    handle(btn.getAttribute('data-quick') || '');
  });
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
  $('#key-state').textContent = store.key ? '이번 화면에서만 보관 중' : '';
});
$('#clear-key').addEventListener('click', (e) => { if (!e.isTrusted) return; store.key = ''; keyInput.value = ''; $('#key-state').textContent = '지웠어요'; });
$('#voice').addEventListener('change', (e) => {
  if (!e.isTrusted || !consumeSwitchGesture('voice')) { e.target.checked = store.voice; return; }   // 합성 변경·이름표 합성 클릭으로 목소리 설정을 바꾸지 않는다
  store.voice = e.target.checked;
  if (!e.target.checked) {   // 목소리를 끄면 말하던 것도 바로 멈춘다
    talkSeq += 1; stopProducedVoice();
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
  // v160: 공개 화면에서는 사진 속 실제 로고를 지우기 전에 바탕을 잠깐 숨긴다.
  // 개인폰에 직접 넣은 배경은 앱·이름이 보여야 하므로 숨기지 않는다.
  try { $('#shot').style.visibility = shot && !deviceMode && !personalAppsVisible() && localStorage.getItem('dongchimi.shotCleanV159') !== String(shot.length) ? 'hidden' : ''; } catch { $('#shot').style.visibility = shot && !deviceMode && !personalAppsVisible() ? 'hidden' : ''; }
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
  b.setAttribute('aria-label', name === '동치미' ? '동치미' : '자리');
  b.innerHTML = `<span class="device-app-icon" style="background:${color}">✦</span><span class="device-app-name">${name === '동치미' ? '동치미' : ''}</span>`;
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
  try { cleanShotCanvas(c, { labels: false, vacated: [], personal: isStandaloneHome() }); } catch { /* 지우기가 안 돼도 사진은 쓴다 */ }
  shotCanvas = c; shotCanvasFor = '';
  safeSet('dongchimi.vacatedCells', '[]');
  safeRemove('dongchimi.shotCleanV159');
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
    const { scanIcons } = await import('./scan.js?v=162');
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
  if (personalAppsVisible()) { try { const { iconPreview } = await import('./scan.js?v=162'); img = await iconPreview(store.shot, innerWidth, it); } catch { img = ''; } }
  if (!picking) return;
  say(`이 아이콘 이름이 뭐예요? ${n}`, {
    speak: false,
    img,
    field: { value: it.label || it.guess || '', placeholder: personalAppsVisible() ? '예: 카카오톡' : '이름을 적어 주세요', onSubmit: (v) => { saveIcon(picking.icons, snapName(v), itemPt(it), it.r || 34); picking.count += 1; nextIcon(); } },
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
        field: { placeholder: personalAppsVisible() ? '예: 카카오톡' : '이름을 적어 주세요', onSubmit: (v) => { saveIcon(picking.icons, snapName(v), pt, pt.r); askManual(); } },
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
        showDragGhost(ic.name, isDockKey(ic.homeKey) ? '' : iconSrcFor(ic.name), ev.clientX, ev.clientY);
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
  else walkToGround(tx, ty, false, true).then(() => { if (seq === tapMoveSeq) arriveTap(); });   // v162: 터치한 곳으로 우회 없이 바로 간다   // 빠른 연속 터치는 마지막 위치만, 중간 목적지는 거치지 않는다
  if (!wakeArmed) setListenState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요');
}

// 길게 누른 아이콘: 기억한 이름 보여 주고 고치기·지우기
async function showIconInfo(ic) {
  const pt = { x: ic.x * innerWidth, y: ic.y * shotH() }, r = ic.r || 34;
  showRing(pt, r);
  st.busy = true;
  document.body.classList.add('naming');
  if (navigator.vibrate) navigator.vibrate(15);
  let img = '';
  if (personalAppsVisible()) { try { const { iconPreview } = await import('./scan.js?v=162'); img = await iconPreview(store.shot, innerWidth, { x: ic.x, y: ic.y, size: Math.max(r * 1.8, 14) }); } catch { img = ''; } }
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
  if (personalAppsVisible()) { try { const { iconPreview } = await import('./scan.js?v=162'); img = await iconPreview(store.shot, innerWidth, sl); } catch { img = ''; } }
  const done = () => { st.busy = false; document.body.classList.remove('naming'); showRing(null); };
  setFace('listen');
  say('이 아이콘 이름이 뭐예요? 한 번만 알려 주시면 기억할게요.', {
    speak: false,
    img,
    field: {
      placeholder: '이름을 적어 주세요',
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
  if (document.body.classList.contains('typing') || document.body.classList.contains('composing')) return;   // v133: 자판 입력 중에는 막지 않는다
  if ((e.touches.length > 1 || !e.target.closest('.sheet, #page-overlay, .folder-panel, .onboarding-card, #ask, input, textarea, select, [contenteditable]')) && !e.target.closest('#ask, input, textarea, select, [contenteditable]')) e.preventDefault();
}, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (document.body.classList.contains('typing') || document.body.classList.contains('composing')) { lastTouchEnd = now; return; }   // v133: 빠른 자판 입력도 막지 않는다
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
  showToast('사진을 넣었어요. 루나가 앱 자리를 맞추고 있어요.');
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
    if (ok) showToast('영상을 넣었어요. 루나가 폴더 순서를 맞추고 있어요.');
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
  if (bubble.classList.contains('show') && !document.body.classList.contains('composing')) placeBubble();   // v133: 조합 중에는 말풍선을 다시 배치하지 않는다
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', updateKeyboardInset);
  visualViewport.addEventListener('scroll', updateKeyboardInset);
}
input.addEventListener('focus', () => {
  document.body.classList.add('typing', 'show-ask');
  hideHintBubble();   // v133: 입력칸을 가리는 안내 말풍선은 치운다
  [30, 180, 420].forEach((ms) => setTimeout(updateKeyboardInset, ms));
});
input.addEventListener('blur', () => setTimeout(() => {
  // 입력창 안의 마이크 버튼으로 옮겨 간 경우만 열어 둔다
  if (form.contains(document.activeElement)) return;
  document.body.classList.remove('typing', 'show-ask', 'composing');
  clearTimeout(hintTimer); hintTimer = setTimeout(showHintBubble, 600);   // 입력이 끝나면 안내 말풍선이 머리 옆으로 돌아온다
  setTimeout(updateKeyboardInset, 180);
}, 150));

// ---------- 옆 페이지·앱 보관함: 은리가 화면 이동과 함께 따라간다 ----------
// v158: 앱 보관함을 다시 만들되 다른 회사 앱 로고와 이름은 보여 주지 않는다. 분류 카드와 우리 그림 타일만 보인다.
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

// 실제 앱 보관함처럼 분류 카드로 보여 준다. 큰 타일 3개와 작은 타일 묶음 1칸이 한 카드다.
// v158: 다른 회사 앱 로고와 이름은 보여 주지 않는다. 이름은 열어 줄 때만 안에서 쓰고 화면에는 내지 않는다.
function libraryCategories() {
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
  // v160: 공개 화면에서는 우리 타일만, 개인폰에 직접 넣은 배경에서는 실제 앱 그림을 보여 준다.
  if (personalAppsVisible()) {
    const src = iconSrcFor(app);
    if (src) {
      const img = document.createElement('img');
      img.className = className;
      img.src = src; img.alt = '';
      img.style.objectFit = 'cover';
      return img;
    }
  }
  const tile = document.createElement('span');
  tile.className = className + ' ours-mini library-ours-tile';
  tile.style.background = oursTileColor(app);
  tile.setAttribute('aria-hidden', 'true');
  tile.textContent = personalAppsVisible() ? (String(app || '?').trim().charAt(0) || '?') : '✦';
  return tile;
}
function libraryNameLabel(app) {
  const label = document.createElement('span');
  label.textContent = personalAppsVisible() ? app : '';
  label.hidden = !personalAppsVisible();
  label.style.cssText = 'display:block;font-size:11px;line-height:1.2;color:#fff;text-align:center;margin-top:2px;word-break:keep-all;';
  return label;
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
    icon.src = 'icon-180.png'; // v148: 앱 안 대표 로고는 실제 파일인 동치미 캐릭터 PNG
    icon.addEventListener('error', () => { icon.src = 'icon-512.png'; }, { once: true });
    const label = document.createElement('span');
    label.textContent = '동치미';
    btn.append(icon, label);
    btn.addEventListener('click', (e) => {
      if (!e.isTrusted) return;   // 합성 클릭은 손가락이 아니다
      if (Date.now() < suppressPageClickUntil) return;
      setFace('happy', 1800);
      say('여기 있어요. 루나예요.', { ms: 2600 });
    });
    const search = document.createElement('button');
    search.type = 'button';
    search.className = 'side-search';
    search.setAttribute('aria-label', '앱 보관함');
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
      folderBtn.setAttribute('aria-label', personalAppsVisible() && single ? single.name : (seed && seed.name ? seed.name : '폴더'));
      // v160: 공개 화면에서는 우리 그림만, 개인폰에 직접 넣은 배경에서는 실제 앱 그림을 보여 준다.
      const sideIcon = (name) => {
        const src = personalAppsVisible() ? iconSrcFor(name) : '';
        if (!src) return oursMini(name);
        const img = document.createElement('img');
        img.src = src; img.alt = '';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:22%;';
        return img;
      };
      if (single) {
        folderBtn.classList.add('side-single');
        folderBtn.appendChild(sideIcon(single.name));
      }
      for (const app of (!single && seed ? seed.apps.filter(Boolean).slice(0, 9) : [])) {
        folderBtn.appendChild(sideIcon(app));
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
    // v157: 독에는 실제 아이콘 그림을 채우지 않는다.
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
      btn.setAttribute('aria-label', personalAppsVisible() ? app : '앱 열기');
      btn.append(libraryIcon(app, 'library-expanded-icon'), libraryNameLabel(app));
      btn.addEventListener('click', (e) => { if (!e.isTrusted) return; openLibraryApp(app, btn); });
      grid.appendChild(btn);
    }
    return grid;
  };

  if (libraryQuery) {
    const found = allLibraryApps().filter((app) => app.toLowerCase().includes(libraryQuery.toLowerCase()));
    libraryBody.appendChild(found.length ? appGrid(found) : Object.assign(document.createElement('p'), { className: 'library-empty', textContent: '찾은 앱이 없어요.' }));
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
      btn.setAttribute('aria-label', personalAppsVisible() ? app : '앱 열기');
      btn.append(libraryIcon(app, 'library-large-icon'), libraryNameLabel(app));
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
}
function goHomePage(next, direction = 0) {
  next = clamp(next, 0, 2); // v158: 앱 보관함(2번)은 로고·이름 없이 다시 있다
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
    const a0 = autonomousArea();   // v144: 홈으로 돌아올 때도 폴더 아래 빈 띠로만
    const bx = clamp(back.x, a0.minX, Math.max(a0.minX, a0.maxX));
    const by = clamp(back.y, a0.minY, Math.max(a0.minY, a0.maxY));
    if (petCoverScore(bx, by) > 350) { pickTarget(); jumpTo(st.tx, st.ty, 46, 460); }
    else if (st.y < a0.minY - 2 || st.y > a0.maxY + 2) jumpTo(bx, by, 46, 460);
    else travelTo(bx, by, { noFly: true });
  } else {
    const a = autonomousArea();   // v144: 화면을 옮긴 뒤에도 폴더 아래 빈 띠 가운데로 간다
    const tx = clamp(innerWidth * 0.58, a.minX, a.maxX);
    const ty = clamp((a.minY + a.maxY) / 2, a.minY, a.maxY);
    if (st.y < a.minY - 2 || st.y > a.maxY + 2) jumpTo(tx, ty, 46, 460);
    else travelTo(tx, ty, { noFly: true });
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
  // v150: 화면을 밀 때 루나까지 같이 밀고 기울이면 뒤로 밀렸다 앞으로 나가는 것처럼 보인다. 루나는 제자리에 둔다.
  st.pageOffsetX = 0;
  st.tilt = 0;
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
  // v150: 스크롤할 때도 루나를 밀거나 기울이지 않는다.
  st.pageOffsetY = 0;
  st.tilt = 0;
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
  const { readFrameLabels, layoutOfFrame, cropLargeFolderIcons } = await import('./scan.js?v=162');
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
          // v162: 선명한 그림이 이미 있는 앱과 검게 깨진 그림은 저장하지 않는다.
          const bundled = await loadVideoIcons();
          const keep = {};
          for (const [nm, src] of Object.entries(cropped)) {
            if (bundled[nm]) continue;
            if (await iconLooksBroken(src)) continue;
            keep[nm] = src;
          }
          if (Object.keys(keep).length) store.videoIcons = { ...store.videoIcons, ...keep };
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
    const bundled = await loadVideoIcons();
    const { removeBadgeFromIcon } = await import('./scan.js?v=162');
    const out = {};
    let changed = false;
    for (const [name, src] of entries) {
      // v162: 선명한 그림이 있는 앱의 저장 그림과 검게 깨진 그림은 지운다.
      // 사진·시계가 검게 깨져 보이던 저장 그림이 여기서 사라진다.
      if (bundled[name] || await iconLooksBroken(src)) { changed = true; continue; }
      const cleaned = await removeBadgeFromIcon(src);
      out[name] = cleaned;
      if (cleaned !== src) changed = true;
    }
    if (changed) {
      store.videoIcons = out;
      renderFolderThumbs();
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
  let onboarded = false; try { onboarded = !!localStorage.getItem('dongchimi.onboarded'); } catch { onboarded = false; }
  if (onboarded || store.shot) {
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
let savedFrame = ''; try { savedFrame = localStorage.getItem('dongchimi.deviceFrame') || ''; } catch { savedFrame = ''; }
setDeviceFrame(savedFrame, { announce: false });

// v155: 설치 안 된 상태로 링크를 열면 다운로드 받는 창이 먼저 나온다.
// 홈 화면 앱(standalone)으로 열면 나오지 않는다. 카카오톡 안 브라우저에서는
// Safari로 여는 길을 안내한다. 닫으면 이번 방문에서는 다시 띄우지 않는다.
let downloadSheetShown = false;
function setupDownloadSheet() {
  const sheetEl = $('#download-sheet');
  if (!sheetEl) return false;
  const standalone = !!navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (standalone) return false;
  try { if (sessionStorage.getItem('dongchimi.dlClosed') === '1') return false; } catch { /* 무시 */ }
  const ua = navigator.userAgent || '';
  const inKakao = /KAKAOTALK/i.test(ua);
  const inApp = inKakao || /Instagram|FBAN|FBAV|Line\//i.test(ua);
  const desc = $('#download-desc'), steps = $('#download-steps'), main = $('#download-main');
  if (inApp && desc) desc.textContent = '지금은 앱 안 브라우저라 바로 설치할 수 없어요. Safari에서 열면 홈 화면에 추가할 수 있어요.';
  if (inKakao && main) {
    main.textContent = 'Safari에서 다운로드 페이지 열기';
    main.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent('https://kimgh6233-stack.github.io/kiosk/dongchimi/');
  }
  sheetEl.hidden = false;
  downloadSheetShown = true;
  const close = () => {
    sheetEl.hidden = true;
    try { sessionStorage.setItem('dongchimi.dlClosed', '1'); } catch { /* 무시 */ }
  };
  const closeBtn = $('#download-close');
  if (closeBtn) closeBtn.addEventListener('click', (e) => { if (e.isTrusted) close(); });
  const copyBtn = $('#download-copy');
  if (copyBtn) copyBtn.addEventListener('click', async (e) => {
    if (!e.isTrusted) return;
    try { await navigator.clipboard.writeText('https://kimgh6233-stack.github.io/kiosk/dongchimi/'); copyBtn.textContent = '복사했어요. Safari 주소창에 붙여 넣어 주세요'; }
    catch { copyBtn.textContent = '복사가 안 돼요. 다운로드 페이지 버튼을 눌러 주세요'; }
  });
  return true;
}
// v155: 기본 폴더·앱 아이콘을 누르면 루나가 그 앱을 열어 준다(사진이 없을 때만 보인다).
document.querySelectorAll('#default-home [data-default-app]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const name = btn.getAttribute('data-default-app');
    if (name === '폴더') { say('폴더예요. 홈 화면 사진을 넣으면 진짜 폴더 속 앱까지 맞춰 드릴게요.', { ms: 3600, speak: false }); return; }
    if (name === '동치미') { say('동치미예요. 저를 두 번 누르면 듣기 시작해요.', { ms: 3200, speak: false }); return; }
    handle(name + ' 열어줘');
  });
});

startPet();
setTimeout(showHintBubble, 900);   // 머리 옆 안내 말풍선
if (!setupDownloadSheet()) setupOnboarding();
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
setListenState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요');   // 앱을 열 때는 마이크가 꺼진 상태로 시작한다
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
// v144: 홈 화면 앱을 열어 둔 채 새 버전이 올라와도 옛 화면이 계속 보이지 않게,
// 마이크를 건드리지 않는 가벼운 확인을 주기적으로 한다. 새 버전이 있을 때만 갈아탄다.
let lastLightUpdateCheckAt = Date.now();
async function lightUpdateCheck() {
  if (document.hidden || window.__dongchimiUpdatePending || updateChecking > 0) return;
  if (Date.now() - lastLightUpdateCheckAt < 20000) return;
  lastLightUpdateCheckAt = Date.now();
  try {
    const html = await (await fetch('index.html?t=' + Date.now(), { cache: 'no-store' })).text();
    const m = html.match(/app\.js\?v=(\d+)/);
    if (m && MY_VER && Number(m[1]) > Number(MY_VER)) checkUpdate();
  } catch { /* 인터넷 없으면 다음 확인 때 다시 본다 */ }
}
setInterval(lightUpdateCheck, 45000);
addEventListener('pageshow', lightUpdateCheck);
addEventListener('focus', lightUpdateCheck);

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
  const l2 = line("② 말 알아듣기: '안녕 루나야'라고 말해 주세요…");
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
    const a = playProducedLine(LUNA_VOICE_LINES.greeting, seq);
    const to = setTimeout(() => { clearInterval(bail); l3.textContent = '③ 목소리: 시작 안 됨 ✗ (무음 모드면 안 들려요)'; resolve(); }, 6000);
    const bail = setInterval(() => { if (!diagAlive()) { clearInterval(bail); clearTimeout(to); stopProducedVoice(); resolve(); } }, 200);
    a.onended = () => { clearTimeout(to); clearInterval(bail); l3.textContent = '③ 목소리: 제작된 루나 목소리 말하기 끝남 — 소리가 안 들렸으면 무음 스위치·볼륨 확인'; resolve(); };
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
      const reg = await navigator.serviceWorker.register('sw.js?v=165', { updateViaCache: 'none' });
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

// 고유번호는 몸에 숨겨 둔다. 1분이 지나도 말풍선·음성으로 알리지 않는다.
// 음성 "발바닥 보여 줘"라고 할 때만 왼쪽 발바닥을 보여 준다. 금융·결제·비밀번호 폴더·숨김·설정 중에는 실행하지 않는다.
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
    soleBadge.textContent = '000001';   // v165: 말로 알려 주는 루나 고유번호와 발바닥 표시를 맞춘다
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
    // 1분 넘게 터치가 없을 때만 아래쪽으로 내려가 하품하며 쉰다. 고유번호는 알리지 않는다.
    const a = autonomousArea();   // v144: 하품하러 내려갈 때도 폴더 아래 빈 띠 안에서만
    const tx = clamp(st.x, a.minX, a.maxX), ty = a.maxY;
    const show = () => { if (Date.now() - lastTouchAt >= 60000) { setFace('sad', 1800); say('하암…', { ms: 2200, speak: false }); } };
    if (Math.hypot(tx - st.x, ty - st.y) < 24) show();
    else walkToGround(tx, ty).then(show);
  }, 5000);
})();
