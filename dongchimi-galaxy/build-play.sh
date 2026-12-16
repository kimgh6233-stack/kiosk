#!/bin/sh
# 동치미 플레이판(AAB)을 만듭니다. 패드판과 분리된 빌드입니다.
# - targetSdk 36, AAB, 자가 업데이트 제거, 접근성 축소(Flavor.PLAY)
# 필요한 것: JDK 17, 안드로이드 SDK 플랫폼 36·빌드 도구 36, bundletool.jar
# 사용법: JAVA_HOME=... ANDROID_HOME=... KS_PASS=... BUNDLETOOL=... sh build-play.sh
# 서명 비밀번호는 코드에 적지 않고 환경 변수로만 받습니다.
set -e
SRC=$(cd "$(dirname "$0")" && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
cp -r "$SRC/app" "$WORK/"
[ -f "$SRC/dongchimi-debug.keystore" ] && cp "$SRC/dongchimi-debug.keystore" "$WORK/"
cd "$WORK"
JAVA_HOME="${JAVA_HOME:?JAVA_HOME을 정해 주세요}"
ANDROID_HOME="${ANDROID_HOME:?ANDROID_HOME을 정해 주세요}"
BUNDLETOOL="${BUNDLETOOL:?BUNDLETOOL(bundletool.jar 경로)을 정해 주세요}"
export PATH="$JAVA_HOME/bin:$PATH"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
AJAR="$ANDROID_HOME/platforms/android-36/android.jar"
JAVA_PKG=app/src/main/java/com/dongchimi/app

# 플레이판 표시
python3 - <<'PY'
import pathlib, re
flavor = pathlib.Path("app/src/main/java/com/dongchimi/app/Flavor.java")
flavor.write_text(flavor.read_text().replace("PLAY = false", "PLAY = true"))
manifest = pathlib.Path("app/src/main/AndroidManifest.xml")
s = manifest.read_text()
# 자가 업데이트 권한·제공자·수신자 제거 (플레이 정책)
s = s.replace('    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n', '')
s = re.sub(r'        <provider\n            android:name="\.ApkFileProvider".*?/>\n', '', s, flags=re.S)
s = re.sub(r'        <receiver\n            android:name="\.UpdateReceiver".*?</receiver>\n', '', s, flags=re.S)
manifest.write_text(s)
# 자가 업데이트 코드를 빈 껍데기로 바꿉니다. 설치·다운로드 코드가 남지 않습니다.
pathlib.Path("app/src/main/java/com/dongchimi/app/UpdateManager.java").write_text('''package com.dongchimi.app;

import android.content.Context;

/** 플레이판에는 자가 업데이트가 없습니다. 업데이트는 플레이 스토어가 맡습니다. */
public class UpdateManager {
    public static final String UPDATE_JSON_URL = "";
    public interface StatusListener { void onStatus(String text); }
    public UpdateManager(Context context) { }
    public void setStatusListener(StatusListener listener) { }
    public void checkOnStart() { }
    public void checkManually() { }
    public void onResume() { }
}
''')
for name in ("UpdateReceiver.java", "ApkFileProvider.java"):
    p = pathlib.Path("app/src/main/java/com/dongchimi/app") / name
    if p.exists():
        p.unlink()
PY


# 저장소 소스는 그림이 .b64.txt로 들어 있어 빌드 전에 원래 그림으로 되돌립니다.
python3 - <<'PYEOF'
import base64, pathlib
for p in pathlib.Path("app/src/main/res").rglob("*.b64.txt"):
    out = pathlib.Path(str(p)[:-len(".b64.txt")])
    if not out.exists():
        out.write_bytes(base64.b64decode(p.read_text()))
PYEOF

OUT=build
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/module"
"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/res.zip"
"$BT/aapt2" link --proto-format -o "$OUT/base.apk" -I "$AJAR" \
  --manifest app/src/main/AndroidManifest.xml \
  --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 36 \
  --version-code "${VERSION_CODE:-102}" --version-name "${VERSION_NAME:-4.62}" \
  "$OUT/res.zip"

find app/src/main/java "$OUT/gen" -name "*.java" > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -cp "$AJAR" -d "$OUT/classes" @"$OUT/sources.txt"
"$BT/d8" --lib "$AJAR" --min-api 26 --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class")

# AAB 모듈 구조: manifest/, res/, dex/, resources.pb
cd "$OUT"
unzip -qo base.apk -d module-unzip
mkdir -p module/manifest module/dex
cp module-unzip/AndroidManifest.xml module/manifest/
cp -r module-unzip/res module/ 2>/dev/null || true
cp module-unzip/resources.pb module/
cp dex/classes.dex module/dex/
cat > BundleConfig.json <<'JSON'
{"bundletool":{"version":"1.18.1"},"optimizations":{"splits_config":{"split_dimension":[{"value":"ABI","negate":true},{"value":"SCREEN_DENSITY","negate":true},{"value":"LANGUAGE","negate":true}]}}}
JSON
cd module && zip -qr ../base.zip . && cd ..
"$JAVA_HOME/bin/java" -jar "$BUNDLETOOL" build-bundle \
  --modules=base.zip --output=unsigned.aab --config=BundleConfig.json
cd ..

if [ ! -f dongchimi-debug.keystore ]; then
  echo "서명 키가 없어요. 새 키를 만들면 기존 설치본이 업데이트를 거부해요. 중단합니다." >&2
  exit 1
fi
"$JAVA_HOME/bin/jarsigner" -keystore dongchimi-debug.keystore \
  -storepass "$KS_PASS" -keypass "$KS_PASS" \
  -signedjar dongchimi-play.aab "$OUT/unsigned.aab" dongchimi 2>/dev/null \
  || "$JAVA_HOME/bin/jarsigner" -keystore dongchimi-debug.keystore \
  -storepass "$KS_PASS" -keypass "$KS_PASS" \
  -signedjar dongchimi-play.aab "$OUT/unsigned.aab" \
  "$("$JAVA_HOME/bin/keytool" -list -keystore dongchimi-debug.keystore -storepass "$KS_PASS" 2>/dev/null | awk -F, '/PrivateKeyEntry/{print $1}' | head -1)"
cp dongchimi-play.aab "$SRC/"
ls -la "$SRC/dongchimi-play.aab"
