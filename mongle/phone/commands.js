// 말로 한 명령을 폰 안에서 먼저 알아듣기 (API 키 없이도 동작, 카톡 문장은 밖으로 보내지 않음)

// 바탕화면 앱 목록 (공유판 2026-12-14 순서). 사진 바탕을 고르면 이 순서로 한 번만 물어봄
// words: 말로 부르는 이름들 (띄어쓰기·대소문자 무시)
// url: 열 수 있는 앱만. 없으면 몽글이는 아이콘으로 가서 "눌러 주세요"라고만 함
export const APPS = [
  { id: 'explore', name: '탐색', words: ['탐색'] },
  { id: 'entertain', name: '엔터테인먼트', words: ['엔터테인먼트', '엔터'] },
  { id: 'utility', name: '유틸리티', words: ['유틸리티'] },
  { id: 'lifestyle', name: '라이프스타일', words: ['라이프스타일'] },
  { id: 'pickle', name: '피클', words: ['피클'] },
  { id: 'claude', name: 'Claude', words: ['claude', '클로드'] },
  { id: 'gemini', name: 'Gemini', words: ['gemini', '제미나이', '제미니'] },
  { id: 'univai', name: '유니브 AI', words: ['유니브ai', '유니브에이아이', '유니브'] },
  { id: 'ytstudio', name: 'YouTube 스튜디오', words: ['youtube스튜디오', '유튜브스튜디오', '유튜브studio'] },
  { id: 'naverblog', name: '네이버 블로그', words: ['네이버블로그', '블로그'], url: 'naverblog://' },
  { id: 'parking', name: '주차등록', words: ['주차등록', '주차 등록', '주자등록', '주차등 록', '주차'] },
  { id: 'muse', name: 'Muse', words: ['muse', '뮤즈'] },
  { id: 'metaai', name: 'Meta AI', words: ['metaai', '메타ai', '메타에이아이', '메타'] },
  { id: 'kling', name: 'KLINGAI', words: ['klingai', '클링ai', '클링에이아이', '클링'] },
  { id: 'chrome', name: 'Chrome', words: ['chrome', '크롬'], url: 'googlechrome://', fallback: 'https://www.google.com/' },
  { id: 'heyzyla', name: 'HeyZyla', words: ['heyzyla', '헤이질라', '질라'] },
  { id: 'mongle', name: '몽글이', words: ['몽글이앱', '몽글이앱'] },
  { id: 'finance', name: '금융', words: ['금융'] },
  { id: 'nextstop', name: '이번정거장', words: ['이번정거장', '정거장'] },
  { id: 'productivity', name: '생산성', words: ['생산성'] },
  { id: 'mpop', name: 'mPOP', words: ['mpop', '엠팝', '엠pop'] },
  { id: 'netflix', name: '넷플릭스', words: ['넷플릭스', '넷플리스', '넷플', 'netflix'], url: 'nflx://', fallback: 'https://www.netflix.com/' },
  { id: 'kakaotalk', name: '카카오톡', words: ['카카오톡', '카톡', 'kakaotalk'], url: 'kakaotalk://' },
  { id: 'toss', name: '토스', words: ['토스', 'toss'], url: 'supertoss://' },
  { id: 'naver', name: '네이버', words: ['네이버', 'naver'], url: 'naversearchapp://', fallback: 'https://m.naver.com/' },
  { id: 'instagram', name: '인스타그램', words: ['인스타그램', '인스타', 'instagram'], url: 'instagram://', fallback: 'https://www.instagram.com/' },
  { id: 'kurly', name: '컬리', words: ['컬리', '마켓컬리', 'kurly'] },
  // 아이폰 기본 앱 (홈 화면 이름표 그대로, 다른 이름으로 불러도 알아들음)
  { id: 'photos', name: '사진', words: ['사진', '갤러리', '사진첩', '앨범', '포토', 'photos'], url: 'photos-redirect://', extra: true },
  { id: 'camera', name: '카메라', words: ['카메라', 'camera'], extra: true },
  { id: 'settings', name: '설정', words: ['설정', '환경설정', 'settings'], extra: true },
  { id: 'clock', name: '시계', words: ['시계', '알람', '타이머', '스톱워치', 'clock'], extra: true },
  { id: 'calendar', name: '캘린더', words: ['캘린더', '달력', '일정', 'calendar'], url: 'calshow://', extra: true },
  { id: 'notes', name: '메모', words: ['메모', '노트', 'notes'], url: 'mobilenotes://', extra: true },
  { id: 'reminders', name: '미리 알림', words: ['미리알림', '리마인더', '할일'], extra: true },
  { id: 'calculator', name: '계산기', words: ['계산기', 'calculator'], extra: true },
  { id: 'weather', name: '날씨', words: ['날씨', 'weather'], extra: true },
  { id: 'maps', name: '지도', words: ['지도', '애플지도', 'maps'], url: 'maps://', extra: true },
  { id: 'music', name: '음악', words: ['음악', '애플뮤직', 'music'], url: 'music://', extra: true },
  { id: 'mail', name: '메일', words: ['메일', '이메일', 'mail'], url: 'message://', extra: true },
  { id: 'messages', name: '메시지', words: ['메시지', '문자', '문자메시지', 'messages'], url: 'sms:', extra: true },
  { id: 'phone', name: '전화', words: ['전화', '통화', 'phone'], extra: true },
  { id: 'contacts', name: '연락처', words: ['연락처', '주소록', 'contacts'], extra: true },
  { id: 'appstore', name: 'App Store', words: ['appstore', '앱스토어', '앱스토아'], url: 'itms-apps://', extra: true },
  { id: 'files', name: '파일', words: ['파일', 'files'], extra: true },
  { id: 'health', name: '건강', words: ['건강', 'health'], extra: true },
  { id: 'wallet', name: '지갑', words: ['지갑', 'wallet', '월렛'], extra: true },
  { id: 'shortcuts', name: '단축어', words: ['단축어', 'shortcuts'], url: 'shortcuts://', extra: true },
  { id: 'facetime', name: 'FaceTime', words: ['facetime', '페이스타임'], extra: true },
  { id: 'voicememo', name: '음성 메모', words: ['음성메모', '녹음', '녹음기'], extra: true },
  { id: 'translate', name: '번역', words: ['번역', '번역기'], extra: true },
  { id: 'findmy', name: '나의 찾기', words: ['나의찾기', '내아이폰찾기', '찾기앱'], extra: true },
  { id: 'youtube', name: '유튜브', words: ['유튜브', 'youtube'], url: 'youtube://', fallback: 'https://m.youtube.com/', extra: true },
  { id: 'kbbank', name: 'KB국민은행', words: ['kb국민은행', '국민은행', 'kb은행'], extra: true },
  { id: 'kbpay', name: 'KB Pay', words: ['kbpay', 'kb페이', '국민페이'], extra: true },
  { id: 'safari', name: 'Safari', words: ['사파리', 'safari'], url: 'https://www.google.com/', extra: true },
];
export const ICON_ORDER = APPS.filter((a) => !a.extra).map((a) => a.id);
export const APP_NAMES = Object.fromEntries(APPS.map((a) => [a.id, a.name]));
const BY_ID = Object.fromEntries(APPS.map((a) => [a.id, a]));
// 긴 이름부터 찾아야 "네이버 블로그"가 "네이버"로 잘못 잡히지 않음
const WORDS = APPS.flatMap((a) => a.words.map((w) => [w, a.id])).sort((a, b) => b[0].length - a[0].length);
const norm = (t) => t.toLowerCase().replace(/[\s.·]/g, '');

export const normName = norm;

// 말한 이름의 다른 이름들 (예: 갤러리 → 사진·갤러리·앨범…). 모르는 이름이면 그 이름만
export function aliasesOf(name) {
  const id = exactApp(name) || findApp(name);
  const n = norm(name);
  return id ? [...new Set([n, ...BY_ID[id].words])] : [n];
}
export function urlForName(name) { const id = exactApp(name); return id ? appUrl(id) : ''; }
export function fallbackForName(name) { const id = exactApp(name); return id ? appFallback(id) : ''; }

// 글자 인식으로 읽은 이름을 아는 앱 이름에 맞춤 (예: "유니브시" → "유니브 AI"). 비슷한 게 없으면 그대로
export function snapName(raw) {
  const t = norm(raw);
  if (!t) return raw;
  let best = null, bs = 0;
  for (const [w, id] of WORDS) {
    const d = lev(t, w), sc = 1 - d / Math.max(t.length, w.length);
    if (sc > bs) { bs = sc; best = id; }
  }
  return bs >= 0.6 ? BY_ID[best].name : raw.trim();
}
function lev(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

export function findApp(text) {
  const t = norm(text);
  // "사진작가·메타버스·토스트·주차장"처럼 다른 낱말의 일부인 경우는 앱 이름으로 보지 않는다.
  const suffixOk = /^(?:앱|어플|좀|을|를|은|는|이|가|으로|로|에서|에게|한테|도|만|의)?$/;
  for (const [w, id] of WORDS) {
    if (t === w) return id;
    if (t.startsWith(w) && suffixOk.test(t.slice(w.length))) return id;
    if (t.endsWith(w) && t.length - w.length <= 2) return id;
  }
  return '';
}
function exactApp(text) {
  const t = norm(text);
  for (const [w, id] of WORDS) if (t === w) return id;
  return '';
}

function tidyMessage(m) {
  let s = m.trim().replace(/^[\"'“‘]|[\"'”’]$/g, '').trim();
  s = s.replace(/\s*(?:이?라고|하고)$/, '');      // "~라고" 떼기
  s = s.replace(/다고$/, '다');                      // "늦는다고" → "늦는다"
  return s.trim();
}

// 민감한 내용은 기억·검색·되읽기·밖으로 보내기에서 모두 막는다.
function luhnOk(digits) {
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  return digits.length >= 13 && sum % 10 === 0;
}
export function isSensitiveText(raw) {
  const t = String(raw || '');
  // 한글로 한 자리씩 말한 번호: "일 이 삼 사 오 육", "공일공 일이삼사…"도 되읽기·기록·검색 차단
  const digitWords = t.match(/(?:^|[\s,])(?:공|영|일|이|삼|사|오|육|륙|칠|팔|구)(?=$|[\s,])/g);
  if (digitWords && digitWords.length >= 6) return true;
  if (/(생년월일|주민\s*번호|주민번호)/.test(t) && digitWords && digitWords.length >= 4) return true;
  if (/(?:공|영|일|이|삼|사|오|육|륙|칠|팔|구){8,}/.test(t.replace(/[\s,]/g, ''))) return true;
  if (/(비밀번호|암호|인증\s*번호|보안\s*코드|일회용\s*코드|주민\s*등록|계좌\s*번호|카드\s*번호|api\s*키|api\s*key|otp)/i.test(t)) return true;
  // 영어 비밀번호 말하기: "password is ...", "password: ...", "passcode is ..."
  if (/\b(password|passwd|passcode)\s*(is|:|=)/i.test(t)) return true;
  if (/sk-ant-|sk-[A-Za-z0-9_-]{16,}/.test(t)) return true;
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(t)) return true;   // 이메일 주소도 기억·검색·되읽기에서 막는다
  if (/(?:^|[^0-9])(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?![0-9])/.test(t)) return true;   // 붙여 쓴 생년월일
  const digits = t.replace(/[^0-9]/g, '');
  if (/(생년월일|주민번호)/.test(t) && digits.length >= 6) return true;
  // 카드 뒷자리·끝자리만 말해도 막는다 (부분 카드번호)
  if (/(카드|card)/i.test(t) && /(뒷자리|끝자리|마지막|last)/i.test(t) && digits.length >= 4) return true;
  if (/(?:\*{2,}[\s.-]?\d{4}|\d{4}[\s.-]?\*{2,})/.test(t)) return true;   // 가려진 카드번호 조각
  // 전화번호: 점·하이픈·띄어쓰기 구분 모두 (010.1234.5678, 02-123-4567 등)
  if (/(?:\+?82[\s.-]?)?0?1[016789][\s.-]?\d{3,4}[\s.-]\d{4}(?!\d)/.test(t)) return true;
  if (/(?:\+?82[\s.-]?)?0(?:2|[3-6][1-5]|70)[\s.-]\d{3,4}[\s.-]\d{4}(?!\d)/.test(t)) return true;
  if (/(?:^|[^0-9])(?:\+?82[\s.-]?)?01[016789]\d{7,8}(?![0-9])/.test(t)) return true;   // 구분 없는 휴대폰 번호는 문장 속에서도 막는다
  if (/계좌/.test(t) && digits.length >= 8) return true;   // "내 계좌 110 234 567890"처럼 계좌번호만 말해도 막는다
  // 날짜(2026.12.16, 2026-12-16)는 숫자 묶음 검사에서 빼 둔다
  const noDate = t.replace(/\b\d{4}[.-]\d{1,2}[.-]\d{1,2}\b/g, ' ');
  // 카드번호처럼 네 자리씩 끊긴 묶음 (부분만 있어도 세 묶음부터)
  if (/(?:\d{4}[\s.-]){2,}\d{2,4}(?!\d)/.test(noDate)) return true;
  // 계좌번호처럼 하이픈으로 끊긴 긴 묶음 (주문·송장 맥락이면 아래에서 푼다)
  const orderCtx = /(주문|송장|예약\s*번호|운송장|tracking|order)/i.test(t);
  const moneyCtx = /(\d[\d,]*\s*(?:원|만원|억원|달러|엔|위안)|금액|가격|합계|총액)/.test(t);
  if (!orderCtx && /\d{2,6}-\d{2,6}-\d{2,7}(?!\d)/.test(noDate) && digits.length >= 10) return true;
  // 쉼표 금액(1,000,000,000원)은 금액으로 보고 푼다
  const noMoney = noDate.replace(/\d{1,3}(?:,\d{3})+(?:\s*(?:원|만원|억원))?/g, ' ');
  // 띄어 쓴 숫자 묶음(계좌번호 등): 세 묶음 이상이고 전체 10자리 이상이면 막는다(주문·금액 맥락 제외)
  if (!orderCtx && !moneyCtx) {
    for (const m of noMoney.matchAll(/(?:\d{2,6}[ ]){2,}\d{2,6}(?![0-9])/g)) {
      if (m[0].replace(/[^0-9]/g, '').length >= 10) return true;
    }
    // 여섯 자리만 따로 말한 숫자는 인증번호일 수 있어 기억·검색·되읽기에서 막는다(금액·주문 맥락 제외)
    if (/(?:^|[^0-9])\d{6}(?![0-9])/.test(noMoney)) return true;
  }
  // 이어진 긴 숫자: 10자리 주문번호·금액은 풀고, 카드(Luhn)·주민·계좌급 길이만 막는다
  for (const m of noMoney.matchAll(/\d{10,}/g)) {
    const d = m[0];
    if (luhnOk(d) && !orderCtx && !moneyCtx) return true;   // 카드번호 (주문·금액 맥락은 푼다)
    if (d.length >= 12 && !orderCtx && !moneyCtx) return true;
    if (d.length >= 13 && !moneyCtx) return true;      // 주민번호급은 주문 맥락이어도 막음
  }
  return false;
}

export function parseLocal(raw, opts = {}) {
  const rawText = raw.trim().replace(/[.!?,]+$/, '');
  if (!rawText) return null;
  if (isWake(rawText, opts.petName)) return { action: 'wake' };
  if (isSensitiveText(rawText)) return { action: 'sensitive' };   // 검색·기억·앱 열기로 새지 않게 여기서도 막는다
  // "딸기야 카톡 열어줘"처럼 한 번에 말해도 이름 뒤 명령을 알아듣는다.
  // 단, "딸기 열어줘"(자기 앱 열기)는 이름을 떼지 않는다.
  const text = /^(?:딸기|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(rawText)
    ? rawText : stripWakePrefix(rawText, opts.petName);
  // 기억 명령은 앱 이름보다 먼저 ("카톡은 자주 써 기억해줘"가 앱 열기로 새지 않게)
  const memo = parseMemory(text);
  if (memo) return memo;
  const transit = parseTransit(text);
  if (transit) return transit;
  const bus = parseBus(text);
  if (bus) return bus;
  const sub = parseSubway(text);
  if (sub) return sub;

  // 0-1) 전화: "엄마에게 전화해줘", "엄마한테 전화 걸어줘"
  let pm = text.match(/^(.+?)\s*(?:에게|한테|께)\s*(?:전화|통화)\s*(?:를\s*)?(?:걸어|해|연결해)/);
  if (pm && pm[1].trim()) return { action: 'phone_call', recipient: pm[1].trim() };

  // 0-2) 단축어: "주차등록 단축어 있어", "주차등록 단축어 실행해줘"
  let sm = text.match(/^(.+?)\s*단축어\s*(?:가\s*)?(?:있어|만들었어|등록했어|기억해)/);
  if (sm && sm[1].trim()) return { action: 'register_shortcut', name: sm[1].trim() };
  sm = text.match(/^(.+?)\s*단축어\s*(?:를\s*)?(?:실행|눌러|열어|켜)/);
  if (sm && sm[1].trim()) return { action: 'shortcut_run', name: sm[1].trim() };

  // 1) 카카오톡 보내기: "카톡으로 엄마한테 오늘 늦는다고 보내줘", "엄마한테 카톡으로 ~ 보내줘"
  let m = text.match(/^(?:(?:카카오톡|카톡)\s*(?:열어서|열고|들어가서|으로|에서|로)?\s*)?(.+?)\s*(?:한테|에게|께)\s*(?:(?:카카오톡|카톡)\s*(?:으로|로)?\s*)?(.+?)\s*(?:(?:카카오톡|카톡)\s*)?(?:라고\s*)?(?:보내|전해|전송|남겨)/);
  if (m && /(카카오톡|카톡)/.test(text)) {
    const recipient = m[1].replace(/(카카오톡|카톡)\s*(으로|로)?/g, '').trim();
    const message = tidyMessage(m[2]);
    if (recipient && message) {
      // "카톡으로 나에게 송년인사 보내줘" → 문장을 지어서 먼저 보여 주고 확인받기
      const self = /^(나|나에게|내게|본인|나한테|내|저|저에게)$/.test(recipient);
      if (self && /(송년|연말|새해|신년|한\s*해|인사말|인사)/.test(message) && message.length <= 14) {
        return { action: 'kakao_greeting', recipient: '나', kind: /새해|신년/.test(message) ? '새해인사' : '송년인사' };
      }
      return { action: 'kakao_message', recipient, message };
    }
  }

  // 2-0) 카카오톡 안 검색은 웹 검색 창을 열지 않는다. 카톡을 여는 길만 안내한다.
  m = text.match(/^(?:카카오톡|카톡)\s*(?:에서|으로|로)?\s*(.*?)\s*(?:좀\s*)?(?:검색해|검색 해|찾아)(?:줘|주세요|요)?$/);
  if (m) return { action: 'kakao_search', query: (m[1] || '').replace(/\s*(?:을|를)$/, '').trim() };

  // 2-1) 검색어 없이 "검색해줘"만 말하면 앱 열기로 새지 않게 빈 검색으로 돌려준다.
  if (/^(?:좀\s*)?(?:검색해|검색 해|찾아)(?:줘|주세요|요)?$/.test(text)) return { action: 'web_search', app: 'safari', query: '' };

  // 2) 검색: "유튜브에서 고양이 영상 검색해줘", "오늘 날씨 찾아줘"
  m = text.match(/^(?:(크롬|사파리|유튜브|네이버)\s*(?:에서|으로|로)\s*)?(.+?)\s*(?:좀\s*)?(?:검색해|검색 해|찾아)/);
  if (m) {
    const app = m[1] ? findApp(m[1]) : 'safari';
    const query = m[2].replace(/\s*(?:을|를)$/, '').trim();
    const ok = ['youtube', 'naver', 'chrome', 'safari'];
    if (query) return { action: 'web_search', app: ok.includes(app) ? app : 'safari', query };
  }

  // 3-0) 자기 이름으로 앱 열기: "몽글이 열어줘" (이름이 흔한 낱말이라 따로 처리)
  if (/^(?:딸기|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(text)) return { action: 'open_app', app: 'mongle' };

  // 3) 앱 열기: "크롬 열어줘", "넷플릭스 켜줘", "주차등록 눌러줘"
  m = text.match(/^(.+?)\s*(?:앱|어플)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|눌러|들어가|보여|해)(?:줘|주세요|요)?$/);
  if (m) {
    const app = findApp(m[1]);
    if (app) return { action: 'open_app', app };
    const name = m[1].trim();
    if (name && name.length <= 12) return { action: 'open_app', app: '', name };
  }

  // 4) 앱 이름만: "네이버", "카톡", "mPOP", "넷플릭스 앱"
  const bare = text.replace(/\s*(?:앱|어플)?\s*(?:좀)?\s*(?:요|으로\s*가자|로\s*가자|가자)?$/, '').trim();
  const only = exactApp(bare);
  if (only) return { action: 'open_app', app: only };
  return null;
}

// 이름만 부르기: "딸기야", "몽글아", "동치미야", "동치아"
// 부르는 말 만들기: 몽글이 → 몽글아, 코코 → 코코야.
// 딸기·동치미는 끝 글자(기·미)를 떼지 않는다. 기본 이름 표시는 언제나 "딸기야"다.
export function callName(name) {
  const n = (name || '딸기').trim() || '딸기';
  if (n === '딸기') return '딸기야';
  if (n === '동치미') return '동치미야';
  if (n.endsWith('이') && n.length > 1) return n.slice(0, -1) + '아';
  const last = n.charCodeAt(n.length - 1);
  const hasFinal = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return n + (hasFinal ? '아' : '야');
}
// 부르는 말(호출형)과 이름만 말한 경우를 나눈다.
// 딸기는 "딸기·딸기야"만, 동치미는 "동치미·동치미야·동치아"만 알아듣는다.
// "딸", "딸야", "동치", "동치야" 같은 줄인 말은 일상 말 오반응이라 만들지 않는다.
export function wakeCallForms(name) {
  const n = (name || '딸기').trim() || '딸기';
  const forms = [callName(n), '딸기야', '몽글아', '동치미야', '동치아'];
  if (n !== '딸기' && n !== '동치미') {
    const stem = n.endsWith('이') && n.length > 1 ? n.slice(0, -1) : n;
    forms.push(stem + '야', stem + '이야', n + '야', n + '아');
  }
  return [...new Set(forms)].sort((a, b) => b.length - a.length);
}
export function wakeBareForms(name) {
  const n = (name || '딸기').trim() || '딸기';
  const forms = [n, '딸기', '몽글이', '몽글', '동치미'];
  if (n !== '딸기' && n !== '동치미' && n.endsWith('이') && n.length > 1) forms.push(n.slice(0, -1));
  return [...new Set(forms)].sort((a, b) => b.length - a.length);
}
export function wakeForms(name) {
  return [...new Set([...wakeBareForms(name), ...wakeCallForms(name)])];
}
const escWake = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 한 글자씩 띄어 말해도 알아듣는다: "딸 기 야", "동 치 아".
// 단, "딸기야채"처럼 다른 낱말에 붙은 경우는 호출이 아니다(뒤 경계를 본다).
export function spacedWakePattern(form) {
  return [...String(form || '')].map(escWake).join('\\s*');
}
// 호출형 뒤에 바로 붙어도 명령으로 보는 시작 낱말 ("딸기야카톡 열어줘").
// "채소" 같은 일상 낱말은 여기 없어서 "딸기야채"는 깨지 않는다.
const WAKE_CMD_STARTERS = '카카오톡|카톡|네이버|유튜브|크롬|인스타그램|인스타|교통|버스|지하철|검색|열어|켜줘|사진|카메라|날씨|시계|메모|지도|음악|설정|넷플릭스|컬리|전화|문자|메일|달력|캘린더|알람';
export function wakeRegexSource(name) {
  const call = wakeCallForms(name).map(spacedWakePattern).join('|');
  const bare = wakeBareForms(name).map(spacedWakePattern).join('|');
  return '^\\s*(?:헤이[\\s,]*|안녕[\\s,]+|야\\s+|저기[\\s,]*)?(?:(?:' + call + ')(?=$|[\\s,.!?~]|' + WAKE_CMD_STARTERS + ')|(?:' + bare + ')(?=[\\s,.!?~]*$))';
}
export function isWake(raw, petName = '딸기') {
  // 기본 이름은 딸기다. "몽글아"와 "동치미야", "동치아"도 계속 알아들음.
  // 띄어 말한 "딸 기 야"도 같은 호출로 본다. "딸기야채"는 붙인 낱말이라 아니다.
  const t = String(raw || '').trim()
    .replace(/^(?:헤이|안녕|야|저기)[\s,]+/, '')
    .replace(/[\s.!?,~]+/g, '');
  return wakeForms(petName).includes(t);
}
// 문장 앞의 호출형만 떼어 낸다: "딸기야, 카톡 열어줘" → "카톡 열어줘"
// 띄어 말한 "딸기 야 카톡 열어줘", 붙여 말한 "딸기야카톡 열어줘"도 떼어 낸다.
// 이름만 있고 뒤 명령이 없으면 그대로 돌려준다(wake 판정은 isWake가 한다).
export function stripWakePrefix(raw, petName = '딸기') {
  const t = String(raw || '').trim();
  const call = wakeCallForms(petName).map(spacedWakePattern).join('|');
  const head = '^(?:헤이[\\s,]*|안녕[\\s,]+|야\\s+|저기[\\s,]*)?(?:' + call + ')';
  let m = t.match(new RegExp(head + '[\\s,.!?~]+(.+)$'));
  if (m) return m[1].trim();
  m = t.match(new RegExp(head + '(?=(?:' + WAKE_CMD_STARTERS + '))(.+)$'));
  if (m) return m[1].trim();
  return t;
}

// ---------- 캐릭터 배정 (재미용 성향 표현만, 운세 보장 아님) ----------
export const CHARACTERS = [
  { id: 'rabbit', name: '토끼 후드', trait: '빠르게 달려가 먼저 살펴보는 성향', color: '#ee8a72' },
  { id: 'bear', name: '곰 후드', trait: '천천히 곁에서 챙기는 성향', color: '#b08968' },
  { id: 'fox', name: '여우 후드', trait: '눈치 빠르게 길을 찾는 성향', color: '#e07a3f' },
  { id: 'owl', name: '부엉이 후드', trait: '차분히 보고 기억하는 성향', color: '#5b7a99' },
  { id: 'deer', name: '사슴 후드', trait: '조용히 다가와 듣는 성향', color: '#7a9e6e' },
  { id: 'cat', name: '고양이 후드', trait: '호기심 많고 재빠른 성향', color: '#8a7ca8' },
];
// 생년월일 숫자 합으로 배정한다. 같은 생년월일이면 같은 캐릭터가 나온다.
export function assignCharacter(birth, salt = 0) {
  const digits = String(birth || '').replace(/[^0-9]/g, '');
  if (digits.length < 8) return null;
  let sum = salt * 7;
  for (let i = 0; i < digits.length; i++) sum += Number(digits[i]) * (i + 3);
  return CHARACTERS[sum % CHARACTERS.length];
}
export function nextCharacter(id) {
  const i = CHARACTERS.findIndex((c) => c.id === id);
  return CHARACTERS[(i + 1 + CHARACTERS.length) % CHARACTERS.length];
}

// 교통 안내 흐름: 가까운 정류장 → 가까운 역 버스 도착 → 역 도착 뒤 방향 묻기 → 지하철 도착.
// 실제 도착 분은 키·데이터가 없어 지어내지 않는다. 네이버 버스·지도 화면에서 바로 본다.
export const TRANSIT_STATION = '구로디지털단지역';
export const SUBWAY_DIRECTIONS = ['잠실', '신도림'];
export function parseTransit(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const subDir = /(잠실|사당|강남)/.test(t) ? '잠실' : (/(신도림|홍대|성수)/.test(t) ? '신도림' : '');
  // 역에 도착했다고 하면 방향부터 묻는다.
  if (/(역에|역\s|구로디지털단지)/.test(t) && /(도착했|도착\s*했|왔어|내렸|도착이야|도착\s*$)/.test(t)) {
    return { action: 'transit', step: 'direction', station: TRANSIT_STATION, subDir };
  }
  const noM = t.match(/(?:^|[^0-9A-Za-z])((?:[A-Za-z])?[0-9]{2,4}(?:-[0-9]{1,2})?)(?![0-9])\s*번?\s*(?:버스)?/);
  const wantsFlow = (/교통/.test(t) && !/교통\s*(?:카드|사고|량|체증)/.test(t))
    || (/버스/.test(t) && /지하철|전철/.test(t))
    || /가까운\s*(?:버스\s*)?정류장/.test(t)
    || /정류장/.test(t) && /역/.test(t)
    || /버스\s*(?:타고|타서|타면)/.test(t)
    || (/타고|타서/.test(t) && /지하철|전철|역/.test(t) && !!noM)
    || (/버스/.test(t) && /(언제|몇\s*분|도착|와)/.test(t) && !noM);
  if (!wantsFlow) return null;
  // 목적지가 집이면 반대 방향, 출발지가 집이면 역 방향이다("집에서 버스 타고 역"과 "버스 타고 집에"를 가른다).
  const dir = /(반대|퇴근|금천구청|독산동\s*방향|집\s*(?:에(?!서)|으로|로|까지|가|갈|가는|$))/.test(t) ? 'on' : 'guro';
  return { action: 'transit', step: 'bus', no: noM ? noM[1] : '5627', dir, station: TRANSIT_STATION, subDir };
}

// 버스 도착: "5627 언제 도착해?", "5627번 버스 몇 분 남았어", "143번 언제 와"
export function parseBus(raw) {
  const text = raw.trim();
  if (!/(언제|몇\s*분|도착|남았|방향|정류장|타고|오(?:냐|니|나|는지|고\s*있)|와\??$|버스|번)/.test(text)) return null;
  const m = text.match(/(?:^|[^0-9A-Za-z])((?:[A-Za-z])?[0-9]{2,4}(?:-[0-9]{1,2})?)(?![0-9]|\s*(?:년|월|일|시|원|개|살|층|호|분))\s*번?\s*(?:버스)?/);
  if (!m) return null;
  if (!/(버스|번)/.test(text) && !/(언제|몇\s*분|도착|방향|정류장|타고)/.test(text)) return null;
  // 방향을 말했으면 함께 기억 (구로디지털단지역 = 출근 방향)
  const dir = /(구로디지털|구로|회사|출근)/.test(text) ? 'guro'
    : /(노온사|독산|집|퇴근|반대)/.test(text) ? 'on' : '';
  return { action: 'bus', no: m[1], dir };
}

// 지하철: "구로디지털단지역 잠실 방향 지하철", "구디역 2호선 잠실 가는 거"
// 역 이름을 빼고 "잠실 방향 지하철 몇 분"만 말해도 가까운 역(구로디지털단지역)으로 본다.
export function parseSubway(text) {
  if (!/(지하철|전철|호선|지하철역|방향)/.test(text)) return null;
  let station = '';
  if (/(구로디지털단지|구디역|구디)/.test(text)) station = '구로디지털단지역';
  else {
    const sm = text.match(/([가-힣0-9]{2,10}역)/);
    if (sm && sm[1] !== '지하철역') station = sm[1];
  }
  if (!station && /(잠실|신도림|사당|강남|홍대|성수)\s*방향/.test(text)) station = TRANSIT_STATION;
  if (!station) return null;
  const line = /(2호선|이호선)/.test(text) ? '2호선' : (/1호선/.test(text) ? '1호선' : (/7호선/.test(text) ? '7호선' : ''));
  // 방향은 역 이름을 빼고 찾음 (구로디지털단지역의 '구로'가 방향으로 잘못 잡히지 않게)
  const rest = text.replace(/구로디지털단지역?/g, ' ');
  const dm = rest.match(/(잠실|성수|을지로|신도림|사당|강남|홍대|당산|까치산|외선|내선|시청|구로|신설동|온수)/);
  return { action: 'subway', station, line, dir: dm ? dm[1] : '' };
}

// 기억: "기억해줘", "뭐 기억해?", "○○ 잊어줘", "아까 뭐라고 했어?", "그거 다시 해줘"
export function parseMemory(text) {
  const t = text.trim().replace(/[.!?]+$/, '');
  if (!t) return null;
  if (/(?:뭐|무엇|무슨|뭘)\s*(?:을|를)?\s*기억|기억(?:한|해\s*둔|하고\s*있는)?\s*(?:거|것|내용|목록)\s*(?:뭐|있|보여|알려)|기억\s*목록/.test(t)) return { action: 'memory_list' };
  if (/(?:아까|방금|조금\s*전|전에)\s*(?:내가\s*)?(?:뭐라고|뭐라|무슨\s*말|뭐\s*했)/.test(t)) return { action: 'memory_last' };
  if (/^(?:그거|그것|아까\s*거|방금\s*거|그\s*명령)?\s*(?:다시|한\s*번\s*더)\s*(?:해|해줘|보여줘|들려줘|실행해|열어|해\s*줘|보여\s*줘)$/.test(t)) return { action: 'memory_repeat' };
  if (/기억\s*(?:을|을\s*)?(?:다|모두|전부)?\s*(?:지워|비워|삭제)/.test(t)) return { action: 'memory_clear' };

  let m = t.match(/^기억해\s*(?:줘|둬|놔|둘래)?\s*[:,]?\s*(.+)$/);
  if (m) return { action: 'memory_add', text: m[1].trim() };
  m = t.match(/^(.+?)\s*(?:이?라고|라고|이란|란)?\s*기억해\s*(?:줘|둬|놔|둘래)?$/);
  if (m) { const body = m[1].trim(); return body ? { action: 'memory_add', text: body } : { action: 'memory_add_ask' }; }
  if (/^기억해\s*(?:줘|둬|놔)?$/.test(t)) return { action: 'memory_add_ask' };
  m = t.match(/^(?:(?:내\s*)?기억에서\s*)?(.+?)\s*(?:을|를)?\s*(?:잊어|잊어버려|지워|삭제해)\s*(?:줘|버려)?$/);
  if (m) return { action: 'memory_forget', text: m[1].trim() };
  if (/^(?:잊어|지워)\s*(?:줘|버려)?$/.test(t)) return { action: 'memory_forget', text: '' };
  return null;
}

// 앱 바로가기 주소 (아는 앱만)
export function appUrl(app) { return (BY_ID[app] && BY_ID[app].url) || ''; }

export function searchUrl(app, q) {
  const e = encodeURIComponent(q);
  switch (app) {
    case 'youtube': return `https://www.youtube.com/results?search_query=${e}`;
    case 'naver': return `https://search.naver.com/search.naver?query=${e}`;
    case 'chrome': return `https://www.google.com/search?q=${e}`;
    default: return `https://www.google.com/search?q=${e}`;
  }
}

// 앱이 없어서 바로가기 주소가 안 열릴 때 대신 열 웹 주소
export function appFallback(app) { return (BY_ID[app] && BY_ID[app].fallback) || ''; }

// ---------- 버스·지하철 (네이버 지도·네이버 버스, 열쇠 필요 없음) ----------
// 5627: 금천평생학습관·독산초등학교(18186) 정류장, 노온사동·구로디지털단지역 방향
// 정류장 번호는 네이버 버스에서 18186으로 찾은 정류장(102299)을 그대로 씀
export const BUS_STOPS = {
  '5627': { id: '102299', ars: '18186', name: '금천평생학습관·독산초등학교', guro: '노온사동·구로디지털단지역 방향', on: '금천구청·독산동 방향' },
};
export function busStopFor(no) { return BUS_STOPS[no] || null; }
// 정류장 화면: 5627이 몇 분 뒤 오는지 네이버가 바로 보여 줌 (로그인·열쇠 없이 열림)
export function busStationUrl(stationID) { return `https://m.map.naver.com/bus/station?stationID=${encodeURIComponent(stationID)}`; }
// 모르는 버스 번호: 번호로 노선 찾기
export function busRouteUrl(no) { return `https://m.map.naver.com/bus/search?query=${encodeURIComponent(no)}`; }
// 정류장 위치를 지도에서 보기
export function busStopMapUrl(name) { return `https://m.map.naver.com/search?query=${encodeURIComponent(name)}`; }
export function busUrl(no) { return busRouteUrl(no); }

// 지하철: 네이버 지도에서 역 열기 (실시간 도착 분은 지도 앱에서 봄)
export function subwayUrl(station) {
  return `https://m.map.naver.com/search?query=${encodeURIComponent(station)}`;
}

// 단축어 앱의 '몽글카톡' 단축어 실행 (입력: 첫 줄 받는 사람, 둘째 줄부터 메시지)
export function kakaoShortcutUrl(recipient, message) {
  const input = `${recipient}\n${message}`;
  return `shortcuts://run-shortcut?name=${encodeURIComponent('몽글카톡')}&input=text&text=${encodeURIComponent(input)}`;
}

// ---------- 투명 블록 던전 맵 (순수 로직: 시뮬레이션으로 검사) ----------
// 화면이 2.5초 이상 안정될 때만 앱 아이콘·폴더·위젯·큰 텍스트 영역을 발판으로 쓴다.
// 화면 변화·폴더 열닫·키보드·스크롤이 있으면 블록을 버린다. 버튼 누름은 막지 않는다.
export const BLOCK_STABLE_MS = 2500;

// 금융·결제·비밀번호 성격의 이름이면 블록·말풍선·듣기를 모두 멈춘다.
export function isSensitiveName(text) {
  // 일상 낱말(토스트·페이지·페이스북·타로카드·인증샷)은 민감으로 보지 않는다.
  const t = String(text || '')
    .replace(/토스트|토스카나|페이지|페이스북|페이스타임|페이퍼|페이징|페이크|페이튼|타로\s*카드|포토\s*카드|카드\s*뉴스|카드\s*게임|인증샷|은행나무/g, ' ');
  return /(금융|은행|뱅크|뱅킹|증권|카드|결제|비밀번호|인증|보안|송금|이체|계좌|잔액|토스|mpop|페이|지갑|월렛|티머니|신분증|운전면허|여권|금고|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|바이낸스|코인베이스|보험|연금|신한|원큐|우체국|캐피탈|자산운용|홈택스|정부24|패스앱|패스|생명보험|손해보험|삼성생명|교보생명|한화생명|미래에셋생명|동양생명|흥국생명|라이나생명|현대해상|메리츠화재|삼성화재|흥국화재|wallet|bank|payment|securities|\bpass\b|\bkb\b|kb국민|kb페이|kbpay)/i.test(t);
}

// 발판 후보 거르기: 너무 작거나, 위에 설 여유(캐릭터 키 1.2배)가 없거나,
// 화면 가장자리에 붙어 귀·망토가 잘리거나, 민감한 이름이면 쓰지 않는다.
export function filterBlocks(cands, { petW = 40, petH = 67, safeTop = 0, width = 0, height = 0 } = {}) {
  const seen = new Set();
  const kept = [];
  return (cands || []).filter((b) => {
    if (!b || seen.has(b.id)) return false;
    if (![b.left, b.top, b.w, b.h].every(Number.isFinite)) return false;   // 깨진 좌표는 발판 아님
    if (isSensitiveName(b.name)) return false;
    if (!(b.w >= petW * 0.8) || !(b.h >= 28)) return false;
    if (b.top - safeTop < petH * 1.2) return false;          // 블록 위 여유 공간
    const cx = b.left + b.w / 2;
    if (width && (cx < petW / 2 + 4 || cx > width - petW / 2 - 4)) return false;
    if (height && b.top + b.h > height) return false;
    if (height && b.top > height - Math.max(72, height * 0.115)) return false;   // 독 자리는 발판 아님
    // 같은 자리에 겹친 후보(아이콘 위 큰 글자·위젯 등)는 하나만 발판으로 쓴다.
    // 겹침이 작은 쪽 넓이의 절반을 넘으면 같은 자리로 본다.
    if (kept.some((k) => rectOverlapArea(b, k) > Math.min(b.w * b.h, k.w * k.h) * 0.5)) return false;
    seen.add(b.id);   // 통과한 블록만 자리를 차지한다(깨진 중복이 멀쩡한 블록을 막지 않게)
    kept.push(b);
    return true;
  });
}

// 화면 안정성 추적: 같은 화면 서명이 stableMs 이상 이어질 때만 안정으로 본다.
// disturb()를 부르면(폴더·키보드·스크롤·화면 전환) 처음부터 다시 센다.
export function createBlockTracker(stableMs = BLOCK_STABLE_MS) {
  let sig = '', since = 0;
  return {
    observe(next, now) {
      if (!next) { sig = ''; since = now; return false; }
      if (next !== sig) { sig = next; since = now; return false; }
      return now - since >= stableMs;
    },
    disturb(now) { sig = ''; since = now; },
    get signature() { return sig; },
    get since() { return since; },
  };
}

const blockCx = (b) => b.left + b.w / 2;
// 한 번 점프로 닿는지: 옆으로 maxJumpSide, 위로 maxJumpUp까지. 내려가는 점프는 옆 거리만 본다.
function canHop(fromCx, fromFeetY, b, maxJumpUp, maxJumpSide) {
  return Math.abs(blockCx(b) - fromCx) <= maxJumpSide && (fromFeetY - b.top) <= maxJumpUp;
}
// 낮은 블록 → 중간 블록 → 높은 블록으로 점프점프하는 길을 찾는다 (너비 우선).
// from: { x: 발 중심 x, y: 발바닥 y }. 길이 없으면 null (무리해서 순간이동하지 않는다).
export function planBlockPath(blocks, from, targetId, { maxJumpUp = 118, maxJumpSide = 150 } = {}) {
  const byId = new Map((blocks || []).map((b) => [b.id, b]));
  if (!byId.has(targetId)) return null;
  const prev = new Map();
  const queue = [{ id: '', cx: from.x, feetY: from.y }];
  const visited = new Set(['']);
  while (queue.length) {
    const cur = queue.shift();
    for (const b of blocks) {
      if (visited.has(b.id) || !canHop(cur.cx, cur.feetY, b, maxJumpUp, maxJumpSide)) continue;
      visited.add(b.id);
      prev.set(b.id, cur.id);
      if (b.id === targetId) {
        const path = [];
        let id = targetId;
        while (id) { path.unshift(byId.get(id)); id = prev.get(id); }
        return path;
      }
      queue.push({ id: b.id, cx: blockCx(b), feetY: b.top });
    }
  }
  return null;
}
// 지금 자리에서 점프점프로 닿을 수 있는 블록 id들
export function reachableBlockIds(blocks, from, opts = {}) {
  return (blocks || []).filter((b) => planBlockPath(blocks, from, b.id, opts)).map((b) => b.id);
}

// ---------- 말풍선 가림 방지 (순수 로직) ----------
export function rectOverlapArea(a, b) {
  const w = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}
// 후보 자리(위·아래·옆) 중 폴더·독·검색·위젯을 가장 덜 가리는 자리를 고른다.
// 화면에 들어가는 자리가 먼저고, 가림이 같으면 앞 후보(선호 순서)를 쓴다.
export function chooseBubbleSpot(spots, protectedRects = []) {
  let best = null, bestScore = Infinity;
  (spots || []).forEach((s, i) => {
    if (!s || ![s.left, s.top, s.w, s.h].every(Number.isFinite)) return;   // 깨진 자리는 고르지 않는다
    const overlap = (protectedRects || []).reduce((sum, p) => sum + rectOverlapArea(s, p), 0);
    const score = overlap + (s.fits ? 0 : 1000000) + i;
    if (score < bestScore) { bestScore = score; best = s; }
  });
  return best;
}

// ---------- 행동과 함께 바뀌는 자율 표정 (순수 로직) ----------
// 쉬기: 기본·가끔 싱글벙글(mood) / 걷기: 기본·가끔 생각 / 뛰기·앉기·손흔들기: 기쁨
// 점프: 기쁨, 높이 뛰면 놀람 / 둘러보기: 생각 / 졸기: 기본(몸 움직임으로 표현) / 듣기: 듣기
export function faceForAction({ hearing = false, jumpH = 0, act = '', mode = 'rest', run = false, mood = 'idle' } = {}) {
  if (hearing) return 'listen';
  if (jumpH) return jumpH >= 55 ? 'surprised' : 'happy';
  if (act === 'wave' || act === 'sit') return 'happy';
  if (act === 'look') return 'think';
  if (act === 'sleep') return 'idle';
  if (mode === 'walk') return run ? 'happy' : (mood === 'think' ? 'think' : 'idle');
  return mood === 'happy' ? 'happy' : 'idle';
}
