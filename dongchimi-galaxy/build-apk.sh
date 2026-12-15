#!/bin/sh
# 동치미 갤럭시 앱 설치 파일(APK)을 만듭니다.
# 필요한 것: JDK 17, 안드로이드 SDK 빌드 도구와 플랫폼 34
# 사용법: JAVA_HOME=... ANDROID_HOME=... KS_PASS=... sh build-apk.sh
# 서명 비밀번호는 코드에 적지 않고 환경 변수로만 받습니다.
set -e
# 한글 폴더 이름에서 자바가 파일을 못 찾는 경우가 있어 임시 폴더에서 만듭니다.
SRC=$(cd "$(dirname "$0")" && pwd)
WORK=$(mktemp -d)
cp -r "$SRC/app" "$WORK/"
[ -f "$SRC/dongchimi-debug.keystore" ] && cp "$SRC/dongchimi-debug.keystore" "$WORK/"
cd "$WORK"
JAVA_HOME="${JAVA_HOME:?JAVA_HOME을 정해 주세요}"
ANDROID_HOME="${ANDROID_HOME:?ANDROID_HOME을 정해 주세요}"
export PATH="$JAVA_HOME/bin:$PATH"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
AJAR="$ANDROID_HOME/platforms/android-34/android.jar"
OUT=build
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$AJAR" \
  --manifest app/src/main/AndroidManifest.xml \
  --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code 57 --version-name 4.17 \
  "$OUT/res.zip"

find app/src/main/java "$OUT/gen" -name "*.java" > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -cp "$AJAR" -d "$OUT/classes" @"$OUT/sources.txt"

"$BT/d8" --lib "$AJAR" --min-api 26 --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class")

cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex && cd ../..
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f dongchimi-debug.keystore ]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore dongchimi-debug.keystore \
    -storepass "$KS_PASS" -keypass "$KS_PASS" -alias dongchimi \
    -keyalg RSA -keysize 2048 -validity 3650 \
    -dname "CN=Dongchimi, O=Dongchimi, C=KR"
fi
"$BT/apksigner" sign --ks dongchimi-debug.keystore \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out dongchimi-galaxy.apk "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose dongchimi-galaxy.apk
cp dongchimi-galaxy.apk "$SRC/"
cp dongchimi-debug.keystore "$SRC/"
ls -la "$SRC/dongchimi-galaxy.apk"
