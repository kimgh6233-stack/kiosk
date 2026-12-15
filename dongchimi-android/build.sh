#!/bin/bash
# 동치미 갤럭시 앱 빌드: ./build.sh
#  - 버전은 version.properties 한 곳에서만 바꾼다 (code 는 늘 1씩 올린다).
#  - 서명 키: DONGCHIMI_KEYSTORE (기본 signing/dongchimi.p12), 비밀번호: DONGCHIMI_KEY_PASS
#  - 결과: release/dongchimi.apk, release/version.json  → 고정 주소에 이 두 파일만 올리면 앱이 알아챈다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
TOOLS="$HERE/.tools"
BUILD="$HERE/build"
source version.properties
KEYSTORE="${DONGCHIMI_KEYSTORE:-$HERE/signing/dongchimi.p12}"
: "${DONGCHIMI_KEY_PASS:?DONGCHIMI_KEY_PASS 환경변수에 서명 비밀번호를 넣어 주세요}"
APK_URL="${DONGCHIMI_APK_URL:-https://raw.githubusercontent.com/kimgh6233-stack/kiosk/claude/clever-johnson-vmiiew/dongchimi-android/release/dongchimi.apk}"

# 1) 도구 받기 (처음 한 번)
if [ ! -f "$TOOLS/.ok" ]; then
  mkdir -p "$TOOLS"
  (cd tools && mvn -q dependency:copy-dependencies -DoutputDirectory="$TOOLS/lib")
  touch "$TOOLS/.ok"
fi
CP="$(ls "$TOOLS"/lib/*.jar | grep -v android-all | tr '\n' ':')"
ANDROID="$(ls "$TOOLS"/lib/android-all-*.jar)"

rm -rf "$BUILD" && mkdir -p "$BUILD/classes" "$BUILD/stage" "$BUILD/signer"

# 2) 버전 반영
sed -i "s/^  versionCode: .*/  versionCode: $VERSION_CODE/; s/^  versionName: .*/  versionName: '$VERSION_NAME'/" app/apktool.yml

# 3) 자바 → class → dex
javac -nowarn -encoding UTF-8 --release 8 -cp "$ANDROID" -d "$BUILD/classes" $(find src -name '*.java') 2>&1 | grep -v "bootstrap\|^Note:\|^warning: \[options\]\|^1 warning\|^3 warnings" || true
ls "$BUILD/classes/com/dongchimi/app/MainActivity.class" >/dev/null
java -cp "$CP" com.android.dx.command.Main --dex --min-sdk-version=26 --output="$BUILD/stage/classes.dex" "$BUILD/classes"

# 4) 자원 + dex 묶기
cp -r app/. "$BUILD/stage/"
java -cp "$CP" brut.apktool.Main b "$BUILD/stage" -o "$BUILD/unsigned.apk" 2>&1 | grep -v JAVA_OPTIONS | grep -v "^I:" || true

# 5) 정렬 → 서명 → 확인
python3 tools/zipalign.py "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
javac -nowarn -cp "$CP" -d "$BUILD/signer" tools/signer/Signer.java
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED --add-exports java.base/sun.security.util=ALL-UNNAMED -cp "$CP:$BUILD/signer" Signer "$KEYSTORE" dongchimi "$BUILD/aligned.apk" "$BUILD/signed.apk"
python3 tools/zipalign.py check "$BUILD/signed.apk"

# 6) 내보내기
mkdir -p release
cp "$BUILD/signed.apk" release/dongchimi.apk
python3 - "$VERSION_CODE" "$VERSION_NAME" "$APK_URL" <<'PY'
import json, sys, hashlib
code, name, url = int(sys.argv[1]), sys.argv[2], sys.argv[3]
notes = [l.strip()[2:] for l in open('NOTES.md', encoding='utf-8') if l.startswith('- ')]
sha = hashlib.sha256(open('release/dongchimi.apk', 'rb').read()).hexdigest()
json.dump({'versionCode': code, 'versionName': name, 'apk': url, 'sha256': sha, 'notes': notes},
          open('release/version.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
PY
echo "완료: release/dongchimi.apk ($VERSION_NAME, code $VERSION_CODE)"
