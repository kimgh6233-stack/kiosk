# 동치미 갤럭시 앱 소스 (4.21, versionCode 61)

피클·클라우드가 코드를 볼 수 있게 만든 소스 묶음이에요.
서명 키와 비밀번호는 이 묶음에 없어요. 서명은 패드 1.8과 같은 구름이 키로만 해요.

## 패드판과 플레이판 분리 (2026-12-16 확정)
- 패드판: `build-apk.sh` — targetSdk 34, 고정 주소 자동 업데이트 유지.
- 플레이판: `build-play.sh` — targetSdk 36, AAB, 자가 업데이트(권한·UpdateManager·UpdateReceiver·ApkFileProvider) 제거,
  접근성은 이미 열린 화면에서 한 번 눌러 주기로 축소(검색·입력·스크롤 제거), 이름 부르기 상시 듣기 기본 꺼짐.
- 개인정보처리방침: https://kimgh6233-stack.github.io/kiosk/dongchimi/privacy.html (앱 안 버튼 연결)
- 그림은 `.b64.txt`로 들어 있고 빌드 스크립트가 빌드 전에 원래 그림으로 되돌립니다.
- 미사용 후드 그림 13장(2.34MB)은 4.21 빌드에서 뺐습니다. 저장소에 남은 옛 `char_*.png.b64.txt` 파일 삭제는 별도 커밋이 필요합니다.
