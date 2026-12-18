/*
 * 대파 AI · 동치미 안내 (daepa-dongchimi.js)
 * 동치미 디자인(은리 후드 토끼) 대파 AI가 화면 안에서 살아 움직이는 안내 도우미.
 *
 * 하는 일
 *  - 화면 안을 스스로 걸어 다님 (화면 밖으로 나가지 않음)
 *  - 한 번 찌르면(터치) 반응, 두 번 터치하면 서서 들음(음성 인식이 되는 브라우저만)
 *  - 누른 채 끌면 들어 올려짐 → "놔 줘요!", 놓으면 털썩 → 어질어질
 *  - 몸 아래 "바로가기 · 텍스트로 말하기" 알약과 머리 위 말풍선이 몸에 붙어 따라다님
 *  - guide-config.js 의 질문·답(FAQ)으로 안내 (외부 서버·API 키 없이 이 파일만으로 동작)
 *
 * 비밀번호·API 키·개인정보를 이 파일이나 설정에 넣지 마세요.
 */
(function () {
  "use strict";
  if (window.DaepaDongchimi) return;

  var script = document.currentScript;
  var BASE = script ? script.src.replace(/[^\/]*$/, "") : "";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FACES = ["idle", "happy", "think", "listen", "surprised", "sad"];
  // 8방향 3D 모습(시계 방향). 0번(정면)일 때는 표정 그림을 보여 줌
  var DIRS = ["front", "front_right", "right", "back_right", "back", "back_left", "left", "front_left"];

  var DEFAULTS = {
    name: "은리",
    size: 118,                 // 캐릭터 키(px)
    assets: BASE + "assets/",  // 표정 그림 폴더
    greet: "안녕하세요! 동치미 설치를 도와드릴게요",
    pokeLines: ["앗, 간지러워요!", "저 여기 있어요!", "무엇을 도와드릴까요?", "헤헤, 반가워요"],
    liftLines: ["놔 줘요!", "으앗, 높아요!", "내려 주세요~"],
    dizzyLines: ["어질어질…", "빙글빙글 돌아요…"],
    listenLine: "듣고 있어요. 말씀해 주세요",
    noMicLine: "이 브라우저는 음성 듣기가 안 돼요. 글로 적어 주세요",
    fallback: "그 질문은 아직 배우는 중이에요. 바로가기에서 골라 보시겠어요?",
    shortcuts: [],             // [{label, href, note}]
    faq: [],                   // [{keys:[...], answer, href, hrefLabel}]
    sensitiveLine: "비밀번호·카드·인증번호는 제가 보거나 기억하지 않아요. 그 부분은 직접 해 주세요",
    avoid: "a, button, input, select, textarea, [data-daepa-avoid]", // 가리면 안 되는 것(다운로드 버튼 등)
    voice: { dir: BASE + "voice/", poke: "poke.mp3", listen: "yes.mp3", miss: "miss.mp3" }, // 17살 제작 목소리(없으면 조용히)
    zIndex: 2147482000,
    container: null            // 넣을 상자(없으면 화면 전체)
  };

  var CSS = [
    ":host{all:initial}",
    "*{box-sizing:border-box}",
    ".ai{position:fixed;left:0;top:0;width:var(--w);height:var(--h);touch-action:none;user-select:none;-webkit-user-select:none;",
    " -webkit-tap-highlight-color:transparent;will-change:transform;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}",
    ".ai.inbox{position:absolute}",
    ".fig{position:absolute;inset:0;transform-origin:50% 93%;cursor:grab}",
    ".ai.held .fig{cursor:grabbing}",
    ".fig img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none;transition:opacity .15s ease-out}",
    ".fig img.prev{opacity:0}.fig img.prev.show{opacity:1;transition:none}",
    ".shadow{position:absolute;left:30%;right:30%;bottom:5%;height:8%;border-radius:50%;background:rgba(31,77,58,.22);filter:blur(2px);transform-origin:50% 50%}",
    ".ring{position:absolute;left:24%;right:24%;bottom:4%;height:9%;border-radius:50%;border:2px solid #D9775B;opacity:0}",
    ".ai.listen .ring{animation:ring 1.4s ease-out infinite}",
    "@keyframes ring{0%{transform:scale(.8);opacity:.9}100%{transform:scale(1.35);opacity:0}}",
    ".stars{position:absolute;left:50%;top:6%;width:56%;height:16%;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity .2s ease-out}",
    ".ai.dizzy .stars{opacity:1}",
    ".stars i{position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px;color:#E8B04A;font:normal 12px/12px serif;text-align:center}",
    ".stars i:before{content:'\\2605'}",
    // 말풍선: 머리 옆 (몸·버튼을 가리지 않는 쪽)
    ".bubble{position:absolute;left:0;top:0;transform:translateY(4px);opacity:0;pointer-events:none;",
    " width:max-content;max-width:240px;padding:8px 13px;border-radius:15px;background:#FFFDF8;color:#1F3A2E;",
    " font-size:13.5px;line-height:1.5;font-weight:600;text-align:left;word-break:keep-all;overflow-wrap:anywhere;box-shadow:0 5px 16px rgba(20,40,30,.16);",
    " transition:opacity .2s ease-out,transform .2s ease-out}",
    ".bubble:after{content:'';position:absolute;top:var(--by,20px);margin-top:-6px;border:6px solid transparent}",
    ".bubble.r:after{right:100%;border-right-color:#FFFDF8}",
    ".bubble.l:after{left:100%;border-left-color:#FFFDF8}",
    ".bubble.t:after{top:100%;left:50%;margin:0 0 0 -6px;border-top-color:#FFFDF8}",
    ".bubble.on{opacity:1;transform:none}",
    // 몸 아래 알약
    ".pills{position:absolute;left:50%;top:calc(100% - 8px);display:flex;gap:6px;transform:translateX(-50%);white-space:nowrap;transition:opacity .2s ease-out}",
    ".ai.held .pills{opacity:0;pointer-events:none}",
    ".ai.dizzy .pills{opacity:.35;pointer-events:none}",
    ".pill{appearance:none;border:1px solid rgba(31,77,58,.18);background:#FFFDF8;color:#1F4D3A;font:600 12.5px/1 inherit;",
    " padding:8px 12px;border-radius:999px;box-shadow:0 3px 10px rgba(20,40,30,.12);cursor:pointer;transition:transform .15s ease-out,background-color .15s ease-out}",
    ".pill:hover{background:#F3EEE2}.pill:active{transform:scale(.96)}",
    ".pill:focus-visible{outline:2px solid #D9775B;outline-offset:2px}",
    ".pill b{display:inline-block;width:6px;height:6px;margin:0 6px 1px 0;border-radius:50%;background:#D9775B;vertical-align:middle}",
    ".pill.go{background:#1F4D3A;color:#FFFDF8;border-color:#1F4D3A}",
    // 아래에서 올라오는 시트 (바로가기 / 텍스트로 말하기)
    ".veil{position:fixed;inset:0;background:rgba(20,30,25,.28);opacity:0;pointer-events:none;transition:opacity .2s ease-out}",
    ".veil.on{opacity:1;pointer-events:auto}",
    ".sheet{position:fixed;left:50%;bottom:0;width:min(440px,100vw);max-height:70vh;overflow:auto;transform:translate(-50%,104%);",
    " background:#FBF8F1;border-radius:20px 20px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom));color:#1F3A2E;",
    " font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 -8px 30px rgba(20,40,30,.18);",
    " transition:transform .22s ease-out}",
    ".sheet.on{transform:translate(-50%,0)}",
    ".grab{width:38px;height:4px;border-radius:4px;background:rgba(31,77,58,.2);margin:0 auto 12px}",
    ".sheet h2{margin:0 0 2px;font-size:17px;font-weight:700}",
    ".sheet p.sub{margin:0 0 14px;font-size:13px;color:#5C6B63}",
    ".list{display:flex;flex-direction:column;gap:2px}",
    ".list a{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 4px;border-bottom:1px solid rgba(31,77,58,.09);",
    " color:#1F3A2E;text-decoration:none;font-size:15px;font-weight:600;transition:color .15s ease-out}",
    ".list a:hover{color:#D9775B}.list a small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;color:#6B786F}",
    ".list a:after{content:'\\203A';font-size:20px;color:#9AA79F}",
    "form{display:flex;gap:8px}",
    "input{flex:1;min-width:0;font:500 15px/1.4 inherit;padding:11px 13px;border-radius:12px;border:1px solid rgba(31,77,58,.2);background:#fff;color:#1F3A2E}",
    "input:focus{outline:2px solid rgba(217,119,91,.55);outline-offset:1px}",
    "button.send{appearance:none;border:0;border-radius:12px;padding:0 16px;background:#1F4D3A;color:#FFFDF8;font:700 14px/1 inherit;cursor:pointer;transition:transform .15s ease-out}",
    "button.send:active{transform:scale(.96)}",
    ".chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}",
    ".chips button{appearance:none;border:1px solid rgba(31,77,58,.16);background:#fff;color:#1F4D3A;border-radius:999px;padding:7px 11px;font:600 12.5px/1 inherit;cursor:pointer}",
    "@media (prefers-reduced-motion:reduce){.ai.listen .ring{animation:none;opacity:.8}.sheet,.veil,.bubble{transition:none}}"
  ].join("");

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function now() { return performance.now(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeHref(h) { h = String(h || "").trim(); return /^(https?:|\/|\.\/|\.\.\/|#|mailto:|tel:)/i.test(h) && !/^javascript:/i.test(h) ? h : "#"; }
  function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, ""); }

  function Guide(cfg) {
    var o = {}, k; for (k in DEFAULTS) o[k] = DEFAULTS[k]; for (k in cfg || {}) o[k] = cfg[k];
    this.o = o; this.box = o.container ? (typeof o.container === "string" ? document.querySelector(o.container) : o.container) : null;
    this.H = Math.round(o.size * 512 / 440); this.W = this.H;
    this.build(); this.loop();
  }

  Guide.prototype.vw = function () { return this.box ? this.box.clientWidth : window.innerWidth; };
  Guide.prototype.vh = function () { return this.box ? this.box.clientHeight : window.innerHeight; };

  Guide.prototype.build = function () {
    var self = this, o = this.o;
    var host = el("div"); host.setAttribute("data-daepa-guide", "dongchimi");
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    root.appendChild(el("style", null, CSS));

    var ai = el("div", "ai" + (this.box ? " inbox" : ""));
    ai.style.setProperty("--w", this.W + "px"); ai.style.setProperty("--h", this.H + "px"); ai.style.zIndex = o.zIndex;
    var fig = el("div", "fig"); fig.setAttribute("role", "button"); fig.tabIndex = 0;
    fig.setAttribute("aria-label", "대파 AI " + o.name + ". 한 번 누르면 반응, 두 번 누르면 들어요, 끌면 들어 올려요");
    var shadow = el("div", "shadow"), ring = el("div", "ring"), stars = el("div", "stars", "<i></i><i></i><i></i>");
    var prev = el("img", "prev"); prev.alt = "";
    var img = el("img", "body"); img.alt = ""; img.draggable = false;
    fig.appendChild(shadow); fig.appendChild(ring); fig.appendChild(prev); fig.appendChild(img); fig.appendChild(stars);
    var bubble = el("div", "bubble"); bubble.setAttribute("role", "status"); bubble.setAttribute("aria-live", "polite");
    var pills = el("div", "pills");
    var pGo = el("button", "pill", "<b></b>바로가기"); pGo.type = "button";
    var pTalk = el("button", "pill", "텍스트로 말하기"); pTalk.type = "button";
    var pOpen = el("button", "pill go", "열기"); pOpen.type = "button"; pOpen.style.display = "none";
    pills.appendChild(pGo); pills.appendChild(pTalk); pills.appendChild(pOpen);
    ai.appendChild(fig); ai.appendChild(bubble); ai.appendChild(pills);

    var veil = el("div", "veil"); veil.style.zIndex = o.zIndex + 1;
    var sheet = el("div", "sheet"); sheet.style.zIndex = o.zIndex + 2; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true");
    root.appendChild(ai); root.appendChild(veil); root.appendChild(sheet);
    (this.box || document.body).appendChild(host);

    this.host = host; this.root = root; this.ai = ai; this.fig = fig; this.img = img; this.prev = prev;
    this.shadowEl = shadow; this.stars = stars.children; this.bubble = bubble; this.pills = pills; this.pOpen = pOpen;
    this.veil = veil; this.sheet = sheet;

    // 표정 그림 미리 받기
    this.src = {};
    FACES.forEach(function (f) { var im = new Image(); im.src = o.assets + f + ".webp"; self.src[f] = im.src; });
    DIRS.forEach(function (d) { var im = new Image(); im.src = o.assets + "dir/" + d + ".webp"; self.src["d:" + d] = im.src; });
    this.dirI = 0; this.dirT = 0;

    var vw = this.vw(), vh = this.vh();
    this.s = {
      x: o.x != null ? o.x : vw - this.W - 16, y: o.y != null ? o.y : vh - this.H - 64,
      vx: 0, vy: 0, tx: null, ty: null, state: "rest", until: now() + 1600, face: "idle",
      phase: 0, tilt: 0, tiltV: 0, lift: 0, squash: 1, prevT: now()
    };
    this.setFace("idle");

    // 터치 처리: 탭(찌르기)·두 번 탭(듣기)·끌기(들어 올리기)
    var down = null, lastTap = 0, tapTimer = 0;
    fig.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      e.preventDefault(); fig.setPointerCapture && fig.setPointerCapture(e.pointerId);
      var r = self.ai.getBoundingClientRect();
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false, lastX: e.clientX, lastT: now() };
      down.hold = setTimeout(function () { if (down && !down.moved) self.pickUp(); }, 480); // 꾹 누르면 들어 올림
      self._press = now(); // 닿는 순간 살짝 눌림 (바로 반응)
    });
    fig.addEventListener("pointermove", function (e) {
      if (!down || e.pointerId !== down.id) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && dx * dx + dy * dy > 64) { down.moved = true; clearTimeout(down.hold); if (self.s.state !== "held") self.pickUp(); }
      if (self.s.state === "held") {
        var t = now(), dt = Math.max(1, t - down.lastT);
        var vx = (e.clientX - down.lastX) / dt * 16; down.lastX = e.clientX; down.lastT = t;
        self.s.tiltV += -vx * 0.9; // 끄는 방향 반대로 몸이 흔들림
        var b = self.boxOffset();
        self.s.x = e.clientX - b.left - down.ox; self.s.y = e.clientY - b.top - down.oy; self.clamp();
      }
    });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      clearTimeout(down.hold);
      var wasHeld = self.s.state === "held", quick = !down.moved && now() - down.t < 450;
      down = null;
      if (wasHeld) { self.drop(); return; }
      if (!quick) return;
      var t = now();
      if (t - lastTap < 320) { clearTimeout(tapTimer); lastTap = 0; self.listen(); }
      else { lastTap = t; tapTimer = setTimeout(function () { self.poke(); }, 320); }
    }
    fig.addEventListener("pointerup", up); fig.addEventListener("pointercancel", up);
    fig.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); self.poke(); } });
    fig.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    pGo.addEventListener("click", function () { self.openShortcuts(); });
    pTalk.addEventListener("click", function () { self.openTalk(); });
    pOpen.addEventListener("click", function () { var h = pOpen.getAttribute("data-href"); if (h && h !== "#") location.href = h; });
    veil.addEventListener("click", function () { self.closeSheet(); });
    root.addEventListener("keydown", function (e) { if (e.key === "Escape") self.closeSheet(); });
    window.addEventListener("resize", function () { self.clamp(); self._ar = 0; });
    window.addEventListener("scroll", function () { self._ar = 0; }, { passive: true });
    // 빈 곳을 터치하면 그쪽을 보고 걸어감 (버튼·링크·입력창 터치는 원래대로 두고 따라가지 않음)
    var td = null;
    document.addEventListener("pointerdown", function (e) { td = (e.isPrimary !== false && e.button <= 0) ? { x: e.clientX, y: e.clientY, t: now() } : null; }, { passive: true, capture: true });
    document.addEventListener("pointerup", function (e) {
      var d = td; td = null; if (!d) return;
      if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10 || now() - d.t > 600) return; // 스크롤·꾹 누르기는 제외
      var path = e.composedPath ? e.composedPath() : [e.target];
      if (path.indexOf(host) >= 0) return; // 은리 자신·알약·시트
      for (var i = 0; i < path.length; i++) { var n = path[i]; if (n && n.matches && n.matches(self.o.avoid + ", label, summary, [contenteditable]")) return; }
      self.goPoint(e.clientX, e.clientY);
    }, { passive: true, capture: true });
    // 화면을 벗어나거나 닫으면 듣기·목소리 바로 멈춤
    var leave = function () { self.stopListen(); self.hush(); };
    document.addEventListener("visibilitychange", function () { if (document.hidden) leave(); });
    window.addEventListener("pagehide", leave); window.addEventListener("blur", function () { self.hush(); });

    if (o.greet) setTimeout(function () { self.say(o.greet, 3200); self.setFace("happy", 1600); }, 700);
  };

  Guide.prototype.boxOffset = function () { return this.box ? this.box.getBoundingClientRect() : { left: 0, top: 0 }; };

  Guide.prototype.setFace = function (f, ms) {
    var self = this; if (!this.src[f]) f = "idle";
    clearTimeout(this._ft);
    if (ms) this._ft = setTimeout(function () { if (self.s.state !== "held" && self.s.state !== "listen") self.setFace("idle"); }, ms);
    this.s.face = f;
    if (f === "surprised" || f === "sad" || f === "listen") this.dirI = 0; // 놀람·어질·듣기는 바로 정면
    if (!this.dirI) this.show_(this.src[f]);
  };
  // 그림 바꾸기(이전 그림은 짧게 흐려지며 사라져 딱딱하게 끊기지 않음)
  Guide.prototype.show_ = function (src) {
    var old = this.img.getAttribute("src"); if (old === src) return;
    if (old && !reduced) { var p = this.prev; p.src = old; p.className = "prev show"; void p.offsetWidth; p.className = "prev"; }
    this.img.src = src;
  };
  // 몸 돌리기: 가려는 방향까지 45도씩 차례로 돌아감(한 번에 휙 바뀌지 않음)
  Guide.prototype.turn = function (target, t) {
    if (target === this.dirI || t - this.dirT < 85) return;
    var diff = (target - this.dirI + 8) % 8, stepUp = diff < 4 || (diff === 4 && this.dirI >= 4); // 반대로 돌 때는 정면을 거쳐서
    this.dirI = (this.dirI + (stepUp ? 1 : 7)) % 8; this.dirT = t;
    this.show_(this.dirI ? this.src["d:" + DIRS[this.dirI]] : this.src[this.s.face]);
  };

  // 말풍선 (머리 위에 붙어 따라다님, 화면 가장자리에서는 안쪽으로 밀림)
  Guide.prototype.say = function (text, ms) {
    var b = this.bubble; b.textContent = text; b.classList.add("on"); this.fit();
    clearTimeout(this._bt); this._bt = setTimeout(function () { b.classList.remove("on"); }, ms || 2800);
  };

  // 17살 제작 목소리: 미리 만든 파일만 재생 (기계음·기기 안내 목소리로 대체하지 않음, 알람음 없음)
  Guide.prototype.voice = function (kind) {
    var v = this.o.voice; if (!v || !v[kind] || document.hidden) return;
    this.hush();
    try { var a = new Audio(v.dir + v[kind]); a.volume = 0.9; this._au = a; var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  };
  Guide.prototype.hush = function () { if (this._au) { try { this._au.pause(); } catch (e) {} this._au = null; } };

  // 가리면 안 되는 것들의 자리 (다운로드 버튼 등). 내 안의 요소는 제외
  Guide.prototype.avoidRects = function () {
    var t = now(); if (this._ar && t - this._art < 600) return this._ar;
    var out = [], b = this.boxOffset(), host = this.host, vw = this.vw(), vh = this.vh();
    if (this.o.avoid) Array.prototype.forEach.call(document.querySelectorAll(this.o.avoid), function (e) {
      if (host.contains(e)) return; var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      var x = r.left - b.left, y = r.top - b.top; if (x > vw || y > vh || x + r.width < 0 || y + r.height < 0) return;
      out.push({ l: x - 6, t: y - 6, r: x + r.width + 6, b: y + r.height + 6 });
    });
    this._ar = out; this._art = t; return out;
  };
  // 몸(그림이 실제로 있는 부분) + 알약 자리
  Guide.prototype.bodyRect = function (x, y) {
    return { l: x + this.W * 0.22, t: y + this.H * 0.06, r: x + this.W * 0.78, b: y + this.H + 40 };
  };
  function hit(a, list) { for (var i = 0; i < list.length; i++) { var c = list[i]; if (a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t) return true; } return false; }
  Guide.prototype.free = function (x, y) { return !hit(this.bodyRect(x, y), this.avoidRects()); };

  Guide.prototype.fit = function () {
    var vw = this.vw(), vh = this.vh(), s = this.s, pad = 8, W = this.W, H = this.H;
    var b = this.bubble;
    if (b.classList.contains("on")) {
      // 머리 옆(오른쪽·왼쪽) → 안 되면 머리 위. 화면 안에 들어가고 버튼·몸을 가리지 않는 첫 자리
      var hr = W * 0.78 + 6, hl = W * 0.22 - 6, roomR = vw - pad - (s.x + hr), roomL = s.x + hl - pad;
      var avoid = this.avoidRects(), body = this.bodyRect(s.x, s.y), opts = [];
      var sides = roomR >= roomL ? ["r", "l"] : ["l", "r"];
      for (var k = 0; k < 3; k++) {
        var sd = k < 2 ? sides[k] : "t", room = sd === "r" ? roomR : sd === "l" ? roomL : vw - 2 * pad;
        b.style.maxWidth = Math.max(120, Math.min(240, room)) + "px";
        var bw = b.offsetWidth, bh = b.offsetHeight, L, T;
        if (sd === "t") { L = W / 2 - bw / 2; T = H * 0.06 - 10 - bh; }
        else { L = sd === "r" ? hr : hl - bw; T = Math.max(pad - s.y, Math.min(H * 0.30 - bh / 2, vh - pad - s.y - bh)); }
        var fits = sd === "t" ? s.y + T >= pad : room >= bw;
        if (sd === "t") { var aL = s.x + L; if (aL < pad) L += pad - aL; if (s.x + L + bw > vw - pad) L -= s.x + L + bw - (vw - pad); }
        var rc = { l: s.x + L, t: s.y + T, r: s.x + L + bw, b: s.y + T + bh };
        opts.push({ sd: sd, L: L, T: T, bw: bw, bh: bh, mw: b.style.maxWidth, ok: fits && !hit(rc, avoid) && !hit(rc, [body]), fits: fits });
      }
      var o = null; for (k = 0; k < 3; k++) if (opts[k].ok) { o = opts[k]; break; }
      if (!o) for (k = 0; k < 3; k++) if (opts[k].fits) { o = opts[k]; break; }
      if (!o) { o = opts[0]; var al = s.x + o.L; if (al < pad) o.L += pad - al; if (s.x + o.L + o.bw > vw - pad) o.L -= s.x + o.L + o.bw - (vw - pad); }
      b.style.maxWidth = o.mw; b.style.left = o.L.toFixed(1) + "px"; b.style.top = o.T.toFixed(1) + "px";
      b.classList.toggle("r", o.sd === "r"); b.classList.toggle("l", o.sd === "l"); b.classList.toggle("t", o.sd === "t");
      b.style.setProperty("--by", Math.max(14, Math.min(o.bh - 14, H * 0.30 - o.T)).toFixed(1) + "px");
    }
    var cx = s.x + W / 2, p = this.pills, pw = p.offsetWidth;
    var pl = Math.max(pad, Math.min(cx - pw / 2, vw - pw - pad));
    p.style.marginLeft = (pl - (cx - pw / 2)).toFixed(1) + "px";
  };

  // 화면 밖으로 나가지 않게 (알약까지 포함)
  Guide.prototype.clamp = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    s.x = Math.max(-this.W * 0.2, Math.min(s.x, vw - this.W * 0.8));
    s.y = Math.max(-this.H * 0.05, Math.min(s.y, vh - this.H - 44));
  };

  Guide.prototype.poke = function () {
    if (this.s.state === "held" || this.s.state === "dizzy") return;
    var s = this.s; s.tx = null; s.onArrive = null; s.vx = s.vy = 0; s.state = "rest"; s.until = now() + 2200;
    this.setFace("surprised"); var self = this;
    setTimeout(function () { if (self.s.state === "rest") self.setFace("happy", 1400); }, 280);
    this.jump(9, 260);
    this.say(pick(this.o.pokeLines), 2400); this.voice("poke");
  };

  Guide.prototype.jump = function (h, ms) { this._jump = { t0: now(), h: h, ms: ms }; };

  Guide.prototype.pickUp = function () {
    this.stopListen(); this.closeSheet(); this.hush();
    var s = this.s; s.state = "held"; s.tx = null; s.onArrive = null; s.vx = s.vy = 0;
    this.ai.classList.add("held"); this.ai.classList.remove("dizzy");
    this.setFace("surprised"); this.say(pick(this.o.liftLines), 60000);
    var self = this; clearInterval(this._lt);
    this._lt = setInterval(function () { if (self.s.state === "held") self.say(pick(self.o.liftLines), 60000); }, 1800);
  };

  // 놓으면 털썩 내려앉고 어질어질
  Guide.prototype.drop = function () {
    clearInterval(this._lt);
    var s = this.s; this.ai.classList.remove("held");
    s.state = "fall"; s.fallV = 0; s.floor = Math.min(this.vh() - this.H - 44, s.y + Math.max(0, Math.min(90, this.vh() - this.H - 44 - s.y)));
    this.bubble.classList.remove("on");
  };

  Guide.prototype.dizzy = function () {
    var s = this.s, self = this; s.state = "dizzy"; s.until = now() + 2400; s.dzT = now();
    this.ai.classList.add("dizzy"); this.setFace("sad"); this.say(pick(this.o.dizzyLines), 2200);
    setTimeout(function () {
      self.ai.classList.remove("dizzy");
      if (self.s.state === "dizzy") { self.s.state = "rest"; self.s.until = now() + 1200; self.setFace("happy", 1200); self.say("휴, 이제 괜찮아요!", 1800); }
    }, 2400);
  };

  // 두 번 터치: 그 자리에 서서 듣기
  Guide.prototype.listen = function () {
    var self = this, s = this.s, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (s.state === "held") return;
    if (!SR) { this.say(this.o.noMicLine, 2600); this.openTalk(); return; }
    this.stopListen(); s.state = "listen"; s.tx = null; s.onArrive = null; s.vx = s.vy = 0;
    this.ai.classList.add("listen"); this.setFace("listen"); this.say(this.o.listenLine, 12000); this.voice("listen");
    var rec; try { rec = new SR(); } catch (e) { this.stopListen(); this.openTalk(); return; }
    this._rec = rec; rec.lang = "ko-KR"; rec.interimResults = false; rec.maxAlternatives = 1;
    var heard = false;
    rec.onresult = function (e) { heard = true; var t = e.results[0][0].transcript; self.stopListen(); self.ask(t); };
    rec.onerror = function () { if (!heard) { self.stopListen(); self.say("잘 못 들었어요. 한 번 더 두 번 눌러 주세요", 2600); self.setFace("sad", 1600); self.voice("miss"); } };
    rec.onend = function () { if (!heard && self.s.state === "listen") { self.stopListen(); self.say("괜찮아요, 천천히 말씀하세요", 2400); self.voice("miss"); } };
    try { rec.start(); } catch (e) { this.stopListen(); this.openTalk(); }
  };

  Guide.prototype.stopListen = function () {
    if (this._rec) { try { this._rec.abort(); } catch (e) {} this._rec = null; }
    this.ai.classList.remove("listen");
    if (this.s.state === "listen") { this.s.state = "rest"; this.s.until = now() + 1500; this.setFace("idle"); }
  };

  // 질문에 답하기: guide-config.js 의 faq 키워드로 고른다 (지어내지 않음, 없으면 fallback)
  var SENSITIVE = /(비밀번호|비번|패스워드|password|카드\s*번호|카드번호|cvc|인증\s*번호|otp|계좌\s*번호|주민\s*번호|대신\s*결제|결제\s*해\s*줘|송금)/i;
  Guide.prototype.ask = function (text) {
    var q = norm(text), best = null, score = 0, self = this;
    text = null; // 들은 말·적은 말은 저장하지 않음
    if (SENSITIVE.test(q)) { this.s.state = "rest"; this.s.until = now() + 4000; this.setFace("think", 2400); this.say(this.o.sensitiveLine, 4200); this.pOpen.style.display = "none"; return; }
    (this.o.faq || []).forEach(function (f) {
      var sc = 0; (f.keys || []).forEach(function (k) { if (q.indexOf(norm(k)) >= 0) sc += norm(k).length; });
      if (sc > score) { score = sc; best = f; }
    });
    this.s.state = "rest"; this.s.tx = null; this.s.until = now() + 6000;
    this.setFace("think"); this.say("음…", 900);
    setTimeout(function () {
      var p = self.pOpen;
      if (best && best.target && self.goTo(best.target, function () { self.answer(best); })) return;
      if (best) {
        self.answer(best);
      } else { self.setFace("think", 2400); self.say(self.o.fallback, 3600); p.style.display = "none"; }
      self.fit();
    }, 650);
  };
  Guide.prototype.answer = function (best) {
    var self = this, p = this.pOpen;
    var ms = Math.max(3200, best.answer.length * 110);
    this.setFace("happy", 2400); this.say(best.answer, ms);
    this.s.until = now() + ms + 2500; // 말하는 동안은 그 자리(버튼 옆)에 머무름
    var beside = false; try { beside = !!(best.target && document.querySelector(best.target)); } catch (x) {}
    if (best.href && !beside) { p.setAttribute("data-href", safeHref(best.href)); p.textContent = best.hrefLabel || "열기"; p.style.display = ""; clearTimeout(this._pt); this._pt = setTimeout(function () { p.style.display = "none"; self.fit(); }, 12000); }
    else p.style.display = "none";
    this.fit();
  };

  // 버튼 옆으로 가서 안내 (버튼을 가리지 않는 자리, 오른쪽 → 왼쪽 → 아래 순)
  Guide.prototype.goTo = function (sel, done) {
    var e = null; try { e = document.querySelector(sel); } catch (x) {}
    if (!e) return false;
    var self = this, r0 = e.getBoundingClientRect();
    if (!this.box && (r0.top < 0 || r0.bottom > window.innerHeight)) { try { e.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" }); } catch (x) {} }
    this.say("이쪽이에요!", 1400); this.setFace("happy");
    setTimeout(function () {
      self._ar = 0;
      var r = e.getBoundingClientRect(), b = self.boxOffset(), vw = self.vw(), vh = self.vh(), W = self.W, H = self.H;
      var L = r.left - b.left, T = r.top - b.top, y = Math.max(8, Math.min(vh - H - 44, T + r.height / 2 - H * 0.62));
      var cands = [[L + r.width + 4 - W * 0.2, y], [L - W * 0.8 - 4, y], [L + r.width / 2 - W / 2, T + r.height + 8 - H * 0.04]];
      var spot = null;
      for (var i = 0; i < cands.length; i++) { var c = cands[i]; if (c[0] >= -W * 0.2 && c[0] <= vw - W * 0.8 && c[1] >= -H * 0.05 && c[1] <= vh - H - 44 && self.free(c[0], c[1])) { spot = c; break; } }
      if (!spot) { done(); return; }
      self.walkTo(spot[0], spot[1], function () {
        self.turnTarget = (L + r.width / 2 < self.s.x + W / 2) ? 7 : 1; // 버튼 쪽을 살짝 보기
        setTimeout(function () { self.turnTarget = 0; }, 900);
        done();
      });
    }, r0.top < 0 || r0.bottom > window.innerHeight ? 450 : 60);
    return true;
  };

  Guide.prototype.openSheet = function (html, label) {
    var sh = this.sheet; sh.innerHTML = '<div class="grab"></div>' + html; sh.setAttribute("aria-label", label);
    this.veil.classList.add("on"); sh.classList.add("on"); this._sheet = true; this.bubble.classList.remove("on");
    this.s.state = "rest"; this.s.tx = null; this.s.vx = this.s.vy = 0; this.s.until = now() + 60000;
  };
  Guide.prototype.closeSheet = function () {
    if (!this._sheet) return; this._sheet = false;
    this.veil.classList.remove("on"); this.sheet.classList.remove("on");
    this.s.until = now() + 1500;
  };

  Guide.prototype.openShortcuts = function () {
    var items = (this.o.shortcuts || []).map(function (c) {
      return '<a href="' + esc(safeHref(c.href)) + '"><span>' + esc(c.label) + (c.note ? "<small>" + esc(c.note) + "</small>" : "") + "</span></a>";
    }).join("");
    this.openSheet("<h2>바로가기</h2><p class=\"sub\">" + esc(this.o.name) + "가 안내해 드릴게요</p><div class=\"list\">" +
      (items || '<p class="sub">아직 등록된 바로가기가 없어요</p>') + "</div>", "바로가기");
    this.setFace("happy", 1500);
  };

  Guide.prototype.openTalk = function () {
    var self = this;
    var chips = (this.o.faq || []).slice(0, 4).map(function (f, i) { return '<button type="button" data-i="' + i + '">' + esc(f.chip || f.keys[0]) + "</button>"; }).join("");
    this.openSheet("<h2>텍스트로 말하기</h2><p class=\"sub\">궁금한 것을 적어 주세요</p>" +
      '<form><input type="text" enterkeyhint="send" placeholder="예: 아이폰에 설치하려면?" aria-label="질문 입력" maxlength="120"><button class="send" type="submit">보내기</button></form>' +
      (chips ? '<div class="chips">' + chips + "</div>" : ""), "텍스트로 말하기");
    var f = this.sheet.querySelector("form"), inp = this.sheet.querySelector("input");
    f.addEventListener("submit", function (e) { e.preventDefault(); var t = inp.value.trim(); if (!t) return; self.closeSheet(); self.ask(t); });
    Array.prototype.forEach.call(this.sheet.querySelectorAll(".chips button"), function (b) {
      b.addEventListener("click", function () { var it = self.o.faq[+b.getAttribute("data-i")]; self.closeSheet(); self.ask((it.keys || []).join(" ")); });
    });
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 240);
  };

  // 스스로 걷기: 가까운 곳으로 휘어 걷고, 쉬고, 두리번
  Guide.prototype.wander = function () {
    var s = this.s, vw = this.vw(), vh = this.vh();
    if (reduced || this._sheet) { s.until = now() + 8000; return; }
    var r = Math.random(), self = this;
    if (r < 0.55 || !this.free(s.x, s.y)) {
      var reach = Math.max(90, Math.min(vw, vh) * 0.45);
      for (var i = 0; i < 16; i++) { // 버튼을 가리지 않는 자리만 고름
        var a = Math.random() * Math.PI * 2, d = reach * (0.3 + Math.random() * 0.7);
        var tx = Math.max(8, Math.min(vw - this.W - 8, s.x + Math.cos(a) * d));
        var ty = Math.max(this.H * 0.2, Math.min(vh - this.H - 52, s.y + Math.sin(a) * d * 0.6));
        if (this.free(tx, ty)) { this.walkTo(tx, ty); return; }
      }
      s.until = now() + 1500;
    } else if (r < 0.70) { // 두리번: 옆을 한 번 보고 돌아옴(몸 비틀기 반복 없음)
      this.turnTarget = Math.random() < 0.5 ? 1 : 7; s.until = now() + 2200;
      setTimeout(function () { self.turnTarget = 0; }, 1100);
    } else if (r < 0.82) { this.setFace("think", 1800); s.until = now() + 2200; }
    else if (r < 0.92) { this.setFace("happy", 1200); this.jump(6, 240); s.until = now() + 1800; }
    else { s.until = now() + 1500 + Math.random() * 1500; }
  };

  // 터치한 곳으로: 발이 그 자리에 닿게. 그 자리가 버튼 위면 가장 가까운 빈자리로
  Guide.prototype.goPoint = function (cx, cy) {
    var s = this.s; if (this._sheet || s.state === "held" || s.state === "fall" || s.state === "land" || s.state === "dizzy" || s.state === "listen") return;
    var b = this.boxOffset(), vw = this.vw(), vh = this.vh(), W = this.W, H = this.H;
    var cl = function (x, y) { return [Math.max(-W * 0.2, Math.min(vw - W * 0.8, x)), Math.max(-H * 0.05, Math.min(vh - H - 44, y))]; };
    var p = cl(cx - b.left - W / 2, cy - b.top - H * 0.92);
    if (!this.free(p[0], p[1])) {
      var best = null;
      for (var r = 20; r <= 200 && !best; r += 20) for (var a = 0; a < 16; a++) {
        var q = cl(p[0] + Math.cos(a * Math.PI / 8) * r, p[1] + Math.sin(a * Math.PI / 8) * r);
        if (this.free(q[0], q[1])) { best = q; break; }
      }
      if (!best) return; p = best;
    }
    if (Math.abs(p[0] - s.x) < 6 && Math.abs(p[1] - s.y) < 6) return;
    this.hush(); this.setFace("happy", 900);
    this.walkTo(p[0], p[1]);
  };

  // 목적지를 보고 먼저 방향을 맞춘 뒤 출발. 멀면 뛰고 가까우면 걷는다
  Guide.prototype.walkTo = function (x, y, done) {
    var s = this.s; s.tx = x; s.ty = y; s.onArrive = done || null; s.vx = s.vy = 0;
    var dx = x - s.x, dy = y - s.y, dd = Math.sqrt(dx * dx + dy * dy); s.run = dd > 200;
    s.spd = s.run ? Math.min(280, Math.max(150, dd / 2.5)) : 70; // 멀수록 빨리 (최대 약 3초 안에 도착)
    s.wantDir = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;
    s.state = "turning";
  };

  Guide.prototype.loop = function () {
    var self = this;
    var tick = function () { if (self.dead) return; self.step(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };

  Guide.prototype.step = function () {
    var s = this.s, t = now(), dt = Math.min(0.05, (t - s.prevT) / 1000); s.prevT = t;
    var lift = 0, tilt = 0, sq = 1, speed = s.spd || 70;

    if (s.state === "turning") {
      this.turn(s.wantDir, t);
      if (this.dirI === s.wantDir || reduced) { s.state = "walk"; }
    } else if (s.state === "walk" && s.tx != null) {
      var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
      var want = speed * Math.min(1, d / 60), ux = d ? dx / d : 0, uy = d ? dy / d : 0;
      s.vx += (ux * want - s.vx) * Math.min(1, dt * 4); s.vy += (uy * want - s.vy) * Math.min(1, dt * 4);
      s.x += s.vx * dt; s.y += s.vy * dt;
      var v = Math.sqrt(s.vx * s.vx + s.vy * s.vy); s.phase += v * dt / 26;
      if (v > 12) { var ang = Math.atan2(s.vx, s.vy); this.turn((Math.round(ang / (Math.PI / 4)) + 8) % 8, t); }
      if (d < 2) {
        s.state = "rest"; s.tx = null; s.vx = s.vy = 0; s.run = false; s.until = t + 1800 + Math.random() * 2200;
        var cb = s.onArrive; s.onArrive = null; if (cb) cb();
      }
      // 걸음: 위아래 통통 + 가는 쪽으로 살짝 기울기(좌우로 비틀지 않음). 뛸 때는 더 빠르고 높게
      if (!reduced) { var k = Math.min(1, v / speed), p = (s.phase * (s.run ? 0.7 : 0.5)) % 1; lift = Math.sin(p * Math.PI) * (s.run ? 10 : 6) * k; tilt = Math.max(-1, Math.min(1, s.vx / 150)) * (s.run ? 6 : 3); sq = 1 - (p < 0.1 || p > 0.9 ? 0.05 : 0) * k; }
    } else if (s.state === "held") {
      // 들려 있을 때: 흔들리는 추처럼 기울었다 돌아옴 + 발버둥
      s.tiltV += (-s.tilt * 60 - s.tiltV * 7) * dt; s.tilt += s.tiltV * dt; s.tilt = Math.max(-28, Math.min(28, s.tilt));
      tilt = s.tilt; lift = 0;
    } else if (s.state === "fall") {
      s.fallV += 2400 * dt; s.y += s.fallV * dt;
      if (s.y >= s.floor) { s.y = s.floor; s.state = "land"; s.landT = t; }
      tilt = s.tilt *= 0.9;
    } else if (s.state === "land") {
      var e = (t - s.landT) / 220; sq = 1 - 0.14 * Math.sin(Math.min(1, e) * Math.PI);
      if (e >= 1) this.dizzy();
    } else if (s.state === "dizzy") {
      var w = (t / 1000) * 6, ez = Math.max(0, 1 - (t - (s.dzT || t)) / 900); tilt = reduced ? 0 : Math.sin(w) * 6 * ez; lift = 0; // 한두 번 휘청이고 멈춤
      for (var i = 0; i < this.stars.length; i++) {
        var a = w * 0.9 + i * 2.094, st = this.stars[i];
        st.style.transform = "translate(" + (Math.cos(a) * 30).toFixed(1) + "px," + (Math.sin(a) * 8).toFixed(1) + "px)";
        st.style.opacity = (0.55 + 0.45 * Math.sin(a)).toFixed(2);
      }
    } else {
      if ((s.state === "rest") && t > s.until && !this._sheet) this.wander();
      else if (s.state === "rest" && !this._sheet && t - (this._fc || 0) > 700) { this._fc = t; if (!this.free(s.x, s.y)) s.until = 0; }
      if (!reduced) sq = 1 + Math.sin(t / 900) * 0.012; // 숨쉬기
      s.tilt *= 0.9;
    }
    if (s.state !== "walk" && s.state !== "turning") this.turn(this.turnTarget || 0, t); // 멈추면 정면(또는 보는 쪽)으로 천천히
    if (this._press) { var pe = (t - this._press) / 180; if (pe >= 1) this._press = 0; else sq *= 1 - 0.06 * Math.sin(pe * Math.PI); }
    if (this._jump) { var j = (t - this._jump.t0) / this._jump.ms; if (j >= 1) this._jump = null; else lift += Math.sin(j * Math.PI) * this._jump.h; }

    this.clamp();
    this.fig.style.transform = "translateY(" + (-lift).toFixed(1) + "px) rotate(" + tilt.toFixed(2) + "deg) scale(" + (2 - sq).toFixed(3) + "," + sq.toFixed(3) + ")";
    this.shadowEl.style.transform = "translateY(" + lift.toFixed(1) + "px) scale(" + Math.max(0.5, 1 - lift / 40).toFixed(3) + ")";
    this.shadowEl.style.opacity = s.state === "held" ? "0" : "1";
    this.ai.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px)";
    this.fit();
  };

  Guide.prototype.hide = function () { this.host.style.display = "none"; };
  Guide.prototype.show = function () { this.host.style.display = ""; };
  Guide.prototype.remove = function () { this.dead = true; this.stopListen(); this.host.remove(); };

  var current = null;
  window.DaepaDongchimi = {
    start: function (cfg) { if (current) current.remove(); current = new Guide(cfg || window.DONGCHIMI_GUIDE || {}); return current; },
    get: function () { return current; }
  };

  // 설정(window.DONGCHIMI_GUIDE)이 있으면 자동 시작. 자동 시작을 끄려면 script 태그에 data-manual
  if (!(script && script.hasAttribute("data-manual"))) {
    var go = function () { window.DaepaDongchimi.start(window.DONGCHIMI_GUIDE || {}); };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }
})();
