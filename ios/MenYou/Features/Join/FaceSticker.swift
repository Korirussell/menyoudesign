import CoreImage
import CoreImage.CIFilterBuiltins
import Vision

struct SnappedHead {
    let photo: CGImage
    let person: CGImage
    let level: CGAffineTransform
    let mouth: CGFloat
    let jaw: [CGPoint]
}

enum FaceSticker {
    static let page = CGSize(width: 600, height: 582)
    private static let mouthFromTop = 0.72, hairFromTop = 0.13
    private static let whiteEdge = 14.0, inkEdge = 18.0, smoothing = 9.0
    private static let reach = 4.0, grain = 120.0
    private static var board: Int { Int(reach * 2 * grain) }
    private static let gray = CGColorSpaceCreateDeviceGray(), kitchen = CIContext()

    static func find(in photo: CGImage) -> SnappedHead? {
        let handler = VNImageRequestHandler(cgImage: photo), faces = VNDetectFaceLandmarksRequest(), people = VNGeneratePersonInstanceMaskRequest(), anyone = VNGeneratePersonSegmentationRequest()
        anyone.qualityLevel = .accurate
        guard (try? handler.perform([faces])) != nil,
              let face = faces.results?.max(by: { $0.boundingBox.width < $1.boundingBox.width }),
              let marks = face.landmarks, let jaw = marks.faceContour, let lips = marks.innerLips ?? marks.outerLips,
              let left = marks.leftPupil ?? marks.leftEye, let right = marks.rightPupil ?? marks.rightEye else { return nil }
        let size = CGSize(width: photo.width, height: photo.height)
        func middle(_ part: VNFaceLandmarkRegion2D) -> CGPoint {
            let dots = part.pointsInImage(imageSize: size), sum = dots.reduce(CGPoint.zero) { CGPoint(x: $0.x + $1.x, y: $0.y + $1.y) }
            return CGPoint(x: sum.x / CGFloat(dots.count), y: sum.y / CGFloat(dots.count))
        }
        let eyes = [middle(left), middle(right)].sorted { $0.x < $1.x }, apart = hypot(eyes[1].x - eyes[0].x, eyes[1].y - eyes[0].y)
        guard apart > size.width / 40 else { return nil }
        let level = CGAffineTransform(scaleX: 1 / apart, y: 1 / apart).rotated(by: -atan2(eyes[1].y - eyes[0].y, eyes[1].x - eyes[0].x)).translatedBy(x: -(eyes[0].x + eyes[1].x) / 2, y: -(eyes[0].y + eyes[1].y) / 2)

        var cut: CVPixelBuffer?
        if (try? handler.perform([people])) != nil, let found = people.results?.first, let one = instance(at: face.boundingBox, in: found) {
            cut = try? found.generateScaledMaskForImage(forInstances: one, from: handler)
        }
        let other = (try? handler.perform([anyone])) == nil ? nil : anyone.results?.first?.pixelBuffer
        let masks = [cut, other].compactMap { $0 }.map(CIImage.init(cvPixelBuffer:)).map { $0.transformed(by: CGAffineTransform(scaleX: size.width / $0.extent.width, y: size.height / $0.extent.height)) }
        guard let sure = masks.first.map({ masks.dropFirst().reduce($0) { $0.applyingFilter("CIDarkenBlendMode", parameters: [kCIInputBackgroundImageKey: $1]) } }),
              let person = kitchen.createCGImage(sure, from: CGRect(origin: .zero, size: size), format: .L8, colorSpace: gray) else { return nil }
        return SnappedHead(photo: photo, person: person, level: level, mouth: middle(lips).applying(level).y, jaw: jaw.pointsInImage(imageSize: size).map { $0.applying(level) }.sorted { $0.x < $1.x })
    }

    static func pair(closed: SnappedHead, open: SnappedHead) -> (closed: CGImage, open: CGImage)? {
        let longHair = hasLongHair(closed) || hasLongHair(open)
        guard let shut = shape(of: closed, longHair: longHair), let wide = shape(of: open, longHair: longHair) else { return nil }
        let all = shut.box.union(wide.box), below = page.height * (1 - mouthFromTop), mouth = closed.mouth
        let size = min((mouthFromTop - hairFromTop) * page.height / (shut.box.maxY - mouth), (page.width - inkEdge * 2) / all.width, (below - inkEdge - 5) / (mouth - all.minY), (page.height - below - inkEdge) / (all.maxY - mouth))
        let place = CGAffineTransform(translationX: page.width / 2, y: below).scaledBy(x: size, y: size).translatedBy(x: -all.midX, y: -mouth)
        guard let first = sticker(closed, shut.mask, place), let second = sticker(open, wide.mask, place) else { return nil }
        return (first, second)
    }

    private static func instance(at face: CGRect, in found: VNInstanceMaskObservation) -> IndexSet? {
        let mask = found.instanceMask
        CVPixelBufferLockBaseAddress(mask, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
        guard let dots = CVPixelBufferGetBaseAddress(mask)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let w = CVPixelBufferGetWidth(mask), h = CVPixelBufferGetHeight(mask), row = CVPixelBufferGetBytesPerRow(mask)
        let x = min(w - 1, max(0, Int(face.midX * CGFloat(w)))), y = min(h - 1, max(0, Int((1 - face.midY) * CGFloat(h))))
        let one = Int(dots[y * row + x])
        return one == 0 ? nil : IndexSet(integer: one)
    }

    private static func hasLongHair(_ head: SnappedHead) -> Bool {
        guard let first = head.jaw.first, let last = head.jaw.last, let chin = head.jaw.map(\.y).min(), let table = leveled(head) else { return false }
        let dots = table.data!.assumingMemoryBound(to: UInt8.self), row = table.bytesPerRow
        func filled(from x: CGFloat) -> Double {
            var full = 0, all = 0
            for px in spot(x)..<spot(x + 0.4) { for py in spot(chin)..<spot(head.mouth) where px >= 0 && px < board && py >= 0 && py < board {
                all += 1
                if dots[(board - 1 - py) * row + px] > 127 { full += 1 }
            } }
            return Double(full) / Double(max(1, all))
        }
        return max(filled(from: first.x - 0.5), filled(from: last.x + 0.1)) > 0.3
    }

    private static func spot(_ x: CGFloat) -> Int { Int((x + reach) * grain) }

    private static func leveled(_ head: SnappedHead) -> CGContext? {
        guard let table = CGContext(data: nil, width: board, height: board, bitsPerComponent: 8, bytesPerRow: 0, space: gray, bitmapInfo: 0) else { return nil }
        table.concatenate(CGAffineTransform(scaleX: grain, y: grain).translatedBy(x: reach, y: reach))
        table.concatenate(head.level)
        table.draw(head.person, in: CGRect(x: 0, y: 0, width: head.photo.width, height: head.photo.height))
        table.concatenate(head.level.inverted())
        return table
    }

    private static func shape(of head: SnappedHead, longHair: Bool) -> (mask: CGImage, box: CGRect)? {
        guard let table = leveled(head), let first = head.jaw.first, let last = head.jaw.last, let chin = head.jaw.map(\.y).min() else { return nil }
        let middle = (first.x + last.x) / 2, bottom = chin - 0.09, brow = 0.4
        table.setFillColor(gray: 1, alpha: 1)
        table.addLines(between: head.jaw + [CGPoint(x: last.x, y: brow), CGPoint(x: first.x, y: brow)])
        table.fillPath()
        table.setFillColor(gray: 0, alpha: 1)
        let corners = head.jaw.filter { $0.y < head.mouth + 0.1 }
        if !longHair, let start = corners.first, let end = corners.last {
            let jaw = corners.map { CGPoint(x: middle + ($0.x - middle) * 1.06, y: $0.y - 0.09 * max(0, ($0.y - head.mouth) / (chin - head.mouth))) }
            table.addLines(between: [CGPoint(x: middle + (start.x - middle) * 1.06, y: start.y)] + jaw + [CGPoint(x: jaw.last!.x, y: end.y), CGPoint(x: jaw.last!.x, y: -reach), CGPoint(x: jaw[0].x, y: -reach)])
            table.fillPath()
        }
        let head = CGMutablePath(), width = 2.4, height = 3.4
        head.move(to: CGPoint(x: middle - width, y: brow))
        head.addCurve(to: CGPoint(x: middle, y: height), control1: CGPoint(x: middle - width, y: height * 0.7), control2: CGPoint(x: middle - width * 0.6, y: height))
        head.addCurve(to: CGPoint(x: middle + width, y: brow), control1: CGPoint(x: middle + width * 0.6, y: height), control2: CGPoint(x: middle + width, y: height * 0.7))
        head.addCurve(to: CGPoint(x: middle, y: bottom), control1: CGPoint(x: middle + width, y: bottom * 0.7), control2: CGPoint(x: middle + width * 0.6, y: bottom))
        head.addCurve(to: CGPoint(x: middle - width, y: brow), control1: CGPoint(x: middle - width * 0.6, y: bottom), control2: CGPoint(x: middle - width, y: bottom * 0.7))
        table.addRect(CGRect(x: -reach, y: -reach, width: reach * 2, height: reach * 2))
        table.addPath(head)
        table.fillPath(using: .evenOdd)
        guard let box = keepOnlyFace(in: table), let mask = table.makeImage() else { return nil }
        return (mask, box)
    }

    private static func keepOnlyFace(in table: CGContext) -> CGRect? {
        let dots = table.data!.assumingMemoryBound(to: UInt8.self), row = table.bytesPerRow, side = board
        var seen = [Bool](repeating: false, count: side * side), next = [side * side / 2 + side / 2], minX = side, maxX = 0, minY = side, maxY = 0
        guard dots[side / 2 * row + side / 2] > 127 else { return nil }
        seen[next[0]] = true
        while let at = next.popLast() {
            let x = at % side, y = at / side
            (minX, maxX, minY, maxY) = (min(minX, x), max(maxX, x), min(minY, y), max(maxY, y))
            for (nx, ny) in [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)] where nx >= 0 && ny >= 0 && nx < side && ny < side && !seen[ny * side + nx] && dots[ny * row + nx] > 127 {
                seen[ny * side + nx] = true
                next.append(ny * side + nx)
            }
        }
        for y in 0..<side { for x in 0..<side { dots[y * row + x] = seen[y * side + x] ? 255 : 0 } }
        return CGRect(x: Double(minX) / grain - reach, y: reach - Double(maxY + 1) / grain, width: Double(maxX - minX) / grain, height: Double(maxY - minY) / grain)
    }

    private static func sticker(_ head: SnappedHead, _ mask: CGImage, _ place: CGAffineTransform) -> CGImage? {
        let frame = CGRect(origin: .zero, size: page), blank = CIImage(color: .black).cropped(to: frame)
        let onBoard = CGAffineTransform(translationX: -reach, y: -reach).scaledBy(x: 1 / grain, y: 1 / grain)
        let head = (CIImage(cgImage: head.photo).transformed(by: head.level.concatenating(place)), crisp(CIImage(cgImage: mask).transformed(by: onBoard.concatenating(place)).composited(over: blank).cropped(to: frame), blur: 2.5))
        let edge = grown(grown(head.1, by: whiteEdge + smoothing), by: -smoothing)
        let clear = CIImage(color: .clear).cropped(to: frame), white = CIImage(color: .white).cropped(to: frame), ink = CIImage(color: CIColor(red: 0.102, green: 0.102, blue: 0.102)).cropped(to: frame)
        let done = blend(head.0, over: blend(white, over: blend(ink, over: clear, crisp(grown(edge, by: inkEdge - whiteEdge), blur: 1.5)), crisp(edge, blur: 1.5)), head.1)
        return kitchen.createCGImage(done.cropped(to: frame), from: frame, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    }

    private static func grown(_ mask: CIImage, by radius: Double) -> CIImage {
        mask.clampedToExtent().applyingFilter(radius > 0 ? "CIMorphologyMaximum" : "CIMorphologyMinimum", parameters: [kCIInputRadiusKey: abs(radius)]).cropped(to: mask.extent)
    }

    private static func crisp(_ mask: CIImage, blur: Double) -> CIImage {
        let soft = mask.clampedToExtent().applyingGaussianBlur(sigma: blur).cropped(to: mask.extent), steep = 2.5
        let up = CIFilter.colorMatrix()
        up.inputImage = soft
        (up.rVector, up.gVector, up.bVector) = (CIVector(x: steep), CIVector(x: steep), CIVector(x: steep))
        up.biasVector = CIVector(x: 0.5 - steep / 2, y: 0.5 - steep / 2, z: 0.5 - steep / 2, w: 0)
        return up.outputImage!.applyingFilter("CIColorClamp").cropped(to: mask.extent)
    }

    private static func blend(_ top: CIImage, over under: CIImage, _ mask: CIImage) -> CIImage {
        let mix = CIFilter.blendWithMask()
        (mix.inputImage, mix.backgroundImage, mix.maskImage) = (top, under, mask)
        return mix.outputImage!
    }
}
