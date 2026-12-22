// v239: 실기기 제보(2026-12-23 07:32 녹화) "또 이런다 왼쪽으로 가잖아 키면" +
//        "루나가 무슨 마이클잭슨이냐고" 수정.
//  1) 왼쪽으로 걸을 때 오른쪽을 보며 미끄러지던 '문워크'
//     → fix197의 옛 거울 규칙 `#pet[data-view="sideLeft"] #flip{transform:scaleX(-1)}`이
//        유결 8방향 그림(left.webp, 이미 왼쪽을 봄)을 다시 뒤집어 오른쪽을 보게 했다.
//        유결 그림은 방향이 그림 안에 있으므로 sideLeft 거울 뒤집기를 끈다. (app.css v54/v57와 같은 뜻)
//  2) '바로가기, 텍스트로 말하기' 알약: '검색' 버튼 바로 위 가로 정중앙에 고정.
//     (fix238은 유결을 따라가거나 유결을 덮으면 옆으로 비켰다. 이제 가로 위치는 화면 정중앙,
//      세로 위치는 fix238이 계산한 안전 띠(검색 위 16px·독 위 12px) 값을 그대로 쓴다.)
//  3) 유결이 화면 가로 정중앙에 서 있을 때 '머리 위' 말풍선은 화면 가로 정중앙에 맞춘다.
//     (fix238은 그림 알파 상자의 중심을 써서 가운데보다 약 2.8px 왼쪽에 걸쳤다.)
// 앱 첫 시작 위치·정지·걷기 방향은 app.js의 startPet·setDeviceFrame에서 고친다(v239).
(() => {
  if (window.__fix239) return;
  window.__fix239 = true;

  const style = document.createElement('style');
  style.id = 'dc-fix239';
  style.textContent = `
    /* 1) 유결 8방향 그림은 그림 안에 방향이 있다. sideLeft를 거울로 뒤집지 않는다(문워크 방지) */
    html body #pet[data-view="sideLeft"] #flip{ transform: none !important; }
    /* 1b) 유결 그림 상자를 #pet 상자에 꼭 맞춘다.
       (app.css inset 3~4px + fix197 width:100%가 섞여 그림이 몸 상자보다 오른쪽으로 4px 치우쳐 있었다) */
    html body #pet #hop img.mongle-img{
      inset: 0 !important; left: 0 !important; top: 0 !important; right: 0 !important; bottom: 0 !important;
      width: 100% !important; height: 100% !important;
    }
    /* 2) 알약: 검색 버튼 바로 위 가로 정중앙 고정 */
    html body.screen-mode #stage > #guide-pill.dc238-pill.dc239-pill{
      transform: translate3d(var(--dc239-px, 8px), var(--dc239-py, 100px), 0) !important;
    }
    /* 3) 정중앙에 선 유결 머리 위 말풍선은 화면 가로 정중앙에 */
    html body #bubble.dc238-pos.dc239-above.show{
      transform: translate3d(var(--dc239-bx, 0px), var(--dc238-by, 0px), 0) !important;
    }
  `;
  document.head.appendChild(style);

  // 2) 알약: 검색 버튼 바로 위(16px)·독 위(12px) 안전 띠에 가로 정중앙 고정.
  //    fix238의 --dc238-py는 유결이 가운데 서면 '정수리 위'로 넘어가 버려서 쓰지 않고 여기서 직접 정한다.
  function centerPill() {
    const pill = document.getElementById('guide-pill');
    if (!pill) return;
    if (!pill.classList.contains('dc238-pill')) { pill.classList.remove('dc239-pill'); return; }
    const pw = pill.offsetWidth || 170;
    const ph = pill.offsetHeight || 26;
    const bottomLimit = Math.min(innerHeight * 0.813 - 16, innerHeight * 0.8734 - 12);
    const y = Math.round(Math.max(8, bottomLimit - ph));
    const x = Math.round((innerWidth - pw) / 2);
    pill.classList.add('dc239-pill');
    pill.style.setProperty('--dc239-px', x + 'px');
    pill.style.setProperty('--dc239-py', y + 'px');
  }

  // 3) 유결이 화면 가로 정중앙에 있을 때는 '머리 위' 말풍선을 화면 가로 정중앙에 맞춘다
  function centerBubble() {
    const bubble = document.getElementById('bubble');
    if (!bubble) return;
    const on = bubble.classList.contains('show') && bubble.classList.contains('dc238-pos') && bubble.classList.contains('dc238-above');
    if (!on) { bubble.classList.remove('dc239-above'); return; }
    const pet = document.getElementById('pet');
    if (!pet) return;
    const pr = pet.getBoundingClientRect();
    if (!pr.width) return;
    const petCx = pr.left + pr.width / 2;
    if (Math.abs(petCx - innerWidth / 2) > 6) { bubble.classList.remove('dc239-above'); return; }
    const bw = bubble.offsetWidth;
    if (bw < 4) return;
    const stageEl = document.getElementById('stage');
    const sr = stageEl.getBoundingClientRect();
    bubble.classList.add('dc239-above');
    bubble.style.setProperty('--dc239-bx', Math.round((innerWidth / 2 - bw / 2) - sr.left) + 'px');
  }

  // v239: requestAnimationFrame으로 따로 돌지 않는다. fix237guard가 쉬는 동안 rAF를 30fps로
  // 묶어 두어서(전역 lastRun 하나를 여러 rAF 고리가 나눠 씀), rAF 고리를 하나 더 만들면
  // app.js의 tick까지 굶어 유결이 아예 안 그려졌다. 여기서는 setInterval만 쓴다.
  function tick239() {
    try { centerPill(); centerBubble(); } catch (e) { /* 다음 차례에 다시 */ }
  }
  setInterval(tick239, 70);
  addEventListener('resize', tick239);
  addEventListener('orientationchange', tick239);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick239(); });
  tick239();
})();
