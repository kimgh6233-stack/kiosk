// v237: 아이폰 동치미 대파 AI 기본 캐릭터를 무파 → 유결(유결 등급 토끼)로 바꾼 판.
// - 그림: faces3d.js가 유결 16장(yugyeol/*.webp, 384x480)을 가리킨다. fix232(무파 base64 690KB)는 뺐다.
// - 이름: app.js 기본 이름·마이그레이션이 유결이고, 이름표는 '유결'(이름과 등급이 같아 한 번만)로 보인다.
// - 렉: fix237guard.js(쉬는 동안 rAF 30fps·숨김 타이머 건너뛰기), quad.js 루나 네 발 그림 비움,
//        유결 그림 외부 파일(276KB)로 분리, #hop::after 마스크+블렌드 레이어 제거.
// 이 파일은 이름표·그림 대체 텍스트가 옛 값으로 돌아가지 않게 마무리만 한다.
(() => {
  if (window.__fix237) return;
  window.__fix237 = true;

  const name = () => {
    try {
      const saved = localStorage.getItem('dongchimi.petName');
      return (saved && saved.trim()) || '유결';
    } catch (e) { return '유결'; }
  };
  const want = () => { const n = name(); return n === '유결' ? '유결' : n + ' · 은결'; };

  function sync() {
    const plate = document.getElementById('dc-nameplate');
    const label = document.getElementById('pet-name-label');
    const t = want();
    if (label && label.textContent !== t && (!label.textContent || /무파|루나|은결/.test(label.textContent))) label.textContent = t;
    if (plate && plate.textContent !== t) plate.textContent = t;
    const img = document.querySelector('#hop img.mongle-img');
    if (img && img.alt !== name()) img.alt = name();
  }
  sync();
  setInterval(sync, 2000);
})();
