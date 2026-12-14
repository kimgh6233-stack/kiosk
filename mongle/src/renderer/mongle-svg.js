// 몽글이 모습 (데스크톱판·옛 폰 화면이 불러가는 파일). phone/mongle-hood.js와 같은 토끼 후드
// 몽글이 3등신 토끼 후드 (2026-12-14 공유판 확정 모습)
// 코랄 후드·토끼 귀, 딥그린 테두리, 아이보리 얼굴, 코랄 외투, 딥그린 부츠, 새싹 장식
// 표정 6가지(idle·listen·think·happy·sad·surprised)를 겹쳐 두고 루트 클래스로 하나만 보여 줌
// faces/ 폴더에 표정 그림(PNG) 6개가 있으면 app.js가 그림으로 바꿔 씀
(() => {
  const LINE = '#2f5e45';   // 딥그린 테두리
  const CORAL = '#ee8a72';
  const CORAL_D = '#d8705a';
  const EAR_IN = '#f8cdbf';
  const IVORY = '#f6f1e7';
  const INK = '#1d2420';
  const sw = 'stroke="' + LINE + '" stroke-width="4" stroke-linejoin="round"';

  // 얼굴은 예전 몽글이 표정 좌표(가로 200 기준)를 그대로 쓰고 크기만 줄여 얼굴 자리에 맞춤
  const FACE_FIT = 'translate(100 136) scale(0.7) translate(-100 -122)';

  window.MONGLE_SVG = `
<svg class="mongle hood face-idle" viewBox="0 0 200 330" xmlns="http://www.w3.org/2000/svg" aria-label="몽글이">
  <!-- 토끼 귀 -->
  <g class="ears">
    <g class="ear ear-l">
      <path d="M70 92 C56 60 54 22 66 10 C80 0 92 30 92 70 Z" fill="${CORAL}" ${sw}/>
      <path d="M72 80 C64 56 64 30 70 22 C78 18 84 40 84 70 Z" fill="${EAR_IN}"/>
    </g>
    <g class="ear ear-r">
      <path d="M130 92 C144 60 146 22 134 10 C120 0 108 30 108 70 Z" fill="${CORAL}" ${sw}/>
      <path d="M128 80 C136 56 136 30 130 22 C122 18 116 40 116 70 Z" fill="${EAR_IN}"/>
    </g>
  </g>

  <!-- 다리·부츠 -->
  <path d="M80 268 L80 292 M120 268 L120 292" stroke="${IVORY}" stroke-width="14" stroke-linecap="round"/>
  <path d="M62 300 C62 288 70 284 80 284 C90 284 96 288 96 298 L96 310 C96 316 92 318 86 318 L66 318 C60 318 58 314 60 308 Z" fill="${LINE}"/>
  <path d="M138 300 C138 288 130 284 120 284 C110 284 104 288 104 298 L104 310 C104 316 108 318 114 318 L134 318 C140 318 142 314 140 308 Z" fill="${LINE}"/>
  <path d="M66 292 L94 292 M106 292 L134 292" stroke="#4f8a68" stroke-width="3" stroke-linecap="round"/>

  <!-- 팔 -->
  <g class="arms">
    <path d="M60 200 C46 214 42 236 48 248" stroke="${CORAL}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M140 200 C154 214 158 236 152 248" stroke="${CORAL}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="252" r="9" fill="${IVORY}" ${sw}/>
    <circle cx="152" cy="252" r="9" fill="${IVORY}" ${sw}/>
  </g>

  <!-- 코랄 외투 -->
  <path d="M74 186 C64 210 58 244 56 270 C56 278 62 282 70 282 L130 282 C138 282 144 278 144 270 C142 244 136 210 126 186 Z" fill="${CORAL}" ${sw}/>
  <path d="M100 196 L100 280" stroke="${CORAL_D}" stroke-width="3"/>
  <circle cx="92" cy="222" r="3.6" fill="${IVORY}"/>
  <circle cx="92" cy="246" r="3.6" fill="${IVORY}"/>
  <path d="M60 270 C80 276 120 276 140 270" stroke="${CORAL_D}" stroke-width="3" fill="none"/>
  <!-- 외투 깃 -->
  <path d="M76 186 C84 200 94 204 100 204 C106 204 116 200 124 186 Z" fill="${IVORY}" ${sw}/>

  <!-- 후드 -->
  <path d="M100 66 C146 66 170 98 170 134 C170 172 140 196 100 196 C60 196 30 172 30 134 C30 98 54 66 100 66 Z" fill="${CORAL}" ${sw}/>
  <!-- 얼굴 -->
  <path d="M100 86 C134 86 152 108 152 136 C152 164 130 182 100 182 C70 182 48 164 48 136 C48 108 66 86 100 86 Z" fill="${IVORY}" stroke="${CORAL_D}" stroke-width="2.5"/>

  <!-- 새싹 장식 (후드 위) -->
  <g class="sprout-pose">
    <g class="sprout">
      <path d="M100 68 C100 58 101 52 102 46" stroke="#9fd0b2" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M102 49 C90 34 72 36 69 43 C76 53 92 54 102 49Z" fill="#5fae80" stroke="${LINE}" stroke-width="2"/>
      <path d="M102 47 C111 31 129 29 134 36 C129 47 113 52 102 47Z" fill="#7cc79a" stroke="${LINE}" stroke-width="2"/>
    </g>
  </g>

  <g transform="${FACE_FIT}">
    <g class="cheeks">
      <ellipse cx="62" cy="136" rx="11" ry="7" fill="${CORAL}" opacity=".75"/>
      <ellipse cx="138" cy="136" rx="11" ry="7" fill="${CORAL}" opacity=".75"/>
    </g>

    <g class="face f-idle">
      <g class="blinker">
        <ellipse cx="80" cy="118" rx="6.5" ry="9" fill="${INK}"/>
        <ellipse cx="120" cy="118" rx="6.5" ry="9" fill="${INK}"/>
      </g>
      <path d="M93 132 Q100 139 107 132" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    </g>

    <g class="face f-listen">
      <ellipse cx="80" cy="117" rx="8" ry="11" fill="${INK}"/>
      <ellipse cx="120" cy="117" rx="8" ry="11" fill="${INK}"/>
      <circle cx="82.8" cy="112.2" r="2.6" fill="${IVORY}"/>
      <circle cx="122.8" cy="112.2" r="2.6" fill="${IVORY}"/>
      <ellipse cx="100" cy="135" rx="4" ry="3.4" fill="${INK}"/>
    </g>

    <g class="face f-think">
      <ellipse cx="84" cy="113" rx="6" ry="8.2" fill="${INK}"/>
      <ellipse cx="124" cy="113" rx="6" ry="8.2" fill="${INK}"/>
      <path d="M93 134 Q100 131 107 134" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    </g>

    <g class="face f-happy">
      <path d="M71 122 Q80 108 89 122" stroke="${INK}" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M111 122 Q120 108 129 122" stroke="${INK}" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M90 130 Q100 146 110 130 Q100 134 90 130Z" fill="${INK}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    </g>

    <g class="face f-sad">
      <path d="M70 108 L88 102" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M112 102 L130 108" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="80" cy="121" rx="5.8" ry="7.2" fill="${INK}"/>
      <ellipse cx="120" cy="121" rx="5.8" ry="7.2" fill="${INK}"/>
      <path d="M92 138 Q100 130 108 138" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    </g>

    <g class="face f-surprised">
      <circle cx="80" cy="116" r="8.6" fill="${INK}"/>
      <circle cx="120" cy="116" r="8.6" fill="${INK}"/>
      <circle cx="83" cy="112.6" r="2.4" fill="${IVORY}"/>
      <circle cx="123" cy="112.6" r="2.4" fill="${IVORY}"/>
      <ellipse cx="100" cy="138" rx="5.4" ry="6.6" fill="${INK}"/>
    </g>
  </g>

  <!-- 생각 중 점 3개 (머리 옆) -->
  <g class="face f-think">
    <g class="dots">
      <circle cx="160" cy="62" r="5" fill="#5fae80"/>
      <circle cx="175" cy="50" r="5" fill="#5fae80"/>
      <circle cx="190" cy="38" r="5" fill="#5fae80"/>
    </g>
  </g>
</svg>`;
})();
