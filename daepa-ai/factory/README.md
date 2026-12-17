# 대파 AI 제작소 (daepa-ai/factory)

모든 대파 AI를 같은 엔진(`daepa.js`)과 등록부(`registry.json`)로 만들고 배정한다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `registry.json` | 대파 AI 등록부 (번호·이름·등급·동물·걸음새·그림·목소리·발바닥 위치). 동치미 앱도 이 파일을 읽는다 |
| `daepa.js` | 공용 엔진. 8방향·표정·자율 이동·두 번 누르면 서서 듣기·1분 무터치 발바닥 번호·17살 목소리 |
| `ai.html?id=000001` | 링크로 보내는 대파 AI 전용 페이지 |
| `index.html` | 제작소 목록. 링크·한 줄 코드 복사 |
| `assets/번호/` | 대파 AI 그림 |
| `voice/이름-구분-17살.mp3` | 17살 목소리 (네·도움·못들음·발바닥·인사) |

## 배정 방법

- A. 웹페이지: `<script src="https://kimgh6233-stack.github.io/kiosk/daepa-ai/factory/daepa.js" data-id="000001" async></script>`
- B. 링크: `https://kimgh6233-stack.github.io/kiosk/daepa-ai/factory/ai.html?id=000001`
- C. 동치미 앱: 앱에 배정된 번호로 `registry.json`을 읽어 `dir`+`sprites`, `voice/`를 받는다 (앱 코드 연결은 다음 단계)
- 듣기 결과는 `window.addEventListener("daepa:heard", e => e.detail.text)`로 받는 쪽 페이지가 이어서 처리한다.

## 새 대파 AI 만들기

1. `assets/다음번호/`에 그림을 넣는다. 이름 규칙: `front, front_left, left, back_left, back, back_right, right, front_right` + `idle, listen, think, happy, sad, surprised, sole(발바닥 보이는 하품)`.
2. `registry.json`의 `ai`에 한 줄을 더하고 `nextSerial`을 올린다. 없는 방향은 엔진이 가까운 방향으로 대신한다.
3. `voice/`에 `이름-네/도움/못들음/발바닥/인사-17살.mp3`를 넣는다.

## 크기 기준 (2026-12-17 사용자 검수표)

- 모든 그림: 512×512 캔버스, 캐릭터 높이 440px, 발끝 y=476, 가운데 정렬.
- 한 캐릭터의 8방향은 같은 배율이라 돌아설 때 크기가 그대로다.
- 엔진의 size는 캐릭터 키(px)다. registry의 `canvas: 512`가 있으면 정사각 상자를 쓴다.

## 현재 상태

| 번호 | 이름 | 등급 | 그림 | 남은 일 |
|---|---|---|---|---|
| 000000 (임시) | 유결 | 총괄 | 8방향 + 인사 포즈 | 웃음·듣기·하품 표정, 번호 확정 |
| 000001 | 루나 | 은결 | 4방향 + 표정 5 | 대각 4방향 |
| 000002 | 무파 | 은결 토끼 | 8방향 + 표정 6 + 발바닥(하품) | 표정 그림에 박혀 있던 000002 띠를 지워 발끝이 평평함 → 번호 없는 표정 원본 필요 |
| 000003 | 딸기 | 달결 고양이 | 8방향 | 표정 그림 |

견본(번호 미배정): 햇결 호랑이, 별결 호랑이, 흙결 곰 (8방향).
검수표의 나머지 28종(햇결 10·별결 10·흙결 8)은 512 원본 파일이 아직 저장소에 없다.

- 시트의 유결 앞오른쪽 칸이 왼쪽을 보고 있어 앞왼쪽 그림을 좌우로 뒤집어 썼다.
- 유결 목소리는 서버실 1e735dc에서 꺼내 옮겼다.
