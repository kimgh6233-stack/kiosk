// 말로 한 명령을 폰 안에서 먼저 알아듣기 (API 키 없이도 동작, 카톡 문장은 밖으로 보내지 않음)

const APP_WORDS = [
  ['kakaotalk', /(카카오\s*톡|카톡)/],
  ['chrome', /(크롬|chrome)/i],
  ['safari', /(사파리|safari)/i],
  ['youtube', /(유튜브|youtube)/i],
  ['naver', /(네이버|naver)/i],
];

export const APP_NAMES = {
  kakaotalk: '카카오톡', chrome: '크롬', safari: '사파리', youtube: '유튜브', naver: '네이버',
};

function findApp(text) {
  for (const [id, re] of APP_WORDS) if (re.test(text)) return id;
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
    if (query) return { action: 'web_search', app: app === 'kakaotalk' ? 'safari' : app, query };
  }

  // 3) 앱 열기: "크롬 열어줘", "카톡 켜줘"
  if (/(열어|켜|실행|틀어)/.test(text)) {
    const app = findApp(text);
    if (app) return { action: 'open_app', app };
  }

  // 4) 앱 이름만: "네이버", "카톡", "유튜브 앱", "네이버 좀"
  const bare = text.replace(/\s*(?:앱|어플)?\s*(?:좀)?\s*(?:요|으로\s*가자|로\s*가자|가자)?$/, '').trim();
  for (const [id, re] of APP_WORDS) {
    if (new RegExp('^' + re.source + '$', re.flags).test(bare)) return { action: 'open_app', app: id };
  }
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

// 앱 바로가기 주소
export function appUrl(app) {
  return {
    kakaotalk: 'kakaotalk://',
    chrome: 'googlechrome://',
    safari: 'https://www.google.com/',
    youtube: 'youtube://',
    naver: 'naversearchapp://',
  }[app] || '';
}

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
export function appFallback(app) {
  return {
    naver: 'https://m.naver.com/',
    youtube: 'https://m.youtube.com/',
    chrome: 'https://www.google.com/',
  }[app] || '';
}

// 버스 번호를 네이버 지도에서 열기 (실시간 도착은 버스 정보 열쇠가 생기면 직접 말해 줄 예정)
export function busUrl(no) {
  return `https://m.map.naver.com/search2/search.naver?query=${encodeURIComponent(no + '번 버스')}`;
}

// 단축어 앱의 '몽글카톡' 단축어 실행 (입력: 첫 줄 받는 사람, 둘째 줄부터 메시지)
export function kakaoShortcutUrl(recipient, message) {
  const input = `${recipient}\n${message}`;
  return `shortcuts://run-shortcut?name=${encodeURIComponent('몽글카톡')}&input=text&text=${encodeURIComponent(input)}`;
}
