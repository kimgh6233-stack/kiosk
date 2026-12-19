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
import base64, io, pathlib
for p in pathlib.Path("app/src/main/res").rglob("*.b64.txt"):
    out = pathlib.Path(str(p)[:-len(".b64.txt")])
    if not out.exists():
        data = base64.b64decode(p.read_text())
        # 캐릭터 그림은 화면에서 작게 보이므로 빌드 때만 가로 320px로 줄입니다.
        # 원본(512px)은 저장소에 그대로 두고, 설치 파일만 작아져
        # 고정 주소 자동 업데이트로 올릴 수 있게 합니다.
        if out.suffix == ".webp":
            try:
                from PIL import Image
                im = Image.open(io.BytesIO(data)).convert("RGBA")
                if im.width > 320:
                    im = im.resize((320, int(im.height * 320 / im.width)),
                                   Image.LANCZOS)
                    buf = io.BytesIO()
                    im.save(buf, "WEBP", quality=85, method=4)
                    data = buf.getvalue()
            except Exception:
                pass
        out.write_bytes(data)
PYEOF
# 되돌린 뒤 .b64.txt 원본은 빌드 입력에서 뺏습니다. 넣은 채로 두면
# base64 글자가 통째로 자원으로 들어가 설치 파일이 두 배(9.4MB)로 커집니다.
find app/src/main/res -name "*.b64.txt" -delete

OUT=build
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$AJAR" \
  --manifest app/src/main/AndroidManifest.xml \
  --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "${VERSION_CODE:-138}" --version-name "${VERSION_NAME:-4.98}" \
  "$OUT/res.zip"

find app/src/main/java "$OUT/gen" -name "*.java" > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -cp "$AJAR" -d "$OUT/classes" @"$OUT/sources.txt"

"$BT/d8" --lib "$AJAR" --min-api 26 --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class")

# zip이 없는 환경(서버·리눅스 최소 설치)에서도 같은 결과가 나오게 합니다.
if command -v zip >/dev/null 2>&1; then
  (cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex)
else
  python3 - "$OUT/unsigned.apk" "$OUT/dex/classes.dex" <<'PYEOF'
import sys, zipfile
arc, cls = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(arc, "a", zipfile.ZIP_DEFLATED) as z:
    z.write(cls, "classes.dex")
PYEOF
fi
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f signing.keystore ]; then
  echo "서명 키가 없어요. 새 키를 만들면 기존 설치본이 업데이트를 거부해요. 중단합니다." >&2
  exit 1
fi
if [ -z "${KS_PASS:-}" ]; then
  echo "서명 키 비밀번호(KS_PASS)가 없어 빌드할 수 없어요. 새 키는 만들지 않습니다. 중단합니다." >&2
  exit 1
fi
"$BT/apksigner" sign --ks signing.keystore \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out dongchimi-galaxy.apk "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose dongchimi-galaxy.apk

# 서명 인증서가 패드에 깔린 것과 같은지 확인합니다. 키가 바뀌면
# 업데이트가 거부되어 패드는 옛 버전에 그대로 머물게 됩니다.
CERT=$("$BT/apksigner" verify --print-certs dongchimi-galaxy.apk \
  | grep -i "SHA-256 digest" | head -1 | awk '{print $NF}' | tr -d ':' | tr 'A-F' 'a-f')
EXPECT_CERT="${EXPECT_CERT_SHA:-42374629bd23daaeb1fd89d6f604d39864211009e3310e65c72036df581d71b7}"
echo "서명 인증서 SHA-256: $CERT"
case "$CERT" in
  "$EXPECT_CERT"*) ;;
  *)
    echo "서명 인증서가 패드에 깔린 것과 다릅니다. 이대로 올리면 기존 설치본이 업데이트를 거부합니다." >&2
    if [ "${ALLOW_OTHER_KEY:-0}" = "1" ]; then
      echo "확인용 빌드로 보고 계속합니다(ALLOW_OTHER_KEY=1). 배포하면 안 됩니다." >&2
    else
      exit 1
    fi
    ;;
esac

cp dongchimi-galaxy.apk "$SRC/"
ls -la "$SRC/dongchimi-galaxy.apk"
