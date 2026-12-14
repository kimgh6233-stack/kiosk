import SwiftUI
import UIKit

@MainActor
final class PetModel: ObservableObject {
    @Published var pos = CGPoint(x: 200, y: 300)
    @Published var face: MongleFace = .idle
    @Published var facingLeft = false
    @Published var walking = false
    @Published var jump: CGFloat = 0          // 점프 높이 (위로 음수)
    @Published var squash: CGFloat = 1        // 착지·박치기할 때 눌림
    @Published var bubble: String? = nil
    @Published var blinking = false
    @Published var bonkedTile: String? = nil
    @Published var busy = false

    var stage: CGRect = .zero
    var tileFrames: [String: CGRect] = [:]
    private var wanderTask: Task<Void, Never>?

    func startWandering() {
        wanderTask?.cancel()
        wanderTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: UInt64.random(in: 2_500_000_000...6_000_000_000))
                guard let self, !self.busy, self.stage.width > 0 else { continue }
                let target = CGPoint(x: CGFloat.random(in: self.stage.minX + 60...self.stage.maxX - 60),
                                     y: CGFloat.random(in: self.stage.midY...self.stage.maxY - 50))
                await self.walk(to: target)
                if !self.busy && Int.random(in: 0..<10) < 3 {
                    self.say(["몽글", "산책 중", "몽글몽글", "불러 주세요"].randomElement()!, for: 2)
                }
            }
        }
        Task { [weak self] in   // 눈 깜빡임
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 3_400_000_000)
                self?.blinking = true
                try? await Task.sleep(nanoseconds: 130_000_000)
                self?.blinking = false
            }
        }
    }

    func walk(to p: CGPoint) async {
        let d = hypot(p.x - pos.x, p.y - pos.y)
        guard d > 2 else { return }
        facingLeft = p.x < pos.x
        walking = true
        let t = Double(d / 60)
        withAnimation(.linear(duration: t)) { pos = p }
        try? await Task.sleep(nanoseconds: UInt64(t * 1_000_000_000))
        walking = false
    }

    func say(_ text: String, for seconds: Double? = nil) {
        withAnimation(.easeOut(duration: 0.2)) { bubble = text }
        guard let seconds else { return }
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
            if self?.bubble == text { withAnimation(.easeOut(duration: 0.2)) { self?.bubble = nil } }
        }
    }

    func setFace(_ f: MongleFace, for seconds: Double? = nil) {
        face = f
        guard let seconds else { return }
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
            if self?.face == f { self?.face = .idle }
        }
    }

    /// 앱 아이콘으로 점프 → "이거?" → 툭 치기
    func jumpAndBonk(_ tileID: String) async {
        guard let tile = tileFrames[tileID] else { return }
        busy = true
        let target = CGPoint(x: tile.midX, y: tile.minY - 34)
        facingLeft = target.x < pos.x
        // 웅크렸다가
        withAnimation(.easeOut(duration: 0.12)) { squash = 0.86 }
        try? await Task.sleep(nanoseconds: 130_000_000)
        // 포물선 점프
        withAnimation(.easeOut(duration: 0.22)) { jump = -70; squash = 1.06 }
        withAnimation(.easeInOut(duration: 0.44)) { pos = target }
        try? await Task.sleep(nanoseconds: 220_000_000)
        withAnimation(.easeIn(duration: 0.22)) { jump = 0 }
        try? await Task.sleep(nanoseconds: 230_000_000)
        withAnimation(.easeOut(duration: 0.1)) { squash = 0.9 }
        try? await Task.sleep(nanoseconds: 100_000_000)
        withAnimation(.easeOut(duration: 0.15)) { squash = 1 }
        setFace(.surprised)
        say("이거?")
        try? await Task.sleep(nanoseconds: 650_000_000)
        // 툭!
        withAnimation(.easeIn(duration: 0.08)) { jump = 10; squash = 0.82 }
        bonkedTile = tileID
        try? await Task.sleep(nanoseconds: 90_000_000)
        withAnimation(.easeOut(duration: 0.18)) { jump = 0; squash = 1 }
        setFace(.happy, for: 1.5)
        try? await Task.sleep(nanoseconds: 160_000_000)
        bonkedTile = nil
        busy = false
    }
}

struct ContentView: View {
    @StateObject private var pet = PetModel()
    @StateObject private var voice = Voice()
    @Environment(\.openURL) private var openURL
    @State private var input = ""
    @State private var history: [[String: String]] = []
    @State private var confirm: MongleCommand? = nil
    @State private var showSettings = false
    @State private var sway = false
    @FocusState private var typing: Bool

    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .topLeading) {
                MongleColors.paper.ignoresSafeArea()

                VStack(spacing: 0) {
                    header
                    Spacer(minLength: 0)
                    if let c = confirm { confirmCard(c).padding(.horizontal, 16).padding(.bottom, 12) }
                    shelf
                    inputBar
                }

                petView
            }
            .coordinateSpace(name: "screen")
            .onPreferenceChange(TileFrameKey.self) { pet.tileFrames = $0 }
            .onAppear {
                pet.stage = CGRect(x: 0, y: 90, width: geo.size.width, height: geo.size.height * 0.5)
                pet.pos = CGPoint(x: geo.size.width / 2, y: geo.size.height * 0.48)
                pet.startWandering()
                withAnimation(.easeInOut(duration: 1.4).repeatForever(autoreverses: true)) { sway = true }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { pet.say("몽글이를 누르고 말해 주세요", for: 3.5) }
            }
        }
        .sheet(isPresented: $showSettings) { SettingsView() }
    }

    // ---------- 화면 조각 ----------
    private var header: some View {
        HStack {
            Text("몽글이").font(.system(size: 17, weight: .bold))
            Spacer()
            Button { showSettings = true } label: {
                Image(systemName: "slider.horizontal.3").font(.system(size: 18)).frame(width: 44, height: 44)
            }
            .foregroundStyle(.secondary)
            .accessibilityLabel("설정")
        }
        .padding(.horizontal, 20)
    }

    private var petView: some View {
        TimelineView(.animation(paused: !pet.walking)) { t in
            let hop = pet.walking ? abs(sin(t.date.timeIntervalSinceReferenceDate * .pi / 0.46)) * 9 : 0
            VStack(spacing: 6) {
                if let b = pet.bubble {
                    SpeechBubble(text: b)
                        .frame(maxWidth: 260)
                        .transition(.opacity.combined(with: .scale(scale: 0.96, anchor: .bottom)))
                }
                MongleCharacter(face: voice.listening ? .listen : pet.face, blinking: pet.blinking, sway: sway ? 5 : -5)
                    .frame(width: 116, height: 107)
                    .scaleEffect(x: (pet.facingLeft ? -1 : 1) * (2 - pet.squash), y: pet.squash, anchor: .bottom)
                    .offset(y: pet.jump - hop)
                    .background(alignment: .bottom) {
                        Ellipse().fill(MongleColors.ink.opacity(0.12)).frame(width: 70, height: 10).offset(y: 6)
                    }
                    .onTapGesture { listen() }
                    .accessibilityAddTraits(.isButton)
                    .accessibilityHint("눌러서 말하기")
            }
            .fixedSize()
            .position(x: pet.pos.x, y: pet.pos.y - 20)
        }
    }

    private var shelf: some View {
        HStack(spacing: 10) {
            ForEach(Commands.shelf) { app in
                Button {
                    Task { await openApp(app.id, line: nil) }
                } label: {
                    VStack(spacing: 6) {
                        Image(systemName: app.symbol)
                            .font(.system(size: 22, weight: .medium))
                            .foregroundStyle(MongleColors.green)
                            .frame(width: 56, height: 56)
                            .background(RoundedRectangle(cornerRadius: 15, style: .continuous).fill(MongleColors.ivory)
                                .shadow(color: MongleColors.ink.opacity(0.08), radius: 4, y: 2))
                        Text(app.name).font(.system(size: 12)).foregroundStyle(MongleColors.ink)
                    }
                    .rotationEffect(.degrees(pet.bonkedTile == app.id ? -6 : 0))
                    .scaleEffect(pet.bonkedTile == app.id ? 0.9 : 1)
                    .animation(.easeOut(duration: 0.12), value: pet.bonkedTile)
                }
                .buttonStyle(.plain)
                .frame(maxWidth: .infinity)
                .background(GeometryReader { g in
                    Color.clear.preference(key: TileFrameKey.self, value: [app.id: g.frame(in: .named("screen"))])
                })
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
    }

    private var inputBar: some View {
        HStack(spacing: 10) {
            TextField("몽글이에게 말하기", text: $input)
                .focused($typing)
                .submitLabel(.send)
                .onSubmit { let t = input; input = ""; handle(t) }
                .padding(.horizontal, 18)
                .frame(height: 48)
                .background(Capsule().fill(MongleColors.ivory))
            Button { listen() } label: {
                Image(systemName: voice.listening ? "waveform" : "mic.fill")
                    .font(.system(size: 19, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(Circle().fill(voice.listening ? MongleColors.cheek : MongleColors.green))
            }
            .accessibilityLabel("말로 하기")
        }
        .padding(.horizontal, 14)
        .padding(.bottom, 8)
    }

    private func confirmCard(_ c: MongleCommand) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("\(c.recipient)에게 이렇게 보낼까요?").font(.system(size: 16, weight: .semibold))
            Text("“\(c.message)”").font(.system(size: 16)).lineSpacing(3)
            HStack(spacing: 8) {
                Button("보내기") { Task { await sendKakao(c) } }.buttonStyle(PillButton(primary: true))
                Button("고치기") { input = c.message; confirm = nil; editingFor = c.recipient; typing = true }.buttonStyle(PillButton(primary: false))
                Button("취소") { confirm = nil; pet.busy = false; pet.say("보내지 않았어요", for: 2) }.buttonStyle(PillButton(primary: false))
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(MongleColors.ivory)
            .shadow(color: MongleColors.ink.opacity(0.1), radius: 10, y: 4))
        .transition(.opacity.combined(with: .move(edge: .bottom)))
    }

    @State private var editingFor: String? = nil

    // ---------- 동작 ----------
    private func listen() {
        if voice.listening { voice.finish(); return }
        Task {
            guard await voice.requestPermissions() else {
                pet.setFace(.sad, for: 3)
                pet.say("마이크와 음성 인식을 허용해 주세요. 설정 앱에서 바꿀 수 있어요.", for: 4)
                return
            }
            pet.busy = true
            pet.say("듣고 있어요")
            voice.start { text in
                pet.busy = false
                if text.isEmpty { pet.bubble = nil } else { handle(text) }
            }
        }
    }

    private func handle(_ raw: String) {
        let text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        if let who = editingFor {
            editingFor = nil
            withAnimation(.easeOut(duration: 0.2)) { confirm = MongleCommand(action: .kakaoMessage, recipient: who, message: text) }
            return
        }
        if let cmd = Commands.parse(text) { Task { await run(cmd, reply: nil) }; return }
        guard Keychain.apiKey != nil else {
            pet.setFace(.think, for: 3)
            reply("대화는 설정에서 API 키를 넣으면 할 수 있어요. 앱 열기·검색·카톡은 지금도 돼요.")
            return
        }
        pet.setFace(.think)
        pet.say("생각 중")
        Task {
            history.append(["role": "user", "content": text])
            do {
                let out = try await Brain.ask(history: Array(history.suffix(8)))
                history.append(["role": "assistant", "content": out.action == "kakao_message" ? "(카카오톡 보내기 확인을 띄움)" : out.reply])
                let cmd = MongleCommand(action: MongleCommand.Action(rawValue: out.action) ?? .none, app: out.app,
                                        query: out.query, recipient: out.recipient, message: out.message)
                pet.setFace(MongleFace(rawValue: out.face) ?? .happy, for: 2.5)
                await run(cmd, reply: out.reply)
            } catch {
                history.removeLast()
                pet.setFace(.sad, for: 3)
                switch error as? BrainError {
                case .badKey: reply("API 키가 맞지 않아요. 설정에서 다시 넣어 주세요.")
                case .rateLimited: reply("요청이 많아 잠깐 쉬어야 해요. 조금 뒤에 불러 주세요.")
                case .network: reply("인터넷 연결을 확인해 주세요.")
                case .refused: reply("그 부탁은 도와드리기 어려워요.")
                default: reply("지금은 대답이 어려워요. 잠시 뒤에 다시 불러 주세요.")
                }
            }
        }
    }

    private func reply(_ text: String) {
        pet.say(text, for: max(3.5, Double(text.count) * 0.16))
        voice.speak(text)
    }

    private func run(_ cmd: MongleCommand, reply line: String?) async {
        switch cmd.action {
        case .openApp:
            await openApp(cmd.app, line: line)
        case .webSearch:
            let app = cmd.app.isEmpty ? "safari" : cmd.app
            reply(line ?? "‘\(cmd.query)’ 검색할게요")
            await pet.jumpAndBonk(app == "chrome" || app == "youtube" || app == "naver" ? app : "safari")
            if let url = Commands.searchURL(app: app, query: cmd.query) { openURL(url) }
        case .kakaoMessage:
            if cmd.recipient.isEmpty || cmd.message.isEmpty {
                reply(line ?? "누구에게 뭐라고 보낼지 다시 말해 주세요.")
            } else {
                pet.busy = true
                pet.setFace(.listen)
                voice.speak("\(cmd.recipient)에게 이렇게 보낼까요?")
                withAnimation(.easeOut(duration: 0.2)) { confirm = cmd }
            }
        case .none:
            reply(line ?? "몽글")
        }
    }

    private func openApp(_ id: String, line: String?) async {
        guard let app = Commands.shelf.first(where: { $0.id == id }) else { return }
        if let line { reply(line) }
        await pet.jumpAndBonk(id)
        if let url = URL(string: app.url) {
            UIApplication.shared.open(url) { ok in
                if !ok { pet.say("\(app.name) 앱이 설치되어 있지 않아요", for: 3) }
            }
        }
    }

    private func sendKakao(_ c: MongleCommand) async {
        withAnimation(.easeOut(duration: 0.2)) { confirm = nil }
        // 몽글이 키보드가 읽어 갈 수 있게 복사 (자동 전송은 하지 않음)
        UIPasteboard.general.string = c.message
        reply("\(c.recipient) 대화방을 열고 몽글이 키보드로 바꿔 주세요. 제가 자판을 밟아서 써 드릴게요.")
        await pet.jumpAndBonk("kakaotalk")
        if let url = URL(string: "kakaotalk://") { openURL(url) }
        pet.busy = false
    }
}

struct TileFrameKey: PreferenceKey {
    static var defaultValue: [String: CGRect] = [:]
    static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) {
        value.merge(nextValue(), uniquingKeysWith: { $1 })
    }
}

struct PillButton: ButtonStyle {
    var primary: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 15, weight: .semibold))
            .foregroundStyle(primary ? Color.white : MongleColors.ink)
            .padding(.horizontal, 18)
            .frame(height: 40)
            .background(Capsule().fill(primary ? MongleColors.green : Color.black.opacity(0.07)))
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    }
}
