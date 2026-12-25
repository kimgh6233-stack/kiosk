// v242: 실제 아이폰 제보(2026-12-25 23:05 이우 기록) 홈센터 '닫기' 버튼 가림 수정.
//  원인: 홈센터 시트(.sheet)가 스크롤 상자라 제목 줄(.sheet-head)이 스크롤과 함께
//        화면 위로 사라지고, 오른쪽 위 버전 배지가 닫기 자리에 겹쳐 보였다.
//  수정: 제목 줄을 시트 맨 위에 붙여(sticky) 스크롤해도 '닫기'가 항상 보이게 하고,
//        홈센터가 열린 동안 버전 배지를 숨기며, 닫기 버튼을 48px 이상으로 키운다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix242) return;
  window.__fix242 = true;
  const style = document.createElement('style');
  style.id = 'dc-fix242';
  style.textContent = `
    html body #settings .sheet { max-height: 94dvh !important; }
    html body #settings .sheet-head {
      position: sticky !important; top: -22px !important; z-index: 5 !important;
      margin: -22px -22px 14px !important; padding: calc(env(safe-area-inset-top, 0px) + 16px) 22px 12px !important;
      background: var(--ivory, #fffdf6) !important; border-radius: 26px 26px 0 0 !important;
    }
    @media (max-width: 430px) {
      html body #settings .sheet-head { margin-inline: -18px !important; padding-inline: 18px !important; }
    }
    html body #settings #close-settings {
      flex: none !important; min-width: 64px !important; min-height: 48px !important;
      padding: 0 14px !important; border-radius: 999px !important;
      background: rgba(29, 36, 32, 0.07) !important;
    }
    html body.settings-open #dc-version-badge { display: none !important; }
  `;
  document.head.appendChild(style);
  window.__fix242 = { version: 242 };
})();
