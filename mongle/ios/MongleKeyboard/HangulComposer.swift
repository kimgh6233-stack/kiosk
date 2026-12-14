import Foundation

// 손으로 누를 때 쓰는 두벌식 조합기 (ㄱ+ㅏ+ㄴ → 간)
struct HangulComposer {
    private(set) var cho: String?
    private(set) var jung: String?
    private(set) var jong: String?

    private static let vowelJoin: [String: String] = [
        "ㅗㅏ": "ㅘ", "ㅗㅐ": "ㅙ", "ㅗㅣ": "ㅚ", "ㅜㅓ": "ㅝ", "ㅜㅔ": "ㅞ", "ㅜㅣ": "ㅟ", "ㅡㅣ": "ㅢ",
    ]
    private static let jongJoin: [String: String] = [
        "ㄱㅅ": "ㄳ", "ㄴㅈ": "ㄵ", "ㄴㅎ": "ㄶ", "ㄹㄱ": "ㄺ", "ㄹㅁ": "ㄻ", "ㄹㅂ": "ㄼ",
        "ㄹㅅ": "ㄽ", "ㄹㅌ": "ㄾ", "ㄹㅍ": "ㄿ", "ㄹㅎ": "ㅀ", "ㅂㅅ": "ㅄ",
    ]
    static let vowels: Set<String> = Set(Hangul.jung)

    var isComposing: Bool { cho != nil }

    /// 지금 조합 중인 글자
    var current: String {
        guard let c = cho else { return "" }
        guard let v = jung,
              let ci = Hangul.cho.firstIndex(of: c),
              let vi = Hangul.jung.firstIndex(of: v) else { return c }
        let ji = Hangul.jong.firstIndex(of: jong ?? "") ?? 0
        return String(UnicodeScalar(0xAC00 + (ci * 21 + vi) * 28 + ji)!)
    }

    /// 자모 하나 입력. 반환: 확정된 앞 글자(있으면)와 따로 내보낼 홀모음
    mutating func input(_ j: String) -> (committed: String, loose: String) {
        if Self.vowels.contains(j) {
            guard cho != nil else { return ("", j) }
            if jung == nil { jung = j; return ("", "") }
            if jong == nil {
                if let joined = Self.vowelJoin[jung! + j] { jung = joined; return ("", "") }
                let done = current; reset(); return (done, j)
            }
            // 받침을 다음 글자 첫소리로 넘김 (갑+ㅏ → 가바)
            let last = jong!
            var keep: String? = nil
            var move = last
            if let pair = Self.jongJoin.first(where: { $0.value == last })?.key {
                keep = String(pair.prefix(1)); move = String(pair.suffix(1))
            }
            jong = keep
            let done = current
            reset(); cho = move; jung = j
            return (done, "")
        }
        // 자음
        guard cho != nil else { cho = j; return ("", "") }
        if jung == nil { let done = current; reset(); cho = j; return (done, "") }
        if jong == nil {
            if Hangul.jong.contains(j) { jong = j; return ("", "") }
            let done = current; reset(); cho = j; return (done, "")
        }
        if let joined = Self.jongJoin[jong! + j] { jong = joined; return ("", "") }
        let done = current; reset(); cho = j
        return (done, "")
    }

    /// 지우기. 조합 중이면 마지막 자모만 지우고 true
    mutating func backspace() -> Bool {
        guard cho != nil else { return false }
        if let j = jong {
            if let pair = Self.jongJoin.first(where: { $0.value == j })?.key { jong = String(pair.prefix(1)) } else { jong = nil }
        } else if let v = jung {
            if let pair = Self.vowelJoin.first(where: { $0.value == v })?.key { jung = String(pair.prefix(1)) } else { jung = nil }
        } else {
            cho = nil
        }
        return true
    }

    mutating func reset() { cho = nil; jung = nil; jong = nil }
}
