import AVFoundation
import SwiftUI

@MainActor
final class Camera: NSObject {
    nonisolated(unsafe) let session = AVCaptureSession()
    private let position: AVCaptureDevice.Position
    private let output = AVCapturePhotoOutput()
    private let queue = DispatchQueue(label: "camera")
    private var ready = false
    private var waiting: CheckedContinuation<UIImage?, Never>?

    init(_ position: AVCaptureDevice.Position) { self.position = position }

    func start() async -> Bool {
        guard await AVCaptureDevice.requestAccess(for: .video), ready || setUp() else { return false }
        let session = session
        return await withCheckedContinuation { done in
            queue.async {
                session.startRunning()
                done.resume(returning: session.isRunning)
            }
        }
    }

    func stop() {
        let session = session
        queue.async { session.stopRunning() }
    }

    func snap() async -> UIImage? {
        guard session.isRunning, waiting == nil, output.connection(with: .video)?.isActive == true else { return nil }
        return await withCheckedContinuation {
            waiting = $0
            output.capturePhoto(with: AVCapturePhotoSettings(), delegate: self)
        }
    }

    private func setUp() -> Bool {
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: position), let input = try? AVCaptureDeviceInput(device: device) else { return false }
        session.beginConfiguration()
        defer { session.commitConfiguration() }
        session.sessionPreset = .photo
        guard session.canAddInput(input), session.canAddOutput(output) else { return false }
        session.addInput(input)
        session.addOutput(output)
        if let connection = output.connection(with: .video) {
            if connection.isVideoRotationAngleSupported(90) { connection.videoRotationAngle = 90 }
            if position == .front, connection.isVideoMirroringSupported {
                connection.automaticallyAdjustsVideoMirroring = false
                connection.isVideoMirrored = true
            }
        }
        ready = true
        return true
    }
}

extension Camera: AVCapturePhotoCaptureDelegate {
    nonisolated func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: (any Error)?) {
        let image = photo.fileDataRepresentation().flatMap { UIImage(data: $0) }
        Task { @MainActor in
            waiting?.resume(returning: image)
            waiting = nil
        }
    }
}

struct CameraView: UIViewRepresentable {
    static let window = CGSize(width: 358, height: 440)
    let camera: Camera

    final class Preview: UIView {
        override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
        var video: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
    }

    func makeUIView(context: Context) -> Preview {
        let view = Preview()
        view.backgroundColor = UIColor(Color.card)
        view.video.videoGravity = .resizeAspectFill
        view.video.session = camera.session
        return view
    }

    func updateUIView(_ view: Preview, context: Context) {}
}
