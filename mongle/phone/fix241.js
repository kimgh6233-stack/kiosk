// v241: 실제 아이폰 제보(2026-12-24 09:48 캡처) "🏠 홈센터·설정 버튼이 안 눌린다" 수정.
//  원인 1) 빠른 기능이 열린 채(키보드·입력창 typing/show-ask) 홈센터를 누르면,
//          입력칸 blur 뒤 150ms에 app.js가 setQuickActions(false)로 빠른 기능 줄을 닫아
//          버튼이 사라지고 click이 MAIN/BODY로 떨어져 openHomeCenter가 아예 안 불렸다.
//  원인 2) 화면모드(screen-mode)에서는 app.js의 홈 화면 아이콘 터치 처리(포착 pointerdown)가
//          #quick-actions를 제외하지 않아, 버튼 자리에 겹친 홈 아이콘을 누른 것으로 보고
//          e.preventDefault()+stopPropagation()으로 버튼에 이벤트가 닿지 않았다.
//  원인 3) 열려도 #settings(z-index 40)가 #ask(60~70)·#quick-actions(69) 아래라 가려졌고
//          typing 상태가 남아 fix193 closeSettingsIfWrong가 닫아 버릴 수 있었다.
//  수정: app.js 제외 목록에 #quick-actions 추가 + 여기서는 문서 포착 단계(다른 처리보다 먼저)에서
//        pointerdown을 잡아 바로 열고(입력칸 blur·키보드 표시 먼저 내림), 설정창 z-index를 올리며,
//        설정이 열린 동안 입력창·빠른 버튼·알약을 확실히 숨긴다. 뒤따르는 click은 삼킨다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix241) return;
  window.__fix241 = true;
  const $ = (s) => document.querySelector(s);
  const homeBtn = $('#dc225-homecenter');
  const sheet = $('#settings');
  if (!homeBtn || !sheet) return;

  const style = document.createElement('style');
  style.id = 'dc-fix241';
  style.textContent = `
    html body #settings { z-index: 130 !important; }
    html body.settings-open #ask,
    html body.settings-open #quick-actions,
    html body.settings-open #guide-pill { display: none !important; }
    html body.settings-open { overflow: hidden !important; }
  `;
  document.head.appendChild(style);

  let justOpenedAt = 0;
  let swallowUntil = 0;

  function quietAsk() {
    document.body.classList.remove('show-ask', 'typing', 'keyboard-open', 'composing');
    try { document.documentElement.style.setProperty('--keyboard-inset', '0px'); } catch (e) { /* 무시 */ }
    const input = $('#ask-input');
    if (document.activeElement && document.activeElement.blur) {
      try { document.activeElement.blur(); } catch (e) { /* 무시 */ }
    }
    if (input && input.blur) { try { input.blur(); } catch (e) { /* 무시 */ } }
    const qa = $('#quick-actions');
    if (qa) { qa.classList.remove('open'); qa.setAttribute('aria-hidden', 'true'); }
    const pill = $('#guide-pill');
    if (pill) pill.setAttribute('aria-expanded', 'false');
  }

  function openHomeCenter(e) {
    justOpenedAt = Date.now();
    window.__dc225HomeCenterAt = justOpenedAt;   // fix193 closeSettingsIfWrong 예외
    quietAsk();                                  // typing/show-ask 먼저 내려야 가드·표시 규칙이 안 싸운다
    sheet.hidden = false;
    sheet.classList.add('open');
    document.body.classList.add('settings-open');
    sheet.scrollTop = 0;
  }

  // 1) 키보드·입력창이 올라온 상태에서도, 화면모드에서 홈 아이콘 위에 겹쳐 있어도
  //    문서 포착 단계에서 가장 먼저 잡아 한 번 누르면 바로 연다.
  //    (app.js는 모듈이라 이 파일보다 늦게 실행된다 → 같은 document 포착 리스너 중 우리가 먼저 돈다)
  document.addEventListener('pointerdown', (e) => {
    if (!e.target || !e.target.closest) return;
    if (!e.target.closest('#dc225-homecenter')) {
      swallowUntil = 0;   // 다른 곳을 누르면 남은 삼킴 시간을 푼다
      return;
    }
    if (e.isTrusted === false) return;
    if (typeof e.button === 'number' && e.button > 0) return;
    swallowUntil = Date.now() + 700;
    try { e.preventDefault(); } catch (err) { /* 무시 */ }
    try { e.stopImmediatePropagation(); } catch (err) { /* 무시 */ }   // 홈 아이콘 터치·입력 닫기 처리 차단
    openHomeCenter(e);
  }, true);

  // 2) pointerdown 뒤 따라오는 pointerup·touchend·click이 설정창 안 버튼/바깥 영역에
  //    떨어져 설정이 바로 닫히거나 홈 아이콘을 여는 일이 없게 이번 손가락의 나머지 이벤트를 삼킨다.
  function swallow(e) {
    if (Date.now() > swallowUntil) return;
    try { e.stopImmediatePropagation(); } catch (err) { /* 무시 */ }
    if (e.cancelable) { try { e.preventDefault(); } catch (err) { /* 무시 */ } }
  }
  ['pointerup', 'touchend', 'mouseup', 'click'].forEach((t) => document.addEventListener(t, swallow, true));

  // 3) 키보드 Enter·보조기기로 누른 click처럼 pointerdown 없이 오는 경우만 연다.
  homeBtn.addEventListener('click', (e) => {
    if (Date.now() - justOpenedAt < 700) return;   // pointerdown으로 이미 열었다
    if (Date.now() <= swallowUntil) return;
    openHomeCenter(e);
  }, true);

  window.__fix241 = { openHomeCenter, version: 241 };
})();
