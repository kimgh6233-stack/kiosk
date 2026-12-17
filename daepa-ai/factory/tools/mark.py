#!/usr/bin/env python3
"""대파 AI 숨은 고유번호 (보이지 않는 표식)

그림 속 색의 미세한 주파수 차이에 고유번호를 새긴다. 눈으로는 보이지 않고,
숨김 열쇠 파일이 있어야만 읽거나 같은 표식을 만들 수 있다.
누가 그림 파일을 복사해 가면, 열쇠로 읽어 낸 번호와 서버 통제실 번호표를 맞춰
원작자임을 증명한다.

- 열쇠 파일과 번호표는 저장소·독스에 절대 올리지 않는다 (서버 통제실·뮤즈 보관).
- 이 도구 자체에는 열쇠도 번호도 들어 있지 않다.

사용
  새기기:  python3 tools/mark.py embed --key 열쇠파일 --map 번호표.csv assets/<id> [...]
           번호표에 없는 대파 AI는 다음 번호를 이어서 배정하고 번호표에 적는다.
  확인:    python3 tools/mark.py check --key 열쇠파일 [--map 번호표.csv] 그림파일 [...]
필요: pip install pillow numpy opencv-python-headless
"""
import argparse, csv, datetime, glob, hashlib, hmac, os, sys
import numpy as np
import cv2
from PIL import Image

N = 512            # 기준 캔버스
B = 8              # 블록 크기
STRENGTH = float(os.environ.get("DAEPA_MARK_STRENGTH", "12"))    # 계수 차이 (클수록 튼튼, 작을수록 안 보임)
PAIRS = [((1, 2), (2, 1)), ((2, 2), (1, 3)), ((3, 1), (1, 3)), ((2, 3), (3, 2)), ((0, 3), (3, 0)), ((1, 4), (4, 1))]
NBITS = 56         # 8 확인 + 24 번호 + 24 서명


def load_key(path):
    raw = open(path, "rb").read().strip()
    try:
        k = bytes.fromhex(raw.decode())
    except Exception:
        k = raw
    if len(k) < 16:
        sys.exit("열쇠가 너무 짧습니다")
    return k


def H(key, msg):
    return hmac.new(key, msg.encode(), hashlib.sha256).digest()


def bits_of(b, n):
    out = []
    for byte in b:
        for i in range(8):
            out.append((byte >> (7 - i)) & 1)
    return out[:n]


def payload(key, serial):
    if not (0 <= serial < 1 << 24):
        sys.exit("번호 범위 밖")
    magic = H(key, "magic")[:1]
    sig = H(key, "sig:%d" % serial)[:3]
    raw = magic + serial.to_bytes(3, "big") + sig
    mask = H(key, "mask")[:7]
    return bits_of(bytes(a ^ b for a, b in zip(raw, mask)), NBITS)


def decode(key, bits):
    by = bytes(int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, NBITS, 8))
    raw = bytes(a ^ b for a, b in zip(by, H(key, "mask")[:7]))
    if raw[:1] != H(key, "magic")[:1]:
        return None
    serial = int.from_bytes(raw[1:4], "big")
    if raw[4:7] != H(key, "sig:%d" % serial)[:3]:
        return None
    return serial


def layout(key):
    """열쇠로 블록 순서·비트 배치·계수 쌍을 섞는다 (열쇠 없이는 위치를 모름)."""
    rng = np.random.default_rng(int.from_bytes(H(key, "layout")[:8], "big"))
    nb = (N // B) ** 2
    order = rng.permutation(nb)
    # 블록마다 두 계수 쌍에 서로 다른 비트를 싣는다
    bit = np.stack([(2 * np.arange(nb)) % NBITS, (2 * np.arange(nb) + 1) % NBITS], 1)
    p1 = rng.integers(0, len(PAIRS), nb)
    p2 = (p1 + 1 + rng.integers(0, len(PAIRS) - 1, nb)) % len(PAIRS)
    pair = np.stack([p1, p2], 1)
    flip = rng.integers(0, 2, (nb, 2))
    return order, bit, pair, flip


def to_canvas(im):
    im = im.convert("RGBA")
    if im.size != (N, N):
        im = im.resize((N, N), Image.LANCZOS)
    return np.array(im)


def embed_arr(arr, key, serial):
    bits = payload(key, serial)
    order, bit, pair, flip = layout(key)
    ycc = cv2.cvtColor(arr[:, :, :3], cv2.COLOR_RGB2YCrCb).astype(np.float32)
    Y = ycc[:, :, 0]
    A = arr[:, :, 3]
    g = N // B
    used = 0
    for k, idx in enumerate(order):
        by, bx = divmod(int(idx), g)
        ys, xs = by * B, bx * B
        if A[ys:ys + B, xs:xs + B].min() < 200:
            continue
        blk = Y[ys:ys + B, xs:xs + B]
        if blk.max() > 248 or blk.min() < 7:
            continue
        d = cv2.dct(blk)
        for j in range(2):
            (a, b) = PAIRS[pair[k, j]]
            want = bits[bit[k, j]] ^ flip[k, j]
            ca, cb = d[a], d[b]
            if want:
                if ca - cb < STRENGTH:
                    m = (STRENGTH - (ca - cb)) / 2; d[a] += m; d[b] -= m
            else:
                if cb - ca < STRENGTH:
                    m = (STRENGTH - (cb - ca)) / 2; d[b] += m; d[a] -= m
        Y[ys:ys + B, xs:xs + B] = cv2.idct(d)
        used += 1
    ycc[:, :, 0] = np.clip(Y, 0, 255)
    rgb = cv2.cvtColor(np.round(ycc).astype(np.uint8), cv2.COLOR_YCrCb2RGB)
    out = arr.copy()
    op = A > 0
    out[:, :, :3][op] = rgb[op]
    return out, used


def read_arr(arr, key):
    order, bit, pair, flip = layout(key)
    Y = cv2.cvtColor(arr[:, :, :3], cv2.COLOR_RGB2YCrCb).astype(np.float32)[:, :, 0]
    A = arr[:, :, 3]
    g = N // B
    score = np.zeros(NBITS)
    for k, idx in enumerate(order):
        by, bx = divmod(int(idx), g)
        ys, xs = by * B, bx * B
        if A[ys:ys + B, xs:xs + B].mean() < 200:
            continue
        d = cv2.dct(Y[ys:ys + B, xs:xs + B])
        for j in range(2):
            (a, b) = PAIRS[pair[k, j]]
            v = float(np.clip(d[a] - d[b], -2 * STRENGTH, 2 * STRENGTH))
            score[bit[k, j]] += -v if flip[k, j] else v
    bits = [1 if s > 0 else 0 for s in score]
    margin = float(np.min(np.abs(score))) if len(score) else 0
    return decode(key, bits), margin


def check_file(path, key):
    im = Image.open(path)
    arr = to_canvas(im)
    return read_arr(arr, key)


def load_map(path):
    rows = []
    if path and os.path.exists(path):
        with open(path, newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
    return rows


FIELDS = ["id", "serial", "marked", "files"]


def save_map(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in FIELDS})


def cmd_embed(a):
    key = load_key(a.key)
    rows = load_map(a.map)
    by_id = {r["id"]: r for r in rows}
    used_serials = {int(r["serial"]) for r in rows}
    floor = max(used_serials | {a.start - 1})
    for d in a.dirs:
        d = d.rstrip("/")
        cid = os.path.basename(d)
        if cid in by_id:
            serial = int(by_id[cid]["serial"])
        else:
            floor += 1
            serial = floor
            by_id[cid] = {"id": cid, "serial": str(serial)}
            rows.append(by_id[cid])
        files = sorted(glob.glob(os.path.join(d, "*.webp")) + glob.glob(os.path.join(d, "*.png")))
        prints = []
        for p in files:
            arr = to_canvas(Image.open(p))
            out, n = embed_arr(arr, key, serial)
            im = Image.fromarray(out, "RGBA")
            if p.endswith(".webp"):
                im.save(p, "WEBP", quality=a.quality, method=6, alpha_quality=100)
            else:
                im.save(p)
            got, margin = check_file(p, key)
            ok = got == serial
            prints.append("%s:%s" % (os.path.basename(p), hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]))
            print("%-40s 블록 %4d  %s" % (p, n, "새김 확인" if ok else "실패"))
            if not ok:
                sys.exit("표식 확인 실패: " + p)
        by_id[cid]["marked"] = datetime.date.today().isoformat()
        by_id[cid]["files"] = " ".join(prints)
    save_map(a.map, rows)
    print("번호표 저장:", a.map)


def cmd_check(a):
    key = load_key(a.key)
    rows = {int(r["serial"]): r["id"] for r in load_map(a.map)} if a.map else {}
    for p in a.files:
        got, margin = check_file(p, key)
        if got is None:
            print("%-40s 표식 없음 (또는 손상)" % p)
        else:
            who = rows.get(got)
            print("%-40s 표식 있음 · 번호표 %s" % (p, ("일치: " + who) if who else ("번호 " + str(got) if not rows else "에 없는 번호")))


def main():
    ap = argparse.ArgumentParser(description="대파 AI 숨은 고유번호")
    sp = ap.add_subparsers(dest="cmd", required=True)
    e = sp.add_parser("embed"); e.add_argument("--key", required=True); e.add_argument("--map", required=True)
    e.add_argument("--start", type=int, default=1); e.add_argument("--quality", type=int, default=92)
    e.add_argument("dirs", nargs="+"); e.set_defaults(fn=cmd_embed)
    c = sp.add_parser("check"); c.add_argument("--key", required=True); c.add_argument("--map")
    c.add_argument("files", nargs="+"); c.set_defaults(fn=cmd_check)
    a = ap.parse_args(); a.fn(a)


if __name__ == "__main__":
    main()
