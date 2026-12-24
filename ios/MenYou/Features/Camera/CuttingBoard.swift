import SwiftUI

struct CuttingBoard: UIViewRepresentable {
    enum Tool: String, CaseIterable { case pick = "Tap a thing", erase = "Erase", add = "Bring back" }
    enum Touch { case stroke([CGPoint], radius: Double), tap(CGPoint) }
    let photo: UIImage
    let mask: CutMask
    let edit, fresh: Int
    let tool: Tool
    let brush: Double
    let feel: (Touch) -> Void

    func makeUIView(context: Context) -> Board { Board(photo) }

    func updateUIView(_ board: Board, context: Context) {
        (board.feel, board.tool, board.brush) = (feel, tool, brush)
        board.accessibilityValue = "\(Int((mask.kept * 100).rounded()))% kept"
        if board.edit != edit {
            board.edit = edit
            board.show(mask.stencil)
        }
        if board.fresh != fresh {
            board.fresh = fresh
            board.zoom = Zoom()
        }
    }

    final class Board: UIView {
        var feel: (Touch) -> Void = { _ in }
        var tool = Tool.pick, brush = 22.0, edit = -1, fresh = 0
        var zoom = Zoom() { didSet { still { table.setAffineTransform(zoom.transform) } } }

        private let table = CALayer(), sheet = CALayer(), faded = CALayer(), whole = CALayer(), stencil = CALayer()
        private let live = CALayer(), liveFood = CALayer(), stroke = CAShapeLayer(), ring = CAShapeLayer(), halo = CAShapeLayer()
        private let ratio: CGSize
        private var fingers: [UITouch] = []
        private var pinched = false
        private var last = (CGPoint.zero, 1.0)
        private var line: [CGPoint] = []
        private var slowest = 0.0
        private static let aboveFinger = 54.0, fade: Float = 0.4

        init(_ photo: UIImage) {
            ratio = photo.size
            super.init(frame: .zero)
            isMultipleTouchEnabled = true
            isAccessibilityElement = true
            accessibilityLabel = "Your photo"
            accessibilityTraits = [.image, .allowsDirectInteraction]
            clipsToBounds = true
            table.anchorPoint = .zero
            for back in [sheet, live] { back.backgroundColor = UIColor(Color.pen).cgColor }
            for food in [faded, whole, liveFood] { food.contents = photo.cgImage }
            faded.opacity = Self.fade
            whole.mask = stencil
            live.mask = stroke
            live.isHidden = true
            (stroke.fillColor, stroke.strokeColor, stroke.lineCap, stroke.lineJoin) = (nil, UIColor.black.cgColor, .round, .round)
            (halo.fillColor, halo.strokeColor, halo.lineWidth) = (nil, UIColor.white.cgColor, 4)
            (ring.fillColor, ring.strokeColor, ring.lineWidth) = (UIColor.white.withAlphaComponent(0.25).cgColor, UIColor(Color.pen).cgColor, 1.6)
            layer.addSublayer(table)
            table.addSublayer(sheet)
            live.addSublayer(liveFood)
            [faded, whole, live].forEach(sheet.addSublayer)
            [halo, ring].forEach { layer.addSublayer($0); $0.isHidden = true }
        }

        required init?(coder: NSCoder) { nil }

        override func layoutSubviews() {
            super.layoutSubviews()
            let fit = min(bounds.width / ratio.width, bounds.height / ratio.height), size = CGSize(width: ratio.width * fit, height: ratio.height * fit)
            still {
                table.bounds = bounds
                table.position = .zero
                sheet.frame = CGRect(x: (bounds.width - size.width) / 2, y: (bounds.height - size.height) / 2, width: size.width, height: size.height)
                for one in [faded, whole, stencil, live, liveFood, stroke] { one.frame = sheet.bounds }
            }
        }

        func show(_ cut: CGImage?) {
            still {
                stencil.contents = cut
                live.isHidden = true
            }
        }

        private func still(_ work: () -> Void) {
            CATransaction.begin()
            CATransaction.setDisableActions(true)
            work()
            CATransaction.commit()
        }

        private func onSheet(_ finger: CGPoint) -> CGPoint { sheet.convert(CGPoint(x: finger.x, y: finger.y - Self.aboveFinger), from: layer) }
        private func share(_ spot: CGPoint) -> CGPoint { CGPoint(x: spot.x / sheet.bounds.width, y: spot.y / sheet.bounds.height) }

        private func start(at finger: CGPoint) {
            guard tool != .pick else { return }
            slowest = 0
            line = [onSheet(finger)]
            still {
                liveFood.opacity = tool == .add ? 1 : Self.fade
                stroke.lineWidth = brush * 2 / zoom.scale
                live.isHidden = false
            }
            trace(finger)
        }

        private func trace(_ finger: CGPoint) {
            let path = CGMutablePath(), circle = CGPath(ellipseIn: CGRect(x: finger.x - brush, y: finger.y - Self.aboveFinger - brush, width: brush * 2, height: brush * 2), transform: nil)
            path.addLines(between: line.count > 1 ? line : [line[0], CGPoint(x: line[0].x + 0.01, y: line[0].y)])
            still {
                stroke.path = path
                for one in [halo, ring] { (one.path, one.isHidden) = (circle, false) }
            }
        }

        private func finish(kept: Bool) {
            still { [halo, ring].forEach { $0.isHidden = true } }
            guard !line.isEmpty else { return }
            Stopwatch.note("slowest brush move", slowest)
            if kept { feel(.stroke(line.map(share), radius: brush / zoom.scale / sheet.bounds.width)) } else { still { live.isHidden = true } }
            line = []
        }

        private var grip: (CGPoint, Double) {
            let a = fingers[0].location(in: self), b = fingers[1].location(in: self)
            return (CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2), max(1, hypot(a.x - b.x, a.y - b.y)))
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
            fingers += touches
            if fingers.count == 1 { start(at: fingers[0].location(in: self)) } else if fingers.count == 2 {
                finish(kept: false)
                pinched = true
                last = grip
            }
        }

        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
            let began = CACurrentMediaTime()
            if fingers.count >= 2 {
                let now = grip
                zoom.pinch(by: now.1 / last.1, from: last.0, to: now.0, in: bounds.size)
                last = now
            } else if !pinched, !line.isEmpty, let finger = fingers.first {
                line += (event?.coalescedTouches(for: finger) ?? [finger]).map { onSheet($0.preciseLocation(in: self)) }
                trace(finger.location(in: self))
            }
            slowest = max(slowest, CACurrentMediaTime() - began)
        }

        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches, kept: true) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches, kept: false) }

        private func lift(_ touches: Set<UITouch>, kept: Bool) {
            if !pinched, let finger = fingers.first {
                if tool != .pick { finish(kept: kept) } else if kept { feel(.tap(share(sheet.convert(finger.location(in: self), from: layer)))) }
            }
            fingers.removeAll(where: touches.contains)
            if fingers.count >= 2 { last = grip }
            if fingers.isEmpty { pinched = false }
        }
    }
}

struct Zoom {
    private(set) var scale = 1.0, slide = CGSize.zero

    var transform: CGAffineTransform { CGAffineTransform(a: scale, b: 0, c: 0, d: scale, tx: slide.width, ty: slide.height) }

    mutating func pinch(by grow: Double, from: CGPoint, to: CGPoint, in space: CGSize) {
        let new = min(6, max(1, scale * grow)), real = new / scale
        slide.width = min(0, max(space.width * (1 - new), to.x - (from.x - slide.width) * real))
        slide.height = min(0, max(space.height * (1 - new), to.y - (from.y - slide.height) * real))
        scale = new
    }
}
