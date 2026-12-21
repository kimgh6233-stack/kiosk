/* 루나 만남 반응 (2026-12-21 사용자 실제 보고)
   카드 동물이 열리거나 루나가 열린 카드/다른 대파 AI 곁에 오면
   카드 위로 올라가지 않고, 지금 안전 자리에서 인사하고 폴짝 장난칩니다.
   말풍선은 기본 안내일 때만 잠깐 바꾸고, 듣기·입력·다른 안내 중에는 건드리지 않습니다.
   소리는 내지 않습니다(BGM·다른 오디오와 겹치지 않게 말풍선만). */
(function(){
  'use strict';
  if(window.__lunaMeetLoaded)return;
  window.__lunaMeetLoaded=true;

  var DEFAULT_BUBBLE='저를 두 번 터치하고 말씀해 주세요';
  var LINES=[
    '안녕! 반가워!',
    '와, 만났다! 같이 놀자!',
    '헤헤, 여기 있었구나!',
    '안녕안녕! 폴짝!'
  ];
  var lastByKey={}, lastAny=0, lineIdx=0, bubbleTimer=null, playTimer=null;
  var reduce=false;
  try{reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}

  var style=document.createElement('style');
  style.textContent=
    '#luna-guide.luna-meet-play .lg-pet{animation:lunaMeetHop 1.25s ease-out!important;transform-origin:50% 92%}' +
    '@keyframes lunaMeetHop{0%{transform:translateY(0) rotate(0)}18%{transform:translateY(-14px) rotate(-4deg)}36%{transform:translateY(0) rotate(3deg)}54%{transform:translateY(-9px) rotate(4deg)}72%{transform:translateY(0) rotate(-2deg)}100%{transform:translateY(0) rotate(0)}}' +
    '.luna-meet-spark{position:fixed;z-index:2147483000;pointer-events:none;font-size:17px;line-height:1;color:#F5E2B4;text-shadow:0 1px 8px rgba(0,0,0,.55);animation:lunaMeetSpark 1.25s ease-out forwards}' +
    '@keyframes lunaMeetSpark{0%{opacity:0;transform:translateY(6px) scale(.7)}25%{opacity:1}100%{opacity:0;transform:translateY(-30px) scale(1.15) rotate(14deg)}}' +
    '@media(prefers-reduced-motion:reduce){#luna-guide.luna-meet-play .lg-pet{animation:none!important}.luna-meet-spark{display:none!important}}';
  document.head.appendChild(style);

  function root(){return document.getElementById('luna-guide');}
  function visibleRect(el){
    if(!el||!el.getBoundingClientRect)return null;
    var r=el.getBoundingClientRect();
    if(r.width<8||r.height<8||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;
    return r;
  }
  function overlapArea(a,b){
    var x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    return (x>0&&y>0)?x*y:0;
  }
  function distanceToRect(cx,cy,r){
    var dx=Math.max(r.left-cx,0,cx-r.right);
    var dy=Math.max(r.top-cy,0,cy-r.bottom);
    return Math.hypot(dx,dy);
  }
  function inputFocused(){
    var ae=document.activeElement;
    return !!(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable));
  }

  function sparkles(targetRect,lunaRect){
    if(reduce)return;
    /* 카드 동물 얼굴을 가리지 않게 카드 위 모서리 바깥에서만 반짝입니다. */
    var onLeft=(lunaRect.left+lunaRect.right)/2<(targetRect.left+targetRect.right)/2;
    var baseX=onLeft?targetRect.left-34:targetRect.right+10;
    var marks=['✦','♡','✦'];
    marks.forEach(function(mark,i){
      var s=document.createElement('span');
      s.className='luna-meet-spark';
      s.textContent=mark;
      s.setAttribute('aria-hidden','true');
      s.style.left=Math.max(4,Math.min(innerWidth-22,baseX+i*13))+'px';
      s.style.top=Math.max(4,targetRect.top-12-i*7)+'px';
      s.style.animationDelay=(i*0.14)+'s';
      document.body.appendChild(s);
      setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s);},1800);
    });
  }

  function greet(target,key,retry){
    if(document.hidden||inputFocused())return false;
    var now=Date.now();
    if(now-lastAny<4500)return false;
    if(lastByKey[key]&&now-lastByKey[key]<60000)return false;
    var r=root(), tr=visibleRect(target);
    if(!r||!tr)return false;
    if(r.classList.contains('luna-away'))return false;
    var rr=r.getBoundingClientRect();
    if(rr.width<10||rr.height<10)return false;

    /* 카드/상대를 가린 상태에서는 장난치지 않습니다.
       안전 구역 가드가 옆 빈자리로 옮긴 뒤 한 번만 다시 시도합니다. */
    if(overlapArea(rr,tr)>900){
      if(!retry&&window.__lunaEnsureSafe){
        try{window.__lunaEnsureSafe(true);}catch(e){}
        setTimeout(function(){greet(target,key,true);},750);
      }
      return false;
    }

    lastAny=now;
    lastByKey[key]=now;

    var LT=window.LunaTarot;
    if(LT&&LT.setFace){try{LT.setFace('happy');}catch(e){}}

    r.classList.remove('luna-meet-play');
    void r.offsetWidth;
    r.classList.add('luna-meet-play');
    clearTimeout(playTimer);
    playTimer=setTimeout(function(){r.classList.remove('luna-meet-play');},1400);

    sparkles(tr,rr);

    /* 말풍선: 기본 안내이거나 직전 만남 인사일 때만 바꿉니다.
       듣는 중·답하는 중·입력 중 안내를 덮지 않습니다. */
    var bubble=r.querySelector('.lg-bubble');
    if(bubble&&!r.classList.contains('luna-tight')){
      var cur=bubble.textContent.trim();
      if(cur===DEFAULT_BUBBLE||LINES.indexOf(cur)>=0){
        var text=LINES[lineIdx%LINES.length];
        lineIdx++;
        bubble.textContent=text;
        r.classList.remove('luna-quiet');
        r.classList.add('lg-say');
        clearTimeout(bubbleTimer);
        bubbleTimer=setTimeout(function(){
          if(bubble.textContent.trim()===text){
            bubble.textContent=DEFAULT_BUBBLE;
            r.classList.remove('lg-say');
          }
          if(LT&&LT.setFace){try{LT.setFace('idle');}catch(e){}}
        },3200);
      }
    }
    return true;
  }

  /* 열린 카드 동물: pick.html(.card.flipped) + 첫 페이지 무료 카드(.pick.is-picked) */
  function cardTargets(){
    var out=[];
    document.querySelectorAll('.card.flipped').forEach(function(el){
      out.push({el:el,key:'pick-card-'+(el.dataset.n||'')});
    });
    document.querySelectorAll('.pick.is-picked').forEach(function(el){
      out.push({el:el,key:'free-card-'+(el.dataset.i||'')});
    });
    return out;
  }

  /* 다른 대파 AI가 같은 화면(DOM)에 나타나는 경우도 같은 인사로 맞이합니다.
     갤럭시 동치미 오버레이처럼 웹페이지 밖 캐릭터는 웹에서 감지할 수 없습니다. */
  function peerTargets(){
    var out=[];
    document.querySelectorAll('[data-daepa-peer],.daepa-peer,[data-daepa-ai]').forEach(function(el){
      if(el.id==='luna-guide'||el.closest('#luna-guide'))return;
      out.push({el:el,key:'peer-'+(el.getAttribute('data-daepa-peer')||el.getAttribute('data-daepa-ai')||el.className||'friend')});
    });
    return out;
  }

  function checkNear(){
    if(document.hidden||inputFocused())return;
    var r=root();if(!r||r.classList.contains('luna-away'))return;
    var rr=r.getBoundingClientRect();
    if(rr.width<10)return;
    var cx=rr.left+rr.width/2, cy=rr.top+rr.height/2;
    var targets=peerTargets().concat(cardTargets());
    for(var i=0;i<targets.length;i++){
      var tr=visibleRect(targets[i].el);
      if(!tr)continue;
      if(overlapArea(rr,tr)>900)continue; /* 가린 상태에서는 인사하지 않음 */
      if(distanceToRect(cx,cy,tr)<=190){
        if(greet(targets[i].el,targets[i].key,false))return;
      }
    }
  }

  /* 카드가 막 열리는 순간: 뒤집힘이 끝날 즈음 인사합니다.
     루나가 멀리 있어도 카드 동물이 나타난 것을 보고 반가워합니다. */
  var seenOpen={};
  function checkOpened(){
    cardTargets().concat(peerTargets()).forEach(function(t){
      if(seenOpen[t.key])return;
      seenOpen[t.key]=true;
      setTimeout(function(){
        if(!greet(t.el,t.key,false)){
          /* 말풍선/자리 사정으로 못 했으면 다음 근접 확인에서 다시 만날 수 있게 풉니다. */
          delete seenOpen[t.key];
          delete lastByKey[t.key];
        }
      },420);
    });
    /* 카드가 닫히면 다음에 다시 열릴 때 또 인사할 수 있게 기록을 지웁니다. */
    Object.keys(seenOpen).forEach(function(key){
      var still=cardTargets().concat(peerTargets()).some(function(t){return t.key===key;});
      if(!still){delete seenOpen[key];delete lastByKey[key];}
    });
  }

  if('MutationObserver' in window){
    var moTimer=null;
    var mo=new MutationObserver(function(){
      clearTimeout(moTimer);
      moTimer=setTimeout(checkOpened,60);
    });
    mo.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
  }
  setInterval(checkNear,900);
  setTimeout(checkOpened,900);

  window.__lunaMeetGreet=greet;
})();
