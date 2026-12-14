import SwiftUI

@main
struct MongleApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var key = ""
    @State private var saved = Keychain.apiKey != nil
    @AppStorage("voiceOn") private var voiceOn = true

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    SecureField(saved ? "저장된 키가 있어요" : "sk-ant-로 시작하는 키", text: $key)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    HStack {
                        Button("저장") { if !key.isEmpty { Keychain.apiKey = key; key = ""; saved = true } }
                        Spacer()
                        Button("지우기", role: .destructive) { Keychain.apiKey = nil; saved = false }
                    }
                } header: {
                    Text("Claude API 키")
                } footer: {
                    Text("아이폰 키체인(암호 저장소)에만 보관되고, 대화할 때만 Claude(Anthropic) 서버로 전송돼요. 키가 없어도 앱 열기·검색·카톡 입력은 쓸 수 있어요.")
                }

                Section {
                    Toggle("몽글이 목소리로 대답", isOn: $voiceOn)
                }

                Section {
                    Text("1. 설정 앱 > 일반 > 키보드 > 키보드 > 새로운 키보드 추가 > 몽글이")
                    Text("2. 추가한 몽글이를 눌러 '전체 접근 허용' 켜기 (몽글이가 정해 둔 문장을 읽어 가려면 필요)")
                    Text("3. 카톡 대화방 입력칸에서 지구본 키를 길게 눌러 몽글이 선택 → '쓰기'")
                } header: {
                    Text("몽글이 키보드 켜기")
                } footer: {
                    Text("몽글이는 글만 써 주고 전송은 하지 않아요. 전송 버튼은 직접 눌러 주세요.")
                }
            }
            .navigationTitle("설정")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("닫기") { dismiss() } } }
        }
    }
}
