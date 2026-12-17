# 동치미 갤럭시 · 클라우드(Claude Code) 작업 넘김 문서

이 폴더(`dongchimi-android/`)는 클라우드가 만든 **소스 줄기**예요. 구름이가 `main`의 `dongchimi/`에 올리는 4.x 줄기와는 서명 키가 달라요.

## 지켜야 할 것

| 항목 | 내용 |
|---|---|
| 서명 키 | 구름이 키(패드 1.8과 같은 키, SHA-256 `C9:C1:64:19…`)로 통일. 이 폴더의 `signing/dongchimi.p12`(SHA-256 `95:79:90:03…`)는 쓰지 않음 |
| 고정 주소 | 구름이 4.x 줄기의 `dongchimi/update.json`(GitHub Pages) |
| 이 폴더의 `release/` | 2.1에서 멈춤. 2.2는 고정 주소에 올리지 않았음 |
| 비밀번호·키 | 독스·저장소에 적지 않음 |

## 클라우드가 이미 한 것 (2.2 소스, 다시 하지 말 것)

| 구분 | 한 일 | 파일 |
|---|---|---|
| 줄바꿈 | 한국어가 낱말 중간에서 끊기지 않게, 보이지 않는 낱말 잇기표(U+2060)를 넣어 띄어쓰기 자리에서만 줄바꿈 | `src/.../Ui.java` (`phrase`, `keepWords`) |
| 시계 버그 | 움직임·쉬는 시간을 `System.currentTimeMillis`(벽시계) 대신 `SystemClock.uptimeMillis`(앞으로만 가는 시계)로 잼 → 시계가 바뀌어도 멈춤·순간이동 없음 | `OverlayService.java`, `IconScanner.java` |
| 아이콘 가림 | 빈자리·아이콘 옆 자리를 고를 때 다른 아이콘을 가리지 않는 쪽 먼저 | `OverlayService.java` (`pickSide`, `randomSpot`) |
| 말 명령 | “네이버에 송금 방법 알려줘”·“송금 수수료 검색해줘” → 확인 없이 검색 / “주문 내역 보여줘”·“결제 내역” → 확인 없이 열기 / 네이버페이 결제는 확인 | `CommandParser.java` (`VIEW_ONLY`) |
| 마이크 거절 | 다시 묻지 않음 상태면 버튼이 “설정 열기”로 바뀌어 앱 권한 화면으로 | `VoiceActivity.java` |
| 접근성 동의 | 아이콘 놀이터 켜기 전 읽는 것/쓰는 곳/읽지 않는 것/하지 않는 것 안내 + 동의 버튼. 동의 전엔 아무것도 읽지 않음 | `MainActivity.java` (`openAccessibility`), `IconScanner.java` |
| 플레이 스토어용 분리 | `FLAVOR=play`: 자가 업데이트·설치 권한·인터넷 없음, VIP 문구 숨김, AAB 생성 | `build.sh`, `src-play/`, `src-direct/` |
| targetSdk 36 | 화면 끝까지 그리기 대응(상태줄·내비 바 여백), 태블릿 회전 폭 | `Ui.avoidSystemBars`, `apktool.yml` |
| 아이콘 | 적응형 아이콘(동그라미·둥근 네모로 잘려도 귀·발 안 잘림) + 테마 아이콘 | `app/res/drawable-anydpi-v26/ic_launcher.xml` |
| 테마 색 | 알림창 버튼 청록 → 딥그린, 말하기 창 테마 Material로 | `styles.xml` |
| 문구 | VIP “결제는 아직 연결하지 않았어요” → “준비 중이에요”, 곰·강아지 성향 문장 중복 정리, 못 알아들었을 때 대답 | `MainActivity`, `CharacterStore`, `Commands` |
| 초록 반달 | 코스튬 원본 그림 이마에 후드 테두리가 한 번 더 그려진 그림 오류. 지운 그림을 `art/costume-no-arc/`에 둠(부엉이 부리 밑 작은 자국은 남음) | `tools/fix_arc.py` |
| 시뮬레이션 | 화면(폰·작은 폰·패드 가로/세로), 캐릭터 30분×5회 자율 행동, 말 명령 38개, 말하기 창 3가지 | `tools/sim/` (`run.sh play`) |
| 스토어 자료 | 512 아이콘, 1024×500 그래픽, 스크린샷 5장(시뮬레이션 화면) | `store/` |

## 아직 못 한 것

| 항목 | 이유 |
|---|---|
| 위 수정을 구름이 4.x에 옮기기 | 4.x 소스가 저장소에 없음(APK만 있음). 구름이가 위 표의 파일·함수를 보고 옮겨야 함 |
| 실제 기기 확인 | 클라우드는 기기에 못 깖. 피클 확인 필요 |
| 개인정보처리방침 페이지, 스토어 설명문, 데이터 보안 답안, 접근성·FGS 신고문 | 아직 안 씀 |
| VIP 결제 | 플레이 결제(Play Billing) 미연결. 플레이 판은 VIP 숨김 |
| 플레이 업로드 | 개발자 계정·업로드는 사용자 몫. 업로드 키도 구름이 키로 정해야 함 |
