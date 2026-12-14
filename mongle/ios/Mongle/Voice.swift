import Foundation
import Speech
import AVFoundation

// 듣기(음성 인식)와 말하기(음성 출력)
@MainActor
final class Voice: NSObject, ObservableObject {
    @Published var listening = false
    @Published var partial = ""

    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "ko-KR"))
    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var onFinish: ((String) -> Void)?
    private var silenceTimer: Timer?
    private let synth = AVSpeechSynthesizer()

    func requestPermissions() async -> Bool {
        let speechOK = await withCheckedContinuation { (c: CheckedContinuation<Bool, Never>) in
            SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0 == .authorized) }
        }
        let micOK = await AVAudioApplication.requestRecordPermission()
        return speechOK && micOK
    }

    func start(onFinish: @escaping (String) -> Void) {
        guard !listening, let recognizer, recognizer.isAvailable else { onFinish(""); return }
        self.onFinish = onFinish
        partial = ""
        synth.stopSpeaking(at: .immediate)
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playAndRecord, mode: .measurement, options: [.duckOthers, .defaultToSpeaker])
            try session.setActive(true, options: .notifyOthersOnDeactivation)
        } catch { onFinish(""); return }

        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        if recognizer.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true } // 가능하면 폰 안에서만 처리
        request = req

        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak req] buf, _ in req?.append(buf) }
        engine.prepare()
        do { try engine.start() } catch { onFinish(""); return }
        listening = true

        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            Task { @MainActor in
                guard let self else { return }
                if let result {
                    self.partial = result.bestTranscription.formattedString
                    self.bumpSilence()
                    if result.isFinal { self.finish() }
                }
                if error != nil { self.finish() }
            }
        }
        bumpSilence()
    }

    // 1.6초 조용하면 말이 끝난 것으로 봄
    private func bumpSilence() {
        silenceTimer?.invalidate()
        silenceTimer = Timer.scheduledTimer(withTimeInterval: partial.isEmpty ? 5 : 1.6, repeats: false) { [weak self] _ in
            Task { @MainActor in self?.finish() }
        }
    }

    func finish() {
        guard listening else { return }
        listening = false
        silenceTimer?.invalidate()
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        task?.cancel()
        request = nil; task = nil
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.duckOthers])
        let text = partial
        onFinish?(text)
        onFinish = nil
    }

    func speak(_ text: String) {
        guard UserDefaults.standard.object(forKey: "voiceOn") as? Bool ?? true else { return }
        synth.stopSpeaking(at: .immediate)
        let u = AVSpeechUtterance(string: text.replacingOccurrences(of: "“", with: "").replacingOccurrences(of: "”", with: ""))
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("ko") }
        u.voice = voices.first(where: { $0.name.contains("Yuna") || $0.name.contains("유나") }) ?? voices.first
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 1.02
        synth.speak(u)
    }
}
