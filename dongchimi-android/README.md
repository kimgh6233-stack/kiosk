# 동치미 갤럭시 앱

| 항목 | 내용 |
|---|---|
| 현재 버전 | `version.properties` (1.8, code 18) |
| 빌드 | `DONGCHIMI_KEY_PASS=… ./build.sh` → `release/dongchimi.apk`, `release/version.json` |
| 고정 주소 | `https://raw.githubusercontent.com/kimgh6233-stack/kiosk/claude/clever-johnson-vmiiew/dongchimi-android/release/version.json` (예비: 릴리스 `dongchimi-app`) |
| 내려받기 | 같은 폴더의 `dongchimi.apk` |
| 새 버전 내기 | ① `version.properties` 숫자 올리기 ② `NOTES.md` 고치기 ③ 빌드 ④ `release/` 두 파일을 커밋·푸시 (= 고정 주소 파일 교체) |
| 서명 키 | `signing/dongchimi.p12` (AES-256으로 잠긴 키 파일만 저장소에 있음). 비밀번호는 저장소에 없고 주인이 따로 보관. 빌드할 때 `DONGCHIMI_KEY_PASS` 환경변수로만 넣음. 키 지문(SHA-256) `95:79:90:03:…:19:A2:33:A1` |

- `app/` : apktool 로 푼 자원·매니페스트 (1.6 에서 가져옴)
- `src/` : 자바 코드 (1.6 을 풀어서 다시 씀)
- `tools/make_faces.py` : 캐릭터 옷 정리 + 딸기 얼굴 맞춤 자료(`app/assets/`) 만들기
- `tools/clean_images.py` : 딸기 기본 그림의 떨어진 점 정리 + 알림줄 아이콘(`ic_stat.png`) 만들기
- `src/.../IconScanner.java` : 접근성 "딸기 놀이터" — 홈 화면 아이콘 자리만 읽음 (누르기 없음)
