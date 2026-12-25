import SwiftUI

private struct Page: View, Equatable {
    let image: UIImage?
    let plate: PlateStyle

    var body: some View { DishPicture(image: image, plate: plate).clipShape(.rect(cornerRadius: 4)).drawingGroup() }
}

struct PlatePicker: View {
    let shot: Shot
    @Binding var plate: PlateStyle
    let fix: () -> Void

    private var plates: [PlateStyle] { shot.cutout == nil ? [.photo] : PlateStyle.allCases }

    var body: some View {
        VStack(spacing: 10) {
            TabView(selection: $plate) {
                ForEach(plates, id: \.self) { plate in
                    Page(image: plate == .photo ? shot.photo : shot.cutout, plate: plate).equatable().tag(plate)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .frame(height: DishPicture.size.height)
            .sensoryFeedback(.selection, trigger: plate)
            if plates.count > 1 {
                HStack(spacing: 6) { ForEach(plates, id: \.self) { Circle().fill($0 == plate ? Color.ink : Color.edge).frame(width: 6, height: 6) } }
                Text("\(plate.name) · swipe to change").font(.inter(12)).foregroundStyle(Color.quiet)
            } else {
                Text("Couldn't cut this one out cleanly, so it's the photo").font(.inter(12)).foregroundStyle(Color.quiet)
            }
            Button(shot.cutout == nil ? "Cut it out yourself" : "Fix cut-out", action: fix).buttonStyle(.quiet)
        }
        .frame(maxWidth: .infinity)
    }
}
