import AVFoundation

@MainActor
final class CodeReader: NSObject, AVCaptureMetadataOutputObjectsDelegate {
    let camera = Camera(.back)
    var onCode: (String) -> Void = { _ in }
    private var isReading = false

    func start() async -> Bool {
        guard await camera.start() else { return false }
        guard !isReading else { return true }
        let output = AVCaptureMetadataOutput()
        guard camera.session.canAddOutput(output) else { return false }
        camera.session.addOutput(output)
        guard output.availableMetadataObjectTypes.contains(.qr) else { return false }
        output.setMetadataObjectsDelegate(self, queue: .main)
        output.metadataObjectTypes = [.qr]
        isReading = true
        return true
    }

    nonisolated func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput objects: [AVMetadataObject], from connection: AVCaptureConnection) {
        guard let words = objects.lazy.compactMap({ ($0 as? AVMetadataMachineReadableCodeObject)?.stringValue }).first else { return }
        MainActor.assumeIsolated { onCode(words) }
    }
}
