#!/bin/bash
# 동치미 시뮬레이션: ./tools/sim/run.sh [direct|play] [테스트클래스...]
# 먼저 같은 FLAVOR 로 ./build.sh 를 돌려 build/ 를 만들어 둔다.
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"
FLAVOR="${1:-play}"; shift || true
TESTS="${*:-ScreenSim PetSim}"
OUT="${SIM_OUT:-$R/build/sim-$FLAVOR}"
mkdir -p "$OUT/cls" "$OUT/cfg/com/android/tools"
rm -f "$OUT"/*.png "$OUT"/*.txt
cat > "$OUT/cfg/com/android/tools/test_config.properties" <<P
android_merged_manifest=$R/build/stage/AndroidManifest.xml
android_resource_apk=$R/build/unsigned.apk
android_merged_assets=$R/app/assets
android_custom_package=com.dongchimi.app
P
SIMCP=$(ls "$R"/.tools/sim/*.jar | tr '\n' ':'); ANDROID=$(ls "$R"/.tools/lib/android-all-*.jar)
javac -nowarn -encoding UTF-8 -cp "$SIMCP$ANDROID:$R/build/classes" -d "$OUT/cls" "$R"/tools/sim/src/*.java
cd "$OUT"
java -Dout="$OUT" -Xmx3g -cp "$OUT/cfg:$OUT/cls:$R/build/classes:$SIMCP$ANDROID" org.junit.runner.JUnitCore $TESTS
