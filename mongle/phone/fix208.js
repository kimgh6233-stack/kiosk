// v208: 폴더 안 앱을 말하거나 누르면 루나가 폴더 아래에 숨어 있지 않고
// 폴더 안 그 아이콘 자리로 가서 표시하고 톡 눌러 주는 모습이 보이게 한다.
// 금융·전화·결제 앱은 열지 않고 직접 누르기 안내만 한다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix208) return;
  window.__fix208 = true;
  try { navigator.serviceWorker?.register('sw.js?v=208', { updateViaCache: 'none' }).then(r => r.update && r.update()).catch(() => {}); } catch (e) {}

  const $ = (s) => document.querySelector(s);
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s.·_-]/g, '');
  const SENSITIVE = /(토스|toss|mpop|엠팝|삼성증권|금융|은행|뱅크|뱅킹|증권|카드|결제|송금|이체|계좌|잔액|페이|지갑|월렛|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|보험|연금|신한|국민|우리은행|하나은행|기업은행|카카오뱅크|케이뱅크|홈택스|정부24|주식|코인|대출|적금|예금|펀드|wallet|bank|payment|securities|finance|invest|trading|crypto|paypal|전화|통화|phone|call)/i;

  const style = document.createElement('style');
  style.textContent = `
    body.folder-open #pet{opacity:1 !important;visibility:visible !important;z-index:9997 !important}
    #folder-overlay{z-index:9000 !important}
    .dc208-mark{position:fixed;z-index:10001;border:3px solid #e4572e;border-radius:20px;pointer-events:none;
      box-shadow:0 0 0 3px rgba(255,255,255,.9),0 6px 18px rgba(0,0,0,.28)}
    .dc208-luna{position:fixed;z-index:10002;pointer-events:none;object-fit:contain;
      filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));will-change:transform,left,top}
    .dc208-ripple{position:fixed;z-index:10003;width:18px;height:18px;margin:-9px 0 0 -9px;border:3px solid #fff;
      border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px rgba(228,87,46,.85)}
    .folder-item.dc208-pressed{transform:scale(.9) !important;transition:transform 120ms ease-out !important}
    #bubble.dc208{max-width:min(230px,calc(100vw - 28px)) !important;z-index:10004 !important;pointer-events:none !important}
    #bubble.dc208 #bubble-actions button{pointer-events:auto !important;min-height:36px}
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('ver-badge');
    if (!b) {
      b = document.createElement('div'); b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:10005;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver'); if (v) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }
  badge(); setInterval(badge, 1000);

  function itemName(el) {
    return (el.getAttribute('aria-label') || el.querySelector('.folder-item-label')?.textContent ||
      el.getAttribute('data-app') || el.getAttribute('data-name') || el.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function showGuide(name) {
    const bubble = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    if (!bubble || !bt) return;
    bubble.classList.add('show', 'dc208'); bubble.classList.remove('counting');
    bubble.style.visibility = 'visible'; bubble.style.opacity = '1';
    bt.textContent = `${name || '이 앱'}은 제가 열지 않아요.\n아이콘을 직접 눌러 주세요.`;
    if (ba) {
      ba.innerHTML = '';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = '닫기'; btn.className = 'primary';
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); bubble.classList.remove('show', 'dc208'); });
      ba.appendChild(btn);
    }
    try {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(bt.textContent.replace(/\n/g, ' '));
        u.lang = 'ko-KR'; u.pitch = 1.15; u.rate = 1.02; speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  let animSeq = 0;
  function lunaGoesToIcon(el) {
    if (!el) return;
    const seq = ++animSeq;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    document.querySelectorAll('.dc208-mark,.dc208-luna,.dc208-ripple').forEach((n) => n.remove());

    const mark = document.createElement('div');
    mark.className = 'dc208-mark';
    mark.style.left = (r.left - 5) + 'px'; mark.style.top = (r.top - 5) + 'px';
    mark.style.width = (r.width + 10) + 'px'; mark.style.height = (r.height + 10) + 'px';
    document.body.appendChild(mark);

    const pet = $('#pet');
    const petRect = pet ? pet.getBoundingClientRect() : null;
    const img = pet ? pet.querySelector('img') : null;
    const size = Math.max(64, Math.min(104, (petRect && petRect.width) || 88));
    // 아이콘 중심을 가리지 않게, 아이콘 오른쪽 아래 옆자리에 서서 앞발로 톡 친다.
    const endX = Math.max(6, Math.min(innerWidth - size - 6, r.left + r.width - size * 0.42));
    const endY = Math.max(6, Math.min(innerHeight - size - 6, r.top + r.height - size * 0.72));
    const startX = petRect && petRect.width ? petRect.left : endX;
    const startY = petRect && petRect.height ? petRect.top : Math.min(innerHeight - size - 6, endY + 120);

    const luna = document.createElement('img');
    luna.className = 'dc208-luna'; luna.alt = '';
    if (img && img.src) luna.src = img.src;
    luna.style.width = size + 'px'; luna.style.height = size + 'px';
    luna.style.left = startX + 'px'; luna.style.top = startY + 'px';
    document.body.appendChild(luna);
    if (pet) pet.style.visibility = 'hidden';

    const dist = Math.hypot(endX - startX, endY - startY);
    const dur = Math.max(240, Math.min(520, 220 + dist * 0.55));
    const t0 = performance.now();
    function frame(now) {
      if (seq !== animSeq) return;
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const bob = Math.sin(p * Math.PI * 4) * (1 - p) * 5;
      luna.style.left = (startX + (endX - startX) * e) + 'px';
      luna.style.top = (startY + (endY - startY) * e - Math.abs(bob)) + 'px';
      luna.style.transform = `scaleX(${endX < startX ? -1 : 1})`;
      if (p < 1) { requestAnimationFrame(frame); return; }
      // 도착: 아이콘이 눌리는 모습 + 물결
      el.classList.add('dc208-pressed');
      const ripple = document.createElement('div');
      ripple.className = 'dc208-ripple';
      ripple.style.left = (r.left + r.width / 2) + 'px';
      ripple.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(ripple);
      if (ripple.animate) ripple.animate(
        [{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(3.2)', opacity: 0 }],
        { duration: 420, easing: 'ease-out' });
      if (luna.animate) luna.animate(
        [{ transform: `scaleX(${endX < startX ? -1 : 1}) translateY(0)` },
         { transform: `scaleX(${endX < startX ? -1 : 1}) translateY(6px) scale(.96)` },
         { transform: `scaleX(${endX < startX ? -1 : 1}) translateY(0)` }],
        { duration: 260, easing: 'ease-out' });
      if (navigator.vibrate) navigator.vibrate(12);
      setTimeout(() => el.classList.remove('dc208-pressed'), 180);
      setTimeout(() => {
        if (seq !== animSeq) return;
        mark.remove(); luna.remove(); ripple.remove();
        if (pet) pet.style.visibility = '';
      }, 900);
    }
    requestAnimationFrame(frame);
  }

  // 폴더 안 아이콘을 직접 누르면: 루나가 그 자리로 가서 눌러 주는 모습이 먼저 보인다.
  // 실제 열기는 기존 흐름이 맡는다(합성 클릭을 만들지 않는다).
  document.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const el = e.target.closest('#folder-grid .folder-item, .folder-item');
    if (!el) return;
    const name = itemName(el);
    if (name && SENSITIVE.test(name)) return; // 클릭 단계에서 안내만 한다
    lunaGoesToIcon(el);
  }, true);

  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const el = e.target.closest('#folder-grid .folder-item, .folder-item');
    if (!el) return;
    const name = itemName(el);
    if (name && SENSITIVE.test(name)) {
      e.preventDefault(); e.stopImmediatePropagation();
      // 표시만 하고 열지 않는다
      const r = el.getBoundingClientRect();
      document.querySelectorAll('.dc208-mark').forEach((n) => n.remove());
      const mark = document.createElement('div');
      mark.className = 'dc208-mark';
      mark.style.left = (r.left - 5) + 'px'; mark.style.top = (r.top - 5) + 'px';
      mark.style.width = (r.width + 10) + 'px'; mark.style.height = (r.height + 10) + 'px';
      document.body.appendChild(mark);
      setTimeout(() => mark.remove(), 2600);
      showGuide(name);
    }
  }, true);

  // 말하거나 텍스트로 폴더 안 앱을 부르면: 폴더가 열린 뒤 그 아이콘으로 루나가 간다.
  let lastCommand = '', lastCommandAt = 0;
  function rememberCommand(text) {
    const t = String(text || '').trim();
    if (!t) return;
    lastCommand = t; lastCommandAt = Date.now();
    setTimeout(tryVoiceFolderIcon, 60);
  }
  const form = $('#ask');
  if (form) form.addEventListener('submit', () => {
    const input = $('#ask-input');
    if (input) rememberCommand(input.value);
  }, true);
  // 음성 인식 결과는 입력칸·상태 문구에 나타날 수 있어 함께 본다.
  setInterval(() => {
    const input = $('#ask-input');
    const state = ($('#listen-state') || {}).textContent || '';
    const heard = state.match(/[“\"](.+?)[”\"]/);
    if (heard && /(열어|켜|실행|눌러|찾아|표시)/.test(heard[1])) rememberCommand(heard[1]);
    else if (input && input.value && /(열어|켜|실행|눌러)/.test(input.value) &&
             norm(input.value) !== norm(lastCommand)) rememberCommand(input.value);
  }, 500);

  function tryVoiceFolderIcon() {
    if (!lastCommand || Date.now() - lastCommandAt > 8000) return;
    const overlay = $('#folder-overlay');
    if (!overlay || overlay.hidden) return;
    const target = norm(lastCommand.replace(/(루나야|루나|은리야|은리|동치미야|동치미)/g, '')
      .replace(/(앱|어플)?\s*(좀\s*)?(열어|켜|실행해|실행|눌러|들어가|찾아|표시해|보여)\S*$/i, ''));
    if (!target) return;
    const items = [...document.querySelectorAll('#folder-grid .folder-item')];
    const el = items.find((it) => norm(itemName(it)) === target) ||
               items.find((it) => norm(itemName(it)) && (norm(itemName(it)).includes(target) || target.includes(norm(itemName(it)))));
    if (!el) return;
    const name = itemName(el);
    lastCommand = '';
    if (SENSITIVE.test(name)) { showGuide(name); return; }
    lunaGoesToIcon(el);
  }
  const grid = $('#folder-grid');
  if (grid) new MutationObserver(() => setTimeout(tryVoiceFolderIcon, 30))
    .observe(grid, { childList: true });
  new MutationObserver(() => setTimeout(tryVoiceFolderIcon, 30))
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
