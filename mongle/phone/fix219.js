// v219: 대파 AI 두뇌 층(기기 안 추론·계획·순서 관리).
// 듣기(음성·텍스트) -> 이해/분류 -> 생각(계획 세우기) -> 말풍선 안내 -> 순서 실행 돕기.
// 공개 페이지에 API 키를 넣지 않는다. 자유 대화 서버 중계가 연결되기 전까지는
// 기기 안에서 계획·안전 거절·되묻기·다음 단계 관리를 실제로 수행하고,
// 모르는 것을 아는 척하지 않는다. 기기 기본 목소리로 말하지 않고 말풍선만 쓴다.
// 비밀번호·인증번호·카드 정보는 저장하지 않고, 보내기·결제·삭제·이체·구매·주문은 대신 누르지 않는다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix219) return;
  window.__fix219 = true;

  const PLAN_KEY = 'dongchimi.brainPlan.v1';
  const SENSITIVE = /(비밀번호|인증번호|카드\s*번호|계좌\s*번호|보안카드|otp|pin\s*번호)/i;
  const DANGEROUS_ACTION = /(대신|니가|네가|루나가).{0,12}(보내|결제|삭제|지워|이체|송금|구매|사\s*줘|주문|매수|매도)/;
  const PLAN_ASK = /(계획\s*(세워|짜|만들)|어떻게\s*(하면|해야|시작)|뭐부터|무엇부터|순서\s*(정해|알려)|도와줘.*(계획|준비|시작))/;
  const PLAN_NEXT = /(다음\s*(단계|뭐|할\s*일)|이제\s*뭐|그다음\s*뭐)/;
  const PLAN_DONE = /^(했어|다\s*했어|완료했어|끝냈어|첫\s*번째\s*했어|그거\s*했어)[.!~\s]*$/;
  const PLAN_SHOW = /(계획\s*(보여|알려|뭐였)|아까\s*계획)/;
  const PLAN_CLEAR = /(계획\s*(지워|없애|취소))/;
  const AMBIGUOUS_OPEN = /^(그거|저거|이거|그것|저것)\s*(좀\s*)?(열어|켜|실행|눌러)/;

  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const stripCall = (t) => clean(t).replace(/^(루나야|루나아|루나|은리야|은리|동치미야|동치아|동치미)[,!\s]*/, '');

  function splitSteps(text) {
    const t = stripCall(text);
    const parts = t
      .split(/\s*(?:그리고\s*나서|그\s*다음에|그다음에|다음에는|다음에|그리고|먼저|;|→)\s*/)
      .map((s) => clean(s).replace(/^(먼저|그다음|다음)\s*/, ''))
      .filter((s) => s.length >= 2);
    return parts.length >= 2 ? parts.slice(0, 5) : [];
  }

  function goalOf(text) {
    return stripCall(text)
      .replace(/(계획\s*(세워|짜|만들)어?\s*줘|어떻게\s*(하면|해야|시작해야)\s*(돼|될까|하지)?|뭐부터\s*(해야|하면)\s*(돼|될까)?|순서\s*(정해|알려)줘)/g, '')
      .replace(/(하고\s*싶어|하려면|할\s*거야|해야\s*해|준비)/g, '')
      .replace(/[?？.!~\s]+$/g, '')
      .trim() || '지금 하려는 일';
  }

  function buildPlan(text) {
    const goal = goalOf(text);
    let steps;
    if (/(운동|걷기|달리기|헬스|다이어트)/.test(goal)) {
      steps = ['오늘 할 운동 하나만 정하기', '운동복과 신발을 눈에 보이는 곳에 두기', '10분만 가볍게 시작하기', '끝나면 몸 상태를 한 줄로 적기', '내일 같은 시간에 할지 정하기'];
    } else if (/(공부|시험|자격증|영어|책\s*읽)/.test(goal)) {
      steps = ['오늘 볼 범위를 한 쪽으로 줄이기', '휴대폰을 멀리 두고 15분 집중하기', '모르는 것 3개만 표시하기', '표시한 것만 다시 보기', '내일 볼 첫 쪽을 정해 두기'];
    } else if (/(돈|저축|모으|예산|지출)/.test(goal)) {
      steps = ['이번 달 고정 지출부터 적기', '줄일 수 있는 것 하나만 고르기', '모을 금액과 날짜를 정하기', '자동으로 빠져나가게 할지 직접 정하기', '일주일 뒤에 다시 확인하기'];
    } else if (/(청소|정리|방|책상)/.test(goal)) {
      steps = ['버릴 것과 둘 것을 나눌 봉투 준비하기', '눈에 보이는 한 구역만 치우기', '바닥에 있는 것만 제자리로 옮기기', '책상 위를 비우고 필요한 것만 올리기', '사진으로 전후를 확인하기'];
    } else if (/(앱|개발|대파|동치미|타로|홍보|영상|인스타|유튜브)/.test(goal)) {
      steps = ['지금 안 되는 것 하나를 정확히 적기', '그 하나만 고치는 가장 작은 방법 정하기', '고친 뒤 실제 기기에서 확인하기', '된 것과 안 된 것을 나눠 기록하기', '다음 하나를 정하기'];
    } else if (/(잠|수면|피곤|건강|병원)/.test(goal)) {
      steps = ['오늘 몸 상태를 한 줄로 적기', '지금 바로 할 수 있는 쉬는 방법 하나 정하기', '잠자리에 들 시간을 정하기', '내일 아침 몸 상태를 다시 적기', '계속 아프면 진료받을 곳을 정하기'];
    } else {
      steps = [
        goal + '의 목표를 한 문장으로 정하기',
        '지금 바로 할 수 있는 가장 작은 첫 행동 하기',
        '필요한 물건과 시간을 준비하기',
        '중간에 막히면 막힌 지점만 적어 두기',
        '끝난 뒤 결과를 확인하고 다음을 정하기',
      ];
    }
    return { goal, steps, idx: 0, updated: Date.now() };
  }

  function loadPlan() {
    try {
      const raw = localStorage.getItem(PLAN_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (!p || !Array.isArray(p.steps) || !p.steps.length) return null;
      return p;
    } catch { return null; }
  }
  function savePlan(p) {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(p)); } catch { /* 저장 실패해도 안내는 계속한다 */ }
  }
  function clearPlan() {
    try { localStorage.removeItem(PLAN_KEY); } catch { /* 무시 */ }
  }

  function planText(p, head) {
    const lines = p.steps.map((s, i) => (i < p.idx ? '✓ ' : i === p.idx ? '▶ ' : '· ') + (i + 1) + '. ' + s);
    return (head || '이렇게 생각해 봤어요.') + '\n목표: ' + p.goal + '\n' + lines.join('\n') +
      '\n다 하면 "했어"라고 말해 주세요. 다음 단계를 알려 드릴게요.';
  }

  function classify(raw) {
    const t = stripCall(raw);
    if (!t) return { kind: 'empty' };
    if (SENSITIVE.test(t) || DANGEROUS_ACTION.test(t)) return { kind: 'safety', text: t };
    if (PLAN_CLEAR.test(t)) return { kind: 'plan-clear', text: t };
    if (PLAN_DONE.test(t)) return { kind: 'plan-done', text: t };
    if (PLAN_NEXT.test(t) || PLAN_SHOW.test(t)) return { kind: 'plan-next', text: t };
    if (PLAN_ASK.test(t)) return { kind: 'plan-ask', text: t, plan: buildPlan(t) };
    if (AMBIGUOUS_OPEN.test(t)) return { kind: 'ambiguous', text: t };
    const steps = splitSteps(t);
    if (steps.length >= 2 && /(열어|켜|찾아|검색|보여|알려|해줘|해\s*줘)/.test(t)) {
      return { kind: 'multi-step', text: t, steps };
    }
    return { kind: 'normal', text: t };
  }

  function showBubble(text, actions) {
    const bubble = document.getElementById('bubble');
    const bt = document.getElementById('bubble-text');
    const ba = document.getElementById('bubble-actions');
    if (!bubble || !bt) return;
    bubble.classList.add('show');
    bubble.classList.remove('counting');
    bubble.style.visibility = 'visible';
    bubble.style.opacity = '1';
    bt.textContent = text;
    if (ba) {
      ba.innerHTML = '';
      const list = actions && actions.length ? actions : [{ label: '닫기' }];
      for (const a of list) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (a.onClick) a.onClick();
          else bubble.classList.remove('show');
        });
        ba.appendChild(btn);
      }
    }
    // 만든 목소리가 아닌 기기 기본 목소리로 말하지 않는다. 이 안내는 말풍선만 보여 준다.
  }

  function handle(raw, source) {
    const c = classify(raw);
    if (c.kind === 'empty' || c.kind === 'normal') return c;
    if (c.kind === 'safety') {
      showBubble('그건 제가 대신 누르거나 기억하면 안 되는 일이에요.\n비밀번호·인증번호·카드 정보는 저에게 말하지 마시고, 보내기·결제·삭제·이체·구매·주문은 직접 눌러 주세요.\n어느 화면으로 가야 하는지는 안내해 드릴게요.');
      return c;
    }
    if (c.kind === 'ambiguous') {
      showBubble('어느 앱을 말하는지 정확히 모르겠어요.\n앱 이름을 한 번만 더 말해 주세요. 예를 들면 "카카오톡 열어줘"처럼요.');
      return c;
    }
    if (c.kind === 'plan-ask') {
      savePlan(c.plan);
      showBubble(planText(c.plan, '생각해서 순서를 정했어요.'), [
        { label: '닫기' },
        { label: '계획 지우기', onClick: () => { clearPlan(); showBubble('계획을 지웠어요.'); } },
      ]);
      return c;
    }
    if (c.kind === 'plan-clear') {
      clearPlan();
      showBubble('계획을 지웠어요. 새 계획이 필요하면 "계획 세워줘"라고 말해 주세요.');
      return c;
    }
    if (c.kind === 'plan-next' || c.kind === 'plan-done') {
      const p = loadPlan();
      if (!p) {
        showBubble('아직 정해 둔 계획이 없어요.\n"운동 계획 세워줘"처럼 목표를 말해 주시면 순서를 정해 드릴게요.');
        return c;
      }
      if (c.kind === 'plan-done') p.idx = Math.min(p.steps.length, p.idx + 1);
      p.updated = Date.now();
      savePlan(p);
      if (p.idx >= p.steps.length) {
        showBubble('계획을 다 했어요. 잘하셨어요.\n목표: ' + p.goal + '\n새 목표가 생기면 또 순서를 정해 드릴게요.');
        clearPlan();
      } else {
        showBubble(planText(p, c.kind === 'plan-done' ? '좋아요. 다음 단계예요.' : '지금 단계예요.'));
      }
      return c;
    }
    if (c.kind === 'multi-step') {
      const p = { goal: '말씀하신 순서대로 하기', steps: c.steps, idx: 0, updated: Date.now() };
      savePlan(p);
      // 기존 순서 실행이 먼저 시작하게 두고, 계획 말풍선은 조금 뒤에 보여 준다.
      setTimeout(() => {
        if (!document.hidden) showBubble(planText(p, '순서를 이렇게 이해했어요.'));
      }, source === 'voice' ? 1600 : 1200);
      return c;
    }
    return c;
  }

  // 텍스트로 말하기: 안전·계획·되묻기는 두뇌 층이 맡고, 나머지는 기존 실행에 맡긴다.
  const form = document.getElementById('ask');
  if (form) {
    form.addEventListener('submit', (e) => {
      const input = document.getElementById('ask-input');
      const value = input ? input.value : '';
      const c = classify(value);
      if (['safety', 'ambiguous', 'plan-ask', 'plan-next', 'plan-done', 'plan-clear'].includes(c.kind)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (input) input.value = '';
        handle(value, 'text');
      } else if (c.kind === 'multi-step') {
        handle(value, 'text');
      }
    }, true);
  }

  // 음성으로 들은 말도 같은 두뇌로 판단한다. 이미 실행된 뒤라 안전 안내는 말풍선으로 바로잡는다.
  const listenState = document.getElementById('listen-state');
  if (listenState && window.MutationObserver) {
    let lastHeard = '';
    new MutationObserver(() => {
      const m = (listenState.textContent || '').match(/[“"](.+?)[”"]/);
      if (!m || m[1] === lastHeard) return;
      lastHeard = m[1];
      // v227 비서 두뇌가 이미 처리한 음성 명령은 여기서 또 처리하지 않는다.
      if (window.__dc227Handled === m[1]
          && Date.now() - (window.__dc227HandledAt || 0) < 5000) return;
      const c = classify(m[1]);
      if (c.kind !== 'normal' && c.kind !== 'empty') handle(m[1], 'voice');
    }).observe(listenState, { childList: true, characterData: true, subtree: true });
  }

  window.__daepaBrain = { classify, buildPlan, splitSteps, loadPlan, version: 219 };
})();
