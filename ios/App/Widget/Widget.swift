// The day on the Home Screen and the Lock Screen: the meter, what was eaten of the target, and the week's dots. A tap
// opens the camera. The app leaves the numbers in the App Group (widget() in src/data/native.ts); nothing is fetched here.
import SwiftUI
import WidgetKit

/// What the app wrote: its last day, whether that day is in its zone, the targets from that day on, and each logged day of
/// the week, true when it ended on track.
struct Shared: Decodable {
    var date: String, kcal: Int, done: Bool, targets: [Int], days: [String: Bool]

    static func read() -> Shared? {
        let group = Bundle.main.object(forInfoDictionaryKey: "AppGroup") as? String
        return UserDefaults(suiteName: group)?.string(forKey: "day").flatMap { try? JSONDecoder().decode(Shared.self, from: Data($0.utf8)) }
    }
}

struct Day: TimelineEntry {
    enum Dot { case none, logged, kept }
    let date: Date
    var kcal = 0, target = 0, done = false
    var week: [(letter: String, dot: Dot)] = []

    /// The shared numbers as they read at `date`: past midnight it is a new day, with nothing eaten yet.
    init(_ shared: Shared?, at date: Date) {
        self.date = date
        let calendar = Calendar(identifier: .gregorian), start = calendar.startOfDay(for: date)
        let iso = { (d: Date) in let c = calendar.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
        let last = (0...6).map { calendar.date(byAdding: .day, value: $0 - 6, to: start)! }
        week = last.map { d in (["S", "M", "T", "W", "T", "F", "S"][calendar.component(.weekday, from: d) - 1], shared?.days[iso(d)].map { $0 ? .kept : .logged } ?? .none) }
        guard let shared, !shared.targets.isEmpty else { return }
        let past = (0..<shared.targets.count).first { iso(calendar.date(byAdding: .day, value: -$0, to: start)!) == shared.date }
        target = shared.targets[past ?? shared.targets.count - 1]
        if past == 0 { (kcal, done) = (shared.kcal, shared.done) }
    }
    static let sample = Day(Shared(date: "", kcal: 0, done: false, targets: [1900], days: [:]), at: .now).with(kcal: 1240)
    private func with(kcal: Int) -> Day { var d = self; d.kcal = kcal; d.week = d.week.enumerated().map { ($1.letter, [.kept, .kept, .logged, .kept, .none, .kept, .logged][$0]) }; return d }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Day { .sample }
    func getSnapshot(in context: Context, completion: @escaping (Day) -> Void) { completion(context.isPreview && Shared.read() == nil ? .sample : Day(.read(), at: .now)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Day>) -> Void) {
        // now, and each midnight of the coming week; the app reloads this when a number changes
        let shared = Shared.read(), calendar = Calendar.current
        let midnights = (1...6).map { calendar.date(byAdding: .day, value: $0, to: calendar.startOfDay(for: .now))! }
        completion(Timeline(entries: ([.now] + midnights).map { Day(shared, at: $0) }, policy: .atEnd))
    }
}

// ----- the look: the values of src/ui/tokens.css -----
private func token(_ light: UInt32, _ dark: UInt32) -> Color {
    Color(UIColor { let hex = $0.userInterfaceStyle == .dark ? dark : light; return UIColor(red: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1) })
}
private let canvas = token(0xffffff, 0x0b0b0d), ink = token(0x0d0e10, 0xf6f6f7), ink3 = token(0x6b6d75, 0x92949d), track = token(0xe9e9ec, 0x303036), green = token(0x0f9d58, 0x2fbf78)

/// The mark: a track, run clockwise from its top middle (src/ui/Meter.svelte). In a square it is a ring.
private struct Track: Shape {
    func path(in b: CGRect) -> Path {
        let r = b.height / 2, flat = max(0, b.width - b.height) / 2
        return Path { p in
            p.move(to: CGPoint(x: b.midX, y: b.minY))
            p.addLine(to: CGPoint(x: b.midX + flat, y: b.minY))
            p.addArc(center: CGPoint(x: b.midX + flat, y: b.midY), radius: r, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: false)
            p.addLine(to: CGPoint(x: b.midX - flat, y: b.maxY))
            p.addArc(center: CGPoint(x: b.midX - flat, y: b.midY), radius: r, startAngle: .degrees(90), endAngle: .degrees(270), clockwise: false)
            p.closeSubpath()
        }
    }
}

private struct Meter<Label: View>: View {
    let day: Day, line: CGFloat
    @ViewBuilder let label: Label

    var body: some View {
        let part = day.target > 0 ? min(1, max(0, Double(day.kcal) / Double(day.target))) : 0
        let colour = day.done ? green : ink
        GeometryReader { g in
            let box = CGRect(origin: .zero, size: g.size).insetBy(dx: line * 0.8, dy: line * 0.8)
            let path = Track().path(in: box)
            let dot = part > 0 ? path.trimmedPath(from: 0, to: part).currentPoint ?? .zero : CGPoint(x: box.midX, y: box.minY)
            ZStack {
                path.stroke(track, lineWidth: line)
                path.trimmedPath(from: 0, to: part).stroke(colour, style: StrokeStyle(lineWidth: line, lineCap: .round)).widgetAccentable()
                Circle().frame(width: line * 2, height: line * 2).position(dot).blendMode(.destinationOut) // the gap round the dot, on any background
                Circle().fill(colour).frame(width: line * 1.3, height: line * 1.3).position(dot).widgetAccentable()
            }
            .compositingGroup()
            label.frame(maxWidth: box.width - line * 2.5, maxHeight: .infinity).frame(maxWidth: .infinity)
        }
    }
}

struct DayView: View {
    @Environment(\.widgetFamily) private var family
    let day: Day

    var body: some View {
        Group {
            if family == .accessoryCircular {
                Meter(day: day, line: 6) { number(17) }
            } else {
                VStack(spacing: family == .systemSmall ? 12 : 10) {
                    Meter(day: day, line: family == .systemSmall ? 9 : 10) {
                        VStack(spacing: 0) {
                            number(family == .systemSmall ? 26 : 38)
                            if day.target > 0 { Text("of \(day.target.formatted()) kcal").font(.system(size: family == .systemSmall ? 11 : 13)).foregroundStyle(ink3).lineLimit(1).minimumScaleFactor(0.7) }
                        }
                    }
                    HStack(spacing: 0) {
                        ForEach(day.week.indices, id: \.self) { i in
                            VStack(spacing: 4) {
                                if family == .systemMedium { Text(day.week[i].letter).font(.system(size: 11, weight: i == 6 ? .medium : .regular)).foregroundStyle(i == 6 ? ink : ink3) }
                                Circle().fill(day.week[i].dot == .kept ? green : day.week[i].dot == .logged ? ink3 : track).frame(width: 8, height: 8).widgetAccentable(day.week[i].dot == .kept)
                            }
                            .frame(maxWidth: .infinity)
                        }
                    }
                }
            }
        }
        .containerBackground(for: .widget) { canvas }
        .widgetURL(URL(string: "ontrack://camera"))
        .accessibilityElement()
        .accessibilityLabel(day.target > 0 ? "\(day.kcal.formatted()) of \(day.target.formatted()) kcal" : "Add a meal")
    }

    @ViewBuilder private func number(_ size: CGFloat) -> some View {
        if day.target > 0 {
            Text(day.kcal.formatted()).font(.system(size: size, weight: .medium)).monospacedDigit().tracking(-size * 0.03).foregroundStyle(ink).lineLimit(1).minimumScaleFactor(0.5)
        } else {
            Image(systemName: "camera").font(.system(size: size * 0.8)).foregroundStyle(ink) // no plan on this phone yet
        }
    }
}

@main
struct OntrackWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "day", provider: Provider()) { DayView(day: $0) }
            .configurationDisplayName("Today")
            .description("What you have eaten, and your week. Tap to take a photo.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}
