import Foundation

// 한글 글자를 두벌식 자판에서 눌러야 하는 키 순서로 나눔 ("값" → ㄱ ㅏ ㅂ ㅅ)
enum Hangul {
    static let cho = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"]
    static let jung = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"]
    static let jong = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"]

    // 겹모음·겹받침은 두 번 누름
    static let split: [String: [String]] = [
        "ㅘ": ["ㅗ","ㅏ"], "ㅙ": ["ㅗ","ㅐ"], "ㅚ": ["ㅗ","ㅣ"], "ㅝ": ["ㅜ","ㅓ"], "ㅞ": ["ㅜ","ㅔ"],
        "ㅟ": ["ㅜ","ㅣ"], "ㅢ": ["ㅡ","ㅣ"],
        "ㄳ": ["ㄱ","ㅅ"], "ㄵ": ["ㄴ","ㅈ"], "ㄶ": ["ㄴ","ㅎ"], "ㄺ": ["ㄹ","ㄱ"], "ㄻ": ["ㄹ","ㅁ"],
        "ㄼ": ["ㄹ","ㅂ"], "ㄽ": ["ㄹ","ㅅ"], "ㄾ": ["ㄹ","ㅌ"], "ㄿ": ["ㄹ","ㅍ"], "ㅀ": ["ㄹ","ㅎ"], "ㅄ": ["ㅂ","ㅅ"],
    ]

    // 쌍자음·ㅒ·ㅖ는 shift + 기본 키
    static let shifted: [String: String] = ["ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅉ": "ㅈ", "ㅆ": "ㅅ", "ㅒ": "ㅐ", "ㅖ": "ㅔ"]

    /// 한 글자를 키 이름 목록으로. 한글이 아니면 nil
    static func keys(for ch: Character) -> [String]? {
        guard let scalar = ch.unicodeScalars.first, ch.unicodeScalars.count == 1 else { return nil }
        let v = Int(scalar.value)
        var jamo: [String] = []
        if (0xAC00...0xD7A3).contains(v) {
            let idx = v - 0xAC00
            jamo = [cho[idx / (21 * 28)], jung[(idx % (21 * 28)) / 28]]
            let j = jong[idx % 28]
            if !j.isEmpty { jamo.append(j) }
        } else if (0x3131...0x3163).contains(v) {
            jamo = [String(ch)]
        } else {
            return nil
        }
        var out: [String] = []
        for j in jamo {
            for part in split[j] ?? [j] {
                if let base = shifted[part] { out.append("⇧"); out.append(base) } else { out.append(part) }
            }
        }
        return out
    }
}
