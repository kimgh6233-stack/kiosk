import UIKit
import SwiftUI

// 몽글이 키보드: 카카오톡 등 다른 앱 입력칸에서 몽글이가 자판을 밟아 대신 써 줌
final class KeyboardViewController: UIInputViewController {
    private let model = KeyboardModel()

    override func viewDidLoad() {
        super.viewDidLoad()
        model.controller = self
        let host = UIHostingController(rootView: KeyboardView(model: model))
        host.view.backgroundColor = .clear
        host.view.translatesAutoresizingMaskIntoConstraints = false
        addChild(host)
        view.addSubview(host.view)
        NSLayoutConstraint.activate([
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            host.view.topAnchor.constraint(equalTo: view.topAnchor),
            host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            view.heightAnchor.constraint(equalToConstant: 318),
        ])
        host.didMove(toParent: self)
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        model.refreshPending()
    }
}

@MainActor
final class KeyboardModel: ObservableObject {
    weak var controller: UIInputViewController?

    @Published var bubble = "몽글이 키보드예요"
    @Published var face: MongleFace = .idle
    @Published var shift = false
    @Published var pressed: String? = nil
    @Published var petCenter: CGPoint? = nil      // nil이면 위쪽 자리에서 대기
    @Published var lift: CGFloat = 0
    @Published var typing = false
    @Published var pending: String? = nil
    @Published var confirmStep = false

    var keyFrames: [String: CGRect] = [:]
    private var composer = HangulComposer()
    private var shown = ""
    private var task: Task<Void, Never>?

    var proxy: UITextDocumentProxy? { controller?.textDocumentProxy }

    // 몽글이 앱이 복사해 둔 문장 읽기 (전체 접근 허용 필요)
    func refreshPending() {
        guard let c = controller else { return }
        if !c.hasFullAccess {
            pending = nil
            bubble = "몽글이가 대신 쓰려면 설정 > 일반 > 키보드 > 키보드 > 몽글이에서 '전체 접근 허용'을 켜 주세요."
            return
        }
        let text = UIPasteboard.general.string?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if !text.isEmpty && text.count <= 300 {
            pending = text
            bubble = "이 문장을 써 드릴까요?\n“\(text)”"
            confirmStep = true
        } else {
            pending = nil
            bubble = "몽글이 앱에서 할 말을 정하면 여기서 써 드려요"
        }
    }

    // ---------- 손으로 누르기 ----------
    func tap(_ key: String) {
        guard !typing else { return }
        bonk(key)
        switch key {
        case "⇧": shift.toggle()
        case "⌫":
            if composer.backspace() { render() } else { proxy?.deleteBackward() }
        case "space": commit(); proxy?.insertText(" ")
        case "return": commit(); proxy?.insertText("\n")
        default:
            let j = shift ? (Hangul.shifted.first(where: { $0.value == key })?.key ?? key) : key
            shift = false
            let r = composer.input(j)
            for _ in shown { proxy?.deleteBackward() }
            proxy?.insertText(r.committed + r.loose + composer.current)
            shown = composer.current
        }
    }

    private func render() {
        for _ in shown { proxy?.deleteBackward() }
        proxy?.insertText(composer.current)
        shown = composer.current
    }

    private func commit() { composer.reset(); shown = "" }

    private func bonk(_ key: String) {
        pressed = key
        Task { try? await Task.sleep(nanoseconds: 110_000_000); if pressed == key { pressed = nil } }
    }

    func nextKeyboard() { controller?.advanceToNextInputMode() }

    // ---------- 몽글이가 밟아서 쓰기 ----------
    func startTyping() {
        guard let text = pending, !typing else { return }
        commit()
        confirmStep = false
        typing = true
        face = .happy
        bubble = "쓰는 중"
        task = Task { await typeOut(text) }
    }

    func stopTyping() {
        task?.cancel()
        typing = false
        face = .idle
        petCenter = nil
        bubble = "멈췄어요"
    }

    private func hop(to key: String) async {
        guard let frame = keyFrames[key] else { return }
        withAnimation(.easeOut(duration: 0.16)) {
            petCenter = CGPoint(x: frame.midX, y: frame.minY - 6)
            lift = -12
        }
        try? await Task.sleep(nanoseconds: 120_000_000)
        withAnimation(.easeIn(duration: 0.08)) { lift = 0 }
        try? await Task.sleep(nanoseconds: 70_000_000)
        pressed = key
        if key == "⇧" { shift = true }
        try? await Task.sleep(nanoseconds: 70_000_000)
        pressed = nil
        if key != "⇧" { shift = false }
    }

    private func typeOut(_ text: String) async {
        var written = ""
        for ch in text {
            if Task.isCancelled { return }
            if let keys = Hangul.keys(for: ch) {
                for k in keys { await hop(to: k); if Task.isCancelled { return } }
            } else if ch == " " || ch == "\n" {
                await hop(to: "space")
            } else {
                await hop(to: "mongle")   // 숫자·영문·기호는 가운데에서 한 번에
            }
            proxy?.insertText(String(ch))
            written.append(ch)
            bubble = written
        }
        typing = false
        face = .listen
        withAnimation(.easeOut(duration: 0.2)) { petCenter = nil }
        bubble = "다 썼어요. 보낼까요?\n맞으면 카톡의 전송 버튼을 눌러 주세요."
        pending = nil
    }
}

// 키 위치를 모으는 장치
struct KeyFrameKey: PreferenceKey {
    static var defaultValue: [String: CGRect] = [:]
    static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) {
        value.merge(nextValue(), uniquingKeysWith: { $1 })
    }
}

struct KeyboardView: View {
    @ObservedObject var model: KeyboardModel
    @State private var swayOn = false

    private let rows: [[String]] = [
        ["ㅂ","ㅈ","ㄷ","ㄱ","ㅅ","ㅛ","ㅕ","ㅑ","ㅐ","ㅔ"],
        ["ㅁ","ㄴ","ㅇ","ㄹ","ㅎ","ㅗ","ㅓ","ㅏ","ㅣ"],
        ["⇧","ㅋ","ㅌ","ㅊ","ㅍ","ㅠ","ㅜ","ㅡ","⌫"],
    ]

    var body: some View {
        ZStack(alignment: .topLeading) {
            VStack(spacing: 8) {
                topStrip
                ForEach(rows, id: \.self) { row in
                    HStack(spacing: 5) {
                        ForEach(row, id: \.self) { k in key(k) }
                    }
                }
                HStack(spacing: 5) {
                    Button { model.nextKeyboard() } label: {
                        Image(systemName: "globe").frame(width: 44, height: 42)
                    }
                    .buttonStyle(KeyStyle(dark: true))
                    key("space", label: "띄어쓰기")
                    key("mongle", label: "몽글").frame(width: 62)
                    key("return", label: "줄바꿈").frame(width: 72)
                }
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 6)

            // 몽글이 (대기 자리 또는 밟고 있는 키 위)
            MongleCharacter(face: model.face, sway: swayOn ? 5 : -5)
                .frame(width: 46, height: 43)
                .position(model.petCenter.map { CGPoint(x: $0.x, y: $0.y - 18) } ?? CGPoint(x: 30, y: 30))
                .offset(y: model.lift)
                .allowsHitTesting(false)
        }
        .coordinateSpace(name: "kb")
        .onPreferenceChange(KeyFrameKey.self) { model.keyFrames = $0 }
        .background(MongleColors.paper)
        .onAppear {
            withAnimation(.easeInOut(duration: 1.4).repeatForever(autoreverses: true)) { swayOn = true }
        }
    }

    private var topStrip: some View {
        HStack(alignment: .center, spacing: 8) {
            Color.clear.frame(width: 50, height: 54)   // 몽글이 대기 자리
            Text(model.bubble)
                .font(.system(size: 13.5))
                .foregroundStyle(MongleColors.ink)
                .lineLimit(3)
                .minimumScaleFactor(0.85)
                .frame(maxWidth: .infinity, alignment: .leading)
            if model.typing {
                Button("멈춤") { model.stopTyping() }.buttonStyle(PillStyle(primary: false))
            } else if model.confirmStep && model.pending != nil {
                Button("쓰기") { model.startTyping() }.buttonStyle(PillStyle(primary: true))
            }
        }
        .padding(.horizontal, 6)
        .padding(.top, 6)
    }

    private func key(_ k: String, label: String? = nil) -> some View {
        let shown: String = {
            if let label { return label }
            if model.shift, let s = Hangul.shifted.first(where: { $0.value == k })?.key { return s }
            return k
        }()
        let dark = ["⇧", "⌫", "return"].contains(k)
        return Button { model.tap(k == "mongle" ? "space" : k) } label: {
            Text(shown)
                .font(.system(size: k.count == 1 || k == "⇧" || k == "⌫" ? 19 : 14, weight: .regular))
                .frame(maxWidth: .infinity, minHeight: 42)
        }
        .buttonStyle(KeyStyle(dark: dark || (k == "⇧" && model.shift), lit: model.pressed == k))
        .background(GeometryReader { g in
            Color.clear.preference(key: KeyFrameKey.self, value: [k: g.frame(in: .named("kb"))])
        })
    }
}

struct KeyStyle: ButtonStyle {
    var dark = false
    var lit = false
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(MongleColors.ink)
            .background(
                RoundedRectangle(cornerRadius: 7, style: .continuous)
                    .fill(lit || configuration.isPressed ? MongleColors.leafLight.opacity(0.55)
                          : (dark ? Color(white: 0.84) : MongleColors.ivory))
                    .shadow(color: .black.opacity(0.18), radius: 0, y: 1)
            )
            .scaleEffect(lit ? 0.92 : 1)
            .animation(.easeOut(duration: 0.12), value: lit)
    }
}

struct PillStyle: ButtonStyle {
    var primary: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 14, weight: .semibold))
            .foregroundStyle(primary ? Color.white : MongleColors.ink)
            .padding(.horizontal, 14)
            .frame(height: 34)
            .background(Capsule().fill(primary ? MongleColors.green : Color.black.opacity(0.07)))
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    }
}
