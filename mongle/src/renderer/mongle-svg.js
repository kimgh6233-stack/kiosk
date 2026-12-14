// 몽글이 SVG (오리지널 캐릭터). 표정 6가지를 한 그림 안에 겹쳐 두고, 루트 클래스로 하나만 보여 줌
window.MONGLE_SVG = `
<svg class="mongle face-idle" viewBox="0 10 200 185" xmlns="http://www.w3.org/2000/svg" aria-label="몽글이">
  <g class="sprout-pose">
    <g class="sprout">
      <path d="M100 66 C100 52 101 44 103 36" stroke="#9fd0b2" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M103 40 C88 22 66 24 62 32 C70 44 90 46 103 40Z" fill="#5fae80"/>
      <path d="M103 38 C114 18 136 16 142 24 C136 38 116 44 103 38Z" fill="#7cc79a"/>
    </g>
  </g>
  <path d="M100 62 C150 62 172 102 170 136 C168 168 140 182 100 182 C60 182 32 168 30 136 C28 102 50 62 100 62Z" fill="#f6f1e7"/>
  <path d="M42 150 C56 172 82 180 100 180 C118 180 144 172 158 150 C150 166 128 176 100 176 C72 176 50 166 42 150Z" fill="#e9e1d2"/>

  <g class="cheeks">
    <ellipse cx="64" cy="134" rx="10" ry="6" fill="#ee8a72" opacity=".8"/>
    <ellipse cx="136" cy="134" rx="10" ry="6" fill="#ee8a72" opacity=".8"/>
  </g>

  <!-- 기본: 까만 타원 눈 + 깜빡임 -->
  <g class="face f-idle">
    <g class="blinker">
      <ellipse cx="80" cy="118" rx="6" ry="8.5" fill="#1d2420"/>
      <ellipse cx="120" cy="118" rx="6" ry="8.5" fill="#1d2420"/>
    </g>
    <path d="M93 131 Q100 138 107 131" stroke="#1d2420" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>

  <!-- 듣는 중: 눈이 커지고 반짝 -->
  <g class="face f-listen">
    <ellipse cx="80" cy="117" rx="7.6" ry="10.8" fill="#1d2420"/>
    <ellipse cx="120" cy="117" rx="7.6" ry="10.8" fill="#1d2420"/>
    <circle cx="82.6" cy="112.4" r="2.4" fill="#f6f1e7"/>
    <circle cx="122.6" cy="112.4" r="2.4" fill="#f6f1e7"/>
    <ellipse cx="100" cy="134" rx="3.6" ry="3" fill="#1d2420"/>
  </g>

  <!-- 생각 중: 눈이 위를 보고 점 3개 -->
  <g class="face f-think">
    <ellipse cx="83" cy="114" rx="5.6" ry="7.8" fill="#1d2420"/>
    <ellipse cx="123" cy="114" rx="5.6" ry="7.8" fill="#1d2420"/>
    <path d="M94 133 Q100 131 106 133" stroke="#1d2420" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="dots">
      <circle cx="152" cy="56" r="4.2" fill="#5fae80"/>
      <circle cx="166" cy="56" r="4.2" fill="#5fae80"/>
      <circle cx="180" cy="56" r="4.2" fill="#5fae80"/>
    </g>
  </g>

  <!-- 기쁨: ^ ^ -->
  <g class="face f-happy">
    <path d="M72 121 Q80 109 88 121" stroke="#1d2420" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M112 121 Q120 109 128 121" stroke="#1d2420" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M91 129 Q100 143 109 129 Q100 133 91 129Z" fill="#1d2420" stroke="#1d2420" stroke-width="2" stroke-linejoin="round"/>
  </g>

  <!-- 시무룩: 처진 눈썹, 내려간 입 -->
  <g class="face f-sad">
    <path d="M71 109 L87 104" stroke="#1d2420" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M113 104 L129 109" stroke="#1d2420" stroke-width="2.8" stroke-linecap="round"/>
    <ellipse cx="80" cy="121" rx="5.4" ry="6.8" fill="#1d2420"/>
    <ellipse cx="120" cy="121" rx="5.4" ry="6.8" fill="#1d2420"/>
    <path d="M93 137 Q100 130 107 137" stroke="#1d2420" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>

  <!-- 놀람: 동그란 눈, 동그란 입 -->
  <g class="face f-surprised">
    <circle cx="80" cy="116" r="8" fill="#1d2420"/>
    <circle cx="120" cy="116" r="8" fill="#1d2420"/>
    <circle cx="82.8" cy="113" r="2.2" fill="#f6f1e7"/>
    <circle cx="122.8" cy="113" r="2.2" fill="#f6f1e7"/>
    <ellipse cx="100" cy="137" rx="5" ry="6.2" fill="#1d2420"/>
  </g>
</svg>`;
