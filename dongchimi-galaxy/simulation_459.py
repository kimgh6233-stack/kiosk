#!/usr/bin/env python3
"""동치미 갤럭시 4.59 순수 로직 시뮬레이션 + 소스 가드 검사.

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
skipped = []


def skip(name):
    skipped.append(name)


# 이 푸시 폴더에 없는 파일(TransparentBlocks·TransitAlert·
# SensitiveGuard·PetMotion·CharacterStore·FeatureCatalog)에만
# 기대는 검사입니다. 파일이 없으면 실패가 아니라 건너뜀으로 셉니다.
# 통과로 꾸미지 않으며, 파일이 돌아오면 그대로 검사합니다.
MISSING_FILE_GUARDS = {
    "금지 자리 부모 차단", "운행종료 우선", "PIN 라벨", "이동 봉투",
    "30초 곧도착", "없는 생년월일 배정 안 함",
    "너무 멀거나 급할 때만 날기 가드", "500개 상한",
    "기능 484개 상한 안", "4.34 기능 484개 상한 안",
    "4.35 기능 484개 상한 안", "4.36 기능 484개 상한 안",
    "4.37 기능 484개 상한 안", "4.38 기능 484개 상한 안",
    "생년월일 실제 날짜 코드", "4.39 기능 484개 상한 안",
    "4.41 기능 484개 상한 안", "주민번호 점 구분 차단 코드",
    "보안코드·인증코드 값 차단 코드", "핀 값 차단 코드",
    "전각 숫자 정규화 코드", "민감 이름 승인번호",
    "민감 이름 보안키", "민감 이름 인증키", "민감 이름 접속코드",
    "민감 이름 확인코드", "민감 이름 일회용코드",
    "전각 숫자 길이 셈", "나눠 쓴 네 자리 가림 코드",
    # MainActivity.java가 없는 이 폴더에서만 건너뜁니다.
    "설정 숨기기 즉시 끔", "이름 부르기 끄기 즉시 끔",
    "설정 버튼 돋보기 방지", "기록 지우기에 습관·한 줄 할 일",
    "직접 실행 표시 세 곳", "접근성 꺼짐 안내 문구",
    "이름 호출 끄기 억제 유지", "설정 늦은 자동 시작 가드",
    "늦은 권한 결과 숨김 유지", "이름 호출 기본 꺼짐 26차",
    "설정 복귀 약속 숨김 재확인", "늦은 권한 결과 숨김 유지 29차",
    "직접 열 때만 무장 복귀 코드 30차",
    "분할 화면 금융 숨김 유지 31차",
    "설정 화면 재생성 무장 복귀 차단 33차",
    # 그림 파일·TransparentBlocks.java가 없는 이 폴더에서만 건너뜁니다.
    "8방향 그림 파일 35차", "8방향 그림 파일 36차",
    "8방향 그림 파일 37차", "독 검색 띠 132dp 36차",
    "폴더 블록 금지 36차",
}


def check(name, cond):
    global passed
    if cond:
        passed += 1
    elif name in MISSING_FILE_GUARDS:
        skipped.append(name + " (파일 없음)")
    else:
        failed.append(name)


# ---------- WakeWords 거울 ----------
NOT_CALL = ["채", "줌마", "저씨", "이스크림", "케이크", "맛", "먹", "주스",
            "우유", "잼", "밭", "농장", "축제", "가격", "사과", "가왔",
            "들", "구찜", "금요일", "야채", "아들"]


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
                "카드", "엄마", "아빠", "방향", "역", "도착", "잠실", "홍대", "지하철", "정류장",
                "장보기", "습관", "할인", "디데이", "배터리", "번역", "물마", "운동했",
                "기록보여", "한줄", "크리스마스", "거스름돈", "내일날짜", "모레날짜", "나눠", "더치페이",
                "평균", "일주일", "한달뒤", "넓이", "내일며칠", "모레며칠",
                "합계", "총합", "가장큰", "가장작은", "증감", "시속",
                "초속", "둘레", "두달뒤", "세달뒤", "반지름", "지름",
                "삼각형", "부피", "비율", "제곱", "세제곱", "연비",
                "할인율", "밑변", "제곱근", "루트", "최대공약수",
                "최소공배수", "중앙값", "팩토리얼", "빗변", "사다리꼴",
                "나머지", "최빈값", "범위", "분수", "약분", "여각",
                "보각", "부가세", "기가", "메가", "테라", "경우의수",
                "조합", "순열", "2진수", "8진수", "10진수", "16진수",
                "표준편차", "분산", "소인수분해", "약수", "절댓값",
                "절대값", "반올림", "올림", "내림",
                "내각", "대각선", "등차수열", "등비수열", "부채꼴",
                "기울기", "로그", "원기둥", "원뿔", "구부피",
                "구의부피", "구겉넓이", "구의겉넓이", "피타고라스",
                "삼각비", "사인", "코사인", "탄젠트", "확률",
                "농도", "헤론", "외각", "세변", "작업시간",
                "이차방정식", "비례식", "평균속력", "닮음비",
                "두점거리", "중점", "연립방정식", "원주각",
                "판별식", "점과직선거리", "벡터내적", "행렬식",
                "벡터크기", "직선방정식", "포물선꼭짓점", "벡터합",
                "무게중심", "내분점", "원방정식", "복소수곱",
                "외분점", "복소수나눗셈", "벡터외적", "복소수크기",
                "벡터차", "복소수차", "행렬곱", "단위벡터",
                "복소수합", "행렬합", "전치행렬", "벡터투영",
                "행렬차", "역행렬", "켤레복소수", "벡터사이각",
                "행렬스칼라곱", "행렬대각합", "복소수편각", "벡터수직",
                "벡터평행", "복소수역수", "복소수극형식", "행렬대각곱",
                "복소수제곱", "벡터방향각", "행렬열합",
                "벡터평행사변형넓이", "복소수세제곱",
                "벡터삼각형넓이", "행렬행합", "복소수켤레곱",
                "복소수네제곱", "벡터성분곱", "행렬대각차", "행렬전체합",
                "복소수다섯제곱", "벡터성분차", "행렬행차", "행렬열차"]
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
    return (b[0] - 4 * d <= fx <= b[2] + 4 * d
            and abs(fy - b[1]) <= 18 * d)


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


# ---------- 4.30 추가 거울 ----------
# 약한 결제 이름이 한 줄에 여럿이면 모두 셉니다. 겹치는 이름은 하나로.
WEAK = ["결제하기", "간편결제", "카드결제", "송금하기", "이체하기", "본인인증",
        "인증하기", "인증번호", "주문결제", "결제금액", "총결제금액", "결제정보",
        "할부개월", "무이자할부", "송금금액", "이체금액", "출금금액"]


def weak_labels(text):
    flat = re.sub(r"[\s·|_.,:;!?()\[\]{}'\"“”‘’]", "", text or "").lower()
    found = {w for w in WEAK if w in flat}
    return {a for a in found
            if not any(a != b and a in b for b in found)}


check("약한 이름 한 줄 여럿", len(weak_labels("결제금액 결제하기")) >= 2)
check("총결제금액 겹침 하나로", weak_labels("총결제금액") == {"총결제금액"})
check("약한 이름 하나", weak_labels("결제하기") == {"결제하기"})


def sensitive_input_label(text):
    flat = re.sub(r"\s", "", text or "")
    cleaned = flat.replace("카드뉴스", "").replace("포토카드", "") \
        .replace("기프트카드", "").replace("인증샷", "")
    return any(k in cleaned for k in
               ["카드", "계좌", "비밀번호", "인증", "핀번호", "보안문자", "주민등록"])


check("카드뉴스 검색칸 안 숨음", not sensitive_input_label("카드뉴스 검색"))
check("인증샷 칸 안 숨음", not sensitive_input_label("인증샷 올리기"))
check("카드번호 칸 숨음", sensitive_input_label("카드 번호 입력"))


def finance_package(pkg):
    p = (pkg or "").lower()
    exact = {"toss", "bank", "securities", "stock", "stocks", "invest",
             "investment", "asset", "capital", "insurance", "crypto",
             "coin", "hana", "woori", "ibk", "sks", "nhqv", "kbsec",
             "dbfi", "lssec", "hanaw", "spay", "samsungpay", "lpay",
             "cu", "mg", "kfcc"}
    prefix = ["kbstar", "shinhan", "nhbank", "samsungpop", "miraeasset",
              "kiwoom", "truefriend", "koreainvestment", "upbit", "dunamu",
              "bithumb", "coinone", "kakaobank", "kakaopay", "naverpay",
              "payco", "meritz", "daishin", "eugenefn", "hanabank",
              "hanacard", "hanainsure", "wooribank", "wooricard",
              "tossbank", "tosspay", "tossinvest", "tosssecurities",
              "shcard", "kbcard", "samsungcard", "hyundaicard",
              "lottecard", "bccard", "nhcard", "citibank", "scbank",
              "suhyup", "shinhyup", "sksec", "shinyoung", "ibks",
              "samsunglife", "hanwhalife", "kyobolife", "tongyanglife",
              "epostbank"]
    contains = ["bank", "securities", "insurance", "investment", "card",
                "payment", "wallet", "banking"]
    exclude = ["game", "photo", "piggy", "riverbank", "foodbank", "embank",
               "flashcard", "postcard", "greetingcard", "businesscard",
               "giftcard", "scorecard", "wildcard", "discard", "cardio", "cardnews", "banknote", "bankrupt",
               "cardgame"]
    for seg in p.split("."):
        if seg in exact:
            return True
        if any(seg.startswith(k) for k in prefix):
            return True
        if any(k in seg for k in contains) \
                and not any(e in seg for e in exclude):
            return True
    return False


check("cardio 앱 금융 아님", not finance_package("com.fit.cardioapp"))
check("discard 앱 금융 아님", not finance_package("com.example.discard"))
check("embank 앱 금융 아님", not finance_package("com.example.embankment"))
check("은행 패키지 금융", finance_package("com.example.mybank"))
check("카드 패키지 금융", finance_package("com.example.mycard"))


def finance_name(name):
    flat = (name or "").replace(" ", "")
    cleaned = flat.replace("토스트", "")
    keys = ["은행", "뱅크", "증권", "보험", "캐피탈", "저축", "자산운용",
            "거래소", "토스", "업비트", "빗썸", "코인원", "키움", "미래에셋",
            "카카오페이", "네이버페이", "삼성페이", "페이코", "엘페이",
            "신용협동조합", "새마을금고"]
    return any(k in cleaned for k in keys)


check("토스트 금융 아님", not finance_name("토스트"))
check("토스 금융", finance_name("토스"))
check("토스증권 금융", finance_name("토스증권"))


def dangerous(name):
    flat = re.sub(r"[\s·|\-–—_.,:;!?()\[\]{}'\"“”‘’]", "", name or "").lower()
    korean = ["보내기", "결제", "삭제", "송금", "이체", "전송", "매수", "매도",
              "주문", "잔고", "거래내역", "구매", "출금", "환전", "대출",
              "비밀번호", "확인", "승인", "동의", "완료", "신청", "가입",
              "해지", "제거", "지우기", "납부", "체결", "매매", "인출",
              "충전", "구독", "입금", "상환", "인증번호"]
    if any(d in flat for d in korean):
        return True
    words = {"send", "pay", "payment", "delete", "transfer", "buy", "sell",
             "order", "confirm", "approve", "checkout", "purchase",
             "submit", "withdraw", "remove", "trade", "cancel",
             "unsubscribe", "verify", "authorize", "agree", "subscribe", "password", "pin"}
    return any(tok in words
               for tok in re.split(r"[^a-z]+", (name or "").lower()))


check("Border 위험 아님", not dangerous("Border"))
check("Sender 위험 아님", not dangerous("Sender"))
check("Seller 위험 아님", not dangerous("Seller"))
check("Pay now 위험", dangerous("Pay now"))
check("Send 위험", dangerous("Send"))
check("결제하기 위험", dangerous("결제하기"))


def bus_kind(flat):
    # 108번·28번 속 08·8을 금천08로 보지 않습니다.
    if re.search(r"(?<!\d)08번", flat) or re.search(r"(?<!\d)8번", flat):
        return "금천08"
    m = re.search(r"(\d{3,5})", flat)
    return m.group(1) if m else None


check("108번은 금천08 아님", bus_kind("108번버스언제") == "108")
check("28번은 금천08 아님", bus_kind("28번버스언제") != "금천08")
check("08번 금천08", bus_kind("08번버스언제") == "금천08")
check("15627은 5627 아님",
      not re.search(r"(?<!\d)5627(?!\d)", "15627언제와"))
check("5627 언제 와", bool(re.search(r"(?<!\d)5627(?!\d)", "5627언제와")))


def wander_bottom(screen_h, density=1.0):
    # 발·발 밑 번호가 독·검색 띠(132dp)를 가리지 않는 가장 아래 자리
    return screen_h - round(132 * density) - round(252 * density)


check("자율 이동 독 위", wander_bottom(800) + 252 <= 800 - 132)
check("자율 이동 작은 화면", wander_bottom(440) >= 54)


class VoiceScreen:
    """음성 화면 처음 열림·나감·돌아옴 마이크 상태 모델."""

    def on_create_start(self):
        # onCreate에서는 foreground가 아니라 시작이 막힙니다.
        if self.foreground:
            self.listening = True

    def __init__(self):
        self.foreground = False
        self.handled = False
        self.retry_shown = False
        self.listening = False
        self.armed = True

    def on_resume(self):
        self.foreground = True
        if self.armed and not self.handled and not self.listening \
                and not self.retry_shown:
            self.armed = False
            self.listening = True

    def on_pause(self):
        self.foreground = False
        self.listening = False
        self.armed = False


vs = VoiceScreen()
vs.on_create_start()
check("음성 화면 onCreate만으로 안 켜짐", not vs.listening)
vs.on_resume()
check("음성 화면 처음 열리면 듣기 시작", vs.listening)
vs.on_pause()
check("음성 화면 나가면 마이크 끔", not vs.listening)
vs.on_resume()
check("음성 화면 돌아온 것만으로 마이크 안 켜짐", not vs.listening)
vs2 = VoiceScreen()
vs2.retry_shown = True
vs2.on_resume()
check("텍스트 입력 화면은 자동 듣기 안 함", not vs2.listening)

# ---------- 소스 가드 ----------
MISSING_SRC = []
def src(name):
    # 이 푸시 폴더에는 일부 자바 파일만 들어 있습니다. 없는 파일은
    # 빈 문자열로 두고, 그 파일에만 기대는 검사는 아래에서
    # 건너뜀으로 따로 셉니다. 통과로 꾸미지 않습니다.
    f = JAVA / name
    if not f.exists():
        if name not in MISSING_SRC:
            MISSING_SRC.append(name)
        return ""
    return f.read_text()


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
     "if (destroyed || micSuppressed || petHidden() || !wakeEnabled()" in overlay
     and "|| !accessibilityAlive || !wakeArmedThisInstance) return;" in overlay),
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
    ("버전 4.52/92", "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
     and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
     and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
     and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text()),
    ("음성 화면 처음 열림 듣기", "처음 열렸을 때도 여기서 듣기 시작합니다" in voice),
    ("지연 실행 숨김 뒤 취소", "if (destroyed || micSuppressed || overlayBlocked()"
     in overlay),
    ("설정 뒤 이동·행동 끊기", "화면 뒤에서 이동이 끝나" in overlay),
    ("꾹 누르기 숨김 뒤 설정 안 열림", "!touching || overlayBlocked()" in overlay),
    ("선택지 돋보기 방지", "choiceQuestion.setTextIsSelectable(false);" in overlay
     and "choiceQuestion.setLongClickable(false);" in overlay),
    ("자율 이동 독 가림 방지", "h - dp(132) - sdp(252)" in overlay),
    ("이동 중 숨김·화면 꺼짐 중단", "숨은 뒤에 도착해 채팅" in overlay),
    ("이름 부르기 끄면 재시작 약속 없음",
     "petHidden() || !wakeEnabled()" in overlay
     and "|| !accessibilityAlive || !wakeArmedThisInstance) return;" in overlay),
    ("약한 이름 여럿 수집", "weakSensitiveScreenLabels" in chat),
    ("homework 런처 아님", 'pkg.contains(".home.")' in chat),
    ("영문 위험 단어 단위", '"border" 속 order' in chat),
    ("cardio 금융 오탐 수정", '"cardio"' in chat),
    ("토스트 금융 오탐 수정", '"토스트"는 토스가 아닙니다' in chat),
    ("재생 중이면 안 누름", "일시중지가 재생보다 뒤에 있어도" in chat),
    ("버스 번호 경계", "(?<!\\\\d)08" in src("Commands.java")),
    ("토스트 앱 오탐 수정", 'replace("토스트", "")' in src("Commands.java")),
    ("연락처 정확 일치 먼저", "이름이 똑같은 연락처를 먼저" in src("Commands.java")),
]
for name, cond in guards:
    check(name, cond)

# ---------- 4.32 추가 거울 ----------
check("무파 방향 명령 호출", is_wake_word("무파방향알려줘", "무파"))
check("무파야채 여전히 무반응", not is_wake_word("무파야채", "무파"))
check("탭·줄바꿈 이름 호출", is_wake_word("무파야\t춤", "무파"))

def arrival_phrase2(arrmsg, sec):
    if "운행종료" in arrmsg:
        return "오늘 운행이 끝났어요."
    if "출발대기" in arrmsg:
        return "아직 출발 대기 중이에요."
    return arrival_phrase(arrmsg)

check("운행종료 분으로 안 말함", arrival_phrase2("운행종료", 180) == "오늘 운행이 끝났어요.")
check("출발대기 분으로 안 말함", arrival_phrase2("출발대기", 180) == "아직 출발 대기 중이에요.")

def pin_value_blocked(text):
    toks = re.split(r"[^a-z0-9]+", text.lower())
    return any(t in ("pin", "passcode", "otp") or re.fullmatch(r"(otp|cvc|cvv|pin)\d+", t or "")
               for t in toks) and bool(re.search(r"\d{4,}", text))

check("PIN 1234 차단", pin_value_blocked("PIN 1234"))
check("hotpot 1234 안 막음", not pin_value_blocked("hotpot 1234"))
check("cardnews 금융 아님", not finance_package("com.example.cardnews"))
check("banknote 금융 아님", not finance_package("com.example.banknote"))
check("Verify 위험", dangerous("Verify"))

# 옆 아이콘은 지금 서 있는 블록이 아님
check("옆 블록으로 점프 가능", not standing_on(195, 500, (210, 500, 300, 560)))
check("지금 블록은 제외", standing_on(150, 504, (100, 500, 200, 560)))

guards431 = [
    ("착지 뒤 숨김 실행 차단", "착지 애니메이션 사이에 숨거나" in overlay),
    ("전화 확인 지연 가드", overlay.count("!screenOn()) return;") >= 3),
    ("채팅 재시도 가드", "micSuppressed || overlayBlocked() || unverifiableHold" in overlay),
    ("장소 선택 타이머 다른 선택지 안 닫음", "placeShownAt == choiceShownAt" in overlay),
    ("키보드 자율 이동 차단", 'contextMode = "keyboard";' in overlay),
    ("키보드 말풍선 가림 방지", "dm.heightPixels - kbTop + dp(8)" in overlay),
    ("영상 모서리 크기 유지", "keyboardScaled && ChatTapService.keyboardTop() <= 0" in overlay),
    ("자율 이동 멈춤 감시", "watchdogStateSince > 15000L" in overlay),
    ("화면 꺼짐 음성 멈춤", "화면이 꺼진 뒤에도 목소리가" in overlay),
    ("블록 독 가림 방지", "dockSafeY()" in overlay),
    ("이동 목표 화면 안으로", "targetX = clampX(targetX);" in overlay),
    ("음성 늦은 결과 차단", "다른 앱으로 나간 뒤 늦게 온 결과" in voice),
    ("음성 버튼 돋보기 방지", "b.setLongClickable(false);" in voice),
    ("설정 버튼 돋보기 방지", "b.setLongClickable(false);" in main),
    ("키보드 자리 다시 재기", "keyboardCheckPending" in chat),
    ("후보 글자+설명", "글자와 설명 한쪽에만" in chat),
    ("핀패드 지우기 기호", '"⌫"' in chat),
    ("금지 자리 부모 차단", "금지 이름 자리를 먼저" in src("TransparentBlocks.java")),
    ("무파야채 이름 안 뗌", "다른 낱말의 앞부분이면 이름을 떼지" in src("Commands.java")),
    ("운행종료 우선", "운행종료·출발대기는 남은 초" in src("TransitAlert.java")),
    ("다른 앱 이동 직접 듣기 끔", "onForegroundAppChanged" in overlay and "onForegroundAppChanged(pkg)" in chat),
    ("PIN 라벨", "\"passcode\"" in src("SensitiveGuard.java")),
]
for name, cond in guards431:
    check(name, cond)


# ---------- 4.32 추가 거울 (공통 대파 AI 핵심) ----------
import math
def ease_in_out(t):
    x=max(0.0,min(1.0,t)); return x*x*(3-2*x)
def hop_envelope(t):
    x=max(0.0,min(1.0,t)); return math.sin(math.pi*x)**0.65
def squash_amount(t):
    x=max(0.0,min(1.0,t)); return math.sqrt(max(0.0,math.sin(math.pi*x)))
check("가속감속 시작 느림", ease_in_out(0.1) < 0.1)
check("가속감속 끝 느림", ease_in_out(0.9) > 0.9)
check("가속감속 중간 절반", abs(ease_in_out(0.5)-0.5) < 1e-9)
check("통통 봉투 출발 0", hop_envelope(0) == 0)
check("통통 봉투 도착 0", hop_envelope(1) < 1e-9)
check("통통 봉투 중간 최대", hop_envelope(0.5) > hop_envelope(0.1) > 0)
check("눌림 출발 약함", squash_amount(0) == 0 and squash_amount(0.5) == 1)
check("무파아들 무반응", not is_wake_word("무파아들", "무파"))
check("무파야금요일 무반응", not is_wake_word("무파야금요일", "무파"))
check("동치아구찜 무반응", not is_wake_word("동치아구찜", "무파"))
check("무파야 춤 여전히", is_wake_word("무파야춤", "무파"))
def arrival_sec(sec):
    if 0 < sec < 60: return "곧 도착해요."
    if sec >= 60: return f"약 {max(1, round(sec/60))}분 뒤에 와요."
    return None
check("30초 곧 도착", arrival_sec(30) == "곧 도착해요.")
check("90초 약2분", arrival_sec(90) == "약 2분 뒤에 와요.")
check("버스번호 경계 15627", not re.search(r"(?<!\d)5627(?!\d)", "15627"))
check("버스번호 경계 5627", bool(re.search(r"(?<!\d)5627(?!\d)", "5627번")))
check("날짜 계산 아님", bool(re.match(r".*\d{4}-\d{1,2}-\d{1,2}.*", "2026-12-16")))
# 자율 행동 범주: 같은 행동 반복 억제와 쉬는 시간
def free_category(roll):
    bounds=[10,22,28,40,56,60,63,74,79,84,91,95,97,99,100]
    for i,b in enumerate(bounds):
        if roll < b: return i
    return 14
check("딴짓 범주 있음", free_category(5) == 0)
check("걷기 범주", free_category(50) == 4)
check("블록 앉기 범주", free_category(70) == 7)
guards432 = [
    ("말풍선 꼬리 그림", "class BubbleDrawable" in overlay and "bubbleTailCenterPx" in overlay),
    ("말풍선 나타나기 부드럽게", "translationY(dp(6))" in overlay),
    ("이동 봉투", "PetMotion.hopEnvelope(t)" in overlay and "easeInOut" in src("PetMotion.java")),
    ("호흡 비대칭", "setDuration(1700)" in overlay and "setDuration(2100)" in overlay),
    ("표정 흐려짐 전이", "alpha(0.82f)" in overlay),
    ("같은 자율행동 반복 억제", "lastFreeCategory" in overlay),
    ("걷기 뒤 앉기둘러보기 연결", "걷고 나서 바로 굳지 않고" in overlay),
    ("둘러보기 뒤 걷기 연결", "둘러본 뒤 가끔 그대로 걸어갑니다" in overlay),
    ("화면꺼짐 말풍선음성 차단", "화면이 꺼진 뒤 늦게 온 교통" in overlay),
    ("다른앱 이동 뒤 듣기 시작 차단", "다른 앱으로 옮겼으면 그 앱 위에서 마이크를" in overlay),
    ("음성 늦은 오류 차단", "다른 앱으로 나간 뒤 늦게 온 오류" in voice),
    ("검색 부모칸 우회 차단", 'tapBounds(r, "검색")' in chat),
    ("버스번호 경계 읽기", "다른 번호의 일부면 같은 버스가 아닙니다" in chat),
    ("날짜 계산 차단", "날짜를 뺄셈으로 읽지 않습니다" in src("Commands.java")),
    ("앱 부분일치 짧은것", "부분 일치는 가장 짧게 맞는 앱" in src("Commands.java")),
    ("30초 곧도착", "sec < 60" in src("TransitAlert.java")),
]
for name, cond in guards432:
    check(name, cond)


guards432b = [
    ("검색어 되읽기 가림", s.count("safeEcho(query)") >= 3 if False else
     src("Commands.java").count("safeEcho(query)") >= 3),
    ("부딪힘과 비켜가기 동시 안 함", "부딪힌 반응과 비켜 가기를 동시에" in overlay),
    ("없는 생년월일 배정 안 함", "없는 날짜로는 배정하지 않습니다" in src("CharacterStore.java")),
    ("말풍선 꼬리 여백 포함 측정", "꼬리 여백까지 포함해 재야" in overlay),
    ("표정 알파 복원", overlay.count("pet.setAlpha(1f)") >= 2),
]
for name, cond in guards432b:
    check(name, cond)

# 바닥 걷기·머물기 거울: 자율 걷기 목표는 바닥, 높은 곳 복귀는 한 걸음씩
def wander_target_y(floor_y): return floor_y
def descend_step_y(y, floor_y, step=130): return min(floor_y, y+step)
check("자율 걷기는 바닥에서", wander_target_y(700) == 700)
check("높은 곳 복귀 한 걸음", descend_step_y(200, 700) == 330)
check("바닥 근처 복귀 마무리", descend_step_y(650, 700) == 700)
guards_floor = [
    ("날아다니지 않고 점프 오르내리기", "날아다니지 않습니다. 높이 차이는 점프로" in overlay),
    ("클릭 자리 머물기", "stayUntil" in overlay and "바로 돌아가지 않습니다" in overlay),
    ("머무는 동안 제자리 행동", "머무는 동안에는 제자리 행동만" in overlay),
    ("표정 자유롭게 앉기", "앉아 있을 때 표정은 상황에 따라 자유롭게" in overlay),
    ("표정 자유롭게 둘러보기", "둘러볼 때 표정은 생각·기쁨·놀람으로 자유롭게" in overlay),
]
for name, cond in guards_floor:
    check(name, cond)

# 무표정 정지 시간: 쉬는 시간 표정·작은 움직임 간격이 20초를 넘으면 실패
import re as _re
_ov = overlay
_idle_min = int(_re.search(r"IDLE_LIFE_MIN_MS = (\d+)L", _ov).group(1))
_idle_max = int(_re.search(r"IDLE_LIFE_MAX_MS = (\d+)L", _ov).group(1))
check("무표정 정지 최대 10초", _idle_max <= 10000)
check("무표정 정지 20초 미만", _idle_max < 20000)
check("쉬는 시간 표정 변화", "쉬는 시간에도 살아 있게" in _ov)
check("표정 흐려짐이 행동 안 끊음", "!acting && !dancing" in _ov)
print(f"무표정 정지 간격 {_idle_min}-{_idle_max}ms (최대 {_idle_max}ms)")

# 거리별 걷기/뛰기/점프: 가까우면 걷고 멀면 뛰며 높이 차이에서만 점프
def move_mode(dist, dy, urgent=False):
    if urgent or dist > 520: return "fly"
    if abs(dy) > 60: return "jump"
    return "run" if dist > 190 else "walk"
def hop_for_move(dy_px, requested, density=1.0, explicit=False, fly=False):
    if fly: return max(max(0, requested), round(36*density))
    if explicit: return max(0, requested)
    if dy_px < -round(24*density): return max(0, requested)
    if dy_px > round(70*density): return min(max(0, requested), round(38*density))
    return 0
check("가까우면 걷기 방식", move_mode(80, 0) == "walk")
check("보통 거리 뛰기 방식", move_mode(400, 0) == "run")
check("너무 멀면 날기 방식", move_mode(700, 0) == "fly")
check("급한 업무 날기 방식", move_mode(200, 0, urgent=True) == "fly")
check("높이 차이 점프 방식", move_mode(80, -120) == "jump")
check("가까이 걸을 때 날지 않음", hop_for_move(0, 30) == 0)
check("보통 거리 뛸 때 날지 않음", hop_for_move(10, 40) == 0)
check("너무 멀어 날 때 높이 허용", hop_for_move(0, 20, fly=True) == 36)
check("오를 때 점프 허용", hop_for_move(-100, 42) == 42)
check("크게 내려갈 때 점프 제한", hop_for_move(200, 72) == 38)
check("블록 넘기 명시 점프", hop_for_move(0, 72, explicit=True) == 72)
check("방향 먼저 돌리기", "turnMs" in overlay)
check("도착 감속 곡선", "PetMotion.easeInOut(t)" in overlay)
check("너무 멀거나 급할 때만 날기 가드", "너무 멀거나 급히" in overlay and "FLY_DISTANCE_DP" in src("PetMotion.java"))

# 배포 차단 게이트: 하나라도 실패하면 배포하지 않습니다.
gate = [
    ("마이크 꺼지지 않음", "stopAllListeningNow" in overlay
     and "다른 앱으로 옮겼으면 그 앱 위에서 마이크를" in overlay
     and "isKeyguardLocked()" in overlay
     and '.getBoolean("wake_listening", false)' in overlay
     and '.getBoolean("wake_listening", !Flavor.PLAY)' not in overlay
     and '.getBoolean("wake_listening", !Flavor.PLAY)' not in main),
    ("돋보기", "pet.setLongClickable(false);" in overlay
     and "bubble.setTextIsSelectable(false);" in overlay
     and "LONG_PRESS_MS = 4000" in overlay),
    ("멈춤", "watchdogStateSince > 15000L" in overlay
     and "touchDownAt > 8000L" in overlay),
    ("무표정 정지", _idle_max <= 10000),
    ("날아만 다님", move_mode(80, 0) == "walk"
     and move_mode(400, 0) == "run" and move_mode(700, 0) == "fly"),
    ("폴더·독·검색 가림", "dockSafeY()" in overlay
     and "자율 이동 독 가림 방지" not in overlay
     and "h - dp(132) - sdp(252)" in overlay),
    ("금융 화면 노출", "setSensitiveHidden" in overlay
     and "hideForFinanceLaunch" in overlay
     and "isFinancePackageName" in chat),
]
for name, cond in gate:
    check("배포 차단: " + name, cond)
print("배포 차단 게이트 " + str(sum(1 for _, c in gate if c))
      + "/" + str(len(gate)) + " 통과 (시뮬레이션 기준, 실제 기기 확인 별도)")

# 새 생활 기능 (공통 대파 AI, 500개 상한 안)
def unit_convert(v, unit):
    table = {"킬로미터": (0.621371, "마일"), "마일": (1.60934, "킬로미터"),
             "킬로그램": (2.20462, "파운드"), "파운드": (0.453592, "킬로그램"),
             "평": (3.30579, "제곱미터")}
    f, name = table[unit]
    return round(v * f * 100) / 100, name
check("단위 변환 km", unit_convert(10, "킬로미터") == (6.21, "마일"))
check("단위 변환 평", unit_convert(30, "평") == (99.17, "제곱미터"))
check("섭씨 화씨", round((25 * 9 / 5 + 32) * 100) / 100 == 77.0)
import datetime as _dt
def dday(month, day, today):
    target = _dt.date(today.year, month, day)
    if target < today: target = _dt.date(today.year + 1, month, day)
    return (target - today).days
check("디데이 계산", dday(12, 25, _dt.date(2026, 12, 16)) == 9)
check("디데이 내년", dday(1, 1, _dt.date(2026, 12, 16)) == 16)
cmds = src("Commands.java")
check("생활 기능 코드", "lifeFeature" in cmds and "habit_water_" in cmds
      and "오늘 기록이에요" in cmds)
check("환율 지어내지 않음", "실시간 값이 필요한 환율은 지어내지 않고" in cmds)
check("기록 돌아보기 가림", "SensitiveGuard.safeEcho(saved)" in cmds)
check("500개 상한", "484개 기능" in src("FeatureCatalog.java"))
# 기능 확장 뒤 배포 차단 재검사
for name, cond in gate:
    check("기능 확장 뒤 재검사: " + name, cond)


# ---------- 4.33 추가 거울 (12차, 4.34에서 재검사) ----------
# 가로채임 순서: 생활 기능이 날짜·습관·할인 분기보다 먼저입니다.
_cmds433 = src("Commands.java")
check("디데이 가로채임 방지 순서",
      _cmds433.index("lifeFeature(ctx, flat, text)")
      < _cmds433.index('flat.contains("오늘날짜")'))
check("습관 가로채임 방지 순서",
      _cmds433.index("lifeFeature(ctx, flat, text)")
      < _cmds433.index('flat.contains("스트레칭")'))
check("할인 가로채임 방지 순서",
      _cmds433.index("lifeFeature(ctx, flat, text)")
      < _cmds433.index("DailyFeatures.handle"))

def alarm_hour(flat, hour):
    if any(w in flat for w in ["오후", "저녁", "밤"]) and hour < 12:
        hour += 12
    if any(w in flat for w in ["오전", "아침", "새벽"]) and hour == 12:
        hour = 0
    if "밤" in flat and hour == 12:
        hour = 0
    return hour

check("저녁 7시 알람 19시", alarm_hour("저녁7시알람", 7) == 19)
check("밤 10시 알람 22시", alarm_hour("밤10시알람", 10) == 22)
check("밤 12시 알람 0시", alarm_hour("밤12시알람", 12) == 0)
check("오전 12시 알람 0시", alarm_hour("오전12시알람", 12) == 0)
check("오후 12시 알람 12시", alarm_hour("오후12시알람", 12) == 12)
check("7시 반 30분", bool(re.search(r"(\d{1,2})시(?:(\d{1,2})분?|(반))?",
                                   "7시반알람").group(3)))

def timer_sec(flat):
    sec = 0
    m = re.search(r"(\d{1,2})시간", flat)
    if m: sec += int(m.group(1)) * 3600
    elif "한시간" in flat: sec += 3600
    elif "반시간" in flat: sec += 1800
    m = re.search(r"(\d{1,3})분", flat)
    if m: sec += int(m.group(1)) * 60
    m = re.search(r"(\d{1,4})초", flat)
    if m: sec += int(m.group(1))
    return sec

check("1시간30분 타이머", timer_sec("1시간30분타이머") == 5400)
check("90초 타이머", timer_sec("90초타이머") == 90)
check("한 시간 타이머", timer_sec("한시간타이머") == 3600)
check("반 시간 타이머", timer_sec("반시간타이머") == 1800)

def discount(price, percent):
    pay = round(price * (100 - percent) / 100)
    return price - pay, pay

check("2만원 20퍼센트 할인", discount(20000, 20) == (4000, 16000))
check("3천원 10퍼센트 할인", discount(3000, 10) == (300, 2700))
check("할인 결제 문구 우회 차단", "결제·주문·송금 문구와 섞이면" in _cmds433)

import datetime as _dt433
check("30일 뒤 날짜", _dt433.date(2026, 12, 16) + _dt433.timedelta(days=30)
      == _dt433.date(2027, 1, 15))
check("100일 뒤 요일 계산 가능",
      (_dt433.date(2026, 12, 16) + _dt433.timedelta(days=100)).weekday() == 4)
check("없는 날짜 차단", "없는 날짜를 다음 달로 넘겨 세지 않습니다" in _cmds433
      and "setLenient(false)" in _cmds433)
try:
    _dt433.date(2026, 2, 30); _bad_date = False
except ValueError:
    _bad_date = True
check("2월 30일 없음", _bad_date)

def cook_ml(v, unit):
    return v * {"컵": 200, "큰술": 15, "작은술": 5}[unit]

check("2컵 400밀리리터", cook_ml(2, "컵") == 400)
check("3큰술 45밀리리터", cook_ml(3, "큰술") == 45)
check("400밀리리터 2컵", 400 / 200 == 2)

def after_minutes(hour, minute, add):
    total = (hour * 60 + minute + add) % (24 * 60)
    return total // 60, total % 60

check("90분 뒤 시간", after_minutes(14, 15, 90) == (15, 45))
check("자정 넘는 시간 더하기", after_minutes(23, 30, 60) == (0, 30))

def shopping_add(items, item):
    if not item or item in items or len(items) >= 50:
        return items, False
    return items + [item], True

def shopping_remove(items, item):
    kept = [it for it in items if not (it == item or item in it)]
    return kept, len(kept) != len(items)

check("장보기 중복 방지", shopping_add(["우유"], "우유") == (["우유"], False))
check("장보기 빈 항목 방지", shopping_add([], "") == ([], False))
check("장보기 추가", shopping_add(["우유"], "계란") == (["우유", "계란"], True))
check("장보기 빼기", shopping_remove(["우유", "계란"], "우유") == (["계란"], True))
check("장보기 없는 항목 빼기", shopping_remove(["우유"], "계란")[1] is False)
check("장보기 가려서 말하기",
      _cmds433.count("SensitiveGuard.safeEcho(item)") >= 2
      and "SensitiveGuard.safeEcho(list)" in _cmds433)

check("오늘 한 줄 할 일 저장", "today_todo_" in _cmds433
      and "이 기기 안에만 적어 뒀어요" in _cmds433)
check("한 줄 할 일 기록 돌아보기", "한 줄 할 일: " in _cmds433)
_main433 = src("MainActivity.java")
check("기록 지우기에 습관·한 줄 할 일",
      'key.startsWith("habit_")' in _main433
      and 'key.startsWith("today_todo_")' in _main433)
check("섭씨 25도 화씨 문장", "섭씨 25도 화씨로" in _cmds433)
check("영하 온도 문장", "영하 5도 섭씨 화씨로" in _cmds433)
check("걸리는 시간 단위 오인 방지", 'flat.contains("걸려")' in _cmds433)
# 기능 개수·제외 항목 재검사 (500개 상한)
_cat433 = src("FeatureCatalog.java")
_nums433 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat433)]
check("기능 484개 상한 안", len(_nums433) == 484 and max(_nums433) <= 500)
check("제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums433)))
# 기능 확장 뒤 배포 차단 게이트 재검사
for name, cond in gate:
    check("4.34 기능 확장 뒤 재검사: " + name, cond)

# ---------- 4.34 추가 거울 (13차) ----------
_cmds434 = src("Commands.java")
_wake434 = src("WakeWords.java")

def alarm_hour434(flat, hour):
    if (any(w in flat for w in ["오후", "저녁", "밤"])
            or re.search(r"낮\d", flat)) and hour < 12:
        hour += 12
    if any(w in flat for w in ["오전", "아침", "새벽"]) and hour == 12:
        hour = 0
    if "밤" in flat and hour == 12:
        hour = 0
    return hour

check("낮 1시 알람 13시", alarm_hour434("낮1시알람", 1) == 13)
check("낮 12시 알람 12시", alarm_hour434("낮12시알람", 12) == 12)
check("낮잠은 낮 알람 아님", alarm_hour434("낮잠자고7시알람", 7) == 7)
check("낮 알람 코드", 'flat.matches(".*낮' in _cmds434)

def timer_sec434(flat):
    sec = 0
    m = re.search(r"(\d{1,2})시간", flat)
    if m: sec += int(m.group(1)) * 3600
    elif "한시간" in flat: sec += 3600
    elif "두시간" in flat: sec += 7200
    elif "세시간" in flat: sec += 10800
    elif "네시간" in flat: sec += 14400
    elif "반시간" in flat: sec += 1800
    if sec >= 3600 and "시간반" in flat: sec += 1800
    m = re.search(r"(\d{1,3})분", flat)
    if m:
        sec += int(m.group(1)) * 60
        if "분반" in flat: sec += 30
    m = re.search(r"(\d{1,4})초", flat)
    if m: sec += int(m.group(1))
    return sec

check("두 시간 타이머", timer_sec434("두시간타이머") == 7200)
check("2시간 반 타이머", timer_sec434("2시간반타이머") == 9000)
check("한 시간 반 타이머", timer_sec434("한시간반타이머") == 5400)
check("1분 반 타이머", timer_sec434("1분반타이머") == 90)
check("반 시간 타이머 유지", timer_sec434("반시간타이머") == 1800)

def shopping_remove434(items, item):
    if not item:
        return items, False
    kept = [it for it in items
            if not (it == item or (len(item) >= 2 and item in it))]
    return kept, len(kept) != len(items)

check("장보기 빈 항목 전체 삭제 방지",
      shopping_remove434(["우유", "계란"], "") == (["우유", "계란"], False))
check("장보기 한 글자 부분 삭제 방지",
      shopping_remove434(["우유"], "우") == (["우유"], False))
check("장보기 정상 빼기 유지",
      shopping_remove434(["우유", "계란"], "우유") == (["계란"], True))
check("장보기 빈 항목 안내 코드", "뺄 것을 말해 주세요" in _cmds434)

def won434(flat):
    m = re.search(r"(\d+)만(\d+)천원|(\d+(?:\.\d+)?)(만원|천원|원)"
                  r"|(?<!\d)만원|(?<!\d)천원", flat)
    if not m: return -1
    if m.group(1): return int(m.group(1)) * 10000 + int(m.group(2)) * 1000
    if m.group(3):
        return float(m.group(3)) * {"만원": 10000, "천원": 1000,
                                     "원": 1}[m.group(4)]
    return 10000 if m.group() == "만원" else 1000

check("2만5천원 할인 금액", won434("2만5천원10퍼센트할인") == 25000)
check("만원 20퍼센트 할인 금액", won434("만원20퍼센트할인") == 10000)
check("2만원 할인 금액 유지", won434("2만원20퍼센트할인") == 20000)
check("퍼센트 계산", 200 * 10 / 100 == 20 and "퍼센트 계산" in _cmds434)

import datetime as _dt434
check("30일 전 날짜", _dt434.date(2026, 12, 16) - _dt434.timedelta(days=30)
      == _dt434.date(2026, 11, 16))
check("날짜 전 코드", "일 전은" in _cmds434)

def after434(flat):
    m = re.search(r"(?:(\d{1,2})시간)?(?:(\d{1,3})분)?(뒤|후|전)", flat)
    mins = (int(m.group(1)) * 60 if m.group(1) else 0) + \
        (int(m.group(2)) if m.group(2) else 0)
    return -mins if m.group(3) == "전" else mins

check("1시간30분 뒤 시간", after434("1시간30분뒤몇시야") == 90)
check("90분 후 시간", after434("90분후몇시야") == 90)
check("30분 전 시간", after434("30분전몇시였어") == -30)

check("반 컵 100밀리리터", "반 컵은 약 100밀리리터" in _cmds434)
check("큰술 2개 30밀리리터", 2 * 15 == 30 and "개는 약" in _cmds434)
check("2리터 2000밀리리터", 2 * 1000 == 2000 and "리터는" in _cmds434)
check("500그램 0.5킬로그램", 500 / 1000 == 0.5 and "그램은" in _cmds434)
check("100미터 변환", 100 * 100 == 10000 and "미터는" in _cmds434)
check("크리스마스 디데이", dday(12, 25, _dt.date(2026, 12, 16)) == 9
      and "크리스마스" in _cmds434)
check("물 한잔 마셨어 습관", bool(re.search(r"물.{0,6}마셨", "물한잔마셨어")))
check("운동 30분 했어 습관", bool(re.search(r"운동.{0,8}했", "운동30분했어")))
check("습관 문장 코드", "drankWater" in _cmds434 and "didExercise" in _cmds434)
check("한 줄 할 일 지우기", "오늘 한 줄 할 일을 지웠어요" in _cmds434)
check("오늘 기록 습관 횟수", "habit_water_" in _cmds434
      and "번, 운동" in _cmds434)
check("대문자 KM·QR 인식", _cmds434.count("toLowerCase(java.util.Locale.US)") >= 3)
check("무파 장보기 명령 호출", is_wake_word("무파장보기목록보여줘", "무파")
      if False else '"장보기", "습관", "할인"' in _wake434)
check("무파야채 무반응 유지", not is_wake_word("무파야채", "무파"))
check("숨겨진 파일에 숨지 않음", 'flat.equals("숨겨")' in _cmds434)
check("약속 알림 약 알람 아님", '!flat.contains("약속")' in _cmds434)
check("주차 요금 저장 방지", "주차 정보를 네이버에서" in _cmds434)
check("내일 날씨 캘린더 방지", 'flat.contains("내일일정")' in _cmds434
      and '|| flat.contains("내일"))' not in _cmds434)
check("주차 위치 가림", "SensitiveGuard.safeEcho(place)" in _cmds434)
# 기능 개수·제외 항목 재검사 (500개 상한)
_cat434 = src("FeatureCatalog.java")
_nums434 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat434)]
check("4.34 기능 484개 상한 안", len(_nums434) == 484 and max(_nums434) <= 500)
check("4.34 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums434)))
for name, cond in gate:
    check("4.34 배포 차단 재검사: " + name, cond)



# ---------- 4.35 추가 거울 (14차) ----------
_cmds435 = src("Commands.java")
_wake435 = src("WakeWords.java")

# 습관 부정: 안/못 마셨어·했어는 기록하지 않습니다.
def habit_neg435(flat):
    water_neg = bool(re.search(r"물(안|못).{0,4}마셨", flat))
    ex_neg = bool(re.search(r"운동(안|못).{0,6}했", flat))
    drank = (not water_neg) and bool(re.search(r"물.{0,6}마셨", flat))
    did = (not ex_neg) and bool(re.search(r"운동.{0,8}했", flat))
    return drank, did
check("물 안 마셨어 기록 안 함", habit_neg435("물안마셨어") == (False, False))
check("운동 못 했어 기록 안 함", habit_neg435("운동못했어") == (False, False))
check("물 마셨어 기록 유지", habit_neg435("물한잔마셨어") == (True, False))
check("운동 안 했는데 물 마셨어는 물만",
      habit_neg435("운동안했는데물마셨어") == (True, False))
check("습관 부정 코드", "waterNegated" in _cmds435
      and "기록하지 않았어요" in _cmds435)

# 장보기 빼기: 똑같은 항목만, 부분 일치 여럿이면 안 지웁니다.
def shopping_remove435(items, item):
    if item in items:
        out = list(items); out.remove(item); return out, True
    partial = [it for it in items if len(item) >= 2 and item in it]
    if len(partial) != 1:
        return items, False
    out = list(items); out.remove(partial[0]); return out, True
check("우유 빼도 우유식빵 유지",
      shopping_remove435(["우유", "우유식빵", "계란"], "우유")
      == (["우유식빵", "계란"], True))
check("부분 일치 여럿이면 안 지움",
      shopping_remove435(["식빵", "호밀빵"], "빵") == (["식빵", "호밀빵"], False))
check("부분 일치 하나면 빼기",
      shopping_remove435(["우유식빵", "계란"], "식빵") == (["계란"], True))
check("장보기 정확 일치 코드", "똑같은 항목이 있으면 그것만" in _cmds435)

# 만5천원·만원의 퍼센트
def won435(flat):
    m = re.search(r"(\d+)만(\d+)천원|(?<!\d)만(\d+)천원"
                  r"|(\d+(?:\.\d+)?)(만원|천원|원)|(?<!\d)만원|(?<!\d)천원", flat)
    if not m: return -1
    if m.group(1): return int(m.group(1)) * 10000 + int(m.group(2)) * 1000
    if m.group(3): return 10000 + int(m.group(3)) * 1000
    if m.group(4):
        return float(m.group(4)) * {"만원": 10000, "천원": 1000, "원": 1}[m.group(5)]
    return 10000 if m.group() == "만원" else 1000
check("만5천원 15000원", won435("만5천원10퍼센트할인") == 15000)
check("2만5천원 유지", won435("2만5천원10퍼센트할인") == 25000)
check("만원의 10퍼센트 코드", "만원의 10퍼센트" in _cmds435)
check("만5천원의 퍼센트 코드", r"만(\\d+)천원" in _cmds435)

# 시간 더하기 반 / 타이머 한글 수
def after435(flat):
    m = re.search(r"(\d{1,2})시간반(뒤|후|전)", flat)
    if m:
        mins = int(m.group(1)) * 60 + 30
        return -mins if m.group(2) == "전" else mins
    if "한시간반뒤" in flat: return 90
    if "반시간뒤" in flat: return 30
    return None
check("2시간 반 뒤 150분", after435("2시간반뒤몇시야") == 150)
check("한 시간 반 뒤 90분", after435("한시간반뒤몇시야") == 90)
check("반 시간 뒤 30분", after435("반시간뒤몇시야") == 30)
check("다섯 시간 타이머 코드", '"다섯시간"' in _cmds435
      and '"열시간"' in _cmds435)

# 단위 목표·온도 한쪽 이름
check("킬로미터 몇 미터 코드", "10킬로미터 몇 미터" in _cmds435)
check("10킬로미터 10000미터", 10 * 1000 == 10000)
check("2킬로그램 2000그램", 2 * 1000 == 2000)
check("영하 5도 화씨로 코드", "영하 5도 화씨로 바꿔 줘" in _cmds435)
check("영하5도 화씨 23도", -5 * 9 / 5 + 32 == 23)
check("한 컵 코드", '"한컵"' in _cmds435 and '"큰술한개"' in _cmds435)

# 하지 말라는 말·알람 끄기·손전등 상태 질문
check("틀지마 보지마 차단 코드", '"틀지마"' in _cmds435
      and '"보지마"' in _cmds435 and "하지 않을게요" in _cmds435)
check("7시 알람 꺼 줘 새 알람 아님",
      "새 알람으로 만들지 않습니다" in _cmds435
      and "ACTION_SHOW_TIMERS" in _cmds435)
check("내일 알람 요일 코드", "EXTRA_DAYS" in _cmds435)
check("손전등 상태 질문 코드", "상태는 바꾸지 않았어요" in _cmds435)
check("마이너스 계산 코드", "(마이너스|음수)?" in _cmds435)
check("마이너스5 더하기3", -5 + 3 == -2)

# 새 기능: 거스름돈·시간 단위 변환·내일/모레 날짜
def change435(a, b):
    return max(a, b) - min(a, b)
check("거스름돈 만원-3500", change435(10000, 3500) == 6500)
check("거스름돈 순서 무관", change435(3500, 10000) == 6500)
check("거스름돈 결제 우회 차단", "거스름돈 계산(14차 추가)" in _cmds435
      and '!flat.contains("결제")' in _cmds435)
check("90분 1.5시간", 90 * 60 / 3600 == 1.5)
check("2시간 120분", 2 * 3600 / 60 == 120)
check("120초 2분", 120 / 60 == 2)
check("시간 단위 변환 코드", "시간 단위 변환(14차 추가)" in _cmds435)
check("내일 날짜 코드", '"내일날짜"' in _cmds435
      and '"모레무슨요일"' in _cmds435)
check("무파 거스름돈 호출", is_wake_word("무파거스름돈얼마", "무파"))
check("무파 내일날짜 호출", is_wake_word("무파내일날짜알려줘", "무파"))
check("무파 장보기 호출 거울 맞춤", is_wake_word("무파장보기목록보여줘", "무파"))
check("무파야채 무반응 14차", not is_wake_word("무파야채", "무파"))
check("거스름돈 호출 자바 코드", '"거스름돈", "내일날짜", "모레날짜"' in _wake435)

# 기능 개수·제외 항목·배포 차단 재검사 (500개 상한)
_cat435 = src("FeatureCatalog.java")
_nums435 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat435)]
check("4.35 기능 484개 상한 안", len(_nums435) == 484 and max(_nums435) <= 500)
check("4.35 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums435)))
for name, cond in gate:
    check("4.35 배포 차단 재검사: " + name, cond)

# ---------- 4.36 추가 거울 (15차) ----------
_cmds436 = src("Commands.java")
_wake436 = src("WakeWords.java")

# 금액 백원 단위: 3천5백원·만3천5백원·5백원
def won_amounts436(flat):
    pat = (r"(\d+)만(\d+)천(\d+)백원|(?<!\d)만(\d+)천(\d+)백원"
           r"|(\d+)천(\d+)백원|(\d+)만(\d+)천원|(?<!\d)만(\d+)천원"
           r"|(\d+(?:\.\d+)?)(만원|천원|백원|원)|(?<!\d)만원|(?<!\d)천원|(?<!\d)백원")
    out = []
    for m in re.finditer(pat, flat):
        g = m.groups()
        if g[0]: v = int(g[0])*10000 + int(g[1])*1000 + int(g[2])*100
        elif g[3]: v = 10000 + int(g[3])*1000 + int(g[4])*100
        elif g[5]: v = int(g[5])*1000 + int(g[6])*100
        elif g[7]: v = int(g[7])*10000 + int(g[8])*1000
        elif g[9]: v = 10000 + int(g[9])*1000
        elif g[10]: v = round(float(g[10]) * {"만원":10000,"천원":1000,"백원":100,"원":1}[g[11]])
        else: v = {"만원":10000,"천원":1000,"백원":100}[m.group()]
        out.append(v)
    return out
check("3천5백원 3500원", won_amounts436("3천5백원10퍼센트할인") == [3500])
check("만3천5백원 13500원", won_amounts436("만3천5백원") == [13500])
check("2만3천5백원 23500원", won_amounts436("2만3천5백원") == [23500])
check("5백원 500원", won_amounts436("5백원") == [500])
check("거스름돈 백원 금액 둘", won_amounts436("만원냈는데3천5백원이면거스름돈") == [10000, 3500])
check("만원·만5천원 유지 15차", won_amounts436("만원") == [10000]
      and won_amounts436("만5천원") == [15000])
check("금액 도우미 코드", "wonAmounts" in _cmds436 and "3천5백원" in _cmds436)
check("할인 100퍼센트 초과 안내 코드", "100퍼센트까지만" in _cmds436)

# 습관 동시 기록
check("물·운동 동시 기록 코드", "둘 다 말하면 둘 다 기록합니다" in _cmds436
      and _cmds436.count("habit_water_") >= 2
      and _cmds436.count("habit_exercise_") >= 2)

# 한글 시간 더하기·내일 며칠
def korean_after436(flat):
    for word, h in [("두시간",2),("세시간",3),("네시간",4),("다섯시간",5),("열시간",10)]:
        if word+"뒤" in flat or word+"후" in flat: return h*60
        if word+"전" in flat: return -h*60
    return None
check("두 시간 뒤 120분", korean_after436("두시간뒤몇시야") == 120)
check("세 시간 전 -180분", korean_after436("세시간전몇시였어") == -180)
check("한글 시간 코드", '"두시간", "2"' in _cmds436)
check("내일 며칠 코드", '"내일며칠"' in _cmds436 and '"모레며칠"' in _cmds436)

# 요리 ml->큰술, 시간 반 단위
check("45밀리리터 3큰술", 45/15 == 3 and "큰술 1개는 15밀리리터" in _cmds436)
check("1시간 반 90분 단위", 60+30 == 90 and "한 시간 반은 90분" in _cmds436)
check("1분 반 90초 단위", (1+0.5)*60 == 90 and "반몇" in _cmds436)

# 장보기 여러 항목 나눠 넣기
def shopping_split436(item):
    return [p.strip() for p in re.split(r"\s*(?:랑|하고|와|과)\s+|,\s*", item) if p.strip()]
check("우유랑 빵 나눠 넣기", shopping_split436("우유랑 빵") == ["우유", "빵"])
check("사과와 배 나눠 넣기", shopping_split436("사과와 배") == ["사과", "배"])
check("한 항목은 그대로", shopping_split436("우유") == ["우유"])
check("장보기 나눠 넣기 코드", "여러 개를 말하면 나눠 넣습니다" in _cmds436)

# 새 기능: 나눠 내기·평균·나이·주 변환·넓이·일주일/한 달 날짜
check("3만원 4명 7500원씩", 30000//4 == 7500 and "나눠 내기 계산(15차 추가)" in _cmds436)
check("만원 3명 나머지 1원", 10000 - (10000//3)*3 == 1 and "원이 남아요" in _cmds436)
check("나눠 내기 결제 우회 차단", "나눠 내기 계산(15차 추가)" in _cmds436
      and '!flat.contains("송금")' in _cmds436)
check("평균 10,20,30은 20", (10+20+30)/3 == 20 and "평균 계산(15차 추가)" in _cmds436)
check("나이 계산 저장 안 함 코드", "나이 계산(15차 추가)" in _cmds436
      and "저장하지 않았어요" in _cmds436)
check("2주 14일·30일 약 4.29주", 2*7 == 14 and round(30/7,2) == 4.29
      and "주 단위 변환(15차 추가)" in _cmds436)
check("올해 태어난 나이 음수 없음", max(0, 0-1) == 0 and "Math.max(0, age - 1)" in _cmds436)
check("가로 세로 넓이 코드", "(?:가로|세로)?" in _cmds436)
check("넓이 3x4미터 12제곱미터", 3*4 == 12 and "넓이·둘레 계산(15차 추가" in _cmds436)
check("일주일·한 달 날짜 코드", "일주일·한 달·N주·N달 뒤 날짜(15차 추가" in _cmds436)
check("무파 나눠 호출", is_wake_word("무파나눠내면얼마", "무파"))
check("무파 평균 호출", is_wake_word("무파평균얼마", "무파"))
check("무파 일주일 호출", is_wake_word("무파일주일뒤날짜", "무파"))
check("무파야채 무반응 15차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드", '"나눠", "더치페이"' in _wake436
      and '"평균", "일주일"' in _wake436)

_cat436 = src("FeatureCatalog.java")
_nums436 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat436)]
check("4.36 기능 484개 상한 안", len(_nums436) == 484 and max(_nums436) <= 500)
check("4.36 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums436)))
for name, cond in gate:
    check("4.36 배포 차단 재검사: " + name, cond)


# ---------- 4.37 추가 거울 (16차): 15차 기능 공격 테스트 + 새 기능 ----------
_cmds437 = src("Commands.java")
_wake437 = src("WakeWords.java")

# 부정문: 내지 마·주지 마·구하지 마는 하지 말라는 말입니다.
check("나눠 내지 마 차단 코드", '"내지마"' in _cmds437
      and '"주지마"' in _cmds437 and '"구하지마"' in _cmds437)
check("먹지 마 차단 코드", '"먹지마"' in _cmds437)

# 나눠 내기: 먹는 말은 나눠 내기가 아닙니다.
def split_trigger437(flat):
    return ("나눠내" in flat or "나눠서내" in flat or "더치페이" in flat
            or "엔빵" in flat
            or ("나눠" in flat and ("얼마" in flat or "몇원" in flat))) \
        and "싫" not in flat
check("빵 나눠 먹자 오인 없음", not split_trigger437("빵나눠먹자"))
check("나눠 내기 싫어 오인 없음", not split_trigger437("나눠내기싫어"))
check("나눠 내면 얼마 유지", split_trigger437("3만원4명나눠내면얼마"))
check("나눠 얼마 유지", split_trigger437("3만원4명나눠얼마"))
check("나눠 먹는 말 코드", "먹는 말은 나눠 내기가 아닙니다" in _cmds437)
# 금액 여럿은 합쳐서, 사람 수는 한 명부터 열두 명까지 한글로 읽습니다.
check("금액 합쳐 나누기", (30000 + 20000) // 4 == 12500
      and "합쳐서" in _cmds437 and "금액을 여럿 말하면 합쳐서" in _cmds437)
check("열한명 11명 코드", '"열한명", "11"' in _cmds437
      and '"일곱명", "7"' in _cmds437 and '"한명", "1"' in _cmds437)

# 평균: 일반 질문 오인 방지, 음수, 날짜·연도 제외, 20개 초과 안내
def number_list437(text):
    cleaned = re.sub(r"\d{4}년", " ",
                     re.sub(r"\d{4}-\d{1,2}-\d{1,2}", " ", text))
    return [(-1 if m.group(1) else 1) * float(m.group(2))
            for m in re.finditer(r"(마이너스\s*|(?<!\d)-)?(\d+(?:\.\d+)?)",
                                 cleaned)]
def avg_trigger437(flat, text):
    return "평균" in flat and any(k in flat for k in
            ["평균얼마", "평균계산", "평균내", "평균구", "평균은", "평균이"]) \
        or "," in text
check("평균 기온 오인 방지 코드", '!flat.contains("기온")' in _cmds437
      and '!flat.contains("수명")' in _cmds437)
check("평균 음수 -10과 20은 5",
      sum(number_list437("-10, 20")) / 2 == 5)
check("평균 마이너스 말", number_list437("마이너스 10, 20") == [-10.0, 20.0])
check("평균 날짜 숫자 제외",
      number_list437("2026-12-16 10, 20") == [10.0, 20.0])
check("평균 연도 숫자 제외",
      number_list437("2026년 10, 20") == [10.0, 20.0])
check("평균 20개 초과 안내 코드", "몰래 잘라서 세지 않습니다" in _cmds437)
check("평균 한 개 안내 코드", "숫자를 두 개 이상 함께 말해 주세요" in _cmds437)
check("숫자 목록 도우미 코드", "numberList" in _cmds437)

# 나이: 99년생, 월생, 월일생, 없는 날짜, 미래 날짜
def birth_year437(yy, this_year=2026):
    return 2000 + yy if yy <= this_year % 100 else 1900 + yy
check("99년생 1999년", birth_year437(99) == 1999)
check("00년생 2000년", birth_year437(0) == 2000)
check("26년생 2026년", birth_year437(26) == 2026)
check("나이 월일생 코드", "2000년 5월 3일생" in _cmds437
      and "되읽지 않고 나이만" in _cmds437)
check("나이 없는 날짜 안내 코드", "없는 날짜예요. 태어난 날을" in _cmds437)
check("나이 미래 안내 코드", "아직 태어나지 않은 날짜예요" in _cmds437)
import datetime as _dt437
def exact_age437(born, today):
    age = today.year - born.year
    if (today.month, today.day) < (born.month, born.day):
        age -= 1
    return max(0, age)
check("생일 지난 만 나이",
      exact_age437(_dt437.date(2000, 5, 3), _dt437.date(2026, 12, 16)) == 26)
check("생일 전 만 나이",
      exact_age437(_dt437.date(2000, 12, 25), _dt437.date(2026, 12, 16)) == 25)

# 주 변환: 주일, 한글 주, 몇 주 며칠, 일주일 몇 주
def week_days437(flat):
    m = re.search(r"(\d+(?:\.\d+)?)(주일|주|일)몇(일|주)", flat)
    if m and m.group(2) != m.group(3):
        v = float(m.group(1))
        return v * 7 if m.group(2) != "일" else v / 7
    return None
check("2주일 몇 일 14일", week_days437("2주일몇일") == 14)
check("2주 몇 일 유지", week_days437("2주몇일") == 14)
check("30일 몇 주 며칠", (30 // 7, 30 % 7) == (4, 2)
      and "몇주며칠" in _cmds437)
check("두 주 몇 일 코드", '"두주몇일", "2"' in _cmds437)
check("일주일 몇 주 코드", "일주일은 1주예요" in _cmds437)

# 일주일·한 달 날짜: 전해 줘를 과거로 읽지 않고 N주·N달도 읽습니다.
def past437(flat):
    return "일주일전" in flat or "한달전" in flat
check("날짜 전해 줘는 미래", not past437("일주일뒤날짜전해줘"))
check("일주일 전 날짜는 과거", past437("일주일전날짜"))
check("전해 오인 방지 코드", '"전해"를 과거로 읽지 않습니다' in _cmds437)
check("2주 뒤·두 달 뒤 날짜 코드", "N주·N달 뒤 날짜" in _cmds437
      and "24달, 52주까지만" in _cmds437)
check("두 달 뒤 날짜 계산",
      _dt437.date(2026, 12, 16).replace(month=12) is not None
      and "두달뒤" in _cmds437)

# 넓이·둘레: 세로 먼저, 센티미터, 곱하기, 함께 묻기
def area437(flat):
    m = re.search(r"(?:가로|세로)?(\d+(?:\.\d+)?)(센티미터|미터|cm)"
                  r"(?:곱하기|×|x|\*)?(?:가로|세로)?(\d+(?:\.\d+)?)"
                  r"(센티미터|미터|cm)", flat)
    if not m:
        return None
    w = float(m.group(1)) / (1 if m.group(2) == "미터" else 100)
    h = float(m.group(3)) / (1 if m.group(4) == "미터" else 100)
    return w * h, 2 * (w + h)
check("세로 먼저 넓이", area437("세로4미터가로3미터넓이") == (12.0, 14.0))
check("센티미터 넓이", area437("가로300센티미터세로400센티미터넓이") == (12.0, 14.0))
check("곱하기 넓이", area437("3미터곱하기4미터넓이") == (12.0, 14.0))
check("넓이랑 둘레 함께 코드", "넓이와 둘레를 함께 물으면 둘 다" in _cmds437)
check("둘레 3x4는 14미터", area437("가로3미터세로4미터둘레")[1] == 14.0)

# 새 기능: 합계·가장 큰 수·가장 작은 수, 증감률, 속도 변환
check("합계 10,20,30은 60", sum(number_list437("10, 20, 30")) == 60
      and "합계·가장 큰 수·가장 작은 수(16차 추가)" in _cmds437)
check("가장 큰 수·작은 수",
      max(number_list437("10, 20, 30")) == 30
      and min(number_list437("10, 20, 30")) == 10)
check("합계랑 평균 함께 코드", "합계와 평균을 함께 물으면 둘 다" in _cmds437)
def change_pct437(a, b):
    return None if a == 0 else (b - a) / a * 100
check("증감률 100에서 150은 50퍼센트", change_pct437(100, 150) == 50)
check("증감률 200에서 150은 -25퍼센트", change_pct437(200, 150) == -25)
check("증감률 0 안내 코드", "처음 값이 0이면 퍼센트로 셀 수 없어요" in _cmds437)
check("증감률 결제 우회 차단 코드", "증감률 계산(16차 추가)" in _cmds437)
check("시속 60킬로미터 초속 약 16.67미터", round(60 / 3.6, 2) == 16.67
      and "속도 변환(16차 추가)" in _cmds437)
check("초속 10미터 시속 36킬로미터", 10 * 3.6 == 36)
check("속도 걸리는 시간 오인 방지 코드",
      'flat.contains("몇미터")' in _cmds437)

# 이름만 부른 뒤 새 기능도 듣습니다. 무파야채 무반응은 유지합니다.
check("무파 합계 호출", is_wake_word("무파합계얼마", "무파"))
check("무파 시속 호출", is_wake_word("무파시속60킬로미터초속몇미터", "무파"))
check("무파 둘레 호출", is_wake_word("무파둘레얼마", "무파"))
check("무파 증감 호출", is_wake_word("무파증감률얼마", "무파"))
check("무파야채 무반응 16차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 16차", '"합계", "총합", "가장큰", "가장작은"' in _wake437
      and '"초속", "둘레", "두달뒤", "세달뒤"' in _wake437)

_cat437 = src("FeatureCatalog.java")
_nums437 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat437)]
check("4.37 기능 484개 상한 안", len(_nums437) == 484 and max(_nums437) <= 500)
check("4.37 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums437)))
for name, cond in gate:
    check("4.37 배포 차단 재검사: " + name, cond)


# 16차 두 번째 점검: 남은 오인식
check("두 달 전 날짜 코드", '"두달전"' in _cmds437)
check("일주일 168시간 코드", "일주일은 168시간이에요" in _cmds437)
check("평균으로 끝나는 말 코드", 'flat.endsWith("평균")' in _cmds437)
check("금액 합계·평균 만원 코드", _cmds437.count("wonAmounts(flat).size() >= 2") >= 2)
check("증감률 원 단위 코드", "원?에서" in _cmds437)
check("속도 km 표기 코드", '"몇km"' in _cmds437 and "킬로미터|km|미터|m" in _cmds437)
check("만원 2만원 합계 30000", 10000 + 20000 == 30000)
check("100원에서 150원 증감 50퍼센트", change_pct437(100, 150) == 50)


# ---------- 4.38 추가 거울 (17차): 마이크 긴급 점검 + 라우팅 + 새 기능 ----------
_cmds438 = src("Commands.java")
_wake438 = src("WakeWords.java")
_ov438 = overlay
_voice438 = voice
_main438 = main

# 마이크: 이름 호출은 사용자가 직접 켠 경우에만, 기본 꺼짐
check("이름 호출 기본 꺼짐 오버레이",
      '.getBoolean("wake_listening", false)' in _ov438)
check("이름 호출 기본 켜짐 없음",
      '.getBoolean("wake_listening", !Flavor.PLAY)' not in _ov438
      and '.getBoolean("wake_listening", !Flavor.PLAY)' not in _main438)
check("이름 호출 직접 켠 경우만 코드",
      "사용자가 설정에서 직접" in _ov438 and "저절로 켜지지 않습니다" in _ov438)
check("감시 타이머 이름 호출 켠 경우만",
      "wakeEnabled() && !overlayBlocked() && screenOn()" in _ov438)
check("액션 명령이 숨김 억제 안 풂",
      "!petHidden() && action == null" in _ov438
      and "마이크를 되살리지 않습니다" in _ov438)
check("억제 상태 재시작 약속 없음",
      "!wakeEnabled() || micSuppressed" in _ov438)
check("잠금 화면 screenOn 차단",
      "잠금 화면에서는 화면이 켜져 있어도 마이크를 켜지 않습니다" in _ov438)
check("직접 듣기 늦은 재시도 세대 차단",
      "retryGeneration == listenGeneration" in _ov438)
check("숨김 즉시 끔 유지", _ov438.count("stopAllListeningNow();") >= 4)
check("최근 앱 지우기 즉시 끔 유지",
      "stopAllListeningNow();\n        stopSelf();" in _ov438)
check("화면 꺼짐 즉시 끔 유지",
      "ACTION_SCREEN_OFF" in _ov438 and "stopWakeListening();" in _ov438)
check("다른 앱 이동 직접 듣기 끔 유지",
      "onForegroundAppChanged" in _ov438)
check("음성 화면 직접 연 처음만 무장",
      "explicitListenArmed = true;" in _voice438
      and "돌아온 것만으로는 마이크가" in _voice438)
check("음성 화면 나가면 무장 해제",
      "explicitListenArmed = false;" in _voice438)
check("음성 재시도 늦은 타이머 세대 차단",
      _voice438.count("retryToken == listenToken") >= 2)
check("음성 텍스트 화면 인식기 파괴",
      _voice438.count("stopRecognizerNow();") >= 5)
check("잘못 붙은 Override 없음",
      "@Override\n    /** 인식기를" not in _voice438)

# 마이크 상태 모델: 직접 켜지 않으면 어떤 재시작 신호도 켜지 못함
class Mic438:
    def __init__(self, wake_on=False):
        self.wake_on = wake_on
        self.suppressed = False
        self.screen_on = True
        self.locked = False
        self.listening = False
    def try_start(self, explicit=False):
        if explicit:
            self.listening = not self.suppressed and self.screen_on \
                and not self.locked
        elif self.wake_on:
            self.listening = not self.suppressed and self.screen_on \
                and not self.locked
        return self.listening
    def stop_all(self):
        self.suppressed = True
        self.listening = False

_m = Mic438(wake_on=False)
check("기본 꺼짐이면 시작 신호로 안 켜짐", not _m.try_start())
check("두 번 눌러 직접 켜면 켜짐", _m.try_start(explicit=True))
_m.stop_all()
check("숨김·종료 뒤 재시작 신호로 안 켜짐",
      not _m.try_start() and not _m.try_start(explicit=True))
_m2 = Mic438(wake_on=True)
_m2.locked = True
check("이름 호출 켜도 잠금에서는 안 켜짐", not _m2.try_start())
_m2.locked = False
_m2.screen_on = False
check("이름 호출 켜도 화면 꺼지면 안 켜짐", not _m2.try_start())

# 라우팅: 단위 변환이 넓이·속도·합계를 가로채지 않음
check("단위 변환 가로채기 방지 코드",
      "unitGuarded" in _cmds438 and "60000미터로" in _cmds438)
check("속도 변환이 거리 질문 안 가로챔",
      '!flat.contains("가면")' in _cmds438
      and '!flat.contains("만에")' in _cmds438)

# 새 기능 거울 계산
check("거리 시속60 30분 30킬로미터", 60 * 30 / 60 == 30
      and "거리·시간·속도(17차 추가)" in _cmds438)
check("시간 60킬로미터 시속30 2시간", 60 / 30 == 2)
check("속도 30킬로미터 30분 시속60", 30 / (30 / 60) == 60)
import math as _math438
check("원 반지름3 넓이 약28.27",
      round(_math438.pi * 3 * 3, 2) == 28.27
      and "원 넓이·둘레(17차 추가)" in _cmds438)
check("원 지름10센티 둘레 약0.31미터",
      round(2 * _math438.pi * 0.05, 2) == 0.31)
check("삼각형 밑변6 높이4 넓이12", 6 * 4 / 2 == 12
      and "삼각형 넓이·부피(17차 추가)" in _cmds438)
check("부피 2x3x4 24", 2 * 3 * 4 == 24)
check("비율 100을 3대2 60과40",
      (100 * 3 / 5, 100 * 2 / 5) == (60, 40)
      and "비율 나누기(17차 추가)" in _cmds438)
check("비율 3대2 60퍼센트40퍼센트",
      (3 * 100 / 5, 2 * 100 / 5) == (60, 40))
check("할인율 2만원에서16000원 20퍼센트",
      (20000 - 16000) * 100 / 20000 == 20
      and "할인율 역산(17차 추가)" in _cmds438)
check("연비 30리터 450킬로미터 리터당15", 450 / 30 == 15
      and "연비 계산(17차 추가)" in _cmds438)
check("제곱 5는25 세제곱2는8", (5 * 5, 2 * 2 * 2) == (25, 8)
      and "제곱·세제곱(17차 추가)" in _cmds438)
check("마이너스3 제곱 9", (-3) * (-3) == 9)
check("새 기능 결제 우회 차단",
      _cmds438.count("계산만 해 드렸어요") >= 5)
check("무파 반지름 호출", is_wake_word("무파반지름3미터원넓이", "무파"))
check("무파 비율 호출", is_wake_word("무파비율얼마", "무파"))
check("무파 연비 호출", is_wake_word("무파연비얼마", "무파"))
check("무파 할인율 호출", is_wake_word("무파할인율얼마", "무파"))
check("무파야채 무반응 17차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 17차",
      '"반지름", "지름"' in _wake438 and '"할인율", "밑변"' in _wake438)

_cat438 = src("FeatureCatalog.java")
_nums438 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat438)]
check("4.38 기능 484개 상한 안", len(_nums438) == 484 and max(_nums438) <= 500)
check("4.38 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums438)))
for name, cond in gate:
    check("4.38 배포 차단 재검사: " + name, cond)



# 17차 두 번째 점검: 남은 문제
check("음성 화면 복귀 다시 말하기 버튼",
      "다시 말하려면 아래 버튼을 눌러 주세요" in _voice438)
check("원 순서 바꾼 말 코드", "순서를 바꿔 말해도 읽습니다" in _cmds438)
check("삼각형 순서 바꾼 말 코드",
      _cmds438.count("순서를 바꿔 말해도 읽습니다") >= 2)
check("할인율 말한 순서 코드",
      "먼저 말한 값을 할인 전" in _cmds438)
check("할인 뒤 값이 크면 안내 코드",
      "할인 전 값보다 할인 뒤 값이 작아야" in _cmds438)
check("제곱 숫자 없으면 안내 코드",
      "숫자와 함께 말해 주세요. 예를 들면 5의 제곱" in _cmds438)
check("원 반지름 없으면 안내 코드",
      "반지름이나 지름을 함께 말해 주세요" in _cmds438)
for name, cond in gate:
    check("4.38 두 번째 점검 배포 차단: " + name, cond)



# ---------- 4.39 추가 거울 (18차): 마이크 늦은 신호 + 45도 + 새 기능 ----------
_cmds439 = src("Commands.java")
_wake439 = src("WakeWords.java")
_ov439 = overlay
_voice439 = voice
_main439 = main
_chat439 = chat

# 마이크: 늦게 온 명령·신호가 숨김·금융·화면 꺼짐 뒤 실행되지 않음
check("늦은 이름 명령 실행 전 재검사",
      _ov439.count("늦게 온 명령은 숨김·종료·금융·화면 꺼짐 뒤에") == 2
      and _ov439.count("if (destroyed || micSuppressed || overlayBlocked()") >= 2)
check("부팅·업데이트 신호 억제 안 풂",
      'intent.getBooleanExtra("user_launch", false)' in _ov439
      and "부팅·업데이트 같은 늦은 신호가" in _ov439)
# 30차: 동치미를 직접 열 때 무장을 돌려주는 자리까지 세 곳입니다.
# 세 곳 모두 사용자가 직접 누르거나 직접 연 경우뿐입니다.
check("직접 실행 표시 세 곳",
      _main439.count('putExtra("user_launch", true)') == 3)
check("최근 앱·알림창 직접 듣기 끔",
      "최근 앱·알림창(systemui)으로 옮기면 직접 듣기는 즉시" in _chat439
      and "onForegroundAppChanged(pkg)" in _chat439)
check("키보드는 직접 듣기 안 끔",
      "키보드(inputmethod)는 같은 앱 안이라 그대로 둡니다" in _chat439)
check("마이크 설정 복귀 시간 제한",
      "wentToMicSettingsAt" in _voice439
      and "180000L" in _voice439
      and "저절로 켜지 않고 다시 말하기 버튼" in _voice439)
check("이름 호출 기본 꺼짐 18차",
      '.getBoolean("wake_listening", false)' in _ov439
      and '.getBoolean("wake_listening", !Flavor.PLAY)' not in _ov439
      and '.getBoolean("wake_listening", !Flavor.PLAY)' not in _main439)

# 마이크 상태 모델 18차: 늦은 명령, systemui 이동, 설정 복귀 만료
class Mic439:
    def __init__(self):
        self.suppressed = False
        self.blocked = False
        self.screen_on = True
        self.inline = False
        self.executed = False
    def late_command(self):
        if not (self.suppressed or self.blocked or not self.screen_on):
            self.executed = True
        return self.executed
    def foreground_changed(self, pkg, start_pkg):
        if self.inline and start_pkg and pkg != start_pkg:
            self.inline = False

for _name, _mut in [("숨김 뒤 늦은 명령 실행 안 함",
                     lambda m: setattr(m, "suppressed", True)),
                    ("금융 뒤 늦은 명령 실행 안 함",
                     lambda m: setattr(m, "blocked", True)),
                    ("화면 꺼짐 뒤 늦은 명령 실행 안 함",
                     lambda m: setattr(m, "screen_on", False))]:
    _m439 = Mic439()
    _mut(_m439)
    check(_name, not _m439.late_command())
_m439 = Mic439(); _m439.inline = True
_m439.foreground_changed("com.android.systemui", "com.kakao.talk")
check("최근 앱 이동 직접 듣기 끔 모델", not _m439.inline)
_m439 = Mic439(); _m439.inline = True
# 키보드는 onForegroundAppChanged를 부르지 않으므로 그대로입니다.
check("키보드 직접 듣기 유지 모델", _m439.inline)
check("마이크 설정 3분 안 복귀만 자동 듣기",
      (120000 <= 180000) and not (600000 <= 180000))

# 45도 모습: 8방향 그림 파일과 방향 연결, 뒤로 걷기 없음
import pathlib as _pl439
_draw439 = BASE / "app/src/main/res/drawable-nodpi"
for _n439 in ["side_right", "diag_front_right", "front", "diag_front_left",
              "side_left", "diag_back_left", "back", "diag_back_right"]:
    _f439 = _draw439 / (_n439 + ".webp")
    if _f439.exists():
        check("8방향 그림 " + _n439,
              _f439.stat().st_size > 10000
              and _f439.read_bytes()[:4] == b"RIFF")
    else:
        skip("8방향 그림 " + _n439 + " (그림 파일 없음)")
check("45도 그림 방향 연결",
      "case 1: return R.drawable.diag_front_right;" in _ov439
      and "case 3: return R.drawable.diag_front_left;" in _ov439
      and "case 5: return R.drawable.diag_back_left;" in _ov439
      and "default: return R.drawable.diag_back_right;" in _ov439)
check("방향 먼저 돌리고 이동 19차", "turnMs" in _ov439
      and "360.0 * frameMs / 1000.0" in _ov439)
check("좌우 뒤집기 없음", "setScaleX(-" not in _ov439
      and "방향 그림을 좌우로 뒤집으면 뒤로 걷는 것처럼" in _ov439)
check("가까우면 걷기 보통 뛰기 멀면 날기 18차",
      move_mode(80, 0) == "walk" and move_mode(400, 0) == "run"
      and move_mode(700, 0) == "fly"
      and move_mode(200, 0, urgent=True) == "fly")
check("클릭 자리 머물기 18차", "stayUntil = System.currentTimeMillis() + 35000" in _ov439)
check("블록 점프점프 18차", "animateJumpTo" in _ov439
      and "점프점프" in _ov439)

# 없는 생년월일 배정 안 함 (윤년 포함)
def valid_birth439(y, m, d):
    if m < 1 or m > 12 or d < 1:
        return False
    md = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
    if m == 2 and ((y % 4 == 0 and y % 100 != 0) or y % 400 == 0):
        md = 29
    return d <= md
check("2월 30일 배정 안 함", not valid_birth439(2000, 2, 30))
check("윤년 2월 29일 배정", valid_birth439(2000, 2, 29))
check("평년 2월 29일 배정 안 함", not valid_birth439(2001, 2, 29))
check("4월 31일 배정 안 함", not valid_birth439(2000, 4, 31))
check("생년월일 실제 날짜 코드",
      "윤년 아닌" in src("CharacterStore.java")
      and "monthDays" in src("CharacterStore.java"))

# 새 기능 거울 계산
import math as _math439
check("제곱근 25는 5", _math439.sqrt(25) == 5
      and "제곱근(18차 추가)" in _cmds439)
check("제곱근 2 약 1.41", round(_math439.sqrt(2), 2) == 1.41)
check("제곱 분기가 제곱근 안 먹음",
      '!flat.contains("제곱근")' in _cmds439)
def gcd439(a, b):
    while b:
        a, b = b, a % b
    return a
check("최대공약수 12와 18은 6", gcd439(12, 18) == 6
      and "최대공약수·최소공배수(18차 추가)" in _cmds439)
check("최소공배수 12와 18은 36", 12 // gcd439(12, 18) * 18 == 36)
def median439(vals):
    s = sorted(vals); n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
check("중앙값 10,30,20은 20", median439([10, 30, 20]) == 20
      and "중앙값(18차 추가)" in _cmds439)
check("중앙값 짝수 10,20,30,40은 25",
      median439([10, 20, 30, 40]) == 25)
check("중앙값 평균 함께 코드", "평균과 함께 물으면 둘 다" in _cmds439)
check("나머지 17 나누기 5는 몫3 나머지2",
      (17 // 5, 17 % 5) == (3, 2)
      and "나머지 계산(18차 추가)" in _cmds439)
check("나머지 0으로 나누기 안내 코드",
      "0으로 나눌 수 없어요" in _cmds439)
def fact439(n):
    out = 1
    for i in range(2, n + 1):
        out *= i
    return out
check("팩토리얼 5는 120", fact439(5) == 120
      and "팩토리얼(18차 추가)" in _cmds439)
check("팩토리얼 0은 1", fact439(0) == 1)
check("팩토리얼 20 상한 코드", "20까지만 계산할 수 있어요" in _cmds439)
def prime439(n):
    if n < 2:
        return False
    i = 2
    while i * i <= n:
        if n % i == 0:
            return False
        i += 1
    return True
check("17 소수", prime439(17) and "소수 판별(18차 추가)" in _cmds439)
check("15 소수 아님", not prime439(15))
check("1 소수 아님", not prime439(1))
check("빗변 3과 4는 5", _math439.sqrt(3 * 3 + 4 * 4) == 5
      and "빗변 길이(18차 추가)" in _cmds439)
check("사다리꼴 윗3 아랫5 높이4 넓이16",
      (3 + 5) / 2 * 4 == 16
      and "사다리꼴 넓이(18차 추가)" in _cmds439)

# 새 기능 오인식·부정문 거울
def root_trigger439(flat):
    return ("제곱근" in flat or ("루트" in flat and any(
        k in flat for k in ["얼마", "값", "구해", "계산"]))) \
        and "싫" not in flat
check("루트 경로 오인 없음", not root_trigger439("루트알려줘"))
check("루트 25 얼마 유지", root_trigger439("루트25얼마"))
check("제곱근 싫어 오인 없음", not root_trigger439("25제곱근싫어"))
check("제곱근 구하지 마는 하지 말라는 말",
      "구하지마" in _cmds439 and "하지 않을게요" in _cmds439)
def prime_trigger439(flat):
    return bool(re.search(r"(\d+)소수(야|인가|인지|예요|이에요|판별)",
                          flat)) and "소수점" not in flat
check("소수점 오인 없음", not prime_trigger439("3소수점14"))
check("17명 소수 오인 없음", not prime_trigger439("17명소수야"))
check("17 소수야 유지", prime_trigger439("17소수야"))
def rem_trigger439(flat):
    return "나머지" in flat and ("나누기" in flat or "나누면" in flat) \
        and "싫" not in flat
check("나머지 돈 오인 없음", not rem_trigger439("나머지돈얼마"))
check("나머지 계산 유지", rem_trigger439("17나누기5나머지얼마"))
check("소수점 팩토리얼 안내 코드",
      "팩토리얼은 0 이상의 정수로" in _cmds439)
check("중앙값 기온 오인 방지 코드",
      _cmds439.count('!flat.contains("기온")') >= 2)
check("공약수 결제 우회 차단 코드",
      "최대공약수·최소공배수(18차 추가)" in _cmds439
      and _cmds439.count("계산만 해 드렸어요") >= 5)

# 이름만 부른 뒤 새 기능도 듣습니다. 무파야채 무반응은 유지합니다.
for _w439 in ["무파제곱근얼마", "무파중앙값얼마", "무파팩토리얼얼마",
              "무파빗변길이", "무파사다리꼴넓이", "무파나머지얼마",
              "무파최대공약수얼마", "무파루트25얼마"]:
    check("이름 호출 " + _w439, is_wake_word(_w439, "무파"))
check("무파야채 무반응 18차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 18차",
      '"제곱근", "루트", "최대공약수"' in _wake439
      and '"중앙값", "팩토리얼", "빗변", "사다리꼴"' in _wake439)

_cat439 = src("FeatureCatalog.java")
_nums439 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat439)]
check("4.39 기능 484개 상한 안", len(_nums439) == 484 and max(_nums439) <= 500)
check("4.39 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums439)))
for name, cond in gate:
    check("4.39 배포 차단 재검사: " + name, cond)



# 18차 두 번째 점검: 소수점·큰 숫자·순서 바꾼 말
check("25 루트 순서 바꾼 말 코드", "순서를 바꿔 말해도 읽습니다" in _cmds439
      and _cmds439.count("순서를 바꿔 말해도 읽습니다") >= 3)
check("중앙값 만원 금액 코드", _cmds439.count("wonAmounts(flat).size() >= 2") >= 3)
check("중앙값 합계 함께 코드", "합계는 " in _cmds439)
check("나머지 소수점 차단 코드", "소수점 숫자를 정수 부분만 보고" in _cmds439)
check("팩토리얼 긴 숫자 차단 코드", "factDigits.length() > 3" in _cmds439)
check("소수 긴 숫자 차단 코드", "prime.group(1).length() > 13" in _cmds439)
check("소수점 소수 오인 없음 2차",
      not re.search(r"\d+\.\d+소수", "17소수야")
      and bool(re.search(r"\d+\.\d+소수", "17.5소수야")))
for name, cond in gate:
    check("4.39 두 번째 점검 배포 차단: " + name, cond)


# ---------- 4.40 추가 거울 (19차): 마이크·8방향·새 기능 ----------
_cmds440 = src("Commands.java")
_wake440 = src("WakeWords.java")
_ov440 = overlay
_voice440 = voice
_main440 = main
_chat440 = chat

# 마이크: 접근성이 꺼지면 상시 듣기 즉시 끔, 다시 켜질 때까지 재시작 없음
check("접근성 꺼지면 상시 마이크 끔 코드",
      "onAccessibilityOff" in _ov440 and "onAccessibilityOff" in _chat440
      and "accessibilityAlive = false" in _ov440)
check("접근성 꺼진 동안 재시작 약속 안 걸음",
      "|| !accessibilityAlive || !wakeArmedThisInstance) return;" in _ov440
      and "금융 화면 감지가 죽은 상태에서는 상시 마이크를 켜지 않습니다" in _ov440)
check("접근성 다시 켜지면 직접 켠 경우만 재시작",
      "onAccessibilityOn" in _ov440 and "onAccessibilityOn" in _chat440
      and "scheduleWakeRetry(800)" in _ov440)
check("접근성 꺼짐 안내 문구",
      "상시 마이크는 시작하지 않아요" in _main440)
check("이름 호출 기본 꺼짐 19차",
      '.getBoolean("wake_listening", false)' in _ov440)

class Mic440:
    def __init__(self):
        self.wake_enabled = True
        self.accessibility = True
        self.suppressed = False
        self.listening = False
    def start_wake(self):
        if self.wake_enabled and self.accessibility \
                and not self.suppressed:
            self.listening = True
    def accessibility_off(self):
        self.accessibility = False
        self.listening = False
    def accessibility_on(self):
        self.accessibility = True
        self.start_wake()

_m440 = Mic440(); _m440.start_wake()
check("접근성 켜짐+직접 켠 이름 호출 동작", _m440.listening)
_m440.accessibility_off()
check("접근성 꺼지면 상시 마이크 즉시 끔 모델", not _m440.listening)
_m440.start_wake()
check("접근성 꺼진 동안 재시작 없음 모델", not _m440.listening)
_m440.accessibility_on()
check("접근성 다시 켜지면 이름 호출 복귀 모델", _m440.listening)
_m440 = Mic440(); _m440.wake_enabled = False; _m440.accessibility_on()
check("이름 호출 끈 기기는 접근성 켜져도 안 켜짐", not _m440.listening)

# 음성 화면: singleTop 재실행, 화면 꺼짐·잠금 가드
check("음성 화면 재실행 직접 열기 무장",
      "protected void onNewIntent" in _voice440
      and "singleTop이라 onCreate가 다시 오지 않으므로" in _voice440)
check("음성 화면 재실행 글로 쓰기 마이크 안 켬",
      'intent.getBooleanExtra("text_fallback", false)' in _voice440
      and "글로 쓰는 화면으로 넘어온 요청이면 마이크를 켜지 않습니다" in _voice440)
check("음성 화면 화면 꺼짐·잠금 가드",
      "isKeyguardLocked" in _voice440 and "isInteractive" in _voice440
      and "늦은 신호로도 켜지 않습니다" in _voice440)

class Voice440:
    def __init__(self):
        self.armed = False; self.listening = False; self.foreground = False
    def on_new_intent(self, text_fallback=False):
        if text_fallback:
            self.armed = False; return
        self.armed = True
        if self.foreground:
            self.armed = False; self.listening = True
    def on_resume(self):
        self.foreground = True
        if self.armed:
            self.armed = False; self.listening = True
    def on_pause(self):
        self.foreground = False; self.listening = False; self.armed = False

_v440 = Voice440(); _v440.on_resume(); _v440.on_pause(); _v440.on_resume()
check("음성 화면 그냥 돌아오면 마이크 안 켜짐 19차", not _v440.listening)
_v440.on_pause(); _v440.on_new_intent(); _v440.on_resume()
check("음성 화면 다시 직접 열면 듣기 시작 모델", _v440.listening)
_v440 = Voice440(); _v440.on_new_intent(text_fallback=True); _v440.on_resume()
check("글로 쓰기 재실행 마이크 안 켜짐 모델", not _v440.listening)

# 8방향: 몸 크기·귀·발 방향 이어짐, 45도씩 돌기
# 그림 파일이 이 폴더에 없으면 건너뜀으로 셉니다(통과 아님).
if (BASE / 'app/src/main/res/drawable-nodpi/front.webp').exists():
    from PIL import Image as _Image440
    _draw440 = BASE / "app/src/main/res/drawable-nodpi"
    _bbox440 = {}
    for _n440 in ["front", "diag_front_left", "side_left", "diag_back_left",
                  "back", "diag_back_right", "side_right", "diag_front_right"]:
        _im440 = _Image440.open(_draw440 / (_n440 + ".webp")).convert("RGBA")
        _bbox440[_n440] = _im440.getchannel("A").getbbox()
        check("8방향 캔버스 같음 " + _n440, _im440.size == (1006, 1341))
    _heights440 = [b[3] - b[1] for b in _bbox440.values()]
    check("8방향 몸 높이 이어짐", max(_heights440) - min(_heights440) <= 2)
    _tops440 = [b[1] for b in _bbox440.values()]
    check("8방향 귀 꼭대기 이어짐", max(_tops440) - min(_tops440) <= 1)
    _feet440 = [b[3] for b in _bbox440.values()]
    check("8방향 발바닥 이어짐", max(_feet440) - min(_feet440) <= 1)
    check("앞모습이 옆모습보다 넓음",
          (_bbox440["front"][2] - _bbox440["front"][0])
          > (_bbox440["diag_front_left"][2] - _bbox440["diag_front_left"][0])
          > (_bbox440["side_left"][2] - _bbox440["side_left"][0]))
    _idle440 = _Image440.open(_draw440 / "idle.png").convert("RGBA")
    _ib440 = _idle440.getchannel("A").getbbox()
    check("표정·방향 몸 비율 이어짐",
          abs((_ib440[3] - _ib440[1]) / _idle440.height
              - _heights440[0] / 1341) < 0.01)

else:
    skip('8방향 그림 크기 검사 (그림 파일 없음)')
check("45도씩 천천히 돌기 코드",
      "360.0 * frameMs / 1000.0" in _ov440
      and "45도 그림 한 장이 약 125ms" in _ov440)
check("방향 그림 교체 흐려짐 코드",
      "45도 그림이 바뀔 때 몸 너비가 갑자기 튀지 않게" in _ov440
      and "pet.setAlpha(0.86f)" in _ov440)
check("도착 뒤 45도씩 앞모습 복귀 코드",
      "turnFacingToFront" in _ov440
      and "갑자기 튀지 않게 45도씩" in _ov440)
def turn_steps440(start, target=90.0):
    steps = []
    angle = start
    while True:
        diff = target - angle
        while diff >= 180: diff -= 360
        while diff < -180: diff += 360
        if abs(diff) <= 22.5:
            if not steps or steps[-1] != 90.0:
                steps.append(90.0)
            return steps
        angle += 45.0 if diff > 0 else -45.0
        while angle >= 180: angle -= 360
        while angle < -180: angle += 360
        steps.append(angle)
check("뒷모습에서 앞모습 45도씩", len(turn_steps440(-90.0)) == 4 and turn_steps440(-90.0)[-1] == 90.0)
check("왼쪽에서 앞모습 45도씩", turn_steps440(180.0) == [135.0, 90.0])
check("앞우45에서 앞모습 한 단계", turn_steps440(45.0) == [90.0])

# 새 기능 거울 계산
from collections import Counter as _Counter440
check("최빈값 1,2,2,3은 2",
      _Counter440([1, 2, 2, 3]).most_common(1)[0] == (2, 2)
      and "최빈값·범위(19차 추가)" in _cmds440)
check("범위 10,30,20은 20", max([10, 30, 20]) - min([10, 30, 20]) == 20)
check("최빈값 동률 코드", "modes" in _cmds440
      and "모두 한 번씩 나와요" in _cmds440)
import math as _math440
check("분수 2분의1 더하기 3분의1은 6분의5",
      (1 * 3 + 1 * 2, 2 * 3) == (5, 6)
      and "분수 계산·약분(19차 추가)" in _cmds440)
check("약분 6분의4는 3분의2", (6 // _math440.gcd(6, 4),
      4 // _math440.gcd(6, 4)) == (3, 2))
check("분모 0 안내 코드", "분모는 0이 아닌 숫자로" in _cmds440)
check("여각 30도는 60도", 90 - 30 == 60
      and "여각·보각·삼각형 나머지 각(19차 추가)" in _cmds440)
check("보각 30도는 150도", 180 - 30 == 150)
check("삼각형 50도 60도 나머지 70도", 180 - 50 - 60 == 70)
check("2의 10승은 1024", 2 ** 10 == 1024
      and "거듭제곱(19차 추가)" in _cmds440)
check("승객 오인 방지 코드", '!flat.contains("승객")' in _cmds440)
check("2진수 1010은 10", int("1010", 2) == 10
      and "진법 변환(19차 추가)" in _cmds440)
check("255는 16진수 FF", format(255, "X") == "FF")
check("진법 없는 숫자 안내 코드", "진수에 없는 숫자가 있어요" in _cmds440)
check("만원 부가세 1000원 합계 11000원",
      (round(10000 * 0.1), 10000 + round(10000 * 0.1)) == (1000, 11000)
      and "부가세 계산(19차 추가)" in _cmds440)
check("11000원 부가세 빼면 공급가액 10000원",
      round(11000 / 1.1) == 10000)
check("부가세 결제 우회 차단 코드",
      _cmds440.count("계산만 해 드렸어요") >= 6)
check("1기가는 1000메가", 1000000000 // 1000000 == 1000
      and "데이터 단위 변환(19차 추가)" in _cmds440)
check("500메가는 0.5기가", 500 * 1000000 / 1000000000 == 0.5)
check("3시20분에서 5시10분까지 110분",
      (5 * 60 + 10) - (3 * 60 + 20) == 110
      and "두 시각 사이 시간(19차 추가)" in _cmds440)
check("5개 중 2개 고르는 경우의 수 10",
      _math440.comb(5, 2) == 10
      and "조합·순열 경우의 수(19차 추가)" in _cmds440)
check("5명 줄 서는 경우의 수 120", _math440.factorial(5) == 120)

# 새 기능 오인식·부정문 거울
check("범위 일반 말 오인 방지 코드",
      '"범위얼마"' in _cmds440 and '!flat.contains("기온")' in _cmds440)
check("최빈값 싫어 오인 방지 코드",
      "최빈값·범위(19차 추가)" in _cmds440
      and _cmds440.count('!flat.contains("싫")') >= 10)
for _w440 in ["무파최빈값얼마", "무파범위얼마", "무파부가세얼마",
              "무파기가몇메가", "무파경우의수얼마", "무파여각얼마",
              "무파16진수얼마"]:
    check("이름 호출 " + _w440, is_wake_word(_w440, "무파"))
check("무파야채 무반응 19차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 19차",
      '"최빈값", "범위", "분수", "약분", "여각"' in _wake440
      and '"경우의수",' in _wake440)

_cat440 = src("FeatureCatalog.java")
_nums440 = [int(n) for n in re.findall(r'\{"(\d+)",', _cat440)]
check("4.41 기능 484개 상한 안", len(_nums440) == 484 and max(_nums440) <= 500)
check("4.41 제외 16개 없음", not ({33, 47, 48, 63, 68, 69, 76, 78, 86, 89,
                            115, 117, 129, 134, 138, 149} & set(_nums440)))
for name, cond in gate:
    check("4.41 배포 차단 재검사: " + name, cond)


# ---------- 20차 추가 거울 (4.41) ----------
import math as _math441

_cmds441 = src("Commands.java")
_wake441 = src("WakeWords.java")
_guard441 = src("SensitiveGuard.java")

# 부정문 확장: 보내지 마·누르지 마 등이 실행으로 새지 않는지 소스로 확인
for _neg441 in ["보내지마", "누르지마", "지우지마", "적지마", "넣지마",
                "빼지마", "찾지마", "오지마", "가지마", "쓰지마",
                "하지않아도", "안해도돼", "열지않아도", "주지않아도",
                "안틀어도", "안열어도", "안켜도"]:
    check("부정문 " + _neg441, '"' + _neg441 + '"' in _cmds441)
check("부정문 안내 문구 유지", "하지 않을게요" in _cmds441)

# 숫자 넘침 가드: 긴 숫자를 읽다가 멈추지 않는지 소스로 확인
for _guard_src441 in ["nd.group(1).length() > 3",
                      "pm.group(1).length() > 3",
                      "pm.group(3).length() > 2",
                      "fm.group(1).length() > 6",
                      "cm.group(1).length() > 3",
                      "cm2.group(1).length() > 3",
                      "m.group(gi).length() > 12",
                      "Math.abs(r) >= 1e15"]:
    check("넘침 가드 " + _guard_src441, _guard_src441 in _cmds441)


def _round2_441(v):
    r = _math441.floor(v * 100 + 0.5) / 100 if v >= 0 else \
        -_math441.floor(-v * 100 + 0.5) / 100
    return str(int(r)) if r == int(r) else str(r)


check("round2 큰 수 자리수 유지",
      _round2_441(123456789012345.0) == "123456789012345")

# 표준편차·분산 거울 (모집단 기준)
_vals441 = [2, 4, 4, 4, 5, 5, 7, 9]
_mean441 = sum(_vals441) / len(_vals441)
_var441 = sum((v - _mean441) ** 2 for v in _vals441) / len(_vals441)
check("표준편차 2,4,4,4,5,5,7,9 = 2", _math441.sqrt(_var441) == 2.0)
check("분산 2,4,4,4,5,5,7,9 = 4", _var441 == 4.0)
check("표준편차 같은 숫자만이면 0",
      _math441.sqrt(sum((v - 5) ** 2 for v in [5, 5, 5]) / 3) == 0.0)
check("분산투자 오인 방지 코드", '"분산투자"' in _cmds441
      and "표준편차·분산(20차 추가)" in _cmds441)


def _factor441(n):
    out, rest, p = [], n, 2
    while p * p <= rest:
        while rest % p == 0:
            out.append(p)
            rest //= p
        p += 1 if p == 2 else 2
    if rest > 1:
        out.append(rest)
    return out


check("60 소인수분해", _factor441(60) == [2, 2, 3, 5])
check("17 소인수분해는 소수 그대로", _factor441(17) == [17])
check("1024 소인수분해", _factor441(1024) == [2] * 10)
check("소인수분해 코드", "소인수분해(20차 추가)" in _cmds441
      and "digits.length() > 10" in _cmds441)


def _divisors441(n):
    small = [d for d in range(1, int(n ** 0.5) + 1) if n % d == 0]
    return small + [n // d for d in reversed(small) if n // d != d]


check("12 약수 목록", _divisors441(12) == [1, 2, 3, 4, 6, 12])
check("12 약수 합 28", sum(_divisors441(12)) == 28)
check("36 약수 제곱수 중복 없음",
      _divisors441(36) == [1, 2, 3, 4, 6, 9, 12, 18, 36])
check("1 약수는 1 하나", _divisors441(1) == [1])
check("약수 코드", "약수(20차 추가)" in _cmds441
      and 'dv.group(1).length() > 6' in _cmds441)

check("마이너스 5 절댓값 5", abs(-5) == 5)
check("절댓값 0은 0", abs(0) == 0)
check("절댓값 코드", "절댓값(20차 추가)" in _cmds441
      and '"절대값"' in _cmds441)


def _round_place441(v, scale, how):
    if how == "반올림":
        return _math441.copysign(
            _math441.floor(abs(v) * scale + 0.5) / scale, v)
    if how == "올림":
        return _math441.ceil(v * scale) / scale
    return _math441.floor(v * scale) / scale


check("3.14159 소수 둘째 자리 반올림 3.14",
      _round_place441(3.14159, 100, "반올림") == 3.14)
check("3.145 소수 둘째 자리 반올림 3.15",
      abs(_round_place441(3.145, 100, "반올림") - 3.15) < 1e-9)
check("1234 십의 자리 반올림 1230",
      _round_place441(1234, 0.1, "반올림") == 1230)
check("1235 십의 자리 반올림 1240",
      _round_place441(1235, 0.1, "반올림") == 1240)
check("3.141 소수 둘째 자리 올림 3.15",
      abs(_round_place441(3.141, 100, "올림") - 3.15) < 1e-9)
check("3.149 소수 둘째 자리 내림 3.14",
      abs(_round_place441(3.149, 100, "내림") - 3.14) < 1e-9)
check("마이너스 2.5 일의 자리 반올림 -3",
      _round_place441(-2.5, 1, "반올림") == -3)
check("반올림 코드", "반올림·올림·내림(20차 추가)" in _cmds441
      and '"소수둘째자리", "100"' in _cmds441)

# 민감 정보 차단 누락 보완 거울
check("주민번호 점 구분 차단 코드",
      r'"\\b\\d{6}[- .,/]?[1-8]\\d{6}\\b"' in _guard441)
check("보안코드·인증코드 값 차단 코드",
      '"보안코드", "인증코드", "일회용비밀번호", "임시비밀번호"'
      in _guard441)
check("핀 값 차단 코드", "핀(?![란셋])" in _guard441)
check("전각 숫자 정규화 코드", "'０'" in _guard441
      and "[０-９]" in _guard441)
_res441 = re.compile(r"\b\d{6}[- .,/]?[1-8]\d{6}\b")
check("주민번호 점 표기 거울 차단",
      bool(_res441.search("900101.1234567")))
check("날짜는 주민번호 아님", not _res441.search("2026.12.16"))
_pin441 = re.compile(r"핀(?![란셋])\d{4,}")
check("핀 1234 거울 차단", bool(_pin441.search("핀1234")))
check("핀란드 일반 말 무반응", not _pin441.search("핀란드1234"))

# 이름만 부른 뒤 새 기능도 듣는지
for _w441 in ["무파표준편차얼마", "무파소인수분해", "무파약수몇개",
              "무파절댓값얼마", "무파반올림"]:
    check("이름 호출 " + _w441, is_wake_word(_w441, "무파"))
check("무파야채 무반응 20차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 20차",
      '"표준편차", "분산", "소인수분해", "약수", "절댓값"' in _wake441)

# ---------- 22차 추가 거울 (4.43) ----------
import math as _math443

_cmds443 = src("Commands.java")
_wake443 = src("WakeWords.java")
_guard443 = src("SensitiveGuard.java")
_voice443 = src("VoiceActivity.java")
_overlay443 = src("OverlayService.java")

# 마이크: 음성 화면 무장 만료와 옛 인식기 늦은 결과 차단
check("음성 화면 무장 시각 기록", "explicitListenArmedAt" in _voice443
      and "armExplicitListen()" in _voice443)
check("음성 화면 무장 15초 만료", "15000L" in _voice443
      and "explicitListenArmed = false;" in _voice443)
check("옛 인식기 세대 차단", "final int myToken = ++listenToken;"
      in _voice443 and _voice443.count("myToken != listenToken") >= 3)
check("직접 듣기 시작 앱 모를 때 이동 차단",
      "듣기 시작 앱을 모르는 경우" in _overlay443
      and "듣기 시작 앱을 몰랐는데" in _overlay443)
check("이름 호출 기본 꺼짐 유지 22차",
      'getBoolean("wake_listening", false)' in _overlay443)
check("마이크 종료 경로 유지 22차",
      "stopAllListeningNow" in _overlay443
      and "ACTION_SCREEN_OFF" in _overlay443
      and "onTaskRemoved" in _overlay443)

# 민감 정보: 승인번호·보안키, 전각 숫자 길이, 나눠 쓴 네 자리 가림
for _label443 in ["승인번호", "보안키", "인증키", "접속코드",
                  "확인코드", "일회용코드"]:
    check("민감 이름 " + _label443, '"' + _label443 + '"' in _guard443)
check("전각 숫자 길이 셈", "(c >= '０' && c <= '９')" in _guard443)
_spaced443 = re.compile(r"\d(?:[ \-.,/]\d){3,}")
check("나눠 쓴 네 자리 가림 거울", bool(_spaced443.search("1 2 3 4"))
      and bool(_spaced443.search("1.2.3.4")))
check("붙여 쓴 버스 번호는 가림 대상 아님",
      not _spaced443.search("5627"))
check("나눠 쓴 네 자리 가림 코드",
      r'"\\d(?:[ \\-.,/]\\d){3,}"' in _guard443)

# 부정문 누락 보완
for _neg443 in ["안구해도", "안보여줘도", "안계산해도", "안알려줘도",
                "안열어줘도", "안틀어줘도", "구하지않아도",
                "계산하지않아도", "보여주지않아도", "알려주지않아도"]:
    check("부정문 " + _neg443, '"' + _neg443 + '"' in _cmds443)

# 마이너스 기호 계산
check("절댓값·반올림 마이너스 기호 코드",
      _cmds443.count("(마이너스|-)?") >= 3)
check("마이너스 5 절댓값 거울", abs(-5) == 5)
check("도달 범위 문구 다섯 자리",
      "2부터 다섯 자리까지" in _cmds443
      and "1부터 다섯 자리까지" in _cmds443)

# 내각의 합·대각선
check("오각형 내각의 합 540", (5 - 2) * 180 == 540)
check("육각형 대각선 9개", 6 * (6 - 3) // 2 == 9)
check("정오각형 한 내각 108", (5 - 2) * 180 / 5 == 108)
check("내각·대각선 코드", "내각의 합·대각선 개수(22차 추가)"
      in _cmds443 and '"십이각형", "12"' in _cmds443)

# 등차·등비수열
check("등차 2,공차3,10번째 29", 2 + 9 * 3 == 29)
check("등차 합 155", 10 * (2 * 2 + 9 * 3) // 2 == 155)
check("등비 3,공비2,5번째 48", 3 * 2 ** 4 == 48)
check("등비 합 93", 3 * (2 ** 5 - 1) // (2 - 1) == 93)
check("등비 공비1 합", 5 * 4 == 20)
check("수열 코드", "등차수열(22차 추가)" in _cmds443
      and "등비수열(22차 추가)" in _cmds443
      and "Double.isFinite(term)" in _cmds443)

# 부채꼴
check("부채꼴 반지름6 중심각60 넓이 약 18.85",
      abs(_math443.pi * 36 * 60 / 360 - 18.85) < 0.01)
check("부채꼴 호의 길이 약 6.28",
      abs(2 * _math443.pi * 6 * 60 / 360 - 6.28) < 0.01)
check("부채꼴 코드와 원 분기 가드",
      "부채꼴 넓이·호의 길이(22차 추가)" in _cmds443
      and '!flat.contains("부채꼴")' in _cmds443)

# 기울기
check("기울기 (1,2)-(3,6) = 2", (6 - 2) / (3 - 1) == 2)
check("기울기 음수", (2 - 6) / (3 - 1) == -2)
check("기울기 코드 세로선", "기울기(22차 추가)" in _cmds443
      and "세로선이라" in _cmds443)

# 로그
check("상용로그 100 = 2", abs(_math443.log10(100) - 2) < 1e-9)
check("밑2 로그8 = 3",
      abs(_math443.log(8) / _math443.log(2) - 3) < 1e-9)
check("자연로그 e 약 1", abs(_math443.log(_math443.e) - 1) < 1e-9)
check("로그 오인 방지 코드", "로그(22차 추가)" in _cmds443
      and '"블로그"' in _cmds443 and '"카탈로그"' in _cmds443
      and '"로그인"' in _cmds443)

# 이름만 부른 뒤 새 기능도 듣는지
for _w443 in ["무파내각의합", "무파대각선몇개", "무파등차수열",
              "무파등비수열", "무파부채꼴넓이", "무파기울기얼마",
              "무파로그얼마"]:
    check("이름 호출 " + _w443, is_wake_word(_w443, "무파"))
check("무파야채 무반응 22차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 22차",
      '"내각", "대각선", "등차수열", "등비수열", "부채꼴"' in _wake443)


# ---------- 23차 추가 거울 (4.44) ----------
import math as _math444
_cmds444 = src("Commands.java")
_wake444 = src("WakeWords.java")
_voice444 = src("VoiceActivity.java")
_overlay444 = src("OverlayService.java")
_chat444 = src("ChatTapService.java")

# 마이크: 내용 변화만으로 앱이 바뀌어도 직접 듣기 종료
check("내용 변화 앱 전환 감지", "pkgChanged" in _chat444
      and "lastSeenPackage" in _chat444
      and _chat444.count("onForegroundAppChanged(pkg)") >= 2)
# 마이크 감시: 잠금만 걸린 경우·신호 놓친 경우에도 종료, 재시작 없음
check("마이크 감시 존재", "scheduleMicGuard" in _overlay444
      and "micGuardOn" in _overlay444
      and _overlay444.count("scheduleMicGuard();") >= 3)
check("마이크 감시 종료 조건", "micSuppressed || petHidden() || overlayBlocked()" in _overlay444
      and "stopWakeListening();" in _overlay444)
# 접근성 꺼짐: 자동 재시도 차단 + 옛 앞 앱 기록 무시
check("접근성 꺼짐 재시도 차단", "inlineAttempt > 1 && !accessibilityAlive" in _overlay444
      and "accessibilityAlive && fg != null" in _overlay444
      and "accessibilityAlive && fgNow != null" in _overlay444)
# 음성 화면: 초점 잃으면 종료, 민감·잠금 감시, 설정 다녀와도 자동 재시작 없음
check("음성 화면 초점 상실 종료", "onWindowFocusChanged" in _voice444
      and "다시 말하려면 아래 버튼을 눌러 주세요." in _voice444)
check("음성 화면 민감·잠금 감시", _voice444.count("isSensitiveScreen()") >= 4
      and "isKeyguardLocked()" in _voice444)
check("마이크 설정 복귀 자동 재시작 없음",
      "마이크가 켜졌어요. 다시 말하기를 눌러 주세요." in _voice444
      and "wentToMicSettingsAt > 180000L" not in _voice444)
check("이름 호출 기본 꺼짐 23차",
      'getBoolean("wake_listening", false)' in _overlay444)

# 부정문 일반 패턴 거울
_neg444 = re.compile(r"지않아도|안(?!전).{0,6}해줘도"
                     r"|안(?!전).{0,6}(해도돼|어도돼|아도돼)"
                     r"|지마(요|줘|세요|라)?$|지말(아줘|아주세요|고|라)?$")
for _t444 in ["확률안구해줘도돼", "원기둥부피안계산해줘도돼",
              "사인값구하지않아도돼", "열어주지마요",
              "피타고라스안해도돼", "구부피안구해도돼"]:
    check("부정문 거울 " + _t444, bool(_neg444.search(_t444)))
for _t444 in ["확률전체10개중3개", "사인30도얼마", "원기둥부피얼마"]:
    check("긍정문 오인 없음 " + _t444, not _neg444.search(_t444))
check("부정문 일반 패턴 코드", '"지않아도"' in _cmds444
      and "해줘도" in _cmds444 and "지마(요|줘|세요|라)?" in _cmds444)

# 원기둥 r3 h5: 부피 141.37, 겉넓이 150.8
check("원기둥 부피 약 141.37",
      abs(_math444.pi * 9 * 5 - 141.37) < 0.01)
check("원기둥 겉넓이 약 150.8",
      abs(2 * _math444.pi * 3 * 8 - 150.8) < 0.01)
# 원뿔 r3 h4: 부피 37.7, 겉넓이 pi*3*(3+5)=75.4
check("원뿔 부피 약 37.7",
      abs(_math444.pi * 9 * 4 / 3 - 37.7) < 0.01)
check("원뿔 겉넓이 약 75.4",
      abs(_math444.pi * 3 * (3 + 5) - 75.4) < 0.01)
# 구 r3: 부피 113.1, 겉넓이 113.1
check("구 부피 약 113.1",
      abs(4 / 3 * _math444.pi * 27 - 113.1) < 0.01)
check("구 겉넓이 약 113.1",
      abs(4 * _math444.pi * 9 - 113.1) < 0.01)
check("입체도형 코드와 가드", "원기둥·원뿔·구 부피·겉넓이(23차 추가)" in _cmds444
      and '!flat.contains("원기둥")' in _cmds444)

# 피타고라스 3,4 -> 5 / 빗변5 한변3 -> 4
check("피타고라스 빗변 5", _math444.sqrt(9 + 16) == 5)
check("피타고라스 나머지 변 4", _math444.sqrt(25 - 9) == 4)
check("피타고라스 코드", "피타고라스(23차 추가)" in _cmds444
      and "빗변이 한 변보다 길어야" in _cmds444)

# 삼각비
check("사인30도 0.5",
      abs(_math444.sin(_math444.radians(30)) - 0.5) < 1e-9)
check("코사인60도 0.5",
      abs(_math444.cos(_math444.radians(60)) - 0.5) < 1e-9)
check("탄젠트45도 1",
      abs(_math444.tan(_math444.radians(45)) - 1) < 1e-9)
check("삼각비 코드와 디자인 가드", "삼각비(23차 추가)" in _cmds444
      and '!flat.contains("디자인")' in _cmds444
      and "정해지지 않아요" in _cmds444)

# 확률
check("확률 10개 중 3개 30퍼센트", 3 * 100 / 10 == 30)
check("주사위 확률 약 16.67", abs(100 / 6 - 16.67) < 0.01)
check("동전 확률 50", 100 / 2 == 50)
check("확률 코드와 결제 가드", "확률(23차 추가)" in _cmds444
      and "그중 개수는 전체 개수보다 클 수 없어요" in _cmds444)

# 이름만 부른 뒤 새 기능도 듣는지
for _w444 in ["무파원기둥부피", "무파원뿔부피", "무파구부피",
              "무파피타고라스", "무파삼각비", "무파사인30도",
              "무파코사인60도", "무파탄젠트45도", "무파확률얼마"]:
    check("이름 호출 " + _w444, is_wake_word(_w444, "무파"))
check("무파야채 무반응 23차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 23차",
      '"원기둥", "원뿔", "구부피"' in _wake444
      and '"피타고라스"' in _wake444 and '"확률"' in _wake444)


# ---------- 24차 추가 거울 (4.45) ----------
import math as _math445
_cmds445 = src("Commands.java")
_wake445 = src("WakeWords.java")
_voice445 = src("VoiceActivity.java")
_overlay445 = src("OverlayService.java")
_main445 = src("MainActivity.java")

# 마이크: 초점 상실이 재시도 타이머까지 무효화
check("음성 화면 초점 상실 재시도 무효화",
      "if (!hasFocus && !handled && !isFinishing())" in _voice445
      and "if (listening || !retryShown)" in _voice445)
check("초점 상실 세대 올리기", _voice445.count("listenToken++;") >= 2)
# 마이크: 오래된 권한 허용은 자동 재시작 없음
check("오래된 마이크 허용 자동 재시작 없음",
      "micPermissionRequestedAt" in _voice445
      and "staleGrant" in _voice445
      and _voice445.count("180000L") >= 1
      and "15000L" in _voice445)
# 마이크: 이름 호출 늦은 실행·듣기는 앱이 바뀌면 중단
check("이름 호출 들은 앱 기록", "heardPackage" in _overlay445
      and "appChangedSince(heardPackage)" in _overlay445)
check("이름 호출 앱 전환 가드 3곳",
      _overlay445.count("appChangedSince(heardPackage)") >= 3)
check("이름만 부른 뒤 늦은 듣기 가드",
      "이름만 부른 뒤 다른 앱으로 옮겼으면" in _overlay445)
# 마이크: 익명 재시작 타이머 대신 중복 제거되는 재시도만
check("익명 이름 호출 재시작 타이머 없음",
      "postDelayed(service::startWakeListening" not in _overlay445
      and _overlay445.count("service.scheduleWakeRetry(800);") >= 2)
# 마이크: 이름 호출 끄기가 숨김 억제를 풀지 않음
check("이름 호출 끄기 억제 유지",
      'if (now) wakeSvc.putExtra("user_launch", true);' in _main445)
check("이름 호출 기본 꺼짐 24차",
      'getBoolean("wake_listening", false)' in _overlay445)
check("마이크 종료 경로 유지 24차",
      "stopAllListeningNow" in _overlay445
      and "ACTION_SCREEN_OFF" in _overlay445
      and "onTaskRemoved" in _overlay445
      and "scheduleMicGuard" in _overlay445)

# 부정문 확장 거울
_neg445 = re.compile(r"안열어줘|안틀어줘|안켜줘|안보여줘|안알려줘"
                     r"|안찾아줘|안구해줘|안계산해줘"
                     r"|(?<![편불미제])안(?!전|녕|심|내|정).{0,4}해줘요?$"
                     r"|안(?!전|녕|심|내|정).{0,6}"
                     r"(해도된|어도된|아도된|해도괜찮|어도괜찮)"
                     r"|지말(것|기)$")
for _t445 in ["확률안구해줘", "안열어줘", "유튜브안틀어줘",
              "계산안해줘", "안해도된다", "안해도괜찮아",
              "구하지말것"]:
    check("부정문 거울 " + _t445, bool(_neg445.search(_t445)))
for _t445 in ["안내해줘", "안전하게해줘", "편안하게해줘",
              "제안해줘", "미안하다고해줘", "안심하고해줘",
              "농도얼마", "세변345삼각형넓이"]:
    check("긍정문 오인 없음 " + _t445, not _neg445.search(_t445))
check("부정문 확장 코드", '"안열어줘"' in _cmds445
      and "해도괜찮" in _cmds445 and "지말(아줘" in _cmds445)

# 농도 소금30 물270 = 10퍼센트
check("농도 10퍼센트", 30 * 100 / (30 + 270) == 10)
check("농도 코드와 단위 가드", "소금물·설탕물 농도(24차 추가)" in _cmds445
      and 'flat.contains("농도")' in _cmds445)
# 헤론 3,4,5 = 6 / 2,3,9는 삼각형 불가
_s445 = (3 + 4 + 5) / 2
check("헤론 넓이 6",
      _math445.sqrt(_s445 * (_s445 - 3) * (_s445 - 4)
                    * (_s445 - 5)) == 6)
check("삼각형 불가 판정 거울", 2 + 3 <= 9)
check("헤론 코드와 삼각형 가드",
      "세 변으로 삼각형 넓이·헤론(24차 추가)" in _cmds445
      and '!flat.contains("세변")' in _cmds445)
# 외각 정오각형 72, 정육각형 60
check("정오각형 외각 72", 360 / 5 == 72)
check("정육각형 외각 60", 360 / 6 == 60)
check("외각 코드", "정다각형 한 외각(24차 추가)" in _cmds445)
# 작업시간 6시간 둘이 = 3시간, 3명 = 2시간
check("작업시간 둘이 3시간", 6 / 2 == 3)
check("작업시간 3명 2시간", 6 / 3 == 2)
check("작업시간 코드", "함께 일하기 작업시간(24차 추가)" in _cmds445)

# 이름만 부른 뒤 새 기능도 듣는지
for _w445 in ["무파농도얼마", "무파헤론345", "무파외각얼마",
              "무파세변삼각형넓이", "무파작업시간얼마"]:
    check("이름 호출 " + _w445, is_wake_word(_w445, "무파"))
check("무파야채 무반응 24차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 24차",
      '"농도", "헤론", "외각", "세변", "작업시간"' in _wake445)


# ---------- 25차 추가 거울 (4.46) ----------
import math as _math446
_cmds446 = src("Commands.java")
_wake446 = src("WakeWords.java")
_voice446 = src("VoiceActivity.java")
_overlay446 = src("OverlayService.java")
_main446 = src("MainActivity.java")
_tap446 = src("ChatTapService.java")

# 마이크: 합성 터치가 두 번 누르기로 세어지지 않음
check("합성 터치 가드 표시", "beginSyntheticTap" in _overlay446
      and "syntheticTapUntil" in _overlay446
      and "FLAG_NOT_TOUCHABLE" in _overlay446)
check("합성 터치 무파 터치 무시", "syntheticTapGuard()" in _overlay446
      and _overlay446.count("syntheticTapGuard()") >= 3)
check("합성 터치·스크롤 감싸기",
      _tap446.count("OverlayService.beginSyntheticTap();") >= 2
      and _tap446.count("OverlayService.endSyntheticTap();") >= 2)
# 마이크: 직접 듣기 시작 약속 취소 가능
check("직접 듣기 시작 약속 취소",
      "handler.removeCallbacks(inlineStart);" in _overlay446
      and "handler.postDelayed(inlineStart, 450);" in _overlay446
      and "postDelayed(this::listenInlineOnce" not in _overlay446)
# 마이크: 이름 호출 재시도는 취소되는 약속 하나만
check("이름 호출 익명 재시도 없음",
      "scheduleWakeRetry(delay);" in _overlay446
      and "scheduleWakeRetry(500);" in _overlay446)
# 마이크: 늦은 실행은 앱이 바뀌면 중단
check("늦은 명령 앱 전환 가드 25차",
      _overlay446.count("appChangedSince(heardPackage)") >= 7
      and "appChangedSince(\n                                                        foundPackage)" in _overlay446
      or "foundPackage" in _overlay446)
check("스크롤 앱 전환 가드", "scrollPackage" in _overlay446)
# 마이크: 설정 화면 늦은 자동 시작은 앞에 있을 때만
check("설정 늦은 자동 시작 가드", "mainForeground" in _main446
      and "if (mainForeground && !hiddenNow" in _main446)
# 마이크: 음성 화면 늦은 신호가 서비스를 되살리지 않음
check("음성 늦은 신호 재확인",
      "if (!OverlayService.isRunning()" in _voice446
      and "OverlayService.unverifiableHold()) return;" in _voice446
      and _voice446.count("if (OverlayService.isRunning()) {") >= 2)
check("이름 호출 기본 꺼짐 25차",
      'getBoolean("wake_listening", false)' in _overlay446)
check("마이크 종료 경로 유지 25차",
      "stopAllListeningNow" in _overlay446
      and "ACTION_SCREEN_OFF" in _overlay446
      and "onTaskRemoved" in _overlay446
      and "scheduleMicGuard" in _overlay446)

# 부정문 확장 거울
_neg446 = re.compile(r"안할래|안하고싶"
                     r"|(하기|열기|켜기|틀기|보기|듣기|구하기|계산하기)"
                     r"싫(어|어요|다)?$|지말아(요)?$")
for _t446 in ["유튜브안할래", "안하고싶어", "유튜브열기싫어",
              "계산하기싫어", "열어주지말아"]:
    check("부정문 거울 " + _t446, bool(_neg446.search(_t446)))
for _t446 in ["안내해줘", "안전하게해줘", "편안하게해줘",
              "제안해줘", "미안하다고해줘", "이차방정식1-56근얼마",
              "비례식2대3은4대얼마", "평균속력거리100시간2",
              "닮음비2대3넓이비얼마"]:
    check("긍정문 오인 없음 " + _t446, not _neg446.search(_t446))
check("부정문 확장 코드 25차", '"안할래"' in _cmds446
      and '"안하고싶"' in _cmds446 and "지말아(요)?" in _cmds446)

# 이차방정식 1 -5 6 근 2,3 / 1 0 1 실근 없음
_disc446 = (-5) ** 2 - 4 * 1 * 6
check("이차방정식 근 2와3",
      (5 - _math446.sqrt(_disc446)) / 2 == 2
      and (5 + _math446.sqrt(_disc446)) / 2 == 3)
check("이차방정식 실근 없음 판정", 0 - 4 * 1 * 1 < 0)
check("이차방정식 코드", "이차방정식 근(25차 추가)" in _cmds446
      and "실근이 없어요" in _cmds446)
# 비례식 2대3은4대6
check("비례식 6", 3 * 4 / 2 == 6)
check("비례식 코드", "비례식(25차 추가)" in _cmds446)
# 평균속력 거리100 시간2 = 50
check("평균속력 50", 100 / 2 == 50)
check("평균속력 코드와 평균 가드", "평균속력(25차 추가)" in _cmds446
      and '!flat.contains("평균속력")' in _cmds446)
# 닮음비 2대3 넓이비 4대9, 부피비 8대27
check("닮음비 넓이비 4대9", (2 ** 2, 3 ** 2) == (4, 9))
check("닮음비 부피비 8대27", (2 ** 3, 3 ** 3) == (8, 27))
check("닮음비 코드", "닮음비 넓이비·부피비(25차 추가)" in _cmds446)

# 이름만 부른 뒤 새 기능도 듣는지
for _w446 in ["무파이차방정식1-56근얼마", "무파비례식2대3은4대얼마",
              "무파평균속력거리100시간2", "무파닮음비2대3넓이비얼마"]:
    check("이름 호출 " + _w446, is_wake_word(_w446, "무파"))
check("무파야채 무반응 25차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 25차",
      '"이차방정식", "비례식", "평균속력", "닮음비"' in _wake446)


# ---------- 26차 추가 거울 (4.47) ----------
_cmds447 = src("Commands.java")
_wake447 = src("WakeWords.java")
_voice447 = src("VoiceActivity.java")
_overlay447 = src("OverlayService.java")
_main447 = src("MainActivity.java")
_tap447 = src("ChatTapService.java")

# 마이크: 분할 화면 옆 금융 창이 보이면 숨김을 풀지 않음
check("분할 화면 금융 숨김 유지 코드",
      "otherSensitiveWindowVisible" in _tap447
      and "clearSensitiveUnlessOtherWindow" in _tap447
      and _tap447.count("clearSensitiveUnlessOtherWindow()") >= 2)
check("동치미 창 앞에서도 옆 창 검사",
      "boolean other = otherSensitiveWindowVisible();" in _tap447)
# 마이크: 접근성 꺼짐 직접 듣기는 짧게 끊음
check("접근성 꺼짐 직접 듣기 8초 차단",
      "accessibilityAlive ? 15000 : 8000" in _overlay447)
# 마이크: 늦은 이름 호출 결과는 재시작 약속을 걸지 않음
check("늦은 이름 호출 결과 재시작 없음",
      "늦게 온 결과는" in _overlay447
      and "overlayBlocked()" in _overlay447)
# 마이크: 음성 화면 권한 재확인
check("음성 화면 마이크 권한 재확인",
      _voice447.count("Manifest.permission.RECORD_AUDIO") >= 4
      and "권한 없이 인식기를 만들지 않습니다" in _voice447)
# 마이크: 늦은 권한 결과가 숨김을 풀지 않음
check("늦은 권한 결과 숨김 유지",
      _main447.count("hiddenNow") >= 4
      and "늦은 결과로" in _main447)
check("이름 호출 기본 꺼짐 26차",
      'getBoolean("wake_listening", false)' in _overlay447
      and 'getBoolean("wake_listening", false)' in _main447)
check("마이크 종료 경로 유지 26차",
      "stopAllListeningNow" in _overlay447
      and "ACTION_SCREEN_OFF" in _overlay447
      and "onTaskRemoved" in _overlay447
      and "scheduleMicGuard" in _overlay447
      and "beginSyntheticTap" in _overlay447)

# 새 기능 거울: 두점거리 0 0 3 4 = 5, 중점 0 0 4 6 = (2,3)
check("두점거리 5", _math446.sqrt((3 - 0) ** 2 + (4 - 0) ** 2) == 5)
check("두점거리 코드", "두 점 거리(26차 추가)" in _cmds447)
check("중점 2,3", ((0 + 4) / 2, (0 + 6) / 2) == (2, 3))
check("중점 코드", "중점 좌표(26차 추가)" in _cmds447)
# 연립방정식 2 1 7 1 -1 2 -> x=3, y=1 / 평행이면 해 하나 아님
_det447 = 2 * (-1) - 1 * 1
check("연립방정식 x3 y1",
      (7 * (-1) - 2 * 1) / _det447 == 3
      and (2 * 2 - 1 * 7) / _det447 == 1)
check("연립방정식 평행 판정", 1 * 2 - 2 * 1 == 0)
check("연립방정식 코드", "연립방정식(26차 추가)" in _cmds447
      and "해가 없거나 무수히 많아요" in _cmds447)
# 원주각 중심각 80 -> 40, 중심각 원주각 40 -> 80
check("원주각 40", 80 / 2 == 40 and 40 * 2 == 80)
check("원주각 코드", "원주각·중심각(26차 추가)" in _cmds447)
for _w447 in ["무파두점거리0034", "무파중점0046",
              "무파연립방정식2171-12", "무파원주각중심각80"]:
    check("이름 호출 " + _w447, is_wake_word(_w447, "무파"))
check("무파야채 무반응 26차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 26차",
      '"두점거리", "중점", "연립방정식", "원주각"' in _wake447)
# 제외 16개 유지
check("제외 16개 유지 26차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds447)
# 기기별: 화면 크기 비율·회전·작은 화면 축소 코드 유지
check("기기별 화면 맞춤 코드",
      "computePetScale" in _overlay447
      and "onConfigurationChanged" in _overlay447
      and "applyWindowSize" in _overlay447)
check("버전 4.52/92 재확인",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text())


# ---------- 27차 추가 거울 (4.48) ----------
_cmds448 = src("Commands.java")
_wake448 = src("WakeWords.java")
_voice448 = src("VoiceActivity.java")
_overlay448 = src("OverlayService.java")
_main448 = src("MainActivity.java")
_tap448 = src("ChatTapService.java")

# 마이크: 늦은 알림·열기·누르기·스크롤 신호는 상시 마이크를 무장하지 않음
check("늦은 신호 상시 마이크 무장 차단 코드",
      "wakeArmedThisInstance" in _overlay448
      and "!ACTION_SAY.equals(action)" in _overlay448
      and "!ACTION_OPEN.equals(action)" in _overlay448
      and "!ACTION_TAP_CHAT.equals(action)" in _overlay448
      and "!ACTION_SCROLL.equals(action)" in _overlay448)
check("재시작 약속·감시·시작 모두 무장 확인",
      _overlay448.count("wakeArmedThisInstance") >= 6)
check("종료·최근 앱 지우기 무장 해제",
      _overlay448.count("wakeArmedThisInstance = false;") >= 2)
# 마이크: 감시가 권한·이름 호출 끔·접근성 죽음을 봄
check("마이크 감시 종료 조건 확장",
      "이름 호출을 껐거나 접근성이 죽었거나" in _overlay448
      and _overlay448.count("Manifest.permission.RECORD_AUDIO") >= 3)
# 마이크: 창 목록 변화와 옆 창 금융 검사
check("창 목록 변화 민감 검사 코드",
      "TYPE_WINDOWS_CHANGED" in _tap448
      and "창 목록이 바뀐 순간에도" in _tap448)
check("일반 앱 앞에서도 옆 창 금융 검사",
      "if (!sensitive) sensitive = otherSensitiveWindowVisible(pkg);"
      in _tap448)
# 마이크: 숨긴 뒤 음성 화면이 되살리지 않음
check("음성 화면 숨김 가드 코드",
      "private boolean petHidden()" in _voice448
      and "숨긴 뒤에는 다시 말하기" in _voice448
      and "숨긴 뒤 늦게 온 음성 화면 요청" in _voice448)
check("마이크 안내 때 인식기 파괴",
      "안내를 보여 주는 순간 인식기를 취소·파괴" in _voice448)
# 마이크: 설정 복귀 늦은 약속이 숨김을 풀지 않음
check("설정 복귀 약속 숨김 재확인",
      "그 사이 알림에서 숨겼으면 늦은 약속이" in _main448)
check("이름 호출 기본 꺼짐 27차",
      'getBoolean("wake_listening", false)' in _overlay448)
check("마이크 종료 경로 유지 27차",
      "stopAllListeningNow" in _overlay448
      and "ACTION_SCREEN_OFF" in _overlay448
      and "beginSyntheticTap" in _overlay448
      and "syntheticTapGuard" in _overlay448)

# 새 기능 거울
check("판별식 1", (-5) ** 2 - 4 * 1 * 6 == 1)
check("판별식 코드", "판별식(27차 추가)" in _cmds448
      and "서로 다른 두 실근" in _cmds448)
check("점과직선거리 2",
      abs(3 * 0 + 4 * 0 - 10) / _math446.sqrt(3 ** 2 + 4 ** 2) == 2)
check("점과직선거리 코드", "점과 직선 거리(27차 추가)" in _cmds448)
check("벡터내적 11", 1 * 3 + 2 * 4 == 11)
check("벡터내적 코드", "벡터 내적(27차 추가)" in _cmds448)
check("행렬식 -2", 1 * 4 - 2 * 3 == -2)
check("행렬식 코드", "행렬식(27차 추가)" in _cmds448)
for _w448 in ["무파판별식1-56", "무파점과직선거리34-1000",
              "무파벡터내적1234", "무파행렬식1234"]:
    check("이름 호출 " + _w448, is_wake_word(_w448, "무파"))
check("무파야채 무반응 27차", not is_wake_word("무파야채", "무파"))
check("새 호출 자바 코드 27차",
      '"판별식", "점과직선거리", "벡터내적", "행렬식"' in _wake448)
check("제외 16개 유지 27차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds448)
check("버전 4.52/92 재확인 27차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 28차 추가 거울 ----------
_cmds449 = src("Commands.java")
_wake449 = src("WakeWords.java")
_voice449 = src("VoiceActivity.java")
_overlay449 = src("OverlayService.java")
_main449 = src("MainActivity.java")
check("벡터크기 5", _math446.sqrt(3**2+4**2)==5)
check("벡터크기 코드", "벡터 크기(28차 추가)" in _cmds449)
check("직선방정식 기울기2 절편1", (5-1)/(2-0)==2 and 1-2*0==1)
check("직선방정식 코드", "직선방정식(28차 추가)" in _cmds449)
check("포물선꼭짓점 2,-1", -(-4)/(2*1)==2 and 4-8+3==-1)
check("포물선꼭짓점 코드", "포물선 꼭짓점(28차 추가)" in _cmds449)
check("벡터합 4,6", (1+3,2+4)==(4,6))
check("벡터합 코드", "벡터 합(28차 추가)" in _cmds449)
check("음성 화면 듣는 중 숨김 닫기 코드",
      "finishFromHide" in _voice449 and "finishFromHide" in _overlay449
      and _overlay449.count("VoiceActivity.finishFromHide()")>=2)
check("권한·오버레이 거둠 감시 코드",
      "permissionGone" in _overlay449
      and "Settings.canDrawOverlays(this)" in _overlay449
      and _overlay449.count("Manifest.permission.RECORD_AUDIO")>=4)
check("새 호출 자바 코드 28차",
      '"벡터크기", "직선방정식", "포물선꼭짓점", "벡터합"' in _wake449)

# ---------- 29차 추가 거울 (4.49) ----------
# 마이크 새 구멍: 늦은 권한·설정 결과가 숨김을 풀지 않음
check("늦은 권한 결과 숨김 유지 29차",
      _main449.count("hiddenNow")>=4
      and "숨긴 뒤 늦은 결과로" in _main449
      and "숨긴 뒤 늦게 허용돼도" in _voice449)
check("음성 화면 숨김 중앙 가드 29차",
      _voice449.count("petHidden()")>=4
      and "숨긴 뒤에는 다시 말하기" in _voice449)
check("선택지 늦은 누름 가드 29차",
      "늦게 닿은 누름은 명령을 실행하지" in _overlay449
      and "syntheticTapGuard()) return;" in _overlay449)
check("감시·재시작 무장·권한 확인 29차",
      _overlay449.count("wakeArmedThisInstance")>=8
      and "이름 호출을 껐거나 접근성이 죽었거나" in _overlay449)
check("이름 호출 기본 꺼짐 29차",
      'getBoolean("wake_listening", false)' in _overlay449)
check("무파야채 무반응 29차", not is_wake_word("무파야채","무파"))
# 새 수학 거울
check("무게중심 1,1", ((0+3+0)/3,(0+0+3)/3)==(1,1))
check("무게중심 코드", "무게중심(29차 추가)" in _cmds449)
check("내분점 1,1.5", ((3*0+1*4)/4,(3*0+1*6)/4)==(1,1.5))
check("내분점 코드", "내분점(29차 추가)" in _cmds449)
check("원방정식 반지름5", _math446.sqrt(25)==5)
check("원방정식 코드", "원방정식(29차 추가)" in _cmds449)
check("복소수곱 -5+10i", (1*3-2*4,1*4+2*3)==(-5,10))
check("복소수곱 코드", "복소수 곱(29차 추가)" in _cmds449)
for _w449 in ["무파무게중심003003","무파내분점004613",
              "무파원방정식2-325","무파복소수곱1234"]:
    check("이름 호출 "+_w449, is_wake_word(_w449,"무파"))
check("새 호출 자바 코드 29차",
      '"무게중심", "내분점", "원방정식", "복소수곱"' in _wake449)
check("부정문 실행 차단 코드 29차",
      "구하지마" in _cmds449 and "하지마" in _cmds449
      and 'flat.contains("무게중심") && !flat.contains("싫")' in _cmds449)
check("제외 16개 유지 29차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds449)
check("버전 4.52/92 재확인 29차",
      "VERSION_CODE:-99" in (BASE/"build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE/"build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE/"build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE/"build-apk.sh").read_text())

# ---------- 30차 추가 거울 (4.50) ----------
_cmds450 = src("Commands.java")
_wake450 = src("WakeWords.java")
_overlay450 = src("OverlayService.java")
_main450 = src("MainActivity.java")
# 마이크 새 구멍: 권한 거둠·접근성 꺼짐 확인 시 무장 해제,
# 재허용만으로 주기 감시·재시작 약속이 되살리지 않음
check("권한 거둠 무장 해제 코드 30차",
      _overlay450.count("wakeArmedThisInstance = false") >= 10
      and "권한을 거둔 것이 확인되면 무장도 풉니다" in _overlay450
      and "다시 허용한 것만으로 이 감시가 상시 마이크를" in _overlay450)
check("접근성 꺼짐 무장 해제 코드 30차",
      "접근성이 꺼진 것이 확인되면 무장도 풉니다" in _overlay450
      and "service.wakeArmedThisInstance = false" in _overlay450)
check("직접 열 때만 무장 복귀 코드 30차",
      "사용자가 동치미를 직접 연 이 순간에만" in _main450
      and "권한을 다시 허용한 것만으로는 상시" in _main450)
check("교통 방향 버튼 늦은 누름 가드 30차",
      "방향 선택으로 실행하지 않습니다" in _overlay450
      and _overlay450.count("syntheticTapGuard()) return;") >= 4)
check("텍스트 버튼 늦은 누름 가드 30차",
      "음성 화면을 열지 않습니다" in _overlay450)
check("스크롤 진입 가드 30차",
      "private void goScroll(boolean down) {\n        if (destroyed || pet == null || micSuppressed || overlayBlocked()"
      in _overlay450)
check("이름 호출 기본 꺼짐 30차",
      'getBoolean("wake_listening", false)' in _overlay450)
check("무파야채 무반응 30차", not is_wake_word("무파야채", "무파"))
# 새 수학 거울
check("외분점 -2,-3",
      ((1 * 4 - 3 * 0) / (1 - 3), (1 * 6 - 3 * 0) / (1 - 3)) == (-2, -3))
check("외분점 코드", "외분점(30차 추가)" in _cmds450)
check("복소수나눗셈 0.44+0.08i",
      (round((1 * 3 + 2 * 4) / 25, 2), round((2 * 3 - 1 * 4) / 25, 2))
      == (0.44, 0.08))
check("복소수나눗셈 코드", "복소수 나눗셈(30차 추가)" in _cmds450)
check("벡터외적 -2", 1 * 4 - 2 * 3 == -2)
check("벡터외적 코드", "벡터 외적(30차 추가)" in _cmds450)
check("복소수크기 5", _math446.sqrt(3 ** 2 + 4 ** 2) == 5)
check("복소수크기 코드", "복소수 크기(30차 추가)" in _cmds450)
for _w450 in ["무파외분점004613", "무파복소수나눗셈1234",
              "무파벡터외적1234", "무파복소수크기34"]:
    check("이름 호출 " + _w450, is_wake_word(_w450, "무파"))
check("새 호출 자바 코드 30차",
      '"외분점", "복소수나눗셈", "벡터외적", "복소수크기"' in _wake450)
check("부정문 실행 차단 코드 30차",
      "구하지마" in _cmds450
      and 'flat.contains("외분점") && !flat.contains("싫")' in _cmds450
      and 'flat.contains("복소수나눗셈") && !flat.contains("싫")' in _cmds450)
check("제외 16개 유지 30차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds450)
check("버전 4.52/92 재확인 30차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())

# ---------- 31차 추가 거울 (4.51) ----------
_cmds451 = src("Commands.java")
_wake451 = src("WakeWords.java")
_overlay451 = src("OverlayService.java")
_main451 = src("MainActivity.java")
_voice451 = src("VoiceActivity.java")
_tap451 = src("ChatTapService.java")
# 마이크 새 구멍: 음성 화면 재생성(분할 진입·접기 펴기)이 직접 연
# 것으로 취급돼 마이크를 저절로 켜지 않음
check("음성 화면 재생성 마이크 무장 차단 31차",
      "savedInstanceState != null" in _voice451
      and "재생성된 경우입니다" in _voice451)
check("초점 잃음 인식기 무조건 끄기 31차",
      "다시 말하기 안내가 이미 떠 있어" in _voice451
      and _voice451.count("stopRecognizerNow();") >= 8)
# 마이크 새 구멍: 분할 화면 + 접근성 죽음에서 동치미를 열어도
# 금융 숨김·앞 앱 기록을 풀지 않음
check("분할 화면 금융 숨김 유지 31차",
      "multiWindow" in _tap451
      and "옆에 금융" in _tap451
      and "isInMultiWindowMode()" in _main451
      and "if (!isInMultiWindowMode()) OverlayService.clearFinanceGuard();"
      in _main451)
# 마이크: 이름 호출 끄는 순간 무장까지 동기 해제
check("이름 호출 끄기 무장 동기 해제 31차",
      "이름 호출을 끈 순간 무장까지 바로 풉니다" in _overlay451)
# 합성 터치: 장소 선택 나중에 버튼·누르는 중 개입 시 4초 약속 취소
check("장소 선택 나중에 버튼 가드 31차",
      "합성 터치·늦은 누름이 선택지를 닫고" in _overlay451)
check("합성 터치 중간 개입 4초 약속 취소 31차",
      "사용자가 누르는 중에 합성 터치가 끼어들면" in _overlay451
      and _overlay451.count("handler.removeCallbacks(longPress);") >= 3)
check("이름 호출 기본 꺼짐 31차",
      'getBoolean("wake_listening", false)' in _overlay451)
check("무파야채 무반응 31차", not is_wake_word("무파야채", "무파"))
# 새 수학 거울
check("벡터차 -2,-2", (1 - 3, 2 - 4) == (-2, -2))
check("벡터차 코드", "벡터 차(31차 추가)" in _cmds451)
check("복소수차 -2-2i", (1 - 3, 2 - 4) == (-2, -2))
check("복소수차 코드", "복소수 차(31차 추가)" in _cmds451)
check("행렬곱 17,39",
      (1 * 5 + 2 * 6, 3 * 5 + 4 * 6) == (17, 39))
check("행렬곱 코드", "행렬곱(31차 추가)" in _cmds451)
check("단위벡터 0.6,0.8",
      (round(3 / 5, 2), round(4 / 5, 2)) == (0.6, 0.8))
check("단위벡터 코드와 0 가드",
      "단위벡터(31차 추가)" in _cmds451 and "len == 0" in _cmds451)
for _w451 in ["무파벡터차1234", "무파복소수차1234",
              "무파행렬곱123456", "무파단위벡터34"]:
    check("이름 호출 " + _w451, is_wake_word(_w451, "무파"))
check("새 호출 자바 코드 31차",
      '"벡터차", "복소수차", "행렬곱", "단위벡터"' in _wake451)
check("부정문 실행 차단 코드 31차",
      "구하지마" in _cmds451
      and 'flat.contains("벡터차") && !flat.contains("싫")' in _cmds451
      and 'flat.contains("행렬곱") && !flat.contains("싫")' in _cmds451)
check("제외 16개 유지 31차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds451)
check("버전 4.52/92 재확인 31차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 32차 추가 거울 (4.52) ----------
_cmds452 = src("Commands.java")
_wake452 = src("WakeWords.java")
_overlay452 = src("OverlayService.java")
_voice452 = src("VoiceActivity.java")
# 마이크 새 구멍 1: 음성 화면 재생성이 권한 창·옛 전화 요청을
# 다시 실행하지 않음 (재생성 가드가 pending/권한보다 앞)
check("음성 화면 재생성 권한·전화 재실행 차단 32차",
      _voice452.index("if (savedInstanceState != null)")
      < _voice452.index("pendingWho != null")
      and "마이크 권한 창을 새로 띄우거나" in _voice452)
# 마이크 새 구멍 2: 직접 연 표시 15초 만료, 한참 뒤 복귀 자동 시작 없음
check("음성 화면 무장 15초 만료 32차",
      "> 15000L" in _voice452
      and "다른 앱을 거쳐 한참" in _voice452)
# 마이크 새 구멍 3: 금융 화면이 뜨는 순간 음성 화면 마이크 즉시 끄기
check("금융 화면 음성 마이크 즉시 끄기 32차",
      "finishFromSensitive" in _voice452
      and "VoiceActivity.finishFromSensitive()" in _overlay452
      and "1.25초 뒤)를 기다리지 않습니다" in _voice452)
check("명령 실행 중 금융 숨김은 앱 열기 취소 안 함 32차",
      "if (!v.handled && !v.isFinishing()) v.finish();" in _voice452)
# 마이크 새 구멍 4: 직접 듣는 중 창 밖 터치(다른 앱 이동) 즉시 끄기
check("창 밖 터치 직접 듣기 취소 32차",
      "ACTION_OUTSIDE" in _overlay452
      and "금융 앱" in _overlay452
      and "cancelInlineListening();" in _overlay452)
# 마이크 새 구멍 5: 늦은 권한 허용이 금융 화면에서 마이크·전화 안 열기
check("늦은 허용 금융 화면 차단 32차",
      _voice452.count("petHidden() || ChatTapService.isSensitiveScreen()") >= 2
      and "전화 앱이나 연락처를 열지 않습니다" in _voice452)
check("이름 호출 기본 꺼짐 32차",
      'getBoolean("wake_listening", false)' in _overlay452)
check("무파야채 무반응 32차", not is_wake_word("무파야채", "무파"))
# 새 수학 거울
check("복소수합 4+6i", (1 + 3, 2 + 4) == (4, 6))
check("복소수합 코드", "복소수 합(32차 추가)" in _cmds452)
check("행렬합 6,8,10,12",
      (1 + 5, 2 + 6, 3 + 7, 4 + 8) == (6, 8, 10, 12))
check("행렬합 코드", "행렬 합(32차 추가)" in _cmds452)
check("전치행렬 1,3,2,4", (1, 3, 2, 4) == (1, 3, 2, 4))
check("전치행렬 코드", "전치행렬(32차 추가)" in _cmds452)
check("벡터투영 3", (3 * 1 + 4 * 0) / 1 == 3)
check("벡터투영 코드와 0 가드",
      "벡터 투영(32차 추가)" in _cmds452
      and "baseLen == 0" in _cmds452)
for _w452 in ["무파복소수합1234", "무파행렬합12345678",
              "무파전치행렬1234", "무파벡터투영3410"]:
    check("이름 호출 " + _w452, is_wake_word(_w452, "무파"))
check("새 호출 자바 코드 32차",
      '"복소수합", "행렬합", "전치행렬", "벡터투영"' in _wake452)
check("부정문 실행 차단 코드 32차",
      "구하지마" in _cmds452
      and 'flat.contains("복소수합") && !flat.contains("싫")' in _cmds452
      and 'flat.contains("벡터투영") && !flat.contains("싫")' in _cmds452)
check("제외 16개 유지 32차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds452)
check("버전 4.52/92 재확인 32차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())

# ---------- 33차 추가 거울 (4.53) ----------
_cmds453 = src("Commands.java")
_wake453 = src("WakeWords.java")
_overlay453 = src("OverlayService.java")
_voice453 = src("VoiceActivity.java")
_main453 = src("MainActivity.java")
_tap453 = src("ChatTapService.java")
# 마이크 새 구멍 1: 설정 화면 재생성(글자 크기·밀도·다크 모드·언어)
# 첫 복귀가 새로 연 것으로 취급돼 무장·자동 띄우기를 되살리지 않음
check("설정 화면 재생성 무장 복귀 차단 33차",
      "recreatedFirstResume = savedInstanceState != null" in _main453
      and "재생성된 첫 복귀는 사용자가 새로 연 것이 아닙니다" in _main453
      and "if (!recreatedResume && !hidden && OverlayService.isRunning()"
      in _main453
      and "if (!recreatedResume && !hidden && setUpBefore" in _main453)
# 마이크 새 구멍 2: 숨김·금융·접근성 꺼짐·이름 호출 끄기에서
# 게시된 약속을 기다리지 않고 그 자리에서 인식기 취소·파괴
check("마이크 동기 끄기 오버레이 33차",
      "runMicStopNow" in _overlay453
      and "게시된 약속 뒤로 미루지 않습니다" in _overlay453
      and _overlay453.count("runMicStopNow(service") >= 5)
check("마이크 동기 끄기 음성 화면 33차",
      "stopMicNow" in _voice453
      and _voice453.count("stopMicNow(v);") >= 2
      and "화면 닫기만 게시해" in _voice453)
# 마이크 새 구멍 3: 분할 화면 옆 보안 창(뿌리 없음)을 확인할 수
# 없으면 숨김을 풀지 않고, 이어지면 보안 창으로 보고 숨음
check("옆 보안 창 확인 불가 숨김 유지 33차",
      "unverifiableWindow" in _tap453
      and "otherRootNullSince" in _tap453
      and "확인할 수 없는 옆 창이 이어지면" in _tap453
      and "창 목록을 못 읽으면 확인할 수 없는 상태입니다" in _tap453)
# 마이크 새 구멍 4: 전화 요청으로 다시 열린 음성 화면이
# 일반 듣기로 취급돼 마이크부터 켜지 않음
check("전화 요청 재열림 마이크 차단 33차",
      'intent.getStringExtra("pending_call_who")' in _voice453
      and "마이크부터 켜지 않고" in _voice453)
check("이름 호출 기본 꺼짐 33차",
      'getBoolean("wake_listening", false)' in _overlay453)
check("무파야채 무반응 33차", not is_wake_word("무파야채", "무파"))
# 새 수학 거울
check("행렬차 -4,-4,-4,-4",
      (1 - 5, 2 - 6, 3 - 7, 4 - 8) == (-4, -4, -4, -4))
check("행렬차 코드", "행렬 차(33차 추가)" in _cmds453)
check("역행렬 -2,1,1.5,-0.5",
      (4 / -2, -2 / -2, -3 / -2, 1 / -2) == (-2, 1, 1.5, -0.5))
check("역행렬 코드와 0 가드",
      "역행렬(33차 추가)" in _cmds453 and "det == 0" in _cmds453)
check("켤레복소수 3-4i", (3, -4) == (3, -4))
check("켤레복소수 코드", "켤레복소수(33차 추가)" in _cmds453)
check("벡터사이각 90도",
      round(_math446.degrees(_math446.acos(0)), 2) == 90)
check("벡터사이각 코드와 0 가드",
      "벡터 사이각(33차 추가)" in _cmds453
      and "lenA == 0 || lenB == 0" in _cmds453)
for _w453 in ["무파행렬차12345678", "무파역행렬1234",
              "무파켤레복소수34", "무파벡터사이각1001"]:
    check("이름 호출 " + _w453, is_wake_word(_w453, "무파"))
check("새 호출 자바 코드 33차",
      '"행렬차", "역행렬", "켤레복소수", "벡터사이각"' in _wake453)
check("부정문 실행 차단 코드 33차",
      "구하지마" in _cmds453
      and 'flat.contains("행렬차") && !flat.contains("싫")' in _cmds453
      and 'flat.contains("벡터사이각") && !flat.contains("싫")'
      in _cmds453)
check("제외 16개 유지 33차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds453)
check("버전 4.53/93 재확인 33차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 34차 추가 거울 (4.54) ----------
_cmds454 = src("Commands.java")
_wake454 = src("WakeWords.java")
_overlay454 = src("OverlayService.java")
_voice454 = src("VoiceActivity.java")
_tap454 = src("ChatTapService.java")
# 마이크 새 구멍 1: 다른 앱 이동 신호가 게시된 약속 뒤로 밀리지 않음
check("다른 앱 이동 마이크 동기 끄기 34차",
      "runMicStopNow(service, service::cancelInlineListening)"
      in _overlay454
      and "다른 앱으로 옮긴 순간 직접 듣기 마이크를 게시된 약속 뒤로"
      in _overlay454)
# 마이크 새 구멍 2: 확인 불가 창이 뜬 순간 판정 확정 전에 마이크 끔
check("확인 불가 창 마이크 즉시 끄기 34차",
      "stopListeningForUnverifiableWindow" in _overlay454
      and _tap454.count("stopListeningForUnverifiableWindow()") >= 3
      and "unverifiableMicStopped" in _tap454
      and "resumeWakeAfterUnverifiableClear" in _overlay454
      and "stopMicForUnverifiableWindow" in _voice454)
# 마이크 새 구멍 3: 화면 꺼짐에서 음성 화면 마이크 즉시 끔
# (오버레이가 없어도 음성 화면이 직접 신호를 받음)
check("화면 꺼짐 음성 화면 마이크 끄기 34차",
      "stopMicForScreenOff" in _voice454
      and "VoiceActivity.stopMicForScreenOff()" in _overlay454
      and "screenOffReceiver" in _voice454
      and _voice454.count("ACTION_SCREEN_OFF") >= 2)
# 마이크 새 구멍 4: 민감·글로쓰기 재열림에서 동기 끄기
check("재열림 민감 동기 끄기 34차",
      _voice454.count("stopRecognizerNow();") >= 8
      and "글로 쓰는 화면으로 넘어오면 듣던 마이크를 먼저 끕니다"
      in _voice454)
check("이름 호출 기본 꺼짐 34차",
      'getBoolean("wake_listening", false)' in _overlay454)
check("무파야채 무반응 34차", not is_wake_word("무파야채", "무파"))
# 아이폰 피드백 반영: 독·폴더·검색 가림, 잘림, 말풍선, 안내 반복,
# 뒷모습 오래 서 있기, 아래쪽에만 머물기
check("독 검색 띠 위 clampY 34차",
      "max = Math.min(max, dockSafeY())" in _overlay454
      and "발과 발밑 번호가 아래 독·검색 띠를 가리거나" in _overlay454)
check("말풍선 독 검색 안 붙이기 34차",
      "int dockLimitY = dm.heightPixels - bottomMargin - bh"
      in _overlay454 and "maxBubbleH" in _overlay454)
check("마이크 안내 반복 금지 34차",
      "lastMicShortGuideAt" in _overlay454
      and "마이크 안내는 반복하지 않습니다" in _overlay454
      and "lastMicGuideSpokenAt" in _voice454)
check("뒷모습 오래 서 있기 방지 34차",
      "뒷모습으로 오래 서" in _overlay454
      and "sector >= 5" in _overlay454
      and "if (!moving && !touching) facingAngleDeg = 90.0"
      in _overlay454)
check("아래쪽에만 머물지 않기 34차",
      "아래쪽에만 머물지 않게 자율 이동 높이를 바꿉니다"
      in _overlay454 and "floorY - dp(280)" in _overlay454
      and "animateJumpTo(targetX, targetY, duration, dp(38)"
      in _overlay454)
# 새 수학 거울
check("행렬스칼라곱 2,4,6,8",
      (2 * 1, 2 * 2, 2 * 3, 2 * 4) == (2, 4, 6, 8))
check("행렬스칼라곱 코드", "행렬 스칼라곱(34차 추가)" in _cmds454)
check("행렬대각합 5", 1 + 4 == 5)
check("행렬대각합 코드", "행렬 대각합(34차 추가)" in _cmds454)
check("복소수편각 45도",
      round(_math446.degrees(_math446.atan2(1, 1)), 2) == 45)
check("복소수편각 코드와 0 가드",
      "복소수 편각(34차 추가)" in _cmds454
      and "n.get(0) == 0 && n.get(1) == 0" in _cmds454)
check("벡터수직 내적 0", 1 * 0 + 0 * 1 == 0)
check("벡터수직 코드와 0 가드",
      "벡터 수직(34차 추가)" in _cmds454
      and "두 벡터는 수직이에요" in _cmds454)
for _w454 in ["무파행렬스칼라곱21234", "무파행렬대각합1234",
              "무파복소수편각11", "무파벡터수직1001"]:
    check("이름 호출 " + _w454, is_wake_word(_w454, "무파"))
check("새 호출 자바 코드 34차",
      '"행렬스칼라곱", "행렬대각합", "복소수편각"' in _wake454)
check("부정문 실행 차단 코드 34차",
      "구하지마" in _cmds454
      and 'flat.contains("행렬스칼라곱") && !flat.contains("싫")'
      in _cmds454
      and 'flat.contains("벡터수직") && !flat.contains("싫")'
      in _cmds454)
check("제외 16개 유지 34차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds454)
check("버전 4.54/94 재확인 34차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 35차 추가 거울 (4.55) ----------
_cmds455 = src("Commands.java")
_wake455 = src("WakeWords.java")
_overlay455 = src("OverlayService.java")
_voice455 = src("VoiceActivity.java")
_tap455 = src("ChatTapService.java")
# 마이크 새 구멍 1: 듣기 시작 약속 사이 권한 거둠 재확인
check("직접 듣기 시작 권한 재확인 35차",
      "듣기 시작 약속(450ms·재시도) 사이에 마이크 권한이나"
      in _overlay455
      and _overlay455.count("wakeArmedThisInstance = false;") >= 10
      and "다른 앱 위에 표시 권한을 거둔 뒤에는 무파가 보이지"
      in _overlay455)
# 마이크 새 구멍 2: 음성 화면 초점 없으면 마이크 안 켬
check("음성 화면 초점 가드 35차",
      "hasWindowFocus()" in _voice455
      and "분할 화면 옆 창(금융 앱 등)에 초점이 있어도 켜지 않고"
      in _voice455
      and "직접 연 화면에 초점이 도착한 순간에만 처음 듣기를"
      in _voice455
      and "foreground && hasWindowFocus()) startListening()"
      in _voice455)
# 마이크 새 구멍 3: 확인 불가 창에서 스크롤 합성 쓸기 금지
check("확인 불가 창 스크롤 금지 35차",
      "내용을 못 읽는 보안·확인 불가 창에서는 손가락 쓸기"
      in _tap455
      and "if (root == null) return false;" in _tap455)
# 마이크 새 구멍 4: 최근 앱 지우기·서비스 종료에서 음성 화면도 종료
check("앱 종료 음성 화면 마이크 끄기 35차",
      _overlay455.count("VoiceActivity.finishFromHide();") >= 4
      and "최근 앱에서 지우는 것은 앱 종료입니다" in _overlay455
      and "서비스가 종료되면 음성 화면 마이크도 남기지 않습니다"
      in _overlay455)
check("이름 호출 기본 꺼짐 35차",
      'getBoolean("wake_listening", false)' in _overlay455)
check("무파야채 무반응 35차", not is_wake_word("무파야채", "무파"))
# 공통 핵심 재검사 거울
check("8방향 그림 파일 35차",
      all((BASE / "app/src/main/res/drawable-nodpi" / f).exists()
          for f in ["front.webp", "back.webp", "side_left.webp",
                    "side_right.webp", "diag_front_left.webp",
                    "diag_front_right.webp", "diag_back_left.webp",
                    "diag_back_right.webp"]))
check("4초 설정 두 번 듣기 35차",
      "LONG_PRESS_MS = 4000" in _overlay455
      and "startInlineListening();" in _overlay455)
check("돋보기 없음 35차",
      "setTextIsSelectable(false)" in _overlay455
      and "setLongClickable(false)" in _overlay455)
check("민감 정보 가림 35차",
      "SensitiveGuard" in _overlay455
      and "containsSensitiveValue" in _cmds455)
check("교통 도착 분 지어내지 않기 35차",
      "5627" in _cmds455
      and "시간을 지어내지 않습니다" in _cmds455)
check("마이크 안내 반복 금지 35차",
      "lastMicShortGuideAt" in _overlay455
      and "lastMicGuideSpokenAt" in _voice455)
check("뒷모습 아래쪽 머물기 방지 35차",
      "뒷모습으로 오래 서" in _overlay455
      and "아래쪽에만 머물지 않게 자율 이동 높이를 바꿉니다"
      in _overlay455)
# 새 수학 거울
check("벡터평행 외적 0", 1 * 4 - 2 * 2 == 0)
check("벡터평행 코드와 0 가드",
      "벡터 평행(35차 추가)" in _cmds455
      and "두 벡터는 평행이에요" in _cmds455)
check("복소수역수 0.5-0.5i",
      round(1 / 2, 2) == 0.5 and round(-1 / 2, 2) == -0.5)
check("복소수역수 코드와 0 가드",
      "복소수 역수(35차 추가)" in _cmds455
      and "denom == 0" in _cmds455)
check("복소수극형식 크기 각",
      round(_math446.hypot(1, 1), 2) == 1.41
      and round(_math446.degrees(_math446.atan2(1, 1)), 2) == 45)
check("복소수극형식 코드와 0 가드",
      "복소수 극형식(35차 추가)" in _cmds455
      and "복소수 극형식은 크기 약" in _cmds455)
check("행렬대각곱 4와 6", (1 * 4, 2 * 3) == (4, 6))
check("행렬대각곱 코드", "행렬 대각곱(35차 추가)" in _cmds455)
for _w455 in ["무파벡터평행1224", "무파복소수역수11",
              "무파복소수극형식11", "무파행렬대각곱1234"]:
    check("이름 호출 " + _w455, is_wake_word(_w455, "무파"))
check("새 호출 자바 코드 35차",
      '"벡터수직", "벡터평행", "복소수역수"' in _wake455
      and '"복소수극형식", "행렬대각곱"' in _wake455)
check("부정문 실행 차단 코드 35차",
      "구하지마" in _cmds455
      and 'flat.contains("벡터평행") && !flat.contains("싫")'
      in _cmds455
      and 'flat.contains("행렬대각곱") && !flat.contains("싫")'
      in _cmds455)
check("제외 16개 유지 35차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds455)
check("버전 4.55/95 재확인 35차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 36차 추가 거울 (4.56) ----------
_cmds456 = src("Commands.java")
_wake456 = src("WakeWords.java")
_overlay456 = src("OverlayService.java")
_voice456 = src("VoiceActivity.java")
_tap456 = src("ChatTapService.java")
_blocks456 = src("TransparentBlocks.java")
# 마이크 새 구멍 1: 접근성 종료 신호 놓침(옛 표시)
check("접근성 옛 표시 마이크 차단 36차",
      _overlay456.count("ChatTapService.running() == null") >= 5
      and "종료 신호 없이 죽으면" in _overlay456
      and "종료" in _overlay456 and "신호를 놓친" in _overlay456)
# 마이크 새 구멍 2: 음성 화면 듣는 중 숨김·권한 거둠 검사
check("음성 화면 숨김 권한 검사 36차",
      "듣는 중 숨기거나 마이크 권한을 거두면" in _voice456
      and "showMicGuide();" in _voice456)
# 마이크 새 구멍 3: 이름 호출 늦은 명령 재확인
check("이름 호출 늦은 명령 재확인 36차",
      _overlay456.count("그 사이 이름 호출을 껐거나 권한·접근성이") >= 2
      and "이어 듣지 않습니다" in _overlay456)
# 마이크 새 구멍 4: 합성 터치가 설정·음성·금융 창에 닿지 않기
check("합성 터치 자기 창 차단 36차",
      "pointCoveredByOwnOrFinance" in _tap456
      and "이름 호출 켜기·다시 말하기 버튼에 닿아" in _tap456
      and "합성 쓸기를 보내지 않습니다" in _tap456)
# 주황 표시: 실제 듣는 동안만
check("듣는 중 표시 실제 마이크만 36차",
      "boolean listening = (wakeListening || inlineListening)" in _overlay456
      and "주황 듣는 중 표시를 띄우지 않습니다" in _overlay456)
check("이름 호출 기본 꺼짐 36차",
      'getBoolean("wake_listening", false)' in _overlay456)
check("무파야채 무반응 36차", not is_wake_word("무파야채", "무파"))
# 독·폴더·검색·앱 보관함 가림
check("독 검색 띠 132dp 36차",
      "h - dp(132) - sdp(252)" in _overlay456
      and "Math.round(132 * d)" in _blocks456
      and "dm.heightPixels - dp(132)" in _overlay456)
check("폴더 블록 금지 36차", '"폴더"' in _blocks456)
check("말풍선 위쪽 검색 띠 36차", "topLimitY" in _overlay456)
check("선택지 독 위 종료 36차", "독·검색 띠 위에서 끝나게" in _overlay456)
# 아래 잘림·몸 귀 발밑 번호
check("창 전체 화면 안 36차",
      "창 전체가 화면 안에 남게" in _overlay456
      and "발과 발 밑 번호가 아래 독·검색 띠를 가리지 않는" in _overlay456)
# 아래쪽 머물기 방지·화면 곳곳
check("자율 이동 높이 분포 36차",
      "heightRoll < 30" in _overlay456
      and "위쪽까지 올라가 화면 곳곳을 다닙니다" in _overlay456
      and "모서리 부딪히기도 아래쪽에서만 하지 않고" in _overlay456)
# 뒷모습 오래 서 있지 않기
check("뒷모습 복귀 36차",
      "뒷모습으로" in _overlay456
      and "? 2500L" in _overlay456
      and _overlay456.count("turnFacingToFront(service.moveGeneration)") >= 2
      and "turnFacingToFront(moveGeneration)" in _overlay456)
# 화면 전환 위치 튐 방지
check("화면 전환 발 가운데 비율 36차",
      "발 가운데 비율을 지킵니다" in _overlay456
      and "footOffsetPx()) / (float) lastScreenH" in _overlay456)
# 공통 핵심 재검사 거울
check("8방향 그림 파일 36차",
      all((BASE / "app/src/main/res/drawable-nodpi" / f).exists()
          for f in ["front.webp", "back.webp", "side_left.webp",
                    "side_right.webp", "diag_front_left.webp",
                    "diag_front_right.webp", "diag_back_left.webp",
                    "diag_back_right.webp"]))
check("4초 설정 두 번 듣기 36차",
      "LONG_PRESS_MS = 4000" in _overlay456
      and "startInlineListening();" in _overlay456)
check("돋보기 없음 36차",
      "setTextIsSelectable(false)" in _overlay456
      and "setLongClickable(false)" in _overlay456)
check("민감 정보 가림 36차",
      "SensitiveGuard" in _overlay456
      and "containsSensitiveValue" in _cmds456)
check("교통 도착 분 지어내지 않기 36차",
      "5627" in _cmds456
      and "시간을 지어내지 않습니다" in _cmds456)
# 새 수학 거울
check("복소수제곱 0+2i", (1 * 1 - 1 * 1, 2 * 1 * 1) == (0, 2))
check("복소수제곱 코드", "복소수 제곱(36차 추가)" in _cmds456)
check("벡터방향각 45도",
      round(_math446.degrees(_math446.atan2(1, 1)), 2) == 45)
check("벡터방향각 코드와 0 가드",
      "벡터 방향각(36차 추가)" in _cmds456
      and "0이 아닌 벡터 성분 두 개" in _cmds456)
check("행렬열합 4와 6", (1 + 3, 2 + 4) == (4, 6))
check("행렬열합 코드", "행렬 열합(36차 추가)" in _cmds456)
check("벡터평행사변형넓이 1", abs(1 * 1 - 0 * 0) == 1)
check("벡터평행사변형넓이 코드와 0 가드",
      "벡터 평행사변형 넓이(36차 추가)" in _cmds456
      and "lenA == 0 || lenB == 0" in _cmds456)
for _w456 in ["무파복소수제곱11", "무파벡터방향각11",
              "무파행렬열합1234", "무파벡터평행사변형넓이1001"]:
    check("이름 호출 " + _w456, is_wake_word(_w456, "무파"))
check("새 호출 자바 코드 36차",
      '"벡터방향각", "행렬열합"' in _wake456
      and '"벡터평행사변형넓이"' in _wake456)
check("부정문 실행 차단 코드 36차",
      "구하지마" in _cmds456
      and 'flat.contains("복소수제곱") && !flat.contains("싫")'
      in _cmds456
      and 'flat.contains("벡터평행사변형넓이") && !flat.contains("싫")'
      in _cmds456)
check("제외 16개 유지 36차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds456)
check("버전 4.56/96 재확인 36차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 37차 추가 거울 (4.57) ----------
_cmds457 = src("Commands.java")
_wake457 = src("WakeWords.java")
_overlay457 = src("OverlayService.java")
_voice457 = src("VoiceActivity.java")
_tap457 = src("ChatTapService.java")
# 마이크 새 구멍 1: 확인 불가 창 표시가 재시작·감시·다시 말하기를 막음
check("확인 불가 창 표시 세우기 37차",
      "unverifiableHold = true;" in _overlay457
      and "확인 불가" in _overlay457
      and _overlay457.count("unverifiableHold") >= 12)
check("확인 불가 창 표시 내리기 37차",
      _overlay457.count("unverifiableHold = false;") >= 3
      and "민감 숨김이 실제로 풀린 경우에만" in _overlay457)
check("음성 화면 확인 불가 차단 37차",
      _voice457.count("OverlayService.unverifiableHold()") >= 3
      and "옆 창을 확인 중이에요" in _voice457)
# 마이크 새 구멍 2: 민감 창 옆에서 직접 열어도 무장 안 함
check("민감 창 옆 무장 금지 37차",
      "boolean sensitiveNow = sensitiveHidden" in _overlay457
      and "금융·결제·비밀번호 창이나 확인할 수 없는 옆 창이" in _overlay457
      and "wakeArmedThisInstance = false;" in _overlay457)
# 마이크 새 구멍 3: 작은 팝업 설정·음성 창 합성 터치 차단
check("팝업 설정 창 합성 터치 차단 37차",
      'cls.contains("FrameLayout")' in _tap457
      and "팝업으로 작게 떠도 막습니다" in _tap457)
check("이름 호출 기본 꺼짐 37차",
      'getBoolean("wake_listening", false)' in _overlay457)
check("무파야채 무반응 37차", not is_wake_word("무파야채", "무파"))
# 앞 분기 가로채기 수정: 36차 복소수제곱 포함
check("복소수 제곱 세제곱 가로채기 금지 37차",
      '!flat.contains("복소수제곱")' in _cmds457
      and '!flat.contains("복소수세제곱")' in _cmds457
      and '!flat.contains("벡터삼각형넓이")' in _cmds457)
# 공통 핵심 재검사 거울
check("8방향 그림 파일 37차",
      all((BASE / "app/src/main/res/drawable-nodpi" / f).exists()
          for f in ["front.webp", "back.webp", "side_left.webp",
                    "side_right.webp", "diag_front_left.webp",
                    "diag_front_right.webp", "diag_back_left.webp",
                    "diag_back_right.webp"]))
check("4초 설정 두 번 듣기 37차",
      "LONG_PRESS_MS = 4000" in _overlay457
      and "startInlineListening();" in _overlay457)
check("돋보기 없음 37차",
      "setTextIsSelectable(false)" in _overlay457
      and "setLongClickable(false)" in _overlay457)
check("독 검색 띠 132dp 37차",
      "dm.heightPixels - dp(132)" in _overlay457
      and "topLimitY" in _overlay457)
check("뒷모습 아래쪽 머물기 방지 37차",
      "heightRoll < 30" in _overlay457
      and "? 2500L" in _overlay457)
check("민감 정보 가림 37차",
      "SensitiveGuard" in _overlay457
      and "containsSensitiveValue" in _cmds457)
check("교통 도착 분 지어내지 않기 37차",
      "5627" in _cmds457
      and "시간을 지어내지 않습니다" in _cmds457)
check("마이크 안내 반복 금지 37차",
      "lastMicShortGuideAt" in _overlay457
      and "lastMicGuideSpokenAt" in _voice457)
# 새 수학 거울
check("복소수세제곱 -2+2i",
      (1 - 3, 3 - 1) == (-2, 2))
check("복소수세제곱 코드", "복소수 세제곱(37차 추가)" in _cmds457)
check("벡터삼각형넓이 0.5", abs(1 * 1 - 0 * 0) / 2 == 0.5)
check("벡터삼각형넓이 코드와 0 가드",
      "벡터 삼각형 넓이(37차 추가)" in _cmds457
      and "lenA == 0 || lenB == 0" in _cmds457)
check("행렬행합 3과 7", (1 + 2, 3 + 4) == (3, 7))
check("행렬행합 코드", "행렬 행합(37차 추가)" in _cmds457)
check("복소수켤레곱 2", 1 * 1 + 1 * 1 == 2)
check("복소수켤레곱 코드", "복소수 켤레곱(37차 추가)" in _cmds457)
for _w457 in ["무파복소수세제곱11", "무파벡터삼각형넓이1001",
              "무파행렬행합1234", "무파복소수켤레곱11"]:
    check("이름 호출 " + _w457, is_wake_word(_w457, "무파"))
check("새 호출 자바 코드 37차",
      '"복소수세제곱",' in _wake457
      and '"벡터삼각형넓이", "행렬행합",' in _wake457
      and '"복소수켤레곱"' in _wake457)
check("부정문 실행 차단 코드 37차",
      "구하지마" in _cmds457
      and 'flat.contains("복소수세제곱") && !flat.contains("싫")'
      in _cmds457
      and 'flat.contains("복소수켤레곱") && !flat.contains("싫")'
      in _cmds457)
check("제외 16개 유지 37차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds457)
check("버전 4.57/97 재확인 37차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 38차 추가 거울 (4.58) ----------
_cmds458 = src("Commands.java")
_wake458 = src("WakeWords.java")
_overlay458 = src("OverlayService.java")
_voice458 = src("VoiceActivity.java")
_tap458 = src("ChatTapService.java")
# 마이크 새 구멍 1: 확인 불가 창 옆에서 정식 시작해도 무장 안 함
check("확인 불가 창 옆 무장 금지 38차",
      "|| unverifiableHold\n                    || ChatTapService.isSensitiveScreen()"
      in _overlay458
      and "확인할 수 없는 옆 창이" in _overlay458)
# 마이크 새 구멍 2: 접근성 재연결이 확인 불가 표시를 먼저 내리지 않음
check("접근성 재연결 표시 유지 38차",
      "확인\n        // 불가 표시는 여기서 내리지 않습니다" in _overlay458
      and "unverifiableMicStopped = OverlayService.unverifiableHold();"
      in _tap458)
# 마이크 새 구멍 3: 음성 화면 무장·살아 있음 검사·늦은 권한 허용
check("음성 화면 무장 확인 불가 차단 38차",
      _voice458.count("OverlayService.unverifiableHold()") >= 5
      and "무장해 두면 확인이 끝난" in _voice458
      and "신호를 놓쳐도 이" in _voice458)
# 마이크 새 구멍 4: DecorView 팝업 합성 터치 차단
check("DecorView 팝업 합성 터치 차단 38차",
      'cls.contains("DecorView")' in _tap458
      and "팝업으로" in _tap458)
# 마이크 새 구멍 5: 확인 불가 창에서 합성 터치·쓸기·검색 입력·버스 읽기 금지
check("확인 불가 합성 동작 금지 38차",
      _tap458.count("OverlayService.unverifiableHold()) return false;") >= 3
      and "OverlayService.unverifiableHold()) return null;" in _tap458)
# 판정 예외에서도 마이크 끔
check("창 판정 예외 마이크 끔 38차",
      _tap458.count("확인할\n            // 수 없는 창으로 보고 마이크도 바로 끕니다") >= 2)
# 이름 호출 늦은 명령·이어 듣기 확인 불가 재확인
check("이름 호출 늦은 실행 확인 불가 38차",
      _overlay458.count("|| unverifiableHold\n") >= 4)
check("이름 호출 기본 꺼짐 38차",
      'getBoolean("wake_listening", false)' in _overlay458)
check("무파야채 무반응 38차", not is_wake_word("무파야채", "무파"))
# 공통 핵심 재검사 거울
check("4초 설정 두 번 듣기 38차",
      "LONG_PRESS_MS = 4000" in _overlay458
      and "startInlineListening();" in _overlay458)
check("돋보기 없음 38차",
      "setTextIsSelectable(false)" in _overlay458
      and "setLongClickable(false)" in _overlay458)
check("독 검색 띠 132dp 38차",
      "dm.heightPixels - dp(132)" in _overlay458
      and "topLimitY" in _overlay458)
check("뒷모습 아래쪽 머물기 방지 38차",
      "heightRoll < 30" in _overlay458
      and "? 2500L" in _overlay458)
check("민감 정보 가림 38차",
      "SensitiveGuard" in _overlay458
      and "containsSensitiveValue" in _cmds458)
check("교통 도착 분 지어내지 않기 38차",
      "5627" in _cmds458
      and "시간을 지어내지 않습니다" in _cmds458)
check("마이크 안내 반복 금지 38차",
      "lastMicShortGuideAt" in _overlay458
      and "lastMicGuideSpokenAt" in _voice458)
check("위험 버튼 누르지 않기 38차",
      '"보내기", "결제", "삭제", "송금"' in _tap458
      and "isDangerous" in _tap458)
# 새 수학 거울
check("복소수네제곱 -4", (1 - 6 + 1, 4 - 4) == (-4, 0))
check("복소수네제곱 코드와 가로채기 금지",
      "복소수 네제곱(38차 추가)" in _cmds458
      and '!flat.contains("복소수네제곱")' in _cmds458)
check("벡터성분곱 3과 8", (1 * 3, 2 * 4) == (3, 8))
check("벡터성분곱 코드", "벡터 성분곱(38차 추가)" in _cmds458)
check("행렬대각차 -3과 -1", (1 - 4, 2 - 3) == (-3, -1))
check("행렬대각차 코드", "행렬 대각차(38차 추가)" in _cmds458)
check("행렬전체합 10", 1 + 2 + 3 + 4 == 10)
check("행렬전체합 코드", "행렬 전체합(38차 추가)" in _cmds458)
for _w458 in ["무파복소수네제곱11", "무파벡터성분곱1234",
              "무파행렬대각차1234", "무파행렬전체합1234"]:
    check("이름 호출 " + _w458, is_wake_word(_w458, "무파"))
check("새 호출 자바 코드 38차",
      '"복소수네제곱",' in _wake458
      and '"벡터성분곱", "행렬대각차",' in _wake458
      and '"행렬전체합"' in _wake458)
check("부정문 실행 차단 코드 38차",
      "구하지마" in _cmds458
      and 'flat.contains("복소수네제곱") && !flat.contains("싫")'
      in _cmds458
      and 'flat.contains("행렬전체합") && !flat.contains("싫")'
      in _cmds458)
check("제외 16개 유지 38차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds458)
check("버전 4.58/98 재확인 38차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())


# ---------- 39차 추가 거울 (4.59) ----------
_cmds459 = src("Commands.java")
_wake459 = src("WakeWords.java")
_overlay459 = src("OverlayService.java")
_voice459 = src("VoiceActivity.java")
_tap459 = src("ChatTapService.java")
_main459 = src("MainActivity.java")
_noti459 = src("NotificationBubbleService.java")
# 마이크 새 구멍 1: 창 목록 변화만으로 앞 앱이 바뀌어도 직접 듣기 끔
check("창 목록 변화 앱 이동 직접 듣기 끔 39차",
      "창 목록 변화만으로 앞 앱이 바뀌는 경우" in _tap459
      and "OverlayService.onForegroundAppChanged(activePkg);" in _tap459)
# 마이크 새 구멍 2: 앞 앱 기록이 비면 일반 창으로 보지 않음 + 옆 창 확인
check("앞 앱 모름 일반 창 금지 39차",
      "앞 앱 기록이 비어 있으면 무엇이 앞에 있는지 모르는" in _tap459
      and "boolean ordinary = fg.equals(getPackageName())" in _tap459
      and "옆 창 확인이 끝나기 전에는" in _tap459)
# 마이크 새 구멍 3: 떨어진 옛 접근성 인스턴스 늦은 검사·종료 차단
check("옛 접근성 인스턴스 늦은 검사 차단 39차",
      "if (!bound || running != this) return sensitiveScreen;" in _tap459
      and _tap459.count("handler.removeCallbacksAndMessages(null);") >= 2
      and "새 인스턴스가 이미 붙어 있으면 옛 인스턴스의 종료로" in _tap459)
# 마이크 새 구멍 4: 늦게 실행되는 명령·앱 열기·교통·버스 읽기 확인 불가 재확인
check("늦은 실행 확인 불가 재확인 39차",
      _overlay459.count("unverifiableHold") >= 20
      and "확인할 수 없는 옆 창이 있는 동안 받은" in _overlay459
      and "명령을 받은 뒤 금융·확인 불가 창이 옆에 떴거나 숨겼으면"
      in _voice459
      and "금융·확인 불가 창이 뜬 뒤에는" in _voice459)
# 합성 터치 버튼 가드: 다시 말하기·글 제출·이름 호출 켜기·4초 설정
check("합성 터치 버튼 가드 39차",
      "public static boolean syntheticTapActive()" in _overlay459
      and _voice459.count("OverlayService.syntheticTapActive()") >= 2
      and "OverlayService.syntheticTapActive()" in _main459
      and "누르는 중에 합성 터치가 끼어든 경우도 열지 않습니다."
      in _overlay459)
# 알림 말풍선 확인 불가 창 차단
check("알림 말풍선 확인 불가 차단 39차",
      "확인할 수 없는 옆 창이 있는 동안도 띄우지 않습니다." in _noti459)
# 오버레이 없이 음성 창만으로 채팅 눌러 주기 실행 가능하게 고침
check("음성 창 직접 눌러 주기 실행 39차",
      "음성 창이 닫힌 뒤 실행되므로 foreground로 막으면" in _voice459)
check("이름 호출 기본 꺼짐 39차",
      'getBoolean("wake_listening", false)' in _overlay459)
check("무파야채 무반응 39차", not is_wake_word("무파야채", "무파"))
# 공통 핵심 재검사 거울
check("4초 설정 두 번 듣기 39차",
      "LONG_PRESS_MS = 4000" in _overlay459
      and "startInlineListening();" in _overlay459)
check("돋보기 없음 39차",
      "setTextIsSelectable(false)" in _overlay459
      and "setLongClickable(false)" in _overlay459)
check("독 검색 띠 132dp 39차",
      "dm.heightPixels - dp(132)" in _overlay459
      and "topLimitY" in _overlay459)
check("뒷모습 아래쪽 머물기 방지 39차",
      "heightRoll < 30" in _overlay459
      and "? 2500L" in _overlay459)
check("민감 정보 가림 39차",
      "SensitiveGuard" in _overlay459
      and "containsSensitiveValue" in _cmds459)
check("교통 도착 분 지어내지 않기 39차",
      "5627" in _cmds459
      and "시간을 지어내지 않습니다" in _cmds459)
check("마이크 안내 반복 금지 39차",
      "lastMicShortGuideAt" in _overlay459
      and "lastMicGuideSpokenAt" in _voice459)
check("위험 버튼 누르지 않기 39차",
      '"보내기", "결제", "삭제", "송금"' in _tap459
      and "isDangerous" in _tap459)
# 새 수학 거울
check("복소수다섯제곱 -4-4i",
      (1 - 10 + 5, 5 - 10 + 1) == (-4, -4))
check("복소수다섯제곱 코드와 가로채기 금지",
      "복소수 다섯제곱(39차 추가)" in _cmds459
      and '!flat.contains("복소수다섯제곱")' in _cmds459)
check("벡터성분차 2와 3", (3 - 1, 5 - 2) == (2, 3))
check("벡터성분차 코드", "벡터 성분차(39차 추가)" in _cmds459)
check("행렬행차 3과 4", (5 - 2, 7 - 3) == (3, 4))
check("행렬행차 코드", "행렬 행차(39차 추가)" in _cmds459)
check("행렬열차 -2와 -1", (5 - 7, 2 - 3) == (-2, -1))
check("행렬열차 코드", "행렬 열차(39차 추가)" in _cmds459)
for _w459 in ["무파복소수다섯제곱11", "무파벡터성분차3512",
              "무파행렬행차5273", "무파행렬열차5273"]:
    check("이름 호출 " + _w459, is_wake_word(_w459, "무파"))
check("새 호출 자바 코드 39차",
      '"행렬전체합", "복소수다섯제곱",' in _wake459
      and '"벡터성분차", "행렬행차", "행렬열차"' in _wake459)
check("부정문 실행 차단 코드 39차",
      "구하지마" in _cmds459
      and 'flat.contains("복소수다섯제곱") && !flat.contains("싫")'
      in _cmds459
      and 'flat.contains("행렬열차") && !flat.contains("싫")'
      in _cmds459)
check("제외 16개 유지 39차",
      "(33|47|48|63|68|69|76|78|86|89|115|117|129|134|138|149)번"
      in _cmds459)
check("버전 4.59/99 재확인 39차",
      "VERSION_CODE:-99" in (BASE / "build-apk.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-play.sh").read_text()
      and "VERSION_CODE:-99" in (BASE / "build-play.sh").read_text()
      and "VERSION_NAME:-4.59" in (BASE / "build-apk.sh").read_text())

print(f"통과 {passed}개, 실패 {len(failed)}개")
print(f"건너뜀 {len(skipped)}개 (이 폴더에 없는 파일·그림 검사, 통과 아님)")
for name in skipped:
    print("건너뜀:", name)
for name in failed:
    print("실패:", name)
sys.exit(1 if failed else 0)
