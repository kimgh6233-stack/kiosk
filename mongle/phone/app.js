// 동치미 폰 버전: 화면 안에서 돌아다니고, 말을 알아듣고, 앱을 열어 줌
import { isWake, isSensitiveText, callName, wakeForms, wakeCallForms, wakeBareForms, wakeRegexSource, stripWakePrefix, CHARACTERS, assignCharacter, nextCharacter, parseLocal, isNegatedCommand, formatWorldClock, formatCalendar, appUrl, appFallback, searchUrl, kakaoShortcutUrl, APP_NAMES, normName, aliasesOf, urlForName, fallbackForName, snapName, findApp, parseMemory, busStopFor, busStationUrl, busRouteUrl, busStopMapUrl, subwayUrl, TRANSIT_STATION, SUBWAY_DIRECTIONS, BLOCK_STABLE_MS, isSensitiveName, filterBlocks, createBlockTracker, planBlockPath, reachableBlockIds, chooseBubbleSpot, faceForAction, jumpEase, jumpLift, jumpSquash, landSquash, approachSpeed, restDuration, chooseAliveKind, PLACE_STAY_MS, stayKinds, planTravel, featureEnabled, formatCalcResult, formatDateTime, playResult, formatDday, pickResult, daysUntilNextWeekday, weekdayOffsetDays, DEVICE_FRAMES, deviceFrameRect, deviceSafeArea, resolveViewImage } from './commands.js?v=122';
import { FACE_3D } from './faces3d.js?v=122';

// 공통 대파 AI 모델: 루나와 은리는 같은 움직임·표정·자율 행동을 쓰고,
// 이름(은리)·등급(은결)·고유번호(000003)·목소리만 개성으로 다르다.
const VER = '122';            // 표정 그림·코드 캐시를 한꺼번에 새로 받게 하는 버전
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

// 루나 디자인 은리 그림(8방향+표정)을 바로 붙인다. 옛 후드 코드 그림은 쓰지 않는다.
const FACES = ['idle', 'listen', 'think', 'happy', 'sad', 'surprised'];
const VIEWS_EARLY = ['front', 'front_left_45', 'sideLeft', 'back_left_45', 'back', 'back_right_45', 'sideRight', 'front_right_45'];
FACES.concat(VIEWS_EARLY).forEach((f) => { if (FACE_3D[f]) { const im = new Image(); im.src = FACE_3D[f]; if (im.decode) im.decode().catch(() => {}); } });   // 방향·표정 그림을 미리 풀어 둬야 돌 때 끊기지 않는다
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
  if (brokenKey) brokenFaceKeys.add(brokenKey);
  if (brokenKey && brokenKey !== 'idle' && !brokenFaceKeys.has('idle')) { applyPetImage(); return; }
  faceImgFailed = true; faceImgActive = false;   // 기본 그림까지 깨지면 빈 몸으로 두지 않고 안내만 남긴다
};
faceImgActive = true;
flip.classList.remove('left');   // 방향 그림과 거울 뒤집기를 겹치지 않는다
hop.appendChild(faceImg);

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
  // API 키는 오래 남기지 않는다: 예전 저장본은 지우고, 이번 화면에서만 잠깐 보관한다.
  get key() { safeRemove('mongle.key'); try { return sessionStorage.getItem('mongle.key') || ''; } catch { return ''; } },
  set key(v) { safeRemove('mongle.key'); try { v ? sessionStorage.setItem('mongle.key', v) : sessionStorage.removeItem('mongle.key'); } catch { /* 보관 실패 시 키 없이 동작 */ } },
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
  faceImg.style.display = '';
}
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
  try { if (document.hidden || sensitiveFolderOpen() || overlayOpen() || hearing() || st.busy || pending || picking || learning || scrollDodge.active) return; } catch { return; }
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
const EUNRI_VOICE_LINES = {"speak": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoxNlo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpiYzJhMDkxYS1hYWMzLTQ5MzItOTU2OC0yYjM1Y2NjM2IwNjA8L2RjOmlkZW50aWZpZXI+Cjx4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Om3dOTwEj0cQOnuLjIyMiqTYrWxl2yY+t9YF360uMv/zpMT8RGQ53ArWWOSNbAZPNjkBIDypms206fMUhOQyawSlsfwp5oWkDahjdH7yfI7cxbirDBVKmDiAhE2ivpFOJqzRsF+OsAOhkq6ViL8ZSJLiysKtL6qoU+j+VZOVCyp10LKAKSS4UxzHVJeLCQ5dpogyWqT48jlVPkURgi5NMVFBfA5gVQsSqRRlNZyj0niih6ks/Q2b1aidHVP2JXTp1ZfKVWMiHRsxbSxGZdHUeouLA5QVa8VrUzMTShqKVXaiDJ8yddiUTFEjsp+ktUhcnemEvoalAq7Z/IsvJyoTMxORdhxLlxhMQrwKocTlpijsSijWrYnpeXzc5K1dM26DCIcK8OJytGRKEyXvF2T0fs0F6rVKqawVauidKreE8f/zpMT9R+Q5eAB+HgDMqntG4SYYxdh/R6yK5PIVfm6IayR5k85VazRccPxujhOmZQtMnZoqubYrKToT0qzER0W0WFLSsj9wSxwj1BDQUQUguZiLcjWuGNWOo1bScaKAxaCUt///lScWVeo07OzsztcLRJGmlHoLzc9OzmJhLOmQs9eB24cl8st2L9+zasz0Va8jygiSmVOzRzoFl0prXc8M9dx/95XbE9GZVM0E3NyiNw4/bUEkjIkA6KtAMsiAq5mrjP7NT8PP7DUMu01lgShqdyfip2KNs7sSjsxT18N4Z2ZVXnaWtVuV6meG99s352XOSwJYFbLKHXfKLS2mq61vW8N4dx/H/7jq7qtVrY9nHWSFEIECljtpG5RK5RH4Cf/zpMTwQUQ5CAx5sTDCbi3ZsrcHLfJ+qXlqMw1EYKguIRNMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zpMQAAAADSAAAAABMQU1FMy4xMDBVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "listen": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyMFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpmMjkxNTdlMi04ZmVhLTRiMjQtYjljOS02ZDc2YTAyMTliODA8L2RjOmlkZW50aWZpZXI+Cjx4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Mgg8hDTeQxXH62EqTpyk6Iaokk1nadB9nbGQh+t0UNop0odUuhiKwoU8hqvO4sLM4LTdtrOhBLuZ7IzuL9VIlDELVbixQX0RvPxdq2H0QWZvHi5VUpPlKTrLJBb0MiBegwRiR09KQocbJSc4GJQRKyLTWgjeAmUQlV1YAMEjss9phaZCUoyXZBJQhBV+ulnLGmLImtoIQCZI1bDNRPSMkUB1SJsAQbBEEQNcNIUj6GFTZVQkTUhCXEsiE4PgSRHV4ocVKBohgs2oFjVIk2bQ5TUVmv/zpMR1OPw5+ArKTVyvGpuREKjcpX5bFYVKNksFYXkU3bGVwalGSbMfeWinGNTQ1ckUpVK4xuJCeaKsxVRbSpKhgRCqPlcanGsizBEVDMKnmxRpE5ZaNayXYGUSvDi0Trp2qjktafjaajJu5WzXOJNpEpIicmR3NNIxppXUlyZJIjGi2ax6UMLahMCM2sqlOllhIc5xFdeCcrgy2zWIX4ymZ8iRJQ1JYfVhVJ/KGSN06yGktVu9RQNEsuiAV/VQquCx+VdEMjsorBYESgqoZXW0tzwckU+1la7hKVacpAbE79xcqZdOnoSUviaJT6ZVNmxBHWvNCUDY4NnUqm5Ji+SUJQlRzMBKUvS0u05JJ7vNLtqzxdPjnmTExcMo0wJDt//zpMSkOrwxlAp6WWWy6ytKykyuySRJcXRy9K5mWcZTg1PceHFAjq0hmK12WXSEIvTACRPClM9Ol4Dx88tKxaZi/Lkkm0eZo9W3+VSbCYunJNYeFExBTUWqqqqauttWm1IlByQywq7++a1zWLxHxJHohHZ4/F/WrWzLW4tJQpE8mGx6dQ01pqGnzNjErF4zRPc8tabeZo93umRVKax+l6Xpu5uf1l9f2MuYBN4+FGsszC3Q6XlgR5p3BChbQkw0iFmIlotvmmqRntqvk6il5niXpvW9VtXGmZDSfExKkviFppyixq4/3q8yiLaTIzjnUD95HmviFBhQ6XiRnsGkeaM9bocTWLxHayZQkofw2CdoxzgQ4EOBI1yQ4EdxVylXLf/zpMTFNhwpLARgn8GMby9JYEOWSWSWBHivm6HEnihNNUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "help": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyM1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpjNjQ4N2ZhOC05NDdkLTRlMzctOGJjYS0xZDE1YjFlNTg5MjY8L2RjOmlkZW50aWZpZXI+Cjx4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ZhK1hzMnjqRzNCiITHuyUPk+iwqN2Jil3E/RbRcQTrIuTzLgSUnTMnS0Q9dhAl0S9ZNRqS6dPVBqh6uE8xw1bIpjuVR/G8DeJ0tsgLEIySFW2XJkubY6XSDPFDWwmAcRvoWgIxLhZjzQ5Gs0I7WcrFOtVPByR5kGCsnQ7X4zre3p7qV8zO4z5hYkKJVdOvW9PKuihisSHsVquAUkZEKZgaaaIYs6YWIDmwGMMtHgAVBshBBsFBFOSAMtQwRJNczg8wgkxQAxoIygkDHh4mKlAMKTWLyo4hcMJEwoENeKMuqMlNA1hrxnKpgYhiw4qKDADkOk8Z4N8f/zpMReRiQ6EADT01QZXrpxcoTUxGk0vVS+YYkbMSDAjVamq+rP3qicD+Y1S9FdL4Qo/3yGo9UT2gJ0/JHK1I1T2LkY5zlhQ0uJ/MYtqEnLIZTaoSZDinZZKQ9Q6RWKa7lF/lIqYT6zSRpEVMAMUXJANTLsxdBiNzbPBZpYVGwzEylA1qSPF/Cg4qKjkCQNVEscEyFAjjSFVpWMm0Jh5yaRE2hmKUmwsTF1G0ORqJYNCFAFpoVr1Jq3ejCBtC5C6XnGk0RXoSXKGGAU5TGhPbcaxGQTelNYNOl0gCUZYCDydScxZYw0DnyAUs7hHYoIQjRUM8IskyWlnbWMaeGKP9FZ9gpgqDS5lEoBTGHSMZI21lq63N5q7qYyXXdTO9M1Yf/zpMRYORwx9BDLDV1211bS63sXfNrNEotbkI5AeTqfWurXWVrs7w9AeXjyOqETnjonfa0LszONWmZrRcuMjI5itMyy7W2remtVvYuXWtrvLnWlz0Ji7WZqtWrXYDJctdq6yYmJiwtJJZYXfi5KZYklrU9fuajWyaixyT45pxJL1VVRpEiRIz/PmZltwGRNAISRI55o7Zk1GFUJpaFdM451Y/gNa8u2NkjzRmVDi+l2MI704zwG1FHaZxnHenGeJduXK82P4keI7UJpE9JCZhzhAWgeYBlxfdpKLLj7J0coR2vRLq5VcSR6HohnC9iFMXS4kX0vm5tOye+tmYKX7++q4kjyXDtZdo5HoaRPKhmeK3XmWmm6f0zMzMzMzP2Zgv/zpMSGN3Q5SCx5mUT9LxiVh6E84XrG4ENIkX98zPzPf3urjkvF5OxemwQsUjdedXGI5CkaR4Mzx9y+Qw5s1symSobDdL5uXv39Z0yJI9EIrnC9y7kfdl6RumQ4ioVD2YK4vyGBTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "notHeard": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDoyN1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDozNDY2ZDgyYS1iYWNmLTRlMWUtODEwYS05YmZlYmRmODE5Nzc8L2RjOmlkZW50aWZpZXI+Cjx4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", "sole": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozMVo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDpjZTUzMzNhNC1kMjYyLTRhMWItYjU0Ni1lZDBjN2IwZmMyNTE8L2RjOmlkZW50aWZpZXI+Cjx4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Di9tEhK2e22rss0ItzMq0Mck7AYlogzg5PmNzQlxQ6BGdPioNSAdUdiniRwsH3FU4uOicPxXFS17GnUMmg2QtvZtxKloyO0SCfbSWRKdPx9Aqi7HEscTR2IokDuf3Yq3Q5gJKYjnx6Ya4ct1tKNCjMhOJaWtXipVfUxYVH0Cx+OBeYxsV6qlfT4Vkf/zpMTvQsw5/ADb2Rg31kK30y8WLvbXR9XK+zF921MOqGbPuraNuQwMKkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqA1qvrngoMt6CEjUTPIacxGkpZhnTCVLYklUl2bNl2zg1MRCppL+Pmy1DJhDHn5lVelPStGzxyittarZTCUZGRlGyt3F0JienJitXHS7zkkiCTYMhdaPr9ZctW9KYySxPJj6xdJqa62I5cuYntWYgmLNlz29bYHa1WraoRsEpXEVM+Yu5tFrB99Js1ZEfIWGr/SQkqyajYARKtmkLPizIQk1waVJfiJYuCJK6pPIUX1WDSqTyIVPVYRJkq2KkqgWDU4kIJGqauMt9qwamqhctGmrZ/iFSaf/zpMTWOnw58FTDExz/FaZCKWris2KTNilcljiopFIZLSRA5hDixIknJOThGEXFOuBbjqURMQcohp1F1ENFxLiyooL4HMQlgQ5yUqGltRrFIrmI5lExIcSoXJwninRkfQusnROvQchGjkcQbASPwaqGwRA6TYTGIyVYSl4Ig2EoSlYCQCnpy7piwjHERYlMTpgUSuZoT7cxPlTWRPIchyqJCClFyOqM3HU5dSmjHYU6ywocViTxbUJVrxDo1rQpFdG8KNuCnU8hzMpTRQleNJVQo6dVOsXP0tpzKJDlFPBi+ErYk6GthpHUuycqJXOWn0OKfx1MpvEKLcPUZTeco9J1M0GRyblFeRWuPYWWkaEX40VDNvqYbwuSFUTzMxIcrv/zpMT/R4Q5cAB7H0yNIzG8XKGrU6ywk8W5wOZVLktqNYk8SpQvXuL0fQ0NTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zpMQAALAEAADgAAA7Rt0xBTUUzLjEwMFVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "here": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozNFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo2Y2U0NWRhZS01MGU2LTRhNmQtYTIxNi1mNjRlMzcxYjRhYWI8L2RjOmlkZW50aWZpZXI+Cjx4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ciPWVU9hQYUKWmcS4lbm5+6cnr5han8ea7xbRpCghoPoKEI+Pwx0qqq1bm5vgR4sauHmiIoWQDo4RFE1VUlH2iSNkhxGZlYV0u04jzFIUHCGMHcQcyEusxtZkk3mjtUnUSkdxVF/QhbdT0vSsjGqE2WETYGCBuCiELJIbaNZnuN//F5mZOopdMbI7i229Ym6XGbRVcX0uxhHenFe8hrpEnskkyvLtSJ9UI5DVywM7v/zpMTxQnw4/AB5n+AOStYmuBSNKyNKEk6FdEWGkSsyEe4R4keLTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "ok": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDozN1o8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo1YWIwYjNiYi03MWZiLTQyOTctYjEyMS1iNjM3MDZlYmQ2M2Y8L2RjOmlkZW50aWZpZXI+Cjx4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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/zpMQAAGAEAAB4AAATFMQU1FMy4xMDCqqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==", "greeting": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0MVo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo2MWRhYTMzZS1mNTNhLTQwOGItYThjZC1mZTA5MjU4MDJlZWI8L2RjOmlkZW50aWZpZXI+Cjx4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DUJVw4nhOeOYnjl24SkUchGPoTkkiUTkNS9i4eRFuSQajqck2KbMiSi+jy06E8nHyVxee+IKiB9atYVV89BUoE7arUxaKpkhiSiEo7UCVGlcMiUJT61aIKpaVQIiKiJUY5KH3TpeiEJeemTbCrCUWmxBPmWFQ4jqwTny6WTpUcrVrrNrF0RXD76EphVhKJ0KlKCJa9KiPhxWKmoG4o1qYQhGVFVEdGT1SsgiDd2pyel5BBqeMRxDkbHKgtEkqnglKxBRLrkltSdGTcR0ZE5qOzJ60//zpMT4Qsw5yCzDGNzjiWTk9Ko6sLjK9IDJd5yDVQZPKsH6qDqZjmWtK4vwcIYJCVDQ/h6ltOuYMEK2ilQmAzX38Qlcni3LadjKVQ0RJBUqrlK3qlifj5ENaIbLXWBCMwanANlXCEOy5ODUmxCEpmWeOicuCYmu3CUfToyfPSqDUmsLl2pidVKDU1tCIJZaWra8PQGg5UgJBUHB3JgHkM9TAkIIAoDRJJpyTaFV+AyEIynJSpUvzI5THMjm1lUoR1XsDOqVKaMSdWrlDS+lhYp20bpCRvJaKwsuk8opz+QrsTesq7A3lYdRbleoVKaJooS1qHT1dKJXPi/Iahq8dSeJ0ZUNlXJbTRVPixjlPhQnKwGkSoNUJkzq2MiUJUpOUf/zpMT/R/w5VAJ7H3Cwpxgj1GVDbFFBbFE3ochzNd6uls0WUYRJnzkX0TUsNIVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zpMQAAJAEAADQAAA3MJMQU1FMy4xMDBVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "search": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0NFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDo5Y2EwZjJkYy01YTczLTQ3Y2YtOWJjMS00NmI3OTMyODFlYTE8L2RjOmlkZW50aWZpZXI+Cjx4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", "timer": "data:audio/mpeg;base64,SUQzBAAAAAAIKVRYWFgAAAAWAAADY29tbWVudABBSSBHZW5lcmF0ZWQAUFJJVgAAB1wAAFhNUAA8P3hwYWNrZXQgYmVnaW49JycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pgo8eDp4bXBtZXRhIHhtbG5zOng9J2Fkb2JlOm5zOm1ldGEvJz4KPHJkZjpSREYgeG1sbnM6cmRmPSdodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjJz4KPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycgeG1sbnM6SXB0YzR4bXBFeHQ9J2h0dHA6Ly9pcHRjLm9yZy9zdGQvSXB0YzR4bXBFeHQvMjAwOC0wMi0yOS8nIHhtbG5zOmRjPSdodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLycgeG1sbnM6eG1wPSdodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvJyB4bWxuczp4bXBNTT0naHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyc+CjxJcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT5odHRwOi8vY3YuaXB0Yy5vcmcvbmV3c2NvZGVzL2RpZ2l0YWxzb3VyY2V0eXBlL3RyYWluZWRBbGdvcml0aG1pY01lZGlhPC9JcHRjNHhtcEV4dDpEaWdpdGFsU291cmNlVHlwZT4KPGRjOnB1Ymxpc2hlcj48cmRmOkJhZz48cmRmOmxpPk1ldGE8L3JkZjpsaT48L3JkZjpCYWc+PC9kYzpwdWJsaXNoZXI+CjxJcHRjNHhtcEV4dDpBSVN5c3RlbVVzZWQ+TXVzZTwvSXB0YzR4bXBFeHQ6QUlTeXN0ZW1Vc2VkPgo8SXB0YzR4bXBFeHQ6QUlTeXN0ZW1WZXJzaW9uVXNlZD4xPC9JcHRjNHhtcEV4dDpBSVN5c3RlbVZlcnNpb25Vc2VkPgo8eG1wOkNyZWF0ZURhdGU+MjAyNi0xMi0xN1QxMDo1NDo0OFo8L3htcDpDcmVhdGVEYXRlPgo8ZGM6aWRlbnRpZmllcj51cm46dXVpZDoyZTI4MDYwNy05Y2Y1LTQzMmQtYTViNS1mMTljMGZjNTcxMjE8L2RjOmlkZW50aWZpZXI+Cjx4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"};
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
  if (/^알겠어요[.!]?$/.test(t) || /^네, 알겠어요/.test(t)) return EUNRI_VOICE_LINES.ok;
  if (/안녕.*은리|안녕하세요, 은리|반가워요|좋은 아침|좋은 저녁/.test(t)) return EUNRI_VOICE_LINES.greeting;
  if (/무엇을 검색할까요|검색해 드릴까요|찾아볼게요/.test(t)) return EUNRI_VOICE_LINES.search;
  if (/몇 분 뒤에 알려 드릴까요|타이머를 맞췄어요|알려 드릴게요/.test(t) && /타이머|분 뒤/.test(t)) return EUNRI_VOICE_LINES.timer;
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
      const stride = spec.stride * (fast ? [1.07, 1.10, 1.16][spec === GAIT_PACES[2] ? 2 : spec === GAIT_PACES[1] ? 1 : 0] : 1);   // 빠른 모드: 보폭↑
      const hopDur = spec.hopDur * (fast ? [0.93, 0.90, 0.80][spec === GAIT_PACES[2] ? 2 : spec === GAIT_PACES[1] ? 1 : 0] : 1);   // 빠른 모드: 박자↑(뛰기 가장 빠르게)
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
  // '무엇을 도와드릴까요?' 알약도 말풍선에 가려지지 않게 보호 구역에 넣는다(v123).
  if (guidePill && getComputedStyle(guidePill).display !== 'none') {
    const gp = guidePill.getBoundingClientRect();
    if (gp.height > 0) add(gp.left - 4, gp.top - 6, gp.width + 8, gp.height + 12);
  }
  bubbleProtCache = { key, at: now, rects };
  return rects;
}
function placeBubble() {
  const r = stageRect();
  const { w: bw, h: bh } = bubbleSize();
  // 무대 좌표로 환산한 화면 한계 (사진 없는 모드에서는 무대가 머리글 아래에서 시작한다)
  // 상단 빠른 기능 버튼(#quick-actions)은 말풍선보다 위에 있으므로, 그 아래를 말풍선의 위 한계로 삼아
  // 말풍선이 버튼 뒤로 가려지지 않게 한다(v123).
  let quickBottom = 0;
  const qa = document.getElementById('quick-actions');
  if (qa && getComputedStyle(qa).display !== 'none') {
    const qb = qa.getBoundingClientRect();
    if (qb.height > 0) quickBottom = qb.bottom + 8;
  }
  const topLimit = Math.max(6, Math.max(safeTop() + 6, quickBottom) - r.top);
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
  // iOS 첫 소리는 손가락 터치 안에서 준비한다. 기기 기계음은 쓰지 않으므로
  // 제작 목소리 파일만 미리 풀어 두고, 소리는 두 번 터치 대답 때 낸다.
  if (primed) return;
  if (document.hidden || micSuspended || !micWindowFocused || window.__dongchimiUpdatePending || window.__dongchimiUpdateChecking || updateHold || updateChecking > 0) return;
  try { if (sensitiveFolderOpen()) return; } catch { /* 초기화 전이면 그대로 진행 */ }
  primed = true;
  try { const a = new Audio(EUNRI_VOICE_LINES.speak); a.preload = 'auto'; a.load(); } catch { /* 준비 실패해도 대답 때 다시 시도한다 */ }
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
        quiz: ['퀴즈예요. 세상에서 제일 빠른 토끼는 누구일까요? 저, 은리예요. 깡충깡충 빨라서요.', '퀴즈예요. 귀가 두 개고 청록 망토를 입은 친구는 누구일까요? 저, 은리예요!', '퀴즈예요. 버스 5627을 타면 어느 역으로 갈까요? 구로디지털단지역이에요.'],
        idiom: ['사자성어 퀴즈예요. "일석이조"는 무슨 뜻일까요? 한 가지 일로 두 가지 이익을 얻는다는 뜻이에요!', '사자성어 퀴즈예요. "유비무환"은 무슨 뜻일까요? 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어 퀴즈예요. "동고동락"은 무슨 뜻일까요? 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        proverb: ['속담 퀴즈예요. "티끌 모아" 다음은 뭘까요? 태산이에요. 작은 것도 모이면 커져요!', '속담 퀴즈예요. "가는 말이 고와야" 다음은 뭘까요? 오는 말이 곱다예요!', '속담 퀴즈예요. "백지장도 맞들면" 다음은 뭘까요? 낫다예요. 같이 하면 가벼워요!'],
        riddle: ['수수께끼예요. 먹을수록 배가 부르지 않는 것은 뭘까요? 나이예요!', '수수께끼예요. 밤에만 눈을 뜨는 것은 뭘까요? 별이에요!', '수수께끼예요. 손이 없어도 문을 여는 것은 뭘까요? 바람이에요!'],
        story: ['옛날에 작은 은리가 있었어요. 매일 한 걸음씩 걸어 큰 산을 넘었답니다. 오늘도 한 걸음이면 충분해요.', '동치미 마을에 국물이 출렁이는 밤이 있었어요. 은리는 무 조각 배를 타고 별을 세며 잠들었답니다.', '귀 긴 친구가 버스 정류장에서 친구를 기다렸어요. 버스가 오자 둘은 나란히 앉아 창밖을 구경했답니다.'],
        song: ['랄랄라, 은리 은리, 오늘도 폴짝폴짝♪ 제가 만든 짧은 노래예요.', '동치미 국물 출렁출렁, 은리 망토 살랑살랑♪ 흥얼거려 봤어요.'],
        wordchain: ['끝말잇기 해요! 제가 먼저 할게요. 은리! 다음은 기로 시작하는 말이에요. 두 번 눌러 말해 주세요.', '끝말잇기 해요! 동치미! 다음은 미로 시작하는 말이에요.'],
        numbergame: ['숫자 맞히기 해요. 1부터 10까지 중 하나를 마음속으로 정했어요. 두 번 눌러 숫자를 말해 보세요. 정답은 7이었어요!', '숫자 맞히기 해요. 1부터 10까지 중 하나예요. 정답은 3이었어요!'],
        poem: ['제가 지은 짧은 시예요.\n은리 망토 살랑살랑, 오늘도 폴짝 한 걸음.\n작은 걸음이 모이면 내일도 반짝반짝.', '제가 지은 짧은 시예요.\n동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요.'],
        proverb_line: ['속담이에요. 티끌 모아 태산. 작은 것도 모이면 커져요!', '속담이에요. 가는 말이 고와야 오는 말이 곱다예요!'],
        idiom_line: ['사자성어예요. 유비무환. 미리 준비해 두면 걱정이 없다는 뜻이에요!', '사자성어예요. 동고동락. 괴로움도 즐거움도 함께한다는 뜻이에요!'],
        tongue: ['혀 꼬이는 말이에요. 간장 공장 공장장은 간 공장장이고, 된장 공장 공장장은 된 공장장이에요. 천천히 따라 해 보세요!', '발음 연습이에요. 내가 그린 기린 그림은 잘 그린 기린 그림이고, 네가 그린 기린 그림은 못 그린 기린 그림이에요!'],
        menu: ['오늘은 따뜻한 국밥 어때요? 든든하게 한 끼 챙겨 드세요.', '김밥 한 줄 어때요? 가볍고 맛있어요.', '비빔밥 어때요? 채소도 챙기고 배도 불러요.', '된장찌개에 밥 한 공기 어때요? 속이 편안해요.'],
        color: ['오늘의 색은 은리 빨강이에요. 재미로 골라 봤어요!', '오늘의 색은 동치미 국물처럼 맑은 하늘색이에요. 재미로 골라 봤어요!', '오늘의 색은 새싹 초록이에요. 재미로 골라 봤어요!'],
        antonym: ['반대말 퀴즈예요. "크다"의 반대말은 뭘까요? 정답은 작다예요!', '반대말 퀴즈예요. "빠르다"의 반대말은 뭘까요? 정답은 느리다예요!', '반대말 퀴즈예요. "밝다"의 반대말은 뭘까요? 정답은 어둡다예요!'],
        animal: ['동물 소리 흉내예요. 멍멍! 강아지예요. 다음은 야옹, 고양이예요!', '동물 소리 흉내예요. 짹짹! 참새예요. 다음은 개굴개굴, 개구리예요!', '동물 소리 흉내예요. 음메! 소예요. 다음은 꿀꿀, 돼지예요!'],
        suggest: ['좋아요! 천천히, 무리하지 않는 만큼만 해요. 제가 옆에서 응원할게요.', '좋은 생각이에요. 잠깐 쉬어 가는 것도 좋아요.'],
        snack: ['간식은 귤 한 개 어때요? 상큼하고 가벼워요.', '따뜻한 차 한 잔에 작은 과자 어때요?', '바나나 하나 어때요? 든든하고 달아요.'],
        lullaby: ['자장자장, 은리 망토 살랑살랑♪ 제가 만든 짧은 흥얼거림이에요. 천천히 쉬어 가요.', '동치미 국물 출렁이는 밤, 별 하나 세고 잠들어요♪ 제가 지은 자장가예요.'],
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
      say(reply || '은리예요', { ms: Math.max(3500, (reply || '').length * 160) });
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
  // 기본 크기는 W·H(98×120, 루나 비율)가 정하고, 폴더·앱 보관함에서도 같은 크기를 유지한다.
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
// 자주 쓰는 기능은 말하거나 길게 찾지 않고 한 번 눌러 바로 쓴다.
document.querySelectorAll('#quick-actions [data-quick]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    primeSpeech();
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
      const reg = await navigator.serviceWorker.register('sw.js?v=120', { updateViaCache: 'none' });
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
    // 1분 넘게 터치가 없을 때만 아래쪽으로 내려가 하품하며 쉰다. 고유번호는 알리지 않는다.
    const a = area();
    const tx = clamp(st.x, a.minX, a.maxX), ty = a.maxY;
    const show = () => { if (Date.now() - lastTouchAt >= 60000) { setFace('sad', 1800); say('하암…', { ms: 2200, speak: false }); } };
    if (Math.hypot(tx - st.x, ty - st.y) < 24) show();
    else walkToGround(tx, ty).then(show);
  }, 5000);
})();
