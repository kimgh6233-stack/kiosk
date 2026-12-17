# 동치미 4.78 (versionCode 118)

4.78은 **4.77(`b01ccd9`)에서 넣은 튕김 방어 코드를 되살린 버전**입니다.
구름이가 `68e4934`에서 터치·버튼·백그라운드 콜백을 감싸는 좋은 변경을 넣으면서,
`b01ccd9`의 핵심 방어(`alive`·`showSafely`·`safePost`, `CrashKeeper.save` 직접 호출,
투명 여백 반사 호출 제거)가 함께 빠졌습니다. 4.78은 `37830d2`(구름이 4.77 빌드 스크립트) 기준으로
구름이의 좋은 변경은 그대로 두고, 빠진 방어만 다시 붙였습니다.

## 되살린 것 (튕김 방어)

- **`DongchimiApp`**: `CrashKeeper.install(this)`를 앱 시작 맨 앞에서 겁니다(4.77 그대로 유지).
  처리 못 한 오류의 스택과 안드로이드 시스템 종료 이유(ANR·네이티브 등)가 기기에 남습니다.
- **`MainActivity`**: `alive()`, `showSafely()`, `safePost()`, `firstCodeLine()` 복원.
  모든 오류 처리가 작은 `CrashKeeper.save`로 돌아갔습니다(큰 `OverlayService` 클래스를 오류 경로에서 부르지 않음).
  - `onCreate` 실패 화면에 **"동치미 다시 열기" 버튼**과 `CrashKeeper.describe(t)` 이유 표시.
  - "꺼진 이유 복사"가 **`CrashKeeper.fullReport`**(스택·줄 번호·시스템 종료 이유)를 복사.
  - 다이얼로그는 `showSafely`(isFinishing/isDestroyed 확인 + try), 지연 작업은 `safePost`,
    모든 버튼 처리는 try + `CrashKeeper.save`로 감쌌습니다.
- **`OverlayService`**: `ViewTreeObserver$OnComputeInternalInsetsListener` **반사 프록시 완전 제거**
  (`insetsReflectionFailed` 필드와 `DongchimiInsetsListener` 프록시까지 삭제). 삼성 패드에서 이 호출이 막히면
  `UndeclaredThrowableException`으로 앱이 꺼지던 원인을 원천 차단합니다. 창 전체가 터치를 받는 방식입니다.
  `recordCrash`는 `CrashKeeper.save`로, `describeCrash`는 `CrashKeeper.describe`로 통일.
- **`UpdateManager`**: 다이얼로그 3곳을 `showDialog()`(isFinishing/isDestroyed + try + `CrashKeeper.save`)로 복원.
  "설치 허용" 화면 열기도 try로 감쌌습니다.
- **`build-apk.sh`**: 기본 버전 **118 / 4.78**, 서명 인증서 SHA-256 검사(`42374629…`) 유지.

## 구름이 변경 중 그대로 둔 것

- 그림 `320px` 축소와 `.b64.txt` 자원 제외 → 설치 파일 **3.1MB**(4.76 4.9MB에서 감소).
- `SafeHandler`(예약 작업이 죽어도 앱이 멈추지 않게), 무파·빈 공간 터치 try, 두 번 터치 듣기·4초 설정 그대로.
- `CraftedVoice`·`TransitAlert`·`VoiceActivity`의 `Throwable` 확장과 음성 화면 버튼 try.
- `build-apk.sh`의 서명 인증서 검사(다른 키면 중단, `ALLOW_OTHER_KEY=1`은 확인용만).

## 이 환경에서 확인한 것

JDK 17 + Android SDK 플랫폼 34 + build-tools 34.0.0으로 저장소 소스를 그대로 빌드했습니다.
**임시 키로 만든 확인용 APK이며 폐기했습니다(보내면 안 됩니다). 배포용은 42 키로 다시 빌드해야 합니다.**

- `aapt2 compile/link` · `javac` · `d8` · `zipalign` · `apksigner`(v2·v3) 전부 통과.
- 산출물 `versionCode 118 / versionName 4.78`, 크기 3,104,804바이트.
- dex 확인: `main-delayed`·`main-birth-dialog`·`main-guide-dialog`·`update-dialog`·`overlay-pet-touch`·
  `overlay-root-touch`·`last_crash_stack`·`uncaught:`·`동치미 다시 열기` 있음 /
  `DongchimiInsetsListener` **없음**(반사 프록시 제거 확인).
- 서명 인증서 검사 동작 확인: 임시 키로 빌드하면 `exit 1`로 중단되고 APK를 복사하지 않습니다.

## 패드 확인 순서

1. 기존 동치미 위에 4.78을 업데이트 설치하고 버전 4.78을 확인합니다.
2. 앱을 열어 설정 화면이 먼저 뜨고 바로 꺼지지 않는지 봅니다.
3. 시작하기를 눌러 마이크를 "앱 사용 중에만 허용"해도 튕겨나가지 않는지 봅니다.
4. 홈 화면으로 나가 무파가 보이는지 봅니다(무파 주변 빈 곳은 이제 아래 앱이 눌리지 않는 게 정상).
5. 무파를 두 번 터치하면 제작 목소리로 대답하고 바로 듣는지 봅니다.
6. 그래도 꺼지면 다시 열어 맨 위 **"꺼진 이유 복사"**를 눌러 그 내용을 보내 주세요. 4.78은 스택·줄 번호·시스템 종료 이유까지 들어 있습니다.

## 남은 일 (구름이)

1. 이 소스(`4.78`)로 42 키 서명 빌드 — `JAVA_HOME=… ANDROID_HOME=… KS_PASS=… sh build-apk.sh`.
2. `python3 dongchimi-galaxy/publish-update.py <서명된 APK> 118 4.78 "안내문"` → `dongchimi/update.json` 반영 후 커밋·푸시.
3. 패드에서 위 순서대로 실기기 확인. 실기기 확인 전에는 완료가 아닙니다.
