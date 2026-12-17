#!/usr/bin/env python3
"""동치미 갤럭시 4.29 순수 로직 시뮬레이션 + 소스 가드 검사.

안드로이드에 기대지 않는 계산(WakeWords·PetMotion·SensitiveGuard 일부·
TransparentBlocks·TransitAlert 일부)을 같은 식으로 옮겨 검사하고,
마이크 종료 경로가 소스에 실제로 들어 있는지 패턴으로 확인합니다.
실제 패드 확인을 대신하지 않습니다.
"""
import pathlib
import re
import sys

BASE = pathlib.Path(__file__).resolve().parent
JAVA = BASE / "app/src/main/java/com/dongchimi/app"
passed = 0
failed = []


def check(name, cond):
    global passed
    if cond:
        passed += 1
    else:
        failed.append(name)


# ---------- WakeWords 거울 ----------
NOT_CALL = ["채", "줌마", "저씨", "이스크림", "케이크", "맛", "먹", "주스",
            "우유", "잼", "밭", "농장", "축제", "가격", "사과", "가왔"]


def vocatives(name):
    w = ["동치미야", "동치미아", "동치아", "동치야", "몽글이야", "몽글아"]
    if name:
        w += [name + "야", name + "아"]
    return sorted(w, key=len, reverse=True)


def plain_names(name):
    w = ["동치미", "몽글이", "몽글"]
    if name:
        w.append(name)
    return sorted(w, key=len, reverse=True)


def clean(t):
    return re.sub(r"[.!?~,…]", "", (t or "").replace(" ", ""))


def is_wake_word(flat, name):
    text = clean(flat)
    if not text:
        return False
    for wake in vocatives(name):
        if not text.startswith(wake):
            continue
        rest = text[len(wake):]
        if not rest:
            return True
        if any(rest.startswith(n) for n in NOT_CALL):
            return False
        return True
    commands = ["열어", "해줘", "눌러", "언제", "애교", "노래", "검색", "보여",
                "틀어", "찾아", "알려", "켜줘", "꺼줘", "잘자", "안녕", "고마워",
                "버스", "카카오톡", "카톡", "유튜브", "네이버", "기분", "스크린",
                "전화", "알람", "손전등", "교통", "숨겨", "춤", "놀아", "이리와",
                "와봐", "뭐해", "어디", "날씨", "토스", "인스타", "넷플릭스",
                "지도", "크롬", "배민", "당근", "주차", "몇시", "며칠", "타이머",
                "운세", "타로", "사진", "카메라", "설정", "메모", "일정",
                "캘린더", "꿀꿀", "톡쳐", "스크롤", "화면", "은행", "증권",
                "카드", "엄마", "아빠"]
    for wake in plain_names(name):
        if not text.startswith(wake):
            continue
        rest = text[len(wake):]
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
        return bool(re.fullmatch(r"\d{3,5}.*", rest))
    return False


def rest_after_wake(flat, name):
    text = clean(flat)
    if not is_wake_word(text, name):
        return None
    for wake in sorted(vocatives(name) + plain_names(name),
                       key=len, reverse=True):
        if text.startswith(wake):
            return text[len(wake):]
    return None


check("무파야 호출", is_wake_word("무파야", "무파"))
check("무파아 호출", is_wake_word("무파아", "무파"))
check("동치아 호출", is_wake_word("동치아", "무파"))
check("동치미야 호출", is_wake_word("동치미야", "무파"))
check("무파야채 무반응", not is_wake_word("무파야채", "무파"))
check("동치아줌마 무반응", not is_wake_word("동치아줌마", "무파"))
check("무파 기기 딸기야 무반응", not is_wake_word("딸기야", "무파"))
check("무파야 춤 한 글자 명령 유지", rest_after_wake("무파야춤", "무파") == "춤")
check("무파야 카톡 열어줘", rest_after_wake("무파야카톡열어줘", "무파") == "카톡열어줘")
check("무파는 밥 먹어 무반응", not is_wake_word("무파는밥먹어", "무파"))

# ---------- PetMotion 거울 ----------
def sector(angle):
    while angle >= 180:
        angle -= 360
    while angle < -180:
        angle += 360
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


for ang, want in [(0, 0), (45, 1), (90, 2), (135, 3), (180, 4),
                  (-135, 5), (-90, 6), (-45, 7), (22.4, 0), (22.5, 1)]:
    check(f"8방향 {ang}", sector(ang) == want)


def is_run(d):
    return d > 190


def duration_ms(d):
    if d <= 0:
        return 460
    speed = 140 + min(170, d * 0.55)
    return max(520, min(1750, round(d / speed * 1000)))


check("가까우면 걷기", not is_run(190))
check("멀면 뛰기", is_run(191))
check("이동 시간 단조", duration_ms(50) <= duration_ms(200) <= duration_ms(600))


def bubble_above(above_y, below_y, bh, screen_h, top_band, bottom_margin):
    if above_y >= top_band:
        return True
    if below_y + bh <= screen_h - bottom_margin:
        return False
    return True


check("말풍선 머리 위", bubble_above(200, 700, 80, 1000, 96, 104))
check("말풍선 발 아래(독 위)", not bubble_above(50, 700, 80, 1000, 96, 104))
check("말풍선 독 가리면 위로", bubble_above(50, 850, 80, 1000, 96, 104))

# ---------- SensitiveGuard 거울 ----------
def safe_echo(text):
    masked = re.sub(r"\d(?:[\d\- .,/]*\d){4,}", "•••", text)
    masked = re.sub(r"\b01[016789][- .]?\d{3,4}[- .]?\d{4}\b", "•••", masked)
    return re.sub(r"[영공일이삼사오육칠팔구]"
                  r"(?:[영공일이삼사오육칠팔구\- ]*[영공일이삼사오육칠팔구]){4,}",
                  "•••", masked)


check("버스 5627 그대로", safe_echo("5627 언제 와") == "5627 언제 와")
check("다섯 자리 가림", "12345" not in safe_echo("번호 12345"))
check("여섯 자리 가림", "123456" not in safe_echo("인증 123456"))


def finance_sender_blocked(head):
    h = re.sub(r"[\s·|_.,:;!?()\[\]{}'\"“”‘’]", "", head).lower()
    for word in ["페이지", "페이스북", "페이퍼", "은행나무"]:
        h = h.replace(word, "")
    if "페이스북" in h:
        return False
    senders = ["은행", "증권", "캐피탈", "저축은행", "보험", "자산운용",
               "카드사", "페이", "뱅크", "투자증권"]
    if any(s in h for s in senders):
        return True
    return "카드" in h and "게임" not in h and "포토카드" not in h


check("페이지 보낸 곳 안 막음", not finance_sender_blocked("페이지"))
check("은행나무 안 막음", not finance_sender_blocked("은행나무"))
check("은행 막음", finance_sender_blocked("OO은행"))
check("페이 막음", finance_sender_blocked("OO페이"))


def sensitive_view_id(view_id):
    vid = (view_id or "").lower()
    contains = ["password", "passwd", "cardnumber", "card_number",
                "accountnumber", "account_number", "securekeypad", "pinpad",
                "authcode", "auth_code", "certification", "billingpassword"]
    if any(k in vid for k in contains):
        return True
    for token in re.split(r"[^a-z0-9]+", vid):
        if token in ("pin", "pwd", "otp", "cvv", "cvc") or \
                re.fullmatch(r"(otp|cvv|cvc)\d+", token):
            return True
    return False


check("hotpot 오탐 없음", not sensitive_view_id("hotpot_menu"))
check("cardio 오탐 없음", not sensitive_view_id("cardio_track"))
check("otp 칸 감지", sensitive_view_id("otp_input"))
check("password 칸 감지", sensitive_view_id("user_password"))

# ---------- TransparentBlocks 거울 ----------
def standing_on(fx, fy, b, d=1.0):
    return (b[0] - 24 * d <= fx <= b[2] + 24 * d
            and abs(fy - b[1]) <= 36 * d)


def can_step(fx, fy, to, max_rise=220, max_side=400, max_drop=380):
    rise = fy - to[1]
    if rise > max_rise or -rise > max_drop:
        return False
    if to[0] <= fx <= to[2]:
        side = 0
    else:
        side = min(abs(to[0] - fx), abs(to[2] - fx))
    return side <= max_side


def plan_path(fx, fy, blocks):
    n = len(blocks)
    prev = [-2] * n
    depth = [-1] * n
    queue = []
    for i, b in enumerate(blocks):
        if can_step(fx, fy, b) and not standing_on(fx, fy, b):
            prev[i] = -1
            depth[i] = 1
            queue.append(i)
    for cur in queue:
        if depth[cur] >= 3:
            continue
        frm = blocks[cur]
        for i, to in enumerate(blocks):
            if depth[i] >= 0 or i == cur:
                continue
            if standing_on(fx, fy, to):
                continue
            if can_step((frm[0] + frm[2]) // 2, frm[1], to):
                prev[i] = cur
                depth[i] = depth[cur] + 1
                queue.append(i)
    best, best_gain = -1, -10 ** 9
    for i, b in enumerate(blocks):
        if depth[i] < 0:
            continue
        score = (fy - b[1]) - depth[i] * 60
        if score > best_gain:
            best_gain, best = score, i
    if best < 0:
        return []
    path = []
    i = best
    while i >= 0:
        path.append(blocks[i])
        i = prev[i]
    return list(reversed(path))


cur = (100, 500, 200, 560)
low = (300, 520, 400, 580)
high = (300, 320, 400, 380)
path = plan_path(150, 500, [cur, low, high])
check("블록 길 찾음", len(path) >= 1)
check("지금 블록으로 안 돌아감", cur not in path)

# ---------- TransitAlert 거울 ----------
def direction_from_text(flat):
    ctx = any(w in flat for w in ["지하철", "방향", "역", "몇분", "언제", "도착"])
    if not ctx:
        return None
    j = max(flat.rfind(w) for w in ["잠실", "신림", "강남", "사당"])
    h = max(flat.rfind(w) for w in ["홍대", "신도림", "대림", "시청"])
    if j < 0 and h < 0:
        return None
    return "jamsil" if j > h else "hongdae"


check("잠실 방향", direction_from_text("잠실방향몇분") == "jamsil")
check("홍대 방향", direction_from_text("홍대방향몇분") == "hongdae")
check("나중 방향 우선", direction_from_text("잠실아니홍대방향") == "hongdae")
check("방향 맥락 없으면 없음", direction_from_text("강남가고싶어") is None)


def arrival_phrase(arrmsg):
    if "곧 도착" in arrmsg:
        return "곧 도착해요."
    m = re.search(r"(\d+)분", arrmsg)
    if m:
        minute = int(m.group(1))
        return "곧 도착해요." if minute <= 0 else f"약 {minute}분 뒤에 와요."
    return arrmsg + "예요."


check("0분30초 곧 도착", arrival_phrase("0분30초후[1번째 전]") == "곧 도착해요.")
check("3분 뒤", arrival_phrase("3분21초후[2번째 전]") == "약 3분 뒤에 와요.")

# ---------- 마이크 상태 모델 ----------
class Mic:
    """숨김·종료·화면 꺼짐·금융 뒤 재시작이 없는지 보는 상태 모델."""

    def __init__(self):
        self.suppressed = False
        self.hidden = False
        self.blocked = False
        self.screen_on = True
        self.locked = False
        self.listening = False
        self.retry_scheduled = False

    def can_start(self):
        return not (self.suppressed or self.hidden or self.blocked
                    or not self.screen_on or self.locked)

    def schedule_retry(self):
        self.retry_scheduled = self.can_start() and not self.suppressed \
            and not self.hidden

    def fire_retry(self):
        if self.retry_scheduled and self.can_start():
            self.listening = True
        self.retry_scheduled = False

    def stop_all(self):
        self.suppressed = True
        self.listening = False
        self.retry_scheduled = False


for name, mutate in [
        ("숨기기 뒤 재시작 없음", lambda m: (setattr(m, "hidden", True),
                                            m.stop_all())),
        ("종료 뒤 재시작 없음", lambda m: m.stop_all()),
        ("금융 화면 재시작 없음", lambda m: setattr(m, "blocked", True)),
        ("화면 꺼짐 재시작 없음", lambda m: setattr(m, "screen_on", False)),
        ("잠금 화면 재시작 없음", lambda m: setattr(m, "locked", True))]:
    mic = Mic()
    mic.listening = True
    mic.schedule_retry()
    mutate(mic)
    mic.listening = False
    mic.fire_retry()
    check(name, not mic.listening)

# ---------- 소스 가드 ----------
def src(name):
    return (JAVA / name).read_text()


overlay = src("OverlayService.java")
voice = src("VoiceActivity.java")
main = src("MainActivity.java")
chat = src("ChatTapService.java")

guards = [
    ("음성 화면 onPause 마이크 끔", "stopRecognizerNow();" in voice
     and "foreground = false;" in voice),
    ("음성 화면 뒤 재시도 차단", "if (!foreground || isFinishing()" in voice),
    ("숨기기 즉시 마이크 끔", overlay.count("stopAllListeningNow();") >= 4),
    ("알림 숨기기 즉시 끔", "stopAllListeningNow();\n                stopSelf();" in overlay),
    ("최근 앱 지우기 즉시 끔", "stopAllListeningNow();\n        stopSelf();" in overlay),
    ("숨은 상태 재시작 약속 안 걸음",
     "if (destroyed || micSuppressed || petHidden()) return;" in overlay),
    ("금융 패키지 15초 만료 없음",
     "foregroundAt() < 15000L" not in overlay),
    ("화면 꺼짐 재시작 사슬 없음", "scheduleWakeRetry(120000)" not in overlay),
    ("잠금 화면 마이크 안 켬", "isKeyguardLocked()" in overlay),
    ("잠금 해제 뒤 재시작", "ACTION_USER_PRESENT" in overlay),
    ("설정 숨기기 즉시 끔", "OverlayService.stopListeningNow();" in main),
    ("이름 부르기 끄기 즉시 끔", "stopWakeListeningNow" in main),
    ("꾹 누르기 돋보기 방지", "pet.setLongClickable(false);" in overlay
     and "bubble.setTextIsSelectable(false);" in overlay),
    ("꾹 누른 뒤 touching 풀기", "touchDownAt > 8000L" in overlay),
    ("오래 눌렀다 떼기 탭 아님", "touchDownAt > 800L" in overlay),
    ("설정 4초만", "LONG_PRESS_MS = 4000" in overlay),
    ("hotpot 오탐 수정", '"otp", "cvv", "cvc",' not in chat),
    ("떠다니는 키보드", "boolean floating" in chat),
    ("접근성 꺼져도 금융 숨김 유지", "if (!sensitiveScreen)" in chat),
    ("버전 4.29/69", "VERSION_CODE:-69" in (BASE / "build-apk.sh").read_text()
     and "VERSION_NAME:-4.29" in (BASE / "build-play.sh").read_text()),
]
for name, cond in guards:
    check(name, cond)

print(f"통과 {passed}개, 실패 {len(failed)}개")
for name in failed:
    print("실패:", name)
sys.exit(1 if failed else 0)
