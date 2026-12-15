"""압축하지 않은 파일(resources.arsc·그림)의 시작 위치를 4바이트에 맞춘다 (안드로이드 11+ 설치 조건)."""
import struct, sys, zipfile

def align(src, dst):
    zin = zipfile.ZipFile(src)
    with open(dst, 'wb') as f:
        zout = zipfile.ZipFile(f, 'w')
        for info in zin.infolist():
            data = zin.read(info.filename)
            ni = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            ni.compress_type = info.compress_type
            ni.external_attr = info.external_attr
            if info.compress_type == zipfile.ZIP_STORED:
                name_len = len(info.filename.encode('utf-8'))
                offset = f.tell()
                base = offset + 30 + name_len + 6
                pad = (-base) % 4
                ni.extra = struct.pack('<HHH', 0xD935, 2 + pad, 4) + b'\0' * pad
            zout.writestr(ni, data)
        zout.close()

def check(path):
    bad = []
    with open(path, 'rb') as f:
        z = zipfile.ZipFile(f)
        for i in z.infolist():
            if i.compress_type != zipfile.ZIP_STORED:
                continue
            f.seek(i.header_offset)
            h = f.read(30)
            n, e = struct.unpack('<HH', h[26:30])
            if (i.header_offset + 30 + n + e) % 4:
                bad.append(i.filename)
    return bad

if __name__ == '__main__':
    if sys.argv[1] == 'check':
        b = check(sys.argv[2])
        print('aligned' if not b else 'NOT aligned: %s' % b)
        sys.exit(1 if b else 0)
    align(sys.argv[1], sys.argv[2])
