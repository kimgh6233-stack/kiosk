#!/bin/bash
# 동치미 갤럭시 앱 빌드: ./build.sh
#  - 버전은 version.properties 한 곳에서만 바꾼다 (code 는 늘 1씩 올린다).
#  - 서명 키: DONGCHIMI_KEYSTORE (기본 signing/dongchimi.p12), 비밀번호: DONGCHIMI_KEY_PASS
#  - FLAVOR=direct (기본): release/dongchimi.apk, release/version.json → 고정 주소에 올리면 앱이 스스로 업데이트
#  - FLAVOR=play: release/play/dongchimi-play.apk (+ AAB) → 플레이 스토어용. 자가 업데이트·설치 권한·인터넷 없음
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
TOOLS="$HERE/.tools"
BUILD="$HERE/build"
source version.properties
FLAVOR="${FLAVOR:-direct}"
case "$FLAVOR" in direct|play) ;; *) echo "FLAVOR 는 direct 또는 play"; exit 1;; esac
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
if ! javac -nowarn -encoding UTF-8 --release 8 -cp "$ANDROID" -d "$BUILD/classes" $(find src "src-$FLAVOR" -name '*.java') > "$BUILD/javac.log" 2>&1; then
  grep -v "Picked up" "$BUILD/javac.log"; echo "컴파일 오류로 멈춤"; exit 1
fi
java -cp "$CP" com.android.dx.command.Main --dex --min-sdk-version=26 --output="$BUILD/stage/classes.dex" "$BUILD/classes"

# 4) 자원 + dex 묶기
cp -r app/. "$BUILD/stage/"
if [ "$FLAVOR" = play ]; then
  # 플레이 정책: 스스로 업데이트하지 않는다 → 설치 권한·인터넷·설치 결과 수신기를 뺀다
  python3 - "$BUILD/stage/AndroidManifest.xml" <<'PY'
import sys, re
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
for pat in [r'\s*<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>',
            r'\s*<uses-permission android:name="android.permission.INTERNET"/>',
            r'\s*<receiver android:exported="false" android:name=".UpdateReceiver"/>']:
    s, n = re.subn(pat, '', s)
    assert n == 1, pat
open(p, 'w', encoding='utf-8').write(s)
PY
fi
java -cp "$CP" brut.apktool.Main b "$BUILD/stage" -o "$BUILD/unsigned.apk" 2>&1 | grep -v JAVA_OPTIONS | grep -v "^I:" || true

# 5) 정렬 → 서명 → 확인
python3 tools/zipalign.py "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
javac -nowarn -cp "$CP" -d "$BUILD/signer" tools/signer/Signer.java
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED --add-exports java.base/sun.security.util=ALL-UNNAMED -cp "$CP:$BUILD/signer" Signer "$KEYSTORE" dongchimi "$BUILD/aligned.apk" "$BUILD/signed.apk"
python3 tools/zipalign.py check "$BUILD/signed.apk"

# 6) 내보내기
if [ "$FLAVOR" = play ]; then
  mkdir -p release/play
  cp "$BUILD/signed.apk" release/play/dongchimi-play.apk
  # 플레이 스토어 업로드용 앱 번들(AAB): 자원을 proto 형식으로 바꿔 base 모듈로 묶고 같은 키로 서명
  BT="$TOOLS/bundletool-all-1.18.3.jar"
  [ -f "$BT" ] || curl -sfL -o "$BT" https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar
  AAPT2="$TOOLS/aapt2"
  [ -x "$AAPT2" ] || { (cd "$TOOLS" && unzip -o -q -j "$(ls "$TOOLS"/lib/apktool-lib-*.jar)" prebuilt/linux/aapt2_64 && mv aapt2_64 aapt2 && chmod +x aapt2); }
  "$AAPT2" convert --output-format proto -o "$BUILD/proto.apk" "$BUILD/unsigned.apk"
  python3 - "$BUILD/proto.apk" "$BUILD/base.zip" <<'PY'
import sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(src) as zi, zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as zo:
    for n in zi.namelist():
        if n.endswith('/') or n.startswith('META-INF/'):
            continue
        if n == 'AndroidManifest.xml': t = 'manifest/AndroidManifest.xml'
        elif n == 'resources.pb' or n.startswith('res/') or n.startswith('assets/'): t = n
        elif n.endswith('.dex'): t = 'dex/' + n
        else: t = 'root/' + n
        zo.writestr(t, zi.read(n))
PY
  rm -f release/play/dongchimi.aab
  java -jar "$BT" build-bundle --modules="$BUILD/base.zip" --output=release/play/dongchimi.aab 2>&1 | grep -v "Picked up" || true
  jarsigner -keystore "$KEYSTORE" -storetype PKCS12 -storepass:env DONGCHIMI_KEY_PASS -digestalg SHA-256 -sigalg SHA256withRSA \
    release/play/dongchimi.aab dongchimi 2>&1 | grep -v "Picked up" || true
  java -jar "$BT" validate --bundle=release/play/dongchimi.aab 2>&1 | grep -v "Picked up" | tail -1
  jarsigner -verify release/play/dongchimi.aab 2>&1 | grep -v "Picked up" | head -1
  echo "완료(플레이): release/play/dongchimi-play.apk, release/play/dongchimi.aab ($VERSION_NAME, code $VERSION_CODE)"
  exit 0
fi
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
