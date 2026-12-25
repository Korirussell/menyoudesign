import SwiftUI

enum Contact {
    static let email = "koriirussell@gmail.com"
    static let mail = URL(string: "mailto:" + email)!
    static let privacy = URL(string: "https://korirussell.github.io/menyoudesign/privacy.html")!
}

struct ContactLines: View {
    let asking: String

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(asking).font(.inter(13)).foregroundStyle(Color.quiet)
            Group {
                Link(Contact.email, destination: Contact.mail)
                Link("Privacy and your data", destination: Contact.privacy)
            }
            .font(.inter(13, .medium)).underline().tint(Color.ink).frame(minHeight: 44)
        }
    }
}
