#!/usr/bin/env python3
"""서명이 끝난 APK를 앱이 스스로 받는 고정 주소에 올릴 모양으로 바꿉니다.

동치미 앱은 아래 한 주소만 봅니다(UpdateManager.UPDATE_JSON_URL).
  https://kimgh6233-stack.github.io/kiosk/dongchimi/update.json

사용법:
  python3 publish-update.py <apk경로> <versionCode> <versionName> "<안내문>" [--dry-run]

하는 일:
  1. APK의 SHA-256을 계산합니다.
  2. APK를 base64 글자로 바꿔 dongchimi/dongchimi-galaxy.apk.b64.txt 에 넣습니다.
  3. dongchimi/update.json 을 새 버전·해시·안내문으로 씁니다.
  4. 커밋은 하지 않습니다. 값을 확인한 뒤 직접 커밋·푸시하세요.

주의: 서명 인증서가 패드에 깔린 것과 같아야 업데이트가 됩니다.
      비밀번호·키 값은 이 스크립트도 로그도 남기지 않습니다.
"""
import base64
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APK_B64_URL = "https://kimgh6233-stack.github.io/kiosk/dongchimi/dongchimi-galaxy.apk.b64.txt"


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--")]
    if len(args) != 4:
        print(main.__doc__.strip().split("\n\n")[1])
        return 2
    apk, code, name, notes = args[0], args[1], args[2], args[3]
    dry = "--dry-run" in flags
    if not os.path.isfile(apk):
        print(f"APK를 찾을 수 없습니다: {apk}")
        return 2
    try:
        version_code = int(code)
    except ValueError:
        print(f"versionCode는 숫자여야 합니다: {code}")
        return 2
    data = open(apk, "rb").read()
    digest = hashlib.sha256(data).hexdigest()
    b64 = base64.b64encode(data).decode("ascii")
    target_dir = os.path.join(ROOT, "dongchimi")
    apk_txt = os.path.join(target_dir, "dongchimi-galaxy.apk.b64.txt")
    json_path = os.path.join(target_dir, "update.json")
    info = {
        "versionCode": version_code,
        "versionName": name,
        "notes": notes,
        "apkBase64Url": APK_B64_URL,
        "sha256": digest,
    }
    print(f"APK            : {apk} ({len(data):,} bytes)")
    print(f"versionCode    : {version_code}")
    print(f"versionName    : {name}")
    print(f"sha256         : {digest}")
    print(f"base64 본문     : {apk_txt} ({len(b64):,} 글자)")
    print(f"update.json    : {json_path}")
    if dry:
        print("--dry-run 이라 파일은 쓰지 않았습니다.")
        return 0
    os.makedirs(target_dir, exist_ok=True)
    with open(apk_txt, "w", encoding="ascii") as f:
        f.write(b64)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(info, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("다 썼습니다. 다름으로 확인하세요:")
    print("  git -C <저장소> diff --stat")
    print("  git -C <저장소> commit -m '동치미 " + name + " 배포' && git push")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
