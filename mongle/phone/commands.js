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
  if (/(주민\s*등록\s*번호|주민\s*번호|사업자\s*등록\s*번호|건강보험증\s*번호)/.test(t)) return true;
  if (/(?:전화|핸드폰|휴대폰|휴대전화)\s*번호\s*(?:알려|기억|검색|뭐|는|은)/.test(t)) return true;   // 누구 전화번호든 묻는 말은 기억·검색·되읽기에서 막는다
  // 숫자 없이 물어도 민감하다: 내 생일·차량번호·계좌·잔액·카드 한도·신용등급은 기억·검색·되읽기에서 막는다.
  // "생일 축하해줘" 같은 축하 인사는 막지 않는다.
  if (/(?:내|제|나의)\s*생일\s*(?:이|은|는)?\s*(?:알려|뭐|언제|기억|검색)/.test(t)) return true;
  if (/(?:내|제|나의)?\s*생년월일\s*(?:이|은|는)?\s*(?:알려|뭐|언제|기억|검색)/.test(t)) return true;   // 숫자 없이 물어도 생년월일은 되읽지 않는다
  if (/(?:차량\s*번호|차\s*번호|자동차\s*번호)\s*(?:알려|뭐|기억|검색|는|은)?/.test(t) && /(알려|뭐|기억|검색|번호\s*(?:는|은))/.test(t)) return true;
  if (/(?:은행\s*)?계좌\s*(?:번호\s*)?(?:알려|뭐|기억|검색)/.test(t)) return true;
  if (/(?:잔액|잔고|카드\s*한도|신용\s*(?:등급|점수)|대출\s*한도)\s*(?:알려|뭐|얼마|기억|검색|는|은)?/.test(t)
    && /(잔액|잔고|한도|신용)/.test(t)) return true;
  // 띄어 말한 비밀번호("비 밀 번 호")와 다른 이름으로 부른 비밀값도 같은 것으로 막는다.
  if (/(비\s*밀\s*번\s*호|비밀번호|패스워드|패스\s*코드|암호|인증\s*(?:번호|코드)|보안\s*(?:코드|카드|키|토큰)|접근\s*토큰|비밀\s*키|복구\s*(?:문구|코드)|백업\s*코드|2단계\s*인증|오티피|일회용\s*코드|주민\s*등록|계좌\s*번호|카드\s*번호|카드\s*(?:유효\s*기간|만료)|신분증\s*번호|핀\s*번호|api\s*키|api\s*key|otp|cvc|cvv|시드\s*문구|니모닉|개인\s*키|seed\s*phrase|private\s*key|여권\s*번호|운전면허\s*번호)/i.test(t)) return true;
  // 도어락·현관·공동현관·금고·화면 잠금 번호는 비밀번호라는 말이 없어도 막는다.
  if (/(?:도어락|현관문|현관|공동\s*현관|금고|화면\s*잠금|잠금)\s*(?:번호|비밀번호|암호)/.test(t)) return true;
  // 신분증·건강보험증·운전면허증을 보여 달라는 말도 사진·검색으로 새지 않게 막는다.
  if (/(?:신분증|주민\s*등록증|건강보험증|운전면허증)\s*(?:사진|보여|알려|기억|검색)/.test(t)) return true;
  // 아파트 동·호까지 말한 주소는 기억·검색·되읽기에서 막는다("행복아파트 101동 202호").
  if (/\d{1,4}\s*동\s*\d{1,4}\s*호/.test(t)) return true;
  if (/\bpin\s*(?:번호|number|code)?\b/i.test(t) && /(번호|알려|기억|검색|뭐)/.test(t)) return true;   // PIN 번호
  if (/(?:^|\s)(?:우리\s*집|내|집)\s*주소를?\s*(?:알려|기억|검색|뭐|는|은|:)/.test(t)) return true;   // 맛집 주소는 집 주소가 아니다   // 집 주소는 기억·검색·되읽기에서 막는다
  if (/^.+?\s*(?:집\s*)?주소를?\s*(?:알려|기억|검색|뭐야|뭐예요)/.test(t) && !/(?:맛집|가게|병원|학교|역|버스|정류장)\s*주소/.test(t)) return true;   // 남의 집 주소도 묻지·기억하지 않는다(가게 주소는 제외)
  if (/(?:내\s*위치|현재\s*위치|위치\s*공유|위치\s*추적)/.test(t) && /(알려|공유|보내|기억|검색|뭐|어디|추적|확인)/.test(t)) return true;   // 위치는 기억·공유하지 않는다
  // 남의 위치도 묻지·추적하지 않는다("엄마 위치 알려줘", "위치 추적해줘"). 버스·정류장 위치는 교통 안내라 막지 않는다.
  if (/위치\s*(?:를|을)?\s*(?:알려|공유|추적|보내|기억|검색)/.test(t) && !/(?:버스|정류장|지하철|역|맛집|가게|병원|학교|주차장)\s*위치/.test(t)) return true;
  // 생년월일을 연·월·일로 풀어 말해도 막는다("생일은 1990년 3월 5일").
  if (/(생일|생년월일|출생)/.test(t) && (/\d{4}\s*년/.test(t) || /\d{1,2}\s*월\s*\d{1,2}\s*일/.test(t))) return true;
  // 한글 숫자로 풀어 말한 생년월일("천구백구십년 삼월 오일")도 막는다.
  if (/(생일|생년월일|출생)/.test(t) && digitWords && digitWords.length >= 3) return true;
  if (/(생일|생년월일|출생)/.test(t)
    && /(?:[공영일이삼사오육륙칠팔구십백천]+\s*년|[공영일이삼사오육륙칠팔구십]+\s*월\s*[공영일이삼사오육륙칠팔구십]+\s*일)/.test(t)) return true;
  // 도로명 주소("서울특별시 강남구 테헤란로 123", "테헤란로 123번지")도 기억·검색·되읽기에서 막는다.
  if (/[가-힣]+(?:특별시|광역시|특별자치시|특별자치도|시|도|구|군|읍|면|동)\s+[가-힣0-9]+(?:로|길)\s*\d/.test(t)) return true;
  if (/[가-힣]{2,}(?:로|길)\s*\d{1,4}(?:-\d{1,4})?\s*(?:번지|번길|호\b)/.test(t)) return true;
  if (/\b[A-Z]\d{8}\b/.test(t) && /(여권|passport)/i.test(t)) return true;   // 여권번호 꼴
  // 영어 비밀번호 말하기: "password is ...", "password: ...", "passcode is ..."
  if (/\b(password|passwd|passcode)\s*(is|:|=)/i.test(t)) return true;
  if (/sk-ant-|sk-[A-Za-z0-9_-]{16,}/.test(t)) return true;
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(t)) return true;   // 이메일 주소도 기억·검색·되읽기에서 막는다
  if (/(?:^|[^0-9])(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?![0-9])/.test(t)) return true;   // 붙여 쓴 생년월일
  const digits = t.replace(/[^0-9]/g, '');
  if (/(생년월일|주민번호)/.test(t) && digits.length >= 6) return true;
  // 카드 뒷자리·끝자리만 말해도 막는다 (부분 카드번호)
  if (/(카드|card)/i.test(t) && /(뒷자리|끝자리|뒷면|마지막|last)/i.test(t) && (digits.length >= 3 || /(알려|뭐|숫자|번호|기억|검색)/.test(t))) return true;   // 숫자 없이 "카드 뒷면 숫자 알려줘"라고 물어도 막는다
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

// 부정문 명령: "웃어주지 마", "버스 알려주지 마", "5분 타이머 맞추지 마"는
// 그 일을 하지 말라는 뜻이라 어떤 기능으로도 실행하지 않는다.
// 단, 그 자체가 명령인 말(가리지 마=비켜나기, 말 걸지 마·혼잣말 하지 마=조용히 하기,
// 움직이지 마=여기 있기)은 부정문이 아니다. 카톡으로 보낼 문장 속 말도 아니다.
export function isNegatedCommand(raw) {
  const t = String(raw || '')
    .replace(/가리지\s*(?:마|말아(?:줘|주세요)?)/g, ' ')
    .replace(/말\s*걸지\s*마/g, ' ')
    .replace(/혼잣말\s*(?:하지\s*마|그만)/g, ' ')
    .replace(/움직이지\s*마/g, ' ')
    .replace(/떠나지\s*마/g, ' ')
    .replace(/듣지\s*(?:마|말아(?:줘|주세요)?)/g, ' ');   // 듣지 마=마이크 끄기
  return /지\s*(?:마세요|마|말아(?:줘|주세요)?|말고)/.test(t);
}

export function parseLocal(raw, opts = {}) {
  const rawText = raw.trim().replace(/[.!?,]+$/, '');
  if (!rawText) return null;
  if (isWake(rawText, opts.petName)) return { action: 'wake' };
  if (isSensitiveText(rawText)) return { action: 'sensitive' };   // 검색·기억·앱 열기로 새지 않게 여기서도 막는다
  // "카톡으로"가 없어도 "엄마한테 버스 언제 와냐고 보내줘"는 보낼 문장이다.
  // 그 속 말을 교통 안내·기기 틀·타이머로 실행하지 않는다.
  const kakaoSend = ((/(카카오톡|카톡)/.test(rawText)) || /(?:한테|에게|께)\s*.+/.test(rawText)) && /(보내|전해|전송|남겨)/.test(rawText);
  // "네이버 말고 카톡으로 엄마한테 … 보내줘"는 말고가 카톡보다 앞에 있어 뒤 명령만 한다.
  // "카톡으로 엄마한테 김밥 말고 라면 먹자고 보내줘"는 보낼 문장 속 말이라 그대로 둔다.
  const malgoAt = rawText.indexOf('말고');
  const kakaoAt = Math.min(...['카카오톡', '카톡'].map((w) => { const i = rawText.indexOf(w); return i < 0 ? Infinity : i; }));
  const malgoBeforeKakao = kakaoSend && Number.isFinite(kakaoAt) && malgoAt >= 0 && malgoAt < kakaoAt;   // 카톡 말이 실제로 있을 때만 말고 앞부분을 버린다
  if ((!kakaoSend || malgoBeforeKakao) && !opts._tail) {
    // "웃어주지 말고 슬픈 표정 지어줘", "도움말 말고 카톡 열어줘"는 뒤 명령만 한다.
    const malgo = rawText.split(/\s*말고\s*/);
    if (malgo.length > 1 && malgo[malgo.length - 1].trim()) {
      return parseLocal(malgo[malgo.length - 1].trim(), { ...opts, _tail: true });
    }
    // "이리 와서 카톡 열어줘", "웃어줘 그리고 카톡 열어줘"는 뒤의 열기·검색을 먼저 한다.
    const lead = kakaoSend ? null : (rawText.match(/^(?:이리\s*와서|이리\s*와|비켜줘|비켜|웃어줘|웃어)\s+(?:그리고\s*)?(.+)$/)
      || rawText.match(/^.+?\s+그리고\s+(.+)$/));
    if (lead) {
      const tail = parseLocal(lead[1].trim(), { ...opts, _tail: true });
      if (tail && ['open_app', 'web_search', 'transit', 'bus', 'subway', 'kakao_message'].includes(tail.action)) return tail;
    }
    if (!kakaoSend && isNegatedCommand(rawText)) return { action: 'negated' };
  }
  // "은리야 카톡 열어줘"처럼 한 번에 말해도 이름 뒤 명령을 알아듣는다.
  // 단, "은리 열어줘"(자기 앱 열기)는 이름을 떼지 않는다.
  const text = /^(?:은리|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(rawText)
    ? rawText : stripWakePrefix(rawText, opts.petName);
  // 카톡으로 보낼 문장 속 말은 명령이 아니다. "엄마한테 버스 언제 와냐고 보내줘"를
  // 교통 안내로, "패드 화면 보여줘라고 보내줘"를 기기 틀로 실행하지 않는다.
  const inKakaoMsg = kakaoSend && !malgoBeforeKakao;
  // 기기 틀은 아이폰 화면 안 테스트(은리) 전용이다. 실제 삼성 무파·웹 루나에서는 열지 않는다.
  const frameCmd = inKakaoMsg ? null : parseDeviceFrame(text);
  if (frameCmd) {
    if (opts.surface && opts.surface !== 'dalgi') return { action: 'feature_off', feature: 'deviceFrame' };
    return frameCmd;
  }
  // 카톡으로 보낼 문장 속 숫자·말은 타이머·계산으로 오인하지 않는다.
  const feat = inKakaoMsg ? null : parseDaepaFeature(text);
  // 목록 지우기·빼기는 기억 지우기로 새지 않게 목록 기능을 먼저 본다.
  if (feat && /^(?:habit|today|shopping|todo)_/.test(feat.action)) return feat;
  // 삭제·결제·송금은 대신 누르지 않는다. "카톡 삭제해줘"가 기억 지우기로 새지 않게 먼저 막는다.
  // 목록 지우기(장보기·할 일·습관)는 위에서 이미 목록 기능으로 돌아갔다.
  if (!inKakaoMsg && (/(?:앱|어플|카카오톡|카톡|사진|연락처|파일|메시지|문자|계정|아이디|동영상|녹음)\s*(?:을|를)?\s*(?:삭제|지워|없애|초기화)/.test(text)
    || /^(?:초기화|포맷)(?:해줘|해|해주세요)?$/.test(text))) {
    return { action: 'destructive_guard' };
  }
  if ((/(?:돈|\d[\d,]*\s*(?:원|만원|억원))\s*(?:을|를)?\s*(?:보내줘|보내|송금)/.test(text) && !/라고\s*(?:보내|전해)/.test(text))
    || (!inKakaoMsg && (/(?:결제|송금|이체|계좌이체)\s*(?:해|해줘|해주세요|좀)/.test(text)
    // 위험 버튼은 대신 누르지 않는다. "결제·확인·동의·구매 버튼 눌러줘"가 모르는 앱 열기로 새지 않게 막는다.
    || /^(?:결제|송금|이체|전송|보내기|주문|매수|매도|삭제|구매|동의|확인|가입|회원\s*가입|탈퇴|승인|허용|인증|로그인|로그아웃|구독\s*취소|구독\s*해지|해지|자동\s*결제)\s*(?:버튼\s*)?(?:을|를)?\s*(?:눌러줘|눌러|눌러\s*주세요)$/.test(text)
    || /^(?:회원\s*가입|가입|탈퇴|로그인|로그아웃|구독\s*(?:취소|해지)|자동\s*결제\s*(?:해지|취소)|해지)(?:해줘|해|해주세요)?$/.test(text)   // 로그인·가입·탈퇴·구독 해지는 대신 누르지 않는다
    || /^(?:주식|코인|암호화폐|가상자산)\s*(?:을|를)?\s*(?:사줘|사|팔아줘|팔아)$/.test(text)
    || /^(?:매수|매도)(?:해줘|해|해주세요)?$/.test(text)
    || /^(?:주식|코인|암호화폐|가상자산|종목)\s*(?:추천해줘|추천|사도\s*돼|사도\s*될까|팔아도\s*돼)$/.test(text)   // 투자 추천은 하지 않는다
    || /^(?:대출|보험)\s*(?:받아줘|가입해줘|가입해|신청해줘|신청해)$/.test(text)
    || /^(?:구매|구입|환불|교환|반품|결제\s*취소|구독|회원\s*탈퇴|앱\s*설치)(?:해줘|해|해주세요|신청해줘|신청해)?$/.test(text)   // 구매·환불·탈퇴·설치도 대신 누르지 않는다
    || /^(?:계좌\s*(?:만들어줘|개설해줘|개설)|카드\s*발급(?:해줘|해)?|보험금\s*청구(?:해줘|해)?)$/.test(text)))) {
    return { action: 'finance_guard' };
  }
  // 좋아요·댓글·게시물 올리기도 대신 누르지 않는다("좋아요 눌러줘"가 모르는 앱 열기로 새지 않게).
  if (!inKakaoMsg && (/^(?:좋아요|팔로우|댓글|게시물|사진|영상|동영상)\s*(?:을|를)?\s*(?:눌러줘|눌러|달아줘|달아|올려줘|올려|해줘|해)$/.test(text)
    || /^(?:업로드|공유)(?:해줘|해|해주세요)?$/.test(text))) {
    return { action: 'post_guard' };
  }
  // 주문·예약·배달도 대신 누르지 않는다. 모르는 앱 열기나 대화로 새지 않게 안내한다.
  if (!inKakaoMsg && /^(?:배달\s*)?(?:주문|예약)(?:해줘|해|해주세요)?$/.test(text)
    || !inKakaoMsg && /^.+?\s*예약\s*(?:해줘|해|해주세요|잡아줘|잡아)$/.test(text)   // 병원 예약 등도 대신 잡지 않는다
    || !inKakaoMsg && /^배달\s*(?:시켜줘|시켜|해줘|해)$/.test(text)
    || !inKakaoMsg && /^택시\s*(?:불러줘|불러|잡아줘|잡아)$/.test(text)) {
    return { action: 'order_guard' };
  }
  // 기억 명령은 앱 이름보다 먼저 ("카톡은 자주 써 기억해줘"가 앱 열기로 새지 않게)
  const memo = inKakaoMsg ? null : parseMemory(text);
  if (memo) return memo;
  // 로또·복권 당첨 번호는 예측하지 않는다. 버스 번호로 오인하지도 않는다.
  if (!inKakaoMsg && /(로또|복권|당첨\s*번호)/.test(text) && /(번호|뽑|예측|당첨|알려|추천)/.test(text)) return { action: 'lotto_guard' };
  if (feat) return feat;
  // 교통 안내는 동치미 앱(무파·은리) 전용이다. 웹 안내 루나에서는 열지 않는다.
  if (opts.surface === 'luna' && (parseTransit(text) || parseBus(text) || parseSubway(text))) {
    return { action: 'feature_off', feature: 'transit' };
  }
  if (!inKakaoMsg && opts.surface !== 'luna') {
    const transit = parseTransit(text);
    if (transit) return transit;
    const bus = parseBus(text);
    if (bus) return bus;
    const sub = parseSubway(text);
    if (sub) return sub;
    const place = parsePlace(text);
    if (place) return place;
  }

  // v137: 전화 예약 경우의 수. 시간·상대 순서를 바꿔 말해도 알아듣는다.
  // "5분 뒤에 엄마에게 전화해 줘", "5분 뒤 엄마 전화", "엄마에게 10분 후 전화해 줘",
  // "엄마 3분 뒤 전화", "3분 뒤에 전화 화면 열어 줘"는 그때 전화 화면을 열 예약이다.
  // "이따가 엄마한테 전화", "엄마 전화 예약"은 몇 분 뒤인지 먼저 묻는다.
  // 연락처 번호는 만들거나 저장하지 않는다. 전화 화면을 여는 것까지만 하고 통화 시작은 사용자가 확인한다.
  if (!inKakaoMsg && /(?:전화|통화).{0,8}예약\s*(?:취소|꺼|끄|지워)|예약.{0,8}(?:전화|통화)\s*(?:취소|꺼|끄|지워)/.test(text)) {
    return { action: 'timer_cancel' };
  }
  if (!inKakaoMsg) {
    const NUM = '(\\d+(?:\\.\\d+)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스물|서른|마흔|쉰|예순|일흔|여든|아흔|백|하나|둘|셋|넷|삼|사|오|육|칠|팔|구|십)';
    const koN = (v) => (/^\d/.test(v) ? Number(v) : ({ 한:1,두:2,세:3,네:4,다섯:5,여섯:6,일곱:7,여덟:8,아홉:9,열:10,스물:20,서른:30,마흔:40,쉰:50,예순:60,일흔:70,여든:80,아흔:90,백:100,하나:1,둘:2,셋:3,넷:4,삼:3,사:4,오:5,육:6,칠:7,팔:8,구:9,십:10 }[v] || 0));
    const cleanRecipient = (v) => String(v || '').replace(/^(?:좀|그냥)\s*/, '').replace(/\s*(?:좀|그냥)$/, '').trim();
    const phoneLater = (num, unit, recipient) => {
      const ms = Math.round(koN(num) * (unit === '시간' ? 3600000 : unit === '분' ? 60000 : 1000));
      const who = cleanRecipient(recipient);
      if (who.length > 20 || /\d/.test(who)) return null;
      return { action: 'phone_later', ms: (ms >= 3000 && ms <= 12 * 3600000) ? ms : 0, label: `${num}${unit}`, recipient: who };
    };
    let pl = text.match(new RegExp(`^${NUM}\\s*(시간|분|초)\\s*(?:뒤|후)(?:에)?\\s*(?:(.+?)\\s*(?:에게|한테|께)\\s*)?(?:전화|통화)(?:\\s*화면)?\\s*(?:를\\s*)?(?:걸어|해|연결해|열어|예약해|예약)?\\s*(?:줘|주세요|요)?$`));
    if (pl) { const r = phoneLater(pl[1], pl[2], pl[3] || ''); if (r) return r; }
    pl = text.match(new RegExp(`^${NUM}\\s*(시간|분|초)\\s*(?:뒤|후)(?:에)?\\s+(.+?)\\s+(?:전화|통화)(?:\\s*화면)?\\s*(?:를\\s*)?(?:걸어|해|연결해|열어|예약해|예약)?\\s*(?:줘|주세요|요)?$`));
    if (pl && !/^(?:전화|통화)(?:\s*화면)?$/.test(pl[3].trim())) { const r = phoneLater(pl[1], pl[2], pl[3]); if (r) return r; }
    pl = text.match(new RegExp(`^(.+?)\\s*(?:에게|한테|께)?\\s+${NUM}\\s*(시간|분|초)\\s*(?:뒤|후)(?:에)?\\s*(?:전화|통화)(?:\\s*화면)?\\s*(?:를\\s*)?(?:걸어|해|연결해|열어|예약해|예약)?\\s*(?:줘|주세요|요)?$`));
    if (pl) { const r = phoneLater(pl[2], pl[3], pl[1]); if (r) return r; }
    pl = text.match(/^(?:이따가|이따|나중에|조금\s*(?:뒤|후)(?:에)?)\s*(.+?)\s*(?:에게|한테|께)?\s*(?:전화|통화)(?:\s*화면)?\s*(?:를\s*)?(?:걸어|해|연결해|열어|예약해|예약)?\s*(?:줘|주세요|요)?$/)
      || text.match(/^(.+?)\s*(?:에게|한테|께)\s*(?:이따가|이따|나중에|조금\s*(?:뒤|후)(?:에)?)\s*(?:전화|통화)(?:\s*화면)?\s*(?:를\s*)?(?:걸어|해|연결해|열어|예약해|예약)?\s*(?:줘|주세요|요)?$/)
      || text.match(/^(.+?)\s*(?:에게|한테|께)?\s*(?:전화|통화)\s*예약(?:해|해줘|해주세요|해\s*줘|좀)?$/);
    if (pl) {
      const who = cleanRecipient(pl[1]);
      if (who && who.length <= 20 && !/\d/.test(who)) return { action: 'phone_later_ask', recipient: who };
    }
    if (/^(?:전화|통화)\s*예약(?:해|해줘|해주세요|해\s*줘|좀)?$/.test(text)) return { action: 'phone_later_ask', recipient: '' };
  }

  const later = inKakaoMsg ? null : text.match(/^(\\d+)\\s*(시간|분|초)\\s*(?:뒤|후)에\\s*(.+)$/);
  if (later && !/(알려|깨워|말해)/.test(later[3])) {
    const ms = Number(later[1]) * (later[2] === '시간' ? 3600000 : later[2] === '분' ? 60000 : 1000);
    if (ms >= 3000 && ms <= 12 * 3600000) return { action: 'later_guide', ms, label: `${later[1]}${later[2]}`, task: later[3].trim().slice(0, 40) };
  }
  // 0-1) 전화: "엄마에게 전화해줘", "엄마한테 전화 걸어줘"
  let pm = inKakaoMsg ? null : text.match(/^(.+?)\s*(?:에게|한테|께)\s*(?:전화|통화)\s*(?:를\s*)?(?:걸어|해|연결해)/);
  if (pm && pm[1].trim()) return { action: 'phone_call', recipient: pm[1].trim() };
  if (!inKakaoMsg && /^(?:전화|통화)\s*(?:를\s*)?(?:걸어줘|걸어|해줘|연결해줘)$/.test(text)) return { action: 'phone_call', recipient: '' };

  // 0-2) 단축어: "주차등록 단축어 있어", "주차등록 단축어 실행해줘"
  let sm = inKakaoMsg ? null : text.match(/^(.+?)\s*단축어\s*(?:가\s*)?(?:있어|만들었어|등록했어|기억해)/);
  if (sm && sm[1].trim()) return { action: 'register_shortcut', name: sm[1].trim() };
  sm = inKakaoMsg ? null : text.match(/^(.+?)\s*단축어\s*(?:를\s*)?(?:실행|눌러|열어|켜)/);
  if (sm && sm[1].trim()) return { action: 'shortcut_run', name: sm[1].trim() };

  // 1) 카카오톡 보내기: "카톡으로 엄마한테 오늘 늦는다고 보내줘", "엄마한테 카톡으로 ~ 보내줘"
  let m = text.match(/^(?:(?:카카오톡|카톡)\s*(?:열어서|열고|들어가서|으로|에서|로)?\s*)?(.+?)\s*(?:한테|에게|께)\s*(?:(?:카카오톡|카톡)\s*(?:으로|로)?\s*)?(.+?)\s*(?:(?:카카오톡|카톡)\s*)?(?:라고\s*)?(?:보내|전해|전송|남겨)/);
  if (m && (/(카카오톡|카톡)/.test(text) || inKakaoMsg)) {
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

  // 설정: "설정", "설정 켜줘", "동치미 설정 열어줘", "설정창 보여줘"는 동치미 설정을 켠다.
  if (/^(?:동치미\s*)?설정(?:창)?\s*(?:검색해\s*줘|검색|열어\s*줘|켜\s*줘|보여\s*줘|열어|켜|보여|으로\s*가\s*줘|가\s*줘)?$/.test(text.trim())) {
    return { action: 'dongchimi_settings' };
  }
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

  // 2-2) 번역 묻기: "영어로 사과가 뭐야"는 검색 화면에서 확인한다(지어내지 않음).
  m = text.match(/^(영어|일본어|중국어|프랑스어|스페인어)로\s*(.+?)(?:가|이|은|는)?\s*(?:뭐야|뭐예요|뭐라고\s*해|어떻게\s*말해)?\??$/);
  if (m && m[2].trim() && m[2].trim().length <= 20 && !/(싶어|싶다|하겠다)$/.test(m[2].trim())) return { action: 'web_search', app: 'naver', query: `${m[2].trim()} ${m[1]} 번역` };   // "영어로 말하고 싶어"는 혼잣말이라 검색하지 않는다

  // 3-0) 자기 이름으로 앱 열기: "몽글이 열어줘" (이름이 흔한 낱말이라 따로 처리)
  if (/^(?:은리|몽글이|동치미)\s*(?:앱)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|보여)/.test(text)) return { action: 'open_app', app: 'mongle' };

  // 3) 앱 열기: "크롬 열어줘", "넷플릭스 켜줘", "주차등록 눌러줘"
  m = text.match(/^(.+?)\s*(?:앱|어플)?\s*(?:좀\s*)?(열어|켜|실행|틀어|눌러|들어가|보여|해)(?:줘|주세요|요)?$/);
  if (m) {
    const app = findApp(m[1]);
    if (app) return { action: 'open_app', app };
    const name = m[1].trim();
    // "심심해"·"이야기 해줘" 같은 일상 말은 앱 열기가 아니다. 모르는 이름은 열기 동사일 때만 받는다.
    // "은리케이크 열어줘"처럼 호출형에 다른 낱말이 붙은 말에도 반응하지 않는다.
    const gluedWake = wakeCallForms(opts.petName).some((f) => name.startsWith(f) && name.length > f.length);
    if (name && name.length <= 12 && m[2] !== '해' && !gluedWake && !/\s시$/.test(name) && !/^(?:배달|주문|예약|결제|송금|이체)$/.test(name)) return { action: 'open_app', app: '', name };
    return null;
  }

  // 4) 앱 이름만: "네이버", "카톡", "mPOP", "넷플릭스 앱"
  const bare = text.replace(/\s*(?:앱|어플)?\s*(?:좀)?\s*(?:요|으로\s*가자|로\s*가자|가자)?$/, '').trim();
  const only = exactApp(bare);
  if (only) return { action: 'open_app', app: only };
  return null;
}

// 이름만 부르기: "은리야", "몽글아", "동치미야", "동치아"
// 부르는 말 만들기: 몽글이 → 몽글아, 코코 → 코코야.
// 은리·동치미는 끝 글자(기·미)를 떼지 않는다. 기본 이름 표시는 언제나 "은리야"다.
export function callName(name) {
  const n = (name || '은리').trim() || '은리';
  if (n === '은리') return '은리야';
  if (n === '동치미') return '동치미야';
  if (n.endsWith('이') && n.length > 1) return n.slice(0, -1) + '아';
  const last = n.charCodeAt(n.length - 1);
  const hasFinal = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return n + (hasFinal ? '아' : '야');
}
// 부르는 말(호출형)과 이름만 말한 경우를 나눈다.
// 은리는 "은리·은리야·은리아"만, 동치미는 "동치미·동치미야·동치아"만 알아듣는다.
// "딸", "딸야", "동치", "동치야" 같은 줄인 말은 일상 말 오반응이라 만들지 않는다.
export function wakeCallForms(name) {
  const n = (name || '은리').trim() || '은리';
  const forms = [callName(n), '은리야', '은리아', '몽글아', '동치미야', '동치아'];
  if (n !== '은리' && n !== '동치미') {
    const stem = n.endsWith('이') && n.length > 1 ? n.slice(0, -1) : n;
    forms.push(stem + '야', stem + '이야', n + '야', n + '아');
  }
  return [...new Set(forms)].sort((a, b) => b.length - a.length);
}
export function wakeBareForms(name) {
  const n = (name || '은리').trim() || '은리';
  const forms = [n, '은리', '몽글이', '몽글', '동치미'];
  if (n !== '은리' && n !== '동치미' && n.endsWith('이') && n.length > 1) forms.push(n.slice(0, -1));
  return [...new Set(forms)].sort((a, b) => b.length - a.length);
}
export function wakeForms(name) {
  return [...new Set([...wakeBareForms(name), ...wakeCallForms(name)])];
}
const escWake = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 한 글자씩 띄어 말해도 알아듣는다: "딸 기 야", "동 치 아".
// 단, "은리케이크"처럼 다른 낱말에 붙은 경우는 호출이 아니다(뒤 경계를 본다).
export function spacedWakePattern(form) {
  return [...String(form || '')].map(escWake).join('\\s*');
}
// 호출형 뒤에 바로 붙어도 명령으로 보는 시작 낱말 ("은리야카톡 열어줘").
// "채소" 같은 일상 낱말은 여기 없어서 "은리케이크"는 깨지 않는다.
const WAKE_CMD_STARTERS = '카카오톡|카톡|네이버|유튜브|크롬|인스타그램|인스타|교통|버스|지하철|검색|열어|켜줘|사진|카메라|날씨|시계|메모|지도|음악|설정|넷플릭스|컬리|전화|문자|메일|달력|캘린더|알람';
export function wakeRegexSource(name) {
  const call = wakeCallForms(name).map(spacedWakePattern).join('|');
  const bare = wakeBareForms(name).map(spacedWakePattern).join('|');
  return '^\\s*(?:헤이[\\s,]*|안녕[\\s,]+|야\\s+|저기[\\s,]*)?(?:(?:' + call + ')(?=$|[\\s,.!?~]|' + WAKE_CMD_STARTERS + ')|(?:' + bare + ')(?=[\\s,.!?~]*$))';
}
export function isWake(raw, petName = '은리') {
  // 기본 이름은 은리다. "몽글아"와 "동치미야", "동치아"도 계속 알아들음.
  // 띄어 말한 "딸 기 야"도 같은 호출로 본다. "은리케이크"는 붙인 낱말이라 아니다.
  const t = String(raw || '').trim()
    .replace(/^(?:헤이|안녕|야|저기)[\s,]+/, '')
    .replace(/[\s.!?,~]+/g, '');
  return wakeForms(petName).includes(t);
}
// 문장 앞의 호출형만 떼어 낸다: "은리야, 카톡 열어줘" → "카톡 열어줘"
// 띄어 말한 "은리 야 카톡 열어줘", 붙여 말한 "은리야카톡 열어줘"도 떼어 낸다.
// 이름만 있고 뒤 명령이 없으면 그대로 돌려준다(wake 판정은 isWake가 한다).
export function stripWakePrefix(raw, petName = '은리') {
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
  { id: 'rabbit', name: '루나 디자인 은결 토끼 은리', trait: '빠르게 달려가 먼저 살펴보는 성향', color: '#0f766e' },
  { id: 'bear', name: '루나 디자인 은결 토끼 은리', trait: '천천히 곁에서 챙기는 성향', color: '#0f766e' },
  { id: 'fox', name: '루나 디자인 은결 토끼 은리', trait: '눈치 빠르게 길을 찾는 성향', color: '#0f766e' },
  { id: 'owl', name: '루나 디자인 은결 토끼 은리', trait: '차분히 보고 기억하는 성향', color: '#0f766e' },
  { id: 'deer', name: '루나 디자인 은결 토끼 은리', trait: '조용히 다가와 듣는 성향', color: '#0f766e' },
  { id: 'cat', name: '루나 디자인 은결 토끼 은리', trait: '호기심 많고 재빠른 성향', color: '#0f766e' },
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

// 교통 안내: 번호·역을 말하지 않은 일반 안내는 현재 위치 근처의 버스·지하철부터 찾는다.
// 5627·구로디지털단지역 같은 출근 흐름은 그 번호나 역을 직접 말했을 때만 쓴다.
// 실제 도착 분은 키·데이터가 없어 지어내지 않는다. 지도 화면에서 바로 본다.
export const TRANSIT_STATION = '구로디지털단지역';
export const SUBWAY_DIRECTIONS = ['잠실', '신도림'];
export function parseTransit(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  // 이름만 말하면 특정 정류장·역으로 단정하지 않고 현재 위치 근처부터 찾는다.
  if (/^(?:교통|교통\s*안내|교통\s*알려줘)$/.test(t)) return { action: 'transit', step: 'nearby', mode: 'both' };
  if (/^(?:버스|버스\s*안내)$/.test(t)) return { action: 'transit', step: 'nearby', mode: 'bus' };
  if (/^(?:지하철|전철|지하철\s*안내)$/.test(t)) return { action: 'transit', step: 'nearby', mode: 'subway' };
  const subDir = /(잠실|사당|강남)/.test(t) ? '잠실' : (/(신도림|홍대|성수)/.test(t) ? '신도림' : '');
  // 역에 도착했다고 하면 방향부터 묻는다. 단, "구디 방향 잠실역 도착"처럼
  // 방향·몇 분을 묻는 도착 질문은 도착 보고가 아니므로 지하철 안내로 넘긴다.
  if (/(역에|역\s|구로디지털단지)/.test(t) && /(도착했|도착\s*했|왔어|내렸|도착이야|도착\s*$)/.test(t)
      && !/(방향|쪽|행|몇\s*분|언제|열차)/.test(t)) {
    const arrived = stationTokens(t)[0];
    return { action: 'transit', step: 'direction', station: arrived ? arrived.station : TRANSIT_STATION, subDir };
  }
  // 역 이름을 빼고 "지하철 언제 와"만 말하면 현재 위치에서 가까운 역부터 찾는다.
  // 잠실 방향처럼 방향만 말한 경우도 구로디지털단지역으로 단정하지 않는다.
  if (/(지하철|전철)/.test(t) && /(언제|몇\s*분|도착|남았|와|알려|시간표)/.test(t) && !/버스/.test(t)
      && !/(구로디지털단지|구디역|구디)/.test(t) && !/[가-힣0-9]{2,10}역/.test(t)
      && !/(잠실|사당|강남|신도림|성수|홍대|당산|까치산|시청|을지로|신설동|온수|대림|봉천|교대|서초|방배|이수|양재|수서|오금|석촌|송파|문정|모란)/.test(t)) {
    return { action: 'transit', step: 'nearby', mode: 'subway', subDir };
  }
  const noM = t.match(/(?:^|[^0-9A-Za-z])((?:[A-Za-z])?[0-9]{2,4}(?:-[0-9]{1,2})?)(?![0-9])\s*번?\s*(?:버스)?/);
  const wantsFlow = (/교통/.test(t) && !/교통\s*(?:카드|사고|량|체증|비)/.test(t))
    || (/버스/.test(t) && /지하철|전철/.test(t))
    || /가까운\s*(?:버스\s*)?정류장/.test(t)
    || /정류장/.test(t) && /역/.test(t)
    || /버스\s*(?:타고|타서|타면)/.test(t)
    || (/타고|타서/.test(t) && /지하철|전철|역/.test(t) && !!noM)
    || (/버스/.test(t) && /(언제|몇\s*분|도착|와)/.test(t) && !noM)
    || /(?:집|역|회사)(?:에|으로|로)?\s*가는\s*버스/.test(t)
    || /버스\s*(?:언제\s*와|몇\s*분)/.test(t)
    || /(?:버스\s*)?정류장\s*(?:어디|위치|지도|알려)/.test(t)
    || (/버스/.test(t) && /(알려|시간표)/.test(t) && !/(버스|교통)\s*카드/.test(t))
    || /버스\s*시간/.test(t);
  if (!wantsFlow) return null;
  // 버스 번호를 말하지 않은 일반 교통·버스 안내는 현재 위치 근처부터 찾는다.
  // 예: 잠실에 있는데 "교통 안내"를 누르면 구로디지털단지역·5627로 보내지 않는다.
  if (!noM) {
    const mode = /버스/.test(t) && /(지하철|전철)/.test(t) ? 'both'
      : /(지하철|전철)/.test(t) && !/버스/.test(t) ? 'subway'
      : /교통/.test(t) && !/버스/.test(t) ? 'both' : 'bus';
    return { action: 'transit', step: 'nearby', mode, subDir };
  }
  // 목적지가 집이면 반대 방향, 출발지가 집이면 역 방향이다("집에서 버스 타고 역"과 "버스 타고 집에"를 가른다).
  const dir = /(반대|퇴근|금천구청|독산동\s*방향|집\s*(?:에(?!서)|으로|로|까지|가|갈|가는|$))/.test(t) ? 'on' : 'guro';
  return { action: 'transit', step: 'bus', no: noM ? noM[1] : '5627', dir, station: TRANSIT_STATION, subDir };
}

// 버스 도착: "5627 언제 도착해?", "5627번 버스 몇 분 남았어", "143번 언제 와",
// "금천평생학습관 정류장 5627 구디 방향 몇 분", "독산초등학교에서 5627번 버스 구로디지털단지 방향"
// 버스 번호만 말해도, 정류장·방향이 함께 있어도 알아듣는다.
export function parseBus(raw) {
  const text = String(raw || '').trim();
  // 버스 번호만 말해도(5627, 143, 5627번, 금천08) 노선 검색·도착 화면으로 이어진다.
  const bareNo = text.match(/^([A-Za-z]?[0-9]{3,4}(?:-[0-9]{1,2})?|[가-힣]{2,4}[0-9]{1,2})\s*번?\s*(?:버스)?$/);
  if (bareNo) return { action: 'bus', no: bareNo[1], dir: '', stop: '' };
  if (!/(언제|몇\s*분|도착|남았|방향|정류장|타고|오(?:냐|니|나|는지|고\s*있)|와\??$|버스|번)/.test(text)) return null;
  const m = text.match(/(?:^|[^0-9A-Za-z가-힣])((?:[A-Za-z])?[0-9]{2,4}(?:-[0-9]{1,2})?|[가-힣]{2,4}[0-9]{1,2})(?![0-9]|\s*(?:년|월|일|시|원|개|살|층|호|분))\s*번?\s*(?:버스)?/);
  if (!m) return null;
  // "로또 번호 1부터 45까지"처럼 번이 다른 낱말(번호)에 붙은 경우는 버스가 아니다.
  const after = text.slice(m.index + m[0].length);
  const adjacent = /번|버스/.test(m[0]) || /^\s*(?:번|버스)/.test(after) || /버스\s*$/.test(text.slice(0, m.index + 1));
  const arrivalCtx = /(언제|몇\s*분|도착|방향|정류장|타고|남았)/.test(text);
  if (!adjacent && !arrivalCtx) return null;
  if (!/(버스|번)/.test(text) && !arrivalCtx) return null;
  // 정류장 이름을 함께 기억한다. 정류장 이름 속 낱말(독산초등학교의 독산)이
  // 방향으로 오인되지 않게, 방향은 정류장 이름을 뺀 나머지에서 찾는다.
  let stop = '';
  const stopM = text.match(/([가-힣0-9·]{2,24}?)\s*(?:정류장|에서)\s*(?:에서)?\s*(?:[A-Za-z]?[0-9]{2,4}|[가-힣]{2,4}[0-9]{1,2})/)
    || text.match(/([가-힣0-9·]{2,24}?)\s*정류장/);
  if (stopM) stop = stopM[1].replace(/^(?:버스|교통)\s*/, '').trim();
  const rest = stop ? text.replace(stop, ' ') : text;
  // 방향을 말했으면 함께 기억 (구디·구로디지털단지역·노온사동 = 출근 방향)
  const dir = /(구디|구로디지털|구로|노온사|회사|출근)/.test(rest) ? 'guro'
    : /(금천구청|독산동\s*방향|집\s*(?:에|으로|로|까지|가는)|퇴근|반대)/.test(rest) ? 'on' : '';
  return { action: 'bus', no: m[1], dir, stop };
}

// 지하철: 출발역·방향역 순서가 바뀌거나 줄여 써도 알아듣는다.
// "잠실역에서 구로디지털단역 방향 언제 도착해?", "구디 방향 잠실역 몇 분",
// "잠실 구디 방향 열차", "구디 방향으로 가는 잠실역 열차", "잠실역 구디행",
// "잠실역에서 구디 가는 지하철", "구디행 잠실역 몇 분 뒤"
// 방향(방향·쪽·행·가는) 바로 앞 역이 방향역이고, 다른 역이 출발역이다.
// 방향역만 네이버로 검색하면 안 되고, 출발역 도착 화면을 연다.
// 역 이름을 빼고 방향만 말하면 특정 역으로 단정하지 않는다(현재 위치 안내는 parseTransit).
const STATION_ALIASES = [
  [/구로디지털단지역|구로디지털단역|구로디지털단지|구로디지털단|구디역|구디/g, '구로디지털단지역'],
];
const BARE_STATIONS = ['잠실', '사당', '강남', '신도림', '성수', '홍대입구', '홍대', '당산', '까치산', '시청', '을지로입구', '을지로', '신설동', '온수', '대림', '신대방', '봉천', '서울대입구', '낙성대', '교대', '서초', '방배', '이수', '동작', '양재', '매봉', '도곡', '대치', '수서', '가락시장', '오금', '방이', '몽촌토성', '석촌', '송파', '문정', '장지', '복정', '모란', '구로', '영등포구청', '합정', '망원', '마포구청', '월드컵경기장', '디지털미디어시티', '증산', '새절', '응암', '역촌', '불광', '독바위', '연신내', '구파발', '지축', '삼송', '원흥', '원당', '화정', '대곡', '백석', '마두', '정발산', '주엽', '대화'];
const normStationName = (name) => {
  let n = String(name || '').trim();
  for (const [re, full] of STATION_ALIASES) if (re.test(n)) return full;
  n = n.replace(/(?:에서|으로|로|방향|쪽|행)$/, '');
  return n.endsWith('역') ? n : `${n}역`;
};
// 문장 속 역 이름들을 순서대로 찾는다(구디 같은 줄임말, 역 붙은 이름, 역 뺀 이름).
function stationTokens(t) {
  const found = [];
  const push = (index, raw) => {
    if (!raw || raw === '지하철역' || raw === '전철역') return;
    if (found.some((f) => index < f.index + f.raw.length && f.index < index + raw.length)) return;
    found.push({ index, raw, station: normStationName(raw) });
  };
  for (const m of t.matchAll(/구로디지털단지역|구로디지털단역|구로디지털단지|구로디지털단|구디역|구디/g)) push(m.index, m[0]);
  for (const m of t.matchAll(/[가-힣0-9]{2,12}역/g)) push(m.index, m[0]);
  for (const name of BARE_STATIONS) {
    let at = t.indexOf(name);
    while (at >= 0) { push(at, name); at = t.indexOf(name, at + name.length); }
  }
  return found.sort((a, b) => a.index - b.index);
}
export function parseSubway(text) {
  const t = String(text || '').trim();
  if (!/(지하철|전철|호선|열차|방향|쪽|행|가는|언제\s*(?:도착|와)|몇\s*분|도착)/.test(t)) return null;
  if (/버스/.test(t) && !/(지하철|전철|열차)/.test(t)) return null;   // 버스 방향은 parseBus
  const line = /(2호선|이호선)/.test(t) ? '2호선' : (/1호선/.test(t) ? '1호선' : (/7호선/.test(t) ? '7호선' : ''));
  const tokens = stationTokens(t);
  if (!tokens.length) return null;
  // 방향 표시(방향·쪽·행·가는) 바로 앞 역이 방향역이다.
  let dirToken = null;
  for (const tok of tokens) {
    const afterTok = t.slice(tok.index + tok.raw.length);
    if (/^\s*(?:역)?\s*(?:방향|쪽|행|으로\s*가는|로\s*가는|가는)/.test(afterTok)) { dirToken = tok; break; }
  }
  // "잠실역에서 구디 가는 지하철"처럼 방향 표시가 없어도, 에서 뒤 역이 방향역이다.
  if (!dirToken && tokens.length >= 2 && /에서/.test(t.slice(tokens[0].index, tokens[1].index))) {
    dirToken = tokens[1];
  }
  const others = tokens.filter((tok) => tok !== dirToken && tok.station !== (dirToken && dirToken.station));
  if (dirToken && others.length) {
    return { action: 'subway', station: others[0].station, line, dir: dirToken.station };
  }
  // 역이 하나뿐이면 그 역이 출발역이고, 방향 낱말이 따로 있으면 함께 기억한다.
  const station = tokens[0].station;
  if (dirToken && !others.length) {
    // 방향만 말한 경우: 출발역을 단정하지 않고 현재 위치 가까운 역부터 찾는다.
    return { action: 'transit', step: 'nearby', mode: 'subway', subDir: dirToken.station.replace(/역$/, '') };
  }
  const rest = t.slice(tokens[0].index + tokens[0].raw.length);
  const dm = rest.match(/(잠실|성수|을지로|신도림|사당|강남|홍대|당산|까치산|외선|내선|시청|신설동|온수)\s*(?:방향|쪽|행|가는)/);
  return { action: 'subway', station, line, dir: dm ? normStationName(dm[1]) : '' };
}


// 장소 검색: "맛집", "주변 맛집", "근처 카페"는 현재 위치 주변으로 찾고,
// "잠실 맛집", "잠실역 맛집 찾아줘"처럼 장소 이름을 말하면 그 장소로 찾는다.
// 현재 위치를 말하지 않았는데 특정 동네로 단정하지 않는다.
export const PLACE_CATEGORIES = ['맛집', '카페', '식당', '음식점', '병원', '동물병원', '치과', '피부과', '약국', '편의점', '주차장', '화장실', '은행', '영화관', '노래방', '술집', '미용실', '마트', '시장', '빵집', '베이커리', '꽃집', '서점', '헬스장', 'PC방', '찜질방', '호텔', '모텔', '주유소', '충전소', '세탁소'];
export function parsePlace(text) {
  const t = String(text || '').trim().replace(/[.!?]+$/, '');
  if (!t || /(영상|유튜브|노래\s*추천|영화\s*추천)/.test(t)) return null;
  // "은행 가야겠다", "카페에서 공부해야겠다" 같은 혼잣말은 장소 검색이 아니다.
  if (/(겠다|싶어|싶다|해야겠다|가야겠다)/.test(t) && !/(검색|찾아|추천|주변|근처)/.test(t)) return null;
  const cat = PLACE_CATEGORIES.find((c) => t.includes(c));
  if (!cat) return null;
  const hasTrigger = /(검색|찾아|주변|근처|어디|추천|있어|있나|알려)/.test(t);
  // "맛집"만, "잠실 맛집"처럼 짧게 말해도 장소 검색으로 알아듣는다.
  const shortAsk = t.replace(/\s+/g, '').length <= cat.length + 8;
  if (!hasTrigger && !shortAsk) return null;
  const nearbyWord = /(주변|근처|현재\s*위치|여기|내\s*주변|가까운)/.test(t);
  let area = t
    .replace(/검색해\s*줘|검색해|검색|찾아\s*줘|찾아줘|찾아|추천해\s*줘|추천|알려\s*줘|알려줘|알려|어디\s*있어|어디|있어|있나|주변|근처|현재\s*위치|가까운|에서|으로|로|좀/g, ' ')
    .replace(cat, ' ')
    .replace(/\s+/g, ' ').trim();
  if (/^(?:네이버|지도)$/.test(area)) area = '';
  if (area && area.length <= 12 && !nearbyWord && !/(겠다|싶어|싶다|해요|합니다|공부|가자|갈래)/.test(area)) {
    return { action: 'place_search', query: `${area} ${cat}`, category: cat, area, nearby: false };
  }
  return { action: 'place_search', query: cat, category: cat, area: '', nearby: true };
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
// 현재 위치 좌표를 중심에 둔 가까운 버스 정류장·지하철역 검색.
// 좌표가 없거나 범위를 벗어나면 빈 문자열을 돌려, 엉뚱한 역으로 안내하지 않는다.
export function nearbyTransitUrl(kind, latitude, longitude) {
  const lat = Number(latitude), lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return '';
  const query = kind === 'subway' ? '지하철역' : '버스정류장';
  return `https://maps.apple.com/?q=${encodeURIComponent(query)}&sll=${lat.toFixed(6)},${lng.toFixed(6)}&z=16`;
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
    .replace(/토스트|토스카나|페이지|페이스북|페이스타임|페이퍼|페이징|페이크|페이튼|타로\s*카드|포토\s*카드|카드\s*뉴스|카드\s*게임|인증샷|은행나무|코인\s*노래|주식\s*회사/g, ' ');
  return /(금융|은행|뱅크|뱅킹|증권|카드|결제|비밀번호|암호|비밀|잠금|투자|개인정보|통장|납부|세금|인증|보안|송금|이체|계좌|잔액|토스|mpop|페이|지갑|월렛|티머니|신분증|주민증|면허증|운전면허|여권|금고|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|바이낸스|코인베이스|보험|연금|신한|원큐|우체국|캐피탈|자산운용|홈택스|정부24|패스앱|패스|생명보험|손해보험|삼성생명|교보생명|한화생명|미래에셋생명|동양생명|흥국생명|라이나생명|현대해상|메리츠화재|삼성화재|흥국화재|주식|코인|암호화폐|가상자산|키체인|패스워드|패스\s*코드|오티피|토큰|주민\s*등록|건강보험|핀\s*번호|화면\s*잠금|잠금\s*폴더|1password|otp|\bpin\b|authenticator|bitwarden|lastpass|keepass|paypal|venmo|메타마스크|이더리움|솔라나|대출|적금|예금|청약|펀드|신용|국세청|관세청|세무|환전|외환|할부|금융인증서|공동인증서|wallet|bank|payment|securities|password|finance|invest|trading|crypto|vault|keychain|\bpass\b|\bkb\b|kb국민|kb페이|kbpay|\birp\b|\bisa\b)/i.test(t);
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
  if (act === 'wave' || act === 'sit' || act === 'stretch') return 'happy';
  if (act === 'look') return 'think';
  if (act === 'sleep') return 'idle';
  if (mode === 'walk') return run ? 'happy' : (['think', 'happy', 'listen'].includes(mood) ? mood : 'idle');
  return ['happy', 'think', 'listen', 'surprised'].includes(mood) ? mood : 'idle';
}


// ---------- 공통 대파 AI 핵심 v11: 움직임·자율 행동 (무파·은리·루나 공통) ----------
// 기기별 화면(삼성 오버레이·아이폰 화면 안·웹 안내)이 달라도 같은 곡선과
// 같은 행동 선택 규칙을 쓰게 순수 함수로 둔다. 시뮬레이션으로 검사할 수 있다.
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
// 점프 가로 이동: 출발·도착 모두 부드럽게 가속·감속한다(급출발·급정지 없음).
export function jumpEase(p) { const t = clamp01(p); return t * t * (3 - 2 * t); }
// 점프 높이: 정점은 조금 일찍 지나고 내려올 때 중력처럼 빨라진다.
export function jumpLift(p, h) {
  const t = clamp01(p);
  return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 1.12) * (Number.isFinite(h) ? h : 0);
}
// 점프 눌림·늘어남: 출발·착지에서 눌리고 정점에서 늘어난다. 단계가 끊기지 않는다.
export function jumpSquash(p) {
  const c = Math.cos(2 * Math.PI * clamp01(p));
  return { sx: 1 + 0.065 * c, sy: 1 - 0.075 * c };
}
// 착지 눌림: 닿는 순간 가장 눌리고, 살짝 되튀어 늘어난 뒤 가라앉는다(감쇠 진동).
export function landSquash(t) {
  const x = clamp01(t);
  const d = Math.exp(-3.2 * x) * Math.cos(2 * Math.PI * 1.15 * x);
  return { sx: 1 + 0.075 * d, sy: 1 - 0.09 * d, lift: -2.2 * Math.max(0, d) };
}
// 속도 접근: 목표 속도에 지수 곡선으로 붙어 가속·감속에 꺾임이 없다.
export function approachSpeed(cur, wanted, dt, rate = 4) {
  const k = Math.min(1, Math.max(0, (Number.isFinite(dt) ? dt : 0) * rate));
  return cur + (wanted - cur) * k;
}
// 쉬는 시간: 대개 0.9~2.2초, 가끔(15%) 2.6~4.2초 길게 쉰다. 기계처럼 일정하지 않다.
export function restDuration(rand = Math.random) {
  return rand() < 0.15 ? 2600 + rand() * 1600 : 900 + rand() * 1300;
}
// 자율 행동 고르기: 직전 행동은 비중을 1/4로 줄여 같은 행동이 연달아 나오지 않게 한다.
export function chooseAliveKind(kinds, lastKind = '', rand = Math.random) {
  const weighted = (kinds || []).map(([k, w]) => [k, k === lastKind ? w * 0.25 : w]);
  const total = weighted.reduce((sum, [, w]) => sum + w, 0);
  if (!total) return 'walk';
  let r = rand() * total;
  for (const [k, w] of weighted) { if (r < w) return k; r -= w; }
  return weighted[weighted.length - 1][0];
}

// 자리 머무르기: 클릭한 곳·아이콘 곁에 도착하면 바로 원래 자리로 돌아가지 않는다.
// 머무는 동안에는 둘러보기·앉기·기지개·손흔들기만 하고, 오래 쉰 뒤에야 천천히 복귀한다.
export const PLACE_STAY_MS = 10000;
export function stayKinds(kinds) {
  return (kinds || []).filter(([k]) => ['sit', 'look', 'wave', 'stretch', 'sleep'].includes(k));
}

// 이동 방식(공통 핵심): 가까우면 걸어가고, 보통 거리는 뛰어가고,
// 너무 멀거나(420px 초과) 급히 눌러 줘야 하는 업무일 때만 날아간다.
// 높이 차이(40px 초과)는 점프/블록 점프점프로 오른다.
export function planTravel(dx, dy, { urgent = false } = {}) {
  const adx = Math.abs(Number.isFinite(dx) ? dx : 0);
  const ady = Math.abs(Number.isFinite(dy) ? dy : 0);
  const dist = Math.hypot(adx, ady);
  if (dist < 10) return { mode: 'stay', ground: 'none', jump: false, fly: false, dist };
  // v248: 급한 일(urgent)이라도 화면 안에서는 날아가지 않는다(순간이동처럼 보였다). 아주 먼 거리만 날아간다.
  const fly = dist > 720;
  if (fly) return { mode: 'fly', ground: 'none', jump: false, fly: true, dist };
  // 세로로 멀리 갈 때도 점프(날기)로 가지 않는다. 거리 전체로 걷기·뛰기를 정해야
  // 위로 갈 때 뒷모습으로 느리게 걷거나, 세로 이동만 날아가 버리지 않는다.
  const ground = (adx < 10 && ady <= 40) ? 'none' : (urgent || dist > 200) ? 'run' : 'walk';
  const jump = ady > 40;
  return { mode: ground === 'none' ? 'jump' : ground, ground, jump, fly: false, dist };
}


// ---------- 공통 대파 AI 기능 확장 (무파·은리·루나, 쓰이는 곳에 맞게 열기) ----------
// 같은 기능을 공통 핵심에 올리고, 표면(surface)마다 필요한 것만 연다.
// mupa: 삼성 패드·폰 오버레이 / dalgi: 아이폰 화면 안 테스트 / luna: 웹 안내
export const DAEPA_FEATURES = {
  mupa: { worldclock: true, calendar: true, timer: true, calc: true, datetime: true, play: true, quiet: true, unit: true, dday: true, habit: true, today: true, shopping: true, todo: true, pick: true, weather: true, rest: true, companion: true, transit: true, overlayTap: true, iconGuide: true, webGuide: false, deviceFrame: false },
  dalgi: { worldclock: true, calendar: true, timer: true, calc: true, datetime: true, play: true, quiet: true, unit: true, dday: true, habit: true, today: true, shopping: true, todo: true, pick: true, weather: true, rest: true, companion: true, transit: true, overlayTap: false, iconGuide: true, webGuide: false, deviceFrame: true },
  luna: { worldclock: true, calendar: true, timer: true, calc: true, datetime: true, play: true, quiet: true, unit: true, dday: true, habit: true, today: true, shopping: true, todo: true, pick: true, weather: true, rest: true, companion: true, transit: false, overlayTap: false, iconGuide: false, webGuide: true, deviceFrame: false },
};
export function featureEnabled(surface, feature) {
  return !!(DAEPA_FEATURES[surface] && DAEPA_FEATURES[surface][feature]);
}
const KO_NUM = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 스물: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90, 백: 100, 하나: 1, 둘: 2, 셋: 3, 넷: 4, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 };
function koNumber(v) {
  if (/^\d+(?:\.\d+)?$/.test(v)) return Number(v);
  return KO_NUM[v] || null;
}
// 타이머: "5분 뒤에 알려줘", "30초 타이머 맞춰줘", "타이머 취소", "타이머 몇 분 남았어"
export function parseTimer(text) {
  const t = String(text || '').trim();
  if (/타이머\s*(?:취소|꺼|끄|지워|없애)/.test(t) || /알림\s*취소/.test(t)) return { action: 'timer_cancel' };   // 맨 "알림 꺼줘"는 기기 알림 안내다
  // 뽀모도로·집중 타이머: 25분 집중을 기본으로, 분을 말하면 그만큼 맞춘다.
  const pomo = t.match(/^(?:뽀모도로|집중\s*타이머)\s*(\d{1,3})?\s*분?\s*(?:시작해줘|시작해|시작|맞춰줘|맞춰|켜줘|켜|해줘)?$/);
  if (pomo) {
    const min = pomo[1] ? Math.min(180, Math.max(1, Number(pomo[1]))) : 25;
    return { action: 'timer_set', ms: min * 60000, label: `집중 ${min}분`, task: '쉬어 가기' };
  }
  if (/타이머/.test(t) && /(남았|얼마|몇\s*분|몇\s*초)/.test(t)) return { action: 'timer_left' };
  // 정해진 시각 알람은 웹 화면에서 아이폰 알람을 만들 수 없다. 지어내지 않고 안내한다.
  const alarm = t.match(/(오전|오후|아침|저녁|밤|새벽)?\s*(\d{1,2})시(?:\s*(\d{1,2})분|\s*(반))?\s*(?:에)?\s*(?:깨워|알람|알려|말해)/);
  const alarmRev = t.match(/^알람\s*(오전|오후|아침|저녁|밤)?\s*(\d{1,2})시(?:\s*(\d{1,2})분|\s*(반))?/);
  if (alarm || alarmRev || /^알람\s*(?:맞춰|켜|설정)/.test(t) || /^(?:내일\s*)?(?:아침|새벽)에?\s*깨워(?:줘|주세요)?$/.test(t)) {
    const al = alarm || alarmRev;
    return { action: 'alarm_guide', label: al ? `${al[1] ? al[1] + ' ' : ''}${al[2]}시${al[3] ? ' ' + al[3] + '분' : al[4] ? ' 반' : ''}` : '' };
  }
  if (/^(?:타이머|알림)\s*(?:맞춰|켜|설정해)(?:줘|주세요)?$/.test(t)) return { action: 'timer_ask' };
  // "타이머 5분 맞춰줘", "타이머 1시간 30분"처럼 타이머가 앞에 와도 받는다.
  const pre = t.match(/^타이머\s+(.+?)(?:\s*(?:맞춰|켜|설정해)(?:줘|주세요)?)?$/);
  if (pre && /(시간|분|초)/.test(pre[1])) {
    const inner = parseTimer(pre[1] + ' 타이머');
    if (inner && inner.action === 'timer_set') return inner;
  }
  // 복합 시간: "1시간 30분 뒤에 알려줘", "1시간 반 뒤에 알려줘", "2시간 15분 30초 타이머"
  const trig = t.match(/(뒤|후|타이머|알람|알려|깨워|말해|맞춰)/);
  if (!trig) return null;
  if (/^반\s*시간\s*(?:뒤|후|타이머)/.test(t)) return { action: 'timer_set', ms: 1800000, label: '반 시간' };
  const head = t.slice(0, trig.index);
  const segRe = /(\d+(?:\.\d+)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스물|서른|마흔|쉰|예순|일흔|여든|아흔|백)\s*(시간|분|초)(\s*반)?/g;
  let ms = 0, parts = [], m;
  while ((m = segRe.exec(head))) {
    const n = koNumber(m[1]);
    if (!n) continue;
    const unitMs = m[2] === '시간' ? 3600000 : m[2] === '분' ? 60000 : 1000;
    ms += n * unitMs + (m[3] ? unitMs / 2 : 0);
    parts.push(`${m[1]}${m[2]}${m[3] ? ' 반' : ''}`);
  }
  if (!parts.length || ms <= 0) return null;
  // 시간 표현 뒤에 다른 명령이 붙으면(예: "30분 동안 조용히") 타이머로 보지 않는다.
  if (!/^(?:\s*(?:뒤|후|타이머|알람|으로|로))?\s*(?:에)?\s*(?:알려|깨워|말해|타이머|알람|맞춰)/.test(t.slice(head.length))
    && !/(?:뒤|후)에\s*.+?(?:라고|다고)\s*(?:알려|말해|해)/.test(t)) return null;
  const label = parts.join(' ');
  if (ms < 3000 || ms > 12 * 3600000) return { action: 'timer_set', ms: 0, label };
  // "30분 뒤에 빨래 걷으라고 알려줘"는 할 일을 함께 기억해 그때 말해 준다.
  const taskM = t.match(/(?:뒤|후)에\s*(.+?)\s*(?:라고|다고)\s*(?:알려|말해|해)/);
  let task = taskM ? taskM[1].trim().slice(0, 40) : '';
  if (task && !/(?:기|것)$/.test(task)) task = task.endsWith('으') ? task.slice(0, -1) + '기' : task + '기';
  return task ? { action: 'timer_set', ms: Math.round(ms), label, task } : { action: 'timer_set', ms: Math.round(ms), label };
}
// 계산: "3 더하기 4", "12 곱하기 3", "10 나누기 4", "7 빼기 2", "3+4", "200의 10퍼센트"
const CALC_NUM = '(?:-?\\d[\\d,]*(?:\\.\\d+)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스물|서른|마흔|쉰|예순|일흔|여든|아흔|백|하나|둘|셋|넷|삼|사|오|육|칠|팔|구|십)';
function calcNumber(v) {
  const t = String(v).replace(/,/g, '');
  return /^\d/.test(t) || t.startsWith('-') ? Number(t) : koNumber(t);
}
function amountWon(v, unit) {
  const n = Number(String(v).replace(/,/g, ''));
  return unit === '억' ? n * 100000000 : unit === '만' ? n * 10000 : unit === '천' ? n * 1000 : n;
}
export function parseCalc(text) {
  const t = String(text || '').trim().replace(/(?:은|는|이|가)?\s*(?:얼마|몇|뭐)?\s*(?:야|예요|이에요|인가요)?\s*\??$/, '').trim();
  // 부가세: "10만원 부가세 얼마"는 10퍼센트를 계산해 준다(세금 신고 안내는 하지 않는다).
  let vm = t.match(/^(\d[\d,]*)\s*(억|만|천)?\s*원?(?:의)?\s*부가세(?:는|가)?\s*(?:얼마|알려줘|계산해줘)?$/);
  if (vm) {
    const base = amountWon(vm[1], vm[2] || '');
    return { action: 'calc', expr: `${vm[1]}${vm[2] || ''}원의 부가세(10퍼센트)`, result: base * 0.1, resultLabel: `${formatCalcResult(base * 0.1)}원 (합계 ${formatCalcResult(base * 1.1)}원)` };
  }
  // 팁: "50000원 팁 10퍼센트", "팁 15퍼센트 40000원" (금액이 없으면 되묻는다)
  vm = t.match(/^(\d[\d,]*)\s*(억|만|천)?\s*원?(?:의)?\s*팁\s*(\d+(?:\.\d+)?)\s*(?:퍼센트|%)$/)
    || t.match(/^팁\s*(\d+(?:\.\d+)?)\s*(?:퍼센트|%)\s*(\d[\d,]*)\s*(억|만|천)?\s*원?$/);
  if (vm) {
    const swapped = /^팁/.test(t);
    const base = amountWon(swapped ? vm[2] : vm[1], (swapped ? vm[3] : vm[2]) || '');
    const pct = Number(swapped ? vm[1] : vm[3]);
    if (base > 0 && pct >= 0 && pct <= 100) {
      const tip = base * pct / 100;
      return { action: 'calc', expr: `${formatCalcResult(base)}원의 팁 ${pct}퍼센트`, result: tip, resultLabel: `${formatCalcResult(tip)}원 (합계 ${formatCalcResult(base + tip)}원)` };
    }
  }
  if (/^(?:부가세|팁)(?:\s*(?:계산해줘|계산|얼마|알려줘))?$/.test(t)) {
    return { action: 'calc', expr: t, result: null, error: '금액을 함께 말해 주세요. 예를 들면 "10000원 부가세 얼마야"처럼요' };
  }
  // 할인율 역계산: "원래 10000원 지금 8000원 몇 퍼센트 할인"
  vm = t.match(/^원래\s*(\d[\d,]*)\s*(억|만|천)?\s*원?\s*(?:지금|할인가|세일가)?\s*(\d[\d,]*)\s*(억|만|천)?\s*원?\s*(?:몇\s*퍼센트\s*할인|할인율)$/);
  if (vm) {
    const before = amountWon(vm[1], vm[2] || ''), after = amountWon(vm[3], vm[4] || '');
    if (before > 0 && after >= 0 && after <= before) {
      const pct = Math.round((1 - after / before) * 1000) / 10;
      return { action: 'calc', expr: `${formatCalcResult(before)}원에서 ${formatCalcResult(after)}원으로`, result: pct, resultLabel: `${pct}퍼센트 할인` };
    }
    return { action: 'calc', expr: t, result: null, error: '할인 전 금액이 할인 후 금액보다 커야 계산할 수 있어요' };
  }
  // BMI는 숫자만 계산해 준다(건강 판단·조언은 하지 않는다). 키는 센티미터로 본다.
  vm = t.match(/^키\s*(\d{2,3}(?:\.\d+)?)\s*(?:센티|cm)?\s*몸무게\s*(\d{2,3}(?:\.\d+)?)\s*(?:킬로|kg)?\s*(?:bmi|비엠아이)?$/i);
  if (vm) {
    const h = Number(vm[1]) / 100, w = Number(vm[2]);
    if (h > 0.5 && h < 2.5 && w > 10 && w < 400) {
      return { action: 'calc', expr: `키 ${vm[1]}센티, 몸무게 ${vm[2]}킬로의 BMI`, result: Math.round((w / (h * h)) * 10) / 10 };
    }
  }
  // 제곱·제곱근·평균: "2의 10제곱", "5의 제곱", "루트 16", "10, 20, 30 평균"
  let pm = t.match(/^(-?\d+(?:\.\d+)?)\s*의\s*(\d+)\s*제곱$/);
  if (pm && Number(pm[2]) <= 30) return { action: 'calc', expr: `${pm[1]}의 ${pm[2]}제곱`, result: Math.pow(Number(pm[1]), Number(pm[2])) };
  pm = t.match(/^(-?\d+(?:\.\d+)?)\s*의\s*제곱$/);
  if (pm) return { action: 'calc', expr: `${pm[1]}의 제곱`, result: Number(pm[1]) * Number(pm[1]) };
  pm = t.match(/^(?:루트|제곱근)\s*(\d+(?:\.\d+)?)$/);
  if (pm) return { action: 'calc', expr: `루트 ${pm[1]}`, result: Math.sqrt(Number(pm[1])) };
  pm = t.match(/^([\d.,\s]+?)\s*평균$/);
  if (pm) {
    const nums = pm[1].split(/[\s,]+/).filter(Boolean).map(Number);
    if (nums.length >= 2 && nums.length <= 20 && nums.every(Number.isFinite)) {
      return { action: 'calc', expr: `${nums.join(', ')}의 평균`, result: nums.reduce((a, b) => a + b, 0) / nums.length };
    }
  }
  // "100에서 30을 빼면 얼마", "5에 3을 더하면" 같은 말투도 계산한다.
  vm = t.match(new RegExp(`^(${CALC_NUM})\\s*(?:에서|에)\\s*(${CALC_NUM})\\s*(?:을|를)?\\s*(빼면|더하면|곱하면|나누면)(?:\\s*얼마)?$`));
  if (vm) {
    const a = calcNumber(vm[1]), b = calcNumber(vm[2]);
    if (a !== null && b !== null) {
      if (vm[3] === '나누면' && b === 0) return { action: 'calc', expr: t, result: null, error: '0으로 나눌 수 없어요' };
      const opWord = { 빼면: '빼기', 더하면: '더하기', 곱하면: '곱하기', 나누면: '나누기' }[vm[3]];
      const result = vm[3] === '빼면' ? a - b : vm[3] === '더하면' ? a + b : vm[3] === '곱하면' ? a * b : a / b;
      return { action: 'calc', expr: `${vm[1]} ${opWord} ${vm[2]}`, result };
    }
  }
  // 할인: "5만원의 20퍼센트 할인하면", "50000원 20퍼센트 할인"
  let m = t.match(/^(\d[\d,]*)\s*(억|만|천)?\s*원?(?:의|에서)?\s*(\d+(?:\.\d+)?)\s*(?:퍼센트|%|프로)\s*할인/);
  if (m) {
    const base = amountWon(m[1], m[2] || ''), pct = Number(m[3]);
    return { action: 'calc', expr: `${m[1]}${m[2] || ''}원의 ${m[3]}퍼센트 할인한 값`, result: base * (100 - pct) / 100 };
  }
  // 나눠 내기: "4명이서 6만원 나누면 얼마씩"
  m = t.match(/^(\d+)\s*명(?:이서|이|끼리)?\s*(\d[\d,]*)\s*(억|만|천)?\s*원?\s*(?:나누면|나눠|나누기|더치페이)/);
  if (!m) { const rev = t.match(/^(\d[\d,]*)\s*(억|만|천)?\s*원?(?:을|를)?\s*(\d+)\s*명(?:이|이서|끼리)?\s*(?:나눠\s*내면|나누면|나눠|더치페이)/);
    if (rev) m = [rev[0], rev[3], rev[1], rev[2]]; }
  if (m && Number(m[1]) > 0) {
    const total = amountWon(m[2], m[3] || '');
    return { action: 'calc', expr: `${m[2]}${m[3] || ''}원을 ${m[1]}명이 나눈 값`, result: total / Number(m[1]) };
  }
  m = t.match(new RegExp(`^(${CALC_NUM})\\s*의\\s*(\\d+(?:\\.\\d+)?)\\s*(?:퍼센트|%|프로)$`));
  if (m) {
    const a = calcNumber(m[1]), b = Number(m[2]);
    if (a === null) return null;
    return { action: 'calc', expr: `${m[1]}의 ${m[2]}퍼센트`, result: a * b / 100 };
  }
  // 연쇄 계산: "3 더하기 4 곱하기 5"는 곱하기·나누기를 먼저 한다. 쉼표·한글 숫자도 받는다.
  const chain = t.match(new RegExp(`^${CALC_NUM}(?:\\s*(?:더하기|빼기|곱하기|나누기|\\+|-|x|X|\\*|\\/)\\s*${CALC_NUM})+$`));
  if (!chain) return null;
  const toks = t.match(new RegExp(`${CALC_NUM}|더하기|빼기|곱하기|나누기|\\+|-|x|X|\\*|\\/`, 'g'));
  const nums = [], ops = [];
  toks.forEach((tok, i) => { if (i % 2 === 0) nums.push(calcNumber(tok)); else ops.push(tok); });
  if (nums.some((n) => n === null || !Number.isFinite(n))) return null;
  const normOp = (op) => op === '더하기' || op === '+' ? '+' : op === '빼기' || op === '-' ? '-'
    : op === '곱하기' || op === 'x' || op === 'X' || op === '*' ? '*' : '/';
  // 곱하기·나누기 먼저
  const vals = [nums[0]], restOps = [];
  for (let i = 0; i < ops.length; i++) {
    const op = normOp(ops[i]);
    if (op === '*' || op === '/') {
      if (op === '/' && nums[i + 1] === 0) return { action: 'calc', expr: t, result: null, error: '0으로 나눌 수 없어요' };
      vals[vals.length - 1] = op === '*' ? vals[vals.length - 1] * nums[i + 1] : vals[vals.length - 1] / nums[i + 1];
    } else { restOps.push(op); vals.push(nums[i + 1]); }
  }
  let result = vals[0];
  restOps.forEach((op, i) => { result = op === '+' ? result + vals[i + 1] : result - vals[i + 1]; });
  const expr = toks.map((tok, i) => (i % 2 === 1 ? ({ '+': '더하기', '-': '빼기', '*': '곱하기', '/': '나누기' })[normOp(tok)] : tok)).join(' ');
  return { action: 'calc', expr, result };
}
export function formatCalcResult(v) {
  if (!Number.isFinite(v)) return '';
  const r = Math.round(v * 10000) / 10000;
  return Number.isInteger(r) ? String(r) : String(r);
}
// 날짜·시간: "오늘 며칠이야", "무슨 요일이야", "지금 몇 시야"
export function parseDateTime(text) {
  const t = String(text || '').trim();
  // "지금부터 3시간 뒤 몇 시야", "30분 뒤 몇 시"는 그 시각을 계산해 준다(타이머 아님).
  const off = t.match(/^(?:지금부터\s*)?(\d{1,3})\s*(시간|분)\s*(?:뒤|후)(?:에는|에는요|은|는)?\s*몇\s*시(?:야|예요|인가요)?$/);
  if (off) {
    const n = Number(off[1]);
    return { action: 'datetime', kind: 'time', offsetDays: 0, offsetMs: n * (off[2] === '시간' ? 3600000 : 60000), label: `${n}${off[2]} 뒤` };
  }
  // "오늘부터 100일째 되는 날"은 오늘을 1일째로 센다.
  const nth = t.match(/^(?:오늘부터\s*)?(\d{1,4})\s*일째(?:\s*되는\s*날)?(?:은|는)?\s*(?:언제야|며칠이야|언제|며칠)?$/);
  if (nth && Number(nth[1]) >= 1 && Number(nth[1]) <= 3650) {
    return { action: 'datetime', kind: 'date', offsetDays: Number(nth[1]) - 1, label: `${nth[1]}일째 되는 날` };
  }
  // "30일 후 날짜", "100일 뒤는 며칠", "2주 뒤 며칠이야" — 오늘 날짜로 답하면 틀리므로 간격을 함께 돌려준다.
  let m = t.match(/(\d+)\s*(일|주)\s*(?:뒤|후)(?:는|은)?\s*(?:며칠|날짜|무슨\s*요일|요일)?/);
  if (m && /(며칠|날짜|요일)/.test(t)) {
    return { action: 'datetime', kind: /요일/.test(t) ? 'weekday' : 'date', offsetDays: Number(m[1]) * (m[2] === '주' ? 7 : 1) };
  }
  m = t.match(/(지난|이번|다음)\s*주\s*(월|화|수|목|금|토|일)요일\s*(?:은|는)?\s*(?:며칠|날짜)?/);
  if (m && /(며칠|날짜|요일)/.test(t)) {
    const target = '일월화수목금토'.indexOf(m[2]);
    const weekOffset = m[1] === '지난' ? -1 : m[1] === '다음' ? 1 : 0;
    return weekOffset === 1
      ? { action: 'datetime', kind: 'date', nextWeekday: target, label: `다음 주 ${m[2]}요일` }
      : { action: 'datetime', kind: 'date', weekday: target, weekOffset, label: `${m[1]} 주 ${m[2]}요일` };
  }
  const rel = /(그제|어제|오늘|내일|모레)/.test(t)
    ? { 그제: -2, 어제: -1, 오늘: 0, 내일: 1, 모레: 2 }[t.match(/(그제|어제|오늘|내일|모레)/)[1]] : 0;
  // "지하철 몇 분 남았어"·"버스 시간 알려줘"는 교통 안내라 시간 묻기로 잡지 않는다.
  if (!/(버스|지하철|전철|교통|타이머)/.test(t)
    && (/(?:지금|현재)\s*몇\s*(?:시|분)/.test(t) || /^몇\s*(?:시|분)(?:이야|야|예요|이에요|인가요|니)?$/.test(t)
      || /^(?:지금\s*|현재\s*)?시간\s*(?:알려|말해)/.test(t))) return { action: 'datetime', kind: 'time', offsetDays: 0 };
  if (/무슨\s*요일|요일\s*(?:알려|말해|이야)/.test(t)) return { action: 'datetime', kind: 'weekday', offsetDays: rel, label: ['그제','어제','오늘','내일','모레'][rel + 2] };
  if (/(?:오늘|내일|모레|어제|그제)\s*(?:며칠|날짜)|날짜\s*(?:알려|말해)/.test(t)) return { action: 'datetime', kind: 'date', offsetDays: rel, label: ['그제','어제','오늘','내일','모레'][rel + 2] };
  if (/^(?:지금\s*)?몇\s*월(?:이야|예요|인가요)?$/.test(t) || /^(?:이번\s*달은\s*)?몇\s*월(?:이야|예요|인가요)?$/.test(t)) return { action: 'datetime', kind: 'month', offsetDays: 0 };
  if (/^(?:올해는?\s*)?몇\s*년도(?:야|예요|인가요)?$/.test(t)) return { action: 'datetime', kind: 'year', offsetDays: 0 };
  if (/^(?:오늘은?\s*)?무슨\s*날(?:이야|예요|인가요)?$/.test(t)) return { action: 'datetime', kind: 'date', offsetDays: 0, label: '오늘' };
  if (/^(?:지금\s*)?(?:무슨\s*)?계절\s*(?:이야|예요|인가요|알려줘|알려)?$/.test(t)) return { action: 'datetime', kind: 'season', offsetDays: 0 };
  return null;
}
// 다음 주 해당 요일까지 남은 날수: 다음 주 월요일을 기준으로 센다.
export function daysUntilNextWeekday(from, target) {
  const cur = (from instanceof Date ? from : new Date(from)).getDay();
  const toNextMonday = ((8 - cur) % 7) || 7;
  const fromMonday = (target + 6) % 7;   // 월=0 … 일=6
  return toNextMonday + fromMonday;
}
export function weekdayOffsetDays(from, target, weekOffset = 0) {
  const cur = (from instanceof Date ? from : new Date(from)).getDay();
  const mondayShift = -((cur + 6) % 7);   // 이번 주 월요일까지
  return mondayShift + ((target + 6) % 7) + weekOffset * 7;
}
export function formatDateTime(date, kind, label = '') {
  const d = date instanceof Date ? date : new Date(date);
  const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  if (kind === 'time') {
    const h = d.getHours(), ampm = h < 12 ? '오전' : '오후', h12 = h % 12 || 12;
    return label ? `${label}는 ${ampm} ${h12}시 ${d.getMinutes()}분이에요.` : `지금은 ${ampm} ${h12}시 ${d.getMinutes()}분이에요.`;
  }
  if (kind === 'weekday') return `${label || '오늘'}은 ${days[d.getDay()]}이에요.`;
  if (kind === 'month') return `지금은 ${d.getFullYear()}년 ${d.getMonth() + 1}월이에요.`;
  if (kind === 'year') return `올해는 ${d.getFullYear()}년이에요.`;
  if (kind === 'season') { const mo = d.getMonth() + 1; const season = mo >= 3 && mo <= 5 ? '봄' : mo >= 6 && mo <= 8 ? '여름' : mo >= 9 && mo <= 11 ? '가을' : '겨울'; return `지금은 ${mo}월, ${season}이에요.`; }
  return `${label || '오늘'}은 ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${days[d.getDay()]}이에요.`;
}
// 놀이: 주사위·동전·가위바위보
export function parsePlay(text) {
  const t = String(text || '').trim();
  if (/주사위/.test(t)) {
    const cm = t.match(/(\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*개/);
    const count = cm ? Math.min(5, Math.max(1, koNumber(cm[1]) || 1)) : 1;
    return { action: 'play', kind: 'dice', count };
  }
  if (/동전/.test(t) && /(던져|뒤집|앞면|뒷면)/.test(t)) {
    const cm = t.match(/(\d+|한|두|세|네|다섯)\s*개/);
    return { action: 'play', kind: 'coin', count: cm ? Math.min(5, Math.max(1, koNumber(cm[1]) || 1)) : 1 };
  }
  const m = t.match(/가위\s*바위\s*보\s*(가위|바위|보)?/);
  if (m) return { action: 'play', kind: 'rps', user: m[1] || '' };
  return null;
}
export function playResult(kind, rand = Math.random, user = '', count = 1) {
  if (kind === 'dice') {
    const n = Math.min(5, Math.max(1, count || 1));
    const rolls = Array.from({ length: n }, () => 1 + Math.floor(rand() * 6));
    return n === 1
      ? { text: `주사위는 ${rolls[0]}이 나왔어요!`, face: 'happy', rolls }
      : { text: `주사위 ${n}개는 ${rolls.join(', ')}이 나왔어요! 합은 ${rolls.reduce((a, b) => a + b, 0)}이에요.`, face: 'happy', rolls };
  }
  if (kind === 'coin') {
    const n = Math.min(5, Math.max(1, count || 1));
    const sides = Array.from({ length: n }, () => (rand() < 0.5 ? '앞면' : '뒷면'));
    return n === 1
      ? { text: `동전은 ${sides[0]}이에요!`, face: 'happy', sides }
      : { text: `동전 ${n}개는 ${sides.join(', ')}이에요!`, face: 'happy', sides };
  }
  const hands = ['가위', '바위', '보'];
  const mine = hands[Math.floor(rand() * 3)];
  if (!user || !hands.includes(user)) return { text: `저는 ${mine}를 냈어요!`, face: 'happy', mine };
  const win = { 가위: '보', 바위: '가위', 보: '바위' };
  const outcome = mine === user ? '비겼어요' : win[user] === mine ? '이기셨어요' : '제가 이겼어요';
  return { text: `저는 ${mine}, ${outcome}!`, face: outcome === '제가 이겼어요' ? 'happy' : 'surprised', mine };
}
// 조용히 하기: 혼잣말을 잠시 멈춘다. 직접 부르면 그대로 대답한다.
export function parseQuiet(text) {
  const t = String(text || '').trim();
  if (/(조용히\s*(?:해|해줘|해\s*주세요)|말\s*걸지\s*마|혼잣말\s*(?:그만|하지\s*마))/.test(t)) return { action: 'quiet_on' };
  if (/(다시\s*말해|말\s*걸어도\s*돼|혼잣말\s*(?:해도|다시))/.test(t)) return { action: 'quiet_off' };
  return null;
}

// 단위 변환: "3킬로미터는 몇 미터", "100센티미터를 미터로 바꿔줘", "72화씨는 섭씨로 몇 도", "10평은 몇 제곱미터"
const UNIT_DEFS = [
  { key: 'km', label: '킬로미터', words: ['킬로미터', '키로미터', 'km'], group: 'len', toBase: 1000 },
  { key: 'm', label: '미터', words: ['미터', 'm'], group: 'len', toBase: 1 },
  { key: 'cm', label: '센티미터', words: ['센티미터', '센치미터', '센티', '센치', 'cm'], group: 'len', toBase: 0.01 },
  { key: 'mm', label: '밀리미터', words: ['밀리미터', 'mm'], group: 'len', toBase: 0.001 },
  { key: 'inch', label: '인치', words: ['인치', 'inch'], group: 'len', toBase: 0.0254 },
  { key: 'ft', label: '피트', words: ['피트', 'feet', 'ft'], group: 'len', toBase: 0.3048 },
  { key: 'yd', label: '야드', words: ['야드', 'yard', 'yd'], group: 'len', toBase: 0.9144 },
  { key: 'mi', label: '마일', words: ['마일', 'mile', 'mi'], group: 'len', toBase: 1609.344 },
  { key: 'kg', label: '킬로그램', words: ['킬로그램', '키로그램', 'kg'], group: 'mass', toBase: 1 },
  { key: 'g', label: '그램', words: ['그램', 'g'], group: 'mass', toBase: 0.001 },
  { key: 'lb', label: '파운드', words: ['파운드', 'lb'], group: 'mass', toBase: 0.45359237 },
  { key: 'oz', label: '온스', words: ['온스', 'ounce', 'oz'], group: 'mass', toBase: 0.028349523125 },
  { key: 'l', label: '리터', words: ['리터', 'l'], group: 'vol', toBase: 1 },
  { key: 'ml', label: '밀리리터', words: ['밀리리터', 'ml'], group: 'vol', toBase: 0.001 },
  { key: 'gal', label: '갤런', words: ['갤런', 'gallon', 'gal'], group: 'vol', toBase: 3.785411784 },
  { key: 'pyeong', label: '평', words: ['평'], group: 'area', toBase: 3.305785 },
  { key: 'sqm', label: '제곱미터', words: ['제곱미터', '헤베', '㎡', 'm2'], group: 'area', toBase: 1 },
];
function unitByWord(w) {
  const s = String(w || '').toLowerCase();
  return UNIT_DEFS.find((u) => u.words.some((x) => x.toLowerCase() === s)) || null;
}
export function parseUnit(text) {
  const t = String(text || '').trim();
  // "1년은 몇 개월", "2년은 몇 개월이야"는 달력으로 정확히 센다.
  const ym = t.match(/^(\d+(?:\.\d+)?)\s*년(?:은|는)?\s*(?:몇\s*)?개월(?:이야|예요|인가요|야)?\??$/);
  if (ym) return { action: 'unit', text: `${ym[1]}년은 ${formatCalcResult(Number(ym[1]) * 12)}개월이에요.` };
  const my = t.match(/^(\d+(?:\.\d+)?)\s*개월(?:은|는)?\s*(?:몇\s*)?년(?:이야|예요|인가요|야)?\??$/);
  if (my) return { action: 'unit', text: `${my[1]}개월은 ${formatCalcResult(Number(my[1]) / 12)}년이에요.` };
  // 복합 시간: "1시간 30분은 몇 분이야", "2시간 15분은 몇 초야"
  const cm = t.match(/^(\d+)\s*시간\s*(\d+)\s*분(?:은|는)?\s*(?:몇\s*)?(분|초|시간)(?:이야|예요|인가요|야)?\??$/);
  if (cm) {
    const totalMin = Number(cm[1]) * 60 + Number(cm[2]);
    const result = cm[3] === '분' ? totalMin : cm[3] === '초' ? totalMin * 60 : totalMin / 60;
    return { action: 'unit', text: `${cm[1]}시간 ${cm[2]}분은 ${formatCalcResult(result)}${cm[3]}이에요.` };
  }
  // 시간 단위: "1시간은 몇 분", "2주는 몇 일", "1년은 몇 일"(윤년은 해마다 달라 보통 365일로 안내)
  const tm = t.match(/^(\d+(?:\.\d+)?)\s*(시간|분|초|주|년)(?:은|는|이|가)?\s*(?:몇\s*)?(시간|분|초|일|주)(?:이야|예요|인가요|야)?\??$/);
  if (tm && tm[2] !== tm[3]) {
    const sec = { '초': 1, '분': 60, '시간': 3600, '일': 86400, '주': 604800, '년': 31536000 };
    const result = Number(tm[1]) * sec[tm[2]] / sec[tm[3]];
    const note = tm[2] === '년' || tm[3] === '년' ? ' (윤년은 366일이에요)' : '';
    const josa = /[분년시간]$/.test(tm[2]) ? '은' : '는';
    return { action: 'unit', text: `${tm[1]}${tm[2]}${josa} ${formatCalcResult(result)}${tm[3]}이에요.${note}` };
  }
  // 온도: "72화씨는 섭씨로", "25섭씨는 화씨로 몇 도"
  let m = t.match(/(-?\d+(?:\.\d+)?)\s*(?:도\s*)?(화씨|섭씨)(?:는|은|를|을)?\s*(?:도\s*)?(화씨|섭씨)(?:로|으로)?/);
  if (m && m[2] !== m[3]) {
    const v = Number(m[1]);
    const result = m[2] === '화씨' ? (v - 32) * 5 / 9 : v * 9 / 5 + 32;
    return { action: 'unit', text: `${m[1]}${m[2]}는 ${formatCalcResult(Math.round(result * 10) / 10)}${m[3]}예요.` };
  }
  if (!m) { const rev = t.match(/(화씨|섭씨)\s*(-?\d+(?:\.\d+)?)\s*도(?:는|은)?\s*(화씨|섭씨)(?:로|으로)?/);
    if (rev && rev[1] !== rev[3]) { const v = Number(rev[2]); const result = rev[1] === '화씨' ? (v - 32) * 5 / 9 : v * 9 / 5 + 32;
      return { action: 'unit', text: `${rev[2]}${rev[1]}는 ${formatCalcResult(Math.round(result * 10) / 10)}${rev[3]}예요.` }; } }
  const words = UNIT_DEFS.flatMap((u) => u.words).sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  m = t.match(new RegExp(`(-?\\d+(?:\\.\\d+)?)\\s*(${words})(?:는|은|를|을|이|가)?\\s*(?:몇\\s*)?(${words})(?:로|으로|인가요|예요|이에요|이야|야|니)?(?:\\s*(?:바꿔|변환해|알려)(?:줘|주세요)?)?\\??$`, 'i'));
  if (!m) return null;
  const from = unitByWord(m[2]), to = unitByWord(m[3]);
  if (!from || !to || from.group !== to.group || from.key === to.key) return null;
  const result = Number(m[1]) * from.toBase / to.toBase;
  const batchim = (from.label.charCodeAt(from.label.length - 1) - 0xac00) % 28 !== 0;
  return { action: 'unit', text: `${m[1]}${from.label}${batchim ? '은' : '는'} ${formatCalcResult(result)}${to.label}예요.` };
}
// 디데이: "크리스마스까지 며칠 남았어", "12월 25일까지 며칠", "2027년 1월 1일 디데이"
const DDAY_NAMED = { '크리스마스': [12, 25], '성탄절': [12, 25], '새해': [1, 1], '신정': [1, 1], '어린이날': [5, 5], '광복절': [8, 15], '개천절': [10, 3], '한글날': [10, 9], '현충일': [6, 6] };
export function parseDday(text) {
  const t = String(text || '').trim();
  let m = t.match(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일(?:까지)?\s*(?:디데이|며칠|몇\s*일|남았)/);
  if (!m) m = t.match(/디데이\s*(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/);
  if (m) {
    const month = Number(m[2]), day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { action: 'dday', label: `${month}월 ${day}일`, year: m[1] ? Number(m[1]) : 0, month, day };
  }
  for (const [name, [month, day]] of Object.entries(DDAY_NAMED)) {
    if (t.includes(name) && /(디데이|며칠|몇\s*일|남았|까지|무슨\s*요일|요일)/.test(t)) {
      // "크리스마스 무슨 요일이야"를 오늘 요일로 답하지 않는다.
      return { action: 'dday', label: name, year: 0, month, day, wantWeekday: /요일/.test(t) };
    }
  }
  return null;
}
export function formatDday(cmd, now = new Date()) {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(cmd.year || now.getFullYear(), cmd.month - 1, cmd.day);
  if (target.getMonth() !== cmd.month - 1 || target.getDate() !== cmd.day) return '그 날짜는 달력에 없어요. 다시 말해 주세요.';
  if (!cmd.year && target < base) target = new Date(now.getFullYear() + 1, cmd.month - 1, cmd.day);
  const diff = Math.round((target - base) / 86400000);
  const when = `${target.getFullYear()}년 ${target.getMonth() + 1}월 ${target.getDate()}일`;
  if (cmd.wantWeekday) return `${cmd.label}(${when})은 ${['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][target.getDay()]}이에요.`;
  if (diff === 0) return `오늘이 ${cmd.label}(${when})이에요. 디데이예요!`;
  if (diff > 0) return `${cmd.label}(${when})까지 ${diff}일 남았어요.`;
  return `${cmd.label}(${when})은 ${-diff}일 전이었어요.`;
}
// 습관 체크·오늘 기록·장보기 목록: 이 기기 안에만 저장한다. 민감한 문장은 parseLocal 앞단에서 이미 막힌다.
function tidyItem(s) {
  return String(s || '').replace(/^(?:오늘|내일)\s*/, '').replace(/\s*(?:좀|꼭)\s*$/, '').trim().slice(0, 60);
}
export function parseHabit(text) {
  const t = String(text || '').trim();
  if (/^습관\s*(?:체크|완료)(?:해줘|해|했어요)?$/.test(t)) return { action: 'list_ask', kind: 'habit' };
  if (/^(?:오늘\s*)?습관\s*(?:기록\s*)?(?:지워|비워|초기화)(?:줘|주세요)?$/.test(t)) return { action: 'habit_clear' };
  if (/습관\s*(?:목록|뭐|무엇|보여|알려|체크한\s*거|몇\s*개)/.test(t) && !/체크해/.test(t)) return { action: 'habit_list' };
  let m = t.match(/^(.+?)\s*습관\s*(?:체크|완료|했어|했다)(?:해줘|해|했어요)?$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'habit_check', item }; }
  m = t.match(/^습관\s*(?:체크|완료)\s*[:：]?\s*(.+)$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'habit_check', item }; }
  return null;
}
export function parseToday(text) {
  const t = String(text || '').trim();
  if (/^오늘\s*(?:한\s*일\s*)?기록해(?:줘|주세요)?$/.test(t)) return { action: 'list_ask', kind: 'today' };
  if (/^(?:오늘\s*)?(?:기록|한\s*일)\s*(?:다\s*|모두\s*|전부\s*)?(?:지워|비워|초기화)(?:줘|주세요)?$/.test(t)) return { action: 'today_clear' };
  if (/(?:오늘\s*)?(?:기록|한\s*일)\s*(?:보여|알려|뭐|무엇|목록)/.test(t)) return { action: 'today_list' };
  let m = t.match(/^오늘\s*기록\s*[:：]\s*(.+)$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'today_add', item }; }
  m = t.match(/^(.+?)\s*오늘\s*(?:기록|한\s*일)(?:에)?\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'today_add', item }; }
  m = t.match(/^오늘\s*(?:한\s*일\s*)?기록해(?:줘|주세요)?\s*[:：]?\s*(.+)$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'today_add', item }; }
  return null;
}
// "우유랑 계란, 빵"처럼 여러 개를 한 번에 말하면 나눠서 돌려준다.
export function splitItems(raw) {
  return String(raw || '').split(/\s*(?:이랑|랑|하고|그리고|,|·)\s*/).map((x) => tidyItem(x)).filter(Boolean).slice(0, 10);
}
export function parseShopping(text) {
  const t = String(text || '').trim();
  if (/^장보기\s*목록(?:에)?\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/.test(t)) return { action: 'list_ask', kind: 'shopping' };
  if (/장보기\s*(?:목록\s*)?(?:다\s*|모두\s*|전부\s*)?(?:비워|지워|초기화)/.test(t)) return { action: 'shopping_clear' };
  if (/장보기\s*(?:목록\s*)?(?:보여|알려|뭐|무엇|몇\s*개)/.test(t)) return { action: 'shopping_list' };
  let m = t.match(/^장보기\s*목록(?:에서)?\s*(.+?)\s*(?:빼|지워|삭제해)(?:줘|주세요)?$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'shopping_remove', item }; }
  m = t.match(/^(.+?)\s*장보기\s*목록(?:에서)?\s*(?:빼|지워|삭제해)(?:줘|주세요)?$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'shopping_remove', item }; }
  m = t.match(/^장보기\s*목록(?:에)?\s*(.+?)\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/);
  if (m) { const items = splitItems(m[1]); if (items.length) return { action: 'shopping_add', item: items[0], items }; }
  m = t.match(/^(.+?)\s*장보기\s*목록(?:에)?\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/);
  if (m) { const items = splitItems(m[1]); if (items.length) return { action: 'shopping_add', item: items[0], items }; }
  m = t.match(/^장보기\s*[:：]\s*(.+)$/);
  if (m) { const items = splitItems(m[1]); if (items.length) return { action: 'shopping_add', item: items[0], items }; }
  return null;
}

// 할 일 목록: 이 기기 안에만 저장한다. "할 일 열어줘"는 미리 알림 앱 열기라 여기서 잡지 않는다.
export function parseTodo(text) {
  const t = String(text || '').trim();
  if (/^할\s*일\s*(?:목록)?(?:에)?\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/.test(t)) return { action: 'list_ask', kind: 'todo' };
  if (/할\s*일\s*(?:목록\s*)?(?:다\s*|모두\s*|전부\s*)?(?:비워|지워|초기화)/.test(t) && !/에서/.test(t)) return { action: 'todo_clear' };
  if (/할\s*일\s*(?:목록\s*)?(?:보여|알려|뭐|무엇|몇\s*개)/.test(t)) return { action: 'todo_list' };
  let m = t.match(/^할\s*일\s*(?:목록)?(?:에서)\s*(.+?)\s*(?:빼|지워|삭제해|완료해|완료)(?:줘|주세요)?$/);
  if (m) { const item = tidyItem(m[1]); if (item) return { action: 'todo_remove', item }; }
  m = t.match(/^(.+?)\s*할\s*일\s*(?:목록)?(?:에서)?\s*(?:빼|지워|삭제해|완료했어|다\s*했어)(?:줘|주세요)?$/);
  if (m && !/^(할|오늘|내일)$/.test(m[1].trim())) { const item = tidyItem(m[1]); if (item) return { action: 'todo_remove', item }; }
  m = t.match(/^할\s*일\s*(?:목록)?(?:에)?\s*(.+?)\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/);
  if (m) { const items = splitItems(m[1]); if (items.length) return { action: 'todo_add', item: items[0], items }; }
  m = t.match(/^(.+?)\s*할\s*일\s*(?:목록)?(?:에)?\s*(?:넣어|추가해|적어)(?:줘|주세요)?$/);
  if (m) { const items = splitItems(m[1]); if (items.length) return { action: 'todo_add', item: items[0], items }; }
  return null;
}
// 뽑기: 숫자 범위나 후보 중에서 무작위로 하나 고른다. 로또·당첨 예측으로는 쓰지 않는다.
export function parsePick(text) {
  const t = String(text || '').trim();
  if (/(로또|당첨|복권)/.test(t)) return null;
  let m = t.match(/(\d+)\s*(?:부터|에서|~|-)\s*(\d+)\s*(?:까지)?\s*(?:숫자\s*)?(?:(\d+|한|두|세|네|다섯)\s*개\s*)?(?:뽑아|골라|정해)/);
  if (m) {
    const lo = Math.min(Number(m[1]), Number(m[2])), hi = Math.max(Number(m[1]), Number(m[2]));
    const count = m[3] ? Math.min(10, koNumber(m[3]) || 1) : 1;
    if (hi - lo <= 10000 && count <= hi - lo + 1) return { action: 'pick', lo, hi, count };
    return null;
  }
  m = t.match(/^(.+?)\s*(?:중에서|중에|중)\s*(?:하나\s*)?(?:뽑아|골라|정해)(?:줘|주세요)?$/);
  if (m) {
    let options = m[1].replace(/^(?:점심|저녁|아침|오늘|내일)?\s*(?:메뉴|후보)\s+/, '').split(/\s*(?:,|·|이랑|랑|하고|또는|아니면)\s*/).map((x) => x.trim()).filter(Boolean);
    // "김밥 라면 중에 골라줘"처럼 쉼표 없이 띄어 말해도 후보로 본다(일상 낱말은 빼고).
    if (options.length === 1) {
      const spaced = options[0].split(/\s+/).filter(Boolean);
      if (spaced.length >= 2 && spaced.length <= 4 && spaced.every((x) => x.length <= 10 && !/^(오늘|내일|점심|저녁|아침|메뉴|후보|뭐|것|거)$/.test(x))) options = spaced;
    }
    if (options.length >= 2 && options.length <= 12 && options.every((x) => x.length <= 20)) {
      return { action: 'pick', options };
    }
  }
  return null;
}
export function pickResult(cmd, rand = Math.random) {
  if (cmd && Array.isArray(cmd.options) && cmd.options.length) {
    const chosen = cmd.options[Math.min(cmd.options.length - 1, Math.floor(rand() * cmd.options.length))];
    return { text: `뽑힌 건 "${chosen}"이에요!`, face: 'happy', chosen };
  }
  const lo = cmd && Number.isFinite(cmd.lo) ? cmd.lo : 1;
  const hi = cmd && Number.isFinite(cmd.hi) ? cmd.hi : 10;
  const count = Math.min(10, Math.max(1, (cmd && cmd.count) || 1));
  if (count > 1) {
    const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const picks = [];
    while (picks.length < count && pool.length) picks.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    picks.sort((a, b) => a - b);
    return { text: `${lo}부터 ${hi}까지 중에서 ${picks.join(', ')}이 뽑혔어요!`, face: 'happy', chosen: picks };
  }
  const chosen = lo + Math.floor(rand() * (hi - lo + 1));
  return { text: `${lo}부터 ${hi}까지 중에서 ${chosen}이 뽑혔어요!`, face: 'happy', chosen };
}

// 날씨: 실제 기온·강수량은 지어내지 않는다. 검색 화면을 열어 확인하게 한다.
export function parseWeather(text) {
  const t = String(text || '').trim();
  if (/(열어|켜|실행|검색해|찾아)/.test(t)) return null;   // 앱 열기·검색 명령은 그쪽으로
  let m = t.match(/^(오늘|내일|모레|지금|주말|이번\s*주|다음\s*주)?\s*날씨\s*(?:어때|알려줘|알려|말해줘|말해|궁금해|봐줘)?$/);
  if (m) return { action: 'weather_search', query: `${(m[1] || '오늘').replace(/\s+/g, ' ')} 날씨` };
  // 장소 이름을 함께 말하면 그 장소 날씨로 찾는다. 현재 위치로 단정하지 않는다.
  m = t.match(/^(오늘|내일|모레)?\s*([가-힣0-9]{2,12}(?:역|동|구|시)?)\s+(오늘|내일|모레)?\s*날씨\s*(?:어때|알려줘|알려|말해줘|말해|궁금해|봐줘)?$/)
    || t.match(/^([가-힣0-9]{2,12}(?:역|동|구|시)?)\s+날씨\s*(?:어때|알려줘|알려|말해줘|말해|궁금해|봐줘)?$/);
  if (m) {
    const area = (m[2] || m[1] || '').trim();
    const day = [m[1], m[3]].find((d) => /^(오늘|내일|모레)$/.test(d || '')) || '';
    if (area && !/^(오늘|내일|모레|지금|주말)$/.test(area)) {
      return { action: 'weather_search', query: `${area} ${day ? day + ' ' : ''}날씨`.replace(/\s+/g, ' ') };
    }
  }
  m = t.match(/^(오늘|내일|모레)\s*(?:비|눈)\s*(?:와|와요|올까|오나|내려|내릴까)/);
  if (m) return { action: 'weather_search', query: `${m[1]} 날씨` };
  if (/우산\s*(?:챙겨|필요|가져)/.test(t)) return { action: 'weather_search', query: '오늘 날씨' };
  return null;
}
// 쉬어가기: 스트레칭·눈 운동·호흡·물 마시기처럼 가벼운 휴식 안내만 한다(의료 조언 아님).
export function parseRest(text) {
  const t = String(text || '').trim();
  if (/(열어|켜|실행|검색해|찾아|습관|체크)/.test(t)) return null;
  if (/(?:야겠다|겠다|싶어|싶다)$/.test(t)) return null;   // "쉬어야겠다"는 혼잣말이라 명령이 아니다
  if (/어깨\s*(?:풀|운동|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'shoulder' };
  if (/손가락\s*(?:운동|풀|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'finger' };
  if (/발목\s*(?:운동|풀|스트레칭|돌리기)/.test(t)) return { action: 'rest_guide', kind: 'ankle' };
  if (/손목\s*(?:운동|풀|스트레칭|돌리기)/.test(t)) return { action: 'rest_guide', kind: 'wrist' };
  if (/허리\s*(?:운동|풀|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'waist' };
  if (/다리\s*(?:운동|풀|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'legs' };
  if (/(?:^|\s)목\s*(?:운동|풀|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'neck' };   // 손목·발목의 목으로 새지 않게
  if (/^(?:자세\s*(?:바로잡자|바로\s*잡아줘|바로잡아줘|바로잡기|교정해줘|교정|바르게\s*앉자|바로\s*앉자)|허리\s*펴자)$/.test(t)) return { action: 'rest_guide', kind: 'posture' };
  if (/등\s*(?:풀|운동|스트레칭)/.test(t)) return { action: 'rest_guide', kind: 'back' };
  if (/^손\s*(?:씻자|씻어줘|씻기|씻어)$/.test(t)) return { action: 'rest_guide', kind: 'handwash' };
  if (/^눈\s*감고\s*(?:쉬자|쉬어|쉴래|쉬기|쉬어줘)$/.test(t)) return { action: 'rest_guide', kind: 'eyes' };
  if (/스트레칭/.test(t)) return { action: 'rest_guide', kind: 'stretch' };
  if (/눈\s*운동|눈\s*쉬/.test(t)) return { action: 'rest_guide', kind: 'eyes' };
  if (/호흡|명상|숨\s*고르기|^(?:깊게\s*)?숨\s*(?:쉬자|쉬어\s*보자|쉬어)$/.test(t)) return { action: 'rest_guide', kind: 'breath' };
  if (/^물\s*(?:마시자|마실래|마시기|마셔야|마실|마셔|한\s*잔)/.test(t)) return { action: 'rest_guide', kind: 'water' };
  if (/^(?:좀\s*|잠깐\s*)?(?:쉬자|쉬어|휴식|쉬는\s*시간)/.test(t)) return { action: 'rest_guide', kind: 'rest' };
  if (/^(?:화면\s*멀리\s*보자|먼\s*곳\s*보자|멀리\s*보자)$/.test(t)) return { action: 'rest_guide', kind: 'eyes' };
  if (/^(?:잠깐\s*)?(?:걷자|걸어\s*보자|산책하자|산책\s*가자)$/.test(t)) return { action: 'rest_guide', kind: 'walk' };   // 가벼운 휴식 안내만(의료 조언 아님)
  return null;
}
// v138: 감정·일상 말은 웹 검색이 아니라 대화로 받는다.
// "집에 가고 싶어"를 검색창에 넣었다고 검색해 버리면 안 된다. 루나가 공감하고,
// 집·퇴근이면 집 가는 교통 안내를 할지 물어본다. "검색해줘·찾아줘"를 직접 말한
// 경우만 검색으로 보낸다(검색이 필요한 말과 대화인 말을 구분한다).
export function parseDailyChat(text) {
  let t = String(text || '').trim().replace(/[.!?,~ㅠㅋ]+$/, '').trim();
  if (!t) return null;
  if (/(검색해|검색 해|찾아줘|찾아 줘|찾아봐|찾아 봐)/.test(t)) return null;   // 직접 검색을 말한 경우만 검색
  // 앞의 감탄·강조 말은 떼고 본다: "아 집에 가고 싶어", "너무 피곤해"
  t = t.replace(/^(?:아|아휴|아이고|오늘|요즘|너무|진짜|정말|완전|엄청|되게)\s+/, '');
  const end = '(?:요|네|다|어|아)?(?:\\s*(?:죽겠어|죽겠다|진짜))?$';
  const rules = [
    ['go_home', new RegExp(`^집(?:에|으로)?\\s*가고\\s*싶${end}`)],
    ['go_home', /^집(?:에|으로)?\s*(?:가고\s*싶어|가고\s*싶다|가고\s*싶네|가고\s*싶어요)$/],
    ['leave_work', new RegExp(`^퇴근(?:하고\\s*싶|하자)${end}`)],
    ['tired', new RegExp(`^(?:피곤해|피곤하다|피곤하네|피곤해요|피곤함|지쳤어|지친다|지쳤네|힘들어|힘들다|힘드네|힘들어요)(?:\\s*(?:죽겠어|죽겠다|진짜))?$`)],
    ['sleepy', /^(?:졸려|졸리다|졸리네|졸려요|졸음\s*와|잠\s*와|잠\s*온다|자고\s*싶어|자고\s*싶다|자고\s*싶네|자고\s*싶어요)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['hungry', /^(?:배고파|배고프다|배고프네|배고파요|배고픔|뭐\s*먹고\s*싶어|뭐\s*먹고\s*싶다|.+\s*먹고\s*싶어|.+\s*먹고\s*싶다)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['rest_want', /^(?:쉬고\s*싶어|쉬고\s*싶다|쉬고\s*싶네|눕고\s*싶어|눕고\s*싶다|놀고\s*싶어|놀고\s*싶다)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['bored', /^(?:심심해|심심하다|심심하네|심심해요)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['cold', /^(?:추워|춥다|춥네|추워요)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['hot', /^(?:더워|덥다|덥네|더워요)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['lonely', /^(?:외로워|외롭다|외롭네|외로워요|혼자\s*있기\s*싫어)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['angry', /^(?:화나|화난다|화나네|짜증나|짜증난다|짜증나네|열받아)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
    ['thirsty', /^(?:목말라|목마르다|목마르네|목말라요|갈증\s*나)(?:\s*(?:죽겠어|죽겠다|진짜))?$/],
  ];
  for (const [kind, re] of rules) if (re.test(t)) return { action: 'daily_chat', kind };
  return null;
}
// 함께 있기: 도움말, 이리 오기, 비켜나기, 표정 지어 주기 (무파·은리·루나 공통).
// 화면을 가릴 때 "비켜줘"로 가장자리로 물러나고, "이리 와"로 가운데 아래로 온다.
export function parseCompanion(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  if (/(?:야겠다|겠다|싶어|싶다)$/.test(t) && !/^보고\s*싶(?:어|다|었어)$/.test(t)) return null;   // "생각해 봐야겠다" 같은 혼잣말은 명령이 아니다(보고 싶어는 마음 말로 받는다)
  if (/^(?:도움말|사용법)(?:\s*(?:알려|보여|켜|열어)(?:줘|주세요|요)?)?$/.test(t)
    || /^(?:도움말|사용법)\s*(?:창)?\s*(?:켜줘|열어줘|보여줘)$/.test(t)
    || /(?:뭐|무엇을|뭘|어떤\s*것을)\s*할\s*수\s*있/.test(t)
    || /^기능\s*(?:뭐\s*있어|알려|보여)/.test(t)
    || /^어떻게\s*(?:써|사용해|쓰는\s*거야|사용하는\s*거야)$/.test(t)) return { action: 'help' };
  const comeSide = t.match(/^(왼쪽|오른쪽)(?:으로)?\s*(?:와|와줘|와\s*주세요)$/);
  if (comeSide) return { action: 'come_here', side: comeSide[1] === '왼쪽' ? 'left' : 'right' };
  if (/^(?:이리|여기|여기로|이쪽으로|가까이|내\s*옆으로|내\s*옆에|옆에)\s*(?:와|와줘|와\s*주세요|오세요|와라)$/.test(t)
    || /^옆으로\s*와(?:줘|주세요)?$/.test(t)) return { action: 'come_here' };
  const asideSide = t.match(/^(왼쪽|오른쪽)(?:으로)?\s*(?:가|가줘|비켜|비켜줘|물러나|물러나줘)$/);
  if (asideSide) return { action: 'move_aside', side: asideSide[1] === '왼쪽' ? 'left' : 'right' };
  if (/^(?:좀\s*)?(?:비켜|비켜줘|비켜\s*주세요|저리\s*가|저리\s*가줘|저쪽으로\s*가|저쪽으로\s*가줘|구석으로\s*가|구석에\s*있어|가리지\s*마|가리지\s*마줘|가리지\s*말아줘|화면\s*가리지\s*마)$/.test(t)
    || /^옆으로\s*(?:가|가줘|비켜|비켜줘|물러나|물러나줘)$/.test(t)) return { action: 'move_aside' };
  // 여기 있어 주기 / 자유롭게 다니기: 머물 자리와 자율 이동을 말로 정한다.
  if (/^(?:움직이지\s*마|떠나지\s*마|가만히\s*있어(?:줘|주세요)?|기다려(?:줘|주세요)?|여기\s*있어(?:줘|주세요)?|옆에\s*있어(?:줘|주세요)?)$/.test(t)) return { action: 'stay_put' };
  if (/^(?:이제\s*)?(?:움직여도\s*돼|자유롭게\s*다녀|돌아다녀도\s*돼|마음대로\s*다녀)$/.test(t)) return { action: 'free_roam' };
  // 춤·점프·손 흔들기·기지개: 창을 열지 않고 몸으로 바로 보여 준다.
  if (/^춤(?:춰|춰줘|춰\s*주세요|추자)$/.test(t)) return { action: 'action_request', kind: 'dance' };
  if (/^(?:점프|뛰어)(?:해줘|해|해\s*주세요)?$/.test(t)) return { action: 'action_request', kind: 'jump' };
  if (/^손\s*흔들어(?:줘|주세요)?$/.test(t)) return { action: 'action_request', kind: 'wave' };
  if (/^기지개(?:\s*켜줘|\s*켜|\s*켜\s*주세요|\s*켜자)?$/.test(t)) return { action: 'action_request', kind: 'stretch' };
  if (/^(?:인사해줘|인사해|고개\s*숙여줘|꾸벅\s*인사해줘)$/.test(t)) return { action: 'action_request', kind: 'bow' };
  if (/^박수\s*(?:쳐줘|쳐|쳐\s*주세요)?$/.test(t)) return { action: 'action_request', kind: 'clap' };
  if (/^윙크(?:해줘|해)?$/.test(t)) return { action: 'action_request', kind: 'wink' };
  if (/^하트\s*(?:보여줘|보여|만들어줘|해줘)$/.test(t)) return { action: 'action_request', kind: 'heart' };
  if (/^(?:빙글빙글\s*)?(?:돌아줘|돌아|한\s*바퀴\s*돌아줘)$/.test(t)) return { action: 'action_request', kind: 'spin' };
  if (/^(?:앉아줘|앉아|앉아\s*있어줘)$/.test(t)) return { action: 'action_request', kind: 'sit' };
  if (/^(?:일어나줘|일어나|일어서줘|일어서)$/.test(t)) return { action: 'action_request', kind: 'stand' };
  // 응원·인사: 짧게 대답하고 춤추듯 반응한다(의료·투자 조언 없음).
  if (/^(?:응원해줘|응원해|격려해줘|격려해|힘내라고\s*해줘|힘내라고\s*말해줘)$/.test(t)) return { action: 'cheer', kind: 'cheer' };
  if (/^(?:잘했어|잘했어요|고생했어|고생했어요|오늘도\s*고생했어|오늘도\s*수고했어)$/.test(t)) return { action: 'cheer', kind: 'welldone' };
  if (/^(?:잘\s*자|잘\s*자요|굿나잇)$/.test(t)) return { action: 'cheer', kind: 'night' };
  if (/^(?:좋은\s*아침(?:이야|이에요)?|굿모닝|잘\s*잤어)$/.test(t)) return { action: 'cheer', kind: 'morning' };
  if (/^(?:좋은\s*오후(?:야|예요|이에요)?|오후\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'afternoon' };
  if (/^(?:좋은\s*저녁(?:이야|이에요)?|저녁\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'evening' };
  if (/^(?:밤\s*인사\s*(?:해줘|해)?|좋은\s*밤(?:이야|이에요)?)$/.test(t)) return { action: 'cheer', kind: 'night' };
  if (/^(?:새해\s*인사\s*(?:해줘|해)?|새해\s*복\s*많이\s*받아(?:요)?)$/.test(t)) return { action: 'cheer', kind: 'newyear' };
  if (/^(?:주말\s*인사\s*(?:해줘|해)?|즐거운\s*주말(?:\s*보내(?:요)?)?|좋은\s*주말(?:\s*보내(?:요)?)?)$/.test(t)) return { action: 'cheer', kind: 'weekend' };
  if (/^(?:고마워(?:요)?|고맙다|감사해(?:요)?|수고했어|수고했어요)$/.test(t)) return { action: 'cheer', kind: 'thanks' };
  const faces = [
    [/웃어|웃는\s*얼굴|미소|기쁜\s*표정|행복한\s*표정/, 'happy'],
    [/놀란\s*표정|놀라줘|깜짝/, 'surprised'],
    [/슬픈\s*표정|슬퍼해|울어줘|울어\s*봐/, 'sad'],
    [/화난\s*표정|화내줘|화내\s*봐/, 'sad'],
    [/생각하는\s*표정|생각해\s*봐/, 'think'],
    [/듣는\s*표정|귀\s*기울여/, 'listen'],
  ];
  for (const [re, face] of faces) {
    if (re.test(t) && /(표정|얼굴|웃어|미소|놀라|슬퍼|울어|화내|생각|기울여|지어|해줘|해\s*봐)/.test(t)) return { action: 'face_request', face };
  }
  if (/^(?:칭찬해줘|칭찬해|칭찬\s*해줘|칭찬\s*한마디(?:\s*해줘)?|좋은\s*말\s*한마디(?:\s*해줘)?)$/.test(t)) return { action: 'cheer', kind: 'praise' };
  if (/^(?:위로해줘|위로해|위로\s*해줘)$/.test(t)) return { action: 'cheer', kind: 'comfort' };
  if (/^(?:생일\s*축하해줘|생일\s*축하해|생일\s*축하\s*노래\s*불러줘)$/.test(t)) return { action: 'cheer', kind: 'birthday' };
  if (/^(?:축하해줘|축하해|축하\s*인사해줘)$/.test(t)) return { action: 'cheer', kind: 'congrats' };
  if (/^(?:명언|좋은\s*말|격언)(?:\s*(?:하나|한\s*마디))?\s*(?:해줘|해|말해줘|들려줘)?$/.test(t)) return { action: 'fun_line', kind: 'quote' };
  if (/^(?:농담|웃긴\s*이야기|재밌는\s*이야기)(?:\s*(?:하나))?\s*(?:해줘|해|말해줘|들려줘)?$/.test(t)) return { action: 'fun_line', kind: 'joke' };
  if (/^초성\s*퀴즈(?:\s*(?:하나))?\s*(?:내줘|내|풀자|하자)?$/.test(t)) return { action: 'fun_line', kind: 'chosung' };
  if (/^사자성어\s*퀴즈(?:\s*(?:하나))?\s*(?:내줘|내|풀자|하자)?$/.test(t)) return { action: 'fun_line', kind: 'idiom' };
  if (/^속담\s*퀴즈(?:\s*(?:하나))?\s*(?:내줘|내|풀자|하자)?$/.test(t)) return { action: 'fun_line', kind: 'proverb' };
  if (/^(?:수수께끼)(?:\s*(?:하나))?\s*(?:내줘|내|풀자|하자)?$/.test(t)) return { action: 'fun_line', kind: 'riddle' };
  if (/^(?:이야기|동화)(?:\s*(?:하나))?\s*(?:해줘|해|말해줘|들려줘)$/.test(t)) return { action: 'fun_line', kind: 'story' };
  if (/^노래\s*(?:불러줘|불러|해줘)$/.test(t)) return { action: 'fun_line', kind: 'song' };
  if (/^(?:혀\s*꼬이는\s*말|발음\s*연습|잰말놀이)(?:\s*(?:하나))?\s*(?:해줘|해|들려줘|하자)?$/.test(t)) return { action: 'fun_line', kind: 'tongue' };
  if (/^(?:시|동시)(?:\s*(?:하나))?\s*(?:읽어줘|읽어|들려줘|해줘)$/.test(t)) return { action: 'fun_line', kind: 'poem' };
  if (/^속담(?:\s*(?:하나))?\s*(?:해줘|해|들려줘|알려줘)$/.test(t)) return { action: 'fun_line', kind: 'proverb_line' };
  if (/^사자성어(?:\s*(?:하나))?\s*(?:해줘|해|들려줘|알려줘)$/.test(t)) return { action: 'fun_line', kind: 'idiom_line' };
  if (/^동요\s*(?:불러줘|불러|해줘)$/.test(t)) return { action: 'fun_line', kind: 'song' };
  if (/^(?:퀴즈|문제)(?:\s*(?:하나))?\s*(?:내줘|내|풀자|하자)?$/.test(t)) return { action: 'fun_line', kind: 'quiz' };
  if (/^(?:점심|저녁|아침)?\s*(?:메뉴\s*(?:추천해줘|추천|골라줘|뭐야|뭐\s*먹지)|뭐\s*먹을까|뭐\s*먹지)$/.test(t)) return { action: 'fun_line', kind: 'menu' };
  if (/^(?:오늘의\s*색깔|오늘의\s*색|오늘\s*색깔|행운의\s*색|색깔)\s*(?:알려줘|알려|뭐야|골라줘)?$/.test(t)) return { action: 'fun_line', kind: 'color' };   // 재미로만, 운세 보장 아님
  if (/^(?:심심해|심심하다|심심해요)$/.test(t)) return { action: 'empathy', kind: 'bored' };
  if (/^(?:졸려|졸리다|졸려요|졸음\s*와)(?:\s*죽겠어)?$/.test(t)) return { action: 'empathy', kind: 'sleepy' };
  if (/^(?:힘들어|힘들다|힘들어요|지쳤어|피곤해)(?:\s*죽겠어)?$/.test(t)) return { action: 'empathy', kind: 'tired' };
  if (/^(?:배고파|배고프다|배고파요)$/.test(t)) return { action: 'empathy', kind: 'hungry' };
  if (/^(?:추워|춥다|추워요)$/.test(t)) return { action: 'empathy', kind: 'cold' };
  if (/^(?:더워|덥다|더워요)$/.test(t)) return { action: 'empathy', kind: 'hot' };
  if (/^(?:외로워|외롭다|외로워요|혼자\s*있기\s*싫어)$/.test(t)) return { action: 'empathy', kind: 'lonely' };
  if (/^(?:화나|화난다|짜증나|짜증난다|열받아)$/.test(t)) return { action: 'empathy', kind: 'angry' };
  if (/^(?:목말라|목마르다|목말라요|갈증\s*나)$/.test(t)) return { action: 'empathy', kind: 'thirsty' };
  if (/^(?:아파|아프다|아파요|몸이\s*안\s*좋아|열이\s*나)$/.test(t)) return { action: 'empathy', kind: 'sick' };   // 의료 조언 없이 쉬기 안내만
  if (/^(?:긴장돼|긴장된다|떨려|떨린다|불안해)$/.test(t)) return { action: 'empathy', kind: 'nervous' };
  if (/^(?:설레|설렌다|두근거려|기대돼)$/.test(t)) return { action: 'empathy', kind: 'excited' };
  if (/^(?:기분\s*좋아|기분\s*좋다|행복해|행복하다|신나|신난다|뿌듯해|뿌듯하다|즐거워)$/.test(t)) return { action: 'empathy', kind: 'joyful' };
  if (/^(?:미안해|미안해요|미안하다)$/.test(t)) return { action: 'cheer', kind: 'sorry' };
  if (/^(?:사랑해|사랑해요)$/.test(t)) return { action: 'cheer', kind: 'love' };
  if (/^(?:보고\s*싶어|보고\s*싶다|보고\s*싶었어)$/.test(t)) return { action: 'cheer', kind: 'miss' };
  if (/^색깔\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'colorquiz' };
  if (/^동물\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'animalquiz' };
  if (/^숫자\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'numberquiz' };
  if (/^계절\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'seasonquiz' };
  if (/^(?:좋은\s*점심(?:이야|이에요)?|점심\s*인사\s*(?:해줘|해)?|맛점(?:해|하세요)?)$/.test(t)) return { action: 'cheer', kind: 'lunch' };
  if (/^과일\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'fruitquiz' };
  if (/^반대말\s*(?:퀴즈|놀이)?\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'antonym' };
  if (/^채소\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'vegquiz' };
  if (/^악기\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'musicquiz' };
  if (/^바다\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'seaquiz' };
  if (/^직업\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'jobquiz' };
  if (/^(?:좋은\s*하루\s*(?:보내|보내세요|되세요|되길)?|오늘도\s*좋은\s*하루)$/.test(t)) return { action: 'cheer', kind: 'goodday' };
  if (/^하늘\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'skyquiz' };
  if (/^음식\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'foodquiz' };
  if (/^나라\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'countryquiz' };
  if (/^(?:좋은\s*꿈\s*(?:꿔|꾸세요|꾸길)?|꿈\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'gooddream' };
  if (/^식물\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'plantquiz' };
  if (/^탈것\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'vehiclequiz' };
  if (/^몸\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'bodyquiz' };
  if (/^(?:좋은\s*새벽(?:이야|이에요)?|새벽\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'dawn' };
  if (/^가구\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'furniturequiz' };
  if (/^운동\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'sportquiz' };
  if (/^학교\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'schoolquiz' };
  if (/^(?:명절|추석|설날)\s*인사\s*(?:해줘|해)?$/.test(t)) return { action: 'cheer', kind: 'holiday' };
  if (/^우주\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'spacequiz' };
  if (/^모양\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'shapequiz' };
  if (/^시간\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'timequiz' };
  if (/^옷\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'clothesquiz' };
  if (/^집\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'housequiz' };
  if (/^(?:행복한\s*하루\s*(?:보내|보내세요|되세요|되길)?|행복\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'happyday' };
  if (/^(?:건강한\s*하루\s*(?:보내|보내세요|되세요|되길)?|건강\s*인사\s*(?:해줘|해)?)$/.test(t)) return { action: 'cheer', kind: 'healthyday' };
  if (/^새\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'birdquiz' };
  if (/^꽃\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'flowerquiz' };
  if (/^날씨\s*퀴즈\s*(?:내줘|내|하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'weatherquiz' };
  if (/^(?:반가워(?:요)?|반갑다|만나서\s*반가워(?:요)?)$/.test(t)) return { action: 'cheer', kind: 'glad' };
  if (/^(?:동물\s*소리|동물\s*흉내)\s*(?:내줘|내|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'animal' };
  if (/^(?:커피|차|산책|운동|음악|책|영화|드라마)\s*(?:마실까|갈까|할까|들을까|읽을까|볼까|어때)$/.test(t)) return { action: 'fun_line', kind: 'suggest' };
  if (/^(?:간식\s*(?:추천해줘|추천|골라줘|뭐\s*먹지|뭐\s*먹을까))$/.test(t)) return { action: 'fun_line', kind: 'snack' };
  if (/^자장가\s*(?:불러줘|불러|들려줘)?$/.test(t)) return { action: 'fun_line', kind: 'lullaby' };   // 제가 만든 짧은 흥얼거림만
  if (/^축하\s*노래\s*(?:불러줘|불러)?$/.test(t)) return { action: 'fun_line', kind: 'congrats_song' };
  if (/^(?:하루\s*돌아보기|오늘\s*하루\s*어땠어|하루\s*어땠어|오늘\s*어땠어)$/.test(t)) return { action: 'fun_line', kind: 'reflect' };   // 적어 두지 않고 떠올리기만 돕는다
  if (/^오늘의\s*단어\s*(?:알려줘|알려)?$/.test(t)) return { action: 'fun_line', kind: 'word' };
  if (/^오늘의\s*문장\s*(?:알려줘|알려|들려줘)?$/.test(t)) return { action: 'fun_line', kind: 'sentence' };
  if (/^오늘의\s*질문\s*(?:알려줘|알려|내줘)?$/.test(t)) return { action: 'fun_line', kind: 'question' };
  if (/^끝말잇기\s*(?:하자|해줘|해|시작해줘)?$/.test(t)) return { action: 'fun_line', kind: 'wordchain' };
  if (/^(?:감사한\s*일(?:\s*하나)?\s*(?:말해줘|떠올려\s*봐|생각해\s*봐)|감사\s*일기\s*(?:쓰자|써\s*봐))$/.test(t)) return { action: 'fun_line', kind: 'gratitude' };   // 적어 두지 않고 떠올리기만 돕는다
  if (/^(?:숫자\s*맞히기|숫자\s*맞추기)\s*(?:게임)?\s*(?:하자|해줘|해)?$/.test(t)) return { action: 'fun_line', kind: 'numbergame' };
  // 마이크 끄기는 말로도 바로 끈다(주황 표시 사라짐). 켜기는 말로 무장하지 않는다:
  // 이름 호출은 설정에서 직접 켠 경우에만, 한 번 듣기는 두 번 누르기·버튼으로만 시작한다.
  if (/^(?:마이크|이름\s*호출|계속\s*듣기)\s*(?:를|을)?\s*(?:꺼줘|꺼|끄기|멈춰줘|멈춰|중지해줘|중지)$/.test(t)
    || /^(?:그만\s*들어줘|듣기\s*(?:멈춰줘|그만해줘|그만)|듣지\s*(?:마|말아줘)|(?:이름\s*호출|계속\s*듣기)\s*그만해줘)$/.test(t)) return { action: 'mic_off' };
  if (/^(?:마이크|이름\s*호출|계속\s*듣기)\s*(?:를|을)?\s*(?:켜줘|켜|시작해줘|시작해)$/.test(t)) return { action: 'mic_on_guide' };
  if (/^(?:무음\s*모드|무음|진동\s*모드|진동)\s*(?:으로)?\s*(?:켜줘|켜|해줘|해|바꿔줘|바꿔)$/.test(t)) return { action: 'device_guide', kind: 'silent' };
  if (/^(?:화면\s*회전\s*잠금|화면\s*회전|자동\s*회전|회전\s*잠금|회전)\s*(?:을|를)?\s*(?:잠가줘|잠가|꺼줘|꺼|켜줘|켜|풀어줘|풀어|해줘|해)?$/.test(t)) return { action: 'device_guide', kind: 'rotate' };
  if (/^스톱워치\s*(?:시작해줘|시작해|켜줘|켜|해줘)?$/.test(t)) return { action: 'device_guide', kind: 'stopwatch' };
  if (/^(?:손전등|후레시|플래시)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'flashlight' };
  if (/^(?:와이파이|wifi)\s*(?:켜줘|켜|꺼줘|꺼)$/i.test(t)) return { action: 'device_guide', kind: 'wifi' };
  if (/^블루투스\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'bluetooth' };
  if (/^밝기\s*(?:올려줘|올려|내려줘|내려|줄여줘|줄여)$/.test(t)
    || /^화면\s*(?:밝게|어둡게)\s*(?:해줘|해)?$/.test(t)) return { action: 'device_guide', kind: 'brightness' };
  if (/^(?:비행기\s*모드|에어플레인\s*모드|항공\s*모드)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'airplane' };
  if (/^(?:핫스팟|개인용\s*핫스팟)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'hotspot' };
  if (/^(?:캡처|스크린샷|화면\s*캡처)\s*(?:어떻게\s*(?:해|찍어|하는\s*거야)|해줘|찍어줘)?$/.test(t)) return { action: 'device_guide', kind: 'screenshot' };
  if (/^(?:데이터|모바일\s*데이터)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'data' };
  if (/^(?:다크\s*모드|어두운\s*화면)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'darkmode' };
  if (/^(?:방해금지(?:\s*모드)?)\s*(?:켜줘|켜|꺼줘|꺼)?$/.test(t)) return { action: 'device_guide', kind: 'dnd' };
  if (/^(?:볼륨|소리)\s*(?:올려줘|올려|내려줘|내려|줄여줘|줄여|키워줘|키워)$/.test(t)) return { action: 'device_guide', kind: 'volume' };
  if (/^(?:배터리|배터리\s*잔량)\s*(?:몇\s*퍼센트야|얼마나\s*남았어|알려줘|알려)?$/.test(t)) return { action: 'device_guide', kind: 'battery' };
  if (/^(?:저전력\s*모드|배터리\s*절약(?:\s*모드)?)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'lowpower' };
  if (/^(?:집중\s*모드)\s*(?:켜줘|켜|꺼줘|꺼)$/.test(t)) return { action: 'device_guide', kind: 'focusmode' };
  if (/^(?:글자|글씨)\s*(?:크게|작게)\s*(?:해줘|해|바꿔줘)?$/.test(t)
    || /^글자\s*크기\s*(?:바꿔줘|키워줘|줄여줘)$/.test(t)) return { action: 'device_guide', kind: 'textsize' };
  if (/^(?:돋보기|화면\s*확대)\s*(?:켜줘|켜|꺼줘|꺼)?$/.test(t)) return { action: 'device_guide', kind: 'magnifier' };
  if (/^(?:화면\s*(?:꺼줘|꺼|잠가줘|잠가)|잠금\s*화면으로\s*해줘)$/.test(t)) return { action: 'device_guide', kind: 'screenoff' };
  if (/^알림\s*(?:을|를)?\s*(?:꺼줘|꺼|켜줘|켜)$/.test(t)) return { action: 'device_guide', kind: 'notifications' };
  if (/^(?:벨소리|알림음)\s*(?:바꿔줘|바꿔|설정해줘)?$/.test(t)) return { action: 'device_guide', kind: 'ringtone' };
  if (/^자동\s*잠금\s*(?:꺼줘|꺼|켜줘|켜|바꿔줘)?$/.test(t)) return { action: 'device_guide', kind: 'autolock' };
  if (/^(?:달러\s*)?환율\s*(?:알려줘|알려|얼마야|봐줘)?$/.test(t)) return { action: 'info_search', query: '달러 환율' };
  if (/^(?:오늘\s*)?뉴스\s*(?:보여줘|보여|알려줘|알려|들려줘)?$/.test(t)) return { action: 'info_search', query: '오늘 뉴스' };
  // 맞춤법·띄어쓰기는 지어내지 않고 검색 화면에서 확인한다.
  if (/^(?:맞춤법|띄어쓰기)\s*(?:알려줘|알려|검사해줘|검사)?$/.test(t)) return { action: 'info_search', query: '맞춤법 검사' };
  const spell = t.match(/^(.+?)\s*(?:맞춤법|띄어쓰기)\s*(?:알려줘|알려|맞아|뭐야)?$/);
  if (spell && spell[1].trim() && spell[1].trim().length <= 20) return { action: 'info_search', query: `${spell[1].trim()} 맞춤법` };
  // 미세먼지·공기질·자외선은 실제 값을 지어내지 않고 검색 화면에서 확인한다.
  if (/^(?:오늘\s*)?(?:미세먼지|초미세먼지|공기질|자외선\s*지수|자외선)\s*(?:어때|알려줘|알려|봐줘)?$/.test(t)) {
    return { action: 'info_search', query: t.replace(/\s*(?:어때|알려줘|알려|봐줘)$/, '') };
  }
  // 금액 환율은 실제 환율을 지어내지 않고 검색 화면에서 확인한다.
  const fx = t.match(/^(\d[\d,]*)\s*(달러|엔|유로|위안|파운드)\s*(?:몇\s*원이야|몇\s*원|얼마야|환율)?$/);
  if (fx) return { action: 'info_search', query: `${fx[1]}${fx[2]} 환율` };
  if (/^(?:엔화|유로|위안|파운드)\s*환율\s*(?:알려줘|알려|얼마야)?$/.test(t)) return { action: 'info_search', query: t.replace(/\s*(?:알려줘|알려|얼마야)$/, '') };
  // 번역 표현: "안녕 영어로 뭐야"는 검색 화면에서 확인한다(지어내지 않음).
  const tr = t.match(/^(.+?)\s+(영어|일본어|중국어|프랑스어|스페인어)로\s*(?:뭐야|뭐예요|뭐라고\s*해|어떻게\s*말해)?$/);
  if (tr && tr[1].trim().length <= 30) return { action: 'info_search', query: `${tr[1].trim()} ${tr[2]} 번역` };
  // 공휴일·일출일몰·황사·지진·영화 순위는 실제 값을 지어내지 않고 검색 화면에서 확인한다.
  if (/^(?:다음\s*)?공휴일\s*(?:언제야|언제|알려줘|알려)?$/.test(t)) return { action: 'info_search', query: '다음 공휴일' };
  if (/^(?:오늘\s*)?(일출|일몰)\s*(?:시간)?\s*(?:알려줘|알려|몇\s*시야|언제야)?$/.test(t)) return { action: 'info_search', query: `오늘 ${t.includes('일몰') ? '일몰' : '일출'} 시간` };
  if (/^(?:오늘\s*)?(?:황사|꽃가루)\s*(?:어때|알려줘|알려|봐줘)?$/.test(t)) return { action: 'info_search', query: t.replace(/\s*(?:어때|알려줘|알려|봐줘)$/, '') };
  if (/^지진\s*(?:소식|정보)?\s*(?:알려줘|알려|보여줘)?$/.test(t)) return { action: 'info_search', query: '지진 정보' };
  if (/^영화\s*(?:순위|박스오피스)\s*(?:보여줘|보여|알려줘|알려)?$/.test(t)) return { action: 'info_search', query: '영화 박스오피스 순위' };
  if (/^꽃말(?:이|은)?\s*(?:알려줘|알려|뭐야|뭐예요)?$/.test(t)) return { action: 'info_search', query: '꽃말' };
  const flower = t.match(/^(.+?)\s*꽃말(?:이|은)?\s*(?:뭐야|뭐예요|알려줘|알려)?$/);
  if (flower && flower[1].trim() && flower[1].trim().length <= 12) return { action: 'info_search', query: `${flower[1].trim()} 꽃말` };
  if (/^(?:생일\s*)?선물\s*(?:추천해줘|추천|뭐가\s*좋아|골라줘|알려줘|알려)$/.test(t)) return { action: 'info_search', query: '생일 선물 추천' };
  if (/^(영화|책|노래|음악|드라마)\s*(?:추천해줘|추천|골라줘|뭐\s*볼까|뭐\s*읽을까|뭐\s*들을까)$/.test(t)) return { action: 'info_search', query: `${t.split(/\s/)[0]} 추천` };   // 실제 순위는 지어내지 않고 검색 화면에서 확인
  if (/^(?:오늘\s*)?(?:뭐\s*입지|뭐\s*입을까|옷\s*(?:추천해줘|추천|골라줘))$/.test(t)) return { action: 'info_search', query: '오늘 날씨 옷차림' };   // 기온을 지어내지 않고 검색 화면에서 확인
  if (/^(?:아무\s*)?표정(?:이나)?\s*(?:지어줘|지어|보여줘|보여)$/.test(t)
    || /^예쁜\s*표정\s*(?:지어줘|보여줘)$/.test(t)) return { action: 'face_request', face: 'happy' };
  return null;
}
// 세계 시간: 기기 시간대로 정확히 계산한다(지어내지 않음). "뉴욕 지금 몇 시야"가
// 우리 시간으로 답하던 것을 바로잡는다.
export const WORLD_CITIES = [
  ['뉴욕', 'America/New_York'], ['로스앤젤레스', 'America/Los_Angeles'], ['엘에이', 'America/Los_Angeles'],
  ['샌프란시스코', 'America/Los_Angeles'], ['시카고', 'America/Chicago'], ['토론토', 'America/Toronto'],
  ['하와이', 'Pacific/Honolulu'], ['런던', 'Europe/London'], ['파리', 'Europe/Paris'], ['베를린', 'Europe/Berlin'],
  ['모스크바', 'Europe/Moscow'], ['두바이', 'Asia/Dubai'], ['방콕', 'Asia/Bangkok'], ['하노이', 'Asia/Ho_Chi_Minh'],
  ['싱가포르', 'Asia/Singapore'], ['홍콩', 'Asia/Hong_Kong'], ['타이베이', 'Asia/Taipei'], ['마닐라', 'Asia/Manila'],
  ['베이징', 'Asia/Shanghai'], ['상하이', 'Asia/Shanghai'], ['도쿄', 'Asia/Tokyo'], ['시드니', 'Australia/Sydney'],
];
export function parseWorldClock(text) {
  const t = String(text || '').trim();
  if (/^세계\s*시간(?:\s*(?:알려줘|알려|보여줘|보여))?$/.test(t)) return { action: 'world_clock', cities: [['뉴욕', 'America/New_York'], ['런던', 'Europe/London'], ['도쿄', 'Asia/Tokyo']] };
  for (const [name, tz] of WORLD_CITIES) {
    if (new RegExp(`^${name}(?:은|는|이|가)?\\s*(?:지금|현재)?\\s*(?:몇\\s*시(?:야|예요|인가요)?|시간(?:\\s*(?:알려줘|알려|뭐야))?)$`).test(t)) {
      return { action: 'world_clock', cities: [[name, tz]] };
    }
  }
  return null;
}
export function formatWorldClock(cmd, now = new Date()) {
  const parts = (cmd.cities || []).map(([name, tz]) => {
    const f = new Intl.DateTimeFormat('ko-KR', { timeZone: tz, month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    return `${name}은 지금 ${f.format(now)}이에요.`;
  });
  return parts.join('\n');
}
// 달력 계산: 올해 남은 날·이번 달 마지막 날·윤년을 달력으로 정확히 센다.
export function parseCalendar(text) {
  const t = String(text || '').trim();
  if (/^(?:올해|금년)\s*(?:몇\s*일\s*)?(?:남았어|남았나요|남은\s*날|남은\s*일수)(?:\s*(?:알려줘|알려))?$/.test(t)) return { action: 'calendar', kind: 'year_left' };
  if (/^(?:올해|금년)\s*(?:몇\s*일\s*)?(?:지났어|지난\s*날|지난\s*일수)(?:\s*(?:알려줘|알려))?$/.test(t)) return { action: 'calendar', kind: 'year_passed' };
  if (/^이번\s*달\s*(?:며칠까지\s*있어|마지막\s*날(?:은|이)?\s*(?:며칠이야|언제야)?|며칠까지야)(?:\s*(?:알려줘|알려))?$/.test(t)) return { action: 'calendar', kind: 'month_last' };
  if (/^다음\s*달\s*(?:며칠까지\s*있어|마지막\s*날(?:은|이)?\s*(?:며칠이야|언제야)?|며칠까지야)(?:\s*(?:알려줘|알려))?$/.test(t)) return { action: 'calendar', kind: 'month_last', monthOffset: 1 };
  if (/^이번\s*달\s*(?:며칠|몇\s*일)\s*남았어(?:\s*(?:알려줘|알려))?$/.test(t)) return { action: 'calendar', kind: 'month_left' };
  // 나이 계산: 태어난 해만으로 만 나이는 생일 전후가 갈리므로 둘 다 알려 준다.
  const age = t.match(/^((?:19|20)\d{2})\s*년생\s*(?:몇\s*살(?:이야|이에요|인가요)?|나이(?:가)?\s*(?:몇|얼마))?$/);
  if (age) return { action: 'calendar', kind: 'age', year: Number(age[1]) };
  if (/^(?:올해|금년|내년|작년)\s*윤년(?:이야|인가요|인지\s*알려줘)?$/.test(t)) return { action: 'calendar', kind: 'leap', next: /^내년/.test(t), yearOffset: /^내년/.test(t) ? 1 : /^작년/.test(t) ? -1 : 0 };
  return null;
}
export function formatCalendar(cmd, now = new Date()) {
  const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
  const dayMs = 86400000;
  if (cmd.kind === 'year_left' || cmd.kind === 'year_passed') {
    const start = new Date(y, 0, 1), end = new Date(y, 11, 31);
    const passed = Math.round((new Date(y, mo, d) - start) / dayMs) + 1;
    const total = Math.round((end - start) / dayMs) + 1;
    return cmd.kind === 'year_left'
      ? `올해는 ${total}일 중 ${passed}일째예요. ${total - passed}일 남았어요.`
      : `올해는 ${total}일 중 ${passed}일째예요.`;
  }
  if (cmd.kind === 'month_last' || cmd.kind === 'month_left') {
    const off = cmd.monthOffset || 0;
    const last = new Date(y, mo + off + 1, 0).getDate();
    const monthNo = new Date(y, mo + off, 1).getMonth() + 1;
    return cmd.kind === 'month_last'
      ? `${off ? '다음 달' : '이번 달'}(${monthNo}월)은 ${last}일까지 있어요.`
      : `이번 달은 ${last}일까지 있고, 오늘(${d}일)부터 ${last - d}일 남았어요.`;
  }
  if (cmd.kind === 'age') {
    const diff = y - Number(cmd.year || y);
    return `${cmd.year}년생은 올해 생일이 지났으면 만 ${diff}세, 아직이면 만 ${diff - 1}세예요.`;
  }
  if (cmd.kind === 'leap') {
    const yy = y + (Number.isFinite(cmd.yearOffset) ? cmd.yearOffset : cmd.next ? 1 : 0);
    const leap = (yy % 4 === 0 && yy % 100 !== 0) || yy % 400 === 0;
    return leap ? `${yy}년은 윤년이라 2월이 29일까지 있어요.` : `${yy}년은 윤년이 아니라 2월이 28일까지 있어요.`;
  }
  return '';
}
// 시간 차이: "9시부터 18시까지 몇 시간", "오전 9시부터 오후 6시까지 몇 시간"
export function parseTimeDiff(text) {
  const t = String(text || '').trim();
  const m = t.match(/^(오전|오후|아침|저녁|밤|새벽)?\s*(\d{1,2})시(?:\s*(\d{1,2})분)?부터\s*(오전|오후|아침|저녁|밤|새벽)?\s*(\d{1,2})시(?:\s*(\d{1,2})분)?까지\s*(?:몇\s*시간|얼마나\s*걸려|몇\s*분)?(?:야|예요|인가요)?$/);
  if (!m) return null;
  const toMin = (ampm, h, min) => {
    let hh = Number(h) % 24;
    if ((ampm === '오후' || ampm === '저녁' || ampm === '밤') && hh < 12) hh += 12;
    if ((ampm === '오전' || ampm === '아침' || ampm === '새벽') && hh === 12) hh = 0;
    return hh * 60 + Number(min || 0);
  };
  let diff = toMin(m[4], m[5], m[6]) - toMin(m[1], m[2], m[3]);
  if (diff < 0) diff += 1440;   // 자정을 넘기면 다음 날까지로 센다
  const h = Math.floor(diff / 60), min = diff % 60;
  const label = min ? `${h}시간 ${min}분` : `${h}시간`;
  return { action: 'calc', expr: `${m[1] || ''}${m[2]}시${m[3] ? ' ' + m[3] + '분' : ''}부터 ${m[4] || ''}${m[5]}시${m[6] ? ' ' + m[6] + '분' : ''}까지`, result: diff / 60, resultLabel: label };
}
export function parseDaepaFeature(text) {
  if (isNegatedCommand(text)) return { action: 'negated' };   // 부정문은 어느 표면에서도 실행하지 않는다
  return parseDailyChat(text) || parseCompanion(text) || parseShopping(text) || parseTodo(text) || parseHabit(text) || parseToday(text) || parseDday(text) || parseUnit(text)
    || parseWorldClock(text) || parseCalendar(text) || parseTimeDiff(text)
    || parseTimer(text) || parseCalc(text) || parseDateTime(text) || parseWeather(text) || parseRest(text)
    || parsePick(text) || parsePlay(text) || parseQuiet(text);
}

// ---------- 아이폰 화면 안 기기 틀(은리 전용 테스트) ----------
// 실제 삼성 패드·폰·노트북이 없을 때, 아이폰 동치미 화면 안에 그 기기처럼
// 보이는 틀을 그려 은리가 그 안에서 다니게 한다. 무파(실제 삼성 오버레이)와
// 루나(웹 안내)에서는 켜지 않는다.
export const DEVICE_FRAMES = {
  'galaxy-phone': { label: '삼성 폰', aspect: 0.462, cols: 4, rows: 5, dock: 4, top: 124, bottom: 108, radius: 36 },
  'galaxy-pad': { label: '삼성 패드', aspect: 0.64, cols: 6, rows: 5, dock: 6, top: 110, bottom: 100, radius: 28 },
  laptop: { label: '노트북', aspect: 1.55, cols: 7, rows: 4, dock: 7, top: 66, bottom: 82, radius: 18 },
};
// 틀을 화면 안에 비율대로 맞춘다. 위쪽 제목·듣기 표시와 아래 여백은 비워 둔다.
export function deviceFrameRect(mode, vw, vh, { topReserve = 92, bottomReserve = 18, sideReserve = 10 } = {}) {
  const f = DEVICE_FRAMES[mode];
  if (!f || !(vw > 0) || !(vh > 0)) return null;
  const availW = Math.max(120, vw - sideReserve * 2);
  const availH = Math.max(160, vh - topReserve - bottomReserve);
  let w = availW, h = w / f.aspect;
  if (h > availH) { h = availH; w = h * f.aspect; }
  return { x: Math.round((vw - w) / 2), y: Math.round(topReserve + (availH - h) / 2), w: Math.round(w), h: Math.round(h) };
}
// 틀 안에서 은리가 다닐 수 있는 자리: 상태 표시줄·검색·독(작업 표시줄)을
// 가리지 않게 위·아래를 비우고, 키보드가 올라오면 키보드 위로 당긴다.
export function deviceSafeArea(mode, rect, petW = 88, petH = 146, { keyboardInset = 0, viewportH = 0 } = {}) {
  const f = DEVICE_FRAMES[mode];
  if (!f || !rect) return null;
  const minX = rect.x + 8;
  const maxX = Math.max(minX, rect.x + rect.w - petW - 8);
  // 노트북처럼 높이가 낮은 틀에서는 위·아래 여백을 비율로 줄인다.
  // 고정 여백을 그대로 쓰면 은리가 세로로 거의 움직이지 못한다.
  const tight = rect.h < petH + f.top + f.bottom + 40;
  let topReserve = tight ? Math.min(f.top, rect.h * 0.22) : Math.min(f.top, Math.max(40, rect.h * 0.32));
  let bottomReserve = tight ? Math.min(f.bottom, rect.h * 0.2) : f.bottom;
  // 노트북처럼 낮은 틀에서도 세로로 최소 36px은 움직이게 여백을 더 줄인다.
  // 여백을 그대로 두면 minY=maxY가 돼 은리가 한 줄에 붙어 버린다.
  if (rect.h - topReserve - bottomReserve - petH < 36) {
    const avail = Math.max(16, rect.h - petH - 36);
    topReserve = avail * 0.55;
    bottomReserve = avail * 0.45;
  }
  let minY = rect.y + topReserve;
  let maxY = rect.y + rect.h - bottomReserve - petH;
  if (keyboardInset > 80 && viewportH > 0) {
    maxY = Math.min(maxY, viewportH - keyboardInset - petH - 66);
    if (minY > maxY) minY = maxY;   // 키보드가 틀을 덮으면 범위째 키보드 위로 올린다
  }
  if (maxY < minY) maxY = minY;
  return { minX, maxX, minY, maxY };
}
// "패드 화면으로 보여줘", "삼성 폰처럼", "노트북 화면", "기기 화면 꺼줘".
// 앱 열기("패드 열어줘")와 헷갈리지 않게 화면·처럼·모드·틀 말이 있을 때만 받는다.
export function parseDeviceFrame(raw) {
  const t = String(raw || '').trim().replace(/[.!?,]+$/, '');
  if (!t) return null;
  if (/(?:기기|삼성|패드|태블릿|노트북|폰|핸드폰)\s*(?:화면|틀|모드)\s*(?:을|를)?\s*(?:꺼|끄|닫|없애|치워|종료)/.test(t)
    || /^(?:기기|삼성)\s*(?:화면|틀|모드)\s*(?:끄기|종료)$/.test(t)
    || /^(?:틀|모드)\s*(?:을|를)?\s*(?:꺼줘|꺼|닫아줘|없애줘|종료해줘)$/.test(t)) return { action: 'device_frame', mode: '' };
  const want = /(화면|처럼|모드|틀|보여|바꿔|전환)/.test(t);
  if (!want) return null;
  if (/(패드|태블릿|갤럭시\s*탭|탭\s*화면)/.test(t)) return { action: 'device_frame', mode: 'galaxy-pad' };
  if (/(노트북|랩탑|컴퓨터\s*화면|pc\s*화면)/i.test(t)) return { action: 'device_frame', mode: 'laptop' };
  if (/(삼성\s*폰|갤럭시\s*폰|핸드폰|휴대폰|폰\s*화면|폰처럼)/.test(t)) return { action: 'device_frame', mode: 'galaxy-phone' };
  return null;
}

// ---------- 45도 여덟 방향 그림 연결 ----------
// 한쪽 45도 그림이 없거나 깨지면 반대쪽 그림을 거울로 뒤집어 쓴다.
// 여섯 표정 그림이 하나 깨졌다고 전체가 코드 그림으로 돌아가지 않게 한다.
export const VIEW_MIRROR = {
  front_left_45: 'front_right_45', front_right_45: 'front_left_45',
  sideLeft: 'sideRight', sideRight: 'sideLeft',
  back_left_45: 'back_right_45', back_right_45: 'back_left_45',
};
export function resolveViewImage(view, available) {
  const has = (k) => {
    if (!k) return false;
    if (available instanceof Set) return available.has(k);
    if (Array.isArray(available)) return available.includes(k);
    return !!(available && available[k]);
  };
  if (has(view)) return { key: view, mirror: false };
  const m = VIEW_MIRROR[view];
  if (has(m)) return { key: m, mirror: true };
  if (has('idle')) return { key: 'idle', mirror: false };
  return { key: '', mirror: false };
}
