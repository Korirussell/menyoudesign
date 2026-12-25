#if DEBUG
import UIKit

extension AppState {
    var standsIn: Bool {
        #if targetEnvironment(simulator)
        kitchen is SampleKitchen || isMadeUp
        #else
        kitchen is SampleKitchen
        #endif
    }
}

extension SampleKitchen {
    static func cut(_ photo: UIImage) async -> Shot {
        await Task.detached {
            let things = ["sample-thing-plate", "sample-thing-tray"].compactMap { UIImage(named: $0)?.cgImage }
            var shot = CutOut.cut(photo, along: things.first)
            shot.things = Task { things.compactMap { CutMask($0) } }
            return shot
        }.value
    }

    func giveOldFaces(to friends: [String]) {
        for who in friends {
            for open in [true, false] { faces["faces/\(who)-\(open ? "open" : "closed")"] = FaceCut.oval(from: Self.selfie(open: open)).pngData() }
        }
    }

    static func photo(of kind: Setting.Kind) -> UIImage {
        kind == .receipt ? receipt : selfie(open: true)
    }

    private static var receipt: UIImage {
        UIGraphicsImageRenderer(size: CGSize(width: 716, height: 880)).image { page in
            UIColor.brown.setFill()
            page.fill(CGRect(x: 0, y: 0, width: 716, height: 880))
            UIColor.white.setFill()
            page.fill(CGRect(x: 120, y: 60, width: 470, height: 760))
            func write(_ words: String, _ size: Double, x: Double, y: Double) { (words as NSString).draw(at: CGPoint(x: x, y: y), withAttributes: [.font: UIFont.monospacedSystemFont(ofSize: size, weight: .medium), .foregroundColor: UIColor.black]) }
            write("Juniper Cafe", 44, x: 190, y: 100)
            for (i, row) in [("1 croffle", "7.50"), ("1 flat white", "5.25"), ("SUBTOTAL", "12.75"), ("TAX", "1.02"), ("TOTAL", "13.77"), ("CARD", "**** 4821")].enumerated() {
                write(row.0, 28, x: 150, y: 230 + Double(i) * 75)
                write(row.1, 28, x: 410, y: 230 + Double(i) * 75)
            }
            write("THANK YOU!", 28, x: 260, y: 730)
        }
    }

    static func selfie(open: Bool) -> UIImage { UIImage(named: open ? "sample-selfie-open.jpg" : "sample-selfie-closed.jpg")! }
}
#endif
