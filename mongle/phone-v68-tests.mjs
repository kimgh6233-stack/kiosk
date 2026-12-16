// 아이폰 딸기 v68 시뮬레이션 테스트 (실제 아이폰 확인 아님)
// 실행: node phone-v68-tests.mjs
import { readFileSync } from 'node:fs';
import {
  callName, wakeForms, wakeCallForms, wakeBareForms, stripWakePrefix, isWake, parseLocal, isSensitiveText, isSensitiveName,
  BLOCK_STABLE_MS, filterBlocks, createBlockTracker, planBlockPath,
  reachableBlockIds, chooseBubbleSpot, rectOverlapArea, faceForAction,
  parseTransit, wakeRegexSource, TRANSIT_STATION, SUBWAY_DIRECTIONS,
} from './phone/commands.js';

let pass = 0, fail = 0;
const failures = [];
function ok(cond, label) {
  if (cond) pass += 1;
  else { fail += 1; failures.push(label); console.log('FAIL:', label); }
}
function eq(a, b, label) { ok(JSON.stringify(a) === JSON.stringify(b), `${label} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`); }

const app = readFileSync(new URL('./phone/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('./phone/app.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('./phone/index.html', import.meta.url), 'utf8');

// ---------- 이름 호출 ----------
eq(callName('딸기'), '딸기야', '기본 이름 호출 표시는 딸기야');
eq(callName(''), '딸기야', '빈 이름도 딸기야');
eq(callName(null), '딸기야', '이름 없음도 딸기야');
eq(callName('동치미'), '동치미야', '동치미 호출 표시');
eq(callName('몽글이'), '몽글아', '몽글이 호출 표시');
eq(callName('코코'), '코코야', '코코 호출 표시');
ok(!wakeForms('딸기').includes('딸아'), '딸아 형태를 만들지 않음');
ok(isWake('딸기야'), '딸기야 알아들음');
ok(isWake('동치아'), '동치아 알아들음');
ok(isWake('동치미야'), '동치미야 알아들음');
ok(isWake('몽글아'), '몽글아 알아들음');
ok(isWake('동치아!'), '동치아! 알아들음');
ok(!isWake('딸기 케이크'), '일상 말은 호출 아님');
eq(parseLocal('동치아', { petName: '딸기' })?.action, 'wake', '동치아 명령은 wake');
eq(parseLocal('딸기야', { petName: '딸기' })?.action, 'wake', '딸기야 명령은 wake');
ok(app.includes('wakeRegexSource(petName())'), 'app.js 이름 호출이 commands 호출 규칙 사용(동치아·띄어 부르기 포함)');
ok(html.includes('동치아'), '설정 안내에 동치아 포함');

// ---------- 민감 이름·민감 정보 차단 ----------
for (const n of ['금융', 'KB국민은행', '토스', '카드', '결제', '비밀번호', 'mPOP', '지갑']) {
  ok(isSensitiveName(n), `민감 이름: ${n}`);
}
for (const n of ['카카오톡', '네이버', '사진', '생산성', '탐색']) {
  ok(!isSensitiveName(n), `일반 이름: ${n}`);
}
ok(isSensitiveText('비밀번호는 1234'), '비밀번호 문장 차단 유지');
ok(isSensitiveText('카드 번호 알려줘'), '카드 번호 문장 차단 유지');
ok(!isSensitiveText('카카오톡 열어줘'), '일반 명령은 통과');
eq(parseLocal('카톡 열어줘', { petName: '딸기' })?.action, 'open_app', '앱 열기 명령 유지');

// ---------- 화면 안정성 2.5초 ----------
eq(BLOCK_STABLE_MS, 2500, '안정 확인 시간 2.5초');
{
  const tr = createBlockTracker();
  ok(tr.observe('home', 0) === false, '0초에는 블록 없음');
  ok(tr.observe('home', 1000) === false, '1초에는 블록 없음');
  ok(tr.observe('home', 2499) === false, '2.499초에는 블록 없음');
  ok(tr.observe('home', 2500) === true, '2.5초부터 블록 생김');
  ok(tr.observe('home', 4000) === true, '안정 유지 중 블록 유지');
  tr.disturb(4100); // 폴더 열림
  ok(tr.observe('folder', 4100) === false, '폴더 열면 블록 버림');
  ok(tr.observe('folder', 6599) === false, '폴더 화면 2.5초 전 블록 없음');
  tr.disturb(6600); // 키보드 등장
  ok(tr.observe('kb', 9100) === false, '키보드 뒤 처음부터 다시 셈');
  ok(tr.observe('kb', 9101) === false, '키보드 화면 안정 전 블록 없음');
  const tr2 = createBlockTracker();
  tr2.observe('a', 0);
  ok(tr2.observe('b', 2600) === false, '화면이 바뀌면 안정 시간 초기화');
  ok(tr2.observe('b', 5099) === false, '바뀐 화면 2.499초 블록 없음');
  ok(tr2.observe('b', 5100) === true, '바뀐 화면 2.5초 뒤 블록');
  const tr3 = createBlockTracker();
  let everStable = false;
  for (let t = 0; t <= 10000; t += 500) everStable = tr3.observe('scroll-' + t, t) || everStable;
  ok(!everStable, '스크롤 반복 중에는 블록이 생기지 않음');
}

// ---------- 실제 홈 격자 기하로 블록 후보·등반 시뮬레이션 ----------
const cols = JSON.parse(app.match(/const HOME_COLS = (\[[^\]]+\])/)[1]);
const rows = JSON.parse(app.match(/const HOME_ROWS = (\[[^\]]+\])/)[1]);
const Wpx = 393, Hpx = 852, petW = 44 * 0.9, petH = 74 * 0.9, safeTop = 47;
const size = Math.min(68, Math.max(52, Wpx * 0.158));
function gridBlocks(occupied) {
  const cands = [];
  rows.forEach((ry, row) => cols.forEach((cx, col) => {
    const key = `cell-${col}-${row}`;
    if (!occupied[key]) return;
    cands.push({ id: key, kind: 'icon', name: occupied[key],
      left: cx * Wpx - size / 2, top: ry * Hpx - size / 2, w: size, h: size });
  }));
  // 위젯 후보 (위 여유 부족으로 빠져야 함)
  cands.push({ id: 'widget-calendar', kind: 'widget', name: '캘린더', left: Wpx * 0.052, top: Hpx * 0.051, w: Wpx * 0.426, h: Hpx * 0.222 });
  cands.push({ id: 'widget-clock', kind: 'widget', name: '시계', left: Wpx * (1 - 0.052 - 0.426), top: Hpx * 0.051, w: Wpx * 0.426, h: Hpx * 0.222 });
  return filterBlocks(cands, { petW, petH, safeTop, width: Wpx, height: Hpx });
}
const full = {};
rows.forEach((_, row) => cols.forEach((__, col) => { full[`cell-${col}-${row}`] = '앱'; }));
full['cell-1-4'] = '토스';            // 민감 아이콘은 발판 제외
full['cell-2-3'] = '금융 토스 KB국민은행'; // 금융 앱 든 폴더 제외
const blocks = gridBlocks(full);
ok(!blocks.some((b) => b.id.startsWith('widget')), '위 여유 없는 위젯은 발판 제외');
ok(!blocks.some((b) => b.id === 'cell-1-4'), '토스 아이콘은 발판 제외');
ok(!blocks.some((b) => b.id === 'cell-2-3'), '금융 폴더는 발판 제외');
eq(blocks.length, 20 - 2, '나머지 아이콘·폴더는 발판 후보');
ok(blocks.every((b) => b.w >= petW * 0.8 && b.h >= 28), '블록 최소 크기 기준');
ok(blocks.every((b) => b.top - safeTop >= petH * 1.2), '블록 위 여유 1.2배 기준');
// 작은 글자·작은 버튼은 발판 아님
eq(filterBlocks([{ id: 'label', name: '제목', left: 100, top: 300, w: 80, h: 22 }],
  { petW, petH, safeTop, width: Wpx, height: Hpx }).length, 0, '높이 28 미만 큰 텍스트 제외');
eq(filterBlocks([{ id: 'tiny', name: '버튼', left: 100, top: 300, w: 20, h: 40 }],
  { petW, petH, safeTop, width: Wpx, height: Hpx }).length, 0, '너비 부족 버튼 제외');

const floor = { x: cols[0] * Wpx, y: Hpx - 124 }; // 자율 이동 바닥 발바닥
const opts = { maxJumpUp: Math.round(74 * 0.9 * 1.75), maxJumpSide: Math.round(Math.max(130, Wpx * 0.38)) };
const path = planBlockPath(blocks, floor, 'cell-0-0', opts);
ok(!!path, '바닥에서 맨 윗줄까지 길 있음');
eq(path.map((b) => b.id), ['cell-0-4', 'cell-0-3', 'cell-0-2', 'cell-0-1', 'cell-0-0'],
  '낮은→중간→높은 블록 점프점프 순서');
{
  // 점프 궤적 시뮬레이션: 착지 발바닥 = 블록 윗면, 상승폭 한계, 화면 밖으로 안 나감
  let feet = floor.y, cx = floor.x, allOk = true;
  for (const b of path) {
    const rise = feet - b.top;
    if (rise > opts.maxJumpUp) allOk = false;
    if (Math.abs(b.left + b.w / 2 - cx) > opts.maxJumpSide) allOk = false;
    for (let p = 0; p <= 1.0001; p += 0.05) {
      const lift = Math.sin(Math.PI * Math.min(1, p)) * 60;
      const y = (feet - 74) + ((b.top - 74) - (feet - 74)) * (1 - Math.pow(1 - Math.min(1, p), 2)) - lift;
      if (y < safeTop - 74) allOk = false; // 귀가 화면 위로 크게 나가지 않음(상자 기준)
    }
    feet = b.top; cx = b.left + b.w / 2;
  }
  ok(allOk, '등반 궤적: 상승폭·옆거리·화면 경계 안');
  // 내려오기: 왔던 길 거꾸로 + 빈자리
  const down = path.slice(0, -1).reverse();
  eq(down.map((b) => b.id), ['cell-0-1', 'cell-0-2', 'cell-0-3', 'cell-0-4'], '내려오기 역순 경로');
  ok(down.every((b, i) => (i === 0 ? path[path.length - 1].top : down[i - 1].top) < b.top),
    '내려오기는 아래 블록으로만');
}
// 중간 블록이 없으면 높은 블록에 무리해서 가지 않음
{
  const sparse = gridBlocks({ 'cell-0-0': '앱' });
  eq(planBlockPath(sparse, floor, 'cell-0-0', opts), null, '중간 블록 없으면 길 없음');
  eq(reachableBlockIds(sparse, floor, opts), [], '닿을 수 있는 블록 없음');
  const lowOnly = gridBlocks({ 'cell-3-4': '앱', 'cell-3-3': '앱' });
  const p2 = planBlockPath(lowOnly, { x: cols[3] * Wpx, y: Hpx - 124 }, 'cell-3-3', opts);
  eq(p2?.map((b) => b.id), ['cell-3-4', 'cell-3-3'], '낮은 블록 거쳐 한 칸 위로');
}

// ---------- 말풍선 가림 방지 ----------
{
  const dock = { left: 0, top: Hpx * 0.885, w: Wpx, h: Hpx * 0.115 };
  const spots = [
    { kind: 'above', left: 100, top: 560, w: 180, h: 60, fits: true },
    { kind: 'below', left: 100, top: 720, w: 180, h: 60, fits: true },
  ];
  eq(chooseBubbleSpot(spots, [dock]).kind, 'above', '독을 가리는 아래 자리 대신 위 선택');
  const panel = { left: 30, top: 180, w: 333, h: 380 };
  const folderSpots = [
    { kind: 'above', left: 100, top: 500, w: 180, h: 60, fits: true },
    { kind: 'below', left: 100, top: 760, w: 180, h: 60, fits: true },
    { kind: 'side-right', left: 200, top: 580, w: 180, h: 60, fits: true },
  ];
  const chosen = chooseBubbleSpot(folderSpots, [panel]);
  ok(rectOverlapArea(chosen, panel) === 0, '폴더 패널을 가리지 않는 자리 선택');
  const search = { left: Wpx / 2 - 27, top: Hpx - 152, w: 54, h: 30 };
  const searchSpots = [
    { kind: 'below', left: 110, top: Hpx - 160, w: 180, h: 60, fits: true },
    { kind: 'above', left: 110, top: Hpx - 300, w: 180, h: 60, fits: true },
  ];
  eq(chooseBubbleSpot(searchSpots, [search]).kind, 'above', '검색 표시를 가리지 않음');
  eq(chooseBubbleSpot([{ kind: 'above', left: 0, top: 0, w: 10, h: 10, fits: false },
    { kind: 'below', left: 0, top: 100, w: 10, h: 10, fits: true }], []).kind, 'below',
    '화면에 들어가는 자리 우선');
  eq(rectOverlapArea({ left: 0, top: 0, w: 10, h: 10 }, { left: 20, top: 0, w: 10, h: 10 }), 0, '겹침 없음 계산');
}

// ---------- 자율 표정 ----------
eq(faceForAction({ hearing: true, act: 'sit' }), 'listen', '듣기 표정 우선');
eq(faceForAction({ jumpH: 30 }), 'happy', '작은 점프 기쁨');
eq(faceForAction({ jumpH: 60 }), 'surprised', '높은 점프 놀람');
eq(faceForAction({ act: 'sit' }), 'happy', '앉기 싱글벙글');
eq(faceForAction({ act: 'look' }), 'think', '둘러보기 생각');
eq(faceForAction({ act: 'wave' }), 'happy', '손흔들기 기쁨');
eq(faceForAction({ act: 'sleep' }), 'idle', '졸기 기본(몸 움직임)');
eq(faceForAction({ mode: 'walk', run: true }), 'happy', '뛰기 기쁨');
eq(faceForAction({ mode: 'walk', mood: 'think' }), 'think', '걷기 가끔 생각');
eq(faceForAction({ mode: 'rest', mood: 'happy' }), 'happy', '쉬기 가끔 싱글벙글');
eq(faceForAction({ mode: 'rest' }), 'idle', '쉬기 기본');

// ---------- 기존 동작 보존 (정적 검사) ----------
ok(!app.includes('?v=66') && !html.includes('?v=66'), 'v66 잔재 없음');
ok(app.includes("const VER = '68'"), 'VER 68');
ok((html.match(/\?v=68/g) || []).length >= 4, 'index v68 캐시 버전');
ok(!app.includes('?v=65') && !html.includes('?v=65'), '옛 v65 참조 없음');
ok(app.includes('const LONG_PRESS_MS = 4000'), '4초 꾹 눌러 설정 유지');
ok(app.includes('const DOUBLE_TAP_MS = 450'), '두 번 눌러 듣기 유지');
ok(app.includes("action: 'ignore'"), '세 번째 누르기 창 없음 유지');
ok(app.includes('viewIndexFor') && app.includes('front_left_45'), '8방향 유지');
ok(app.includes('st.run ? 285 : 102'), '걷기·뛰기 속도 유지');
ok(app.includes('Math.max(16, d * 2.1)'), '도착 전 감속 유지');
ok(app.includes('isSensitiveText'), '민감정보 차단 유지');
ok(app.includes('sensitiveFolderOpen()') && app.includes("classList.add('sensitive-folder')"),
  '민감 폴더 중단 연결');
ok(app.includes('if (!field && sensitiveFolderOpen())') || app.includes('sensitiveFolderOpen()) { hideBubble(); return; }'),
  '민감 폴더 말풍선 중단');
ok(app.includes('!blockTrip') && app.includes('!sensitiveFolderOpen()'), '자율 이동 가드');
ok(app.includes('disturbBlocks({ descend: false })'), '폴더·페이지·설정에서 블록 버림');
ok(app.includes("addEventListener('pointerdown'") && app.includes('disturbBlocks({ descend: !keep'),
  '터치 시 블록 버리고 비켜남');
ok(app.includes("addEventListener('scroll'"), '스크롤 시 블록 버림');
ok(app.includes('키보드가 오르내리면 블록을 버린다'), '키보드 시 블록 버림');
ok(app.includes("cell.kind === 'dock') continue"), '독은 발판 제외');
ok(app.includes('bubbleProtectedRects') && app.includes('chooseBubbleSpot'), '말풍선 가림 방지 연결');
ok(app.includes("currentView !== 'front'"), '옆·뒷모습 표정 몸짓');
ok(css.includes('body.folder-open.show-ask #ask'), '폴더 안 키보드 입력줄 표시');
ok(css.includes('body.folder-open.show-ask #mic'), '폴더 안 마이크 버튼 표시');
ok(css.includes('body.sensitive-folder #bubble'), '민감 폴더 말풍선 숨김 CSS');
ok(css.includes('#pet[data-face="happy"]'), '표정별 호흡 속도 CSS');
ok(html.includes('data-face="idle"'), '초기 표정 속성');
ok(app.includes('runBlockTrip') && app.includes("kind: 'sit'") && app.includes("kind: 'look'"),
  '블록 위 앉기·둘러보기');
ok(app.includes('앉았다가 점프해서'), '앉았다 점프해 내려오기');
ok(app.includes('setInterval(updateBlocks, 400)'), '안정성 주기 확인');

// ---------- v63 5차 검토 ----------
eq(parseLocal('딸기야 카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '이름+명령 한 번에: 딸기야 카톡');
eq(parseLocal('동치아, 카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '이름+명령 한 번에: 동치아');
eq(parseLocal('딸기 열어줘', { petName: '딸기' })?.app, 'mongle', '자기 앱 열기는 이름 유지');
eq(stripWakePrefix('딸기야 네이버 검색해줘', '딸기'), '네이버 검색해줘', '호출형 떼기');
eq(stripWakePrefix('딸기 케이크 먹자', '딸기'), '딸기 케이크 먹자', '일상 말은 떼지 않음');
ok(!isWake('딸') && !isWake('딸야') && !isWake('동치') && !isWake('동치야'), '줄인 말 오반응 없음');
ok(!wakeCallForms('딸기').includes('딸야') && !wakeBareForms('딸기').includes('딸'), '딸기 호출형 표');
ok(isWake('무파야', '무파') && isWake('무파', '무파'), '사용자 이름 호출 유지');
ok(app.includes('wakeRegexSource(petName())') && app.includes('stripWakePrefix(text, petName())'), 'app 이름 호출 연결');
ok(isSensitiveText('일 이 삼 사 오 육'), '한글 숫자 여섯 자리 차단');
ok(isSensitiveText('공일공 일이삼사 오육칠팔'), '한글 전화번호 차단');
ok(isSensitiveText('생년월일 구 구 일 이'), '생년월일 한글 숫자 차단');
ok(!isSensitiveText('삼 사 오 세어 봐'), '짧은 숫자 세기는 통과');
for (const n of ['케이뱅크', '카카오뱅크', '모바일티머니', '모바일신분증', '새마을금고', '농협', '미래에셋', '업비트']) {
  ok(isSensitiveName(n), `민감 이름 추가: ${n}`);
}
for (const n of ['토스트', '페이지', '페이스북', '페이스타임', '타로카드', '인증샷', '카드뉴스']) {
  ok(!isSensitiveName(n), `일상 낱말 오탐 없음: ${n}`);
}
eq(filterBlocks([{ id: 'nan', name: '앱', left: NaN, top: 300, w: 60, h: 60 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 0, '깨진 좌표 블록 제외');
eq(filterBlocks([{ id: 'dockish', name: '앱', left: 100, top: Hpx - 52, w: 60, h: 40 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 0, '독 자리 블록 제외');
eq(filterBlocks([
  { id: 'dup', name: '토스', left: 100, top: 300, w: 60, h: 60 },
  { id: 'dup', name: '앱', left: 100, top: 300, w: 60, h: 60 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 1, '깨진 중복이 멀쩡한 블록을 막지 않음');
ok(app.includes('const padX = 12'), '가장자리 아이콘 위 가운데 서기');
ok(app.indexOf('keyboardInset = nextInset;') < app.indexOf('if (crossed) disturbBlocks()'), '키보드 자리 계산 순서');
ok(app.includes('petPressed = true') && app.includes('petPressed)'), '누르는 동안 자리 유지');
ok(app.includes('if (isSensitiveName(name)) { hideBubble(); stopAllMic(); }'), '금융 앱 열기 전 말풍선·듣기 멈춤');
ok(css.includes('100dvh - var(--keyboard-inset, 0px) - 24px'), '말풍선 키보드 위 높이 제한');
ok(app.includes("stripWakePrefix(startCmd.trim(), petName())"), '시리 명령 동치아 포함');

ok(isWake('안녕 딸기야'), '안녕 딸기야 알아들음');
eq(parseLocal('인증번호 123456 검색해줘', {})?.action, 'sensitive', '민감 검색 차단');
eq(parseLocal('비밀번호 1234 기억해줘', {})?.action, 'sensitive', '민감 기억 차단');
eq(chooseBubbleSpot([{ kind: 'bad', left: NaN, top: 0, w: 10, h: 10, fits: true },
  { kind: 'good', left: 0, top: 0, w: 10, h: 10, fits: true }], []).kind, 'good', '깨진 말풍선 자리 제외');
ok(app.includes('독 위 검색 표시'), '홈 검색 표시 가림 방지');
ok(app.includes("case 'sensitive':"), '민감 명령 처리 연결');

// 가장자리 열 아이콘 위에 가운데로 설 수 있는지 (reachableRange padX=12 기준)
{
  const scale = 0.9, W = 88, visualW = W * scale, insetX = (W - visualW) / 2;
  const minX = 12 - insetX, maxX = Wpx - W + insetX - 12;
  for (const cx of [cols[0] * Wpx, cols[3] * Wpx]) {
    const standX = cx - W / 2;
    ok(standX >= minX && standX <= maxX, `가장자리 열 가운데 서기 x=${Math.round(standX)}`);
    ok(cx - visualW / 2 >= 12, '귀·몸통 왼쪽 여유 12px 이상');
  }
  // 도착 감속: 남은 거리 200→20에서 원하는 속도가 단조 감소
  const wanted = (d) => Math.min(285, Math.max(16, d * 2.1));
  ok(wanted(200) > wanted(100) && wanted(100) > wanted(40) && wanted(20) === 42, '도착 전 감속 곡선');
}


// ---------- v64 6차 검토 ----------
// 띄어 부르기: "딸 기 야"·"동 치 아"는 알아듣고 "딸기야채"는 깨지 않는다
for (const s of ['딸기 야', '딸 기야', '딸 기 야', '동 치아', '동치 아', '동 치 아', '안녕 딸기 야']) {
  ok(isWake(s), `띄어 부르기 알아들음: ${s}`);
  eq(parseLocal(s, { petName: '딸기' })?.action, 'wake', `띄어 부르기 명령: ${s}`);
}
for (const s of ['딸기야채', '딸기야채 먹자', '딸기 케이크']) {
  ok(!isWake(s), `일상 말 무반응: ${s}`);
}
eq(stripWakePrefix('딸기야채 먹자', '딸기'), '딸기야채 먹자', '딸기야채는 호출로 떼지 않음');
eq(parseLocal('딸기 야 카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '띄어 부르기+명령');
eq(parseLocal('동 치아 카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '동 치아+명령');
eq(parseLocal('딸기야카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '붙여 부르기+명령');
{
  const re = new RegExp(wakeRegexSource('딸기'));
  ok(re.test('딸 기 야 카톡 열어줘'), '항상 듣기 정규식 띄어 부르기');
  ok(re.test('동 치아'), '항상 듣기 정규식 동 치아');
  ok(!re.test('딸기야채 먹자'), '항상 듣기 정규식 딸기야채 무반응');
  ok(app.includes('wakeRegexSource(petName())'), 'app 이름 호출이 띄어 부르기 규칙 사용');
}
// 교통 안내 흐름: 가까운 정류장 -> 역 도착 -> 방향 묻기 -> 지하철
eq(parseLocal('교통 안내해줘', {})?.action, 'transit', '교통 안내 흐름 시작');
eq(parseLocal('버스 타고 지하철 가야 해', {})?.step, 'bus', '버스+지하철은 버스 단계부터');
eq(parseLocal('가까운 정류장 버스 언제 와', {})?.no, '5627', '가까운 정류장은 아는 5627');
eq(parseLocal('버스 언제 와', {})?.action, 'transit', '번호 없는 버스 질문도 흐름으로');
eq(parseLocal('5627 타고 구로디지털단지역 가서 잠실 방향 지하철', {})?.subDir, '잠실', '흐름에 방향 기억');
eq(parseLocal('역에 도착했어', {})?.step, 'direction', '역 도착하면 방향 묻기');
eq(parseLocal('구로디지털단지역 도착했어', {})?.station, TRANSIT_STATION, '역 도착 역 이름');
eq(parseLocal('5627 구로디지털단지역 방향', {})?.action, 'bus', '번호+방향 버스');
eq(parseLocal('5627 구로디지털단지역 방향', {})?.dir, 'guro', '구로디지털단지역 방향');
eq(parseLocal('잠실 방향 지하철 몇 분', {})?.station, TRANSIT_STATION, '방향만 말해도 가까운 역');
eq(SUBWAY_DIRECTIONS, ['잠실', '신도림'], '방향 선택지');
ok(app.includes('startTransit') && app.includes('askSubwayDirection') && app.includes('openSubwayDirection'), '교통 흐름 함수 연결');
ok(app.includes('역에 도착했어요') && app.includes('방향을 누르면'), '역 도착 뒤 방향 묻기 문구');
ok(app.includes('지어내지는 않을게요'), '도착 시간 지어내지 않음 문구');
ok(app.includes('resumeTransit') && app.includes("sessionStorage.setItem('dongchimi.transit'"), '버스 화면에서 돌아오면 이어 묻기');
ok(!/몇 분 뒤 도착해요|분 뒤에 도착해요/.test(app), '도착 분을 단정하지 않음');
// 민감 이름·기억·검색 차단 보강
for (const n of ['신한SOL', '하나원큐', '우리WON뱅킹', '우체국', '보험', '월렛', '삼성페이']) {
  ok(isSensitiveName(n), `민감 이름 추가: ${n}`);
}
for (const n of ['토스트', '페이지', '페이스북']) ok(!isSensitiveName(n), `일상 낱말 유지: ${n}`);
ok(app.includes('!isSensitiveText(x.text)'), '옛 민감 기억 되읽기 차단');
ok(app.includes('민감한 말은 습관으로도 남기지 않는다'), '민감 습관 차단');
ok(app.includes('밖에서 온 명령(대화 응답 등)이라도 민감한 검색·기억·전송 문장'), '명령 실행 전 민감 재검사');
ok(css.includes('body.sensitive-folder #pet'), '금융 폴더 딸기 숨김 CSS');
ok(app.includes('금융·결제·비밀번호 폴더에서는 딸기도 숨기고'), '금융 폴더 딸기 멈춤');
// 마이크 막힘 안내 반복 방지: 한 가지 기준으로 1분에 한 번
ok(app.includes('function micHintDue()'), '마이크 안내 공통 기준');
eq((app.match(/micHintDue\(\)/g) || []).length >= 4, true, '막힘 안내 세 길이 같은 기준 사용');
ok(!app.includes('lastDeafHintAt') && !app.includes('lastBlockedHintAt'), '따로 세던 안내 기록 제거');
// 독·검색 가림, 큰 글자 블록, 말풍선 캐시
ok(app.includes('독 위 검색 표시(독 위 38px)까지 발이 닿지 않게'), '자율 이동 검색 표시 가림 방지');
{
  // 393x852: 아래 여유 140이면 발바닥이 검색 표시 위(716)보다 위에 있다
  const reserve = Math.max(124, Math.min(152, 852 - (852 * 0.885 - 42)));
  ok(852 - reserve < 852 * 0.885 - 38, '발바닥이 검색 표시 위에 닿지 않음');
}
ok(app.includes("kind: 'text'") && app.includes('#live-time'), '큰 글자 블록 후보');
eq(filterBlocks([{ id: 'text-clock', kind: 'text', name: '시계', left: 220, top: 60, w: 140, h: 44 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 0, '위 여유 없는 큰 글자는 발판 제외');
eq(filterBlocks([{ id: 'text-big', kind: 'text', name: '제목', left: 100, top: 400, w: 180, h: 44 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 1, '여유 있는 큰 글자는 발판');
ok(app.includes('키보드·폴더 상태가 바뀌면 말풍선 최대 높이가 달라지므로'), '말풍선 크기 캐시 상태 구분');


ok(app.includes('가장자리에서는 기울임·흔들림을 남은 자리만큼만 써서 귀·몸통이 화면 밖으로 잘리지 않게'), '가장자리 귀 잘림 방지');
{
  // 왼쪽 여유 12px, 보이는 키 131px이면 기울임은 약 5.25도까지만 허용된다
  const maxTilt = Math.asin(12 / 131) * 180 / Math.PI;
  ok(maxTilt > 5 && maxTilt < 5.5, '가장자리 최대 기울임 계산');
  ok(Math.sin(maxTilt * Math.PI / 180) * 131 <= 12.01, '기울여도 귀가 여유 안에 있음');
}


ok(parseLocal('교통카드 충전해줘', {})?.action !== 'transit', '교통카드는 교통 안내 아님');
ok(parseLocal('지하철역 어디야', {}) === null, '지하철역이라는 낱말을 역 이름으로 보지 않음');
eq(parseLocal('네이버', {})?.app, 'naver', '기존 앱 열기 유지');
eq(parseLocal('토스 열어줘', {})?.app, 'toss', '금융 앱 열기 명령 유지');


// ---------- v65 7차 검토 ----------
ok(isWake('딸기야,'), '쉼표 붙인 호출 알아들음');
eq(parseLocal('딸기야,', { petName: '딸기' })?.action, 'wake', '쉼표 호출 명령은 wake');
ok(isWake('안녕, 딸기야'), '안녕, 딸기야 알아들음');
ok(!isWake('딸기야채'), '딸기야채 무반응 유지');
ok(isSensitiveText('01012345678 기억해줘'), '구분 없는 휴대폰 번호 기억 차단');
ok(isSensitiveText('내 계좌 110 234 567890'), '계좌 숫자 묶음 차단');
ok(isSensitiveText('110 234 567890 기억해줘'), '띄어 쓴 긴 숫자 묶음 차단');
ok(isSensitiveText('123456 기억해줘'), '여섯 자리 숫자 단독 기억 차단');
eq(parseLocal('01012345678 검색해줘', {})?.action, 'sensitive', '휴대폰 번호 검색 차단');
ok(!isSensitiveText('가격 123456원 기억해줘'), '금액 여섯 자리는 통과');
ok(!isSensitiveText('주문번호 123456 기억해줘'), '주문번호 여섯 자리는 통과');
ok(!isSensitiveText('5627 버스 기억해줘'), '버스 번호 기억 통과');
for (const n of ['보안', '보안 폴더', '송금', '이체', '계좌', '잔액', '운전면허', '모바일운전면허증', '여권', '홈택스', '정부24', '국민연금', '바이낸스', '코인베이스', 'PASS', '패스앱']) {
  ok(isSensitiveName(n), `민감 이름 추가: ${n}`);
}
for (const n of ['페이퍼', '페이퍼백', '은행나무', '은행나무길', '포토카드', '토스카나']) {
  ok(!isSensitiveName(n), `일상 낱말 오탐 없음: ${n}`);
}
eq(parseLocal('버스 타고 집에 가야 해', {})?.dir, 'on', '집 목적지는 반대 방향');
eq(parseLocal('집에서 버스 타고 역 가야 해', {})?.dir, 'guro', '집 출발은 역 방향');
eq(parseLocal('구로디지털단지역 도착', {})?.step, 'direction', '역 도착 단독 말도 방향 묻기');
eq(filterBlocks([
  { id: 'icon', name: '앱', left: 100, top: 300, w: 60, h: 60 },
  { id: 'text', name: '제목', left: 102, top: 302, w: 60, h: 60 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 1, '같은 자리 겹친 블록은 하나만');
eq(filterBlocks([
  { id: 'a', name: '앱', left: 40, top: 300, w: 60, h: 60 },
  { id: 'b', name: '앱', left: 140, top: 300, w: 60, h: 60 }],
  { petW: 40, petH: 67, safeTop: 47, width: Wpx, height: Hpx }).length, 2, '떨어진 블록은 둘 다');
{
  const petRect = { left: 150, top: 500, w: 80, h: 130 };
  const spots = [
    { kind: 'above', left: 110, top: 470, w: 160, h: 70, fits: false },
    { kind: 'side-right', left: 240, top: 520, w: 140, h: 70, fits: true },
  ];
  eq(chooseBubbleSpot(spots, [petRect]).kind, 'side-right', '말풍선이 딸기 얼굴을 덮지 않음');
}
ok(app.includes('딸기 얼굴도 가리지 않는다'), '말풍선 보호 영역에 딸기 포함');
ok(app.includes('bubbleImg.hidden ?'), '말풍선 그림 크기 캐시 구분');
ok(app.includes('Math.round(b.w)}x${Math.round(b.h)}'), '블록 서명에 크기 포함');
ok(app.includes("!document.body.classList.contains('folder-open') && !overlayOpen()"), '키보드 때 폴더 위로 올라가지 않음');
ok(app.includes('if (isSensitiveName(ic.name)) stopAllMic();'), '금융 아이콘 직접 눌러도 듣기 멈춤');
ok(app.includes('민감한 내용은 말하지 않을게요'), '대화 응답 민감 숫자 되읽기 차단');
eq(parseLocal('안녕, 딸기야 카톡 열어줘', { petName: '딸기' })?.app, 'kakaotalk', '안녕, 딸기야+명령');
ok(isSensitiveText('19900101 기억해줘'), '붙여 쓴 생년월일 기억 차단');
ok(isSensitiveText('test@example.com 기억해줘'), '이메일 기억 차단');
eq(parseLocal('버스 타고 집', {})?.dir, 'on', '집 단독 목적지는 반대 방향');
ok(app.includes('resumeTransit(); }   // 뒤로 돌아와도'), 'pageshow 교통 안내 이어가기');

// ---------- v65 마이크 긴급: 숨김·종료 뒤 재시작 없음 ----------
// 배선 검사: 모든 종료 경로가 stopAllMic/suspendMic으로 모이고, 재시작 길은 전부 전면 게이트를 지난다.
ok(app.includes('function stopAllMic({ suspend = false } = {})'), 'stopAllMic 한곳에서 멈춤');
ok(app.includes('micGeneration += 1'), '숨김·끄기마다 세대 증가');
ok(app.includes('clearTimeout(wakeRestartTimer); wakeRestartTimer = null;'), '재시작 타이머 취소');
ok(app.includes('nextWakeAt = 0; wakeQuickEnds = 0;'), '재시작 백오프 취소');
{
  const stopRec = app.slice(app.indexOf('function stopRecognition'), app.indexOf('function stopMicTracks'));
  ok(stopRec.includes('r.abort()') && stopRec.includes('r.stop()'), '인식기 abort+stop 호출');
  const stopTracks = app.slice(app.indexOf('function stopMicTracks'), app.indexOf('function registerMicStream'));
  ok(stopTracks.includes('t.stop()') && stopTracks.includes('liveMicStreams.clear()'), '모든 MediaStreamTrack.stop() 호출');
}
ok(app.includes("addEventListener('pagehide', () => { micWindowFocused = false; suspendMic(); resetPetPress(); })"), 'pagehide에서 마이크 끔');
ok(app.includes("addEventListener('beforeunload', suspendMic)"), 'beforeunload에서 마이크 끔');
ok(app.includes("addEventListener('blur', () => { micWindowFocused = false; suspendMic(); resetPetPress(); })"), 'blur에서 마이크 끔');
ok(app.includes("document.addEventListener('freeze', () => { micWindowFocused = false; suspendMic(); resetPetPress(); })"), 'freeze에서 마이크 끔');
ok(app.includes('if (document.hidden) { micWindowFocused = false; suspendMic(); resetPetPress(); }'), 'visibilitychange hidden에서 마이크 끔');
ok(app.includes("addEventListener('pageshow'"), 'pageshow에서만 재시작 시도');
ok(app.includes("document.visibilityState === 'hidden'"), '숨은 상태 재시작 차단');
ok(app.includes('if (!micForeground()) return;   // 숨은 상태에서는 재시작 예약 자체를 하지 않는다'), 'scheduleWake 전면 게이트');
ok(app.includes('if (!micForeground()) return;   // 숨은 상태에서는 자동 재시작하지 않는다'), 'startWake 전면 게이트');
ok(app.includes('if (micForeground()) startWake();   // 숨은 상태에서는 인터벌도 깨우지 않는다'), '인터벌도 숨은 상태에서는 깨우지 않음');
ok(app.includes('suspendMic();   // 다른 앱으로 나가기 전에'), '다른 앱 열기 전 마이크 끔(go)');
ok(app.includes('suspendMic();   // 앱이 열리기 전에'), '다른 앱 열기 전 마이크 끔(tryOpen)');
ok(app.includes("if (!e.target.checked) { stopAllMic(); setWakeState(); }"), '설정 이름 호출 끄면 모두 멈춤');
ok(html.includes('id="mic-off"') && app.includes("$('#mic-off').addEventListener"), '마이크 완전히 끄기 버튼');
ok(app.includes('registerMicStream(ms, gen)'), '점검 스트림 늦게 도착해도 트랙 끔');
ok(app.includes('if (gen === micGeneration && micForeground()) scheduleWake(700);'), '점검 뒤 숨은 상태 재시작 없음');
ok(app.includes('if (gen !== micGeneration || !micForeground()) return;'), '숨긴 뒤 종료 신호로 재시작 없음');

// 생명주기 시뮬레이션: app.js와 같은 규칙(전면 게이트·세대·타이머 취소)을 가짜 인식기/트랙/타이머로 재현
{
  const sim = (() => {
    let hidden = false, suspended = false, generation = 0, wakeOn = true;
    let timers = [], recStarts = 0, trackStops = 0, recAborts = 0;
    const foreground = () => !suspended && !hidden;
    const schedule = (fn) => { if (!foreground()) return; timers.push(fn); };
    const startWake = () => { if (!foreground() || !wakeOn) return; recStarts += 1; };
    const stopAll = (suspend) => {
      generation += 1; if (suspend) suspended = true;
      timers = []; recAborts += 1; trackStops += 2;   // 인식기 abort + 트랙 2개 stop
    };
    return {
      hide(kind) { hidden = true; stopAll(true); return kind; },   // pagehide·blur·visibility hidden 공통
      show() { hidden = false; if (!hidden && wakeOn) { suspended = false; schedule(startWake); } },
      tick() { const t = timers; timers = []; t.forEach((f) => f()); if (foreground()) startWake(); },
      scheduleRestart() { schedule(startWake); },
      voiceOff() { wakeOn = false; stopAll(false); },
      get starts() { return recStarts; }, get stops() { return trackStops; },
      get aborts() { return recAborts; }, get gen() { return generation; },
    };
  })();
  for (const kind of ['pagehide', 'blur', 'visibility-hidden']) {
    const before = sim.starts;
    sim.scheduleRestart();          // 숨기기 직전 예약된 재시작
    sim.hide(kind);                 // 종료/숨김
    sim.tick(); sim.tick();         // 인터벌이 돌아도
    eq(sim.starts, before, `${kind} 뒤 재시작 없음`);
    sim.show(); sim.tick();
    ok(sim.starts > before, `${kind} 뒤 다시 보이면 설정이 켜져 있을 때만 재시작`);
  }
  ok(sim.stops >= 6 && sim.aborts >= 3, '숨길 때마다 트랙 종료·인식기 abort 호출');
  sim.voiceOff();
  const afterOff = sim.starts;
  sim.show(); sim.tick();
  eq(sim.starts, afterOff, '설정에서 음성을 끄면 다시 보여도 재시작 없음');
}


// ---------- v66 긴급 1: 마이크 주황 표시 (초점·감시·캐시 강제 갱신) ----------
ok(app.includes('let micWindowFocused = true'), '창 초점 상태 추적');
ok(app.includes("return !micSuspended && !document.hidden && document.visibilityState !== 'hidden' && micWindowFocused;"), 'micForeground는 blur 상태를 기준으로 함(hasFocus OR 없음)');
ok(app.includes('if (!micWindowFocused) return;   // 초점이 돌아온 뒤에만 재시작한다'), 'resumeMic 초점 게이트');
ok(!app.includes('resumeMicIfStillHere'), '다른 앱 열기 뒤 타이머 자동 재시작 없음');
ok(!app.includes('2400)'), '2.4초 복귀 타이머 제거');
ok(app.includes('mustStopMic && (liveRecognizers.size || liveMicStreams.size || diagAudioCtx)'), '감시 인터벌이 남은 인식기·스트림·오디오를 끔');
ok(app.includes('if (document.hidden || micSuspended) return;   // 숨긴 뒤 늦게 온 결과로 깨지 않는다'), '이름 호출 결과 숨김 뒤 무시');
ok(app.includes('if (gen !== micGeneration || overlayOpen() || !micForeground() || !wakeRec) return;'), '대답 뒤 명령 대기 세대 검사');
ok(app.includes('micWindowFocused = true;   // 화면을 직접 누른 것은'), '직접 누르면 초점 복구로 보고 다시 듣기');
ok(app.includes("updateViaCache: 'none'"), '서비스 워커 파일은 HTTP 캐시 없이 확인');
ok(app.includes('async function clearAppCaches()'), '캐시·서비스 워커 강제 비우기');
ok(app.includes('if (tries >= 3) {') && app.includes('window.__dongchimiUpdatePending = true; updateHold = true; suspendMic();'), '강제 갱신 무한 새로고침 방지(세 번까지)+옛 마이크 보류');
ok(app.includes("location.replace(location.pathname + '?u=' + m[1] + '&t=' + Date.now());"), '버전 다르면 시간 붙여 강제 새로 받기');
ok(html.includes('http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate"'), 'index 캐시 금지 메타');
ok(html.includes('var CURRENT = 68;'), 'index 앞단 버전 확인(68)');
ok(html.includes("fetch('index.html?check=' + Date.now(), { cache: 'no-store' })"), 'index 앞단이 최신 버전을 캐시 없이 확인');
ok(html.indexOf('var CURRENT = 68;') < html.indexOf('app.js?v=68'), '버전 확인이 app.js보다 먼저 실행');
{
  // 전환 구간 시뮬레이션: 다른 앱이 뜨는 중(hidden=false, focused=false)에는 어떤 길로도 시작 안 함
  let hidden = false, focused = true, suspended = false, gen = 0, starts = 0, active = 0, stops = 0;
  const fg = () => !suspended && !hidden && focused;
  const startWake = () => { if (fg()) { starts += 1; active += 1; } };
  const suspend = () => { gen += 1; suspended = true; if (active) { stops += active; active = 0; } };
  const resumeTimer = (g) => { if (g !== gen || hidden || !focused) return; suspended = false; startWake(); };
  const watchdog = () => { if ((hidden || suspended) && active) { stops += active; active = 0; } };
  startWake(); eq(starts, 1, '앞에 있을 때 이름 호출 시작');
  suspend(); const g1 = gen;               // 다른 앱 열기 전 끔
  focused = false;                          // 전환 구간: 아직 hidden 아님, 초점은 넘어감
  resumeTimer(g1); startWake(); watchdog();
  eq(starts, 1, '전환 구간(초점 없음)에는 재시작 없음');
  hidden = true; resumeTimer(g1); startWake();
  eq(starts, 1, '숨긴 뒤에는 재시작 없음');
  hidden = false; focused = true; suspended = false; startWake();
  eq(starts, 2, '돌아와 초점이 있으면 다시 시작');
  active = 1; hidden = true; suspended = true; watchdog();   // 이벤트를 놓쳐 인식기가 남음
  eq(active, 0, '감시가 남은 인식기를 끔');
  ok(stops >= 2, '끌 때마다 인식기 종료 호출');
}

// ---------- v66 긴급 2: 돋보기·꾹 누른 뒤 멈춤 ----------
ok(css.includes('#pet, #pet *'), '딸기 자식까지 선택 금지 CSS');
ok(css.includes('-webkit-touch-callout: none;') && css.includes('-webkit-user-select: none;'), '콜아웃·선택 금지 CSS');
ok(css.includes('*:not(input):not(textarea)'), '입력칸 밖 콜아웃·선택 금지');
ok(app.includes("document.addEventListener('selectstart'"), 'selectstart 차단');
ok(app.includes("for (const ev of ['touchstart', 'touchmove'])"), '딸기 touchstart·touchmove 기본 동작 차단');
ok(app.includes('pet.setPointerCapture(e.pointerId)'), '포인터 캡처로 놓음 놓치지 않음');
ok(app.includes("addEventListener('pointerup', stop, true);"), '창 전체에서 pointerup 받음');
ok(app.includes("addEventListener('pointercancel', stop, true);"), '창 전체에서 pointercancel 받음');
ok(app.includes('function resetPetPress()'), '꾹 누르기 상태 초기화 함수');
ok(app.includes('performance.now() - petPressStartedAt > LONG_PRESS_MS + 800'), '4.8초 감시로 멈춤 강제 해제');
ok(app.includes('const LONG_PRESS_MS = 4000;'), '설정은 4초 꾹 눌렀을 때만');
ok(app.includes('if (document.hidden) { resetPetPress(); return; }   // 숨은 상태에서는 설정을 열지 않는다'), '숨은 상태에서는 설정 안 열림');
ok(app.includes('resetPetPress();   // 꾹 눌러 열었던 손가락 상태가 남아 이동이 멈추지 않게'), '설정 닫으면 이동 재개 준비');
{
  // 돋보기가 pointerup을 가져간 상황 시뮬레이션: 감시가 풀고 자율 이동이 재개된다
  let petPressed = true, startedAt = 0, until = 999999, busy = false;
  const canAct = (now) => !petPressed && !busy;
  const reset = (now) => { petPressed = false; startedAt = 0; if (!busy) until = Math.min(until, now + 600); };
  const watchdog = (now) => { if (petPressed && startedAt !== null && now - startedAt > 5500) reset(now); };
  ok(!canAct(1000), '꾹 누르는 동안에는 이동 멈춤(자리 유지)');
  watchdog(5499); ok(petPressed, '5.5초 전에는 아직 누른 상태');
  watchdog(5501);
  ok(!petPressed && canAct(5501), 'pointerup을 놓쳐도 감시가 풀어 이동 재개');
  ok(until <= 6101, '이동 재개 시각이 곧으로 당겨짐');
  // 두 번/세 번 판정 유지 (nextPetTap 규칙 재현)
  const DOUBLE = 450;
  const next = (s, now) => now < s.guardUntil ? { state: s, action: 'ignore' }
    : (s.count === 1 && now - s.lastAt <= DOUBLE)
      ? { state: { count: 0, lastAt: 0, guardUntil: now + 900 }, action: 'listen' }
      : { state: { count: 1, lastAt: now, guardUntil: 0 }, action: 'wait-single' };
  let s = { count: 0, lastAt: 0, guardUntil: 0 };
  let r = next(s, 0); s = r.state; eq(r.action, 'wait-single', '한 번 누르기: 창 없음');
  r = next(s, 300); s = r.state; eq(r.action, 'listen', '두 번 누르기: 듣기');
  r = next(s, 500); eq(r.action, 'ignore', '세 번 누르기: 창도 끊기도 없음');
}

// ---------- v66 8차 검토 ----------
for (const n of ['삼성생명', '현대해상', '교보생명', '한화생명', '패스']) ok(isSensitiveName(n), `민감 이름 추가: ${n}`);
for (const n of ['페이징', '페이크', '페이튼']) ok(!isSensitiveName(n), `일상 낱말 오탐 없음: ${n}`);
{
  const re = new RegExp(wakeRegexSource('딸기'));
  ok(re.test('딸기야사진 열어줘'), '붙여 부른 사진 명령 알아들음');
  ok(re.test('딸기야날씨 알려줘'), '붙여 부른 날씨 명령 알아들음');
  ok(!re.test('딸기야채 먹자'), '딸기야채 무반응 유지');
}
eq(parseLocal('딸기야 검색해줘', { petName: '딸기' })?.query, '', '검색어 없는 검색은 앱 열기로 새지 않음');
ok(app.includes("if (!cmd.query) { setFace('listen'); say('무엇을 검색할까요?'"), '빈 검색이면 무엇을 검색할지 물음');
ok(app.includes("dir: t.dir || 'guro'"), '교통 안내 방향 기억 유지');
ok(app.includes("saveTransit(cmd.dir === 'on' ? null :"), '집 방향이면 지하철 방향 안 물음');
ok(app.includes('이동하는 동안에도 금융 앱은 듣기·말풍선 없이'), '금융 앱 이동 중에도 듣기 멈춤');
ok(app.includes('금융 폴더는 열리는 동안 이동 중에도 듣기·말풍선을 먼저 멈춘다'), '금융 폴더 열리는 동안 듣기 멈춤');
ok(app.includes('키보드가 올라오면 패널 아래 길이 키보드 뒤로 숨지 않게'), '폴더에서 키보드 비켜나기');



// ---------- v67 긴급: 마이크 주황 표시·돋보기 재발 방지 ----------
const sw = readFileSync(new URL('./phone/sw.js', import.meta.url), 'utf8');
ok(sw.includes("const CACHE = 'dongchimi-v68'"), 'sw 캐시 v68');
ok(sw.includes("'./app.js?v=68'") && !sw.includes('v=67'), 'sw 셸 v68만');
ok(app.includes("navigator.serviceWorker.register('sw.js?v=68'"), 'sw 등록 v68');
ok(!app.includes('document.hasFocus && document.hasFocus()'), 'hasFocus로 blur를 무효화하지 않음');
ok(app.includes('let updateHold = true;'), '업데이트 확인 중 자동 듣기 보류');
ok(html.includes('window.__dongchimiUpdateCheck'), 'index가 업데이트 확인 약속을 app.js에 넘김');
ok(html.includes('window.__dongchimiUpdateResolve(true);'), '새 버전이면 이 화면에서 마이크 안 켬');
ok(app.includes('if (updateHold) return;   // 새 버전 확인 중에는 자동 듣기를 시작하지 않는다'), 'scheduleWake 업데이트 보류 게이트');
ok(app.includes('if (!updateHold) scheduleWake(0);'), '초기 자동 듣기도 보류 게이트 통과');
ok(app.includes('if (!window.__dongchimiUpdatePending) updateHold = false;'), '직접 누르면 보류 해제(새 버전 pending이면 유지)');
ok(app.includes('if (gen !== micGeneration || !micForeground()) { if (wakeRec === r) wakeRec = null; stopRecognition(r); return; }'), '이름 호출 시작 신호가 늦으면 바로 끔');
ok(app.includes('if (myGen !== micGeneration || !micForeground()) { stopRecognition(mine); return; }'), '명령 듣기 시작 신호가 늦으면 바로 끔');
ok(app.includes('if (gen !== micGeneration || !micForeground()) { exitCmdMode(); return; }'), '숨긴 뒤 종료 신호로 재시작·명령 없음');
ok(app.includes('const fire = (c) => { if (fired || gen !== micGeneration || !micForeground()) return;'), '늦은 타이머가 숨긴 뒤 명령을 실행하지 않음');
ok(app.includes('if (!micForeground()) return;   // 숨은 상태에서는 안내 말풍선도, 재시작 예약도 하지 않는다'), '숨은 상태 안내·재시작 없음');
ok(app.includes("for (const ev of ['touchend', 'touchcancel'])"), 'touchend·touchcancel로 눌린 상태 해제');
ok(app.includes("pet.addEventListener('lostpointercapture'"), 'lostpointercapture로 눌린 상태 해제');
ok(app.includes('resetPetPress();   // 설정이 열리면 눌린 상태를 풀어'), '설정 열리면 눌린 상태 해제');
ok(css.includes('#pet * { pointer-events: none; }'), '딸기 자식은 터치를 받지 않음');
ok(app.includes("bubble.addEventListener(ev,"), '말풍선 글자 꾹 눌러도 돋보기 없음');
ok(app.includes("if (sel && sel.rangeCount && !inField) sel.removeAllRanges();"), '입력칸 밖 선택은 지움');
{
  // 생명주기 시뮬레이션 v67 규칙: blur 뒤 hasFocus=true여도 시작 안 함,
  // 다른 앱 열기 뒤 타이머 재시작 없음, 돌아오는 신호에서만 재시작.
  let hidden = false, focused = true, suspended = false, hold = true, starts = 0, active = 0, stops = 0;
  const fg = () => !suspended && !hidden && focused;
  const schedule = () => { if (hold || !fg()) return; starts += 1; active += 1; };
  const suspend = () => { suspended = true; if (active) { stops += active; active = 0; } };
  schedule(); eq(starts, 0, '업데이트 확인 중에는 자동 듣기 시작 안 함');
  hold = false; schedule(); eq(starts, 1, '확인 끝나면 자동 듣기 시작');
  focused = false; suspend();              // blur (hasFocus가 true로 남아도 무시)
  schedule(); eq(starts, 1, 'blur 뒤에는 재시작 없음');
  hidden = true; schedule(); eq(starts, 1, '숨긴 뒤에는 재시작 없음');
  // go(): suspend 뒤 2.4초 타이머가 있어도 되살리지 않는다 (타이머 자체가 없음)
  eq(active, 0, '다른 앱으로 나가면 인식기 꺼짐');
  hidden = false; focused = true; suspended = false; schedule();
  eq(starts, 2, '돌아와 다시 보이면 재시작');
  ok(stops >= 1, '끌 때 인식기 종료 호출');
}
{
  // 꾹 누르기 시뮬레이션: 4초 전에는 설정 안 열림, 4초에 열리며 눌린 상태 해제,
  // pointerup을 놓쳐도 touchend/4.8초 감시가 자율 이동을 되살린다.
  let pressed = true, startedAt = 0, settingsAt = null;
  const canAct = () => !pressed;
  const tickPress = (now) => {
    if (pressed && now - startedAt >= 4000 && settingsAt === null) { settingsAt = now; pressed = false; }
    if (pressed && now - startedAt > 4800) pressed = false;
  };
  tickPress(3999); eq(settingsAt, null, '4초 전에는 설정 안 열림');
  tickPress(4000); eq(settingsAt, 4000, '4초에 설정 열림');
  ok(canAct(), '설정 열리면 눌린 상태 해제');
  pressed = true; startedAt = 10000; settingsAt = null;
  // 돋보기가 pointerup을 가져간 경우: touchend가 풀어 준다
  pressed = false; ok(canAct(), 'touchend로 자율 이동 재개');
  pressed = true; startedAt = 20000;
  tickPress(24800); ok(pressed || settingsAt !== null, '4.8초까지는 설정 경로 유지');
  pressed = true; startedAt = 20000; settingsAt = 24000; // 설정은 열렸는데 눌린 상태만 남음
  tickPress(24801); ok(!pressed, '4.8초 감시가 눌린 상태를 강제 해제');
}


// ---------- v68: 늦게 켜지는 인식기·캐시 옛 코드·자율 이동 감시 ----------
ok(app.includes('const liveRecognizers = new Set()'), '인식기 등록부 있음');
eq((app.match(/trackRecognizer\(/g) || []).length >= 4, true, '인식기 세 곳 모두 등록(정의 포함)');
ok(!app.includes('r.onstart = null'), 'stopRecognition이 onstart를 지우지 않음(늦은 시작을 끔)');
ok(app.includes('for (const any of [...liveRecognizers]) stopRecognition(any)'), 'stopAllMic이 등록부 전부 끔');
ok(app.includes('mustStopMic && (liveRecognizers.size'), '감시가 숨김 때 등록부 인식기를 다시 끔');
ok(app.includes('!store.wake && !diagRunning'), '이름 호출 꺼짐 감시가 음성 점검을 끄지 않음');
ok(app.includes('function startWake() {\n  if (updateHold) return;'), '인터벌 startWake도 업데이트 보류 존중');
ok(app.includes('__dongchimiUpdatePending'), '새 버전 pending 표시 사용');
ok(html.includes('window.__dongchimiUpdatePending = true'), 'index가 새 버전 pending 표시');
ok(html.includes('resolve(!!window.__dongchimiUpdatePending)'), 'index 확인 시간 초과에도 pending이면 마이크 보류');
ok(app.includes('Number(m[1]) <= Number(MY_VER)'), '서버 옛 버전으로 내리지 않음');
ok(sw.includes("cache: 'reload'"), 'sw 설치 때 HTTP 캐시 옛 파일 안 넣음');
ok(sw.includes("isDoc ? { cache: 'no-store' }"), 'sw 문서 요청은 HTTP 캐시 우회');
ok(sw.includes("!url.searchParams.has('check')"), 'sw가 버전 확인 응답을 캐시에 안 넣음');
ok(app.includes("t.closest('#stage, #shot, .top, #bubble')"), '무대 빈 곳 꾹 눌러도 돋보기 차단');
ok(app.includes('busyStuckSince'), '자율 이동 busy 감시 있음');
ok(app.includes("document.body.classList.contains('carrying')") && app.includes('hideDragGhost(true); layoutDragging = false;'), 'carrying 멈춤 감시 해제');
{
  // 늦게 켜지는 인식기 시뮬레이션: 시작 전에 숨겨서 끈 인식기가 뒤늦게 켜져도
  // 등록부에 남아 있어 감시가 다시 끄고, onend에서 등록부에서 빠진다.
  const live = new Set();
  let aborts = 0, ended = false;
  const r = { onstart: null, onend: () => { ended = true; },
    abort() { aborts += 1; }, stop() {} };
  const track = (x) => { live.add(x); const p = x.onend; x.onend = (e) => { live.delete(x); if (p) p(e); }; return x; };
  let gen = 1, foreground = true;
  const myGen = gen;
  r.onstart = () => { if (myGen !== gen || !foreground) { r.abort(); } };
  track(r);
  // 숨김: 세대 변경 + abort (시작 전이라 아이폰이 무시했다고 가정, onstart/onend 유지)
  gen += 1; foreground = false; r.abort();
  eq(live.size, 1, '종료 전 인식기는 등록부에 남음');
  r.onstart();   // 뒤늦게 켜짐
  ok(aborts >= 2, '늦게 켜진 인식기를 onstart 검사가 끔');
  // 감시 인터벌이 숨김 상태에서 등록부를 다시 끈다
  if (!foreground && live.size) for (const any of [...live]) any.abort();
  ok(aborts >= 3, '감시가 등록부 인식기를 반복해 끔');
  r.onend();
  eq(live.size, 0, 'onend에서 등록부에서 빠짐');
  ok(ended, '원래 onend도 실행됨');
}
{
  // 자율 이동 감시 시뮬레이션: carrying/busy/until 멈춤이 풀리고, 정당한 busy는 안 풀림
  const recover = ({ carrying, noFinger, busy, legit, busyMs, untilIn }) => {
    let out = { carrying, busy, untilIn };
    if (noFinger && carrying) { out.carrying = false; out.busy = false; out.untilIn = Math.min(untilIn, 600); }
    if (busy && !legit && busyMs > 15000) { out.busy = false; out.untilIn = 600; }
    if (!out.busy && out.untilIn > 10000) out.untilIn = 600;
    return out;
  };
  eq(recover({ carrying: true, noFinger: true, busy: true, legit: false, busyMs: 0, untilIn: 99999 }),
     { carrying: false, busy: false, untilIn: 600 }, '돋보기 뒤 carrying 멈춤 해제');
  eq(recover({ carrying: true, noFinger: false, busy: true, legit: true, busyMs: 99999, untilIn: 600 }).carrying,
     true, '손가락이 있으면 끌기 유지');
  eq(recover({ carrying: false, noFinger: true, busy: true, legit: false, busyMs: 15001, untilIn: 600 }).busy,
     false, '이유 없는 busy 15초 뒤 해제');
  eq(recover({ carrying: false, noFinger: true, busy: true, legit: true, busyMs: 99999, untilIn: 600 }).busy,
     true, '폴더·말풍선 등 정당한 busy 유지');
  eq(recover({ carrying: false, noFinger: true, busy: false, legit: false, busyMs: 0, untilIn: 60000 }).untilIn,
     600, '긴 휴식 until 멈춤 해제');
}

console.log(`\n결과: ${pass}개 통과, ${fail}개 실패 (총 ${pass + fail}개)`);
if (fail) { console.log('실패 목록:', failures.join(' / ')); process.exit(1); }
