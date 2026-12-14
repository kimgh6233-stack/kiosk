import SwiftUI

// 몽글이 그림 (웹 버전 SVG와 같은 좌표: viewBox 0 10 200 185)
enum MongleFace: String, CaseIterable {
    case idle, listen, think, happy, sad, surprised
}

private extension Color {
    init(hex: UInt32, alpha: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xff) / 255,
                  green: Double((hex >> 8) & 0xff) / 255,
                  blue: Double(hex & 0xff) / 255,
                  opacity: alpha)
    }
}

enum MongleColors {
    static let body = Color(hex: 0xf6f1e7)
    static let belly = Color(hex: 0xe9e1d2)
    static let leafDark = Color(hex: 0x5fae80)
    static let leafLight = Color(hex: 0x7cc79a)
    static let stem = Color(hex: 0x9fd0b2)
    static let cheek = Color(hex: 0xee8a72)
    static let ink = Color(hex: 0x1d2420)
    static let green = Color(hex: 0x3f7d5a)
    static let ivory = Color(hex: 0xfbf8f1)
    static let paper = Color(hex: 0xf3eee3)
}

struct MongleCharacter: View {
    var face: MongleFace = .idle
    var blinking = false
    var sway: Double = 0          // 새싹 기울기(도)

    var body: some View {
        Canvas { ctx, size in
            // 200x185 좌표계를 화면 크기에 맞춤
            let s = min(size.width / 200, size.height / 185)
            ctx.translateBy(x: (size.width - 200 * s) / 2, y: (size.height - 185 * s) / 2 - 10 * s)
            ctx.scaleBy(x: s, y: s)

            // 새싹 (줄기 아래쪽을 축으로 살랑)
            var sprout = ctx
            let droop: Double = face == .sad ? 16 : 0
            sprout.translateBy(x: 101, y: 64)
            sprout.rotate(by: .degrees(sway + droop))
            sprout.translateBy(x: -101, y: -64)
            var stem = Path()
            stem.move(to: p(100, 66)); stem.addCurve(to: p(103, 36), control1: p(100, 52), control2: p(101, 44))
            sprout.stroke(stem, with: .color(MongleColors.stem), style: StrokeStyle(lineWidth: 5, lineCap: .round))
            var l1 = Path()
            l1.move(to: p(103, 40)); l1.addCurve(to: p(62, 32), control1: p(88, 22), control2: p(66, 24))
            l1.addCurve(to: p(103, 40), control1: p(70, 44), control2: p(90, 46)); l1.closeSubpath()
            sprout.fill(l1, with: .color(MongleColors.leafDark))
            var l2 = Path()
            l2.move(to: p(103, 38)); l2.addCurve(to: p(142, 24), control1: p(114, 18), control2: p(136, 16))
            l2.addCurve(to: p(103, 38), control1: p(136, 38), control2: p(116, 44)); l2.closeSubpath()
            sprout.fill(l2, with: .color(MongleColors.leafLight))

            // 몸
            var b = Path()
            b.move(to: p(100, 62))
            b.addCurve(to: p(170, 136), control1: p(150, 62), control2: p(172, 102))
            b.addCurve(to: p(100, 182), control1: p(168, 168), control2: p(140, 182))
            b.addCurve(to: p(30, 136), control1: p(60, 182), control2: p(32, 168))
            b.addCurve(to: p(100, 62), control1: p(28, 102), control2: p(50, 62))
            b.closeSubpath()
            ctx.fill(b, with: .color(MongleColors.body))
            var belly = Path()
            belly.move(to: p(42, 150))
            belly.addCurve(to: p(100, 180), control1: p(56, 172), control2: p(82, 180))
            belly.addCurve(to: p(158, 150), control1: p(118, 180), control2: p(144, 172))
            belly.addCurve(to: p(100, 176), control1: p(150, 166), control2: p(128, 176))
            belly.addCurve(to: p(42, 150), control1: p(72, 176), control2: p(50, 166))
            ctx.fill(belly, with: .color(MongleColors.belly))

            // 볼
            let cheekAlpha = face == .sad ? 0.45 : 0.8
            ctx.fill(ellipse(64, 134, 10, 6), with: .color(MongleColors.cheek.opacity(cheekAlpha)))
            ctx.fill(ellipse(136, 134, 10, 6), with: .color(MongleColors.cheek.opacity(cheekAlpha)))

            drawFace(&ctx)
        }
        .accessibilityLabel("몽글이")
    }

    private func drawFace(_ ctx: inout GraphicsContext) {
        let ink = GraphicsContext.Shading.color(MongleColors.ink)
        let shine = GraphicsContext.Shading.color(MongleColors.body)
        let line = StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round)
        switch face {
        case .idle:
            let ry: CGFloat = blinking ? 1.2 : 8.5
            ctx.fill(ellipse(80, 118, 6, ry), with: ink)
            ctx.fill(ellipse(120, 118, 6, ry), with: ink)
            ctx.stroke(quad(93, 131, 100, 138, 107, 131), with: ink, style: line)
        case .listen:
            ctx.fill(ellipse(80, 117, 7.6, 10.8), with: ink)
            ctx.fill(ellipse(120, 117, 7.6, 10.8), with: ink)
            ctx.fill(ellipse(82.6, 112.4, 2.4, 2.4), with: shine)
            ctx.fill(ellipse(122.6, 112.4, 2.4, 2.4), with: shine)
            ctx.fill(ellipse(100, 134, 3.6, 3), with: ink)
        case .think:
            ctx.fill(ellipse(83, 114, 5.6, 7.8), with: ink)
            ctx.fill(ellipse(123, 114, 5.6, 7.8), with: ink)
            ctx.stroke(quad(94, 133, 100, 131, 106, 133), with: ink, style: line)
            for (i, x) in [152.0, 166.0, 180.0].enumerated() {
                ctx.fill(ellipse(x, 56, 4.2, 4.2), with: .color(MongleColors.leafDark.opacity(0.35 + 0.2 * Double(i))))
            }
        case .happy:
            let eye = StrokeStyle(lineWidth: 3.6, lineCap: .round, lineJoin: .round)
            ctx.stroke(quad(72, 121, 80, 109, 88, 121), with: ink, style: eye)
            ctx.stroke(quad(112, 121, 120, 109, 128, 121), with: ink, style: eye)
            var m = Path()
            m.move(to: p(91, 129)); m.addQuadCurve(to: p(109, 129), control: p(100, 143))
            m.addQuadCurve(to: p(91, 129), control: p(100, 133)); m.closeSubpath()
            ctx.fill(m, with: ink)
        case .sad:
            var br = Path()
            br.move(to: p(71, 109)); br.addLine(to: p(87, 104))
            br.move(to: p(113, 104)); br.addLine(to: p(129, 109))
            ctx.stroke(br, with: ink, style: StrokeStyle(lineWidth: 2.8, lineCap: .round))
            ctx.fill(ellipse(80, 121, 5.4, 6.8), with: ink)
            ctx.fill(ellipse(120, 121, 5.4, 6.8), with: ink)
            ctx.stroke(quad(93, 137, 100, 130, 107, 137), with: ink, style: line)
        case .surprised:
            ctx.fill(ellipse(80, 116, 8, 8), with: ink)
            ctx.fill(ellipse(120, 116, 8, 8), with: ink)
            ctx.fill(ellipse(82.8, 113, 2.2, 2.2), with: shine)
            ctx.fill(ellipse(122.8, 113, 2.2, 2.2), with: shine)
            ctx.fill(ellipse(100, 137, 5, 6.2), with: ink)
        }
    }

    private func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }
    private func ellipse(_ cx: CGFloat, _ cy: CGFloat, _ rx: CGFloat, _ ry: CGFloat) -> Path {
        Path(ellipseIn: CGRect(x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2))
    }
    private func quad(_ x1: CGFloat, _ y1: CGFloat, _ cx: CGFloat, _ cy: CGFloat, _ x2: CGFloat, _ y2: CGFloat) -> Path {
        var path = Path()
        path.move(to: p(x1, y1))
        path.addQuadCurve(to: p(x2, y2), control: p(cx, cy))
        return path
    }
}

// 말풍선
struct SpeechBubble: View {
    var text: String
    var body: some View {
        Text(text)
            .font(.system(size: 15))
            .foregroundStyle(MongleColors.ink)
            .lineSpacing(3)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(MongleColors.ivory)
                    .shadow(color: MongleColors.ink.opacity(0.12), radius: 9, y: 4)
            )
    }
}
