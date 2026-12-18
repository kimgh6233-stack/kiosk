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
 *    방향을 바꿀 때는 중간 45도 각도를 거쳐 한 칸씩 돌고, 몸을 살짝 웅크렸다 펴는
 *    220ms 회전 동작(정점 110ms)을 쓴다.
 *    그림은 언제나 한 장만(opacity 1) 보여 준다. 두 장을 겹쳐 투명하게 넘기는
 *    크로스페이드는 쓰지 않는다(겹치면 눈·귀·망토가 두 겹으로 보인다).
 *    그림 교체는 몸이 가장 좁아진 순간(110ms)에 한 번에 한다.
 *  - 두 번 누르면 그 자리에 서서 듣는다. 3초 동안 말이 없으면 천천히 말하라고 한다.
 *  - 1분 이상 아무 터치가 없으면 아래로 내려가 웃으며 발바닥을 보여 준다. 다시 만지면 바로 멈춘다.
 *  - 말풍선은 한 번에 하나만 띄운다. 새 말이 나오면 이전 말풍선과 타이머는 즉시 취소하고 바꾼다.
 *    듣기(질문 대기) 중이거나 사용자가 방금 만진 뒤에는 엉뚱한 혼잣말을 하지 않는다.
 *    혼자 노래 부르기는 아무 조작 없이 한참(25초 이상) 쉬고 있을 때만 하고, 만지면 바로 멈춘다.
 *  - 지금 보고 있는 페이지(제목·머리글·스크롤 위치·머문 시간·시간대·재방문)를 읽어
 *    상황에 맞는 말을 건다. 외부 LLM은 DaepaAI.brain 으로 끼울 수 있다.
 *  - 고유번호는 캐릭터 어디에도 표시하지 않고, 보여 달라고 해도 보여 주지 않는다.
 *    번호는 서버 통제실에서만 기억하고 관리한다.
 *  - 목소리는 17살 목소리 파일만 쓴다. 없으면 말풍선만 보여 주고 기기 기계음 TTS는 쓰지 않는다.
 */
(function () {
  "use strict";
  if (window.DaepaAI) return;

  var T = { doubleTap: 380, silence: 3000, listenMax: 12000, idleBottom: 60000,
            turnDur: 220, bubbleGap: 1000, idleThink: 1200, idleSolo: 25000 };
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
    ".fig{position:relative;width:100%;height:100%;transform-origin:50% 100%;will-change:transform}" +
    ".shadow{position:absolute;left:22%;right:22%;bottom:-4px;height:10px;border-radius:50%;background:rgba(20,30,25,.18);filter:blur(2px);transition:transform .2s ease-out,opacity .2s ease-out}" +
    "img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;pointer-events:none;-webkit-user-drag:none;opacity:1}" +
    ".bubble{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);opacity:0;pointer-events:none;" +
    "background:#FFFDF8;color:#22302A;font:600 13px/1.45 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;" +
    "padding:7px 12px;border-radius:14px;white-space:nowrap;max-width:68vw;overflow:hidden;text-overflow:ellipsis;" +
    "box-shadow:0 4px 14px rgba(20,30,25,.14);transition:opacity .2s ease-out,transform .2s ease-out;word-break:keep-all}" +
    ".bubble:after{content:'';position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:#FFFDF8}" +
    ".bubble.on{opacity:1;transform:translate(-50%,0)}" +
    // 뱀 모양: 1분 무터치 때 꼬리(아랫몸)만 흔든다. 윗몸은 그대로.
    "img.tail{display:none;transform-origin:50% 64%;-webkit-mask-image:linear-gradient(to bottom,transparent 58%,#000 64%);mask-image:linear-gradient(to bottom,transparent 58%,#000 64%)}" +
    ".ai.wag img.tail{display:block;animation:wag 2.6s ease-in-out infinite}" +
    ".ai.wag img.body{-webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 68%);mask-image:linear-gradient(to bottom,#000 62%,transparent 68%)}" +
    "@keyframes wag{0%,58%,100%{transform:skewX(0)}10%{transform:skewX(8deg)}22%{transform:skewX(-8deg)}34%{transform:skewX(6deg)}46%{transform:skewX(-4deg)}}" +
    "@media (prefers-reduced-motion:reduce){.ai.wag img.tail{animation:none}}" +
    ".ring{position:absolute;left:50%;bottom:-2px;width:64%;height:14px;transform:translateX(-50%);border-radius:50%;" +
    "border:2px solid #D9775B;opacity:0;transition:opacity .2s ease-out}" +
    ".ai.listen .ring{opacity:.9;animation:ring 1.4s ease-out infinite}" +
    "@keyframes ring{0%{transform:translateX(-50%) scale(.8);opacity:.9}100%{transform:translateX(-50%) scale(1.25);opacity:0}}";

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
    var img = el("img", "body"); img.alt = ""; img.draggable = false; img.decoding = "async";
    var tail = el("img", "tail"); tail.alt = ""; tail.draggable = false; tail.decoding = "async";
    var bubble = el("div", "bubble");
    fig.appendChild(shadow); fig.appendChild(ring); fig.appendChild(tail); fig.appendChild(img);
    ai.appendChild(fig); ai.appendChild(bubble); root.appendChild(ai);
    (this.box || document.body).appendChild(host);
    this.host = host; this.ai = ai; this.fig = fig; this.img = img; this.tail = tail; this.bubble = bubble; this.shadowEl = shadow;
    this._swap = null;   // 그림 교체 예약 { src, tf, at }

    // 그림 미리 받기 (등록부 updated 값을 붙여 그림을 새로 받게 한다)
    this.cache = {};
    this.ver = "?v=" + String((reg && reg.updated) || "");
    Object.keys(def.sprites).forEach(function (k) {
      var im = new Image(); im.src = BASE + def.dir + def.sprites[k] + self.ver; self.cache[k] = im.src;
    });

    var vw = this.vw(), vh = this.vh();
    this.s = {
      x: opt.x != null ? opt.x : vw - this.W - 24, y: opt.y != null ? opt.y : vh - this.H - 40,
      tx: null, ty: null, state: "rest", facing: "front", face: null, flip: false,
      until: now() + 1500, last: now(), idleDone: false, phase: 0,
      vx: 0, vy: 0, want: "front", turnAt: 0, hold: 0,
      lastInteract: now()
    };
    this.voiceEl = null;
    this.turnAnim = null; this._turnDir = 0; this._turnHold = 0;
    this.bubbleKind = null; this.bubbleUntil = 0; this.lastAutoSay = 0; this.lastBubbleEnd = 0;
    this._autoT = null; this._soloT = null; this.solo = false; this._soloIdx = 0;
    this._thinkAt = 0; this._ctx = null; this._ctxAt = 0; this._secName = null; this._secSince = 0;
    this._said = []; this._taps = 0; this._tapAt = 0; this._lastScrollPct = null; this._lastScrollAt = 0;
    this._dwellHinted = ""; this._bottomHinted = false; this._topBackHinted = false; this._greeted = false;
    this._wasScrolled = false;

    // 터치: 이 대파 AI를 누르면 한 번/두 번 판단, 화면 아무 곳 터치는 1분 타이머 초기화 + 혼잣말 중단
    var lastTap = 0, tapTimer = 0;
    ai.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); self.touched();
      var t = now();
      if (t - lastTap < T.doubleTap) { clearTimeout(tapTimer); lastTap = 0; self.listen(); }
      else { lastTap = t; tapTimer = setTimeout(function () { self.greet(); }, T.doubleTap); }
    });
    ai.addEventListener("dblclick", function (e) { e.preventDefault(); });
    this._any = function () { self.touched(); };
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, self._any, { passive: true }); });
    this._resize = function () { self.clamp(); };
    window.addEventListener("resize", this._resize);
    this._vis = function () { if (document.hidden) self.stopSolo(); };
    document.addEventListener("visibilitychange", this._vis);

    this.render();
    var tick = function () { if (!self.dead) { self.step(); requestAnimationFrame(tick); } };
    requestAnimationFrame(tick);
    setTimeout(function () { self.say("안녕! 나는 " + def.name + (def.josa || "야"), 2600, "auto"); }, 700);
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

    // 예약된 교체가 있으면: 몸이 가장 좁아진 순간(110ms)까지 기다렸다가 한 번에 바꾼다.
    // 기다리는 동안 방향이 또 바뀌면 예약 시각은 그대로 두고 바꿀 그림만 최신 것으로 갱신한다.
    if (this._swap) {
      this._swap.src = src; this._swap.tf = tf;
      if (now() < this._swap.at) return;
      this.paint(src, tf); this._swap = null;
    }

    var prevSrc = this.img.getAttribute("src"), prevTf = this.img.style.transform || "";
    if (prevSrc !== src || prevTf !== tf) {
      // 방향이 바뀐 순간이면 짧게 몸을 돌리는 동작을 걸고, 그 정점에서 그림을 바꾼다 (표정 변화에는 쓰지 않는다)
      var dir = 0;
      if (!s.face && prevSrc) {
        dir = this._turnDir;
        if (!dir && flip !== this._prevFlip) dir = flip ? -1 : 1;   // 4방향 캐릭터: 좌우 반전이 바뀐 순간
      }
      if (dir && !reduced) {
        this._swap = { src: src, tf: tf, at: now() + Math.round(T.turnDur / 2) };
        this.turnAnim = { t0: now(), dur: T.turnDur, dir: dir };
      } else {
        this.paint(src, tf);
      }
      if (!s.face) { this._prevFlip = flip; this._turnDir = 0; }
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
  Daepa.prototype.say = function (text, ms, kind) {
    if (!text) return;
    kind = kind || "user";
    if (kind !== "user" && this.s.state === "listen") return;   // 질문 기다리는 중에는 혼잣말 금지
    clearTimeout(this._bt); this._bt = null;
    var b = this.bubble; b.textContent = text; b.style.marginLeft = "0px"; b.classList.add("on");
    this.fitBubble();
    this.bubbleKind = kind; this.bubbleUntil = now() + (ms || 2600);
    if (kind !== "user") this.lastAutoSay = now();
    var self = this;
    this._bt = setTimeout(function () {
      b.classList.remove("on"); self.bubbleKind = null; self.lastBubbleEnd = now(); self._bt = null;
    }, ms || 2600);
  };

  // 목소리: 그 캐릭터 파일이 있으면 그것을, 없으면 공용 17살 파일을 쓴다. 둘 다 없으면 조용히 넘어간다(기계음 TTS 금지).
  Daepa.prototype.voice = function (clip) {
    try {
      if (this.voiceEl) { try { this.voiceEl.pause(); } catch (e1) {} this.voiceEl = null; }
      var self = this, v = this.ver || "";
      var own = BASE + "voice/" + this.def.voice + "-" + clip + "-17살.mp3" + v;
      var common = BASE + "voice/공용-" + clip + "-17살.mp3" + v;
      var first = true;
      var play = function (url) {
        var a = new Audio(url);
        a.addEventListener("error", function () {
          if (first && url !== common) { first = false; play(common); }
        });
        self.voiceEl = a;
        var p = a.play(); if (p && p.catch) p.catch(function () {});
      };
      play(own);
    } catch (e) {}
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
    this.s.lastInteract = now();
    this.s.face = "happy"; this.s.tx = null; this.s.vx = this.s.vy = 0; this.s.state = "rest"; this.s.until = now() + 1600;
    this.say("안녕! 나는 " + this.def.name + (this.def.josa || "야"), 2400, "user"); this.voice("인사");
    var f = this.fig; if (!reduced) { f.animate && f.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)" }, { transform: "translateY(0)" }], { duration: 240, easing: "ease-out" }); }
    var self = this; setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1600);
    this.render();
  };

  // 두 번 누르기: 그 자리에 서서 듣는다
  Daepa.prototype.listen = function () {
    var self = this, s = this.s;
    s.lastInteract = now();
    s.state = "listen"; s.tx = s.ty = null; s.vx = s.vy = 0; s.facing = s.want = "front"; s.face = "listen";
    this.ai.classList.remove("sole", "wag"); this.render();
    this.say("네! 듣고 있어요", 3000, "user"); this.voice("네");
    clearTimeout(this._silence); clearTimeout(this._lmax);
    var heard = false;
    this._silence = setTimeout(function () {
      if (s.state === "listen" && !heard) { self.say("괜찮아요, 천천히 말씀하세요", 3000, "user"); self.voice("못들음"); }
    }, T.silence);
    this._lmax = setTimeout(function () { self.stopListen(); }, T.listenMax);
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        var r = new SR(); this.recog = r; r.lang = "ko-KR"; r.interimResults = false; r.maxAlternatives = 1;
        r.onresult = function (e) {
          heard = true; var t = (e.results[0][0].transcript || "").trim(); if (!t) return;
          window.dispatchEvent(new CustomEvent("daepa:heard", { detail: { id: self.def.id, name: self.def.name, text: t } }));
          // 고유번호는 보여 주지 않는다 (서버 통제실에서만 관리)
          if (/번호|고유|아이디|ID/i.test(t)) { self.say("고유번호는 서버 통제실에서만 관리해요", 3200, "user"); setTimeout(function () { self.stopListen(); }, 1800); return; }
          if (/발바닥/.test(t)) { self.showSole(); return; }
          if (/도와|도움/.test(t)) { self.say("뭐든 말해 주세요", 3000, "user"); self.voice("도움"); }
          else self.answerFromPage(t);
          setTimeout(function () { self.stopListen(); }, 1800);
        };
        r.onerror = function () {}; r.start();
      } catch (e) {}
    }
  };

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
    if (hit) {
      try { hit.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); } catch (e) {}
      this.say("‘" + hitText.slice(0, 16) + "’ 쪽으로 왔어요", 3000, "user");
      this.s.face = "happy";
      var self = this; setTimeout(function () { if (self.s.state !== "listen" && self.s.face === "happy") { self.s.face = null; self.render(); } }, 1800);
    } else {
      this.say("“" + t.slice(0, 18) + "” 알겠어요", 3200, "user");
    }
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
    else { this.say("방긋! 발바닥 보여 줄게", 3000, "auto"); this.voice("발바닥"); }
  };

  Daepa.prototype.clamp = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    var padX = this.box ? 10 : 20;
    var padTop = this.box ? 44 : 68;
    var padBot = this.box ? 12 : 20;
    s.x = Math.max(padX, Math.min(s.x, vw - this.W - padX));
    s.y = Math.max(padTop, Math.min(s.y, vh - this.H - padBot));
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

  // 몸을 돌릴 때 한 번에 휙 바꾸지 않고 옆 방향을 거쳐 한 칸씩 돈다
  Daepa.prototype.turn = function (t) {
    var s = this.s;
    if (s.facing === s.want || t < s.turnAt) return;
    var a = dirIndex(s.facing), b = dirIndex(s.want);
    if (a < 0 || b < 0) { s.facing = s.want; return; }
    var diff = (b - a + 8) % 8, stepDir = diff <= 4 ? 1 : -1;
    s.facing = DIRS[(a + stepDir + 8) % 8];
    this._turnDir = stepDir;                         // 몸 돌림 방향 (그림이 실제로 바뀔 때 동작에 쓴다)
    s.turnAt = t + (s.state === "move" ? 90 : 130);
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
        s.state = "rest"; s.tx = null; s.want = "front"; s.until = t + 2500 + Math.random() * 4000;
        if (s.then) { var fn = s.then; s.then = null; fn(); }
      } else {
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.phase += v * dt / speed; // 걸음 박자는 실제 움직인 거리에 맞춘다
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
    this.turn(t);
    this.clamp();

    // 걸음새: 속도에 따라 크기가 자연스럽게 커지고 작아진다
    var lift = 0, tilt = 0, squash = 1, k = Math.min(1, Math.sqrt(s.vx * s.vx + s.vy * s.vy) / speed), ph = s.phase;
    if (s.state === "move" && !reduced) {
      var g = this.def.gait;
      if (g === "hop") { var p = (ph * 2.4) % 1; lift = Math.sin(p * Math.PI) * 13 * k; squash = 1 - (p < 0.1 || p > 0.9 ? 0.05 : 0) * k; tilt = Math.sin(p * Math.PI * 2) * 2 * k; }
      else if (g === "waddle") { lift = Math.abs(Math.sin(ph * 6)) * 2 * k; tilt = Math.sin(ph * 6) * 4.5 * k; }
      else if (g === "scurry") { lift = Math.abs(Math.sin(ph * 16)) * 1.5 * k; tilt = Math.sin(ph * 16) * 1 * k; }
      else if (g === "slither") { tilt = Math.sin(ph * 4) * 5 * k; squash = 1 + Math.sin(ph * 8) * 0.015 * k; }
      else if (g === "flap") { var q = (ph * 3) % 1; lift = (4 + Math.sin(q * Math.PI) * 7) * k; tilt = Math.sin(ph * 6) * 2 * k; }
      else if (g === "swim") { lift = (4 + Math.sin(ph * 3) * 4) * k; tilt = Math.sin(ph * 3) * 3 * k; }
      else { lift = Math.abs(Math.sin(ph * 8)) * 2.2 * k; tilt = Math.sin(ph * 8) * 2 * k; squash = 1 - Math.abs(Math.cos(ph * 8)) * 0.012 * k; }
    } else if (!reduced) { squash = 1 + Math.sin(t / 900) * 0.01; } // 숨쉬기

    // 방향이 바뀔 때: 몸을 살짝 웅크렸다 펴며 45도 돌아서는 짧은 동작 (그림 교체 티를 줄인다)
    var turnScale = 1, turnRot = 0, turnLift = 0;
    if (this.turnAnim) {
      var tp = (t - this.turnAnim.t0) / (this.turnAnim.dur || 1);
      if (tp >= 1 || tp < 0) this.turnAnim = null;
      else {
        var sk = Math.sin(Math.PI * tp);
        turnScale = 1 - 0.13 * sk;
        turnRot = this.turnAnim.dir * 5.5 * sk;
        turnLift = 2.5 * sk;
      }
    }
    this.fig.style.transform = "translateY(" + (-lift - turnLift).toFixed(1) + "px) rotate(" + (tilt + turnRot).toFixed(2) + "deg) scale(" + ((2 - squash) * turnScale).toFixed(4) + "," + squash.toFixed(4) + ")";
    this.shadowEl.style.transform = "scale(" + (1 - lift / 40).toFixed(3) + ")";
    this.ai.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
    this.fitBubble();
    this.render();

    // 맥락 추론: 1초에 한 번 페이지·시간·머문 시간을 읽어 말을 건다
    if (t - this._thinkAt > 900) { this._thinkAt = t; this.think(); }
  };

  // 스스로 하기: 산책(가까운 곳 위주)·두리번(옆을 거쳐 천천히)·쉬기
  Daepa.prototype.autonomy = function (vw, vh) {
    var s = this.s, r = Math.random(), self = this;
    if (reduced) { s.until = now() + 8000; return; }
    if (r < 0.5) {
      var reach = Math.max(120, Math.min(vw, vh) * 0.45), ang = Math.random() * Math.PI * 2, dist = reach * (0.4 + Math.random() * 0.6);
      var x = Math.max(8, Math.min(vw - this.W - 8, s.x + Math.cos(ang) * dist));
      var y = Math.max(60, Math.min(vh - this.H - 20, s.y + Math.sin(ang) * dist));
      this.go(x, y);
    } else if (r < 0.78) {
      // 두리번: 한쪽을 보고 → 반대쪽 → 다시 앞
      var side = Math.random() < 0.5 ? ["front_left", "left"] : ["front_right", "right"];
      var other = side[0] === "front_left" ? "front_right" : "front_left";
      this._turnDir = side[0] === "front_left" ? 1 : -1;
      s.want = side[Math.random() < 0.6 ? 0 : 1]; s.until = now() + 2600;
      setTimeout(function () { if (self.s.state === "rest") { self._turnDir = -self._turnDir; self.s.want = other; } }, 1000);
      setTimeout(function () { if (self.s.state === "rest") { self._turnDir = other === "front_left" ? 1 : -1; self.s.want = "front"; } }, 1900);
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
      { t: "좋은 저녁이야! 오늘 하루 어땠어?", c: "저녁" },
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
      { t: "끝까지 다 봤어! 대단해.", c: "바닥" },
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
      { t: "앉아만 있으면 허리 나빠져.", c: "스트레칭" },
      { t: "배고프지 않아? 뭐라도 먹어.", c: "점심" },
      { t: "숨 한번 크게 쉬어 봐.", c: "쉼" },
      { t: "몸이 먼저야. 일은 그다음.", c: "쉼" },
      { t: "따뜻한 물 한 잔 어때.", c: "물" }
    ],
    chat: [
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
    // 8) 그 밖엔 시간대·개성·응원·돌봄·잡담을 섞어서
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
    if (say && say.text) {
      this.say(say.text, 3200, "auto");
      if (say.clip) this.voice(say.clip);
    }
  };

  var SOLO_LINES = ["♫ 흥얼흥얼~", "♪ 라라라 ♪", "♪ 오늘도 좋은 하루야 ♫", "♪ ♫ 음~ 흥~"];

  Daepa.prototype.soloTick = function (c) {
    var self = this;
    if (this.solo) return;
    this.solo = true; this._soloIdx = Math.floor(Math.random() * SOLO_LINES.length);
    var sing = function () {
      if (!self.solo) return;
      if (self.s.state === "listen" || self.bubbleKind === "user") { self.stopSolo(); return; }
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

  window.DaepaAI = { spawn: spawn, registry: registry, base: BASE, timers: T };

  // 한 줄 붙이기: data-id가 있으면 바로 등장
  if (script && script.getAttribute("data-id")) {
    var go = function () {
      spawn({ id: script.getAttribute("data-id"), size: +script.getAttribute("data-size") || 120 })
        .catch(function (e) { if (window.console) console.warn("[대파 AI]", e.message); });
    };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }
})();
