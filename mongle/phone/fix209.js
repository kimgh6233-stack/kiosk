// v209: 루나 크기를 104×120px 하나로 고정한다.
// 폴더·화면 전환·말풍선·입력 때 앞선 수정들의 축소 규칙이 다시 먹지 않게 한다.
// 폴더 안 아이콘으로 가는 복제 루나도 같은 크기를 쓴다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix209) return;
  window.__fix209 = true;

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=209', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.id = 'dc209-fixed-luna-size';
  style.textContent = `
    :root{--dc209-luna-w:104px;--dc209-luna-h:120px}
    /* 기본 크기 하나만 쓴다. 사진 바탕·기기 틀·폴더·입력·말풍선 상태가
       앱 코드의 너비·높이나 앞선 축소 규칙으로 크기를 바꾸지 못하게 한다. */
    #pet,
    body.folder-open #pet,
    body.folder-opening #pet,
    body.page-open #pet,
    body.settings-open #pet,
    body.sensitive-folder #pet,
    body.bubble-open #pet,
    body.show-ask #pet,
    body.typing #pet,
    body.keyboard-open #pet,
    body.screen-mode #pet,
    body.device-frame-on #pet{
      width:var(--dc209-luna-w) !important;
      height:var(--dc209-luna-h) !important;
      min-width:var(--dc209-luna-w) !important;
      max-width:var(--dc209-luna-w) !important;
      min-height:var(--dc209-luna-h) !important;
      max-height:var(--dc209-luna-h) !important;
      aspect-ratio:auto !important;
      scale:1 !important;
      flex:none !important;
      box-sizing:border-box !important;
      transform-origin:50% 100% !important;
      transition:opacity 160ms ease !important;
    }
    /* 폴더 축소 규칙은 위치 이동까지 덮어써서 루나가 작아지고 튀었다.
       앱이 정한 이동·회전만 거울처럼 받아 쓰고, 배율은 아래에서 1로 지운다. */
    body.folder-open #pet,
    body.folder-opening #pet{
      transform:var(--dc209-pet-transform,none) !important;
      opacity:1 !important;
      visibility:visible !important;
    }
    #flip,#hop{
      width:100% !important;height:100% !important;
      min-width:100% !important;max-width:100% !important;
      min-height:100% !important;max-height:100% !important;
      scale:1 !important;box-sizing:border-box !important;
    }
    /* 몸통 호흡·눌림 배율도 크기를 바꾸지 않게 이동·기울임만 남긴다. */
    #hop{transform:var(--dc209-hop-transform,none) !important;transition:none !important}
    #pet img,#pet svg,#pet canvas,
    #hop img.mongle-img,#hop img.mongle-img.quad,#hop svg.mongle{
      inset:0 !important;
      width:100% !important;height:100% !important;
      min-width:100% !important;max-width:100% !important;
      min-height:100% !important;max-height:100% !important;
      object-fit:contain !important;object-position:50% 100% !important;
      scale:1 !important;animation:none !important;
    }
    /* 발걸음은 크기 변화 없이 2px 오르내림만 유지한다. */
    #pet.daepa-moving img{animation:daepa-cat-step 190ms ease-in-out infinite alternate !important}
    /* 폴더 아이콘으로 가는 루나도 본체와 똑같은 104×120px이다.
       기존 복제본의 발 위치를 맞추려고 높이 차이만큼만 위로 올린다. */
    .dc208-luna{
      width:var(--dc209-luna-w) !important;
      height:var(--dc209-luna-h) !important;
      min-width:var(--dc209-luna-w) !important;
      max-width:var(--dc209-luna-w) !important;
      min-height:var(--dc209-luna-h) !important;
      max-height:var(--dc209-luna-h) !important;
      scale:1 !important;
      translate:0 -16px !important;
      object-fit:contain !important;
      object-position:50% 100% !important;
    }
  `;
  document.head.appendChild(style);

  const $ = (s) => document.querySelector(s);

  function badge() {
    let b = document.getElementById('ver-badge');
    if (!b && document.body) {
      b = document.createElement('div');
      b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:10005;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    if (b && b.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver');
    if (v && v.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }

  // scale(x,y)·scale(x)의 크기만 1로 바꾸고, 좌우 방향 부호와 이동·회전은 남긴다.
  // skew도 몸 형태를 바꾸므로 0으로 둔다.
  function fixedTransform(transform) {
    return String(transform || 'none')
      .replace(/scale\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/g,
        (all, x, y) => `scale(${Number(x) < 0 ? -1 : 1}, ${Number(y) < 0 ? -1 : 1})`)
      .replace(/scale\(\s*(-?[\d.]+)\s*\)/g,
        (all, x) => `scale(${Number(x) < 0 ? -1 : 1})`)
      .replace(/scaleX\(\s*(-?[\d.]+)\s*\)/g,
        (all, x) => `scaleX(${Number(x) < 0 ? -1 : 1})`)
      .replace(/scaleY\(\s*(-?[\d.]+)\s*\)/g,
        (all, y) => `scaleY(${Number(y) < 0 ? -1 : 1})`)
      .replace(/skewX\(\s*-?[\d.]+deg\s*\)/g, 'skewX(0deg)')
      .replace(/skewY\(\s*-?[\d.]+deg\s*\)/g, 'skewY(0deg)');
  }

  let lastPetTransform = '';
  let lastHopTransform = '';
  function keepFixedSize() {
    const pet = $('#pet');
    if (pet) {
      const nextPet = fixedTransform(pet.style.transform || 'none');
      if (nextPet !== lastPetTransform) {
        lastPetTransform = nextPet;
        pet.style.setProperty('--dc209-pet-transform', nextPet);
      }
      const hop = $('#hop');
      if (hop) {
        const nextHop = fixedTransform(hop.style.transform || 'none');
        if (nextHop !== lastHopTransform) {
          lastHopTransform = nextHop;
          hop.style.setProperty('--dc209-hop-transform', nextHop);
        }
      }
    }
    // 폴더 복제 루나의 톡 누르기 애니메이션이 scale(.96)로 작아지지 않게 멈춘다.
    document.querySelectorAll('.dc208-luna').forEach((luna) => {
      if (luna.getAnimations) luna.getAnimations().forEach((a) => a.cancel());
    });
    requestAnimationFrame(keepFixedSize);
  }

  badge();
  setInterval(badge, 250);
  requestAnimationFrame(keepFixedSize);
})();
