import PhotosUI
import SwiftUI

private struct Field: View {
    let label, hint: String
    @Binding var text: String
    let longest: Int
    var keys = UIKeyboardType.default
    var body: some View {
        TextField(label, text: $text, prompt: Text(hint).foregroundStyle(Color.quiet)).font(.archivo(17)).keyboardType(keys).submitLabel(.done).autocorrectionDisabled()
            .padding(.horizontal, 18).frame(minHeight: 52).background(Color.ink.opacity(0.07), in: .rect(cornerRadius: 26))
            .onChange(of: text) { _, now in text = now.fitting(longest) }
            .accessibilityLabel(label)
    }
}

struct AskSheet: View {
    let title, hint: String
    let longest: Int
    let other: String
    var keys = UIKeyboardType.default
    let done: (String) -> Void
    let instead: () -> Void
    @State private var words = ""
    @FocusState private var typing: Bool

    private var tidy: String { words.trimmingCharacters(in: .whitespaces) }

    var body: some View {
        VStack(spacing: 14) {
            SheetTitle(words: title)
            HStack(spacing: 8) {
                Field(label: title, hint: hint, text: $words, longest: longest, keys: keys).focused($typing).onSubmit { if !tidy.isEmpty { done(tidy) } }
                Button { done(tidy) } label: { Icon.play.frame(width: 20, height: 20).foregroundStyle(.paper).frame(width: 52, height: 52).background(Color.ink, in: .circle) }
                    .disabled(tidy.isEmpty).opacity(tidy.isEmpty ? 0.35 : 1).accessibilityLabel("Add it")
            }
            Button(action: instead) { Text(other).font(.archivo(16, 600)).frame(maxWidth: .infinity, minHeight: 48).contentShape(.rect) }
        }
        .buttonStyle(.plain)
        .onAppear { typing = true }
    }
}

struct CheckReceipt: View {
    @State var receipt: Receipt
    let done: (Receipt) -> Void

    var body: some View {
        VStack(spacing: 12) {
            SheetTitle(words: "did I read that right?")
            Field(label: "Total", hint: "the total", text: $receipt.total, longest: Serving.longestTotal, keys: .numbersAndPunctuation)
            Field(label: "Place on the receipt", hint: "the place (you can skip this)", text: $receipt.from, longest: Serving.longestPlace)
            Text("Read on your phone. The picture is already gone, only these two are kept.").font(.archivo(14)).foregroundStyle(Color.quiet).frame(maxWidth: .infinity, alignment: .leading)
            Button("Put it on the table") { done(receipt) }.buttonStyle(.main).disabled(blank)
        }
        .buttonStyle(.plain)
    }

    private var blank: Bool { receipt.total.trimmingCharacters(in: .whitespaces).isEmpty }
}

struct TapePhoto: View {
    @Environment(AppState.self) private var app
    @Binding var caption: String
    let snap: () -> Void
    let picked: (UIImage) -> Void
    @State private var choice: PhotosPickerItem?

    var body: some View {
        VStack(spacing: 12) {
            SheetTitle(words: "tape a photo down")
            Field(label: "Caption", hint: "write on it (you can skip this)", text: $caption, longest: Serving.longestCaption)
            Button("Take one now", action: snap).buttonStyle(.main)
            PhotosPicker(selection: $choice, matching: .images) { Text("Pick from your photos").font(.archivo(16, 600)).frame(maxWidth: .infinity, minHeight: 48).contentShape(.rect) }
            Text(app.feed?.isByFriends == true ? "Only people in your groups can see this photo" : "Only your group can see this photo").font(.archivo(14)).foregroundStyle(Color.quiet)
        }
        .buttonStyle(.plain)
        .onChange(of: choice) { _, choice in
            guard let choice else { return }
            Task {
                guard let data = try? await choice.loadTransferable(type: Data.self), let photo = UIImage(data: data) else { return app.say("That photo didn't open. Try another") }
                picked(photo)
            }
        }
    }
}
