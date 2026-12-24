// What Ontrack puts on the Home Screen, the Lock Screen and in Control Center (docs/IOS.md). The day is in Day.swift, the
// drawing in Views.swift. A tap goes to ontrack://camera, write, weigh, train or progress (App/Ontrack.swift).
import AppIntents
import SwiftUI
import WidgetKit

@main
struct OntrackWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        PlatesWidget()
        WeekWidget()
        if #available(iOSApplicationExtension 18.0, *) { AddControl() }
    }
}

private struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    let day: Day
    var body: some View {
        Group {
            switch family {
            case .systemMedium: TodayMedium(day: day)
            case .systemLarge: TodayLarge(day: day)
            // the Lock Screen reads brightness as strength, so ink is always the light one there
            case .accessoryCircular: LockCircle(day: day).environment(\.colorScheme, .dark)
            case .accessoryRectangular: LockRow(day: day).environment(\.colorScheme, .dark)
            case .accessoryInline: LockLine(day: day)
            default: TodaySmall(day: day)
            }
        }
        .paper("camera")
    }
}
private extension View {
    /// the page behind it, where a tap goes, and text that grows with the phone's as far as it fits
    func paper(_ to: String) -> some View {
        dynamicTypeSize(...DynamicTypeSize.xLarge).containerBackground(for: .widget) { canvas }.widgetURL(place(to))
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "day", provider: Provider()) { TodayView(day: $0) }
            .configurationDisplayName("Today")
            .description("What is left of your day. Tap to take a photo.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}
struct PlatesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "plates", provider: Provider()) { PlatesMedium(day: $0).paper("camera") }
            .configurationDisplayName("Plates")
            .description("What you ate today, and the next photo.")
            .supportedFamilies([.systemMedium])
    }
}
struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "week", provider: Provider()) { WeekSmall(day: $0).paper("progress") }
            .configurationDisplayName("Week")
            .description("The days you logged, Sunday to Saturday.")
            .supportedFamilies([.systemSmall])
    }
}

@available(iOSApplicationExtension 18.0, *)
struct AddControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "add") { ControlWidgetButton(action: AddMeal()) { Label("Add a meal", systemImage: "camera.fill") } }
            .displayName("Add a meal")
            .description("Opens the camera.")
    }
}
