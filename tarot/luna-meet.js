/* 루나 만남 놀이·대화 (2026-12-21 사용자 확정)
   같은 화면·같은 공간 전제: 열린 카드 동물이나 같은 화면의 다른 대파 AI를 만나면
   루나가 자기 일터(타로 웹사이트) 안에서 카드 옆 빈자리로 스스로 걸어가
   인사하고, 대답 느낌의 주고받는 말풍선으로 2~3턴 놀고 얘기합니다.
   일터 지키기: 놀이·대화 때문에 일터를 떠나거나 상대 일터로 넘어가지 않습니다.
   사용자 우선: 터치·드래그·입력·듣기가 생기면 놀이를 즉시 중단하고
   사용자가 터치한 곳을 우선합니다. 말풍선 간격은 0.4초 이상 둡니다.
   듣기·답변·입력 중에는 말풍선을 덮지 않고, 소리는 내지 않습니다. */
(function(){
  'use strict';
  if(window.__lunaMeetLoaded)return;
  window.__lunaMeetLoaded=true;
  if(window.__lunaDock)return;   /* 2026-12-22: 타로 웹 도크 모드에서는 카드 옆으로 걸어가지 않습니다 */

  var DEFAULT_BUBBLE='저를 두 번 터치하고 말씀해 주세요';
  var SCRIPTS=[
    [{who:'luna',text:'안녕! 반가워!'},
     {who:'peer',text:'안녕, 루나!'},
     {who:'luna',text:'헤헤, 같이 놀자! 폴짝!'}],
    [{who:'luna',text:'와, 만났다!'},
     {who:'peer',text:'여기 있었어!'},
     {who:'luna',text:'오늘도 반짝반짝하자!'}],
    [{who:'luna',text:'안녕안녕! 잘 있었어?'},
     {who:'peer',text:'응! 루나도 잘 있었어?'},
     {who:'luna',text:'응! 사용자가 부르면 바로 갈게!'}]
  ];
  var lastByKey={}, lastAny=0, scriptIdx=0;
  var generation=0, playing=false, lastUserAt=0;
  var timers=[];
  var reduce=false;
  try{reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}

  var style=document.createElement('style');
  style.textContent=
    '#luna-guide.luna-meet-play .lg-pet{animation:lunaMeetHop 1.25s ease-out!important;transform-origin:50% 92%}' +
    '@keyframes lunaMeetHop{0%{transform:translateY(0) rotate(0)}18%{transform:translateY(-14px) rotate(-4deg)}36%{transform:translateY(0) rotate(3deg)}54%{transform:translateY(-9px) rotate(4deg)}72%{transform:translateY(0) rotate(-2deg)}100%{transform:translateY(0) rotate(0)}}' +
    '.luna-meet-spark{position:fixed;z-index:2147483000;pointer-events:none;font-size:17px;line-height:1;color:#F5E2B4;text-shadow:0 1px 8px rgba(0,0,0,.55);animation:lunaMeetSpark 1.25s ease-out forwards}' +
    '@keyframes lunaMeetSpark{0%{opacity:0;transform:translateY(6px) scale(.7)}25%{opacity:1}100%{opacity:0;transform:translateY(-30px) scale(1.15) rotate(14deg)}}' +
    '.luna-meet-peer-bubble{position:fixed;z-index:2147482999;pointer-events:none;max-width:150px;padding:7px 11px;border-radius:14px;background:rgba(38,28,18,.92);color:#F5E2B4;border:1px solid rgba(245,226,180,.55);font-size:13px;line-height:1.35;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:0;transition:opacity .18s ease-out}' +
    '.luna-meet-peer-bubble.on{opacity:1}' +
    '@media(prefers-reduced-motion:reduce){#luna-guide.luna-meet-play .lg-pet{animation:none!important}.luna-meet-spark{display:none!important}}';
  document.head.appendChild(style);

  function root(){return document.getElementById('luna-guide');}
  function later(fn,ms){
    var gen=generation;
    var id=setTimeout(function(){if(gen===generation)fn();},ms);
    timers.push(id);
    return id;
  }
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
  function sheetOpen(){
    var s=document.getElementById('luna-sheet');
    if(!s)return false;
    var r=s.getBoundingClientRect();
    return r.width>10&&r.height>10&&getComputedStyle(s).visibility!=='hidden'&&getComputedStyle(s).display!=='none';
  }
  function bubbleBusy(){
    var r=root();if(!r)return true;
    if(r.classList.contains('luna-input')||r.classList.contains('luna-tight'))return true;
    var bubble=r.querySelector('.lg-bubble');
    if(!bubble)return true;
    var cur=bubble.textContent.trim();
    if(cur===DEFAULT_BUBBLE)return false;
    for(var i=0;i<SCRIPTS.length;i++)
      for(var j=0;j<SCRIPTS[i].length;j++)
        if(SCRIPTS[i][j].who==='luna'&&SCRIPTS[i][j].text===cur)return false;
    return true;
  }
  function canPlay(){
    if(document.hidden||inputFocused()||sheetOpen()||bubbleBusy())return false;
    var r=root();
    if(!r||r.classList.contains('luna-away'))return false;
    var rr=r.getBoundingClientRect();
    return rr.width>=10&&rr.height>=10;
  }
  function sparkles(targetRect,lunaRect){
    if(reduce)return;
    var onLeft=(lunaRect.left+lunaRect.right)/2<(targetRect.left+targetRect.right)/2;
    var baseX=onLeft?targetRect.left-34:targetRect.right+10;
    ['✦','♡','✦'].forEach(function(mark,i){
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
  var peerBubble=null;
  function showPeerBubble(text,targetRect){
    hidePeerBubble();
    peerBubble=document.createElement('div');
    peerBubble.className='luna-meet-peer-bubble';
    peerBubble.textContent=text;
    peerBubble.setAttribute('aria-hidden','true');
    document.body.appendChild(peerBubble);
    var w=peerBubble.offsetWidth||110,h=peerBubble.offsetHeight||34;
    var x=Math.max(4,Math.min(innerWidth-w-4,targetRect.left+targetRect.width/2-w/2));
    var y=targetRect.top-h-8;
    if(y<4)y=Math.min(innerHeight-h-4,targetRect.bottom+8);
    peerBubble.style.left=x+'px';
    peerBubble.style.top=y+'px';
    requestAnimationFrame(function(){if(peerBubble)peerBubble.classList.add('on');});
  }
  function hidePeerBubble(){
    if(peerBubble&&peerBubble.parentNode)peerBubble.parentNode.removeChild(peerBubble);
    peerBubble=null;
  }
  function hopAndFace(face){
    var r=root();if(!r)return;
    var LT=window.LunaTarot;
    if(LT&&LT.setFace){try{LT.setFace(face||'happy');}catch(e){}}
    r.classList.remove('luna-meet-play');
    void r.offsetWidth;
    r.classList.add('luna-meet-play');
    later(function(){r.classList.remove('luna-meet-play');},1400);
  }
  function sayLuna(text){
    var r=root();if(!r)return;
    var bubble=r.querySelector('.lg-bubble');
    if(!bubble)return;
    bubble.textContent=text;
    r.classList.remove('luna-quiet');
    r.classList.add('lg-say');
  }
  function restoreBubble(){
    var r=root();if(!r)return;
    var bubble=r.querySelector('.lg-bubble');
    if(bubble){
      var cur=bubble.textContent.trim();
      for(var i=0;i<SCRIPTS.length;i++)
        for(var j=0;j<SCRIPTS[i].length;j++)
          if(SCRIPTS[i][j].text===cur){bubble.textContent=DEFAULT_BUBBLE;}
    }
    r.classList.remove('lg-say');
    r.classList.remove('luna-meet-play');
    var LT=window.LunaTarot;
    if(LT&&LT.setFace){try{LT.setFace('idle');}catch(e){}}
  }
  function cancelPlay(userAction){
    if(userAction)lastUserAt=Date.now();
    if(!playing)return;
    generation++;
    playing=false;
    timers.forEach(clearTimeout);
    timers=[];
    hidePeerBubble();
    restoreBubble();
  }
  ['pointerdown','touchstart','keydown','focusin'].forEach(function(ev){
    document.addEventListener(ev,function(){cancelPlay(true);},true);
  });
  document.addEventListener('visibilitychange',function(){
    if(document.hidden)cancelPlay(false);
  });
  function sideSpot(targetRect,lunaRect){
    var w=lunaRect.width,h=lunaRect.height;
    var candidates=[
      {left:targetRect.left-w-10,top:targetRect.bottom-h},
      {left:targetRect.right+10,top:targetRect.bottom-h},
      {left:targetRect.left-w-10,top:targetRect.top},
      {left:targetRect.right+10,top:targetRect.top}
    ];
    var blockers=[];
    document.querySelectorAll('input,textarea,select,button,a[href]').forEach(function(el){
      if(el.closest&&el.closest('#luna-guide'))return;
      var r=visibleRect(el);
      if(r)blockers.push(r);
    });
    var best=null,bestDist=Infinity;
    candidates.forEach(function(c){
      if(c.left<4||c.top<4||c.left+w>innerWidth-4||c.top+h>innerHeight-4)return;
      var rect={left:c.left,top:c.top,right:c.left+w,bottom:c.top+h,width:w,height:h};
      if(overlapArea(rect,targetRect)>0)return;
      for(var i=0;i<blockers.length;i++)
        if(overlapArea(rect,blockers[i])>600)return;
      var d=Math.hypot(c.left-lunaRect.left,c.top-lunaRect.top);
      if(d<bestDist){bestDist=d;best=c;}
    });
    return best;
  }
  function runDialogue(target){
    var script=SCRIPTS[scriptIdx%SCRIPTS.length];
    scriptIdx++;
    var tr=visibleRect(target);
    var r=root();
    if(tr&&r)sparkles(tr,r.getBoundingClientRect());
    script.forEach(function(turn,i){
      later(function(){
        if(!canPlay()){cancelPlay(false);return;}
        var rect=visibleRect(target);
        if(!rect){cancelPlay(false);return;}
        if(turn.who==='peer'){
          showPeerBubble(turn.text,rect);
          hopAndFace('surprised');
        }else{
          hidePeerBubble();
          sayLuna(turn.text);
          hopAndFace('happy');
          sparkles(rect,root().getBoundingClientRect());
        }
      },i*1700);
    });
    later(function(){
      hidePeerBubble();
      restoreBubble();
      playing=false;
    },script.length*1700+600);
  }
  function greet(target,key,opts){
    opts=opts||{};
    if(playing||!canPlay())return false;
    var now=Date.now();
    if(!opts.force){
      if(now-lastAny<20000)return false;
      if(lastByKey[key]&&now-lastByKey[key]<90000)return false;
      if(opts.autonomous&&now-lastUserAt<10000)return false;
    }
    var r=root(),tr=visibleRect(target);
    if(!r||!tr)return false;
    var rr=r.getBoundingClientRect();
    lastAny=now;
    lastByKey[key]=now;
    playing=true;
    generation++;
    var gen=generation;
    if(overlapArea(rr,tr)>900){
      if(window.__lunaEnsureSafe){try{window.__lunaEnsureSafe(true);}catch(e){}}
      later(function(){
        playing=false;
        var rect=root()&&root().getBoundingClientRect();
        var t2=visibleRect(target);
        if(rect&&t2&&overlapArea(rect,t2)<=900){
          delete lastByKey[key];lastAny=0;
          greet(target,key,{force:true});
        }
      },800);
      return true;
    }
    var spot=sideSpot(tr,rr);
    var LT=window.LunaTarot;
    var dist=spot?Math.hypot(spot.left-rr.left,spot.top-rr.top):0;
    if(spot&&dist>36&&LT&&LT.moveTo&&LT.debugState){
      var pos=LT.debugState().pos;
      var started=false;
      var begin=function(){
        if(started||gen!==generation||!playing)return;
        started=true;
        if(!canPlay()){cancelPlay(false);return;}
        runDialogue(target);
      };
      try{
        LT.moveTo(pos.x+(spot.left-rr.left),pos.y+(spot.top-rr.top),null,'walk',begin);
      }catch(e){begin();return true;}
      later(begin,Math.min(6000,1200+dist*6));
    }else{
      runDialogue(target);
    }
    return true;
  }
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
  /* 다른 대파 AI가 같은 화면(DOM)에 나타나는 경우도 같은 놀이로 맞이합니다.
     갤럭시 동치미 오버레이처럼 웹페이지 밖 캐릭터는 웹에서 감지할 수 없습니다.
     그 경우 무파 쪽이 타로 화면을 보고 자기 일터에서 인사합니다. */
  function peerTargets(){
    var out=[];
    document.querySelectorAll('[data-daepa-peer],.daepa-peer,[data-daepa-ai]').forEach(function(el){
      if(el.id==='luna-guide'||el.closest('#luna-guide'))return;
      out.push({el:el,key:'peer-'+(el.getAttribute('data-daepa-peer')||el.getAttribute('data-daepa-ai')||el.className||'friend')});
    });
    return out;
  }
  function checkNear(){
    if(playing||!canPlay())return;
    var r=root();if(!r)return;
    var rr=r.getBoundingClientRect();
    var cx=rr.left+rr.width/2,cy=rr.top+rr.height/2;
    var targets=peerTargets().concat(cardTargets());
    for(var i=0;i<targets.length;i++){
      var tr=visibleRect(targets[i].el);
      if(!tr||overlapArea(rr,tr)>900)continue;
      var near=distanceToRect(cx,cy,tr)<=300;
      var quietLong=Date.now()-lastAny>60000&&Date.now()-lastUserAt>15000;
      if(near||quietLong){
        if(greet(targets[i].el,targets[i].key,{autonomous:true}))return;
      }
    }
  }
  var seenOpen={};
  function checkOpened(){
    var targets=cardTargets().concat(peerTargets());
    targets.forEach(function(t){
      if(seenOpen[t.key])return;
      seenOpen[t.key]=true;
      setTimeout(function(){
        if(!greet(t.el,t.key,{})){
          delete seenOpen[t.key];
          delete lastByKey[t.key];
        }
      },420);
    });
    Object.keys(seenOpen).forEach(function(key){
      var still=targets.some(function(t){return t.key===key;});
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
  setInterval(checkNear,1200);
  setTimeout(checkOpened,900);
  window.__lunaMeetGreet=function(target,key){return greet(target,key||'manual',{});};
  window.__lunaMeetCancel=function(){cancelPlay(false);};
  window.__lunaMeetState=function(){
    return {playing:playing,lastAny:lastAny,lastUserAt:lastUserAt,scriptIdx:scriptIdx};
  };
})();
