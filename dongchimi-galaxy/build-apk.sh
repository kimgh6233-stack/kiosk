#!/bin/sh
# 동치미 갤럭시 앱 설치 파일(APK)을 만듭니다.
# 필요한 것: JDK 17, 안드로이드 SDK 빌드 도구와 플랫폼 34 (패드판)
# 사용법: JAVA_HOME=... ANDROID_HOME=... KS_PASS=... sh build-apk.sh
# 서명 비밀번호는 코드에 적지 않고 환경 변수로만 받습니다.
set -e
# 한글 폴더 이름에서 자바가 파일을 못 찾는 경우가 있어 임시 폴더에서 만듭니다.
SRC=$(cd "$(dirname "$0")" && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
cp -r "$SRC/app" "$WORK/"
KS_FILE="${KS_FILE:-$SRC/dongchimi-debug.keystore}"
[ -f "$KS_FILE" ] && cp "$KS_FILE" "$WORK/signing.keystore"
cd "$WORK"
JAVA_HOME="${JAVA_HOME:?JAVA_HOME을 정해 주세요}"
ANDROID_HOME="${ANDROID_HOME:?ANDROID_HOME을 정해 주세요}"
export PATH="$JAVA_HOME/bin:$PATH"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
AJAR="$ANDROID_HOME/platforms/android-34/android.jar"

# 저장소 소스는 그림이 .b64.txt로 들어 있어 빌드 전에 원래 그림으로 되돌립니다.
python3 - <<'PYEOF'
import base64, pathlib
for p in pathlib.Path("app/src/main/res").rglob("*.b64.txt"):
    out = pathlib.Path(str(p)[:-len(".b64.txt")])
    # 같은 이름의 webp가 있으면 png는 건너뜁니다(리소스 이름 충돌 방지, 4.71과 같은 webp 사용).
    if out.suffix == ".png" and (pathlib.Path(str(out)[:-4] + ".webp.b64.txt").exists() or pathlib.Path(str(out)[:-4] + ".webp").exists()):
        p.unlink()
        continue
    if not out.exists():
        out.write_bytes(base64.b64decode(p.read_text()))
    # 되돌린 뒤 원본 텍스트는 앱에 넣지 않습니다.
    p.unlink()
PYEOF

OUT=build
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$AJAR" \
  --manifest app/src/main/AndroidManifest.xml \
  --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "${VERSION_CODE:-112}" --version-name "${VERSION_NAME:-4.72}" \
  "$OUT/res.zip"

find app/src/main/java "$OUT/gen" -name "*.java" > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -cp "$AJAR" -d "$OUT/classes" @"$OUT/sources.txt"

"$BT/d8" --lib "$AJAR" --min-api 26 --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class")

cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex && cd ../..
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f signing.keystore ]; then
  echo "서명 키가 없어요. 새 키를 만들면 기존 설치본이 업데이트를 거부해요. 중단합니다." >&2
  exit 1
fi
"$BT/apksigner" sign --ks signing.keystore \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out dongchimi-galaxy.apk "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose dongchimi-galaxy.apk
# 4.63부터 쓰는 서명 키로만 내보냅니다. 키가 다르면 패드가 업데이트를 거부하므로 여기서 멈춥니다.
# (인증서 SHA-256 지문 앞부분이라 비밀값이 아닙니다.)
EXPECTED_CERT="${EXPECTED_CERT:-42:37:46:29:BD:23:DA:AE:B1:FD:89:D6:F6:04:D3:98}"
GOT_CERT=$("$BT/apksigner" verify --print-certs dongchimi-galaxy.apk \
  | grep -m1 "certificate SHA-256 digest" | awk '{print toupper($NF)}' | sed 's/../&:/g; s/:$//')
case "$GOT_CERT" in
  "$EXPECTED_CERT"*) echo "서명 키 확인: $GOT_CERT" ;;
  *) echo "서명 키가 달라요($GOT_CERT). 패드가 업데이트를 거부하니 내보내지 않습니다." >&2; exit 1 ;;
esac
cp dongchimi-galaxy.apk "$SRC/"
ls -la "$SRC/dongchimi-galaxy.apk"
