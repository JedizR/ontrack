// The look: white or near black paper, ink, green only for done, and a line with a dot on it (docs/DESIGN.md). Every
// colour is ink at some strength, and what sits on a filled shape is cut out of it, so the same drawing holds when iOS
// tints the Home Screen, makes it clear, or draws it on the Lock Screen.
import SwiftUI
import WidgetKit

// ----- the values of src/ui/tokens.css -----
private func token(_ light: UInt32, _ dark: UInt32, _ a: CGFloat = 1, _ b: CGFloat = 1) -> Color {
    Color(UIColor { let on = $0.userInterfaceStyle == .dark, hex = on ? dark : light; return UIColor(red: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: on ? b : a) })
}
let canvas = token(0xffffff, 0x0b0b0d)
private let ink = token(0x0d0e10, 0xf6f6f7), ink2 = token(0x0d0e10, 0xf6f6f7, 0.64, 0.64), track = token(0x0d0e10, 0xf6f6f7, 0.1, 0.17), green = token(0x0f9d58, 0x2fbf78), greenInk = token(0x0a7a43, 0x4fd190)
private let purple = token(0x381ac9, 0x7b72ff), purpleInk = token(0x381ac9, 0xa9a9ff)

private extension View {
    /// Google Sans: 400 for words, 500 for titles and values. It grows with the phone's text size.
    func type(_ size: CGFloat, _ medium: Bool = false, lines: Int = 1) -> some View {
        font(.custom(medium ? "GoogleSans-Medium" : "GoogleSans-Regular", size: size)).lineLimit(lines)
    }
    /// the one number of a widget, already as large as there is room
    func hero(_ size: CGFloat) -> some View {
        font(.custom("GoogleSans-Medium", fixedSize: size)).lineLimit(1).monospacedDigit().tracking(-size * 0.035).minimumScaleFactor(0.6).contentTransition(.numericText())
    }
}
func place(_ name: String) -> URL { URL(string: "ontrack://\(name)")! }

// ----- the line with the dot -----
/// The mark: a track run clockwise from its top middle, twice (src/ui/Meter.svelte). In a square it is a ring.
private struct Track: Shape {
    func path(in b: CGRect) -> Path {
        let r = min(b.width, b.height) / 2
        return Path { p in
            for _ in 0..<2 {
                p.move(to: CGPoint(x: b.midX, y: b.minY))
                p.addArc(center: CGPoint(x: b.maxX - r, y: b.minY + r), radius: r, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: false)
                p.addArc(center: CGPoint(x: b.minX + r, y: b.minY + r), radius: r, startAngle: .degrees(90), endAngle: .degrees(270), clockwise: false)
                p.closeSubpath()
            }
        }
    }
}
private struct Line: Shape {
    func path(in b: CGRect) -> Path { Path { $0.move(to: CGPoint(x: b.minX, y: b.midY)); $0.addLine(to: CGPoint(x: b.maxX, y: b.midY)) } }
}

/// `part` of the target. Past it the way there is green, and what is over is purple and as long as it is much: a ring goes
/// round again, a straight line keeps its end for it. Where iOS takes the colours away, the green steps back instead.
private struct Meter<Way: Shape>: View {
    @Environment(\.widgetRenderingMode) private var mode
    let way: Way, done: Bool, line: CGFloat, over: Bool, mark: Double, dot: Double
    init(_ way: Way, _ part: Double, done: Bool = false, line: CGFloat) {
        let p = min(1.98, max(0.0002, part)), ring = way is Track
        (self.way, self.done, self.line, over) = (way, done, line, p > 1)
        dot = ring ? p / 2 : min(1, p)
        mark = p <= 1 ? dot : ring ? 0.5 : 1 / p
    }

    var body: some View {
        // the dot is a stroke with no length, so it runs along the line when the number changes
        let head = way.trim(from: dot - 0.0001, to: dot), rest = way.trim(from: mark, to: dot), round = { StrokeStyle(lineWidth: line * $0, lineCap: .round) }
        ZStack {
            way.stroke(track, style: round(1))
            way.trim(from: 0, to: mark).stroke(done || over ? green.opacity(over && mode != .fullColor ? 0.4 : 1) : ink, style: round(1)).widgetAccentable()
            if over {
                rest.stroke(.black, style: round(1.5)).blendMode(.destinationOut)
                rest.stroke(purple, style: round(1)).widgetAccentable()
            }
            head.stroke(.black, style: round(2.1)).blendMode(.destinationOut)
            head.stroke(over ? purple : done ? green : ink, style: round(1.4)).widgetAccentable()
        }
        .padding(line * 0.7)
        .compositingGroup()
    }
}

// ----- parts -----
/// What is left, the one number; and what it is.
private struct Left: View {
    let day: Day, size: CGFloat
    var body: some View {
        VStack(spacing: size * 0.02) {
            Text(day.number).hero(size).foregroundStyle(ink)
            Says(day: day, size: 13).minimumScaleFactor(0.8)
        }
    }
}
private struct Says: View {
    let day: Day, size: CGFloat
    var more = ""
    var body: some View { Text(day.says + more).type(size, day.done || day.past).foregroundStyle(day.done ? greenInk : day.past ? purpleInk : ink2) }
}
private struct Ring: View {
    let day: Day, line: CGFloat, size: CGFloat
    var body: some View {
        Meter(Track(), day.part, done: day.done, line: line)
            .overlay { Left(day: day, size: size).padding(.horizontal, line * 2.4) }
            .aspectRatio(1, contentMode: .fit)
            .accessibilityElement()
            .accessibilityLabel("\(day.done ? day.says : day.line), \(day.kcal.formatted()) of \(day.target.formatted()) kcal eaten")
    }
}
/// The one thing to do: a photo.
private struct Snap: View {
    let size: CGFloat
    var body: some View {
        Link(destination: place("camera")) {
            Circle().fill(ink)
                .overlay { Image(systemName: "camera.fill").font(.system(size: size * 0.38, weight: .medium)).blendMode(.destinationOut) }
                .compositingGroup()
                .frame(width: size, height: size)
                .widgetAccentable()
        }
        .accessibilityLabel("Take a photo")
    }
}
private struct Tick: View {
    let done: Bool, size: CGFloat
    var body: some View {
        if done {
            Circle().fill(green)
                .overlay { Image(systemName: "checkmark").font(.system(size: size * 0.5, weight: .bold)).blendMode(.destinationOut) }
                .compositingGroup().widgetAccentable().frame(width: size, height: size)
        } else {
            Circle().strokeBorder(ink.opacity(0.5), lineWidth: 1.6).frame(width: size, height: size)
        }
    }
}
private struct Training: View {
    let session: Numbers.Session, size: CGFloat
    var minutes = false
    var body: some View {
        Link(destination: place("train")) {
            HStack(spacing: 10) {
                Tick(done: session.done, size: size * 1.45)
                Text(session.name).type(size, true, lines: 2).multilineTextAlignment(.leading).minimumScaleFactor(0.8).foregroundStyle(ink)
                Spacer(minLength: 0)
                if minutes { Text("\(session.min) min").type(14).monospacedDigit().foregroundStyle(ink2) }
            }
        }
        .accessibilityElement().accessibilityLabel("\(session.name), \(session.done ? "done" : "planned")")
    }
}
/// Nothing to show: signed out, or no plan on this phone. The mark, and the way in.
private struct Empty: View {
    let line: CGFloat
    var wide = false
    var body: some View {
        let words = VStack(alignment: wide ? .leading : .center, spacing: 3) {
            Text("Your day shows here").type(wide ? 18 : 13, true, lines: wide ? 2 : 1).foregroundStyle(ink)
            Text("Open Ontrack").type(13).foregroundStyle(ink2)
        }
        let mark = Meter(Track(), 0.0001, line: line)
        if wide { HStack(spacing: 20) { mark.aspectRatio(1, contentMode: .fit); words; Spacer(minLength: 0) } }
        else { VStack(spacing: 12) { mark.aspectRatio(1, contentMode: .fit); words }.minimumScaleFactor(0.8) }
    }
}

// ----- Today -----
struct TodaySmall: View {
    let day: Day
    var body: some View {
        if day.ready { Ring(day: day, line: 9.5, size: 46).frame(maxWidth: .infinity) } else { Empty(line: 9) }
    }
}

struct TodayMedium: View {
    let day: Day
    var body: some View {
        if day.ready {
            HStack(spacing: 20) {
                Link(destination: place("camera")) { Ring(day: day, line: 9.5, size: 46) }
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(day.macros, id: \.name) { m in
                        HStack(spacing: 8) {
                            Text(m.name).type(13).foregroundStyle(ink2).frame(width: 46, alignment: .leading)
                            Meter(Line(), m.part, done: m.done, line: 4).frame(height: 10)
                            Text("\(m.eaten) g").type(13, true).monospacedDigit().foregroundStyle(ink).frame(minWidth: 40, alignment: .trailing)
                        }
                        .accessibilityElement().accessibilityLabel("\(m.name) \(m.eaten) of \(m.goal) g")
                        Spacer(minLength: 0)
                    }
                    HStack(spacing: 8) {
                        if let s = day.train.first(where: { !$0.done }) ?? day.train.last { Training(session: s, size: 15) }
                        else { Text(day.macros.isEmpty ? "" : "Rest day").type(15).foregroundStyle(ink2); Spacer(minLength: 0) }
                        Snap(size: 40)
                    }
                }
            }
        } else { Empty(line: 10, wide: true) }
    }
}

struct TodayLarge: View {
    let day: Day
    var body: some View {
        if day.ready {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(day.number).hero(72).foregroundStyle(ink).frame(height: 62)
                        Says(day: day, size: 15, more: day.done ? "" : "\(day.kcal > day.target ? "" : " of") \(day.target.formatted())")
                    }
                    Spacer()
                    Snap(size: 52)
                }
                Meter(Line(), day.part, done: day.done, line: 9).frame(height: 14).padding(.horizontal, -3).padding(.top, 12)
                Spacer(minLength: 8)
                HStack(spacing: 18) {
                    ForEach(day.macros, id: \.name) { m in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(m.name).type(13).foregroundStyle(ink2)
                            Text("\(Text("\(m.eaten)"))\(Text(" / \(m.goal) g").font(.custom("GoogleSans-Regular", size: 13)).foregroundStyle(ink2))").type(21, true).monospacedDigit().foregroundStyle(ink).minimumScaleFactor(0.7)
                            Meter(Line(), m.part, done: m.done, line: 4).frame(height: 8).padding(.horizontal, -2)
                        }
                        .accessibilityElement().accessibilityLabel("\(m.name) \(m.eaten) of \(m.goal) g")
                    }
                }
                Spacer(minLength: 8)
                rule
                Spacer(minLength: 8)
                if day.train.isEmpty { Text("Rest day").type(16).foregroundStyle(ink2) }
                ForEach(Array(day.train.prefix(2).enumerated()), id: \.offset) { i, s in Training(session: s, size: 16, minutes: true).padding(.top, i == 0 ? 0 : 8) }
                if day.weight != nil || !day.checkin.isEmpty {
                    Spacer(minLength: 8)
                    rule
                    Spacer(minLength: 8)
                    HStack(alignment: .center, spacing: 14) {
                        if let w = day.weight {
                            Link(destination: place("weigh")) {
                                HStack(spacing: 14) {
                                    VStack(alignment: .leading, spacing: 1) {
                                        Text("\(w.text) \(w.unit)").type(16, true).monospacedDigit().foregroundStyle(ink)
                                        Text("Weighed \(day.weighed)").type(13).fixedSize().foregroundStyle(ink2)
                                    }
                                    Trend(points: w.trend).frame(maxWidth: 90, maxHeight: 30)
                                }
                            }
                        }
                        if day.weight != nil { Spacer(minLength: 0) }
                        if !day.checkin.isEmpty {
                            Link(destination: place("progress")) {
                                VStack(alignment: day.weight == nil ? .leading : .trailing, spacing: 1) {
                                    Text(day.checkin).type(16, true).foregroundStyle(ink)
                                    Text("Next check in").type(13).fixedSize().foregroundStyle(ink2)
                                }
                            }
                        }
                    }
                }
            }
        } else { Empty(line: 14) }
    }
    private var rule: some View { Rectangle().fill(track).frame(height: 1) }
}

/// The weight's trend, ending on its dot.
private struct Trend: View {
    let points: [Double]
    var body: some View {
        GeometryReader { g in
            if let low = points.min(), let high = points.max(), points.count > 1 {
                let at = points.enumerated().map { i, v in CGPoint(x: 2 + (g.size.width - 8) * CGFloat(i) / CGFloat(points.count - 1), y: 5 + (g.size.height - 10) * CGFloat(high > low ? (high - v) / (high - low) : 0.5)) }
                Path { $0.addLines(at) }.stroke(ink.opacity(0.35), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                Circle().fill(ink).frame(width: 8, height: 8).position(at.last!).widgetAccentable()
            }
        }
        .accessibilityHidden(true)
    }
}

// ----- Week -----
struct WeekSmall: View {
    let day: Day
    var body: some View {
        if day.ready {
            VStack(alignment: .leading, spacing: 0) {
                Text("\(day.logged)").hero(68).foregroundStyle(ink).frame(height: 58)
                Text(day.logged == 1 ? "day this week" : "days this week").type(14).foregroundStyle(ink2)
                Spacer(minLength: 0)
                Beads(week: day.week)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement().accessibilityLabel("\(day.logged) days logged this week")
        } else { Empty(line: 9) }
    }
}
/// The week as a line: a day logged is a dot on it, green when it ended on track, violet when it went over. A day without one is only the line.
private struct Beads: View {
    let week: [Day.Dot]
    var body: some View {
        VStack(spacing: 5) {
            ZStack {
                Capsule().fill(track).frame(height: 4).padding(.horizontal, 6)
                HStack(spacing: 0) {
                    ForEach(week.indices, id: \.self) { i in
                        let d = week[i], size: CGFloat = d.logged ? 15 : 5
                        ZStack {
                            Circle().frame(width: size + 4, height: size + 4).blendMode(.destinationOut)
                            Circle().fill(d.kept ? green : d.over ? purple : d.logged ? ink : ink.opacity(d.today ? 1 : 0.25)).frame(width: size, height: size).widgetAccentable(d.logged)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
            .compositingGroup()
            .frame(height: 18)
            HStack(spacing: 0) {
                ForEach(week.indices, id: \.self) { i in Text(week[i].letter).type(12, week[i].today).foregroundStyle(week[i].today ? ink : ink2).fixedSize().frame(maxWidth: .infinity) }
            }
        }
        .padding(.horizontal, -3)
    }
}

// ----- Plates: the day's line, a plate for each meal, and the next photo at its end -----
struct PlatesMedium: View {
    let day: Day
    private let size: CGFloat = 50
    var body: some View {
        if day.ready {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text(day.number).hero(40).foregroundStyle(ink)
                    Says(day: day, size: 15)
                    Spacer(minLength: 8)
                    if let p = day.macros.first { Text("\(p.eaten) g").type(15, true).monospacedDigit().foregroundStyle(ink); Text("protein").type(15).foregroundStyle(ink2).padding(.leading, -1) }
                }
                .frame(height: 38)
                Spacer(minLength: 0)
                HStack(alignment: .top, spacing: 0) {
                    ForEach(Array(day.meals.suffix(4).enumerated()), id: \.offset) { _, m in
                        VStack(spacing: 5) {
                            Plate(meal: m).frame(width: size, height: size)
                            Text(m.at).type(12.5).monospacedDigit().foregroundStyle(ink2).fixedSize()
                        }
                        .accessibilityElement().accessibilityLabel("\(m.name), \(m.at)")
                        Capsule().fill(track).frame(height: 3).padding(.horizontal, 3).frame(height: size)
                    }
                    Snap(size: size)
                    if day.meals.isEmpty { Text("Take your first photo").type(15, true).foregroundStyle(ink).frame(height: size).padding(.leading, 14); Spacer() }
                }
            }
        } else { Empty(line: 10, wide: true) }
    }
}
private struct Plate: View {
    let meal: Numbers.Meal
    var body: some View {
        if let pic = meal.pic.flatMap(UIImage.init(data:)) {
            photo(Image(uiImage: pic).resizable()).scaledToFill().clipShape(Circle())
        } else {
            Circle().strokeBorder(ink.opacity(0.22), lineWidth: 1.2)
                .overlay { Circle().strokeBorder(ink.opacity(0.22), lineWidth: 1.2).padding(9) }
                .overlay { Text(meal.name.prefix(1).uppercased()).type(17, true).foregroundStyle(ink2) }
        }
    }
    /// food keeps its colours on a tinted Home Screen, where it would be a white disc
    @ViewBuilder private func photo(_ image: Image) -> some View {
        if #available(iOSApplicationExtension 18.0, *) { image.widgetAccentedRenderingMode(.fullColor) } else { image }
    }
}

// ----- the Lock Screen -----
struct LockCircle: View {
    let day: Day
    var body: some View {
        Meter(Track(), day.part, line: 6).overlay {
            if day.ready { Text(day.number).hero(20).padding(.horizontal, 14) } else { Image(systemName: "camera.fill").font(.system(size: 18)) }
        }
        .accessibilityElement().accessibilityLabel(day.ready ? day.line : "Open Ontrack")
    }
}
struct LockRow: View {
    let day: Day
    var body: some View {
        if day.ready {
            VStack(alignment: .leading, spacing: 3) {
                Text(day.line).type(18, true).monospacedDigit().minimumScaleFactor(0.7).widgetAccentable()
                Meter(Line(), day.part, line: 5).frame(height: 8)
                HStack(spacing: 4) {
                    if let p = day.macros.first { Text("\(p.eaten) / \(p.goal) g protein").type(14).monospacedDigit() }
                    Spacer(minLength: 0)
                    if let s = day.train.first { Image(systemName: s.done ? "checkmark.circle.fill" : "circle").font(.system(size: 14, weight: .medium)).accessibilityLabel(s.done ? "Trained" : "Training planned") }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } else { Label("Open Ontrack", systemImage: "camera.fill").type(16, true) }
    }
}
struct LockLine: View {
    let day: Day
    var body: some View { Label(day.ready ? day.line : "Open Ontrack", systemImage: "fork.knife") }
}
