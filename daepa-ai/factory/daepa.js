/* pasesip 대파 AI 공용 엔진
 * 붙이는 법 (한 줄):
 *   <script src=".../daepa-ai/factory/daepa.js" data-id="luna" async></script>
 * 직접 부르기:  DaepaAI.spawn({ id: "luna", size: 120, container: 요소(선택) })
 * 듣기 결과:   window.addEventListener("daepa:heard", e => e.detail.text)
 * 추론 연결:   window.DaepaAI.brain = function (ctx) { return { text: "..." } }  (선택, 없으면 내장 맥락 추론)
 *
 * 공통 규칙 (루나·무파·딸기·유결 모두 같음)
 *  - 스스로 돌아다닌다. 동물 특성대로: 토끼·원숭이 깡충, 고양이·호랑이·개 사뿐, 곰·소·돼지 뒤뚱,
 *    쥐 종종, 뱀 꿈틀, 새 파닥, 고래·돌고래 둥실.
 *  - 8방향으로 몸을 돌린다. 없는 방향 그림은 가까운 방향으로 대신한다.
 *    방향을 바꿀 때는 중간 45도 각도를 거쳐 한 칸씩 돌되, 그림이 바뀌지 않는 칸(4방향 캐릭터의
 *    대각선 등)은 기다리지 않고 지나간다. 그림이 바뀌는 칸에서는 몸을 살짝 들었다 내려놓으며
 *    (step lift) 돌아서는 쪽으로 기울인다. 가로로 납작하게 찌그러뜨리는 회전은 쓰지 않는다.
 *    그림은 언제나 한 장만(opacity 1) 보여 준다. 두 장을 겹쳐 투명하게 넘기는
 *    크로스페이드는 쓰지 않는다(겹치면 눈·귀·망토가 두 겹으로 보인다).
 *    그림 교체는 한 칸 간격의 42%(몸이 가장 높이 뜬 순간)에 한 번에 한다.
 *  - 걸음새: 보폭·박자는 실제로 움직인 거리와 몸 크기에 맞춘다(스케이트 타듯 미끄러지지 않는다).
 *    hop은 웅크림 → 공중(그림자 작아짐) → 착지, walk·waddle·scurry는 좌우 발걸음에 맞춘
 *    바운스와 기울기, 정면 그림만 있는 캐릭터는 가는 쪽으로 살짝 기울이며 걷는다.
 *  - 두 번 누르면 그 자리에 서서 듣는다. 3초 동안 말이 없으면 천천히 말하라고 한다.
 *  - 1분 이상 아무 터치가 없으면 아래로 내려가 웃으며 발바닥을 보여 준다. 다시 만지면 바로 멈춘다.
 *  - 말풍선은 한 번에 하나만 띄운다. 새 말이 나오면 이전 말풍선과 타이머는 즉시 취소하고 바꾼다.
 *    듣기(질문 대기) 중이거나 사용자가 방금 만진 뒤에는 엉뚱한 혼잣말을 하지 않는다.
 *    혼자 노래 부르기는 아무 조작 없이 한참(25초 이상) 쉬고 있을 때만 하고, 만지면 바로 멈춘다.
 *  - 지금 보고 있는 페이지(제목·머리글·스크롤 위치·머문 시간·시간대·재방문)를 읽어
 *    상황에 맞는 말을 건다. 외부 LLM은 DaepaAI.brain 으로 끼울 수 있다.
 *  - 고유번호는 캐릭터 어디에도 표시하지 않고, 보여 달라고 해도 보여 주지 않는다.
 *    번호는 서버 통제실에서만 기억하고 관리한다.
 *  - 목소리는 17살 목소리 파일만 쓴다. 말풍선 글자와 100% 같은 녹음 대사일 때만 재생하고,
 *    같은 대사가 없는 문장은 말풍선만 보여 준다(기기 기계음 TTS는 쓰지 않는다).
 *
 * 살아 숨 쉬는 생활 리듬 (2026-12-18)
 *  - 쓰다듬기: 캐릭터를 좌우로 문지르면 하트가 피며 기분 좋아한다(짧은 점프 + 웃는 얼굴).
 *    한 번 누르기(인사)·두 번 누르기(듣기)와 겹치지 않게 이동 거리·방향 전환으로 가른다.
 *  - 식사: 아침(07:30~09:30)·점심(11:30~13:30)·저녁(18:00~20:00)에 배고프다고 말하고
 *    옆에 [🍚 밥 주기] 버튼을 띄운다. 주면 냠냠 먹고 그 시간대 식사를 localStorage에 기억해
 *    다시 조르지 않는다. 사용자가 "밥"이라고 하면 언제든 준다.
 *  - 휴식: 짧은 시간에 계속 부리면 하품하고 바닥에 앉아 쉰다(zZ). 다시 만지면 금방 깬다.
 *  - 오늘의 한마디: 날짜로 정해지는 따뜻한 한 문장을 하루에 몇 번 들려준다.
 */
(function () {
  "use strict";
  if (window.DaepaAI) return;

  var T = { doubleTap: 380, silence: 3000, listenMax: 12000, idleBottom: 60000,
            turnDur: 220, turnMove45: 110, turnRest45: 165, turnSwap: 0.42,
            bubbleGap: 1000, idleThink: 1200, idleSolo: 25000 };
  var DIRS = ["back", "back_right", "right", "front_right", "front", "front_left", "left", "back_left"];
  var FALLBACK = {
    front: ["front", "idle"],
    front_left: ["front_left", "left", "front"],
    left: ["left", "front_left", "front"],
    back_left: ["back_left", "left", "back", "front"],
    back: ["back", "front"],
    back_right: ["back_right", "right", "back", "front"],
    right: ["right", "front_right", "front"],
    front_right: ["front_right", "right", "front"],
    idle: ["idle", "front"], listen: ["listen", "idle", "front"], think: ["think", "idle", "front"],
    happy: ["happy", "idle", "front"], surprised: ["surprised", "idle", "front"],
    sole: ["sole", "happy", "idle", "front"]
  };
  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

  // ── 17살 목소리 대사표 (2026-12-19 원음 통일) ───────────────────────────────
  // 말풍선에 뜨는 글자와 녹음된 대사가 100% 같을 때만 그 음성을 재생한다.
  // 여기 없는 문장(요일·구역·방문 횟수를 채우는 변형 대사 등)은 말풍선만 조용히 보여 준다.
  // 파일: voice/공용-<clip>-17살.mp3 (모든 캐릭터 공용 한 벌)
  var VOICE_TEXT = {
    "네": "네! 듣고 있어요",
    "도움": "무엇을 도와드릴까요?",
    "못들음": "잘 못 들었어요. 다시 말해 주세요.",
    "발바닥": "방긋! 발바닥 보여 줄게",
    "아침": "좋은 아침이야. 오늘도 천천히 시작해 보자.",
    "점심": "점심시간이야. 맛있는 거 챙겨 먹어.",
    "오후": "오후에도 힘내. 조금만 더 가면 돼.",
    "저녁": "좋은 저녁이야. 오늘 하루 어땠어?",
    "밤": "늦은 밤이네. 오늘도 수고했어.",
    "재방문": "또 만났네. 기다리고 있었어.",
    "처음": "처음 봤는데 반가워. 천천히 둘러봐.",
    "응원": "잘하고 있어. 조금만 더 힘내.",
    "칭찬": "와, 정말 멋졌어.",
    "물": "물 한 모금 마실 시간이야.",
    "스트레칭": "잠깐 일어나서 기지개 한번 켜 볼까?",
    "쉼": "조금 쉬어 가자. 숨 한번 크게 쉬고.",
    "구역": "여기 재미있는 게 많아. 천천히 봐.",
    "바닥": "끝까지 다 봤네. 대단해.",
    "맨위": "처음으로 돌아왔네.",
    "터치": "간지러워. 또 눌렀지?",
    "들어": "응, 듣고 있어. 편하게 말해.",
    "공감": "그렇구나. 더 알려 줘.",
    "다정": "오늘도 네 옆에 있을게.",
    "웃음": "히히, 같이 있으니 좋다.",
    "격려": "너는 충분히 잘하고 있어.",
  };
  // 캐릭터(목소리)별 인사 대사 — 파일: voice/<목소리>-인사-17살.mp3
  var GREET_TEXT = {
    "유결": "안녕! 나는 유결이야",
    "동치미": "안녕! 나는 동치미야",
    "루나": "안녕! 나는 루나야",
    "무파": "안녕! 나는 무파야",
    "딸기": "안녕! 나는 딸기야",
    "햇결": "안녕! 나는 햇결이야",
    "별결": "안녕! 나는 별결이야",
    "흙결": "안녕! 나는 흙결이야",
    "토끼": "안녕! 나는 토끼야",
  };

  var script = document.currentScript;
  var BASE = script ? script.src.replace(/[^\/]*$/, "") : "";
  var registryP = null;
  function registry() {
    if (!registryP) registryP = fetch(BASE + "registry.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("registry " + r.status); return r.json();
    });
    return registryP;
  }

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CSS =
    ":host{all:initial}" +
    ".ai{position:fixed;left:0;top:0;z-index:2147483000;touch-action:manipulation;user-select:none;-webkit-user-select:none;" +
    "-webkit-tap-highlight-color:transparent;cursor:pointer;will-change:transform;overflow:visible}" +
    ".ai.inbox{position:absolute}" +
    ".fig{position:relative;width:100%;height:100%;transform-origin:50% 100%;will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
    // v20261221b: 아이폰 60fps 경량화 — 매 프레임 다시 계산되는 다중 drop-shadow·실루엣 마스크 블렌드 레이어(.fig::after)를 걷어내고,
    // 바닥 타원 그림자(.shadow) 한 겹 + GPU 합성 translate3d 레이어만 씁니다. 3D 입체 느낌은 그림자 그라디언트로 유지.
    ".shadow{position:absolute;left:22%;right:22%;bottom:-5px;height:13px;border-radius:50%;background:radial-gradient(ellipse at 50% 42%,rgba(12,22,17,.46) 0%,rgba(12,22,17,.30) 36%,rgba(12,22,17,.10) 64%,rgba(12,22,17,0) 100%);transform-origin:50% 50%;will-change:transform;pointer-events:none}" +
    "img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;pointer-events:none;-webkit-user-drag:none;opacity:1;backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
    ".bubble{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);opacity:0;pointer-events:none;" +
    "background:#FFFDF8;color:#22302A;font:600 13px/1.45 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;" +
    "padding:7px 12px;border-radius:14px;white-space:nowrap;max-width:68vw;overflow:hidden;text-overflow:ellipsis;" +
    "box-shadow:0 4px 14px rgba(20,30,25,.14);transition:opacity .2s ease-out,transform .2s ease-out;word-break:keep-all}" +
    ".bubble:after{content:'';position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:#FFFDF8}" +
    ".bubble.on{opacity:1;transform:translate(-50%,0)}" +
    ".bubble.long{white-space:normal;max-width:min(74vw,260px);text-align:left;line-height:1.45}" +
    // 뱀 모양: 1분 무터치 때 꼬리(아랫몸)만 흔든다. 윗몸은 그대로.
    "img.tail{display:none;transform-origin:50% 64%;-webkit-mask-image:linear-gradient(to bottom,transparent 58%,#000 64%);mask-image:linear-gradient(to bottom,transparent 58%,#000 64%)}" +
    ".ai.wag img.tail{display:block;animation:wag 2.6s ease-in-out infinite}" +
    ".ai.wag img.body{-webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 68%);mask-image:linear-gradient(to bottom,#000 62%,transparent 68%)}" +
    "@keyframes wag{0%,58%,100%{transform:skewX(0)}10%{transform:skewX(8deg)}22%{transform:skewX(-8deg)}34%{transform:skewX(6deg)}46%{transform:skewX(-4deg)}}" +
    "@media (prefers-reduced-motion:reduce){.ai.wag img.tail{animation:none}}" +
    ".ring{position:absolute;left:50%;bottom:-2px;width:64%;height:14px;transform:translateX(-50%);border-radius:50%;" +
    "border:2px solid #D9775B;opacity:0;transition:opacity .2s ease-out}" +
    ".ai.listen .ring{opacity:.9;animation:ring 1.4s ease-out infinite}" +
    "@keyframes ring{0%{transform:translateX(-50%) scale(.8);opacity:.9}100%{transform:translateX(-50%) scale(1.25);opacity:0}}" +
    // 쓰담 이펙트: 분홍 하트·황금 반짝이가 피어오르고, 몸 옆에 분홍 물결이 퍼진다
    ".fx{position:absolute;inset:0;pointer-events:none;overflow:visible}" +
    ".fx b{position:absolute;bottom:42%;font-size:18px;line-height:1;opacity:0;will-change:transform,opacity;" +
    "text-shadow:0 1px 3px rgba(214,86,126,.35);animation:fxUp 1.4s cubic-bezier(.2,.7,.3,1) forwards}" +
    ".fx b.s{font-size:15px;text-shadow:0 0 4px rgba(240,200,90,.75)}" +
    "@keyframes fxUp{0%{opacity:0;transform:translate(-50%,4px) scale(.35) rotate(-12deg)}" +
    "16%{opacity:1;transform:translate(-50%,-8px) scale(1.18) rotate(6deg)}" +
    "52%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx,0px)),-64px) scale(.92) rotate(var(--rot,12deg))}}" +
    ".burst{position:absolute;left:50%;bottom:38%;width:30px;height:30px;margin:0 0 -15px -15px;border-radius:50%;" +
    "border:2px solid rgba(255,146,181,.9);opacity:0;pointer-events:none}" +
    ".ai.strk .burst{animation:fxBurst .66s ease-out}" +
    "@keyframes fxBurst{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(2.5)}}" +
    // 밥 주기 미니 버튼 (캐릭터 옆)
    ".meal{position:absolute;left:calc(100% - 34%);bottom:34%;display:none;padding:6px 11px;border:0;border-radius:999px;background:#FFFDF8;color:#22302A;" +
    "font:700 12px/1.2 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 3px 12px rgba(20,30,25,.22),0 0 0 1px rgba(217,119,91,.16);" +
    "cursor:pointer;white-space:nowrap;pointer-events:auto;z-index:3;-webkit-tap-highlight-color:transparent}" +
    ".ai.meal-on .meal{display:block;animation:mealPop .38s cubic-bezier(.2,.8,.3,1.1)}" +
    ".ai.meal-left .meal{left:auto;right:calc(100% - 34%)}" +
    ".meal:active{transform:scale(.94)}" +
    "@keyframes mealPop{0%{opacity:0;transform:translateY(6px) scale(.8)}70%{transform:translateY(-2px) scale(1.04)}100%{opacity:1;transform:none}}" +
    // 앉아서 쉬기: 머리 오른쪽 위로 부드러운 zZ (말풍선은 몸 위 가운데에 뜨므로 겹치지 않게 오른쪽으로 비켜 둔다)
    ".zz{position:absolute;left:auto;right:4%;top:5%;display:block;width:30px;text-align:center;pointer-events:none}" +
    ".zz i{display:block;font-style:normal;font:700 10px/1 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif;color:#62836F;" +
    "text-shadow:0 1px 3px rgba(255,255,255,.95);opacity:0}" +
    ".zz i:nth-child(2){font-size:14px;margin:-3px 0 0 12px;color:#4F7160}" +
    ".ai.sitting .zz i{animation:zzUp 2.9s ease-in-out infinite}" +
    ".ai.sitting .zz i:nth-child(2){animation-delay:.95s}" +
    "@keyframes zzUp{0%{opacity:0;transform:translate(0,7px) scale(.75)}24%{opacity:.92}68%{opacity:.7}100%{opacity:0;transform:translate(11px,-22px) scale(1.2)}}" +
    // 밥 먹기: 앞에 놓인 밥그릇이 점점 작아지며 사라진다
    ".bowl{position:absolute;left:50%;bottom:4%;font-size:27px;line-height:1;opacity:0;pointer-events:none;transform:translateX(-50%);" +
    "text-shadow:0 2px 3px rgba(30,45,38,.22)}" +
    ".ai.eating .bowl{animation:bowlEat 3.6s cubic-bezier(.3,.7,.4,1) forwards}" +
    "@keyframes bowlEat{0%{opacity:0;transform:translate(-50%,12px) scale(.55)}" +
    "14%{opacity:1;transform:translate(-50%,0) scale(1.08)}28%{transform:translate(-50%,-1px) scale(1)}" +
    "56%{opacity:1;transform:translate(-50%,0) scale(.74)}80%{opacity:.8;transform:translate(-50%,-1px) scale(.42)}" +
    "100%{opacity:0;transform:translate(-50%,-8px) scale(.16)}}" +
    ".ai.eating .crumb{animation:crumbUp 1.5s ease-out forwards}" +
    ".crumb{position:absolute;left:50%;bottom:22%;font-size:11px;opacity:0;pointer-events:none}" +
    "@keyframes crumbUp{0%{opacity:0;transform:translate(-50%,0) scale(.6)}30%{opacity:.95}100%{opacity:0;transform:translate(calc(-50% + 14px),-26px) scale(.9)}}" +
    // v20261220: 행동 전 카운트다운 게이트. 3초→2초→1초 칩 + 하려는 일 + [지금 취소] 버튼
    ".gate{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);opacity:0;visibility:hidden;pointer-events:none;display:flex;align-items:center;gap:6px;" +
    "background:#FFFDF8;color:#22302A;font:700 12.5px/1.3 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;padding:6px 6px 6px 10px;border-radius:999px;" +
    "box-shadow:0 5px 18px rgba(217,119,91,.28),0 0 0 1.5px rgba(217,119,91,.55);white-space:nowrap;z-index:6;transition:opacity .18s ease-out,transform .18s ease-out;max-width:calc(100vw - 16px)}" +
    ".gate.on{opacity:1;visibility:visible;transform:translate(-50%,0);pointer-events:auto}" +
    ".gate .chip{display:inline-block;min-width:34px;text-align:center;padding:2px 8px;border-radius:999px;background:#D9775B;color:#fff;font-weight:800;font-size:12px}" +
    ".gate .lbl{max-width:36vw;overflow:hidden;text-overflow:ellipsis}" +
    ".gate .go{pointer-events:auto;border:0;border-radius:999px;padding:6px 11px;background:#C7502F;color:#fff;font:800 12px/1.15 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".gate .go:active{transform:scale(.95)}" +
    // v20261220c: 연속 클릭 순서 대기열 표시(다음 예약 N건) + [전체 취소]
    ".gate .qn{display:none;padding:2px 7px;border-radius:999px;background:#F6E5DE;color:#A2503A;font-weight:800;font-size:11.5px;line-height:1.2;white-space:nowrap}" +
    ".gate.hasq .qn{display:inline-block}" +
    ".gate .qa{display:none;pointer-events:auto;border:0;border-radius:999px;padding:6px 10px;background:#7E3A22;color:#fff;font:800 11.5px/1.15 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".gate.hasq .qa{display:inline-block}" +
    ".gate .qa:active{transform:scale(.95)}" +
    ".gate.hasq .lbl{max-width:22vw}" +
    ".ai.gating .bubble{opacity:0!important}" +
    ".gate:after{content:'';position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:#FFFDF8}";

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  function spawn(opt) {
    opt = opt || {};
    return registry().then(function (reg) {
      var def = null, all = reg.ai.concat(reg.samples || []);
      for (var i = 0; i < all.length; i++) if (all[i].id === String(opt.id)) def = all[i];
      if (!def) throw new Error("대파 AI " + opt.id + " 없음");
      return new Daepa(def, reg, opt);
    });
  }

  function Daepa(def, reg, opt) {
    var self = this;
    this.def = def; this.grade = reg.grades[def.grade] || {};
    // 정면 그림만 있어 좌우를 뒤집어서 보여 주는 캐릭터 (견본 일부·작은 동물 등)
    this.frontOnly = !!(def.mirror && !def.sprites.left && !def.sprites.right);
    // 512 캔버스(캐릭터 440px) 그림은 정사각 상자, size = 캐릭터 키
    var H = def.canvas ? Math.round((opt.size || 120) * 512 / 440 * (def.scale || 1))
                       : Math.round((opt.size || 120) * (def.scale || 1));
    this.H = H; this.W = def.canvas ? H : Math.round(H * 0.82);
    this.box = opt.container || null;

    var host = el("div");
    host.setAttribute("data-daepa-id", def.id);
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var st = el("style"); st.textContent = CSS; root.appendChild(st);

    var ai = el("div", "ai" + (this.box ? " inbox" : ""));
    ai.style.width = this.W + "px"; ai.style.height = this.H + "px";
    ai.setAttribute("role", "img");
    ai.setAttribute("aria-label", "대파 AI " + def.name + ", 두 번 누르면 서서 들어요");
    var fig = el("div", "fig");
    var shadow = el("div", "shadow"), ring = el("div", "ring");
    if (def.shadowW) {
      var padPct = ((1 - def.shadowW) * 50).toFixed(1) + "%";
      shadow.style.left = padPct;
      shadow.style.right = padPct;
    }
    if (def.canvas) { shadow.style.bottom = (36 / 512 * 100 - 1.5) + "%"; ring.style.bottom = (36 / 512 * 100 - 1.5) + "%"; }
    var img = el("img", "body"); img.alt = ""; img.draggable = false; img.decoding = "sync";
    var tail = el("img", "tail"); tail.alt = ""; tail.draggable = false; tail.decoding = "async";
    var bubble = el("div", "bubble");
    var fx = el("div", "fx");
    var burst = el("span", "burst"); burst.setAttribute("aria-hidden", "true");
    var meal = el("button", "meal"); meal.type = "button"; meal.textContent = "🍚 밥 주기";
    meal.setAttribute("aria-label", "대파 AI에게 밥 주기");
    var zz = el("span", "zz"); zz.setAttribute("aria-hidden", "true");
    zz.appendChild(el("i")); zz.firstChild.textContent = "z";
    var zz2 = el("i"); zz2.textContent = "Z"; zz.appendChild(zz2);
    var bowl = el("span", "bowl"); bowl.textContent = "🍚"; bowl.setAttribute("aria-hidden", "true");
    var crumb = el("span", "crumb"); crumb.textContent = "✨"; crumb.setAttribute("aria-hidden", "true");
    fig.appendChild(shadow); fig.appendChild(ring); fig.appendChild(tail); fig.appendChild(img);
    ai.appendChild(fig); ai.appendChild(bubble); ai.appendChild(fx); ai.appendChild(burst);
    ai.appendChild(meal); ai.appendChild(zz); ai.appendChild(bowl); ai.appendChild(crumb);
    // v20261220: 행동 전 카운트다운 + 지금 취소 게이트 (그림자 DOM 안)
    var gate = el("div", "gate"); gate.setAttribute("role", "status");
    var gateChip = el("span", "chip"); gateChip.textContent = "3초";
    var gateLbl = el("span", "lbl");
    var gateQn = el("span", "qn");
    var gateBtn = el("button", "go"); gateBtn.type = "button"; gateBtn.textContent = "지금 취소";
    var gateQa = el("button", "qa"); gateQa.type = "button"; gateQa.textContent = "전체 취소";
    gate.appendChild(gateChip); gate.appendChild(gateLbl); gate.appendChild(gateQn); gate.appendChild(gateBtn); gate.appendChild(gateQa);
    ai.appendChild(gate);
    gateBtn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    gateBtn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (self._gateCancel) self._gateCancel(); });
    gateQa.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    gateQa.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); self.cancelAllGates(false); });
    gate.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    this.gateEl = gate; this.gateChip = gateChip; this.gateLbl = gateLbl; this.gateQn = gateQn; this.gateBtn = gateBtn; this.gateQa = gateQa;
    this._gateOn = false; this._gateCancel = null; this._gateT = null; this._gateCur = null; this._q = []; this._gateQueueMax = 6;
    root.appendChild(ai);
    (this.box || document.body).appendChild(host);
    this.host = host; host.__daepa = this; this.ai = ai; this.fig = fig; this.img = img; this.tail = tail; this.bubble = bubble; this.shadowEl = shadow;
    this.fx = fx; this.mealBtn = meal; this.zzEl = zz; this.bowlEl = bowl;
    this._born = now(); this._acts = []; this._resting = false; this._firstAuto = true; this._mealOn = false;
    this._tapTimer = 0; this._lastTap = 0; this._str = null; this._strokeAt = 0;
    meal.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    meal.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); self.feed(); });
    this._swap = null;   // 그림 교체 예약 { src, tf, at }

    // 그림 미리 받기 (등록부 updated 값을 붙여 그림을 새로 받게 한다)
    this.cache = {};
    this.ver = "?v=" + String((reg && reg.updated) || "");
    Object.keys(def.sprites).forEach(function (k) {
      var url = BASE + def.dir + def.sprites[k] + self.ver;
      var im = new Image(); im.src = url; self.cache[k] = im.src;
      if (im.decode) try { im.decode().catch(function () {}); } catch (e1) {}
      // 무파 톤 새 그림은 .webp.b64.txt 로 함께 배포된다. 있으면 그쪽을 우선 쓰고, 없으면 기존 .webp 그대로.
      try {
        fetch(BASE + def.dir + def.sprites[k] + ".b64.txt" + self.ver).then(function (r) {
          if (!r.ok) throw new Error("no b64"); return r.text();
        }).then(function (t) {
          var data = "data:image/webp;base64," + t.trim();
          var im2 = new Image();
          im2.onload = function () { self.cache[k] = data; if (self.s && self.render) self.render(); };
          im2.src = data;
        }).catch(function () {});
      } catch (e2) {}
    });

    var vw = this.vw(), vh = this.vh();
    this.s = {
      x: opt.x != null ? opt.x : vw - this.W - 24, y: opt.y != null ? opt.y : vh - this.H - 40,
      tx: null, ty: null, state: "rest", facing: "front", face: null, flip: false,
      until: now() + 1000, last: now(), idleDone: false, phase: 0, dist: 0,   // v20261221b: 첫 자율 이동/방향 전환을 1초 뒤에 시작(6초 관찰에도 살아 움직임이 보이게)
      vx: 0, vy: 0, want: "front", turnAt: 0, hold: 0,
      lastInteract: now()
    };
    this.voiceEl = null;
    this.turnAnim = null; this._turnDir = 0; this._turnHold = 0;
    this._pivotDur = 0; this._swapWait = null; this._amp = 0; this._landAt = 0;   // 방향 전환 발디딤 길이 · 그림 교체 지연 · 걸음새 세기 · 착지 시각
    this.bubbleKind = null; this.bubbleUntil = 0; this.lastAutoSay = 0; this.lastBubbleEnd = 0;
    this._autoT = null; this._soloT = null; this.solo = false; this._soloIdx = 0;
    this._thinkAt = 0; this._ctx = null; this._ctxAt = 0; this._secName = null; this._secSince = 0;
    this._said = []; this._taps = 0; this._tapAt = 0; this._lastScrollPct = null; this._lastScrollAt = 0;
    this._dwellHinted = ""; this._bottomHinted = false; this._topBackHinted = false; this._greeted = false;
    this._wasScrolled = false;

    // 터치: 이 대파 AI를 누르면 한 번/두 번 판단, 화면 아무 곳 터치는 1분 타이머 초기화 + 혼잣말 중단
    //       누른 채나 손가락으로 좌우로 문지르면 '쓰담'으로 보고 좋아한다.
    ai.addEventListener("pointerdown", function (e) {
      if (e.target === meal || e.target === gate || (gate.contains && gate.contains(e.target))) return;
      e.stopPropagation(); self.touched();
      var t = now();
      try { if (ai.setPointerCapture) ai.setPointerCapture(e.pointerId); } catch (e1) {}
      self._str = { x: e.clientX, lx: e.clientX, ly: e.clientY, travel: 0, vy: 0, dir: 0, turns: 0, down: true, touch: e.pointerType === "touch", done: false, t0: t };
      if (self.s.state === "sit") { clearTimeout(self._tapTimer); self._tapTimer = 0; self._lastTap = 0; self.wake(true); return; }
      if (t - self._lastTap < T.doubleTap) { clearTimeout(self._tapTimer); self._tapTimer = 0; self._lastTap = 0; self.listen(); }
      else {
        self._lastTap = t;
        self._tapTimer = setTimeout(function () { self._tapTimer = 0; self.greet(); }, T.doubleTap);
      }
    });
    ai.addEventListener("pointermove", function (e) {
      if (!self._str) {
        // 누르지 않은 채 마우스로 문질러도 좋아한다(데스크탑). 문턱은 더 높게.
        if (e.pointerType === "touch" || (self._strokeAt && now() - self._strokeAt < 1200)) return;
        self._str = { x: e.clientX, lx: e.clientX, ly: e.clientY, travel: 0, vy: 0, dir: 0, turns: 0, down: false, touch: false, done: false, t0: now() };
      }
      self.strokeMove(e.clientX, e.clientY);
    });
    var endStroke = function () {
      if (self._str && !self._str.done) self._str = null;
      else if (self._str && self._str.done) setTimeout(function () { self._str = null; }, 1400);
    };
    ai.addEventListener("pointerup", endStroke);
    ai.addEventListener("pointercancel", endStroke);
    ai.addEventListener("pointerleave", function (e) { if (!self._str || !self._str.down) endStroke(); });
    // 손가락: 브라우저가 스크롤로 가져가도(pointercancel) 문지름을 놓치지 않게 touchmove로도 센다
    ai.addEventListener("touchstart", function (e) {
      if (e.target === meal || (gate.contains && gate.contains(e.target)) || !e.touches || !e.touches[0]) return;
      var x = e.touches[0].clientX;
      if (!self._str || !self._str.down) self._str = { x: x, lx: x, ly: e.touches[0].clientY, travel: 0, vy: 0, dir: 0, turns: 0, down: true, touch: true, done: false, t0: now() };
    }, { passive: true });
    ai.addEventListener("touchmove", function (e) {
      if (!e.touches || !e.touches[0]) return;
      if (!self._str) self._str = { x: e.touches[0].clientX, lx: e.touches[0].clientX, ly: e.touches[0].clientY, travel: 0, vy: 0, dir: 0, turns: 0, down: false, touch: true, done: false, t0: now() };
      else self._str.touch = true;
      self.strokeMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    ai.addEventListener("touchend", function () { setTimeout(endStroke, 60); }, { passive: true });
    ai.addEventListener("dblclick", function (e) { e.preventDefault(); });
    this._any = function () { self.touched(); };
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, self._any, { passive: true }); });
    this._resize = function () { self.measureTop(); self.clamp(); };
    window.addEventListener("resize", this._resize);
    this._vis = function () { if (document.hidden) self.stopSolo(); };
    document.addEventListener("visibilitychange", this._vis);

    this.measureTop();
    this.render();
    var tick = function () { if (!self.dead) { self.step(); requestAnimationFrame(tick); } };
    requestAnimationFrame(tick);
    setTimeout(function () { self.say(self.greetText(), 2600, "auto"); }, 700);
    // 오늘의 한마디: 하루에 한 번 바뀌는 문장을 이른 시간에 한 번 들려준다 (말풍선이 비었을 때 다시 시도)
    var qTry = 0;
    (function quoteTick() {
      setTimeout(function () {
        if (self.dead || self._quoteAt) return;
        if (!self.bubbleKind && self.s.state !== "listen") self.sayQuote();
        if (!self._quoteAt && ++qTry < 8) quoteTick();
      }, qTry ? 15000 : 28000);
    })();
  }

  function now() { return Date.now(); }

  Daepa.prototype.vw = function () { return this.box ? this.box.clientWidth : window.innerWidth; };
  Daepa.prototype.vh = function () { return this.box ? this.box.clientHeight : window.innerHeight; };

  Daepa.prototype.sprite = function (key) {
    var chain = FALLBACK[key] || [key, "front"];
    for (var i = 0; i < chain.length; i++) if (this.def.sprites[chain[i]]) return chain[i];
    return Object.keys(this.def.sprites)[0];
  };

  // 그림은 언제나 한 장만, 선명하게(opacity 1). 겹쳐 보이는 순간을 만들지 않는다.
  Daepa.prototype.paint = function (src, tf) {
    this.img.src = src;
    this.img.style.transform = tf || "";
    // v20261221b: 실루엣 마스크 레이어를 없앴으므로 그림 주소를 따로 넘기지 않습니다(필터·마스크 재계산 없음)
    if (this.ai.classList.contains("wag") && this.tail.getAttribute("src") !== src) this.tail.src = src;
  };

  Daepa.prototype.render = function () {
    var s = this.s, key, flip = false;
    if (s.face) key = this.sprite(s.face);
    else {
      key = this.sprite(s.facing);
      // 옆 그림이 없으면 앞 그림을 좌우로 뒤집어 방향을 보인다
      if (this.def.mirror && /left|right/.test(s.facing) && !/left|right/.test(key)) flip = /left/.test(s.facing);
    }
    var src = this.cache[key], tf = flip ? "scaleX(-1)" : "";

    // 예약된 교체가 있으면: 몸이 살짝 뜬 순간까지 기다렸다가 한 번에 바꾼다.
    // 기다리는 동안 방향이 또 바뀌면 예약 시각은 그대로 두고 바꿀 그림만 최신 것으로 갱신한다.
    if (this._swap) {
      this._swap.src = src; this._swap.tf = tf;
      if (now() < this._swap.at) return;
      this.paint(src, tf); this._swap = null;
    }

    var prevSrc = this.img.getAttribute("src"), prevTf = this.img.style.transform || "";
    if (prevSrc !== src || prevTf !== tf) {
      // 방향이 바뀐 순간이면 발을 디뎌 도는 동작(turnAnim)을 걸고, 그 정점 부근에서 그림을 바꾼다 (표정 변화에는 쓰지 않는다)
      var dir = s.face ? 0 : this._turnDir;
      var wait0 = this._swapWait;
      this._turnDir = 0; this._swapWait = null;   // 표정(face)이 덮고 있으면 방향 동작 없이 바로 바꾼다
      if (dir && prevSrc && !reduced) {
        var dur = this._pivotDur || T.turnDur;
        var wait = wait0 != null ? wait0 : Math.round(dur * T.turnSwap);
        this._swap = { src: src, tf: tf, at: now() + wait };
        this.turnAnim = { t0: now(), dur: dur, dir: dir };
      } else {
        this.paint(src, tf);
      }
      if (!s.face) this._prevFlip = flip;
    }
    this.ai.dataset.state = s.state; this.ai.dataset.facing = s.facing; this.ai.dataset.sprite = key;
    this.ai.classList.toggle("listen", s.state === "listen");
  };

  // 말풍선이 화면(또는 무대 상자) 밖으로 잘리지 않게 좌우로 밀어 넣는다.
  // 매 프레임 남은 거리만큼만 더 밀기 때문에 두 값 사이에서 떨지 않는다.
  Daepa.prototype.fitBubble = function () {
    var b = this.bubble;
    if (!b || !b.classList.contains("on")) return;
    var pad = 8, limL = pad, limR = window.innerWidth - pad;
    if (this.box) {
      var br = this.box.getBoundingClientRect();
      limL = Math.max(limL, br.left + pad); limR = Math.min(limR, br.right - pad);
    }
    var r = b.getBoundingClientRect(), dx = 0;
    if (r.right > limR) dx = limR - r.right;
    if (r.left + dx < limL) dx = limL - r.left;
    if (dx) {
      var cur = parseFloat(b.style.marginLeft) || 0;
      b.style.marginLeft = Math.round(cur + dx) + "px";
    }
  };

  // 한 번에 말풍선 하나만. 새 말이 나오면 이전 말풍선·타이머는 즉시 취소하고 바꾼다.
  // kind: "user"(직접 반응) | "auto"(맥락·관찰) | "solo"(혼자 노래)
  // 말풍선 글자와 100% 같은 녹음 대사가 있을 때만 그 음성을 함께 재생한다(playVoiceFor).
  Daepa.prototype.say = function (text, ms, kind) {
    if (!text) return;
    kind = kind || "user";
    if (this._gateOn) {   // v20261220: 카운트다운 중에는 다른 말풍선으로 덮지 않는다
      if (kind !== "user" || !/^취소했어요/.test(String(text))) return;
    }
    if (kind !== "user" && (this.s.state === "listen" || this.s.state === "sit")) return;   // 질문 기다리는 중·앉아서 쉬는 중에는 혼잣말 금지
    clearTimeout(this._bt); this._bt = null;
    var b = this.bubble; b.textContent = text; b.style.marginLeft = "0px";
    b.classList.toggle("long", String(text).length > 22);
    b.classList.add("on");
    this.fitBubble();
    this.bubbleKind = kind; this.bubbleUntil = now() + (ms || 2600);
    if (kind !== "user") this.lastAutoSay = now();
    this.playVoiceFor(String(text));
    var self = this;
    this._bt = setTimeout(function () {
      b.classList.remove("on"); self.bubbleKind = null; self.lastBubbleEnd = now(); self._bt = null;
    }, ms || 2600);
  };

  // 캐릭터 인사 대사: 목소리 이름에 맞는 인사(100% 일치하는 녹음 파일이 있는 문장)
  Daepa.prototype.greetText = function () {
    var vn = this.def.voice;
    if (vn && GREET_TEXT[vn]) return GREET_TEXT[vn];
    return "안녕! 나는 " + this.def.name + (this.def.josa || "야");
  };

  // 목소리: 말풍선 글자와 녹음 대사가 100% 같을 때만 재생한다. 다르면 아무 소리도 내지 않는다.
  //  - 인사: 캐릭터(목소리)별 'voice/<목소리>-인사-17살.mp3' (공용 파일 없음)
  //  - 그 밖: 공용 'voice/공용-<clip>-17살.mp3' 한 벌만 쓴다 (캐릭터별 중복 파일 없음 → 404 없음)
  //  - 기기 기계음 TTS는 쓰지 않는다.
  Daepa.prototype.playVoiceFor = function (text) {
    // 새 말풍선이 뜨면 이전 말풍선의 목소리는 바로 멈춘다 (글자와 소리가 어긋난 채 남지 않게)
    if (this.voiceEl) { try { this.voiceEl.pause(); } catch (e1) {} this.voiceEl = null; }
    var clip = null, vn = this.def.voice || "";
    if (vn && GREET_TEXT[vn] === text) clip = "인사";
    else { for (var k in VOICE_TEXT) { if (VOICE_TEXT[k] === text) { clip = k; break; } } }
    if (clip) this.voice(clip, text);
  };

  Daepa.prototype.voice = function (clip, text) {
    try {
      if (clip === "인사") {
        var vn = this.def.voice;
        if (!vn || !GREET_TEXT[vn] || text !== GREET_TEXT[vn]) return;
        this._playVoice(BASE + "voice/" + vn + "-인사-17살.mp3" + (this.ver || ""));
        return;
      }
      if (!VOICE_TEXT[clip] || text !== VOICE_TEXT[clip]) return;
      this._playVoice(BASE + "voice/공용-" + clip + "-17살.mp3" + (this.ver || ""));
    } catch (e) {}
  };

  Daepa.prototype._playVoice = function (url) {
    if (this.voiceEl) { try { this.voiceEl.pause(); } catch (e1) {} this.voiceEl = null; }
    var a = new Audio(url);
    a.addEventListener("error", function () {});    // 파일이 없으면 조용히 말풍선만 보여 준다
    this.voiceEl = a;
    var p = a.play(); if (p && p.catch) p.catch(function () {});
  };

  Daepa.prototype.stopSolo = function () {
    clearTimeout(this._soloT); this._soloT = null; this.solo = false;
    this.ai.classList.remove("solo");
  };

  // 사용자가 만지면: 혼잣말·노래 즉시 중단, 타이머 취소
  Daepa.prototype.touched = function () {
    var _tt = now();
    if (_tt - (this._tapAt || 0) > 5000) this._taps = 0;
    this._taps = (this._taps || 0) + 1; this._tapAt = _tt;
    var s = this.s; s.last = now(); s.lastInteract = now(); s.idleDone = false;
    this.countAct();
    if (s.state === "sit") this.wake(true);
    clearTimeout(this._autoT); this._autoT = null;
    this.stopSolo();
    if (this.bubbleKind === "solo") {   // 노래 말풍선은 만지는 순간 바로 치운다
      clearTimeout(this._bt); this._bt = null; this.bubble.classList.remove("on");
      this.bubbleKind = null; this.lastBubbleEnd = now();
    }
    if (this.ai.classList.contains("sole")) { this.ai.classList.remove("sole", "wag"); s.face = null; s.state = "rest"; s.until = now() + 800; this.render(); }
  };

  Daepa.prototype.greet = function () {
    if (this.s.state === "listen") return;
    if (this._justWoke && now() - this._justWoke < 1800) return;
    if (this._strokeAt && now() - this._strokeAt < 1200) return;
    this.s.lastInteract = now();
    this.s.face = "happy"; this.s.tx = null; this.s.vx = this.s.vy = 0; this.s.state = "rest"; this.s.until = now() + 1600;
    this.say(this.greetText(), 2400, "user");
    var f = this.fig; if (!reduced) { f.animate && f.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)" }, { transform: "translateY(0)" }], { duration: 240, easing: "ease-out" }); }
    var self = this; setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1600);
    this.render();
  };

  /* ───────────────────────── 살아 숨 쉬는 생활 리듬 ─────────────────────────
     쓰담쓰담 · 밥 주기 · 하품/휴식 · 오늘의 한마디                                                    */

  var STROKE_LINES = [
    "기분 좋아요~", "헤헤 간지럽네요!", "또 쓰다듬어 주세요", "으음~ 좋아요", "손길이 따뜻해요",
    "기분이 몽글몽글해요", "저 여기 있어요, 더 해 주세요", "하아~ 행복해요", "이런 건 처음이에요",
    "쓰담쓰담 최고예요", "히히, 같이 있으니 좋다."
  ];
  var EAT_LINES = [
    "냠냠, 맛있어요! 힘 났어요!", "냠냠, 맛있어요! 힘 났어요!", "잘 먹었어요! 이제 힘이 나요 💪"
  ];
  // 날짜로 정해지는 따뜻한 한 문장 (하루 동안 같음)
  var QUOTES = [
    "오늘은 잘 안 되는 일이 있어도 너무 자책하지 마요.",
    "천천히 가도 괜찮아요. 멈추지 않으면 돼요.",
    "오늘의 너는 어제의 너보다 조금 더 나아요.",
    "쉬는 것도 일의 일부예요.",
    "누군가에게는 네 하루가 꽤 따뜻한 소식이에요.",
    "마음이 무거우면 잠깐 하늘을 봐요.",
    "작은 성취도 기록해 두면 오래 남아요.",
    "지금 하는 그 일, 분명 어딘가에 쓰일 거예요.",
    "힘들 땐 도움을 청하는 게 용기예요.",
    "잘 되는 날도, 안 되는 날도 네 편이에요.",
    "고생한 만큼은 아니어도, 조금씩 돌아올 거예요.",
    "오늘 한 번 웃었으면 오늘은 성공이에요.",
    "마음이 급할수록 한 호흡 먼저.",
    "너를 아끼는 사람들은 네가 생각보다 많아요.",
    "해가 지면 다시 떠요. 오늘은 오늘로 충분해요.",
    "어제의 실수는 오늘의 공부였어요.",
    "모르면 물어봐도 돼요. 혼자 다 하지 않아도 돼요.",
    "하고 싶은 말이 있으면 오늘은 해 보세요.",
    "나 자신에게도 친절해 주세요.",
    "잘 먹고 잘 자는 게 제일 좋은 준비예요.",
    "남과 비교하지 말고 어제의 나와 비교해요.",
    "기다림이 길어도 결과는 다르게 올 수 있어요.",
    "기분이 가라앉는 날은 일찍 자는 게 최고예요.",
    "네 속도대로 가면 돼요. 늦지 않았어요.",
    "오늘 옆에 누가 있다면 고맙다고 말해 봐요.",
    "물 한 잔, 기지개 한 번. 그걸로 충분할 때도 있어요.",
    "잘 모르겠으면 먼저 해 보고 정해도 돼요.",
    "실패해도 괜찮아요. 계속 해 볼 마음이 더 중요해요.",
    "미뤄 둔 일 하나만 오늘 끝내면 뿌듯해요.",
    "네 하루가 헛되지 않았어요.",
    "마음에 걸리는 건 적어 두면 조금 가벼워져요.",
    "오늘의 나를 너무 채찍질하지 말아요.",
    "누구에게나 처음은 어색해요.",
    "좋은 일은 기록해 두면 더 기억에 남아요.",
    "당장 답이 없어도, 길은 계속 이어져 있어요.",
    "오늘은 조금 덜 완벽해도 괜찮아요.",
    "작은 친절 하나가 오래 기억되기도 해요.",
    "지금의 너를 응원하고 있어요.",
    "하루도 하나의 작품처럼 만들어 가요.",
    "미안하다는 말을 아끼지 말아요.",
    "잘 됐을 때 제일 먼저 누구에게 알릴지 생각해 봐요.",
    "어떤 날은 그냥 버티면 다 잘 된 거예요.",
    "방향이 맞으면 느려도 괜찮아요.",
    "마음을 정했다면 적어 두세요. 그게 첫걸음이에요.",
    "네 몸을 먼저 챙기고 그다음 일을 해요.",
    "오늘 하루도 네 편이었어요.",
    "잘 버틴 너에게 작은 음료 하나 정도는 괜찮아요.",
    "잘 모르는 사람에게도 다정하게. 그것도 용기예요.",
    "오늘의 너를 믿어요.",
    "너무 오래 고민하지 말고 한 번 해 봐요.",
    "네가 편한 날도 네 인생의 일부예요."
  ];

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  // 식사 시간대: 아침 07:30~09:30 · 점심 11:30~13:30 · 저녁 18:00~20:00
  function mealSlot(d) {
    var m = d.getHours() * 60 + d.getMinutes();
    if (m >= 450 && m < 570) return "아침";
    if (m >= 690 && m < 810) return "점심";
    if (m >= 1080 && m < 1200) return "저녁";
    return null;
  }
  // 식사 때 부르는 대사도 녹음 대사와 같은 문장만 쓴다(그래야 소리가 글자와 100% 맞는다)
  var MEAL_CALL = { "아침": VOICE_TEXT["아침"], "점심": VOICE_TEXT["점심"], "저녁": VOICE_TEXT["저녁"] };
  function quoteOf(d) {
    var n = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return QUOTES[Math.abs(n) % QUOTES.length];
  }

  // 최근 3분 동안의 조작 수 (계속 부리면 늘어난다)
  Daepa.prototype.countAct = function () {
    var t = now(), a = this._acts || (this._acts = []);
    a.push(t);
    var cut = t - 180000;
    while (a.length && a[0] < cut) a.shift();
    if (a.length > 120) a.splice(0, a.length - 120);
  };

  // 좌우로 문지르면 쓰담. 한 방향으로 110px 밀어도, 짧게 두 번(70px+방향 전환) 문질러도 반응한다.
  // 마우스가 그냥 지나가면 150px에 두 번 왕복했을 때만. 세로 스크롤과는 헷갈리지 않게 가로 우세를 본다.
  Daepa.prototype.strokeMove = function (x, y) {
    var st = this._str;
    if (!st || st.done) return;
    var dx = x - st.lx;
    var dy = (y == null || st.ly == null) ? 0 : y - st.ly;
    st.lx = x; if (y != null) st.ly = y;
    if (dx || dy) { st.travel += Math.abs(dx); st.vy = (st.vy || 0) + Math.abs(dy); }
    if (dx > 1.2) { if (st.dir < 0) st.turns++; if (st.dir !== 1) st.dir = 1; }
    else if (dx < -1.2) { if (st.dir > 0) st.turns++; if (st.dir !== -1) st.dir = -1; }
    var need = (st.touch || st.down) ? 110 : 150;
    var turns = (st.touch || st.down) ? 0 : 2;
    if (st.touch || st.down) {
      // 한 번의 큰 쓰다듬(한 방향으로 110px)도 좋아하고, 짧게 두 번 문질러도(70px + 방향 전환) 좋아한다
      if ((st.travel >= need && st.travel > (st.vy || 0) * 1.25) || (st.turns >= 1 && st.travel >= 70)) { st.done = true; this.stroke(); }
      return;
    }
    if (st.travel >= need && st.turns >= turns && st.travel > (st.vy || 0) * 1.25) { st.done = true; this.stroke(); }
  };

  // 분홍 하트·황금 반짝이가 피어오르는 이펙트
  Daepa.prototype.hearts = function (n) {
    var fx = this.fx; if (!fx) return;
    var glyph = ["💗", "✨", "💖", "✨", "💕", "💗"];
    n = n || 5;
    for (var i = 0; i < n; i++) {
      var b = el("b", glyph[i % glyph.length] === "✨" ? "s" : "");
      b.textContent = glyph[i % glyph.length];
      // 얼굴 한가운데를 가리지 않게 머리 좌우 옆에서 피어오른다
      var side = (i % 2) ? 1 : -1;
      b.style.left = (50 + side * (16 + Math.random() * 16)).toFixed(0) + "%";
      b.style.bottom = (42 + Math.random() * 14).toFixed(0) + "%";
      b.style.setProperty("--dx", Math.round((Math.random() * 2 - 1) * 36) + "px");
      b.style.setProperty("--rot", Math.round((Math.random() * 2 - 1) * 26) + "deg");
      b.style.animationDelay = (i * 85) + "ms";
      fx.appendChild(b);
      (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1500 + i * 85); })(b);
    }
  };

  Daepa.prototype.stroke = function () {
    var s = this.s, t = now(), self0 = this;
    if (t - (this._strokeAt || 0) < 900) return;   // 너무 잦은 반응은 막는다
    this._strokeAt = t;
    clearTimeout(this._tapTimer); this._tapTimer = 0; this._lastTap = 0;
    if (s.state === "sit") this.wake(true);
    this.stopSolo();
    s.last = t; s.lastInteract = t; s.idleDone = false; s.face = "happy";
    s.tx = s.ty = null; s.vx = s.vy = 0; s.state = "rest"; s.until = t + 1700;
    this.countAct();
    this.say(STROKE_LINES[Math.floor(Math.random() * STROKE_LINES.length)], 2200, "user");
    this.hearts(5);
    this.ai.classList.remove("strk"); void this.ai.offsetWidth; this.ai.classList.add("strk");
    setTimeout(function () { self0.ai.classList.remove("strk"); }, 700);
    var f = this.fig;
    if (!reduced && f.animate) {
      f.animate([
        { transform: "translateY(0) rotate(0deg) scale(1,1)" },
        { transform: "translateY(4px) rotate(-2deg) scale(1.05,.94)" },
        { transform: "translateY(-14px) rotate(5deg) scale(.96,1.07)" },
        { transform: "translateY(0) rotate(-3deg) scale(1.04,.96)" },
        { transform: "translateY(-7px) rotate(2deg) scale(.99,1.02)" },
        { transform: "translateY(0) rotate(0deg) scale(1,1)" }
      ], { duration: 640, easing: "cubic-bezier(.25,.7,.35,1)" });
    }
    this.render();
    var self = this;
    setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1700);
  };

  // ── 밥 주기 ──
  Daepa.prototype.fedSlot = function (slot) {
    try { return localStorage.getItem("daepa.meal." + dayKey(new Date()) + "." + slot) === "1"; } catch (e) { return false; }
  };

  Daepa.prototype.offerMeal = function (force) {
    var s = this.s, t = now(), d = new Date(), slot = mealSlot(d);
    if (this._mealOn) return true;
    if (!force && (!slot || this.fedSlot(slot))) return false;
    if (s.state === "listen" || s.state === "sit") return false;
    if (!force && t < (this._mealQuiet || 0)) return false;
    this._offerSlot = slot || "간식";
    this._mealOn = true;
    this.ai.classList.add("meal-on");
    this.ai.classList.toggle("meal-left", s.x + this.W / 2 > this.vw() / 2);
    this.say(force ? "밥 주실 거예요? 🍚" : (MEAL_CALL[slot] || VOICE_TEXT["점심"]), 4200, "auto");
    var self = this;
    clearTimeout(this._mealT);
    this._mealT = setTimeout(function () { if (self._mealOn) self.hideMeal(true); return; }, 120000);
    return true;
  };

  Daepa.prototype.hideMeal = function (quiet) {
    clearTimeout(this._mealT); this._mealT = null;
    this._mealOn = false;
    this.ai.classList.remove("meal-on");
    if (quiet) this._mealQuiet = now() + 7 * 60 * 1000;   // 한 번 접으면 7분은 다시 조르지 않는다
  };

  Daepa.prototype.feed = function () {
    var slot = this._offerSlot || mealSlot(new Date()) || "간식";
    var s = this.s, t = now(), self = this;
    this.hideMeal(true);
    s.tx = s.ty = null; s.vx = s.vy = 0; s.state = "rest"; s.until = t + 3600; s.face = "happy";
    this._eatUntil = t + 3600;
    this.ai.classList.add("eating");
    this.hearts(7);
    this.say("냠냠, 맛있어요! 힘 났어요!", 3200, "user");
    try { localStorage.setItem("daepa.meal." + dayKey(new Date()) + "." + slot, "1"); } catch (e) {}
    this._fedCount = (this._fedCount || 0) + 1;
    this.render();
    clearTimeout(this._eatT);
    this._eatT = setTimeout(function () {
      self.ai.classList.remove("eating");
      if (self.s.state === "rest" && self.s.face === "happy") { self.s.face = null; self.render(); }
      self.say(EAT_LINES[2], 2600, "user");
    }, 4400);
  };

  // ── 하품·앉아서 쉬기 ──
  Daepa.prototype.tire = function () {
    var s = this.s, self = this;
    if (this._resting || this.dead || s.state === "listen") return;
    this._acts = [];
    this._resting = true;
    this._restQuiet = now() + 11 * 60 * 1000;
    s.tx = s.ty = null; s.vx = s.vy = 0; s.state = "rest"; s.until = now() + 6000; s.face = null;
    this.stopSolo(); this.hideMeal(false);
    this.say(VOICE_TEXT["쉼"], 4200, "auto");
    var f = this.fig;
    if (!reduced && f.animate) {
      f.animate([{ transform: "scale(1,1)" }, { transform: "translateY(3px) scale(1.05,0.92)" },
                 { transform: "translateY(-1px) scale(0.98,1.02)" }, { transform: "scale(1,1)" }],
                { duration: 900, easing: "ease-in-out" });
    }
    clearTimeout(this._sitT);
    this._sitT = setTimeout(function () { self.sitRest(); }, 2500);
  };

  Daepa.prototype.sitRest = function () {
    if (this.dead) return;
    var s = this.s, self = this;
    this._resting = true;
    s.tx = s.ty = null; s.vx = s.vy = 0; s.state = "sit"; s.face = null;
    this.ai.classList.add("sitting");
    this._restUntil = now() + 18000 + Math.random() * 14000;
    clearTimeout(this._sitT);
    this._sitT = setTimeout(function () { self.wake(false); }, Math.max(4000, this._restUntil - now()));
    this.render();
  };

  Daepa.prototype.wake = function (byTouch) {
    var s = this.s, t = now();
    clearTimeout(this._sitT); this._sitT = null;
    this._resting = false;
    this.ai.classList.remove("sitting");
    if (s.state === "sit") { s.state = "rest"; s.until = t + 1600; }
    s.last = t;
    if (byTouch) {
      this._justWoke = t;
      s.face = "happy";
      this.say("어! 이제 일할게요", 2200, "user");
    } else {
      this.say("잘 쉬었어요. 다시 할까요?", 2800, "auto");
    }
    this.render();
    var self = this;
    setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1800);
  };

  // ── 오늘의 한마디 ──
  Daepa.prototype.sayQuote = function () {
    var t = now();
    if (this.s.state === "listen" || this.s.state === "sit") return false;
    this.say("오늘의 한마디 · " + quoteOf(new Date()), 4200, "auto");
    this._quoteAt = t;
    return true;
  };

  // 5초에 한 번: 식사 시간 알림 · 휴식 판단
  Daepa.prototype.lifeTick = function () {
    var t = now(), s = this.s;
    if (this.dead) return;
    if (s.state === "sit") { if (t >= this._restUntil) this.wake(false); return; }
    if (s.state === "listen" || this._resting) return;
    // 식사 시간
    if (!this._mealOn && t - (this._mealChk || 0) > 12000) {
      this._mealChk = t;
      var slot = mealSlot(new Date());
      if (slot && !this.fedSlot(slot) && t > (this._mealQuiet || 0) && t - s.lastInteract > 1500 && Math.random() < 0.75) this.offerMeal(false);
    }
    // 계속 부리면 하품하고 앉아서 쉰다 (3분 동안 12번 이상, 시작 2분 뒤부터)
    if (!this._resting && t > (this._restQuiet || 0) && t - this._born > 120000 && (this._acts || []).length >= 12) this.tire();
    // 오늘의 한마디 (가끔, 조용할 때)
    if (t - (this._quoteAt || 0) > 8 * 60 * 1000 && t - s.lastInteract > 12000 && Math.random() < 0.06) this.sayQuote();
  };

  // 두 번 누르기: 그 자리에 서서 듣는다
  Daepa.prototype.listen = function () {
    var self = this, s = this.s;
    s.lastInteract = now();
    s.state = "listen"; s.tx = s.ty = null; s.vx = s.vy = 0; s.facing = s.want = "front"; s.face = "listen";
    this.ai.classList.remove("sole", "wag"); this.render();
    this.say(VOICE_TEXT["네"], 3000, "user");
    clearTimeout(this._silence); clearTimeout(this._lmax);
    var heard = false;
    this._silence = setTimeout(function () {
      if (s.state === "listen" && !heard) { self.say(VOICE_TEXT["못들음"], 3000, "user"); }
    }, T.silence);
    this._lmax = setTimeout(function () { self.stopListen(); }, T.listenMax);
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        var r = new SR(); this.recog = r; r.lang = "ko-KR"; r.interimResults = false; r.maxAlternatives = 1;
        r.onresult = function (e) {
          heard = true; var t = (e.results[0][0].transcript || "").trim(); if (!t) return;
          window.dispatchEvent(new CustomEvent("daepa:heard", { detail: { id: self.def.id, name: self.def.name, text: t } }));
          self.heard(t);
          setTimeout(function () { self.stopListen(); }, 1800);
        };
        r.onerror = function () {}; r.start();
      } catch (e) {}
    }
  };

  // ---------- v20261221: 무료 Gemini 두뇌 중계(키는 서버 Apps Script에만, 클라이언트엔 키 없음) ----------
  var CHAT_API = "https://script.google.com/macros/s/AKfycbzasZUPPu4zO3pWZ_trL76j9YXDoXGw530GGRYUOZUyMeDoRLdFdoVMlC_OZi8k0fWa/exec";
  var chatHistory = [];
  function chatClientId() {
    try {
      var id = safeStore("daepa.chatid");
      if (!id || !/^[a-z0-9]{6,32}$/.test(id)) { id = "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); safeStore("daepa.chatid", id); }
      return id;
    } catch (e) { return "anon"; }
  }
  function askBrain(c, def, text, done) {
    var persona = def && def.id === "airi" ? "airi" : "daepa";
    var headings = [];
    try {
      var hs = document.querySelectorAll("h1,h2,h3");
      for (var i = 0; i < hs.length && headings.length < 40; i++) {
        var h = (hs[i].textContent || "").replace(/\s+/g, " ").trim();
        if (h) headings.push(h.slice(0, 60));
      }
    } catch (e) {}
    var ctx = { title: (document.title || "").slice(0, 80), section: (c && c.section) || "", page: (location.pathname + location.search).slice(0, 120), headings: headings };
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var tid = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 12000) : 0;
    var finish = function (data) { clearTimeout(tid); done(data || null); };
    try {
      fetch(CHAT_API, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "dongchimi_chat", persona: persona, text: String(text).slice(0, 400), history: chatHistory.slice(-6), client: chatClientId(), context: ctx }),
        signal: ctl ? ctl.signal : undefined
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !data.ok || !data.reply) { finish(null); return; }
        chatHistory.push({ role: "user", content: String(text).slice(0, 160) });
        chatHistory.push({ role: "assistant", content: String(data.reply).slice(0, 160) });
        if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
        finish(data);
      }).catch(function () { finish(null); });
    } catch (e) { finish(null); }
  }

  // 들은 말이 페이지 내용과 맞으면 그 자리로 안내한다 (맥락 추론)
  Daepa.prototype.answerFromPage = function (t) {
    var q = String(t).replace(/[?!.,~]/g, " ").replace(/\s+/g, " ").trim();
    var hit = null, hitText = "";
    try {
      var hs = document.querySelectorAll("h1,h2,h3");
      for (var i = 0; i < hs.length; i++) {
        var h = (hs[i].textContent || "").trim();
        if (!h) continue;
        var toks = q.split(" ").filter(function (w) { return w.length >= 2; });
        for (var j = 0; j < toks.length; j++) if (h.replace(/\s/g, "").indexOf(toks[j]) >= 0) { hit = hs[i]; hitText = h; break; }
        if (hit) break;
      }
    } catch (e) {}
    var self = this;
    if (hit) {
      // v20261220: 화면을 옮기기 전에 3→2→1 카운트다운, [지금 취소]를 누르면 안 옮긴다.
      this.gate("‘" + hitText.slice(0, 12) + "’ 쪽으로 이동할게요", 1300, function (ok) {   // v20261220c: 이동 안내는 1.3초로 경쾌하게
        if (!ok) return;
        try { hit.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); } catch (e) {}
        self.say("‘" + hitText.slice(0, 16) + "’ 쪽으로 왔어요", 3000, "user");
        self.s.state = "rest"; self.s.face = "happy"; self.s.until = now() + 1500; self.render();
        setTimeout(function () { if (self.s.state !== "listen" && self.s.face === "happy") { self.s.face = null; self.render(); } }, 1800);
      });
    } else {
      // v20261221: 정해진 규칙에 안 걸리는 자유 질문·대화·복합 명령은 무료 Gemini 두뇌에게 물어본다(실패하면 기존 안내로 폴백).
      var seq0 = this._chatSeq = (this._chatSeq || 0) + 1;
      this.say("잠깐 생각해 볼게요.", 1400, "user");
      askBrain(this.readContext(), this.def, t, function (data) {
        if (seq0 !== self._chatSeq || self.dead) return;
        if (!data) { self.say("“" + t.slice(0, 18) + "” 알겠어요", 3200, "user"); return; }
        var intent = data.intent, act = data.action || {};
        var reply = String(data.reply || "").slice(0, 220);
        if (intent === "scroll_to" && act.heading) {
          var hitEl = null;
          try {
            var hs2 = document.querySelectorAll("h1,h2,h3");
            var target2 = String(act.heading).replace(/\s/g, "");
            for (var k = 0; k < hs2.length; k++) {
              var ht = (hs2[k].textContent || "").replace(/\s+/g, "").trim();
              if (ht && (ht.indexOf(target2) >= 0 || target2.indexOf(ht) >= 0)) { hitEl = hs2[k]; break; }
            }
          } catch (e2) {}
          if (hitEl) {
            self.say(reply, 2600, "user");
            self.gate("‘" + String(act.heading).slice(0, 12) + "’ 쪽으로 이동할게요", 1300, function (ok) {
              if (!ok) return;
              try { hitEl.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); } catch (e3) {}
              self.say(reply || "그쪽으로 왔어요", 3200, "user");
            });
            return;
          }
        }
        if (intent === "search" && act.query) {
          self.say(reply, 2600, "user");
          var url2 = "https://search.naver.com/search.naver?query=" + encodeURIComponent(String(act.query));
          self.gate("‘" + String(act.query).slice(0, 16) + "’ 검색해 볼게요", 2400, function (ok) {
            if (!ok) return;
            var w = null;
            try { w = window.open(url2, "_blank"); if (w) { try { w.opener = null; } catch (e4) {} } } catch (e4) { w = null; }
            if (!w) self.say("새 탭이 막혔어요. 브라우저 설정에서 팝업을 허용해 주세요.", 3600, "user");
          });
          return;
        }
        self.say(reply, Math.min(9000, Math.max(3200, reply.length * 120)), "user");
        if (data.face && data.face !== "idle" && self.def.sprites && self.def.sprites[data.face] && self.s.state !== "listen") {
          self.s.face = data.face; self.s.until = now() + 1900; self.render();
          setTimeout(function () { if (self.s.face === data.face && self.s.state !== "listen") { self.s.face = null; self.render(); } }, 2000);
        }
      });
    }
  };

  // ---------- v20261220: 행동 전 카운트다운(3→2→1) + [지금 취소] ----------
  // v20261220c: 연속 지시는 FIFO 대기열에 쌓아 순서대로 자동 실행한다.
  // gate(label, ms, done): 무엇을 할지 보여 주고 카운트다운 뒤 done(true). [지금 취소]는 지금 것만, [전체 취소]는 대기열까지 취소.
  Daepa.prototype.gate = function (label, ms, done) {
    if (this._gateOn || (this._q && this._q.length)) {
      // 실행 중에 들어온 2번째·3번째 지시는 버리지 않고 대기열에 쌓는다 (최대 6건, 같은 지시 연타만 디바운스)
      var t0 = now(), last = this._q.length ? this._q[this._q.length - 1] : this._gateCur;
      if (last && last.label === label && t0 - (last.at || 0) < 600) return;
      if (!this._q) this._q = [];
      if (this._q.length >= (this._gateQueueMax || 6)) return;
      this._q.push({ label: label, ms: ms, done: done, at: t0 });
      this._paintGateQueue();
      return;
    }
    this._startGate(label, ms, done);
  };
  Daepa.prototype._paintGateQueue = function () {
    var n = (this._q && this._q.length) || 0;
    if (this.gateEl) this.gateEl.classList.toggle("hasq", n > 0);
    if (this.gateQn) this.gateQn.textContent = "다음 예약 " + n + "건";
    this.fitGate();
  };
  Daepa.prototype._pumpGate = function () {
    var self = this;
    if (this._gateOn) return;
    if (!this._q || !this._q.length) { this._paintGateQueue(); return; }
    var it = this._q.shift();
    this._paintGateQueue();
    this._startGate(it.label, it.ms, it.done);
  };
  Daepa.prototype._startGate = function (label, ms, done) {
    var self = this, s = this.s;
    ms = ms || 1300;
    var steps = ms >= 1150 ? [3, 2, 1] : [2, 1];
    var stepMs = Math.max(280, Math.round(ms / steps.length));
    var i = 0, finished = false;
    var token = (this._gateSeq = (this._gateSeq || 0) + 1);
    this._gateOn = true; this._gateCur = { label: label, at: now() };
    s.tx = s.ty = null; s.vx = s.vy = 0; s.state = "listen"; s.facing = s.want = "front"; s.face = "listen";
    this.ai.classList.add("gating"); this.render();
    this.gateLbl.textContent = label; this.gateEl.classList.add("on");
    this.gateBtn.textContent = "지금 취소";
    this._paintGateQueue();
    this.fitGate();   // 화면 가장자리로 넘치지 않게: 취소 버튼이 항상 화면 안에 보이게 한다
    var paint = function () { self.gateChip.textContent = steps[i] + "초"; };
    paint();
    var closeGate = function () {
      clearTimeout(self._gateT); self._gateT = null;
      self._gateOn = false; self._gateCancel = null; self._gateCur = null;
      self.gateEl.classList.remove("on"); self.ai.classList.remove("gating");
    };
    var after = function () { setTimeout(function () { self._pumpGate(); }, 140); };   // 끝나면 대기열 다음 것을 자동으로
    var finish = function (ok) {
      if (finished) return; finished = true;
      closeGate();
      if (ok) {
        countdownPass = now() + 6000;
        if (done) done(true);
      } else {
        s.state = "rest"; s.face = null; s.until = now() + 900; self.render();
        if (done) done(false);
      }
      after();
    };
    this._gateCancel = function () {
      if (finished) return;
      finished = true;
      closeGate();
      s.state = "rest"; s.face = null; s.until = now() + 900; self.render();
      self.say("취소했어요. 아무것도 하지 않았어요.", 2400, "user");
      if (done) done(false);
      self._gateCancelled = (self._gateCancelled || 0) + 1;
      after();   // [지금 취소]는 지금 것만 취소하고 예약된 다음 동작은 이어서 실행
    };
    var tick = function () {
      if (finished || token !== self._gateSeq) return;
      i += 1;
      if (i >= steps.length) { finish(true); return; }
      paint();
      self._gateT = setTimeout(tick, stepMs);
    };
    this._gateT = setTimeout(tick, stepMs);
  };
  // v20261220c: [전체 취소] — 대기열을 비우고 지금 실행 중인 카운트다운도 멈춘다.
  Daepa.prototype.cancelAllGates = function (quiet) {
    if (this._q) this._q.length = 0;
    this._paintGateQueue();
    if (this._gateOn && this._gateCancel) this._gateCancel();
    else if (!quiet) this.say("예약한 동작이 없어요.", 1800, "user");
  };
  // 카운트다운 게이트가 화면 밖으로 넘치면(캐릭터가 가장자리에 있을 때) 안쪽으로 밀어 넣는다.
  Daepa.prototype.fitGate = function () {
    var g = this.gateEl; if (!g) return;
    g.style.marginLeft = "0px";
    try {
      var r = g.getBoundingClientRect(), pad = 8, dx = 0, w = window.innerWidth;
      if (r.right > w - pad) dx = (w - pad) - r.right;
      if (r.left + dx < pad) dx = pad - r.left;
      if (dx) g.style.marginLeft = Math.round(dx) + "px";
    } catch (e) {}
  };
  Daepa.prototype.cancelGate = function (quiet) {
    if (!this._gateOn) return;
    clearTimeout(this._gateT); this._gateT = null;
    this._gateSeq = (this._gateSeq || 0) + 1;
    this._gateOn = false; this._gateCancel = null; this._gateCur = null;
    this.gateEl.classList.remove("on"); this.ai.classList.remove("gating");
    if (!quiet) { this.s.state = "rest"; this.s.until = now() + 900; this.render(); }
  };
  var countdownPass = 0;   // 방금 카운트다운을 통과한 한 번의 열기/실행은 두 번 묻지 않는다

  // v20261220: 들은 말 처리(음성 인식 onresult에서 부름). 페이지 밖에서도 host.__daepa.heard("...")로 부를 수 있다.
  Daepa.prototype.heard = function (t) {
    var self = this;
    t = String(t == null ? "" : t).trim();
    if (!t) return;
    this._chatSeq = (this._chatSeq || 0) + 1;   // v20261221: 새 말이 오면 앞서 보낸 두뇌 요청 답은 버린다
    if (this._gateOn || (this._q && this._q.length)) {   // 새 말이 오면 앞 카운트다운과 예약 대기열을 비운다
      if (this._q) this._q.length = 0;
      this._paintGateQueue();
      this.cancelGate(true);
    }
    // 고유번호는 보여 주지 않는다 (서버 통제실에서만 관리)
    if (/번호|고유|아이디|ID/i.test(t)) { this.say("고유번호는 서버 통제실에서만 관리해요", 3200, "user"); return; }
    if (/발바닥/.test(t)) { this.showSole(); return; }
    if (/밥|배고|식사|간식|먹을래|먹을까/.test(t)) { this.offerMeal(true); return; }
    if (/오늘의\s?한마디|명언|글귀|위로/.test(t)) { this.sayQuote(); return; }
    if (/졸려|졸리|하품|피곤|쉬었다|쉬어 가/.test(t)) { this.tire(); return; }
    if (/도와|도움/.test(t)) { this.say(VOICE_TEXT["도움"], 3000, "user"); return; }
    if (this.answerLive(t)) return;   // v20261220: 가게 영업시간 질문(웹사이트 안내 범위)
    this.answerFromPage(t);
  };

  // ---------- v20261220: 가게 영업시간 질문 (웹사이트 파견용 대파AI의 화면 안내 범위) ----------
  // 이 웹페이지는 다른 앱·지도 화면을 볼 수 없고 실시간 영업시간의 무료 데이터도 없다.
  // 그래서 지어내지 않고: 가게 이름이 함께 있으면 네이버 지도 검색을 (카운트다운 뒤) 새 탭으로 열어 주고,
  // 이름이 없으면 같이 말해 달라고 안내한다. 버스·지하철·앱 열기·타이머 같은 동치미 앱 전용 개인 기기 기능은 넣지 않는다.
  Daepa.prototype.answerLive = function (raw) {
    var self = this;
    var t = String(raw || "").replace(/\s+/g, " ").trim();
    var openAfterGate = function (label, url) {
      self.gate(label, 2400, function (ok) {
        if (!ok) return;
        self.s.state = "rest"; self.until = now() + 800; self.face = null; self.render();
        var w = null;
        try { w = window.open(url, "_blank"); if (w) { try { w.opener = null; } catch (e1) {} } } catch (e) { w = null; }
        if (!w) {
          self.say("새 탭이 막혔어요. 브라우저 설정에서 팝업을 허용해 주세요.", 3600, "user");
        } else {
          self.say("새 탭에서 찾아볼게요", 2600, "user");
        }
      });
    };
    var hoursWord = /(몇\s*시(?:에|까지)?\s*(?:닫|문\s*닫|영업|끝나|오픈|열|해)|영업\s*시간|오픈\s*시간|닫는\s*시간|여는\s*시간|몇\s*시부터\s*몇\s*시)/.test(t);
    if (hoursWord) {
      var name = t.replace(/(?:저|이|그|여기|거기)\s*가게/g, " ")
        .replace(/(?:몇\s*시(?:에|까지)?\s*(?:닫(?:아|아요|나요|는지|지)?|문\s*닫(?:아|아요|나요|지)?|영업\s*(?:해|하나요|하나|시간|끝|종료)|끝나(?:요|나요|는지|지)?)|오픈\s*(?:해|하나요|하나|시간)|여는\s*시간|닫는\s*시간|영업\s*시간|오픈\s*시간)(?:\s*(?:이|은|는))?(?:\s*(?:몇\s*시(?:야|예요|에요|까지야|까지예요)?))?/g, " ")
        .replace(/(?:알려\s*줘|알려\s*주세요|알려|뭐야|뭐예요|있어|있어요|해줘|해\s*주세요|까지야|까지예요|인가요|이야|예요|에요)/g, " ")
        .replace(/[?!~.,]/g, " ").replace(/\s+/g, " ").trim();
      var generic = /^(?:가게|저기|거기|여기|그곳|저곳|앞|눈앞|화면|쪽)?$/.test(name.replace(/\s/g, ""));
      if (generic) {
        this.say("어느 가게인지 이름을 같이 말해 주세요. 예: \"스타벅스 강남점 몇 시에 닫아?\"\n다른 앱 화면은 제가 볼 수 없어서 \"저 가게\"만으로는 찾을 수 없어요.", 6200, "user");
        return true;
      }
      name = name.slice(0, 40);
      this.say(name + " 영업시간은 가게마다 달라서 제가 미리 확인해 두진 못했어요.\n네이버 지도에서 찾아 드릴게요.", 3000, "user");
      setTimeout(function () { openAfterGate(name + " 영업시간 찾아볼게요", "https://map.naver.com/p/search/" + encodeURIComponent(name + " 영업시간")); }, 1100);
      return true;
    }
    return false;
  };

  Daepa.prototype.stopListen = function () {
    clearTimeout(this._silence); clearTimeout(this._lmax);
    try { if (this.recog) this.recog.abort(); } catch (e) {} this.recog = null;
    if (this.s.state === "listen") { this.s.state = "rest"; this.s.face = null; this.s.until = now() + 1500; this.render(); }
  };

  // 1분 무터치: 아래로 내려가 웃으며 발바닥을 보여 준다 (번호 없음). 다시 만지면 멈춘다.
  // 발이 없는 뱀 모양(slither)은 발바닥 대신 꼬리를 흔든다.
  Daepa.prototype.showSole = function () {
    var s = this.s; this.stopListen();
    s.state = "sole"; s.tx = s.ty = null; s.vx = s.vy = 0; s.facing = s.want = "front"; s.face = "sole";
    var wag = this.def.idle === "tail" || (this.def.gait === "slither" && !this.def.sprites.sole);
    this.ai.classList.add("sole"); this.ai.classList.toggle("wag", wag); this.render();
    if (wag) this.say("방긋! 꼬리 살랑살랑", 2800, "auto");
    else { this.say(VOICE_TEXT["발바닥"], 3000, "auto"); }
  };

  Daepa.prototype.clamp = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    var padX = this.box ? 10 : 20;
    var padTop = this.box ? 44 : (this._topPad || 68);
    var padBot = this.box ? 12 : 20;
    var maxY = vh - this.H - padBot;
    if (padTop > maxY) padTop = Math.max(68, maxY);
    s.x = Math.max(padX, Math.min(s.x, vw - this.W - padX));
    s.y = Math.max(padTop, Math.min(s.y, maxY));
  };

  // 페이지 머리글(제목·안내문) 위로 올라가 말풍선이 글자를 덮지 않게, 머리글 아래부터만 돌아다닌다
  Daepa.prototype.measureTop = function () {
    if (this.box) { this._topPad = 44; return; }
    var pad = 68;
    try {
      var hs = document.querySelectorAll("header");
      for (var i = 0; i < hs.length; i++) {
        var r = hs[i].getBoundingClientRect();
        if (r.height > 0 && r.bottom > 0 && r.bottom < this.vh() * 0.6) pad = Math.max(pad, Math.round(r.bottom) + 44);   // 말풍선(위 8px+높이 33px)까지 머리글 아래로
      }
    } catch (e) {}
    this._topPad = pad;
  };

  // 목적지로 갈 때 곧게 가지 않고 살짝 휘어 가도록 중간 지점을 하나 둔다
  Daepa.prototype.go = function (x, y, then) {
    var s = this.s, dx = x - s.x, dy = y - s.y, d = Math.sqrt(dx * dx + dy * dy);
    var bend = d > 120 && !reduced ? (Math.random() - 0.5) * d * 0.35 : 0;
    s.wx = s.x + dx * 0.5 - dy / (d || 1) * bend; s.wy = s.y + dy * 0.5 + dx / (d || 1) * bend;
    s.useW = bend !== 0;
    s.tx = x; s.ty = y; s.then = then || null; s.state = "move"; s.face = null;
    this.stopSolo();
  };

  // 방향 숫자 (0=back … 4=front)
  function dirIndex(name) { return DIRS.indexOf(name); }

  // 방향 그림: 이 방향에서 실제로 보이는 그림(키)과 좌우 뒤집기 여부
  // 4방향 캐릭터는 대각선이 옆 그림으로, 정면만 캐릭터는 좌우가 뒤집힌 앞 그림으로 대신 보인다.
  Daepa.prototype.dirLook = function (name) {
    var key = this.sprite(name), flip = false;
    if (this.def.mirror && /left|right/.test(name) && !/left|right/.test(key)) flip = /left/.test(name);
    return { key: key, flip: flip };
  };

  // 몸을 돌릴 때 한 번에 휙 바꾸지 않고 옆 방향을 거쳐 45도씩 돈다.
  // 그림이 그대로인 칸(4방향 캐릭터의 대각선 등)은 기다리지 않고 바로 지나가고,
  // 그림이 실제로 바뀌는 칸에서만 잠깐 기다리며(그 시간 동안 살짝 들었다 기울였다 내려놓는다) 돈다.
  Daepa.prototype.turn = function (t) {
    var s = this.s;
    if (s.facing === s.want || t < s.turnAt) return;
    var b = dirIndex(s.want);
    if (b < 0) { s.facing = s.want; return; }
    var moving = s.state === "move", guard = 0, span = 0;
    while (s.facing !== s.want && guard++ < 8) {
      var a = dirIndex(s.facing);
      if (a < 0 || b < 0) { s.facing = s.want; break; }
      var before = this.dirLook(s.facing);
      var diff = (b - a + 8) % 8, stepDir = diff <= 4 ? 1 : -1;
      var next = DIRS[(a + stepDir + 8) % 8];
      s.facing = next; span++;
      var after = this.dirLook(next);
      if (after.key === before.key && after.flip === before.flip) continue;   // 보이는 그림이 그대로면 기다리지 않는다
      // 이번에 지나온 45도 칸 수만큼 시간을 준다 (4방향 캐릭터의 90도 전환은 2칸만큼)
      var gap = (moving ? T.turnMove45 : T.turnRest45) * span;
      this._turnDir = stepDir;                    // 몸을 기울일 방향 (시계 방향 = +)
      this._pivotDur = gap;                       // 한 번의 발디딤 동작이 gap 안에 끝나 다음 칸과 이어지게
      this._swapWait = Math.max(30, Math.round(gap * T.turnSwap));
      s.turnAt = t + gap;
      break;
    }
  };

  var SPEED = { hop: 95, waddle: 55, scurry: 125, slither: 50, flap: 90, swim: 50 };

  Daepa.prototype.step = function () {
    var s = this.s, t = now(), vw = this.vw(), vh = this.vh();
    var dt = Math.min(0.05, (t - (s.prev || t)) / 1000); s.prev = t;
    var speed = SPEED[this.def.gait] || 70;

    if (s.state === "move" && s.tx != null) {
      // 중간 지점 → 목적지. 출발은 천천히 빨라지고, 도착 전엔 서서히 느려진다
      var gx = s.useW ? s.wx : s.tx, gy = s.useW ? s.wy : s.ty;
      var dx = gx - s.x, dy = gy - s.y, d = Math.sqrt(dx * dx + dy * dy);
      if (s.useW && d < 40) { s.useW = false; gx = s.tx; gy = s.ty; dx = gx - s.x; dy = gy - s.y; d = Math.sqrt(dx * dx + dy * dy); }
      var arrive = s.useW ? 1 : Math.min(1, d / 70);
      var want = speed * Math.max(arrive, 0.12);
      var ux = d ? dx / d : 0, uy = d ? dy / d : 0;
      var ax = ux * want - s.vx, ay = uy * want - s.vy, am = Math.sqrt(ax * ax + ay * ay), maxA = speed * 2.4 * dt;
      if (am > maxA) { ax *= maxA / am; ay *= maxA / am; }
      s.vx += ax; s.vy += ay;
      var v = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
      if (!s.useW && d < 2.5) {
        s.x = s.tx; s.y = s.ty; s.vx = s.vy = 0;
        if (this._amp > 0.12 && !reduced) this._landAt = t;   // 뛰거나 걷다 멈추면 착지하며 살짝 눌렀다 편다
        s.state = "rest"; s.tx = null; s.want = "front"; s.until = t + 1800 + Math.random() * 2200;
        if (s.then) { var fn = s.then; s.then = null; fn(); }
      } else {
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.dist += v * dt; // 걸음 박자는 실제로 움직인 거리에 맞춘다 (미끄러지지 않게)
        if (v > 12 && t > s.hold) {
          // 방향은 경계에서 흔들리지 않게 여유(약 10도)를 두고 바꾼다
          var ang = Math.atan2(s.vx, -s.vy) / (Math.PI / 4);
          var cur = dirIndex(s.want), off = ((ang - cur) % 8 + 12) % 8 - 4;
          if (cur < 0 || Math.abs(off) > 0.5 + 0.22) { s.want = DIRS[(Math.round(ang) + 8) % 8]; s.hold = t + 200; }
        }
      }
    } else if (s.state === "rest" && t > s.until) {
      if (!s.idleDone && t - s.last >= T.idleBottom) {
        s.idleDone = true; var self = this;
        this.go((vw - this.W) / 2, vh - this.H - 12, function () { self.s.want = "front"; self.s.facing = "front"; self.showSole(); });
      } else this.autonomy(vw, vh);
    }
    if (s.state === "sole" || s.state === "listen") s.want = s.facing = "front";
    if (s.state === "sit") { s.tx = null; s.want = s.facing = "front"; }
    this.turn(t);
    this.clamp();

    // ── 걸음새 ── 몸 크기(보폭·뛰는 높이)와 실제로 움직인 거리에 맞춰 탄성을 만든다
    var vmag = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
    var k = Math.min(1, vmag / speed);
    // 출발·도착 때 동작이 뚝 끊기지 않게 세기를 조금 늦게 따라간다 (도착하면 남은 탄성이 잦아들며 착지)
    var ampT = s.state === "move" ? k : 0;
    if (this._amp == null) this._amp = ampT;
    this._amp += (ampT - this._amp) * Math.min(1, dt * (ampT > this._amp ? 16 : 10));
    if (this._amp < 0.025) this._amp = 0;
    var A = this._amp, dist = s.dist || 0, g = this.def.gait || "walk";
    var sK = Math.max(0.72, Math.min(1.4, this.H / 210));       // 몸 크기 비율 (기준 210px)
    var lift = 0, tilt = 0, squash = 1, th, sgn, skewX = 0;

    if (s.state === "sit") {
      // 앉아서 쉬기: 몸을 낮게 웅크리고(scaleY) 아주 천천히 숨쉰다
      lift = -2; squash = 0.87 + (reduced ? 0 : Math.sin(t / 1700) * 0.012);
    } else if (this._eatUntil && t < this._eatUntil) {
      // 냠냠 먹기: 앞뒤로 살짝 숙이며 씹는다
      var ch = Math.sin(t / 130);
      lift = Math.abs(ch) * 5; squash = 1 + ch * 0.07; tilt = Math.sin(t / 260) * 3;
    } else if (!reduced && (s.state === "move" || A > 0)) {
      if (g === "hop") {
        // 깡충: 박차기 전 웅크림 → 공중에 둥실(그림자 작아짐) → 착지하며 다시 웅크림 (토끼·원숭이)
        var hStride = Math.max(46, Math.min(120, this.H * 0.46)), hopH = Math.max(13, Math.min(32, this.H * 0.12));
        var hp = ((dist / hStride) % 1 + 1) % 1;
        var cr = hp < 0.14 ? Math.sin(Math.PI * hp / 0.14) : 0;
        var ha = (hp >= 0.14 && hp <= 0.86) ? (hp - 0.14) / 0.72 : -1;
        var hAir = ha >= 0 ? Math.sin(Math.PI * ha) : 0;
        var hLand = hp > 0.86 ? Math.sin(Math.PI * (hp - 0.86) / 0.14) : 0;
        lift = hopH * Math.pow(hAir, 0.85) * A;
        squash = 1 - 0.07 * cr * A + (ha >= 0 ? 0.055 * Math.sin(Math.PI * ha) * (1 - ha * 0.9) * A : 0) - 0.055 * hLand * A;
        tilt = Math.sin(hp * Math.PI * 2) * 2.2 * A;
      } else if (g === "waddle") {
        // 뒤뚱뒤뚱: 무거운 몸을 좌우로 크게 실어 나른다 (곰·소·돼지·수달)
        var wStride = Math.max(56, Math.min(160, this.H * 0.62));
        th = (dist / wStride) * Math.PI * 2; sgn = Math.sin(th);
        lift = Math.max(3.0, Math.min(8.0, this.H * 0.030)) * sgn * sgn * A;
        tilt = 7.4 * sgn * A;
        squash = 1 - 0.030 * Math.cos(th) * Math.cos(th) * A;
      } else if (g === "scurry") {
        // 종종: 짧고 빠른 발놀림 (쥐)
        var cStride = Math.max(24, Math.min(52, this.H * 0.24));
        th = (dist / cStride) * Math.PI * 2; sgn = Math.sin(th);
        lift = Math.max(2.4, Math.min(5.5, this.H * 0.022)) * sgn * sgn * A;
        tilt = 2.0 * sgn * A;
        squash = 1 - 0.026 * Math.cos(th) * Math.cos(th) * A;
      } else if (g === "slither") {
        // 꿈틀꿈틀: 앞뒤 몸을 번갈아 휘는 S자 물결 (뱀)
        var lStride = Math.max(56, Math.min(140, this.H * 0.58));
        th = (dist / lStride) * Math.PI * 2;
        tilt = Math.sin(th) * 5.0 * A;
        skewX = Math.cos(th) * 6.5 * A;
        squash = 1 + Math.sin(th * 2) * 0.022 * A;
      } else if (g === "flap") {
        // 파닥파닥: 날개 박자에 맞춰 둥실 (닭·부엉이·독수리·참새)
        var fStride = Math.max(28, Math.min(72, this.H * 0.30));
        var fq = ((dist / fStride) % 1 + 1) % 1, flH = Math.max(7, Math.min(16, this.H * 0.06));
        lift = (flH * 0.35 + Math.sin(fq * Math.PI) * flH) * A;
        tilt = Math.sin(fq * Math.PI * 2) * 2.8 * A;
        squash = 1 - 0.03 * Math.cos(fq * Math.PI * 2) * A;
      } else if (g === "swim") {
        // 둥실둥실: 물결처럼 천천히 오르내린다 (고래·돌고래)
        var mStride = Math.max(52, Math.min(130, this.H * 0.55));
        th = (dist / mStride) * Math.PI * 2;
        lift = (5 + Math.sin(th) * 5) * sK * A;
        tilt = Math.sin(th) * 4.2 * A;
        squash = 1 + Math.sin(th * 2) * 0.02 * A;
      } else {
        // 사뿐사뿐(걷기): 좌우 발걸음에 맞춰 오르내리고 무게중심을 좌우로 싣는다 (고양이·호랑이·개·말·양·사슴·늑대)
        var bStride = Math.max(46, Math.min(150, this.H * 0.50));
        th = (dist / bStride) * Math.PI * 2; sgn = Math.sin(th);
        var bounce = Math.max(3.6, Math.min(9, this.H * 0.034));
        lift = bounce * (sgn * sgn) * A;
        tilt = 3.4 * sgn * A;
        squash = 1 - 0.028 * Math.cos(th) * Math.cos(th) * A;
      }
      // 정면 그림만 있는 캐릭터: 좌우로 갈 땐 가는 쪽으로 살짝 기울이며 걷는다 (과하게 뒤집거나 찌그러지지 않게)
      if (this.frontOnly && g !== "flap" && g !== "swim" && g !== "slither") {
        var hv = speed ? Math.max(-1, Math.min(1, s.vx / speed)) : 0;
        tilt += hv * 3.0 * A;
        lift *= 1.15;
      }
    } else if (!reduced) { squash = 1 + Math.sin(t / 520) * 0.022; } // 숨쉬기(v20261221b: 더 또렷하고 빠르게 — 가만히 서 있어도 바로 보임)

    // 방향을 돌 때: 납작하게 찌그러뜨리지 않고, 몸을 살짝 들었다(step lift) 내려놓으며 도는 쪽으로 기운다
    var turnRot = 0, turnLift = 0, turnSq = 0;
    if (this.turnAnim) {
      var ta = this.turnAnim, tp = (t - ta.t0) / (ta.dur || 1);
      if (tp >= 1 || tp < 0) this.turnAnim = null;
      else {
        var sk = Math.sin(Math.PI * tp), tg = this.def.gait;
        var liftK = tg === "hop" ? 4.4 : tg === "waddle" ? 1.4 : (tg === "slither" || tg === "swim") ? 0 : 2.6;
        var leanK = tg === "hop" ? 4.6 : tg === "waddle" ? 4.2 : (tg === "slither" || tg === "swim") ? 4.6 : 4.0;
        var sqK   = tg === "hop" ? 0.040 : tg === "waddle" ? 0.026 : (tg === "slither" || tg === "swim") ? 0.010 : 0.024;
        var moveK = s.state === "move" ? Math.max(0.45, A) : 0.35;   // 서서 두리번거릴 땐 기울이기만 살짝
        turnLift = liftK * sK * sk * moveK;
        turnRot = ta.dir * leanK * sk * (s.state === "move" ? 1 : 0.85);
        turnSq = sqK * sk * moveK;      // 세로로만 아주 살짝 (가로 찌그러짐 없음)
      }
    }
    // 착지: 뛰거나 걷다 멈추면 쿵 하고 아주 살짝 눌렀다 펴며 안정을 찾는다
    var landSq = 0;
    if (this._landAt) {
      var lq = (t - this._landAt) / 300;
      if (lq >= 1) this._landAt = 0;
      else if (lq >= 0) landSq = 0.08 * Math.sin(Math.min(1, lq * 3.2) * Math.PI / 2) * Math.exp(-lq * 3.2) * Math.cos(lq * Math.PI * 2.2);
    }
    var sqF = Math.max(0.86, Math.min(1.10, squash - turnSq - landSq));
    var air = Math.max(0, lift + turnLift), rot = tilt + turnRot;
    // v20261221b: 제자리에서도 귀·꼬리가 살랑이는 느낌의 미세한 좌우 기울임(약 7초 주기) + 아주 작은 들숨
    if (s.state === "rest" && !this._gateOn && !reduced) {
      rot += Math.sin(t / 1150) * 1.5;
      air += (Math.sin(t / 520) + 1) * 0.6;
    }
    this.fig.style.transform = "translate3d(0," + (-air).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)" + (Math.abs(skewX) > 0.01 ? " skewX(" + skewX.toFixed(2) + "deg)" : "") + " scale(" + (2 - sqF).toFixed(4) + "," + sqF.toFixed(4) + ")";
    // 그림자는 몸이 뜬 만큼 제자리(땅)에 남아 작아지고 옅어진다
    var shS = Math.max(0.6, 1 - air / 55);
    this.shadowEl.style.transform = "translate3d(0," + air.toFixed(1) + "px,0) rotate(" + (-rot).toFixed(2) + "deg) scale(" + shS.toFixed(3) + ")";
    this.shadowEl.style.opacity = Math.max(0.5, 1 - air / 70).toFixed(2);
    this.ai.style.transform = "translate3d(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px,0)";
    this.fitBubble();
    this.render();

    // 생활 리듬: 5초에 한 번만 본다 (식사 시간·휴식·오늘의 한마디)
    if (t - (this._lifeAt || 0) > 5000) { this._lifeAt = t; this.lifeTick(); }
    // 머리글 아래 경계는 가끔 다시 잰다 (글꼴 불러오기·화면 회전으로 높이가 바뀔 수 있음)
    if (t - (this._topAt || 0) > 2000) { this._topAt = t; this.measureTop(); }

    // 맥락 추론: 1초에 한 번 페이지·시간·머문 시간을 읽어 말을 건다
    if (t - this._thinkAt > 900) { this._thinkAt = t; this.think(); }
  };

  // 스스로 하기: 산책(가까운 곳 위주)·두리번(옆을 거쳐 천천히)·쉬기
  Daepa.prototype.autonomy = function (vw, vh) {
    var s = this.s, r = Math.random(), self = this;
    if (reduced) { s.until = now() + 8000; return; }
    var first = this._firstAuto; this._firstAuto = false;
    /* v20261221b: 페이지에 들어온 뒤 첫 자율 동작은 '이동'이나 '두리번(방향 전환)'으로 바로 보여 준다 */
    if (first) r = Math.random() < 0.55 ? 0.1 : 0.6;
    if (r < 0.5) {
      var reach = Math.max(120, Math.min(vw, vh) * 0.45), ang = Math.random() * Math.PI * 2, dist = reach * (0.4 + Math.random() * 0.6);
      var x = Math.max(8, Math.min(vw - this.W - 8, s.x + Math.cos(ang) * dist));
      var y = Math.max((this._topPad || 68) + 4, Math.min(vh - this.H - 20, s.y + Math.sin(ang) * dist));
      this.go(x, y);
    } else if (r < 0.78) {
      // 두리번: 한쪽을 보고 → 반대쪽 → 다시 앞 (도는 방향은 turn()이 방향 고리 순서대로 정한다)
      var side = Math.random() < 0.5 ? ["front_left", "left"] : ["front_right", "right"];
      var other = side[0] === "front_left" ? "front_right" : "front_left";
      s.want = side[Math.random() < 0.6 ? 0 : 1]; s.until = now() + (first ? 1500 : 2200);
      setTimeout(function () { if (self.s.state === "rest") { self.s.want = other; } }, first ? 650 : 900);
      setTimeout(function () { if (self.s.state === "rest") { self.s.want = "front"; } }, first ? 1250 : 1700);
    } else { s.face = Math.random() < 0.5 ? "think" : "idle"; s.until = now() + 2600;
      setTimeout(function () { if (self.s.state === "rest") self.s.face = null; }, 2400);
    }
  };

  /* ───────────────────────── 맥락 읽기 · 추론 ───────────────────────── */

  function safeStore(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val); return val;
    } catch (e) { return null; }
  }

  Daepa.prototype.readContext = function () {
    var t = now();
    if (this._ctx && t - this._ctxAt < 700) return this._ctx;
    var c = { name: this.def.name, time: new Date(), title: "", path: "", section: "", sectionIndex: -1, scrollPct: 0,
              dwell: 0, visits: 1, hour: 0, weekday: "", atBottom: false, atTop: true };
    try { c.title = (document.title || "").trim(); } catch (e) {}
    try { c.path = location.pathname + location.search; } catch (e) {}
    try { c.hour = c.time.getHours(); c.weekday = WEEKDAYS[c.time.getDay()]; } catch (e) {}
    try {
      var v = parseInt(safeStore("daepa.visits") || "0", 10) || 0;
      if (!this._visited) { this._visited = true; v += 1; safeStore("daepa.visits", String(v)); }
      c.visits = Math.max(1, v);
    } catch (e) {}
    try {
      var vh = this.vh(), vw = this.vw();
      var docH = this.box ? this.box.scrollHeight : (document.documentElement.scrollHeight || document.body.scrollHeight || vh);
      var top = this.box ? this.box.scrollTop : (window.pageYOffset || document.documentElement.scrollTop || 0);
      c.scrollPct = Math.max(0, Math.min(1, top / Math.max(1, docH - vh)));
      c.atBottom = c.scrollPct > 0.96; c.atTop = c.scrollPct < 0.03;
      var prevPct = this._lastScrollPct, prevAt = this._lastScrollAt || 0;
      c.fastScroll = (prevPct != null && t - prevAt < 1200 && Math.abs(c.scrollPct - prevPct) > 0.22);
      this._lastScrollPct = c.scrollPct; this._lastScrollAt = t;
      // 지금 눈에 가장 잘 들어오는 머리글 찾기
      var hs = document.querySelectorAll("h1,h2,h3");
      var best = null, bestDist = 1e9, idx = -1;
      for (var i = 0; i < hs.length; i++) {
        var r = hs[i].getBoundingClientRect();
        var txt = (hs[i].textContent || "").replace(/\s+/g, " ").trim();
        if (!txt) continue;
        if (r.bottom < vh * 0.05 || r.top > vh * 0.65) continue;
        var dist = Math.abs(r.top - vh * 0.22);
        if (dist < bestDist) { bestDist = dist; best = txt; idx = i; }
      }
      if (best) { c.section = best; c.sectionIndex = idx; }
    } catch (e) {}
    if (c.section !== this._secName) { this._secName = c.section; this._secSince = t; }
    c.dwell = Math.round((t - this._secSince) / 1000);
    this._ctx = c; this._ctxAt = t;
    return c;
  };

  function timeWord(h) {
    if (h < 5) return "새벽"; if (h < 12) return "아침"; if (h < 17) return "낮";
    if (h < 22) return "저녁"; return "밤";
  }

  // ───────── 말풍선 대사: 시간대 × 요일 × 행동 × 캐릭터 개성 조합 ─────────
  // {n}=이름 {a}=동물 {g}=등급 {d}=요일 {s}=구역 {v}=방문 횟수
  var BAND_OF = function (h) {
    return h < 5 ? "dawn" : h < 11 ? "morning" : h < 13 ? "noon" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night";
  };

  var LINES = {
    dawn: [
      { t: "아직 안 자고 있었어? 나도 같이 깨어 있을게.", c: "밤" },
      { t: "새벽이네. 조용해서 좋다.", c: "밤" },
      { t: "{d}요일 새벽이야. 무리하지 마.", c: "밤" },
      { t: "이 시간까지 깨어 있으면 몸이 힘들어. 곧 자자.", c: "쉼" },
      { t: "새벽엔 물 한 잔이 좋아.", c: "물" },
      { t: "창밖이 조용해. 나만 깨어 있는 기분이야.", c: "다정" },
      { t: "잠이 안 와? 내가 옆에 있어 줄게.", c: "다정" },
      { t: "새벽엔 생각이 많아지더라. 다 내려놓자.", c: "쉼" },
      { t: "{d}요일은 금방 가. 조금만 버텨.", c: "응원" },
      { t: "해가 곧 뜰 거야. 조금만 기다리자.", c: "응원" },
      { t: "나 {a}라서 밤눈이 밝아. 너는 어때?", c: "웃음" },
      { t: "이렇게 늦게 만나면 반가운 거 알아?", c: "웃음" }
    ],
    morning: [
      { t: "좋은 아침이야. 오늘도 천천히 시작해 보자.", c: "아침" },
      { t: "좋은 아침이야! {d}요일도 천천히 가자.", c: "아침" },
      { t: "{d}요일 아침이야. 물부터 한 잔 어때?", c: "물" },
      { t: "아침엔 기지개가 최고야.", c: "스트레칭" },
      { t: "오늘 하루도 잘 부탁해.", c: "아침" },
      { t: "일어났어? 나는 벌써 기다리고 있었어.", c: "아침" },
      { t: "아침밥은 꼭 챙겨 먹어.", c: "점심" },
      { t: "{d}요일 시작! 오늘도 잘할 거야.", c: "응원" },
      { t: "아침 햇살 좋다. 잠깐 창밖 봐.", c: "아침" },
      { t: "오늘은 어떤 하루가 될까?", c: "처음" },
      { t: "아침에 세운 계획은 오래가더라.", c: "응원" },
      { t: "스트레칭하고 시작하면 한결 가벼워.", c: "스트레칭" },
      { t: "나 {a}야. 아침 인사는 꼭 하고 싶었어.", c: "웃음" }
    ],
    noon: [
      { t: "점심시간이야. 맛있는 거 챙겨 먹어.", c: "점심" },
      { t: "벌써 점심이네. 밥 먹었어?", c: "점심" },
      { t: "{d}요일 점심. 잠깐 숨 고르자.", c: "쉼" },
      { t: "밥 먹고 10분만 걸어 봐.", c: "스트레칭" },
      { t: "점심 먹으면서 잠깐 쉬어.", c: "쉼" },
      { t: "오전에 잘했어. 오후도 천천히.", c: "응원" },
      { t: "물 마실 시간이야.", c: "물" },
      { t: "점심엔 머리 좀 식히자.", c: "쉼" },
      { t: "{d}요일 반 넘었어. 조금만 더 가자.", c: "응원" },
      { t: "오늘 점심은 뭐 먹을 거야?", c: "점심" }
    ],
    afternoon: [
      { t: "오후에도 힘내. 조금만 더 가면 돼.", c: "오후" },
      { t: "{d}요일 오후야. 잘 지내고 있어?", c: "오후" },
      { t: "오후엔 나른하지. 잠깐 기지개!", c: "스트레칭" },
      { t: "여기까지 온 것만으로 잘하고 있어.", c: "칭찬" },
      { t: "물 한 모금 마셔.", c: "물" },
      { t: "오후엔 눈도 좀 쉬게 해 줘.", c: "쉼" },
      { t: "지금 잘하고 있어. 힘내.", c: "응원" },
      { t: "일이 안 풀려도 괜찮아. 나는 여기 있어.", c: "다정" },
      { t: "오후 두 시는 제일 졸린 시간이래.", c: "쉼" },
      { t: "{d}요일 오후치고 기분 좋아 보여.", c: "웃음" },
      { t: "잠깐 서서 두 어깨 돌려 봐.", c: "스트레칭" }
    ],
    evening: [
      { t: "좋은 저녁이야. 오늘 하루 어땠어?", c: "저녁" },
      { t: "{d}요일 저녁이네. 오늘도 수고했어.", c: "저녁" },
      { t: "저녁엔 천천히 쉬어.", c: "쉼" },
      { t: "오늘 잘 견뎠어. 정말 대단해.", c: "칭찬" },
      { t: "저녁 식사는 챙겨 먹었어?", c: "점심" },
      { t: "어두워졌다. 나는 밤이 편해.", c: "밤" },
      { t: "하루 마무리 한번 해 볼까?", c: "쉼" },
      { t: "오늘 하나라도 좋았던 일 있어?", c: "공감" },
      { t: "저녁에 따뜻한 물 한 잔.", c: "물" },
      { t: "{d}요일도 다 지나갔어. 고생했어.", c: "응원" }
    ],
    night: [
      { t: "늦은 밤이네. 오늘도 수고했어.", c: "밤" },
      { t: "오늘 하루 괜찮았어? 다 적어 두고 자자.", c: "쉼" },
      { t: "{d}요일 밤이야. 잘 자.", c: "밤" },
      { t: "이제 그만 쉬어. 자는 게 제일 좋은 약이야.", c: "쉼" },
      { t: "내일 걱정은 내일 해.", c: "쉼" },
      { t: "오늘 잘 버텼어. 정말 좋아.", c: "칭찬" },
      { t: "자는 동안에도 난 여기 있을게.", c: "다정" },
      { t: "밤엔 물 말고 자는 데 집중하자.", c: "웃음" },
      { t: "{d}요일 밤. 하루 잘 마무리했어.", c: "응원" },
      { t: "나 {a}는 밤이 되면 나른해져.", c: "웃음" }
    ],
    revisit: [
      { t: "또 만났네. 기다리고 있었어.", c: "재방문" },
      { t: "또 만났네! {v}번째야.", c: "재방문" },
      { t: "또 봤네. 반가워.", c: "재방문" },
      { t: "{v}번이나 와 줬어. 고마워.", c: "재방문" },
      { t: "와, 또 왔구나. 기다렸어.", c: "재방문" },
      { t: "자꾸 오니까 좋아졌어.", c: "웃음" },
      { t: "우리 꽤 많이 만났더라? {v}번째야.", c: "재방문" },
      { t: "또 보네. 들어와.", c: "다정" },
      { t: "{d}요일에도 와 줬네.", c: "재방문" },
      { t: "익숙해질 만하니까 또 왔네.", c: "웃음" },
      { t: "이번에도 천천히 들러 봐.", c: "재방문" }
    ],
    first: [
      { t: "처음 봤는데 반가워. 천천히 둘러봐.", c: "처음" },
      { t: "어서 와. 나는 {n}야.", c: "인사" },
      { t: "처음이지? 편하게 맴돌아도 돼.", c: "처음" },
      { t: "우리 처음 만났네. 잘 부탁해.", c: "처음" },
      { t: "여기 처음 오면 천천히 보는 게 좋아.", c: "구역" },
      { t: "{d}요일에 만나서 좋네.", c: "처음" },
      { t: "나 {a}야. 어때, 귀엽지?", c: "웃음" },
      { t: "필요한 거 있으면 두 번 눌러 불러 줘.", c: "도움" }
    ],
    section: [
      { t: "여기 재미있는 게 많아. 천천히 봐.", c: "구역" },
      { t: "「{s}」 쪽에 왔네. 뭐가 궁금해?", c: "구역" },
      { t: "여긴 「{s}」이야. 천천히 봐.", c: "구역" },
      { t: "「{s}」을 보고 있구나.", c: "구역" },
      { t: "「{s}」은 여기서 봐야 진짜야.", c: "구역" },
      { t: "「{s}」 쪽으로 왔구나. 좋아.", c: "구역" },
      { t: "이 부분이 궁금했어? 「{s}」야.", c: "구역" },
      { t: "「{s}」 보는 눈이 좋네.", c: "칭찬" },
      { t: "여기까지 왔으면 「{s}」은 꼭 봐.", c: "구역" }
    ],
    dwell: [
      { t: "여기 한참 있네. 하나도 읽었어?", c: "쉼" },
      { t: "천천히 보는 편이구나. 좋아.", c: "칭찬" },
      { t: "오래 보고 있으면 궁금한 거 생길 거야.", c: "공감" },
      { t: "초조해하지 마. 다 볼 시간 있어.", c: "쉼" },
      { t: "여기 머무는 게 마음에 들었나 봐.", c: "웃음" },
      { t: "같이 읽는 기분이야.", c: "다정" },
      { t: "이 부분은 여러 번 봐도 좋아.", c: "쉼" },
      { t: "물 한 모금 하고 다시 보자.", c: "물" }
    ],
    bottom: [
      { t: "끝까지 다 봤네. 대단해.", c: "바닥" },
      { t: "여기까지 오는 사람 드물어.", c: "칭찬" },
      { t: "바닥까지 내려왔네. 잘 봤어.", c: "바닥" },
      { t: "궁금한 거 있으면 두 번 눌러서 물어봐.", c: "도움" },
      { t: "끝에 제일 중요한 게 있었지?", c: "공감" },
      { t: "다 봤으면 천천히 올라가자.", c: "쉼" },
      { t: "끝까지 본 너, 멋져.", c: "칭찬" },
      { t: "이제 위로 올라가 볼까?", c: "맨위" }
    ],
    top: [
      { t: "처음으로 돌아왔네.", c: "맨위" },
      { t: "다시 맨 위야. 한 번 더 볼까?", c: "맨위" },
      { t: "위로 올라오니까 좋지?", c: "웃음" },
      { t: "처음부터 다시 보는 편이구나.", c: "칭찬" },
      { t: "여기서부터 다시 훑어볼까?", c: "구역" },
      { t: "맨 위는 늘 반가워.", c: "맨위" }
    ],
    fast: [
      { t: "빨리 내려가는구나. 그렇게 급해?", c: "웃음" },
      { t: "훑어보는 중이지? 필요한 것만 봐.", c: "구역" },
      { t: "속도가 빠르네. 나도 따라가기 벅차.", c: "웃음" },
      { t: "휙휙 지나가는데, 괜찮아?", c: "쉼" },
      { t: "그렇게 빨리 넘기면 못 볼 수도 있어.", c: "구역" },
      { t: "찾는 거 있어? 말해 주면 찾아 줄게.", c: "도움" },
      { t: "스크롤이 빨라. 천천히 봐도 돼.", c: "쉼" },
      { t: "빨리 가도 나는 따라갈게.", c: "응원" }
    ],
    tapfew: [
      { t: "간지러워. 또 눌렀지?", c: "터치" },
      { t: "왜 자꾸 눌러? 간지러워.", c: "터치" },
      { t: "또 눌렀지? 이번엔 봐 줬어.", c: "터치" },
      { t: "만지는 거 좋아?", c: "웃음" },
      { t: "세 번은 넘었어. 히히.", c: "웃음" },
      { t: "놀아 주는 거지? 좋아.", c: "터치" },
      { t: "그렇게 콕콕 찌르면 숨겨진 게 나올지도.", c: "웃음" }
    ],
    tapmany: [
      { t: "야, 그만! 나 녹아 버려.", c: "터치" },
      { t: "계속 누르면 나 화낼 거야. 히히.", c: "터치" },
      { t: "이렇게 많이 누른 사람 처음이야.", c: "웃음" },
      { t: "장난 좋아하네. 나도 좋아.", c: "웃음" },
      { t: "손가락 아프지 않아?", c: "쉼" }
    ],
    self: [
      { t: "나는 {n}. {g} {a}야.", c: "인사" },
      { t: "{a}라서 {g} 망토가 잘 어울려.", c: "웃음" },
      { t: "나 {a}라서 {d}요일에도 잘 다녀.", c: "웃음" },
      { t: "오늘 나 어때? 내 망토 새로 봤어?", c: "웃음" },
      { t: "{g} {a}인 나도 널 도울 수 있어.", c: "응원" },
      { t: "나는 네 곁에 있으려고 여기 있어.", c: "다정" },
      { t: "{n}이야, 잊지 마.", c: "인사" },
      { t: "발바닥은 비밀인데, 보고 싶으면 말해.", c: "발바닥" }
    ],
    cheer: [
      { t: "잘하고 있어. 조금만 더 힘내.", c: "응원" },
      { t: "와, 정말 멋졌어.", c: "칭찬" },
      { t: "너는 충분히 잘하고 있어.", c: "격려" },
      { t: "오늘 하나만 해도 성공이야.", c: "응원" },
      { t: "힘들면 쉬어도 돼. 나는 기다릴게.", c: "쉼" },
      { t: "너의 편은 내가 할게.", c: "다정" },
      { t: "조금 느려도 괜찮아.", c: "응원" },
      { t: "잘 버티고 있어. 대견해.", c: "칭찬" },
      { t: "안 되는 날도 있는 거지. 괜찮아.", c: "쉼" },
      { t: "너 잘하는 거 나는 다 알고 있어.", c: "칭찬" },
      { t: "오늘도 최선을 다했네.", c: "칭찬" }
    ],
    care: [
      { t: "물 한 모금 마실 시간이야.", c: "물" },
      { t: "고개 돌려서 목도 좀 풀어.", c: "스트레칭" },
      { t: "잠깐 눈 감고 10초 쉬자.", c: "쉼" },
      { t: "일어나서 기지개 한번 켜.", c: "스트레칭" },
      { t: "잠깐 일어나서 기지개 한번 켜 볼까?", c: "스트레칭" },
      { t: "조금 쉬어 가자. 숨 한번 크게 쉬고.", c: "쉼" },
      { t: "앉아만 있으면 허리 나빠져.", c: "스트레칭" },
      { t: "배고프지 않아? 뭐라도 먹어.", c: "점심" },
      { t: "숨 한번 크게 쉬어 봐.", c: "쉼" },
      { t: "몸이 먼저야. 일은 그다음.", c: "쉼" },
      { t: "따뜻한 물 한 잔 어때.", c: "물" }
    ],
    chat: [
      { t: "응, 듣고 있어. 편하게 말해.", c: "들어" },
      { t: "오늘 기분은 어때?", c: "공감" },
      { t: "지금 뭐 하고 있었어?", c: "들어" },
      { t: "나랑 잠깐 얘기할래?", c: "들어" },
      { t: "심심하면 나 불러.", c: "들어" },
      { t: "{d}요일이라 그런지 나른해.", c: "오후" },
      { t: "오늘 날씨는 어때?", c: "공감" },
      { t: "요즘 어떤 거에 빠져 있어?", c: "공감" },
      { t: "고민 있으면 말해. 들어 줄게.", c: "들어" },
      { t: "이야기해 줘서 고마워.", c: "공감" },
      { t: "우리 오래 보는 것 같아. 좋다.", c: "다정" },
      { t: "다 잘될 거야. 내가 보장해.", c: "응원" },
      { t: "그렇구나. 더 알려 줘.", c: "공감" }
    ],
    quiet: [
      { t: "오늘도 네 옆에 있을게.", c: "다정" },
      { t: "히히, 같이 있으니 좋다.", c: "웃음" },
      { t: "조용하네. 이런 날도 좋아.", c: "다정" },
      { t: "아무것도 안 해도 괜찮아.", c: "쉼" },
      { t: "같이 있으면 조용해도 좋아.", c: "다정" },
      { t: "잠깐 멍때리는 것도 필요해.", c: "쉼" },
      { t: "나 여기 있다는 것만 알아 줘.", c: "다정" },
      { t: "숨소리 들리는 것 같아.", c: "웃음" }
    ]
  };

  function fillLine(tpl, c, def) {
    var gait = def.gait === "hop" ? "깡충깡충" : def.gait === "waddle" ? "뒤뚱뒤뚱" : def.gait === "scurry" ? "종종" :
               def.gait === "slither" ? "꿈틀꿈틀" : def.gait === "flap" ? "파닥파닥" : def.gait === "swim" ? "둥실둥실" : "사뿐사뿐";
    var out = String(tpl);
    var map = {
      "{n}": def.name || "", "{a}": def.animal || "", "{g}": def.grade || "",
      "{d}": (c.weekday || ""), "{s}": (c.section || "").slice(0, 14), "{v}": String(c.visits || 1),
      "{walk}": gait
    };
    for (var k in map) out = out.split(k).join(map[k]);
    return out.replace(/\{d\}요일/g, c.weekday + "요일").replace(/\s+/g, " ").trim();
  }

  // 같은 말 반복을 막고, 상황에 맞는 문장을 고른다.
  Daepa.prototype.pickLine = function (pool, c) {
    if (!pool || !pool.length) return null;
    var said = this._said || (this._said = []);
    for (var i = 0; i < 10; i++) {
      var item = pool[Math.floor(Math.random() * pool.length)];
      var text = fillLine(item.t, c, this.def);
      if (said.indexOf(text) < 0 && text.length <= 42) {
        said.push(text); if (said.length > 14) said.shift();
        return { text: text, clip: item.c || null };
      }
    }
    var it = pool[Math.floor(Math.random() * pool.length)];
    return { text: fillLine(it.t, c, this.def), clip: it.c || null };
  };

  // 상황을 하나 골라 말을 만든다. (행동 우선, 없으면 시간대·잡담)
  Daepa.prototype.composeThought = function (c, t) {
    var sec = (c.section && c.section.replace(/\s+/g, "") !== this.def.name) ? c.section : "";
    var band = BAND_OF(c.hour);

    // 1) 구역이 막 바뀜
    if (sec && sec !== this._secHinted && c.dwell >= 1 && c.dwell <= 4) {
      this._secHinted = sec;
      return this.pickLine(LINES.section, c);
    }
    // 2) 같은 구역에 오래 머묾
    if (sec && c.dwell >= 14 && this._dwellHinted !== sec) {
      this._dwellHinted = sec;
      return this.pickLine(LINES.dwell, c);
    }
    // 3) 빠른 스크롤
    if (c.fastScroll) { c.fastScroll = false; if (Math.random() < 0.8) return this.pickLine(LINES.fast, c); }
    // 4) 끝까지 내려옴 / 맨 위 복귀
    if (c.atBottom && !this._bottomHinted) { this._bottomHinted = true; return this.pickLine(LINES.bottom, c); }
    if (c.atTop && this._wasScrolled && !this._topBackHinted) { this._topBackHinted = true; return this.pickLine(LINES.top, c); }
    this._wasScrolled = this._wasScrolled || c.scrollPct > 0.25;
    // 5) 연속 터치
    var taps = this._taps || 0;
    if (taps >= 6) { this._taps = 0; return this.pickLine(LINES.tapmany, c); }
    if (taps >= 3) { this._taps = 0; return this.pickLine(LINES.tapfew, c); }
    // 6) 재방문 / 첫 방문
    if (c.visits > 1 && !this._visitSaid) { this._visitSaid = true; if (Math.random() < 0.7) return this.pickLine(LINES.revisit, c); }
    if (c.visits <= 1 && !this._firstSaid) { this._firstSaid = true; return this.pickLine(LINES.first, c); }
    // 7) 시간대 인사 (한 번) — 인사말은 시간대에 맞게
    if (!this._timeSaid) {
      this._timeSaid = true;
      var greet = { dawn: "밤", morning: "아침", noon: "점심", afternoon: "오후", evening: "저녁", night: "밤" }[band];
      var g = this.pickLine(LINES[band], c);
      if (g) { if (!g.clip) g.clip = greet; return g; }
    }
    // 8) 그 밖엔 시간대·개성·응원·돌봄·잡담을 섞어서 (가끔 오늘의 한마디)
    if (t - (this._quoteAt || 0) > 8 * 60 * 1000 && Math.random() < 0.1) return { text: "오늘의 한마디 · " + quoteOf(c.time), clip: "다정" };
    var r = Math.random();
    var pool = r < 0.30 ? LINES[band] : r < 0.42 ? LINES.self : r < 0.58 ? LINES.cheer :
               r < 0.72 ? LINES.care : r < 0.90 ? LINES.chat : LINES.quiet;
    return this.pickLine(pool, c);
  };

  Daepa.prototype.think = function () {
    if (document.hidden) return;
    var s = this.s, t = now();
    var c = this.readContext();
    // 질문 기다리는 중·방금 만진 직후·말하는 중에는 혼자 말하지 않는다
    if (s.state === "listen") { this.stopSolo(); return; }
    // 앉아서 쉬는 중(sit)과 밥 먹는 중에는 말을 걸지 않는다 (졸음 말풍선·zZ가 다른 말에 덮이지 않게)
    if (s.state === "sit" || t < (this._eatUntil || 0)) { this.stopSolo(); return; }
    var bubbleOn = this.bubbleKind !== null && t < this.bubbleUntil;
    var sinceInteract = t - s.lastInteract;
    if (bubbleOn && this.bubbleKind === "user") { this.stopSolo(); return; }
    if (sinceInteract < 900) return;

    // 사용자가 아무 조작 없이 오래 쉬고 있을 때만 혼자 노래 (25초 이상)
    if (!bubbleOn && sinceInteract >= T.idleSolo && s.state === "rest") {
      this.soloTick(c);
      return;
    }
    if (sinceInteract < T.idleThink) return;   // 방금 만진 뒤 자잘한 말 금지

    // 새 말을 낼 수 있는 시점인지: 말풍선이 꺼져 있고, 지난 자동 말 이후 최소 1초
    if (bubbleOn) return;
    if (t - this.lastAutoSay < T.bubbleGap) return;

    // 외부 추론(brain)이 있으면 먼저 묻는다
    var out = null;
    try {
      var brain = window.DaepaAI && window.DaepaAI.brain;
      if (typeof brain === "function") out = brain(c, this.def.id);
    } catch (e) {}
    if (out && out.text) { if (out.action === "wander") this.autonomy(this.vw(), this.vh()); this.say(String(out.text).slice(0, 60), 3200, "auto"); return; }

    var say = this.composeThought(c, t);
    if (say && say.text) this.say(say.text, 3200, "auto");
  };

  var SOLO_LINES = ["♫ 흥얼흥얼~", "♪ 라라라 ♪", "♪ 오늘도 좋은 하루야 ♫", "♪ ♫ 음~ 흥~"];

  Daepa.prototype.soloTick = function (c) {
    var self = this;
    if (this.solo) return;
    this.solo = true; this._soloIdx = Math.floor(Math.random() * SOLO_LINES.length);
    var sing = function () {
      if (!self.solo) return;
      if (self.s.state === "listen" || self.s.state === "sit" || self.bubbleKind === "user") { self.stopSolo(); return; }
      if (now() - self.s.lastInteract < T.idleSolo) { self.stopSolo(); return; }
      var line = SOLO_LINES[self._soloIdx % SOLO_LINES.length]; self._soloIdx++;
      self.say(line, 2200, "solo");
      self._soloT = setTimeout(sing, 2700);
    };
    sing();
  };

  Daepa.prototype.remove = function () {
    this.dead = true; this.stopListen(); this.stopSolo(); clearTimeout(this._bt); clearTimeout(this._autoT);
    var self = this; ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.removeEventListener(ev, self._any); });
    window.removeEventListener("resize", this._resize);
    document.removeEventListener("visibilitychange", this._vis);
    this.host.remove();
  };

  window.DaepaAI = { spawn: spawn, registry: registry, base: BASE, timers: T, texts: VOICE_TEXT, greetTexts: GREET_TEXT };

  // 한 줄 붙이기: data-id가 있으면 바로 등장
  if (script && script.getAttribute("data-id")) {
    var go = function () {
      spawn({ id: script.getAttribute("data-id"), size: +script.getAttribute("data-size") || 120 })
        .catch(function (e) { if (window.console) console.warn("[대파 AI]", e.message); });
    };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }
})();
