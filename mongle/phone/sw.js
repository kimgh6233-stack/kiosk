// v252 (2027-01-02): 이름 호출 "네!" 말풍선 머리 위 앵커 · 날씨 Worker 실응답 연결(실패 시에만 검색 안내, Open-Meteo CC BY 4.0 표기) · 상단 배너와 상단 요소 겹침 0px(fix252). 캐시 이름 dongchimi-v252-fix.
// v251 (2027-01-02): 이름 호출 상태 저장·유지, 이름 부르면 즉시 "네!" 대답+듣기 표정+바로 명령 듣기, 미지원·권한 거부 1회 정직 안내. 캐시 이름 dongchimi-v251-fix.
// v250 (2027-01-02): 표정 맥락 반응(무작위 표정·혼잣말 제거) + 듣기 중 이동·메뉴 허용. 캐시 이름 dongchimi-v250-fix.
// v249 (2027-01-01): 자유 대화 두뇌를 daepa-ai-worker(질문 로그 강제 OFF) 1순위 + Apps Script 중계 폴백으로 연결. 캐시 이름 dongchimi-v249-fix.
// v248 수정(2026-12-29): 실아이폰 v247 영상 9건 통합 수정 — fix238/239/240/247 삭제·fix248로 통합(알약 1개·이름표 불투명·말풍선 폴더 회피·카운트다운/안내 카드 아래 시트·이동 속도·빈 빨간 박스·앱 이동 안내·제목). 캐시 이름 dongchimi-v248-fix.
// v247 수정(2026-12-29): 이름표·상태 칩 rAF 동기화(fix247)·screen-mode 입력창 키보드 위 고정. 캐시 이름 dongchimi-v247-fix.
// v246 수정(2026-12-29): index.html 버전 상수 246 일치(재로딩 루프 제거), 유결 8방향 최신 정본 교체, fix234 SHELL 추가, 캐시 이름 dongchimi-v246-fix.
// v244: 이름 부르면 네 대답+듣기 준비, 노래 틀어 주기(fix244). 캐시 목록에 244 추가.
// v242: 홈센터 닫기 버튼 가림 수정(제목 줄 sticky·배지 숨김·닫기 48px, fix242). 캐시 목록에 242 추가.
// v241: 홈센터·설정 버튼 안 열림 수정(키보드 올라온 상태에서 pointerdown으로 바로 열기·설정창 z-index 130·뒤따르는 click 삼킴, fix241). 캐시 목록에 241 추가.
// v239: 유결 문워크(sideLeft 거울) 수정·알약 정중앙 고정·시작 정중앙·머리 위 말풍선 정중앙(fix239·app.js). 캐시 목록에 239 추가.
// v238: 실기기 제보 알약·말풍선·접근성 버튼·이름표 겹침 수정(fix238). 캐시 목록에 238 추가.
// v237: 아이폰 대파 AI를 유결(유결 등급 토끼)로 교체, 렉 최적화(쉬는 동안 rAF 30fps·루나 네 발 그림 제거·#hop::after 마스크+블렌드 제거·중복 tidy 타이머 정리). fix232(무파 690KB) 빠짐, 유결 16장은 외부 webp.
// v237 보완(같은 v237): 상단 힌트 말풍선이 알약에 겹쳐 왼쪽 위로 튀던 fix204 transform 덮어쓰기 제거·app.js 알약 윗선 보정, 통제실 아이폰 동치미 카드 유결(관리자 000000) 표기.
// v236: 이름표 기본 화면 표시·겹침 이동, 알약 검색·독 가림 방지, 폴더 렉 완화(fix236).
// v235: 이름표 표시·말풍선 가림 축소·입력 카드 축소·렉 완화·무파 명칭 통일(fix235). 캐시 목록에 235 추가.
// v233: 옛 주소 갇힘 방지(고정 링크 대조·자동 갈아타기), 홈센터=동치미앱 설정창 명칭, 무파 유지.
// v232: 아이폰 대파 AI를 무파(은리 000002 무파 톤 3D 8방향+표정, fix232)로 교체. fix231 루나 그림은 더 이상 불러오지 않는다.
// v231: 루나 무파 톤 8방향(fix231) 캐시 추가.
// v230: 움직임 렉 수정(fix229 측정 캐시·fix215/216 중복 계산 제거·제작소 감시 범위 축소). 캐시 목록에 230 추가.
// v229: 아이폰 동치미 캐릭터 소실·알약 분리·회색 사각형 잔상·하단 접근성 버튼 가림 수정(fix229). 캐시 목록에 229 추가.
// v228: 버전 표기 통일(배지·홈센터 v228), 말풍선·알약·입력 카드·접근성 버튼 겹침 정리. 캐시 목록에 228 추가.
// v227: 비서·제작 두뇌(fix227) 계획·체크리스트·글·아이디어·요약·다음 단계. 캐시 목록에 227 추가.
// v226: 맛집·치킨집·병원·약국 등 장소 검색 네이버 연결. 캐시 목록에 226 추가.
// v225: 말하기 방식 둘 다 기본·홈센터·주변 네이버 찾기(fix225). 캐시 목록에 225 추가.
// v224: 두 번 터치 음성인식 수정(fix224). 캐시 목록에 224 추가.
// v223: typing·keyboard 중 말풍선 compact 적용(fix220). 캐시 목록에 223 추가.
// v222: 대파AI 3D 클레이 쉐이딩·무료 Gemini 두뇌 중계·아이폰 단축어 입구(?shortcut_text/?ask). 캐시 목록에 222 추가.
// v221: 버전 표기 불일치로 인한 1분마다 재로딩 수정. 캐시 목록에 221 추가.
// v220: 말풍선 아이콘 가림 축소·긴 계획 말풍선 잘림 수정(fix220). 캐시 목록에 220 추가.
// v219: 대파 AI 두뇌 층(fix219) 추가. 캐시 목록에 219 추가.
// v217: 알약 표시 제어 충돌 수정(fix215·fix216). 캐시 목록에 217 추가.
// v216: 클라우드 검토 수정. 실제 앱 목록 기본값·API 키 입력 제거, 알약·첫 실행 단순화. 홈 2·3페이지·앱 보관함·말풍선 상태에서도 알약 표시, 옛 워커 등록 경합 차단.
// v167: 루나 한 마리·알약·말풍선 하나씩, 네 발 몸 유지, 폴더 직행.
// 동치미 오프라인 껍데기: 새 파일이 있으면 먼저 받고, 인터넷이 없을 때만 저장된 화면을 쓴다.
// v164: 루나는 네 발로 걷고 뛰며 발이 교차하고, 도착하면 두 발로 서서 안내한다. v162: 사진·시계 아이콘 깨짐·겹침을 고치고 터치 이동을 빠르게 했다. v161: 설정에서 바탕화면 영상 가져오기를 맨 위로 올렸다. v160: 공개 화면에서는 실제 앱 로고·이름을 가리고, 개인폰 홈 화면에서 직접 넣은 배경에서만 앱·이름이 보인다. v159: 실제 앱 로고·이름·글자 타일 없이 우리 타일만 보인다. v158: 앱 보관함을 다시 만들되 다른 회사 앱 로고와 이름은 보여 주지 않는다. v157: 아래 독 폴더 속 다른 회사 앱 로고를 우리 그림으로 바꾸고 사진 속 독 폴더 그림도 지웠다. v155: 폴더 열러 가는 속도를 거리별로 빠르게 했다. v154: 기본 폴더·아이콘과 다운로드 받는 창을 넣었다. 링크 미리보기 이미지는 512px 분홍 토끼 후드 동치미 캐릭터다. v152: 앱 안 배경 영상(bg-video-data.js)을 껍데기에 넣었다. 홈 화면 아이콘은 실제 동치미 캐릭터 PNG 파일(icon-180.png·icon-512.png)을 쓴다.
// 없는 파일 주소를 서비스 워커가 만들어 주면 아이폰이 홈 화면 추가 때 가져가지 못해 남색 '동' 글자로 떨어진다.
const CACHE = 'dongchimi-v252-fix';
// v165: 실제로 불러오는 버전 주소만 미리 받는다. 안 쓰는 버전의 큰 그림 파일을 또 받으면 시작이 늦어진다.
const SHELL = ['./', './index.html', './app.css?v=252', './app.js?v=252', './fix193.js?v=252', './fix194.js?v=252', './fix195.js?v=252', './fix196.js?v=252', './fix197.js?v=252', './fix198.js?v=252', './fix199.js?v=252', './fix200.js?v=252', './fix201.js?v=252', './fix202.js?v=252', './fix203.js?v=252', './fix204.js?v=252', './fix205.js?v=252', './daepa-factory-base.js?v=252', './fix207.js?v=252', './fix210.js?v=252', './fix215.js?v=252', './fix216.js?v=252', './fix227.js?v=252', './fix219.js?v=252', './fix220.js?v=252', './fix224.js?v=252', './fix225.js?v=252', './fix229.js?v=252', './fix234.js?v=252', './fix235.js?v=252', './fix236.js?v=252', './fix237.js?v=252', './fix241.js?v=252', './fix242.js?v=252', './fix243.js?v=252', './fix244.js?v=252', './fix248.js?v=252', './fix252.js?v=252', './daepa-accessibility.js?v=252', './commands.js?v=252', './icons.js?v=97', './scan.js?v=162', './manifest.webmanifest?v=252', './icon-180.png', './icon-512.png', './faces3d.js?v=252', './bg-video-data.js?v=164', './quad.js?v=252', './yugyeol/front.webp?v=252', './yugyeol/front_left.webp?v=252', './yugyeol/left.webp?v=252', './yugyeol/back_left.webp?v=252', './yugyeol/back.webp?v=252', './yugyeol/back_right.webp?v=252', './yugyeol/right.webp?v=252', './yugyeol/front_right.webp?v=252', './yugyeol/idle.webp?v=252', './yugyeol/happy.webp?v=252', './yugyeol/listen.webp?v=252', './yugyeol/think.webp?v=252', './yugyeol/sad.webp?v=252', './yugyeol/surprised.webp?v=252', './yugyeol/sleepy.webp?v=252', './yugyeol/yawn.webp?v=252'];

self.addEventListener('install', (event) => {
  // 설치 때 HTTP 캐시에 남은 옛 index/app.js를 새 캐시에 넣지 않게 reload로 받는다.
  // v181: 핵심 파일(index·app.js·app.css)을 못 받으면 새 워커를 켜지 않는다.
  // 반쯤 받은 캐시로 옛 캐시를 지우면 오프라인에서 옛 화면도 새 화면도 못 연다.
  const critical = ['./index.html', './app.css?v=252', './app.js?v=252'];
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await Promise.all(critical.map((path) => cache.add(new Request(path, { cache: 'reload' }))));
    await Promise.allSettled(SHELL.filter((path) => !critical.includes(path)).map((path) => cache.add(new Request(path, { cache: 'reload' }))));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isDoc = event.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');
  // v152: 버전이 붙은 파일(app.js·commands.js·faces3d.js·app.css 등)은 내용이 고정이라
  // 매번 네트워크로 다시 받지 않고 저장된 것을 바로 쓴다. 예전에는 열 때마다
  // 큰 파일을 전부 다시 받아 시작과 움직임이 끊겼다. 문서는 아래에서 항상 새로 확인한다.
  const ver = url.searchParams.get('v');
  if (!isDoc && url.origin === self.location.origin && ['252', '251', '250', '249', '248', '247', '246', '245', '244', '243', '242', '241', '240', '239', '238', '237', '236', '235', '233', '232', '231', '230', '229', '228', '227', '226', '225', '224', '223', '222', '221', '220', '219', '218', '217', '216', '215', '214', '213', '212', '211', '210', '209', '208', '207', '206', '205', '204', '203', '202', '200', '201', '200', '199', '198','197', '196', '195', '194', '193', '192', '191', '190', '189', '188', '187', '186', '185', '184', '182', '181', '167', '165', '164', '162', '161', '160', '159', '158', '157', '156', '155', '152', '150', '97'].includes(ver)
      && !url.searchParams.has('t') && !url.searchParams.has('check')) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    })));
    return;
  }
  event.respondWith(
    // 문서(index)는 HTTP 캐시를 거치지 않는다. 옛 index가 오면 옛 코드가 마이크를 켠다.
    fetch(event.request, isDoc ? { cache: 'no-store' } : undefined)
      .then(async (response) => {
        // 옛 버전 파일과 명령 주소(?cmd=·?visit=)는 새 캐시에 넣지 않는다.
        // 넣어 두면 오프라인에서 옛 코드가 되살아나거나 명령이 다시 실행될 수 있다.
        const fileVer = url.searchParams.get('v');
        if (response && response.ok && url.origin === self.location.origin
            && (!fileVer || ['252','251','250','249','248','200','199','97','150','152','155','156','157','158','159','160','161','162','163','164','165','167','181','182','184','185','186','187','188','189','190','191','192','193','194','195','196','197','198','199','200','201','202','203','204','205','206','207','208','209','210','211','212','213','214','215','216','217','218','219','220','221','222','223','224','225','226','227','228','229','230','231','232','233','235','236','237','238','239','240','241','242','243','244','245','246','247','248'].includes(fileVer))
            && !url.searchParams.has('t') && !url.searchParams.has('check') && !url.searchParams.has('u')
            && !url.searchParams.has('cmd') && !url.searchParams.has('visit')) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        }
        if (response && !response.ok && url.origin === self.location.origin) {
          const hit = await caches.match(event.request);
          if (hit) return hit;
          if (event.request.mode === 'navigate') {
            const shell = await caches.match('./index.html');
            if (shell) return shell;
          }
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
