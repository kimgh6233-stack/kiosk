/* pasesip 대파 AI 공용 엔진
 * 붙이는 법 (한 줄):
 *   <script src=".../daepa-ai/factory/daepa.js" data-id="luna" async></script>
 * 직접 부르기:  DaepaAI.spawn({ id: "luna", size: 120, container: 요소(선택) })
 * 듣기 결과:   window.addEventListener("daepa:heard", e => e.detail.text)
 *
 * 공통 규칙 (루나·무파·딸기·유결 모두 같음)
 *  - 스스로 돌아다닌다. 동물 특성대로: 토끼·원숭이 깡충, 고양이·호랑이·개 사뿐, 곰·소·돼지 뒤뚱,
 *    쥐 종종, 뱀 꿈틀, 새 파닥, 고래·돌고래 둥실.
 *  - 8방향으로 몸을 돌린다. 없는 방향 그림은 가까운 방향으로 대신한다.
 *  - 두 번 누르면 그 자리에 서서 듣는다. 3초 동안 말이 없으면 천천히 말하라고 한다.
 *  - 1분 이상 아무 터치가 없으면 아래로 내려가 웃으며 발바닥을 보여 준다. 다시 만지면 바로 멈춘다.
 *  - 고유번호는 캐릭터 어디에도 표시하지 않고, 보여 달라고 해도 보여 주지 않는다.
 *    번호는 서버 통제실에서만 기억하고 관리한다.
 *  - 목소리는 17살 목소리 파일만 쓴다.
 */
(function () {
  "use strict";
  if (window.DaepaAI) return;

  var T = { doubleTap: 380, silence: 3000, listenMax: 12000, idleBottom: 60000 };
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
    "-webkit-tap-highlight-color:transparent;cursor:pointer;will-change:transform}" +
    ".ai.inbox{position:absolute}" +
    ".fig{position:relative;width:100%;height:100%;transform-origin:50% 100%}" +
    ".shadow{position:absolute;left:18%;right:18%;bottom:-4px;height:10px;border-radius:50%;background:rgba(20,30,25,.18);filter:blur(2px);transition:transform .2s ease-out,opacity .2s ease-out}" +
    "img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;pointer-events:none;-webkit-user-drag:none;transition:opacity .15s ease-out}" +
    ".bubble{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);opacity:0;pointer-events:none;" +
    "background:#FFFDF8;color:#22302A;font:600 13px/1.45 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;" +
    "padding:7px 12px;border-radius:14px;white-space:nowrap;box-shadow:0 4px 14px rgba(20,30,25,.14);transition:opacity .2s ease-out,transform .2s ease-out;word-break:keep-all}" +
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
    if (def.canvas) { shadow.style.bottom = (36 / 512 * 100 - 1.5) + "%"; ring.style.bottom = (36 / 512 * 100 - 1.5) + "%"; }
    var img = el("img", "body"); img.alt = ""; img.draggable = false; img.decoding = "async";
    var tail = el("img", "tail"); tail.alt = ""; tail.draggable = false; tail.decoding = "async";
    var bubble = el("div", "bubble");
    fig.appendChild(shadow); fig.appendChild(ring); fig.appendChild(tail); fig.appendChild(img);
    ai.appendChild(fig); ai.appendChild(bubble); root.appendChild(ai);
    (this.box || document.body).appendChild(host);
    this.host = host; this.ai = ai; this.fig = fig; this.img = img; this.tail = tail; this.bubble = bubble; this.shadowEl = shadow;

    // 그림 미리 받기
    this.cache = {};
    Object.keys(def.sprites).forEach(function (k) {
      var im = new Image(); im.src = BASE + def.dir + def.sprites[k]; self.cache[k] = im.src;
    });

    var vw = this.vw(), vh = this.vh();
    this.s = {
      x: opt.x != null ? opt.x : vw - this.W - 24, y: opt.y != null ? opt.y : vh - this.H - 40,
      tx: null, ty: null, state: "rest", facing: "front", face: null, flip: false,
      until: now() + 1500, last: now(), idleDone: false, phase: 0
    };
    this.voiceEl = null;

    // 터치: 이 대파 AI를 누르면 한 번/두 번 판단, 화면 아무 곳 터치는 1분 타이머 초기화
    var lastTap = 0, tapTimer = 0;
    ai.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); self.touched();
      var t = now();
      if (t - lastTap < T.doubleTap) { clearTimeout(tapTimer); lastTap = 0; self.listen(); }
      else { lastTap = t; tapTimer = setTimeout(function () { self.greet(); }, T.doubleTap); }
    });
    ai.addEventListener("dblclick", function (e) { e.preventDefault(); });
    this._any = function () { self.touched(); };
    ["pointerdown", "keydown", "wheel"].forEach(function (ev) { window.addEventListener(ev, self._any, { passive: true }); });
    this._resize = function () { self.clamp(); };
    window.addEventListener("resize", this._resize);

    this.render();
    var tick = function () { if (!self.dead) { self.step(); requestAnimationFrame(tick); } };
    requestAnimationFrame(tick);
    setTimeout(function () { self.say("안녕! 나는 " + def.name + (def.josa || "야"), 2600); }, 700);
  }

  function now() { return Date.now(); }

  Daepa.prototype.vw = function () { return this.box ? this.box.clientWidth : window.innerWidth; };
  Daepa.prototype.vh = function () { return this.box ? this.box.clientHeight : window.innerHeight; };

  Daepa.prototype.sprite = function (key) {
    var chain = FALLBACK[key] || [key, "front"];
    for (var i = 0; i < chain.length; i++) if (this.def.sprites[chain[i]]) return chain[i];
    return Object.keys(this.def.sprites)[0];
  };

  Daepa.prototype.render = function () {
    var s = this.s, key, flip = false;
    if (s.face) key = this.sprite(s.face);
    else {
      key = this.sprite(s.facing);
      // 옆 그림이 없으면 앞 그림을 좌우로 뒤집어 방향을 보인다
      if (this.def.mirror && /left|right/.test(s.facing) && !/left|right/.test(key)) flip = /left/.test(s.facing);
    }
    var src = this.cache[key];
    if (this.img.getAttribute("src") !== src) this.img.src = src;
    if (this.ai.classList.contains("wag") && this.tail.getAttribute("src") !== src) this.tail.src = src;
    this.img.style.transform = flip ? "scaleX(-1)" : "";
    this.ai.dataset.state = s.state; this.ai.dataset.facing = s.facing; this.ai.dataset.sprite = key;
    this.ai.classList.toggle("listen", s.state === "listen");
  };

  Daepa.prototype.say = function (text, ms) {
    var b = this.bubble; b.textContent = text; b.classList.add("on");
    clearTimeout(this._bt); this._bt = setTimeout(function () { b.classList.remove("on"); }, ms || 2600);
  };

  Daepa.prototype.voice = function (clip) {
    try {
      if (this.voiceEl) this.voiceEl.pause();
      var a = new Audio(BASE + "voice/" + this.def.voice + "-" + clip + "-17살.mp3");
      this.voiceEl = a; var p = a.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  };

  Daepa.prototype.touched = function () {
    var s = this.s; s.last = now(); s.idleDone = false;
    if (this.ai.classList.contains("sole")) { this.ai.classList.remove("sole", "wag"); s.face = null; s.state = "rest"; s.until = now() + 800; this.render(); }
  };

  Daepa.prototype.greet = function () {
    if (this.s.state === "listen") return;
    this.s.face = "happy"; this.s.tx = null; this.s.state = "rest"; this.s.until = now() + 1600;
    this.say("안녕! 나는 " + this.def.name + (this.def.josa || "야"), 2400); this.voice("인사");
    var f = this.fig; if (!reduced) { f.animate && f.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)" }, { transform: "translateY(0)" }], { duration: 240, easing: "ease-out" }); }
    var self = this; setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1600);
    this.render();
  };

  // 두 번 누르기: 그 자리에 서서 듣는다
  Daepa.prototype.listen = function () {
    var self = this, s = this.s;
    s.state = "listen"; s.tx = s.ty = null; s.facing = "front"; s.face = "listen";
    this.ai.classList.remove("sole", "wag"); this.render();
    this.say("네! 듣고 있어요", 3000); this.voice("네");
    clearTimeout(this._silence); clearTimeout(this._lmax);
    var heard = false;
    this._silence = setTimeout(function () {
      if (s.state === "listen" && !heard) { self.say("괜찮아요, 천천히 말씀하세요", 3000); self.voice("못들음"); }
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
          if (/번호|고유|아이디|ID/i.test(t)) { self.say("고유번호는 서버 통제실에서만 관리해요", 3200); setTimeout(function () { self.stopListen(); }, 1800); return; }
          if (/발바닥/.test(t)) { self.showSole(); return; }
          if (/도와|도움/.test(t)) { self.say("뭐든 말해 주세요", 3000); self.voice("도움"); }
          else self.say("“" + t.slice(0, 18) + "” 알겠어요", 3200);
          setTimeout(function () { self.stopListen(); }, 1800);
        };
        r.onerror = function () {}; r.start();
      } catch (e) {}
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
    s.state = "sole"; s.tx = s.ty = null; s.facing = "front"; s.face = "sole";
    var wag = this.def.idle === "tail" || (this.def.gait === "slither" && !this.def.sprites.sole);
    this.ai.classList.add("sole"); this.ai.classList.toggle("wag", wag); this.render();
    if (wag) this.say("방긋! 꼬리 살랑살랑", 2800);
    else if (this.def.sprites.sole) { this.say("방긋! 발바닥 보여 줄게", 3000); this.voice("발바닥"); }
    else this.say("방긋!", 2400);
  };

  Daepa.prototype.clamp = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    s.x = Math.max(4, Math.min(s.x, vw - this.W - 4));
    s.y = Math.max(40, Math.min(s.y, vh - this.H - 12));
  };

  Daepa.prototype.go = function (x, y, then) { this.s.tx = x; this.s.ty = y; this.s.then = then || null; this.s.state = "move"; this.s.face = null; };

  Daepa.prototype.step = function () {
    var s = this.s, t = now(), vw = this.vw(), vh = this.vh();
    var dt = Math.min(0.05, (t - (s.prev || t)) / 1000); s.prev = t;

    if (s.state === "move" && s.tx != null) {
      var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
      var speed = { hop: 95, waddle: 55, scurry: 125, slither: 50, flap: 90, swim: 50 }[this.def.gait] || 70;
      if (d < 3) {
        s.state = "rest"; s.tx = null; s.facing = "front"; s.until = t + 2500 + Math.random() * 4000;
        if (s.then) { var fn = s.then; s.then = null; fn(); }
      } else {
        var m = Math.min(d, speed * dt); s.x += dx / d * m; s.y += dy / d * m; s.phase += dt;
        var a = Math.atan2(dx, -dy); // 위=back(0), 오른쪽=right
        s.facing = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
      }
    } else if (s.state === "rest" && t > s.until) {
      if (!s.idleDone && t - s.last >= T.idleBottom) {
        s.idleDone = true; var self = this;
        this.go((vw - this.W) / 2, vh - this.H - 12, function () { self.showSole(); });
      } else this.autonomy(vw, vh);
    }
    this.clamp();

    // 걸음새: 토끼는 깡충, 고양이는 사뿐
    var lift = 0, tilt = 0, squash = 1;
    if (s.state === "move" && !reduced) {
      if (this.def.gait === "hop") { var p = (s.phase * 2.4) % 1; lift = Math.sin(p * Math.PI) * 14; squash = p < 0.12 || p > 0.88 ? 0.94 : 1; }
      else if (this.def.gait === "waddle") { lift = Math.abs(Math.sin(s.phase * 6)) * 2; tilt = Math.sin(s.phase * 6) * 5; }
      else if (this.def.gait === "scurry") { lift = Math.abs(Math.sin(s.phase * 18)) * 1.5; tilt = Math.sin(s.phase * 18) * 1; }
      else if (this.def.gait === "slither") { lift = 0; tilt = Math.sin(s.phase * 4) * 6; }
      else if (this.def.gait === "flap") { var q = (s.phase * 3) % 1; lift = Math.sin(q * Math.PI) * 8; tilt = Math.sin(s.phase * 12) * 2; }
      else if (this.def.gait === "swim") { lift = 4 + Math.sin(s.phase * 3) * 4; tilt = Math.sin(s.phase * 3) * 3; }
      else { lift = Math.abs(Math.sin(s.phase * 9)) * 2.5; tilt = Math.sin(s.phase * 9) * 2.5; }
    } else if (s.state === "rest" && !reduced) { squash = 1 + Math.sin(t / 700) * 0.008; }
    this.fig.style.transform = "translateY(" + (-lift).toFixed(1) + "px) rotate(" + tilt.toFixed(1) + "deg) scale(" + (2 - squash).toFixed(3) + "," + squash.toFixed(3) + ")";
    this.shadowEl.style.transform = "scale(" + (1 - lift / 40).toFixed(2) + ")";
    this.ai.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
    this.render();
  };

  // 스스로 하기: 돌아다니기·두리번·쉬기
  Daepa.prototype.autonomy = function (vw, vh) {
    var s = this.s, r = Math.random();
    if (reduced) { s.until = now() + 8000; return; }
    if (r < 0.55) this.go(8 + Math.random() * (vw - this.W - 16), 60 + Math.random() * (vh - this.H - 80));
    else if (r < 0.8) {
      var dirs = ["left", "right", "front_left", "front_right", "back"];
      s.facing = dirs[Math.floor(Math.random() * dirs.length)]; s.until = now() + 1400;
      var self = this; setTimeout(function () { if (self.s.state === "rest") self.s.facing = "front"; }, 1300);
    } else { s.face = Math.random() < 0.5 ? "think" : "idle"; s.until = now() + 2500;
      var me = this; setTimeout(function () { if (me.s.state === "rest") me.s.face = null; }, 2400); }
  };

  Daepa.prototype.remove = function () {
    this.dead = true; this.stopListen();
    var self = this; ["pointerdown", "keydown", "wheel"].forEach(function (ev) { window.removeEventListener(ev, self._any); });
    window.removeEventListener("resize", this._resize); this.host.remove();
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
