import SwiftUI

struct VisitScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        ZStack {
            switch app.visit {
            case .myCode: MyCodeScreen()
            case .scan: ScanScreen()
            case .newGroup: NewGroupScreen()
            case .group(let id): GroupScreen(id: id)
            case nil: Color.clear
            }
            ToastView(text: app.toast)
        }
    }
}
