import Foundation
import Security

// Claude API (Swift용 공식 SDK가 없어 HTTP로 직접 호출)
struct BrainReply: Decodable {
    var reply: String
    var face: String
    var action: String
    var app: String
    var query: String
    var recipient: String
    var message: String
}

enum BrainError: Error { case noKey, badKey, rateLimited, network, refused, badOutput, server(Int) }

enum Brain {
    static let system = """
    너는 아이폰 속에 사는 작은 비서 캐릭터 '몽글이'다. 아이보리 찹쌀떡 몸에 새싹 잎이 난 캐릭터.

    말투 규칙
    - 한국어 존댓말, 1~2문장으로 짧게.
    - 이모티콘, 'ㅋㅋ', 유행어 금지. 가끔 문장 끝에 '몽글'을 붙인다(매번은 아님).
    - 날씨·뉴스·주가·영업시간 같은 실시간 정보는 모른다. 지어내지 말고 "실시간 정보는 확인할 수 없어요"라고 말한 뒤 검색을 제안한다(action=web_search).
    - 메시지를 보냈다, 결제했다, 삭제했다고 말하지 않는다. 그런 일은 사용자가 화면에서 직접 확인한다.

    할 수 있는 동작(action)
    - none: 대화만.
    - open_app: 앱 열기. app은 kakaotalk, chrome, safari, youtube, naver 중 하나.
    - web_search: 검색. query에 검색어, app은 safari, chrome, youtube, naver 중(말이 없으면 safari).
    - kakao_message: 카카오톡 보내기. recipient에 받는 사람, message에 받는 사람에게 그대로 보낼 문장("늦는다고 전해줘" → "오늘 조금 늦어요."). reply는 확인 질문으로.
    - 해당 없는 칸은 빈 문자열.

    face는 대답에 어울리는 표정: idle, happy, think, sad, surprised.
    """

    static let schema: [String: Any] = [
        "type": "object",
        "properties": [
            "reply": ["type": "string"],
            "face": ["type": "string", "enum": ["idle", "happy", "think", "sad", "surprised"]],
            "action": ["type": "string", "enum": ["none", "open_app", "web_search", "kakao_message"]],
            "app": ["type": "string", "enum": ["", "kakaotalk", "chrome", "safari", "youtube", "naver"]],
            "query": ["type": "string"],
            "recipient": ["type": "string"],
            "message": ["type": "string"],
        ],
        "required": ["reply", "face", "action", "app", "query", "recipient", "message"],
        "additionalProperties": false,
    ]

    static func ask(history: [[String: String]]) async throws -> BrainReply {
        guard let key = Keychain.apiKey, !key.isEmpty else { throw BrainError.noKey }
        var req = URLRequest(url: URL(string: "https://api.anthropic.com/v1/messages")!)
        req.httpMethod = "POST"
        req.timeoutInterval = 30
        req.setValue("application/json", forHTTPHeaderField: "content-type")
        req.setValue(key, forHTTPHeaderField: "x-api-key")
        req.setValue("2026-10-21", forHTTPHeaderField: "anthropic-version")
        req.setValue("server-side-fallback-2026-07-01", forHTTPHeaderField: "anthropic-beta")
        let body: [String: Any] = [
            "model": "claude-opus-5-5",
            "max_tokens": 2000,
            "fallbacks": "default",   // 안전 분류기가 거절하면 서버가 다른 모델로 다시 시도
            "output_config": ["effort": "low", "format": ["type": "json_schema", "schema": schema]],
            "system": system,
            "messages": history,
        ]
        req.httpBody = try JSONSerialization.data(withJSONObject: body)

        let data: Data, resp: URLResponse
        do { (data, resp) = try await URLSession.shared.data(for: req) } catch { throw BrainError.network }
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        switch status {
        case 200: break
        case 401, 403: throw BrainError.badKey
        case 429: throw BrainError.rateLimited
        default: throw BrainError.server(status)
        }
        guard let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { throw BrainError.badOutput }
        if (obj["stop_reason"] as? String) == "refusal" { throw BrainError.refused }
        let blocks = obj["content"] as? [[String: Any]] ?? []
        let text = blocks.filter { ($0["type"] as? String) == "text" }.compactMap { $0["text"] as? String }.joined()
        guard let json = text.data(using: .utf8), let out = try? JSONDecoder().decode(BrainReply.self, from: json) else {
            throw BrainError.badOutput
        }
        return out
    }
}

// API 키는 키체인(아이폰 암호 저장소)에 보관
enum Keychain {
    private static let account = "anthropic-api-key"
    private static let service = "mongle"

    static var apiKey: String? {
        get {
            let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service,
                                    kSecAttrAccount as String: account, kSecReturnData as String: true]
            var out: AnyObject?
            guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
            return String(data: d, encoding: .utf8)
        }
        set {
            let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service,
                                    kSecAttrAccount as String: account]
            SecItemDelete(q as CFDictionary)
            guard let v = newValue, !v.isEmpty, let d = v.data(using: .utf8) else { return }
            var add = q
            add[kSecValueData as String] = d
            add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(add as CFDictionary, nil)
        }
    }
}
