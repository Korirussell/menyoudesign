import SwiftUI

struct StickChef: View {
    enum Pose {
        case mic, carry
        var limbs: String {
            switch self {
            case .mic: "M20 2V22M20 22L13 38M20 22L27 38M20 8L28 12L24 2M20 8L10 18"
            case .carry: "M20 2V22M20 22L12 38M20 22L27 38M20 8L30 10L36 6M20 8L31 13L37 9"
            }
        }
    }
    let face: Face
    var mouth: Mouth?
    let size: CGFloat
    var pose = Pose.mic

    var body: some View {
        VStack(spacing: -size * 0.075) {
            ChefHead(face: face, size: size, mouth: mouth).zIndex(1)
            VectorPath(pose.limbs, in: CGSize(width: 40, height: 40)).stroke(Color.ink, style: StrokeStyle(lineWidth: size * 0.042, lineCap: .round, lineJoin: .round)).frame(width: size * 1.05, height: size * 1.05)
        }
    }
}
