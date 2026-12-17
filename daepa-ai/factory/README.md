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

## 현재 상태 (2026-12-17)

| 번호 | 이름 | 등급 | 그림 | 남은 일 |
|---|---|---|---|---|
| 000000 (임시) | 유결 | 총괄 | 정면 1장 | 8방향·표정 그림, 번호 확정 |
| 000001 | 루나 | 은결 | 4방향+표정 6 | 대각 4방향, 발바닥 포즈 |
| 000002 | 무파 | 햇결 | 8방향+표정 7 | 완료 (번호가 그림에 새겨짐) |
| 000003 | 딸기 | 달결 | 표정 6 | 루나 스타일로 다시 그리기 (사용자 지시) |

- 그림은 구름이가 3D로 만든다. 클라우드는 그림을 만들 수 없다.
- 발바닥 번호는 그림에 새긴 것이 없으면 엔진이 왼쪽 발에 번호 띠를 붙여 보여 준다.
- 유결 목소리는 서버실 페이지(1e735dc)에 들어 있던 것을 꺼내 옮겼다. 현재 main의 서버실(3d25438)은 `대파AI-음성/유결-…mp3`를 찾지만 그 폴더가 없어 소리가 안 난다.
