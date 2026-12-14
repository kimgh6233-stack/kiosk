import Foundation

// 말한 문장을 폰 안에서 먼저 알아듣기 (카톡 문장은 밖으로 보내지 않음)
struct MongleCommand: Equatable {
    enum Action: String { case none, openApp = "open_app", webSearch = "web_search", kakaoMessage = "kakao_message" }
    var action: Action
    var app = ""
    var query = ""
    var recipient = ""
    var message = ""
}

struct ShelfApp: Identifiable, Equatable {
    let id: String
    let name: String
    let symbol: String
    let url: String
}

enum Commands {
    static let shelf: [ShelfApp] = [
        ShelfApp(id: "kakaotalk", name: "카카오톡", symbol: "message.fill", url: "kakaotalk://"),
        ShelfApp(id: "safari", name: "사파리", symbol: "safari", url: "x-web-search://"),
        ShelfApp(id: "chrome", name: "크롬", symbol: "circle.circle", url: "googlechrome://"),
        ShelfApp(id: "youtube", name: "유튜브", symbol: "play.rectangle.fill", url: "youtube://"),
        ShelfApp(id: "naver", name: "네이버", symbol: "magnifyingglass", url: "naversearchapp://"),
    ]

    private static let appWords: [(String, String)] = [
        ("kakaotalk", "(카카오톡|카톡)"), ("chrome", "(크롬|chrome)"), ("safari", "(사파리|safari)"),
        ("youtube", "(유튜브|youtube)"), ("naver", "(네이버|naver)"),
    ]

    static func findApp(_ text: String) -> String {
        for (id, pattern) in appWords where text.range(of: pattern, options: [.regularExpression, .caseInsensitive]) != nil { return id }
        return ""
    }

    private static func groups(_ text: String, _ pattern: String) -> [String]? {
        guard let re = try? NSRegularExpression(pattern: pattern),
              let m = re.firstMatch(in: text, range: NSRange(text.startIndex..., in: text)) else { return nil }
        return (0..<m.numberOfRanges).map { i in
            guard let r = Range(m.range(at: i), in: text) else { return "" }
            return String(text[r])
        }
    }

    private static func tidy(_ s: String) -> String {
        var t = s.trimmingCharacters(in: .whitespaces)
        t = t.trimmingCharacters(in: CharacterSet(charactersIn: "\"'“”‘’ "))
        t = t.replacingOccurrences(of: "\\s*(이?라고|하고)$", with: "", options: .regularExpression)
        t = t.replacingOccurrences(of: "다고$", with: "다", options: .regularExpression)
        return t.trimmingCharacters(in: .whitespaces)
    }

    static func parse(_ raw: String) -> MongleCommand? {
        let text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "[.!?]+$", with: "", options: .regularExpression)
        if text.isEmpty { return nil }

        if text.range(of: "(카카오톡|카톡)", options: .regularExpression) != nil,
           let g = groups(text, "^(?:(?:카카오톡|카톡)\\s*(?:으로|에서|로)?\\s*)?(.+?)\\s*(?:한테|에게|께)\\s*(?:(?:카카오톡|카톡)\\s*(?:으로|로)?\\s*)?(.+?)\\s*(?:라고\\s*)?(?:보내|전해|전송|남겨)") {
            let who = g[1].replacingOccurrences(of: "(카카오톡|카톡)\\s*(으로|로)?", with: "", options: .regularExpression)
                .trimmingCharacters(in: .whitespaces)
            let msg = tidy(g[2])
            if !who.isEmpty && !msg.isEmpty { return MongleCommand(action: .kakaoMessage, recipient: who, message: msg) }
        }

        if let g = groups(text, "^(?:(카카오톡|카톡|크롬|사파리|유튜브|네이버)\\s*(?:에서|으로|로)\\s*)?(.+?)\\s*(?:좀\\s*)?(?:검색해|검색 해|찾아)") {
            var app = g[1].isEmpty ? "safari" : findApp(g[1])
            if app == "kakaotalk" { app = "safari" }
            let q = g[2].replacingOccurrences(of: "\\s*(을|를)$", with: "", options: .regularExpression)
            if !q.isEmpty { return MongleCommand(action: .webSearch, app: app, query: q) }
        }

        if text.range(of: "(열어|켜|실행|틀어)", options: .regularExpression) != nil {
            let app = findApp(text)
            if !app.isEmpty { return MongleCommand(action: .openApp, app: app) }
        }
        return nil
    }

    static func searchURL(app: String, query: String) -> URL? {
        let q = query.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? query
        switch app {
        case "youtube": return URL(string: "https://www.youtube.com/results?search_query=\(q)")
        case "naver": return URL(string: "https://search.naver.com/search.naver?query=\(q)")
        case "chrome": return URL(string: "googlechromes://www.google.com/search?q=\(q)")
        default: return URL(string: "https://www.google.com/search?q=\(q)")
        }
    }
}
