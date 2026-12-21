// v223: 입력 카드가 열린 typing·keyboard 상태에서도 말풍선 compact를 적용해
// 계획 말풍선이 메모·설정 아이콘을 크게 가리지 않게 한다(피클 2026-12-21 관찰).
// v220: 말풍선이 아이콘을 가리는 정도와 긴 계획 말풍선 잘림을 줄인다.
// 2026-12-20 브라우저 확인에서 말풍선이 폴더·메모·설정 아이콘을 가리고,
// 긴 계획 응답 아래쪽이 잘려 스크롤바가 보였다. 위치를 강제로 옮기면
// 루나를 따라다니는 기존 움직임과 싸우므로, 겹침이 클 때만 말풍선을
// 작게 줄이고 겹침이 풀리면 원래 크기로 되돌린다. 입력·카운트다운·
// 설정·폴더 상태에서는 건드리지 않는다. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix220) return;
  window.__fix220 = true;

  const style = document.createElement('style');
  style.textContent = [
    '#bubble.long{max-width:min(252px,calc(100vw - 24px)) !important}',
    '#bubble.long #bubble-text{max-height:min(54dvh,440px) !important;scrollbar-width:thin}',
    '#bubble.dc220-compact{max-width:min(158px,calc(100vw - 24px)) !important;padding:6px 9px 7px !important}',
    '#bubble.dc220-compact #bubble-text{font-size:12px !important;line-height:1.32 !important}',
    '#bubble.dc220-compact #bubble-actions button{min-height:32px !important;padding:0 10px !important;font-size:12.5px !important}',
  ].join('\n');
  document.head.appendChild(style);

  function overlapRatio(a, b) {
    const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const area = Math.max(1, (b.right - b.left) * (b.bottom - b.top));
    return (x * y) / area;
  }

  function maxIconOverlap(bubbleRect) {
    let worst = 0;
    const icons = document.querySelectorAll('#default-home > button, #page-content button, #folder-grid button');
    for (const icon of icons) {
      const r = icon.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
      worst = Math.max(worst, overlapRatio(bubbleRect, r));
      if (worst >= 0.9) break;
    }
    return worst;
  }

  let compact = false;
  function tick() {
    const bubble = document.getElementById('bubble');
    if (!bubble) return;
    const body = document.body;
    const skip = document.hidden
      || !bubble.classList.contains('show')
      || bubble.classList.contains('has-field')
      || bubble.classList.contains('counting')
      || body.classList.contains('settings-open')
      || body.classList.contains('folder-open');
    if (skip) {
      if (compact) { bubble.classList.remove('dc220-compact'); compact = false; }
      return;
    }
    const ratio = maxIconOverlap(bubble.getBoundingClientRect());
    // 켤 때와 끌 때 기준을 다르게 둬 경계에서 크기가 떨리지 않게 한다.
    if (!compact && ratio >= 0.4) {
      bubble.classList.add('dc220-compact');
      compact = true;
    } else if (compact && ratio <= 0.15) {
      bubble.classList.remove('dc220-compact');
      compact = false;
    }
  }

  setInterval(tick, 300);
  window.__daepaBubbleGuard = { overlapRatio, maxIconOverlap, version: 223 };
})();
