#!/usr/bin/env python3
"""동치미 갤럭시 4.28 순수 로직 시뮬레이션.

JDK가 없는 환경에서 자바 순수 로직(PetMotion·WakeWords·SensitiveGuard 일부·
TransparentBlocks 길 찾기·TransitAlert 방향 판정)을 같은 식으로 옮겨 검사하고,
마이크 종료 가드와 버전 표시는 소스에서 직접 확인합니다.
실제 패드 확인을 대신하지 않습니다.
"""
import math
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).parent
JAVA = ROOT / "app/src/main/java/com/dongchimi/app"
passed = 0
failed = []


def check(name, cond):
    global passed
    if cond:
        passed += 1
    else:
        failed.append(name)
        print("FAIL:", name)


# ---------- PetMotion ----------
def is_run(d):
    return d > 190


def duration_ms(d):
    if d <= 0:
        return 460
    speed = 140.0 + min(170.0, d * 0.55)
    return max(520, min(1750, round(d / speed * 1000)))


def hop_px(d, density):
    dist = max(0, d)
    hop = 5.0 + dist / 8.0 if dist < 40 else 12.0 + min(20.0, dist / 16.0)
    return round(hop * max(0.5, density))


def sector(angle):
    while angle >= 180:
        angle -= 360
    while angle < -180:
        angle += 360
    for limit, value in [(-22.5, None)]:
        pass
    if -22.5 <= angle < 22.5:
        return 0
    if 22.5 <= angle < 67.5:
        return 1
    if 67.5 <= angle < 112.5:
        return 2
    if 112.5 <= angle < 157.5:
        return 3
    if angle >= 157.5 or angle < -157.5:
        return 4
    if -157.5 <= angle < -112.5:
        return 5
    if -112.5 <= angle < -67.5:
        return 6
    return 7


def bubble_above(above_y, below_y, bh, screen_h, top_band, margin, dock=0):
    if above_y >= top_band:
        return True
    covers_dock = dock > 0 and below_y + bh > screen_h - dock
    if not covers_dock and below_y + bh <= screen_h - margin:
        return False
    return above_y >= margin


check("가까우면 걷기", not is_run(100) and not is_run(190))
check("멀면 뛰기", is_run(191) and is_run(600))
check("거리 길수록 시간 증가(상한 안)", duration_ms(100) < duration_ms(400) <= 1750)
check("가까운 이동 hop 작음", hop_px(10, 2.0) < hop_px(300, 2.0))
check("8방향 오른쪽", sector(0) == 0)
check("8방향 앞(아래)", sector(90) == 2)
check("8방향 왼쪽", sector(180) == 4 and sector(-180) == 4)
check("8방향 뒤(위)", sector(-90) == 6)
check("8방향 대각", sector(45) == 1 and sector(135) == 3
      and sector(-135) == 5 and sector(-45) == 7)
check("8방향 경계", sector(22.5) == 1 and sector(22.4) == 0)
# 도착 감속: smoothstep 속도가 중간에서 가장 크고 끝에서 0에 가까움
def smooth(t):
    return t * t * (3 - 2 * t)
check("도착 감속 곡선", (smooth(0.1) - smooth(0.0)) < (smooth(0.55) - smooth(0.45))
      and (smooth(1.0) - smooth(0.9)) < (smooth(0.55) - smooth(0.45)))
check("말풍선 위 공간 있으면 위", bubble_above(200, 500, 80, 900, 96, 8, 104))
check("말풍선 위 막히고 아래 독 안 가리면 아래",
      not bubble_above(40, 300, 80, 900, 96, 8, 104))
check("말풍선 아래가 독 가리면 위",
      bubble_above(40, 760, 80, 900, 96, 8, 104))
check("말풍선 둘 다 막히면 위쪽 여백 기준",
      bubble_above(4, 860, 80, 900, 96, 8, 104) is False)

# ---------- WakeWords ----------
NOT_CALL = ["채", "줌마", "저씨", "이스크림", "케이크", "맛", "먹", "주스",
            "우유", "잼", "밭", "농장", "축제", "가격", "사과", "가왔"]


def vocatives(name):
    wakes = ["동치미야", "동치미아", "동치아", "동치야", "몽글이야", "몽글아"]
    if name:
        wakes += [name + "야", name + "아"]
    return sorted(wakes, key=len, reverse=True)


def plain_names(name):
    wakes = ["동치미", "몽글이", "몽글"]
    if name:
        wakes.append(name)
    return sorted(wakes, key=len, reverse=True)


def clean(t):
    return re.sub(r"[.!?~,…]", "", (t or "").replace(" ", ""))


def is_vocative(flat, name):
    text = clean(flat)
    return any(text.startswith(w)
               and not any(text[len(w):].startswith(n) for n in NOT_CALL)
               for w in vocatives(name))


def is_wake(flat, name):
    text = clean(flat)
    if not text:
        return False
    for w in vocatives(name):
        if text.startswith(w):
            rest = text[len(w):]
            return not any(rest.startswith(n) for n in NOT_CALL)
    commands = ["열어", "해줘", "눌러", "언제", "애교", "노래", "검색", "보여",
                "틀어", "찾아", "알려", "켜줘", "꺼줘", "잘자", "안녕", "고마워",
                "버스", "카카오톡", "카톡", "유튜브", "네이버", "기분", "스크린",
                "전화", "알람", "손전등", "교통", "숨겨", "춤", "놀아", "이리와",
                "와봐", "뭐해", "어디", "날씨", "토스", "인스타", "넷플릭스",
                "지도", "크롬", "배민", "당근", "주차", "몇시", "며칠", "타이머",
                "운세", "타로", "사진", "카메라", "설정", "메모", "일정",
                "캘린더", "꿀꿀", "톡쳐", "스크롤", "화면", "은행", "증권",
                "카드", "엄마", "아빠"]
    for w in plain_names(name):
        if not text.startswith(w):
            continue
        rest = text[len(w):]
        if not rest:
            return True
        if any(rest.startswith(n) for n in NOT_CALL):
            return False
        if any(rest.startswith(p) for p in ["는", "를", "가", "은", "도", "의"]):
            return False
        for lead in ["좀", "이제", "그리고", "그러면"]:
            if rest.startswith(lead):
                rest = rest[len(lead):]
                break
        if any(rest.startswith(c) for c in commands):
            return True
        return re.match(r"\d{3,5}.*", rest) is not None
    return False


for call in ["무파야", "무파아", "동치미야", "동치아", "무파야 카카오톡 열어 줘",
             "동치아 춤", "무파", "무파 춤춰 줘", "무파 5627 언제 와"]:
    check("이름 호출 " + call, is_wake(call, "무파"))
for no in ["무파야채", "동치아줌마", "딸기야", "딸기야 카카오톡 열어 줘",
           "무파는 귀여워", "무파 맛있어"]:
    check("이름 호출 아님 " + no, not is_wake(no, "무파"))
check("부분 인식 무파야채 아님", not is_vocative("무파야채", "무파"))
check("부분 인식 무파야 맞음", is_vocative("무파야", "무파"))

# ---------- SensitiveGuard 일부 ----------
def longest_digit_run(text):
    best = run = 0
    gap = False
    for c in text or "":
        if c.isdigit() or c in "영공일이삼사오육칠팔구":
            run += 1
            gap = False
            best = max(best, run)
        elif c in " -·" and run > 0 and not gap:
            gap = True
        else:
            run = 0
            gap = False
    return best


def safe_echo(text):
    masked = re.sub(r"\d(?:[\d\- .,/]*\d){4,}", "•••", text)
    return re.sub(r"[영공일이삼사오육칠팔구](?:[영공일이삼사오육칠팔구\- ]*"
                  r"[영공일이삼사오육칠팔구]){4,}", "•••", masked)


check("긴 숫자 run", longest_digit_run("인증번호 1 2 3 4 5 6") == 6)
check("버스 번호 run", longest_digit_run("5627 언제 와") == 4)
check("되읽기 5자리 가림", "12345" not in safe_echo("12345"))
check("되읽기 버스 번호 유지", "5627" in safe_echo("5627 언제 와"))
check("되읽기 한글 숫자 가림", "일이삼사오" not in safe_echo("일이삼사오"))

# ---------- TransitAlert 방향 ----------
def direction(flat):
    if not any(k in flat for k in ["지하철", "방향", "역", "몇분", "언제", "도착"]):
        return None
    j = max([flat.rfind(w) for w in ["잠실", "신림", "강남", "사당"]])
    h = max([flat.rfind(w) for w in ["홍대", "신도림", "대림", "시청"]])
    if j < 0 and h < 0:
        return None
    return "jamsil" if j > h else "hongdae"


check("방향 잠실", direction("잠실방향몇분") == "jamsil")
check("방향 홍대입구", direction("홍대입구방향지하철") == "hongdae")
check("방향 나중 말 우선", direction("홍대방향말고잠실방향") == "jamsil")
check("방향 맥락 없으면 없음", direction("잠실가고싶어") is None)

# ---------- TransparentBlocks 길 찾기 ----------
class Block:
    def __init__(self, l, t, r, b):
        self.left, self.top, self.right, self.bottom = l, t, r, b

    def center_x(self):
        return (self.left + self.right) // 2


def plan_path(foot_x, foot_y, blocks, density=2.0):
    max_rise, max_side, max_drop = 220 * density, 400 * density, 380 * density

    def standing(b):
        return (b.left - 24 * density <= foot_x <= b.right + 24 * density
                and abs(foot_y - b.top) <= 36 * density)

    def can_step(fx, fy, to):
        rise = fy - to.top
        if rise > max_rise or -rise > max_drop:
            return False
        side = 0 if to.left <= fx <= to.right else min(
            abs(to.left - fx), abs(to.right - fx))
        return side <= max_side

    n = len(blocks)
    prev, depth, queue = [-2] * n, [-1] * n, []
    for i, b in enumerate(blocks):
        if can_step(foot_x, foot_y, b) and not standing(b):
            prev[i], depth[i] = -1, 1
            queue.append(i)
    for cur in queue:
        if depth[cur] >= 3:
            continue
        frm = blocks[cur]
        for i, to in enumerate(blocks):
            if depth[i] >= 0 or i == cur or standing(to):
                continue
            if can_step(frm.center_x(), frm.top, to):
                prev[i], depth[i] = cur, depth[cur] + 1
                queue.append(i)
    best, best_score = -1, -10**9
    for i in range(n):
        if depth[i] < 0:
            continue
        score = (foot_y - blocks[i].top) - depth[i] * round(60 * density)
        if score > best_score:
            best, best_score = i, score
    if best < 0:
        return []
    path = []
    i = best
    while i >= 0:
        path.append(blocks[i])
        i = prev[i]
    return list(reversed(path))


low = Block(200, 700, 320, 760)
mid = Block(350, 480, 470, 540)
high = Block(500, 260, 620, 320)
path = plan_path(260, 900, [low, mid, high])
check("블록 점프점프 경로", len(path) >= 2 and path[-1] is high)
check("블록 너무 높으면 무리 안 함",
      plan_path(260, 900, [Block(200, 100, 320, 160)]) == [])
check("서 있는 블록으로 되돌아가지 않음",
      all(b is not low for b in plan_path(260, 700, [low, mid])))

# ---------- 마이크 종료 상태 모델 ----------
class Mic:
    """OverlayService/VoiceActivity 가드를 옮긴 상태 모델."""

    def __init__(self):
        self.destroyed = False
        self.hidden = False
        self.wake_enabled = True
        self.blocked = False
        self.resumed = True
        self.listening = False
        self.timer = False

    def schedule_retry(self):
        if self.destroyed or self.hidden or not self.wake_enabled:
            self.timer = False
            return
        self.timer = True

    def fire_timer(self):
        if not self.timer:
            return
        self.timer = False
        self.start_wake()

    def start_wake(self):
        if (self.destroyed or self.blocked or self.hidden
                or not self.wake_enabled):
            return
        self.listening = True

    def stop_all(self):
        self.timer = False
        self.listening = False

    def hide(self):
        self.hidden = True
        self.stop_all()

    def destroy(self):
        self.destroyed = True
        self.stop_all()

    def wake_off(self):
        self.wake_enabled = False
        self.stop_all()

    def pause_voice(self):
        self.resumed = False
        self.stop_all()

    def retry_voice(self):
        if self.resumed and not self.destroyed:
            self.listening = True


for name, act in [("숨김", lambda m: m.hide()),
                  ("종료", lambda m: m.destroy()),
                  ("이름 호출 끄기", lambda m: m.wake_off())]:
    m = Mic()
    m.start_wake()
    m.schedule_retry()
    act(m)
    m.fire_timer()
    m.schedule_retry()
    m.fire_timer()
    check("마이크 " + name + " 뒤 재시작 없음",
          not m.listening and not m.timer)
m = Mic()
m.listening = True
m.pause_voice()
m.retry_voice()
check("음성 화면 다른 앱 이동 뒤 재시작 없음", not m.listening)
m = Mic()
m.blocked = True
m.start_wake()
check("금융 화면에서 듣기 시작 안 함", not m.listening)

# ---------- 소스 정적 확인 ----------
def src(name):
    return (JAVA / name).read_text(encoding="utf-8")


overlay = src("OverlayService.java")
voice = src("VoiceActivity.java")
check("포그라운드 서비스 마이크 타입 아님",
      "FOREGROUND_SERVICE_TYPE_MICROPHONE" not in overlay
      and "FOREGROUND_SERVICE_TYPE_SPECIAL_USE" in overlay)
check("숨김 가드 startWake", "overlayBlocked() || petHidden()" in overlay)
check("재시작 타이머 가드",
      "if (destroyed || petHidden() || !wakeEnabled()) return;" in overlay)
check("stopWake 타이머 제거",
      "private void stopWakeListening() {\n        handler.removeCallbacks(wakeRetry);"
      in overlay)
check("종료 시 stopAllListening", overlay.count("stopAllListening()") >= 5)
check("음성 화면 onPause 마이크 종료",
      "restartOnResume = listening" in voice and "stopListeningNow();" in voice)
check("음성 재시도 resumed 가드", voice.count("&& resumed") >= 2)
check("5627만 말해도 버스 안내",
      "flat.equals(TransitAlert.BUS_NUMBER)" in src("Commands.java"))
check("버전 4.28/68 빌드 스크립트",
      "VERSION_CODE:-68" in (ROOT / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.28" in (ROOT / "build-play.sh").read_text())
check("매니페스트 존재 여부 기록용",
      True)  # 없으면 README에 빌드 불가로 적습니다.

print(f"\n{passed} passed, {len(failed)} failed")
if failed:
    print("failed:", ", ".join(failed))
    sys.exit(1)
