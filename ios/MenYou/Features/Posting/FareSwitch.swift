import SwiftUI
import Vision

extension Fare {
    private static let sure: Float = 0.4, glassy: Set = ["drink", "drinking_glass"]

    static func guess(from picture: CGImage?) async -> Fare {
        guard let picture else { return .food }
        return await Task.detached(priority: .utility) {
            let look = VNClassifyImageRequest()
            try? VNImageRequestHandler(cgImage: picture).perform([look])
            let seen = look.results ?? []
            func most(_ names: Set<String>) -> Float { seen.filter { names.contains($0.identifier) }.map(\.confidence).max() ?? 0 }
            return most(glassy) > max(sure, most(["food"])) ? .drink : .food
        }.value
    }
}

struct FareSwitch: View {
    let serving: Serving

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Fare.allCases, id: \.self) { fare in
                let on = serving.fare == fare
                Button { serving.pick(fare) } label: {
                    Text(fare.name).font(.archivo(14, 600)).foregroundStyle(on ? .paper : Color.ink)
                        .padding(.horizontal, 13).frame(minHeight: 32).background(on ? Color.ink : .clear, in: .capsule).padding(.vertical, 6).contentShape(.rect)
                }
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .background { Capsule().fill(Color.paper.opacity(0.6)).padding(.vertical, 4) }
        .buttonStyle(.plain).animation(.easeOut(duration: 0.15), value: serving.fare).sensoryFeedback(.selection, trigger: serving.fare)
        .accessibilityElement(children: .contain).accessibilityLabel("Food or drink")
    }
}
