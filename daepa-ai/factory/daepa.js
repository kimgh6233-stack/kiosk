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
    "padding:7px 12px;border-radius:14px;white-space:normal;width:max-content;max-width:220px;text-align:center;box-shadow:0 4px 14px rgba(20,30,25,.14);transition:opacity .2s ease-out,transform .2s ease-out;word-break:keep-all}" +
    ".bubble:after{content:'';position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:#FFFDF8}" +
    ".bubble.on{opacity:1;transform:translate(-50%,0)}" +
    ".bubble.below{bottom:auto;top:calc(100% + 6px)}.bubble.below:after{top:auto;bottom:100%;border-top-color:transparent;border-bottom-color:#FFFDF8}" +
    ".bubble:after{left:calc(50% - var(--bx,0px))}" +
    // 뱀 모양: 1분 무터치 때 꼬리(아랫몸)만 흔든다. 윗몸은 그대로.
    "img.prev{opacity:0;transition:none}img.prev.fade{opacity:0;transition:opacity .16s ease-out}img.prev.show{opacity:1}" +
    "img.tail{display:none;transform-origin:50% 64%;-webkit-mask-image:linear-gradient(to bottom,transparent 58%,#000 64%);mask-image:linear-gradient(to bottom,transparent 58%,#000 64%)}" +
    ".ai.wag img.tail{display:block;animation:wag 2.6s ease-in-out infinite}" +
    ".ai.wag img.body{-webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 68%);mask-image:linear-gradient(to bottom,#000 62%,transparent 68%)}" +
    "@keyframes wag{0%,58%,100%{transform:skewX(0)}10%{transform:skewX(8deg)}22%{transform:skewX(-8deg)}34%{transform:skewX(6deg)}46%{transform:skewX(-4deg)}}" +
    "@media (prefers-reduced-motion:reduce){.ai.wag img.tail{animation:none}}" +
    ".ring{position:absolute;left:50%;bottom:-2px;width:64%;height:14px;transform:translateX(-50%);border-radius:50%;" +
    "border:2px solid #D9775B;opacity:0;transition:opacity .2s ease-out}" +
    ".ai.listen .ring{opacity:.9;animation:ring 1.4s ease-out infinite}" +
    "@keyframes ring{0%{transform:translateX(-50%) scale(.8);opacity:.9}100%{transform:translateX(-50%) scale(1.25);opacity:0}}";

  // 이름 끝 글자에 받침이 있으면 "이야", 없으면 "야" (뱀이야, 소야)
  function josa(name) {
    var c = String(name).charCodeAt(String(name).length - 1);
    return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? "이야" : "야";
  }
  function hello(def) { return "안녕! 나는 " + def.name + josa(def.name); }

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
    // 여럿이 한 무대에 설 때: 제 자리(home) 둘레에서만 움직여 한쪽에 뭉치지 않게 한다
    this.home = opt.home || null;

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
    var prev = el("img", "prev"); prev.alt = ""; prev.draggable = false;
    var tail = el("img", "tail"); tail.alt = ""; tail.draggable = false; tail.decoding = "async";
    var bubble = el("div", "bubble");
    fig.appendChild(shadow); fig.appendChild(ring); fig.appendChild(prev); fig.appendChild(tail); fig.appendChild(img);
    ai.appendChild(fig); ai.appendChild(bubble); root.appendChild(ai);
    (this.box || document.body).appendChild(host);
    this.host = host; this.ai = ai; this.fig = fig; this.img = img; this.prev = prev; this.tail = tail; this.bubble = bubble; this.shadowEl = shadow;

    // 그림 미리 받기
    this.cache = {};
    Object.keys(def.sprites).forEach(function (k) {
      var im = new Image(); im.src = BASE + def.dir + def.sprites[k] + (def.rev ? "?v=" + def.rev : ""); self.cache[k] = im.src;
    });

    var vw = this.vw(), vh = this.vh();
    this.s = {
      x: opt.x != null ? opt.x : vw - this.W - 24, y: opt.y != null ? opt.y : vh - this.H - 40,
      tx: null, ty: null, state: "rest", facing: "front", face: null, flip: false,
      until: now() + 1500, last: now(), idleDone: false, phase: 0,
      vx: 0, vy: 0, want: "front", turnAt: 0, hold: 0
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
    if (!opt.quiet) setTimeout(function () { self.say(hello(def), 2600); }, 700);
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
    if (s.face !== this._lf) { this._lf = s.face; s.faceAt = now(); }
    if (s.face) key = this.sprite(s.face);
    else {
      key = this.sprite(s.facing);
      // 옆 그림이 없으면 앞 그림을 좌우로 뒤집어 방향을 보인다
      if (this.def.mirror && /left|right/.test(s.facing) && !/left|right/.test(key)) flip = /left/.test(s.facing);
    }
    var src = this.cache[key], tf = flip ? "scaleX(-1)" : "";
    if (this.img.getAttribute("src") !== src || this.img.style.transform !== tf) {
      var old = this.img.getAttribute("src");
      if (old && !reduced) {
        // 바뀌기 전 그림을 잠깐 남겨 두고 흐리게 사라지게 해서 뚝 끊기지 않게
        var pv = this.prev; pv.src = old; pv.style.transform = this.img.style.transform;
        pv.className = "prev show"; void pv.offsetWidth; pv.className = "prev fade";
      }
      this.img.src = src;
    }
    if (this.ai.classList.contains("wag") && this.tail.getAttribute("src") !== src) this.tail.src = src;
    this.img.style.transform = tf;
    this.ai.dataset.state = s.state; this.ai.dataset.facing = s.facing; this.ai.dataset.sprite = key;
    this.ai.classList.toggle("listen", s.state === "listen");
  };

  Daepa.prototype.say = function (text, ms) {
    var b = this.bubble; b.textContent = text; b.classList.add("on"); this.fitBubble();
    clearTimeout(this._bt); this._bt = setTimeout(function () { b.classList.remove("on"); }, ms || 2600);
  };

  // 말풍선이 화면(무대) 가장자리에서 잘리지 않게 안쪽으로 밀고, 위가 모자라면 발 아래로 내린다
  Daepa.prototype.fitBubble = function () {
    var b = this.bubble, vw = this.vw(), s = this.s;
    b.style.maxWidth = Math.max(120, Math.min(220, vw - 16)) + "px";
    var bw = b.offsetWidth, bh = b.offsetHeight, cx = s.x + this.W / 2;
    var left = Math.max(8, Math.min(cx - bw / 2, vw - bw - 8)), shift = left - (cx - bw / 2);
    b.style.marginLeft = shift.toFixed(1) + "px";
    b.style.setProperty("--bx", Math.max(-bw / 2 + 14, Math.min(bw / 2 - 14, shift)).toFixed(1) + "px");
    var topRoom = s.y + (this.def.canvas ? this.H * 36 / 512 : 0);
    b.classList.toggle("below", topRoom < bh + 12);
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
    this.s.face = "happy"; this.s.tx = null; this.s.vx = this.s.vy = 0; this.s.state = "rest"; this.s.until = now() + 1600;
    this.say(hello(this.def), 2400); this.voice("인사");
    var f = this.fig; if (!reduced && this.sprite("happy") === "happy") { f.animate && f.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)" }, { transform: "translateY(0)" }], { duration: 240, easing: "ease-out" }); }
    var self = this; setTimeout(function () { if (self.s.face === "happy" && self.s.state === "rest") { self.s.face = null; self.render(); } }, 1600);
    this.render();
  };

  // 두 번 누르기: 그 자리에 서서 듣는다
  Daepa.prototype.listen = function () {
    var self = this, s = this.s;
    s.state = "listen"; s.tx = s.ty = null; s.vx = s.vy = 0; s.facing = s.want = "front"; s.face = "listen";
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
  Daepa.prototype.showSole = function (still) {
    var s = this.s; this.stopListen();
    s.state = "sole"; s.tx = s.ty = null; s.vx = s.vy = 0; s.facing = s.want = "front"; s.face = "sole";
    var wag = this.def.idle === "tail" || (this.def.gait === "slither" && !this.def.sprites.sole);
    this.ai.classList.add("sole"); this.ai.classList.toggle("wag", wag); this.render();
    if (still) return; // 여럿이 있을 땐 말풍선 없이 제자리에서
    if (wag) this.say("방긋! 꼬리 살랑살랑", 2800);
    else if (this.def.sprites.sole) { this.say("방긋! 발바닥 보여 줄게", 3000); this.voice("발바닥"); }
    else this.say("방긋!", 2400);
  };

  Daepa.prototype.clamp = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    s.x = Math.max(4, Math.min(s.x, vw - this.W - 4));
    s.y = Math.max(40, Math.min(s.y, vh - this.H - 12));
  };

  // 목적지로 갈 때 곧게 가지 않고 살짝 휘어 가도록 중간 지점을 하나 둔다
  Daepa.prototype.go = function (x, y, then) {
    var s = this.s, dx = x - s.x, dy = y - s.y, d = Math.sqrt(dx * dx + dy * dy);
    var bend = d > 120 && !reduced ? (Math.random() - 0.5) * d * 0.35 : 0;
    s.wx = s.x + dx * 0.5 - dy / (d || 1) * bend; s.wy = s.y + dy * 0.5 + dx / (d || 1) * bend;
    s.useW = bend !== 0;
    s.tx = x; s.ty = y; s.then = then || null; s.state = "move"; s.face = null;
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
        if (this.home) { this.showSole(true); }
        else this.go((vw - this.W) / 2, vh - this.H - 12, function () { self.s.want = "front"; self.s.facing = "front"; self.showSole(); });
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
    } else if (!reduced) {
      squash = 1 + Math.sin(t / 900) * 0.01; // 숨쉬기
      // 표정 그림(기쁨·생각·듣기·발바닥)이 없는 대파 AI는 몸짓으로 표정을 대신한다 (루나와 같은 반응)
      var fk = s.face;
      if (fk && this.sprite(fk) !== fk) {
        var e = t - (s.faceAt || t);
        if (fk === "happy") { var hp = (e / 330) % 1, on = e < 1320 ? 1 : 0; lift = Math.sin(hp * Math.PI) * 9 * on; squash = 1 - (hp < 0.12 || hp > 0.88 ? 0.05 : 0) * on; tilt = Math.sin(e / 160) * 2 * on; }
        else if (fk === "think") { var tin = Math.min(1, e / 250); tilt = (6 + Math.sin(t / 700) * 1.2) * tin; }
        else if (fk === "listen") { var lin = Math.min(1, e / 200); tilt = Math.sin(t / 420) * 2 * lin; squash = 1 + 0.02 * lin + Math.sin(t / 420) * 0.006; }
        else if (fk === "sole") { tilt = Math.sin(t / 260) * 4; lift = Math.abs(Math.sin(t / 260)) * 3; }
      }
    }
    this.fig.style.transform = "translateY(" + (-lift).toFixed(1) + "px) rotate(" + tilt.toFixed(2) + "deg) scale(" + (2 - squash).toFixed(4) + "," + squash.toFixed(4) + ")";
    this.shadowEl.style.transform = "scale(" + (1 - lift / 40).toFixed(3) + ")";
    this.ai.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
    if (this.bubble.classList.contains("on")) this.fitBubble();
    this.render();
  };

  // 스스로 하기: 산책(가까운 곳 위주)·두리번(옆을 거쳐 천천히)·쉬기
  Daepa.prototype.autonomy = function (vw, vh) {
    var s = this.s, r = Math.random(), self = this;
    if (reduced) { s.until = now() + 8000; return; }
    if (r < 0.5) {
      var reach = Math.max(120, Math.min(vw, vh) * 0.45), ang = Math.random() * Math.PI * 2, dist = reach * (0.4 + Math.random() * 0.6);
      var x = s.x + Math.cos(ang) * dist, y = s.y + Math.sin(ang) * dist, h = this.home;
      if (h) { x = h.x + (Math.random() * 2 - 1) * h.rx; y = h.y + (Math.random() * 2 - 1) * h.ry; }
      x = Math.max(8, Math.min(vw - this.W - 8, x));
      y = Math.max(h ? 40 : 60, Math.min(vh - this.H - (h ? 12 : 20), y));
      this.go(x, y);
    } else if (r < 0.78) {
      // 두리번: 한쪽을 보고 → 반대쪽 → 다시 앞
      var side = Math.random() < 0.5 ? ["front_left", "left"] : ["front_right", "right"];
      var other = side[0] === "front_left" ? "front_right" : "front_left";
      s.want = side[Math.random() < 0.6 ? 0 : 1]; s.until = now() + 2600;
      setTimeout(function () { if (self.s.state === "rest") self.s.want = other; }, 1000);
      setTimeout(function () { if (self.s.state === "rest") self.s.want = "front"; }, 1900);
    } else { s.face = Math.random() < 0.5 ? "think" : "idle"; s.until = now() + 2600;
      setTimeout(function () { if (self.s.state === "rest") self.s.face = null; }, 2400); }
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
