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
  { id: 'parking', name: '주차등록', words: ['주차등록', '주차'] },
  { id: 'muse', name: 'Muse', words: ['muse', '뮤즈'] },
  { id: 'metaai', name: 'Meta AI', words: ['metaai', '메타ai', '메타에이아이', '메타'] },
  { id: 'kling', name: 'KLINGAI', words: ['klingai', '클링ai', '클링에이아이', '클링'] },
  { id: 'chrome', name: 'Chrome', words: ['chrome', '크롬'], url: 'googlechrome://', fallback: 'https://www.google.com/' },
  { id: 'heyzyla', name: 'HeyZyla', words: ['heyzyla', '헤이질라', '질라'] },
  { id: 'mongle', name: '몽글이', words: ['몽글이앱'] },
  { id: 'finance', name: '금융', words: ['금융'] },
  { id: 'nextstop', name: '이번정거장', words: ['이번정거장', '정거장'] },
  { id: 'productivity', name: '생산성', words: ['생산성'] },
  { id: 'mpop', name: 'mPOP', words: ['mpop', '엠팝', '엠pop'] },
  { id: 'netflix', name: '넷플릭스', words: ['넷플릭스', '넷플리스', '넷플', 'netflix'], url: 'nflx://', fallback: 'https://www.netflix.com/' },
  { id: 'kakaotalk', name: '카카오톡', words: ['카카오톡', '카톡'], url: 'kakaotalk://' },
  { id: 'naver', name: '네이버', words: ['네이버', 'naver'], url: 'naversearchapp://', fallback: 'https://m.naver.com/' },
  { id: 'instagram', name: '인스타그램', words: ['인스타그램', '인스타', 'instagram'], url: 'instagram://', fallback: 'https://www.instagram.com/' },
  { id: 'kurly', name: '컬리', words: ['컬리', '마켓컬리', 'kurly'] },
  // 목록에는 없지만 말로 부를 수 있는 앱
  { id: 'youtube', name: '유튜브', words: ['유튜브', 'youtube'], url: 'youtube://', fallback: 'https://m.youtube.com/', extra: true },
  { id: 'safari', name: '사파리', words: ['사파리', 'safari'], url: 'https://www.google.com/', extra: true },
];
export const ICON_ORDER = APPS.filter((a) => !a.extra).map((a) => a.id);
export const APP_NAMES = Object.fromEntries(APPS.map((a) => [a.id, a.name]));
const BY_ID = Object.fromEntries(APPS.map((a) => [a.id, a]));
// 긴 이름부터 찾아야 "네이버 블로그"가 "네이버"로 잘못 잡히지 않음
const WORDS = APPS.flatMap((a) => a.words.map((w) => [w, a.id])).sort((a, b) => b[0].length - a[0].length);
const norm = (t) => t.toLowerCase().replace(/[\s.·]/g, '');

export function findApp(text) {
  const t = norm(text);
  for (const [w, id] of WORDS) if (t.includes(w)) return id;
  return '';
}
function exactApp(text) {
  const t = norm(text);
  for (const [w, id] of WORDS) if (t === w) return id;
  return '';
}

function tidyMessage(m) {
  let s = m.trim().replace(/^["'“‘]|["'”’]$/g, '').trim();
  s = s.replace(/\s*(?:이?라고|하고)$/, '');      // "~라고" 떼기
  s = s.replace(/다고$/, '다');                      // "늦는다고" → "늦는다"
  return s.trim();
}

export function parseLocal(raw) {
  const text = raw.trim().replace(/[.!?]+$/, '');
  if (!text) return null;
  if (isWake(text)) return { action: 'wake' };
  const bus = parseBus(raw);
  if (bus) return bus;

  // 1) 카카오톡 보내기: "카톡으로 엄마한테 오늘 늦는다고 보내줘", "엄마한테 카톡으로 ~ 보내줘"
  let m = text.match(/^(?:(?:카카오톡|카톡)\s*(?:으로|에서|로)?\s*)?(.+?)\s*(?:한테|에게|께)\s*(?:(?:카카오톡|카톡)\s*(?:으로|로)?\s*)?(.+?)\s*(?:라고\s*)?(?:보내|전해|전송|남겨)/);
  if (m && /(카카오톡|카톡)/.test(text)) {
    const recipient = m[1].replace(/(카카오톡|카톡)\s*(으로|로)?/g, '').trim();
    const message = tidyMessage(m[2]);
    if (recipient && message) return { action: 'kakao_message', recipient, message };
  }

  // 2) 검색: "유튜브에서 고양이 영상 검색해줘", "오늘 날씨 찾아줘"
  m = text.match(/^(?:(카카오톡|카톡|크롬|사파리|유튜브|네이버)\s*(?:에서|으로|로)\s*)?(.+?)\s*(?:좀\s*)?(?:검색해|검색 해|찾아)/);
  if (m) {
    const app = m[1] ? findApp(m[1]) : 'safari';
    const query = m[2].replace(/\s*(?:을|를)$/, '').trim();
    const ok = ['youtube', 'naver', 'chrome', 'safari'];
    if (query) return { action: 'web_search', app: ok.includes(app) ? app : 'safari', query };
  }

  // 3) 앱 열기: "크롬 열어줘", "넷플릭스 켜줘", "주차등록 눌러줘"
  m = text.match(/^(.+?)\s*(?:앱|어플)?\s*(?:좀\s*)?(?:열어|켜|실행|틀어|눌러|들어가)/);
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

// 이름만 부르기: "몽글아", "몽글아아", "몽글이야", "몽글이"
export function isWake(raw) {
  return /^(?:헤이\s*)?몽글(?:아+|이야|이|아야)?[\s.!?~]*$/.test(raw.trim());
}

// 버스 도착: "5627 언제 도착해?", "5627번 버스 몇 분 남았어", "143번 언제 와"
export function parseBus(raw) {
  const text = raw.trim();
  if (!/(언제|몇\s*분|도착|남았|오(?:냐|니|나|는지|고\s*있)|와\??$|버스)/.test(text)) return null;
  const m = text.match(/(?:^|[^0-9A-Za-z])((?:[A-Za-z])?[0-9]{2,4}(?:-[0-9]{1,2})?)(?![0-9]|\s*(?:년|월|일|시|원|개|살|층|호|분))\s*번?\s*(?:버스)?/);
  if (!m) return null;
  if (!/(버스|번)/.test(text) && !/(언제|몇\s*분|도착)/.test(text)) return null;
  return { action: 'bus', no: m[1] };
}

// 앱 바로가기 주소 (아는 앱만)
export function appUrl(app) { return (BY_ID[app] && BY_ID[app].url) || ''; }

export function searchUrl(app, q) {
  const e = encodeURIComponent(q);
  switch (app) {
    case 'youtube': return `https://www.youtube.com/results?search_query=${e}`;
    case 'naver': return `https://search.naver.com/search.naver?query=${e}`;
    case 'chrome': return `googlechromes://www.google.com/search?q=${e}`;
    default: return `https://www.google.com/search?q=${e}`;
  }
}

// 앱이 없어서 바로가기 주소가 안 열릴 때 대신 열 웹 주소
export function appFallback(app) { return (BY_ID[app] && BY_ID[app].fallback) || ''; }

// 버스 번호를 네이버 지도에서 열기 (실시간 도착은 버스 정보 열쇠가 생기면 직접 말해 줄 예정)
export function busUrl(no) {
  return `https://m.map.naver.com/search2/search.naver?query=${encodeURIComponent(no + '번 버스')}`;
}

// 단축어 앱의 '몽글카톡' 단축어 실행 (입력: 첫 줄 받는 사람, 둘째 줄부터 메시지)
export function kakaoShortcutUrl(recipient, message) {
  const input = `${recipient}\n${message}`;
  return `shortcuts://run-shortcut?name=${encodeURIComponent('몽글카톡')}&input=text&text=${encodeURIComponent(input)}`;
}
