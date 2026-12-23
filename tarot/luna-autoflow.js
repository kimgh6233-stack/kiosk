/* 루나 자동 안내 흐름 (2026-12-21 사용자 확정 시나리오)
   먼저 말 걸기 → 두 번 터치 음성 → 공감 → 3장·5장 안내(가격 부담되면 1장) → 크몽 결제 뒤
   인증번호 창 → 장수 확인 → 질문창 → 왼손 5초 카드 뽑기 → 카드 감탄 →
   이메일 안내 → 미리보기 → 같이 읽기(3초 꾹 누르면 안 읽기) → 6분 뒤 감사인사.
   한계: 결제·코드 발급은 크몽/서버가 하며 루나가 대신 결제하지 않는다.
   API 결제 없이 화면 안에서만 규칙으로 답하며, 손님 문장을 외부로 보내거나 저장하지 않는다.
   임의 문장 음성은 기기 기본 목소리 금지 규칙 때문에 말풍선으로 천천히 읽는다.
   제작 목소리가 있는 고정 문장은 기존 speak 경로를 탄다. */
(function(){
'use strict';
if(window.__lunaAutoflowLoaded)return; window.__lunaAutoflowLoaded=true;
var NAMES={1:'하얀 늑대',2:'붉은 판다',3:'하얀 백조',4:'황금 올빼미',5:'은여우',6:'황금 사슴',7:'검은 표범',8:'하얀 토끼',9:'플라밍고',10:'공작'};
var timers=[], reading=false, readCancelled=false, greeted=false;
function later(fn,ms){var t=setTimeout(fn,ms);timers.push(t);return t;}
function say(text,ms){ if(window.__lunaSay) window.__lunaSay(text,ms||7000); }
function seq(list,gap){ list.forEach(function(t,i){ later(function(){say(t,6500);}, i*(gap||4200)); }); }
function isPick(){ return !!document.getElementById('codeEntry'); }
function scrollToEl(el){ if(el) el.scrollIntoView({behavior:'smooth',block:'center'}); }
/* 5) 리딩 뒤 6분 감사인사: 페이지가 바뀌어도 세션에 마감 시각을 남겨 한 번만 말한다. */
var thanksTimer=null;
function scheduleThanks(){
  var deadline=Date.now()+6*60*1000;
  try{
    var old=+sessionStorage.getItem('luna-thanks-at')||0;
    if(old>Date.now()) deadline=old; else sessionStorage.setItem('luna-thanks-at',String(deadline));
    if(sessionStorage.getItem('luna-thanks-done'))return;
  }catch(e){}
  clearTimeout(thanksTimer);
  thanksTimer=setTimeout(function(){
    if(document.hidden){ scheduleThanksRetry(); return; }
    try{sessionStorage.setItem('luna-thanks-done','1');sessionStorage.removeItem('luna-thanks-at');}catch(e){}
    say('고마워요! 다음에 또 놀러 와요~',8000);
  },Math.max(0,deadline-Date.now()));
}
function scheduleThanksRetry(){ clearTimeout(thanksTimer); thanksTimer=setTimeout(scheduleThanks,30000); }
try{
  var savedThanks=+sessionStorage.getItem('luna-thanks-at')||0;
  if(savedThanks&&!sessionStorage.getItem('luna-thanks-done')) scheduleThanks();
}catch(e){}

/* 1) 첫 터치 인사 뒤 먼저 말 걸기 (첫 페이지, 한 번만, 말풍선으로) */
function greet(){
  if(greeted||isPick())return;
  if(document.body.classList.contains('luna-open')){ later(greet,5000); return; }
  try{ if(sessionStorage.getItem('luna-greeted'))return; sessionStorage.setItem('luna-greeted','1'); }catch(e){}
  greeted=true;
  seq([
    '안녕하세요? 어떤 고민이 있어서 들어오셨을까요?',
    '저에게 말씀하실 거면 저를 두 번 터치하고 음성을 허용해 주세요. 얘기를 들어드릴게요.'
  ],4600);
}
/* 첫 터치 인사(kingcarrot타로에 어서오세요) 뒤에 고민 질문을 잇는다.
   터치 전에는 기본 말풍선이 터치를 안내하므로 먼저 말 걸지 않는다. */
var waitLuna=setInterval(function(){
  if(document.getElementById('luna-guide')&&window.__lunaSay&&(window.__lunaFirstGreetDone)){
    clearInterval(waitLuna); later(greet,4000);
  }
},600);
window.addEventListener('luna-first-greet',function(){
  var iv=setInterval(function(){
    if(document.getElementById('luna-guide')&&window.__lunaSay){ clearInterval(iv); clearInterval(waitLuna); later(greet,4000); }
  },400);
  setTimeout(function(){clearInterval(iv);},30000);
});
setTimeout(function(){clearInterval(waitLuna);},120000);

/* 2) 손님 말 처리: 고민 공감·구매 안내 / 결제 완료 → 인증번호 창 */
window.__lunaAutoflowHandle=function(raw){
  var t=String(raw||'').trim(); if(!t)return false;
  if(/(안\s*할래|하기\s*싫|부담|돈\s*없|무료만|공짜만|결제\s*안|그냥\s*구경|강요하지)/.test(t)){
    say('네, 전혀 강요하지 않을게요. 편하게 구경만 하셔도 되고, 원하시면 가입 없이 무료 타로 뽑기만 해 보세요. 세 장 중 한 장을 고르면 돼요.',7500);
    later(function(){scrollToEl(document.getElementById('sanctuary'));},900);
    return true;
  }
  if(/(공짜로\s*봐|무료로\s*봐|무료\s*리딩|공짜\s*리딩)/.test(t)){
    say('무료로는 오늘의 타로 뽑기(세 장 중 한 장 선택)를 해 드릴 수 있어요. 질문에 맞춘 1:1 리딩은 크몽 결제가 필요하지만, 부담되시면 무료 타로만 보셔도 돼요.',8000);
    later(function(){scrollToEl(document.getElementById('sanctuary'));},900);
    return true;
  }
  var planMatch=t.match(/([135])\s*장/);
  if(/(구매했|결제했|샀어|구매 완료|결제 완료)/.test(t)){
    var plan=planMatch?planMatch[1]:'';
    say('아 네! '+(plan?plan+'장 구매하셨군요. ':'')+'결제했어요 페이지로 안내할게요. 여기에 인증번호를 넣어 주세요. 제가 기다릴게요.',7500);
    later(function(){
      var code=document.getElementById('codeEntry');
      if(code){ scrollToEl(code); var inp=document.getElementById('codeTop'); if(inp)later(function(){try{inp.focus({preventScroll:true});}catch(e){}},700); }
      else{
        var btn=document.getElementById('alreadyPaidBtn')||document.querySelector('a[href*="entry=code"]');
        if(btn){ scrollToEl(btn); btn.classList.add('luna-paid-spot'); later(function(){btn.classList.remove('luna-paid-spot');},6000); }
      }
    },900);
    return true;
  }
  if(/(고민|결혼|남편|아내|연애|남자친구|여자친구|남친|여친|헤어|이별|짝사랑|돈|월급|빚|직장|회사|상사|이직|취업|시험|공부|가족|엄마|아빠|친구|불안|힘들|우울|외로|기분|속상|걱정|무서|답답|막막|잠이\s*안)/.test(t)&&t.length>=4){
    var topic=/결혼|남편|아내/.test(t)?'결혼 고민':/연애|남자친구|여자친구|남친|여친|헤어|이별|짝사랑/.test(t)?'연애 고민':/돈|월급|빚/.test(t)?'돈 고민':/직장|회사|상사|이직|취업/.test(t)?'일 고민':/가족|엄마|아빠/.test(t)?'가족 고민':/시험|공부/.test(t)?'공부 고민':'고민';
    seq([
      '아, '+topic+'이 있으시군요. 마음이 많이 쓰이셨겠어요. 괜찮아요, 천천히 같이 봐요.',
      '그럼 같이 타로카드로 고민에 대해 알아볼까요? 깊게 보시려면 3장이나 5장을 추천해 드려요.',
      '그래도 가격이 부담되시면 1장만 하셔도 돼요. 편하게 고르세요.',
      '크몽에서 결제하시고 메시지가 오면, 안내에 따라 저에게 다시 오셔서 “결제했어”라고 하시면 인증번호 넣는 창으로 안내해 드릴게요. 다녀오세요!'
    ],4600);
    later(function(){
      var cta=document.querySelector('.kmong-cta')||document.querySelector('a[href*="kmong.com"]');
      if(cta){ scrollToEl(cta); cta.classList.add('luna-paid-spot'); later(function(){cta.classList.remove('luna-paid-spot');},7000); }
    },14400);
    return true;
  }
  return false;
};

/* 3) 카드 고르기 페이지 단계 안내 */
if(isPick()){
  var lastCodeMsg='', announcedCards={}, emailWarned=false, previewAsked=false;
  var codeMsg=document.getElementById('codeMsg');
  if(codeMsg){
    new MutationObserver(function(){
      var m=codeMsg.textContent||'';
      if(m===lastCodeMsg)return; lastCodeMsg=m;
      var pm=m.match(/([135])장 리딩/);
      if(/확인 완료/.test(m)){
        seq([
          '네! 인증번호 확인했어요! '+(pm?pm[1]+'장 구매하셨네요!':''),
          '그럼 질문창으로 안내할게요. 고민의 질문을 짧고 간단하게 넣어 주실래요?'
        ],4200);
      }else if(/이미 사용한|찾을 수 없어요|쓸 수 없어요/.test(m)){
        say('인증번호를 다시 확인해 주세요. 크몽 메시지로 받은 번호 그대로 넣어 주세요.',6500);
      }
    }).observe(codeMsg,{childList:true,characterData:true,subtree:true});
  }
  [['codeTop','인증번호를 크몽 메시지로 받은 그대로 넣어 주세요.'],['code','인증번호를 크몽 메시지로 받은 그대로 넣어 주세요.'],['q','고민의 질문을 짧고 간단하게 넣어 주세요. 한 번에 한 가지만 적어 주시면 더 잘 읽어 드릴게요.'],['email','이메일 틀리지 않게 넣어 주세요! 실수하면 리딩을 이메일로 못 받으세요.']].forEach(function(pair){
    var el=document.getElementById(pair[0]); if(!el||el.__lunaFlowFocus)return; el.__lunaFlowFocus=true;
    el.addEventListener('focus',function(){ say(pair[1],6500); });
  });
  var q=document.getElementById('q');
  if(q){
    q.addEventListener('change',function(){
      if(!q.value.trim())return;
      say('좋아요. 이제 카드 뽑기로 안내할게요. 신중하게 고민하시고 왼손을 카드 위에 5초 정도 올린 뒤, 하나씩 천천히 뽑아 보세요!',8000);
      later(function(){scrollToEl(document.getElementById('grid'));},1000);
    });
  }
  var grid=document.getElementById('grid');
  if(grid){
    new MutationObserver(function(){
      var flipped=grid.querySelectorAll('.card.flipped');
      flipped.forEach(function(c){
        var n=+c.dataset.n;
        if(announcedCards[n])return; announcedCards[n]=true;
        later(function(){ say('우와! '+NAMES[n]+' 카드네요! 카드가 나왔어요.',5500); },700);
      });
      var needEl=document.querySelector('.plan[aria-pressed="true"]');
      var need=needEl?+needEl.dataset.n:0;
      if(need&&flipped.length>=need&&!emailWarned){
        emailWarned=true;
        later(function(){
          seq([
            '카드를 다 뽑으셨어요! 이제 이메일 넣는 곳으로 안내할게요.',
            '이메일 틀리지 않게 넣어 주세요! 실수하면 리딩을 이메일로 못 받으세요.'
          ],4400);
          later(function(){scrollToEl(document.getElementById('email'));},1200);
        },2600);
      }
    }).observe(grid,{attributes:true,subtree:true,attributeFilter:['class']});
  }
  /* 4) 미리보기 → 같이 읽기 제안, 3초 꾹 누르면 안 읽기 */
  var mailOut=document.getElementById('mailOut');
  function startReading(text){
    if(readCancelled||reading)return; reading=true;
    var lines=String(text).split(/\n+/).map(function(s){return s.trim();}).filter(function(s){return s.length>3;}).slice(0,40);
    say('그럼 제가 천천히 같이 읽어 드릴게요.',4500);
    lines.forEach(function(line,i){
      later(function(){ if(!readCancelled) say(line.slice(0,180),9000); }, 3200+i*5200);
    });
    later(function(){ reading=false; if(!readCancelled)say('여기까지예요. 이메일 받기를 누르면 이 리딩이 이메일로 가요.',6500); },3200+lines.length*5200);
  }
  if(mailOut){
    new MutationObserver(function(){
      var txt=mailOut.innerText||'';
      if(/이메일을 보냈어요/.test(txt)) scheduleThanks();
      if(previewAsked||!/미리보기/.test(txt)||txt.length<200)return;
      previewAsked=true; readCancelled=false; scheduleThanks();
      say('리딩 미리보기가 나왔어요! 제가 같이 읽어 드릴까요? 싫으시면 저를 3초 동안 꾹 눌러 주세요.',8000);
      later(function(){ if(!readCancelled) startReading(txt); },9000);
    }).observe(mailOut,{childList:true,subtree:true});
  }
  /* 루나 3초 꾹 누르기 = 읽기 취소 (기존 4초 홈센터보다 먼저) */
  var pressTimer=null;
  document.addEventListener('pointerdown',function(e){
    if(!e.target.closest||!e.target.closest('#luna-guide .lg-pet'))return;
    pressTimer=setTimeout(function(){
      if(reading||previewAsked){ readCancelled=true; reading=false; say('네, 읽지 않을게요. 편하게 직접 보세요.',5000); }
    },3000);
  },true);
  ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
    document.addEventListener(ev,function(){clearTimeout(pressTimer);},true);
  });
}
})();
