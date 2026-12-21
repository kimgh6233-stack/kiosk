/* 대파AI 접근성: 시각·청각 장애가 있어도 음성, 말풍선, 큰 자막, 진동, 화면 낭독으로 같은 도움을 받습니다. */
(function(){
  'use strict';
  if(window.__daepaAccessibility) return;
  window.__daepaAccessibility = true;
  var KEY = 'daepa-accessibility-v1';
  /* v229: 큰 자막 창(#daepa-caption)은 기본으로 뜨지 않는다. 대파AI 안내는 말풍선(.lg-bubble/#bubble)으로만 보이고,
     사용자가 접근성 패널에서 '큰 자막'을 직접 켤 때(captionsOptIn)만 화면 아래 자막이 보인다. */
  var defaults = {largeText:false,captions:false,captionsOptIn:false,highContrast:false,vibration:true,reduceMotion:false,flashAlerts:false,flashOptIn:false};
  var settings = Object.assign({}, defaults);
  try { settings = Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(e){}
  if(settings.captions && !settings.captionsOptIn) settings.captions = false;   // 예전 기본값(captions:true)으로 저장된 값은 끈다
  if(settings.flashAlerts && !settings.flashOptIn) settings.flashAlerts = false;   // 2026-12-22: 테두리 깜빡임은 직접 켠 경우에만(예전 기본 켜짐 저장값 끔)
  if(matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && localStorage.getItem(KEY) === null) settings.reduceMotion = true;

  var style = document.createElement('style');
  style.id = 'daepa-accessibility-style';
  style.textContent = [
    '#daepa-a11y-btn{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:calc(8px + env(safe-area-inset-bottom));z-index:2147483000;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:44px;min-height:44px;height:44px;padding:0 11px 0 9px;box-sizing:border-box;border-radius:999px;border:1.5px solid rgba(245,226,180,.88);background:rgba(5,24,24,.92);color:#FFF8E9;font:700 12px/1 system-ui,-apple-system,sans-serif;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.32);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#daepa-a11y-btn svg{width:16px;height:16px;flex:none;display:block;color:#F5E2B4}',
    '#daepa-a11y-btn:active{background:rgba(9,34,34,.98)}',
    '#daepa-a11y-backdrop{position:fixed;inset:0;z-index:2147482999;background:rgba(2,10,10,.28);touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#daepa-a11y-backdrop[hidden]{display:none!important}',
    '#daepa-a11y-btn:focus-visible,#daepa-a11y-panel button:focus-visible,#daepa-a11y-panel input:focus-visible{outline:4px solid #FFD166;outline-offset:3px}',
    '#daepa-a11y-panel{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:calc(60px + env(safe-area-inset-bottom));z-index:2147483001;width:min(340px,calc(100vw - 16px));max-height:min(72dvh,560px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:16px;box-sizing:border-box;border-radius:18px;border:2px solid #F5E2B4;background:rgba(5,24,24,.97);color:#FFF8E9;font:16px/1.55 system-ui,-apple-system,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.45)}',
    '#daepa-a11y-panel[hidden]{display:none!important}',
    '#daepa-a11y-panel h2{margin:0 44px 6px 0;font-size:21px;line-height:1.3}',
    '#daepa-a11y-panel p{margin:0 0 12px;color:#EDE3C8}',
    '#daepa-a11y-close{position:sticky;top:0;float:right;z-index:5;display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:-6px -6px 0 0;padding:0;border-radius:50%;border:1.5px solid #F5E2B4;background:rgba(5,24,24,.92);color:#FFF8E9;font-size:22px;line-height:1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#daepa-a11y-close:active{background:rgba(245,226,180,.18)}',
    '.daepa-a11y-row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:52px;padding:8px 0;border-top:1px solid rgba(245,226,180,.28);cursor:pointer}',
    '.daepa-a11y-row span{font-weight:700}.daepa-a11y-row small{display:block;font-weight:400;color:#D8D2C2}',
    '.daepa-a11y-row input{flex:0 0 auto;width:30px;height:30px;accent-color:#E2C285}',
    '#daepa-caption{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482999;width:min(680px,calc(100vw - 280px));min-width:200px;padding:6px 12px;border-radius:12px;border:1.5px solid rgba(245,226,180,.9);background:rgba(0,0,0,.86);color:#fff;font:700 clamp(13px,2.2vw,18px)/1.35 system-ui,-apple-system,sans-serif;text-align:center;pointer-events:none;box-shadow:0 8px 22px rgba(0,0,0,.36);max-height:120px;overflow:hidden}',
    /* v228(mobile): 자막 바는 화면 맨 아래 오른쪽의 작은 자막 칸(접근성 버튼 옆)에 붙여 카드·루나·입력칸을 덮지 않는다. */
    '@media(max-width:759px){#daepa-caption{left:calc(97px + env(safe-area-inset-left));right:8px;bottom:calc(8px + env(safe-area-inset-bottom));transform:none;width:auto;padding:6px 10px;border-width:1.5px;border-radius:12px;font:700 clamp(13px,3.7vw,18px)/1.35 system-ui,-apple-system,sans-serif;text-align:center;max-height:120px;overflow:hidden}}',
    '@media(max-width:759px){html.daepa-large-text #daepa-caption{left:calc(132px + env(safe-area-inset-left))}}',
    'html.daepa-a11y-panel-open #daepa-caption{display:none!important}',
    '#daepa-caption[hidden]{display:none!important}',
    '#daepa-flash{position:fixed;inset:0;z-index:2147482998;pointer-events:none;border:6px solid transparent;box-sizing:border-box}',
    '#daepa-flash.on{border-color:#FFD166;transition:border-color .18s ease-out}',
    'html.daepa-large-text{font-size:125%!important}',
    'html.daepa-large-text body{font-size:20px!important;line-height:1.75!important}',
    'html.daepa-large-text button,html.daepa-large-text input,html.daepa-large-text textarea,html.daepa-large-text select{min-height:52px!important;font-size:18px!important}',
    'html.daepa-large-text #luna-guide .lg-bubble,html.daepa-large-text .lg-bubble{max-width:min(72vw,280px)!important;font-size:18px!important;line-height:1.5!important;-webkit-line-clamp:5!important}',
    'html.daepa-large-text #luna-guide .lg-pill,html.daepa-large-text .lg-pill{font-size:16px!important;min-height:44px!important}',
    'html.daepa-high-contrast body{background:#000!important;color:#fff!important}',
    'html.daepa-high-contrast a,html.daepa-high-contrast button,html.daepa-high-contrast input,html.daepa-high-contrast textarea{color:#fff!important;border-color:#FFD166!important}',
    'html.daepa-high-contrast button,html.daepa-high-contrast input,html.daepa-high-contrast textarea,html.daepa-high-contrast .panel,html.daepa-high-contrast #luna-sheet{background:#111!important}',
    'html.daepa-high-contrast :focus-visible{outline:4px solid #FFD166!important;outline-offset:3px!important}',
    'html.daepa-reduce-motion *,html.daepa-reduce-motion *::before,html.daepa-reduce-motion *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}',
    'body.luna-open #daepa-caption{display:none!important}',
    '.daepa-sr-only{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}'
  ].join('\n');
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.id = 'daepa-a11y-btn'; btn.type = 'button';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="6.9" r="1.5" fill="currentColor"/><path d="M7.2 10.6h9.6M12 10.6v4.2m0 0-2.6 3.9m2.6-3.9 2.6 3.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>접근성</span>';
  btn.setAttribute('aria-haspopup','dialog'); btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','daepa-a11y-panel');
  btn.setAttribute('aria-label','접근성 도움 열기. 큰 글씨, 자막, 고대비, 진동, 움직임 줄이기 설정');

  var panel = document.createElement('section');
  panel.id = 'daepa-a11y-panel'; panel.hidden = true;
  panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','false'); panel.setAttribute('aria-labelledby','daepa-a11y-title');
  panel.innerHTML = '<button id="daepa-a11y-close" type="button" aria-label="접근성 도움 닫기">×</button>' +
    '<h2 id="daepa-a11y-title">접근성 도움</h2>' +
    '<p>시각·청각 장애가 있어도 대파AI의 음성, 말풍선, 자막, 진동으로 같은 안내를 받을 수 있어요.</p>' +
    row('largeText','큰 글씨','글씨와 버튼을 크게 보여요') +
    row('captions','큰 자막','대파AI가 말하는 내용을 화면 아래 크게 보여요') +
    row('highContrast','고대비','검은 배경과 밝은 글씨로 또렷하게 보여요') +
    row('vibration','진동 알림','중요한 안내와 선택을 진동으로 알려요') +
    row('flashAlerts','화면 테두리 알림','소리를 듣기 어려울 때 테두리로 알려요') +
    row('reduceMotion','움직임 줄이기','화면 움직임과 반짝임을 줄여요');
  function row(key,label,help){
    return '<label class="daepa-a11y-row"><span>'+label+'<small>'+help+'</small></span><input type="checkbox" data-daepa-a11y="'+key+'" aria-label="'+label+'"></label>';
  }

  var backdrop = document.createElement('div');
  backdrop.id = 'daepa-a11y-backdrop'; backdrop.hidden = true; backdrop.setAttribute('aria-hidden','true');

  var caption = document.createElement('div');
  caption.id = 'daepa-caption'; caption.hidden = true;
  caption.setAttribute('role','status'); caption.setAttribute('aria-live','polite'); caption.setAttribute('aria-atomic','true');
  var live = document.createElement('div');
  live.className = 'daepa-sr-only'; live.setAttribute('role','status'); live.setAttribute('aria-live','polite'); live.setAttribute('aria-atomic','true');
  var flash = document.createElement('div'); flash.id = 'daepa-flash'; flash.setAttribute('aria-hidden','true');

  function mount(){
    if(!document.body) return setTimeout(mount,30);
    document.body.appendChild(flash); document.body.appendChild(caption); document.body.appendChild(live);
    document.body.appendChild(backdrop); document.body.appendChild(btn); document.body.appendChild(panel);
    apply(false); labelControls(); observe();
  }

  function save(){ try{localStorage.setItem(KEY,JSON.stringify(settings));}catch(e){} }
  function apply(announce){
    document.documentElement.classList.toggle('daepa-large-text',!!settings.largeText);
    document.documentElement.classList.toggle('daepa-high-contrast',!!settings.highContrast);
    document.documentElement.classList.toggle('daepa-reduce-motion',!!settings.reduceMotion);
    panel.querySelectorAll('[data-daepa-a11y]').forEach(function(input){ input.checked = !!settings[input.dataset.daepaA11y]; });
    if(!(settings.captions && settings.captionsOptIn)) caption.hidden = true;
    if(announce) say('접근성 설정을 저장했어요.', false);
  }
  panel.addEventListener('change',function(e){
    var input = e.target.closest && e.target.closest('[data-daepa-a11y]');
    if(!input) return;
    settings[input.dataset.daepaA11y] = input.checked;
    if(input.dataset.daepaA11y === 'captions') settings.captionsOptIn = input.checked;   // 사용자가 직접 켠 경우에만 자막 창 표시
    if(input.dataset.daepaA11y === 'flashAlerts') settings.flashOptIn = input.checked;   // 테두리 알림도 직접 켠 경우에만
    save(); apply(true); buzz(35);
  });
  panel.addEventListener('click',function(e){ e.stopPropagation(); });
  function focusEl(el){ if(!el) return; try{ el.focus({preventScroll:true}); }catch(e){ try{ el.focus(); }catch(err){} } }
  function togglePanel(open){
    open = !!open;
    panel.hidden = !open;
    backdrop.hidden = !open;
    document.documentElement.classList.toggle('daepa-a11y-panel-open', open);
    btn.setAttribute('aria-expanded',open?'true':'false');
    if(open){ focusEl(panel.querySelector('input')); }
    else { focusEl(btn); }
  }
  function closePanel(){ if(!panel.hidden) togglePanel(false); }
  /* iOS Safari·인앱 WebView에서도 반응이 빠르도록 touchend와 click을 함께 받되,
     한 번의 손가락 터치가 두 번 처리되지 않게 350ms 잠금으로 중복 토글을 막는다. */
  function bindTap(el, fn){
    if(!el) return;
    var last = 0, sx = 0, sy = 0, tracking = false;
    el.addEventListener('touchstart', function(e){
      if(e.touches && e.touches.length === 1){ tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
    }, {passive:true});
    el.addEventListener('touchmove', function(e){
      if(!tracking || !e.touches || !e.touches[0]) return;
      if(Math.abs(e.touches[0].clientX - sx) > 12 || Math.abs(e.touches[0].clientY - sy) > 12) tracking = false;
    }, {passive:true});
    el.addEventListener('touchcancel', function(){ tracking = false; }, {passive:true});
    el.addEventListener('touchend', function(e){
      if(!tracking) return;
      tracking = false;
      if(e.cancelable) e.preventDefault();
      e.stopPropagation();
      var now = Date.now();
      if(now - last < 350) return;
      last = now;
      fn(e);
    }, {passive:false});
    el.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      var now = Date.now();
      if(now - last < 350) return;
      last = now;
      fn(e);
    });
  }
  bindTap(btn,function(){ togglePanel(panel.hidden); buzz(25); });
  bindTap(panel.querySelector('#daepa-a11y-close'),closePanel);
  bindTap(backdrop,closePanel);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !panel.hidden){ e.stopPropagation(); togglePanel(false); } });
  window.addEventListener('storage',function(e){
    if(e.key!==KEY) return;
    try{settings=Object.assign({},defaults,JSON.parse(e.newValue||'{}'));if(settings.captions && !settings.captionsOptIn) settings.captions=false;if(settings.flashAlerts && !settings.flashOptIn) settings.flashAlerts=false;apply(false);}catch(err){}
  });

  var captionTimer = 0, lastText = '', lastAt = 0;
  function buzz(pattern){ if(settings.vibration && navigator.vibrate){ try{navigator.vibrate(pattern);}catch(e){} } }
  var lastFlashAt = 0;
  function flashAlert(){
    if(!settings.flashAlerts || !settings.flashOptIn) return;
    var now = Date.now();
    if(now - lastFlashAt < 8000) return;   // 반복 깜빡임 방지: 중요 안내에만, 최소 8초 간격
    lastFlashAt = now;
    flash.classList.add('on'); setTimeout(function(){flash.classList.remove('on');},650);
  }
  function say(text, important){
    text = String(text || '').replace(/\s+/g,' ').trim();
    if(!text || text.length > 500) return;
    var now = Date.now();
    if(text === lastText && now - lastAt < 1800) return;
    lastText = text; lastAt = now;
    live.textContent = ''; setTimeout(function(){live.textContent=text;},30);
    if(settings.captions && settings.captionsOptIn){
      caption.textContent = text; caption.hidden = false;
      clearTimeout(captionTimer);
      captionTimer = setTimeout(function(){caption.hidden=true;}, Math.max(4500, Math.min(12000, text.length*180)));
    }
    if(important){ buzz([60,40,60]); flashAlert(); }
  }
  window.DaepaAccessibility = {say:say,settings:function(){return Object.assign({},settings);},open:function(){togglePanel(true);}};

  function labelControls(root){
    (root || document).querySelectorAll('button,input,textarea,select,a[href],img').forEach(function(el){
      if(el.id && el.id.indexOf('daepa-a11y')===0) return;
      if(el.tagName==='IMG' && !el.hasAttribute('alt')) el.setAttribute('alt','');
      if((el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT') && !el.getAttribute('aria-label')){
        var label = el.id && document.querySelector('label[for="'+CSS.escape(el.id)+'"]');
        el.setAttribute('aria-label',(label && label.textContent.trim()) || el.placeholder || el.name || '입력칸');
      }
      if(el.tagName==='BUTTON' && !el.getAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label','버튼');
    });
  }
  function observe(){
    var selectors = '.lg-bubble,#toast,.toast,[role="status"],#doneMsg,.da-msg,#panel';
    var observer = new MutationObserver(function(records){
      records.forEach(function(record){
        var node = record.target.nodeType===1 ? record.target : record.target.parentElement;
        if(!node || node.closest('#daepa-a11y-panel,#daepa-caption')) return;
        labelControls(node);
        var hit = node.closest && node.closest(selectors);
        if(hit && hit.textContent.trim()){
          /* v228: 같은 글이 화면 말풍선(.lg-bubble, #bubble)에 이미 보이면 큰 자막으로 한 번 더 덮지 않는다. 말풍선이 숨겨진(음성만) 때만 자막이 대신 보인다. */
          var visBub = hit.closest && hit.closest('.lg-bubble,#bubble,#listen-state');
          if(visBub){ var br=visBub.getBoundingClientRect(), bs=getComputedStyle(visBub);
            if(br.width>1 && br.height>1 && bs.display!=='none' && bs.visibility!=='hidden' && parseFloat(bs.opacity)>0.05) return; }
          /* 타로 루나 말풍선은 음성만 모드가 아니면 같은 글을 화면에 보여 준다. 스크롤·입력 중 잠시 숨은 것까지 자막으로 덮지 않는다. */
          if(hit.closest && hit.closest('.lg-bubble')){ var _lg=document.getElementById('luna-guide'); if(_lg && !_lg.classList.contains('lg-voice-only')) return; }
          say(hit.textContent, /완료|확인|오류|실패|듣는 중|선택|카드/.test(hit.textContent));
        }
      });
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    document.addEventListener('click',function(e){
      if(e.target.closest && e.target.closest('#daepa-a11y-btn,#daepa-a11y-panel,#daepa-a11y-backdrop,#daepa-caption')) return;
      var el=e.target.closest && e.target.closest('button,a[href],.card,.pick,.plan');
      if(!el) return;
      buzz(20);
      var label=el.getAttribute('aria-label') || el.textContent.replace(/\s+/g,' ').trim();
      if(label && /카드|결제|이메일|질문|코드/.test(label)) say(label, /카드|결제|이메일/.test(label));
    },true);
    window.addEventListener('luna-speaking-start',function(){ buzz(45); });   // 말할 때마다 테두리 깜빡이지 않음(2026-12-22)
    window.addEventListener('luna-speaking-end',function(){ buzz(25); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
