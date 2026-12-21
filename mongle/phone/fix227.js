// v227: 대파 AI 비서·제작 두뇌(기기 안). fix219 계획 층보다 먼저 읽힌다.
// "계획 세워줘·체크리스트 만들어줘·글 써줘·아이디어 줘·요약해줘·할 일 정리해줘"를
// 목적 파악 -> 단계/초안/체크리스트 생성 -> 기기 안 저장 -> "다음 단계"로
// 완료 체크하며 순서 안내까지 수행한다. 외부 AI API 키·개인정보 전송 없이
// 기기 안에서만 만들고, 요약은 준 글에서 중요한 문장을 골라 줄이는 방식이라
// 없는 능력을 있는 척하지 않는다. 보내기·결제·삭제·송금·구매·주문과
// 비밀번호·인증번호·카드 정보는 거절한다. 말풍선+음성 둘 다가 기본이고
// 음성은 기존 한 목소리(fix203 선택·높이·속도)로 첫 문장만 짧게 읽는다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix227) return;
  window.__fix227 = true;
  const KEY = 'dongchimi.assistant.v1';
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const stripCall = (t) => clean(t).replace(
    /^(루나야|루나아|루나|은리야|은리|동치미야|동치아|동치미|몽글아|몽글이)[,!\s]*/, '');
  const flatOf = (t) => stripCall(t).replace(/\s+/g, '');

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function speakShort(text) {
    try {
      const mode = localStorage.getItem('dongchimi-speech-mode') || 'both';
      if (mode === 'bubble') return;
      if (!('speechSynthesis' in window)) return;
      const first = String(text || '').split('\n')[0].slice(0, 70);
      if (!first) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(first);
      u.lang = 'ko-KR'; u.pitch = 1.15; u.rate = 1.02;
      const vs = speechSynthesis.getVoices() || [];
      const ko = vs.filter((v) => /^ko/i.test(v.lang || ''));
      const voice = ko.find((v) => /yuna|sora|seoyeon|female|여성/i.test(v.name)) || ko[0];
      if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function showBubble(text, actions) {
    const b = document.getElementById('bubble');
    const bt = document.getElementById('bubble-text');
    const ba = document.getElementById('bubble-actions');
    if (!b || !bt) return;
    b.classList.add('show');
    b.classList.remove('counting');
    b.style.visibility = 'visible';
    b.style.opacity = '1';
    bt.textContent = text;
    if (ba) {
      ba.innerHTML = '';
      const list = actions && actions.length ? actions : [{ label: '닫기' }];
      list.forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (a.run) a.run(); else b.classList.remove('show');
        });
        ba.appendChild(btn);
      });
    }
    speakShort(text);
  }

  const has = (s, keys) => keys.some((k) => s.includes(k));
  function stepsFor(goal) {
    if (has(goal, ['운동', '걷기', '달리기', '헬스', '다이어트']))
      return ['오늘 할 운동 하나만 정하기', '운동복과 신발을 눈에 보이는 곳에 두기',
        '10분만 가볍게 시작하기', '끝나면 몸 상태를 한 줄로 적기', '내일 같은 시간에 할지 정하기'];
    if (has(goal, ['공부', '시험', '자격증', '영어', '책']))
      return ['오늘 볼 범위를 한 쪽으로 줄이기', '휴대폰을 멀리 두고 15분 집중하기',
        '모르는 것 3개만 표시하기', '표시한 것만 다시 보기', '내일 볼 첫 쪽을 정해 두기'];
    if (has(goal, ['여행', '제주', '부산', '해외', '휴가']))
      return ['날짜와 함께 갈 사람 정하기', '갈 곳 3곳만 먼저 고르기',
        '이동 방법과 숙소 후보 적어 두기', '짐 목록을 체크리스트로 만들기',
        '출발 전날 예약과 짐을 한 번 확인하기'];
    if (has(goal, ['요리', '음식', '김치', '반찬', '저녁', '점심']))
      return ['만들 음식 하나 정하기', '집에 있는 재료부터 확인하기', '모자란 재료만 적어 두기',
        '재료 손질부터 순서대로 하기', '간을 보고 마지막에 담아 내기'];
    if (has(goal, ['돈', '저축', '모으', '예산', '지출']))
      return ['이번 달 고정 지출부터 적기', '줄일 수 있는 것 하나만 고르기',
        '모을 금액과 날짜를 정하기', '자동으로 빠져나가게 할지 직접 정하기',
        '일주일 뒤에 다시 확인하기'];
    if (has(goal, ['청소', '정리', '방', '책상', '이사']))
      return ['버릴 것과 둘 것을 나눌 봉투 준비하기', '눈에 보이는 한 구역만 치우기',
        '바닥에 있는 것만 제자리로 옮기기', '책상 위를 비우고 필요한 것만 올리기',
        '사진으로 전후를 확인하기'];
    if (has(goal, ['앱', '개발', '대파', '동치미', '타로', '홍보', '영상', '인스타', '유튜브', '릴스', '쇼츠']))
      return ['지금 안 되는 것 하나를 정확히 적기', '그 하나만 고치는 가장 작은 방법 정하기',
        '고친 뒤 실제 기기에서 확인하기', '된 것과 안 된 것을 나눠 기록하기', '다음 하나를 정하기'];
    if (has(goal, ['발표', '회의', '보고', '면접', '자기소개']))
      return ['말할 핵심 한 문장 정하기', '근거 3개만 골라 적기', '처음 30초를 소리 내어 연습하기',
        '예상 질문 3개에 답 준비하기', '준비물과 시간을 전날 확인하기'];
    if (has(goal, ['잠', '수면', '피곤', '건강', '병원']))
      return ['오늘 몸 상태를 한 줄로 적기', '지금 바로 할 수 있는 쉬는 방법 하나 정하기',
        '잠자리에 들 시간을 정하기', '내일 아침 몸 상태를 다시 적기',
        '계속 아프면 진료받을 곳을 정하기'];
    if (has(goal, ['생일', '파티', '행사', '모임', '약속']))
      return ['날짜와 장소 정하기', '초대할 사람 목록 적기', '음식과 준비물 나눠 정하기',
        '하루 전에 한 번 더 확인하기', '끝나면 감사 인사 보내기(보내기는 직접 눌러 주세요)'];
    return [goal + '의 목표를 한 문장으로 정하기', '지금 바로 할 수 있는 가장 작은 첫 행동 하기',
      '필요한 물건과 시간을 준비하기', '중간에 막히면 막힌 지점만 적어 두기',
      '끝난 뒤 결과를 확인하고 다음을 정하기'];
  }

  function goalOf(t) {
    const goal = stripCall(t)
      .replace(/(계획\s*(세워|짜|만들어|만들)|체크리스트\s*(만들어|만들)|뭐부터|무엇부터|순서\s*정해|어떻게\s*시작).*/, '')
      .replace(/(하고\s*싶어|하려면|할\s*거야|해야\s*해|준비|좀|주세요|줘)$/, '')
      .replace(/[?？.!~\s]+$/, '').trim();
    return goal || '지금 하려는 일';
  }

  function listText(state) {
    const lines = state.steps.map((s, i) =>
      (i < state.idx ? '✓ ' : i === state.idx ? '▶ ' : '· ') + (i + 1) + '. ' + s);
    return state.title + '\n' + lines.join('\n');
  }
  function planActions() {
    return [
      { label: '완료 체크·다음 단계', primary: true, run: () => advance() },
      { label: '닫기' },
    ];
  }
  function saveList(title, kind, steps) {
    const state = load();
    state.title = title; state.kind = kind; state.steps = steps; state.idx = 0;
    state.updated = Date.now();
    save(state);
    return state;
  }

  function advance() {
    const state = load();
    if (!state.steps || !state.steps.length) {
      showBubble('아직 저장한 계획이 없어요.\n"운동 계획 세워줘"나 "체크리스트 만들어줘"라고 말해 주세요.');
      return;
    }
    const done = state.steps[state.idx] || '';
    state.idx = Math.min(state.steps.length, (state.idx || 0) + 1);
    state.updated = Date.now();
    if (state.idx >= state.steps.length) {
      const title = state.title;
      delete state.title; delete state.kind; delete state.steps; delete state.idx;
      save(state);
      showBubble('"' + done + '" 완료로 체크했어요.\n' + title +
        '을 다 했어요. 잘하셨어요.\n새 목표가 생기면 또 순서를 정해 드릴게요.');
      return;
    }
    save(state);
    showBubble('"' + done + '" 완료로 체크했어요. 다음은 ' + (state.idx + 1) +
      '번, ' + state.steps[state.idx] + '예요.\n' + listText(state), planActions());
  }

  function parseItems(t) {
    let body = stripCall(t).replace(/^.*?(체크리스트|할 일 정리|할일 정리|정리해줘|정리해)\s*(만들어줘|만들어|짜줘|짜)?[ :：]*/, '');
    if (body === stripCall(t)) {
      const colon = Math.max(body.indexOf(':'), body.indexOf('：'));
      if (colon >= 0) body = body.slice(colon + 1);
    }
    const items = body.split(/[,，/·\n]| 그리고 | 그다음 /)
      .map((s) => s.trim().replace(/[.!~]+$/, '').trim())
      .filter((s) => s.length >= 2 && s.length <= 40 &&
        !s.includes('체크리스트') && !s.includes('만들어') && !s.includes('정리'))
      .slice(0, 10);
    const urgency = (s) => (/(오늘|지금)/.test(s) ? 3 : 0) +
      (/(급|마감|까지)/.test(s) ? 2 : 0) + (/내일/.test(s) ? 1 : 0);
    return items.length >= 2
      ? items.map((s, i) => [s, i]).sort((a, b) =>
          urgency(b[0]) - urgency(a[0]) || a[1] - b[1]).map((x) => x[0])
      : [];
  }

  function writeDraft(t, flat) {
    let topic = stripCall(t)
      .replace(/(글|문장|메시지|문자|초안)?\s*(써줘|써|만들어줘|만들어|작성해줘).*/, '')
      .replace(/(보내줘|보내)$/, '').trim() || '인사';
    let draft;
    if (has(flat, ['감사', '고마']))
      draft = '안녕하세요. ' + (topic.length <= 8 ? '도와주셔서' : topic) + ' 정말 감사합니다.\n덕분에 큰 도움이 되었어요. ' +
        '마음을 전하고 싶어 이렇게 글을 남깁니다.\n항상 건강하시고 좋은 일만 가득하시길 바랍니다.';
    else if (has(flat, ['사과', '미안', '죄송']))
      draft = '안녕하세요. 먼저 진심으로 사과드립니다.\n' + topic +
        ' 일로 불편을 드려 죄송합니다. 같은 일이 반복되지 않도록 확인하고 고치겠습니다.\n' +
        '너그러이 이해해 주시면 감사하겠습니다.';
    else if (has(flat, ['축하', '생일']))
      draft = '축하드립니다! ' + topic + ' 진심으로 기쁩니다.\n오늘 하루가 웃음과 좋은 일로 ' +
        '가득하길 바랍니다. 앞으로도 건강하고 행복한 날들만 이어지길 응원합니다.';
    else if (has(flat, ['초대']))
      draft = '안녕하세요. ' + topic + '에 초대합니다.\n일시: [날짜와 시간]\n장소: [장소]\n' +
        '편하게 오셔서 함께해 주시면 기쁘겠습니다. 오실 수 있는지 알려 주시면 준비에 도움이 됩니다.';
    else if (has(flat, ['공지', '안내']))
      draft = '[안내] ' + topic + '\n안녕하세요. 아래 내용을 안내드립니다.\n' +
        '· 일시: [날짜와 시간]\n· 장소: [장소]\n· 준비물: [준비물]\n' +
        '궁금한 점이 있으면 편하게 물어봐 주세요. 감사합니다.';
    else if (has(flat, ['소개']))
      draft = '안녕하세요. ' + topic + '을 소개합니다.\n처음 보는 분도 쉽게 알 수 있도록 ' +
        '핵심만 정리했어요. [가장 자랑하고 싶은 점 한 가지]가 특히 좋습니다.\n' +
        '궁금한 점이 있으면 언제든 물어봐 주세요.';
    else if (has(flat, ['후기']))
      draft = topic + ' 후기를 남깁니다.\n처음에는 반신반의했지만 직접 해 보니 생각보다 ' +
        '편하고 좋았어요. 특히 [가장 좋았던 점]이 마음에 들었습니다.\n비슷한 고민이 있는 분께 추천합니다.';
    else if (has(flat, ['문의', '질문']))
      draft = '안녕하세요. ' + topic + '에 대해 문의드립니다.\n궁금한 점은 [궁금한 내용]입니다. ' +
        '확인해 주시고 답변 주시면 감사하겠습니다.\n좋은 하루 보내세요.';
    else
      draft = '안녕하세요. ' + topic + '에 대해 글을 남깁니다.\n전하고 싶은 말은 ' +
        '[핵심 한 문장]입니다. 읽어 주셔서 감사합니다.\n궁금한 점이 있으면 편하게 알려 주세요.';
    const state = load(); state.draft = draft; state.updated = Date.now(); save(state);
    showBubble('초안을 만들어 기기 안에 저장했어요. [ ] 안은 직접 채우고, ' +
      '보내기는 직접 눌러 주세요. "더 짧게"·"더 정중하게"라고 하면 고쳐 드릴게요.\n' + draft);
  }

  function reviseDraft(flat) {
    const state = load();
    if (!state.draft) {
      showBubble('고칠 초안이 아직 없어요. 먼저 "글 써줘"라고 말해 주세요.');
      return;
    }
    let out = state.draft;
    if (flat.includes('더짧게')) {
      const lines = out.split('\n');
      out = lines.length > 1 ? lines[0] + '\n' + lines[lines.length - 1] : out;
    } else if (flat.includes('더길게')) {
      out += '\n마음을 담아 전하는 글이니 편하게 읽어 주시면 좋겠습니다. 다시 한 번 감사드립니다.';
    } else if (flat.includes('더정중하게')) {
      out = out.replace(/감사합니다/g, '진심으로 감사드립니다')
        .replace(/안녕하세요/g, '안녕하십니까')
        .replace(/주세요/g, '주시면 감사하겠습니다');
    } else {
      out = out.replace(/감사합니다/g, '정말 고맙습니다')
        .replace(/안녕하세요/g, '안녕하세요, 반갑습니다');
    }
    state.draft = out; save(state);
    showBubble('초안을 고쳐 기기 안에 다시 저장했어요.\n' + out);
  }

  function ideas(t) {
    const topic = stripCall(t).replace(/아이디어.*/, '')
      .replace(/(좀|주세요|줘|내줘|생각해줘)$/, '').trim() || '지금 하려는 일';
    let lines;
    if (has(topic, ['유튜브', '쇼츠', '릴스', '인스타', '영상', '타로']))
      lines = ['첫 3초 훅: 결과를 먼저 보여 주고 "어떻게 됐을까요?"로 시작하기',
        '시청자 질문 하나를 골라 그 답만 짧게 보여 주기', '전과 후를 나란히 보여 주는 비교 영상',
        '댓글로 다음 주제를 고르게 하는 참여형 영상', '잘된 영상 하나를 다른 각도로 다시 찍어 보기'];
    else if (has(topic, ['선물']))
      lines = ['받는 사람이 매일 쓰는 물건의 좋은 버전', '함께한 추억을 담은 작은 사진이나 글',
        '같이 먹거나 같이 가는 경험 선물', '손글씨 카드와 작은 간식 묶음',
        '필요했지만 미뤄 둔 것을 대신 챙겨 주기'];
    else if (has(topic, ['앱', '대파', '동치미', '개발', '사업']))
      lines = ['사용자가 가장 자주 막히는 한 곳만 먼저 고치기', '말 한마디로 끝나는 작은 기능을 하나 더하기',
        '처음 쓰는 사람이 10초 안에 이해하게 안내 줄이기', '실제 기기에서 확인한 것만 완료로 기록하기',
        '사용한 사람 후기 한 줄을 모아 다음 개선 정하기'];
    else
      lines = ['가장 작게 시작하는 방법: 오늘 10분 안에 되는 것부터',
        '반대로 생각하기: 하지 말아야 할 것부터 정하기', '다른 것과 합치기: 이미 잘되는 것과 붙여 보기',
        '사람에게 묻기: 쓸 사람 한 명에게 먼저 보여 주기', '기록으로 남기기: 과정 자체를 콘텐츠로 만들기'];
    showBubble(topic + ' 아이디어를 다섯 방향으로 생각해 봤어요.\n' +
      lines.map((s, i) => (i + 1) + '. ' + s).join('\n') +
      '\n마음에 드는 번호를 말하면 그걸로 계획을 세워 드릴게요.');
  }

  function summarize(t) {
    let body = stripCall(t);
    const colon = Math.max(body.indexOf(':'), body.indexOf('：'));
    if (colon >= 0 && body.length - colon > 30) body = body.slice(colon + 1).trim();
    else body = body.replace(/^(이거|이것|아래|다음)?\s*(글)?\s*요약해줘?/, '')
      .replace(/요약해줘?$/, '').trim();
    if (body.length < 40) {
      const draft = load().draft || '';
      if ((body.includes('초안') || body.includes('아까') || !body) && draft) body = draft;
    }
    if (body.length < 40) {
      showBubble('요약할 글을 함께 말하거나 붙여 넣어 주세요.\n' +
        '예를 들면 "요약해줘: (긴 글)"처럼요.\n글은 밖으로 보내지 않고 이 기기 안에서만 줄여요.');
      return;
    }
    const sentences = body.split(/(?<=[.!?。])\s+|\n+/)
      .map((s) => s.trim()).filter((s) => s.length >= 8);
    if (sentences.length <= 3) {
      showBubble('이미 짧은 글이라 핵심만 다시 적어 드릴게요.\n' + sentences.join(' '));
      return;
    }
    const freq = {};
    sentences.forEach((s) => s.split(/[^가-힣a-zA-Z0-9]+/)
      .forEach((w) => { if (w.length >= 2) freq[w] = (freq[w] || 0) + 1; }));
    const score = (s) => s.split(/[^가-힣a-zA-Z0-9]+/)
      .reduce((n, w) => n + (freq[w] || 0), 0);
    const pick = sentences.map((s, i) => i)
      .sort((a, b) => score(sentences[b]) - score(sentences[a]))
      .slice(0, 3).sort((a, b) => a - b);
    const words = Object.entries(freq).filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
    showBubble('준 글에서 중요한 문장을 골라 줄였어요. 밖으로 보내지 않고 기기 안에서만 했어요.\n' +
      pick.map((i) => '· ' + sentences[i]).join('\n') +
      '\n핵심어: ' + (words.length ? words.join(', ') : '뚜렷한 반복 낱말은 없어요'));
  }

  const WRITE_ASK = /(글|문장|메시지|문자|인사말|축하글|사과글|감사글|초대글|소개글|공지글|후기|문의글).{0,8}(써줘|써|만들어|작성)|글써줘|초안만들어/;

  function handle(raw) {
    const t = stripCall(raw);
    const flat = flatOf(raw);
    if (!flat) return false;
    if (/(비밀번호|인증번호|카드번호|계좌번호|보안카드|otp|pin번호)/i.test(flat)) {
      showBubble('그 정보는 저에게 말하지 마시고 기억하지도 않을게요.\n' +
        '비밀번호·인증번호·카드 정보는 직접 입력해 주세요.');
      return true;
    }
    const writeAsk = WRITE_ASK.test(flat);
    if (!writeAsk && /(대신|니가|네가|루나가).{0,10}(보내|결제|삭제|지워|이체|송금|구매|주문|매수|매도)/.test(flat)) {
      showBubble('그건 제가 대신 누르면 안 되는 일이에요.\n' +
        '보내기·결제·삭제·송금·구매·주문은 직접 눌러 주세요.\n어느 화면으로 가야 하는지는 안내해 드릴게요.');
      return true;
    }
    if (/^(다음단계|다음은|그다음|이제뭐|다음뭐)/.test(flat) ||
        /^(했어|다했어|완료했어|끝냈어|그거했어|첫번째했어)[.!~]*$/.test(flat)) {
      advance(); return true;
    }
    if (has(flat, ['계획보여', '체크리스트보여', '할일보여', '지금단계', '아까계획']) ||
        flat === '계획이뭐야') {
      const state = load();
      if (!state.steps || !state.steps.length)
        showBubble('아직 저장한 계획이 없어요.\n"여행 계획 세워줘"처럼 목표를 말해 주세요.');
      else showBubble('기기 안에 저장한 ' + (state.kind || '계획') + '이에요.\n' +
        listText(state), planActions());
      return true;
    }
    if ((flat.includes('계획') || flat.includes('체크리스트')) &&
        has(flat, ['지워', '없애', '취소'])) {
      const state = load();
      delete state.title; delete state.kind; delete state.steps; delete state.idx;
      save(state);
      showBubble('기기 안에 저장했던 계획을 지웠어요.\n새 계획이 필요하면 "운동 계획 세워줘"처럼 말해 주세요.');
      return true;
    }
    if (has(flat, ['초안보여', '아까글', '쓴글보여'])) {
      const draft = load().draft || '';
      showBubble(draft ? '기기 안에 저장한 초안이에요.\n' + draft
        : '아직 써 둔 초안이 없어요.\n"감사 인사 글 써줘"처럼 말해 주시면 초안을 만들어 드릴게요.');
      return true;
    }
    if (has(flat, ['더짧게', '더길게', '더정중하게', '부드럽게고쳐'])) {
      reviseDraft(flat); return true;
    }
    if (flat.includes('요약해')) { summarize(t); return true; }
    if (flat.includes('아이디어')) { ideas(t); return true; }
    if (writeAsk) { writeDraft(t, flat); return true; }
    if (flat.includes('체크리스트') || flat.includes('할일정리') ||
        flat.includes('할일목록') || (flat.includes('정리해') && t.includes(','))) {
      const items = parseItems(t);
      const state = items.length >= 2
        ? saveList('할 일 체크리스트', '체크리스트', items)
        : saveList(goalOf(t) + ' 체크리스트', '체크리스트', stepsFor(goalOf(t)));
      showBubble('체크리스트로 정리해 기기 안에 저장했어요. 하나 끝낼 때마다 ' +
        '"다음 단계"라고 말해 주세요.\n' + listText(state), planActions());
      return true;
    }
    if (has(flat, ['계획세워', '계획짜', '계획만들', '뭐부터', '무엇부터', '순서정해', '어떻게시작'])) {
      const goal = goalOf(t);
      const state = saveList(goal + ' 계획', '계획', stepsFor(goal));
      showBubble('목적을 보고 순서를 정했어요. 기기 안에 저장했으니 "다음 단계"라고 하면 ' +
        '완료를 체크하며 안내할게요.\n' + listText(state), planActions());
      return true;
    }
    return false;
  }

  const form = document.getElementById('ask');
  if (form) {
    form.addEventListener('submit', (e) => {
      const input = document.getElementById('ask-input');
      const value = input ? input.value : '';
      if (handle(value)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (input) input.value = '';
      }
    }, true);
  }

  // 음성으로 들은 말도 같은 두뇌로 판단한다. fix219가 같은 말을 또
  // 처리하지 않게 처리한 말을 표시해 둔다(fix219 쪽에서 확인한다).
  const listenState = document.getElementById('listen-state');
  if (listenState && window.MutationObserver) {
    let lastHeard = '';
    new MutationObserver(() => {
      const m = (listenState.textContent || '').match(/[“"](.+?)[”"]/);
      if (!m || m[1] === lastHeard) return;
      lastHeard = m[1];
      if (handle(m[1])) {
        window.__dc227Handled = m[1];
        window.__dc227HandledAt = Date.now();
      }
    }).observe(listenState, { childList: true, characterData: true, subtree: true });
  }

  window.__dc227 = { handle, load, stepsFor, version: 227 };
})();
