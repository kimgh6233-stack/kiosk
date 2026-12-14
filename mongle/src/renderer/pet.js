// 몽글이 움직임·표정·말풍선
(() => {
  const bridge = window.mongleBridge || { setIgnoreMouse() {}, on() {} }; // 브라우저 미리보기용 대체
  const params = new URLSearchParams(location.search);

  const PET_W = 100;
  const PET_H = 166;
  const SPEED = 72;        // 초당 이동 거리(px)
  const STEP_MS = 460;     // 깡총 한 번 걸리는 시간
  const HOP_PX = 12;       // 깡총 높이
  const MONOLOGUE = ['몽글', '산책 중', '몽글몽글', '잠깐 쉬어 갈게요'];

  const pet = document.getElementById('pet');
  const flip = document.getElementById('flip');
  const hop = document.getElementById('hop');
  const shadow = document.getElementById('ground-shadow');
  const bubble = document.getElementById('bubble');
  hop.innerHTML = window.MONGLE_SVG;
  const svg = hop.querySelector('svg');
  // 토끼 후드 표정 그림(폰과 같은 파일)이 있으면 그림으로, 없으면 SVG
  let faceImg = null;
  const FACE_DIR = '../../phone/faces/';
  (() => {
    const probe = new Image();
    probe.onload = () => {
      faceImg = document.createElement('img');
      faceImg.className = 'mongle-img';
      faceImg.alt = '';
      faceImg.src = FACE_DIR + 'idle.png';
      svg.style.display = 'none';
      hop.appendChild(faceImg);
    };
    probe.src = FACE_DIR + 'idle.png';
  })();

  const view = () => ({ w: window.innerWidth, h: window.innerHeight });

  const state = {
    x: 0, y: 0, tx: 0, ty: 0,
    mode: 'rest',          // walk | rest | react | drag
    restUntil: 0,
    walkEnabled: params.get('still') !== '1',
    face: 'idle',
    faceUntil: 0,
    stepPhase: 0,
  };

  // ---------- 표정 ----------
  function setFace(name, holdMs = 0) {
    state.face = name;
    state.faceUntil = holdMs ? performance.now() + holdMs : 0;
    svg.classList.remove('face-idle', 'face-listen', 'face-think', 'face-happy', 'face-sad', 'face-surprised');
    svg.classList.add('face-' + name);
    if (faceImg) faceImg.src = FACE_DIR + name + '.png';
  }

  function scheduleBlink() {
    setTimeout(() => {
      if (state.face === 'idle') {
        svg.classList.add('blink');
        setTimeout(() => svg.classList.remove('blink'), 130);
      }
      scheduleBlink();
    }, 2400 + Math.random() * 3200);
  }

  // ---------- 말풍선 ----------
  let bubbleTimer = null;
  function say(text, ms = 2600) {
    bubble.textContent = text;
    bubble.classList.add('show');
    placeBubble();
    clearTimeout(bubbleTimer);
    if (ms > 0) bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
  }

  function placeBubble() {
    if (!bubble.classList.contains('show')) return;
    const { w } = view();
    const bw = bubble.offsetWidth;
    const bh = bubble.offsetHeight;
    const cx = state.x + PET_W / 2;
    let left = Math.round(cx - bw / 2);
    left = Math.max(8, Math.min(w - bw - 8, left));
    const below = state.y < bh + 18;
    const top = below ? state.y + PET_H + 14 : state.y - bh - 10;
    bubble.classList.toggle('below', below);
    bubble.style.left = left + 'px';
    bubble.style.top = Math.round(top) + 'px';
    const tail = Math.max(18, Math.min(bw - 18, cx - left));
    bubble.style.setProperty('--tail-x', tail + 'px');
  }

  // ---------- 이동 ----------
  function bounds() {
    const { w, h } = view();
    return { minX: 8, maxX: w - PET_W - 8, minY: 60, maxY: h - PET_H - 10 };
  }

  function pickTarget() {
    const b = bounds();
    // 너무 멀리 가지 않도록 현재 위치 근처 위주로 고름
    const range = Math.min(520, b.maxX - b.minX);
    state.tx = clamp(state.x + (Math.random() * 2 - 1) * range, b.minX, b.maxX);
    state.ty = clamp(state.y + (Math.random() * 2 - 1) * range * 0.45, b.minY, b.maxY);
    flip.classList.toggle('left', state.tx < state.x);
  }

  function startRest(now) {
    state.mode = 'rest';
    pet.classList.remove('walking');
    state.restUntil = now + 2500 + Math.random() * 3800;
    if (Math.random() < 0.35) {
      setTimeout(() => {
        if (state.mode === 'rest') say(MONOLOGUE[Math.floor(Math.random() * MONOLOGUE.length)], 2200);
      }, 500);
    }
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function render() {
    pet.style.transform = `translate(${Math.round(state.x)}px, ${Math.round(state.y)}px)`;
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (state.faceUntil && now > state.faceUntil) {
      state.faceUntil = 0;
      if (state.mode === 'react') startRest(now);
      setFace('idle');
    }

    let lift = 0, sx = 1, sy = 1;
    if (state.mode === 'walk') {
      const dx = state.tx - state.x;
      const dy = state.ty - state.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) {
        startRest(now);
      } else {
        const stepLen = Math.min(dist, SPEED * dt);
        state.x += (dx / dist) * stepLen;
        state.y += (dy / dist) * stepLen;
        state.stepPhase = (state.stepPhase + (dt * 1000) / STEP_MS) % 1;
        const p = state.stepPhase;
        lift = Math.sin(Math.PI * p) * HOP_PX;
        if (p < 0.1 || p > 0.92) { sx = 1.05; sy = 0.94; }   // 착지할 때 살짝 눌림
        else if (p > 0.3 && p < 0.7) { sx = 0.97; sy = 1.03; } // 공중에선 살짝 늘어남
      }
    } else if (state.mode === 'rest') {
      // 숨 쉬듯 아주 작게 부풀기
      const breath = Math.sin(now / 520) * 0.012;
      sx = 1 + breath; sy = 1 - breath;
      if (state.walkEnabled && now > state.restUntil) {
        pickTarget();
        state.mode = 'walk';
        state.stepPhase = 0;
        pet.classList.add('walking');
      }
    }

    hop.style.transform = `translateY(${-lift}px) scale(${sx}, ${sy})`;
    const s = 1 - lift / (HOP_PX * 3.2);
    shadow.style.transform = `scale(${s})`;
    shadow.style.opacity = String(0.55 + 0.45 * s);
    render();
    placeBubble();
    requestAnimationFrame(tick);
  }

  // ---------- 클릭 통과 전환 ----------
  // 창 전체가 화면을 덮고 있어 평소엔 클릭이 뒤로 통과됨. 몽글이 위에서만 클릭을 받음
  let ignoring = true;
  function setIgnore(v) {
    if (v === ignoring) return;
    ignoring = v;
    bridge.setIgnoreMouse(v);
  }
  function overPet(ev) {
    const r = pet.getBoundingClientRect();
    const padX = 14, padTop = 6; // 투명한 가장자리는 통과
    return ev.clientX > r.left + padX && ev.clientX < r.right - padX &&
           ev.clientY > r.top + padTop && ev.clientY < r.bottom;
  }
  document.addEventListener('mousemove', (ev) => {
    if (state.mode === 'drag') return;
    setIgnore(!overPet(ev));
  });

  // ---------- 클릭(표정 변화)·끌기 ----------
  let down = null;
  pet.addEventListener('pointerdown', (ev) => {
    down = { x: ev.clientX, y: ev.clientY, ox: state.x, oy: state.y, t: performance.now(), moved: false };
    pet.setPointerCapture(ev.pointerId);
  });
  pet.addEventListener('pointermove', (ev) => {
    if (!down) return;
    const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 5) {
      down.moved = true;
      state.mode = 'drag';
      pet.classList.add('dragging');
      pet.classList.remove('walking');
      setFace('surprised');
      setIgnore(false);
    }
    if (down.moved) {
      const b = bounds();
      state.x = clamp(down.ox + dx, b.minX, b.maxX);
      state.y = clamp(down.oy + dy, b.minY, b.maxY);
    }
  });
  pet.addEventListener('pointerup', (ev) => {
    if (!down) return;
    const wasDrag = down.moved;
    down = null;
    pet.classList.remove('dragging');
    if (wasDrag) {
      setFace('happy', 900);
      state.mode = 'react';
      say('몽글', 1400);
    } else {
      reactToClick();
    }
    setIgnore(!overPet(ev));
  });

  const CLICK_LINES = ['몽글!', '안녕하세요', '불렀어요?'];
  let clickCount = 0;
  function reactToClick() {
    state.mode = 'react';
    pet.classList.remove('walking');
    clickCount += 1;
    // 너무 자주 누르면 시무룩
    if (clickCount >= 6) {
      setFace('sad', 1800);
      say('살살 눌러 주세요', 1800);
      clickCount = 0;
      return;
    }
    setFace('surprised', 0);
    setTimeout(() => {
      setFace('happy', 1500);
      say(CLICK_LINES[Math.floor(Math.random() * CLICK_LINES.length)], 1700);
    }, 380);
  }
  setInterval(() => { clickCount = Math.max(0, clickCount - 1); }, 2500);

  // ---------- 메인 프로세스 신호 ----------
  bridge.on('face', (name) => {
    state.mode = 'react';
    pet.classList.remove('walking');
    setFace(name, 3200);
  });
  bridge.on('toggle-walk', () => {
    state.walkEnabled = !state.walkEnabled;
    say(state.walkEnabled ? '다시 산책할게요' : '여기서 쉴게요', 1800);
    if (!state.walkEnabled && state.mode === 'walk') startRest(performance.now());
  });
  bridge.on('summon', () => {
    // ③단계에서 음성 인식과 연결할 자리
    state.mode = 'react';
    pet.classList.remove('walking');
    setFace('surprised');
    setTimeout(() => { setFace('listen', 2600); say('부르셨어요? 몽글', 2600); }, 260);
  });

  // ---------- 시작 ----------
  const { w, h } = view();
  const b = bounds();
  state.x = clamp(Number(params.get('x')) || w * 0.6, b.minX, b.maxX);
  state.y = clamp(Number(params.get('y')) || h - PET_H - 40, b.minY, b.maxY);
  if (params.get('face')) setFace(params.get('face'));
  if (params.get('say')) say(params.get('say'), 0);
  render();
  startRest(performance.now());
  state.restUntil = performance.now() + 1200;
  scheduleBlink();
  requestAnimationFrame(tick);
})();
