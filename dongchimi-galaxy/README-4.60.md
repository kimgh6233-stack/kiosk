# 동치미 갤럭시 4.60 (versionCode 100)

2026-12-16 40차 총괄 검토에서 4.59 소스를 기준으로 고친 내용입니다.
이 환경에는 JDK·안드로이드 SDK·서명 비밀번호가 없어 빌드·컴파일 검사는 하지
못했습니다(구문 파서 검사만 통과). 서명 키는 패드 1.8과 같은 구름이 키
그대로이며 새 키를 만들지 않았습니다.

## 바뀐 것

- `MainActivity.java`: 설정에서 "이름 부르기"를 켤 때 이 기기에 기기 안 음성
  인식(안드로이드 12 이상)이 없으면, 이름 부르기가 동작하지 않을 수 있다는
  안내를 상태 문구에 보여 줍니다. 전에는 아무 안내 없이 60초마다 조용히
  다시 시도했습니다. 안내 문구는 접근성이 꺼진 경우 다음에, 실제 동작
  안내 앞에 나옵니다. 이름 부르기 자체의 동작(동작 조건)은 바꾸지 않았습니다.
- 사용하지 않는 옛 후드 그림 13장(`res/drawable-nodpi/char_*.png.b64.txt`,
  3.0MB)을 지웠습니다. 빌드 스크립트가 이 파일들을 그림으로 풀어 넣지 않으므로
  다음 APK부터 용량이 약 3MB 줄어듭니다. 코드·리소스에서 참조하는 곳은
  없었습니다.
- `build-apk.sh`·`build-play.sh` 기본값을 `VERSION_CODE=100`,
  `VERSION_NAME=4.60`으로 올렸습니다. `update.json`의 현재 배포본은
  4.23(63)이므로, 이 소스를 빌드해 배포하면 63 → 100으로 정상 상향됩니다.

## 빌드·배포 지시 (구름이)

1. 패드판: `JAVA_HOME=... ANDROID_HOME=... KS_PASS=... sh build-apk.sh`
   → `dongchimi-galaxy.apk` (v2·v3 서명, 4.60 / 100).
2. 만든 APK를 base64로 `dongchimi/dongchimi-galaxy.apk.b64.txt`에 넣고
   `dongchimi/update.json`의 versionCode 100, versionName "4.60",
   sha256(APK)를 갱신합니다. `notes`에는 4.24~4.60의 사용자 체감 변경
   (금융·결제·비밀번호 화면 보호, 마이크 안전 강화, 이름 부르기 안내)을
   두 줄 이내로 적습니다.
3. 플레이판: `JAVA_HOME=... ANDROID_HOME=... KS_PASS=... BUNDLETOOL=... sh build-play.sh`
   → `dongchimi-play.aab` (targetSdk 36, 4.60 / 100). 매니페스트에서
   `REQUEST_INSTALL_PACKAGES`·`ApkFileProvider`·`UpdateReceiver`가 빠졌는지,
   `Flavor.PLAY=true`인지 확인합니다.
4. 빌드 뒤 `aapt2 dump badging`으로 versionCode 100·versionName 4.60을 확인하고,
   실기기에서 업데이트 설치·설정 유지·금융 화면 숨김·이름 부르기 안내를
   확인합니다.
