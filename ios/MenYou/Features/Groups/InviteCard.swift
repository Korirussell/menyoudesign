import SwiftUI

struct InviteCard: View {
    @Environment(AppState.self) private var app
    let invite: Invite

    private var strangers: String {
        let names = invite.strangers.map(\.name)
        return names.isEmpty ? "You're already friends with everybody in it." : "Saying yes also makes you friends with \(names.formatted(.list(type: .and)))."
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text((invite.from.map { "\($0) wants you in \(invite.name)" } ?? "Join \(invite.name)").loose).font(Font(Archivo.giant(30))).tracking(-1.5).fixedSize(horizontal: false, vertical: true)
            HStack(spacing: -8) { ForEach(invite.people ?? []) { ChefHead(face: app.face(of: $0), size: 40) } }.padding(.top, 24).accessibilityHidden(true)
            Text(strangers).font(.archivo(15, 600)).lineSpacing(2).padding(.top, 12).padding(.bottom, 14)
            HStack(spacing: 8) {
                Button("I'm in") { app.answer(invite, yes: true) }.buttonStyle(Pill(hot: true)).accessibilityLabel("Join \(invite.name)")
                Button("No thanks") { app.answer(invite, yes: false) }.buttonStyle(Pill()).accessibilityLabel("Say no to \(invite.name)")
            }
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading)
        .background { Cloth(color: GroupScreen.cloth).clipShape(.rect(cornerRadius: 28)) }
        .overlay { RoundedRectangle(cornerRadius: 28).strokeBorder(Color.ink, lineWidth: 1.6) }
    }
}
