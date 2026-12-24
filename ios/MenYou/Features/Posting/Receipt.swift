import UIKit
import Vision

struct Receipt {
    var from = "", total = ""
    private static let money = /[$€£]?\s?\d{1,4}[.,]\d{2}\b/, sums = ["total", "amount due", "balance due", "amount"], notSums = ["subtotal", "sub total", "sub-total", "tax", "tip", "savings", "discount"]
    private static let sameLine = 0.6, notPlaces = ["receipt", "welcome", "thank", "order", "table", "server", "guest", "check", "invoice"]

    private struct Line { let words: String, box: CGRect }

    static func read(_ photo: UIImage) async -> Receipt {
        guard let picture = photo.cgImage else { return Receipt() }
        return await Task.detached(priority: .userInitiated) {
            let ask = VNRecognizeTextRequest()
            ask.recognitionLevel = .accurate
            ask.usesLanguageCorrection = false
            try? VNImageRequestHandler(cgImage: picture).perform([ask])
            let lines = (ask.results ?? []).compactMap { seen in seen.topCandidates(1).first.map { Line(words: $0.string, box: seen.boundingBox) } }
            return find(in: lines.sorted { $0.box.midY > $1.box.midY })
        }.value
    }

    private static func find(in lines: [Line]) -> Receipt {
        var receipt = Receipt()
        let rows = lines.map { line in (line: line, whole: lines.filter { abs($0.box.midY - line.box.midY) < line.box.height * sameLine }.sorted { $0.box.minX < $1.box.minX }.map(\.words).joined(separator: " ")) }
        let summed = rows.filter { row in
            let words = row.line.words.lowercased()
            return sums.contains(where: words.contains) && !notSums.contains(where: words.contains)
        }
        let found = summed.compactMap { price(in: $0.whole) }.last ?? rows.filter { row in !notSums.contains(where: row.whole.lowercased().contains) }.compactMap { price(in: $0.whole) }.max { worth($0) < worth($1) }
        receipt.total = found ?? ""
        let top = lines.prefix { price(in: $0.words) == nil }.prefix(4).filter { line in
            let words = line.words.lowercased()
            return line.words.count(where: \.isLetter) >= 3 && line.words.count(where: \.isNumber) <= 2 && !notPlaces.contains(where: words.contains)
        }
        receipt.from = String((top.max { $0.box.height < $1.box.height }?.words ?? "").prefix(Serving.longestPlace))
        return receipt
    }

    private static func price(in words: String) -> String? {
        words.matches(of: money).last.map { written(String($0.output)) }
    }

    static func written(_ total: String) -> String {
        let total = total.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: " ", with: "")
        return total.first?.isNumber == true ? (Locale.current.currencySymbol ?? "$") + total : total
    }

    private static func worth(_ total: String) -> Double { Double(total.filter { $0.isNumber || $0 == "." || $0 == "," }.replacingOccurrences(of: ",", with: ".")) ?? 0 }
}
