// The day a widget shows, from what the app left (widget() in src/data/widget.ts). Nothing is fetched here.
import SwiftUI
import WidgetKit

/// The app's JSON. Whatever came after 3.0.0 is optional, so numbers left by an older app still read. Lists of seven
/// start on `date` and run on, for a phone that is not opened for a few days.
struct Numbers: Decodable {
    struct Session: Decodable { var name: String, min: Int, done = false }
    struct Meal: Decodable { var at: String, name: String; var pic: Data? }
    struct Weight: Decodable { var date: String, text: String, unit: String, trend: [Double] }

    /// `kcal` eaten on `date`; `done`, that day is in its zone; `days`, each logged day of the last seven, true when it ended on track
    var date: String, kcal: Int, done: Bool, targets: [Int], days: [String: Bool]
    /// those of `days` that went past their target
    var over: [String]?
    /// the hour the day ends, 0 for midnight; `gain`, the target is something to reach
    var ends: Int?, gain: Bool?
    /// protein, carbs and fat: eaten, and each day's targets; `protein`, enough of it is eaten
    var macros: [Int]?, goals: [[Int]]?, protein: Bool?
    var train: [[Session]]?, meals: [Meal]?, weight: Weight?, checkin: String?

    static func read() -> Numbers? { Shared.read().flatMap { try? JSONDecoder().decode(Numbers.self, from: $0) } }
}

struct Day: TimelineEntry {
    struct Dot { let letter: String; var logged = false, kept = false, over = false, today = false, ahead = false }
    struct Macro { let name: String, eaten: Int, goal: Int; var done = false; var part: Double { min(1, Double(eaten) / Double(max(1, goal))) } }

    let date: Date
    var kcal = 0, target = 0, done = false, gain = false
    var macros: [Macro] = []
    /// Sunday to Saturday
    var week: [Dot] = []
    var train: [Numbers.Session] = [], meals: [Numbers.Meal] = []
    var weight: Numbers.Weight?, weighed = "", checkin = ""

    /// a plan is on this phone
    var ready: Bool { target > 0 }
    /// past the target by enough to say so, as the app counts it (NEAR in src/core/day.ts)
    var past: Bool { ready && kcal - target >= 50 }
    /// eaten, of the target: more than 1 is over it
    var part: Double { ready ? past ? Double(kcal) / Double(target) : min(1, Double(kcal) / Double(target)) : 0 }
    /// The one number: what is left, or over; and on track, as the app says it, what was eaten.
    var number: String { (done ? kcal : abs(target - kcal)).formatted() }
    var says: String { done ? "On track" : kcal > target ? "kcal over" : gain ? "kcal to go" : "kcal left" }
    var line: String { done ? "\(number) kcal, on track" : "\(number) \(says)" }
    var logged: Int { week.filter(\.logged).count }

    /// The numbers as they read at `date`: once the day has turned it is a new one, with nothing eaten yet.
    init(_ n: Numbers?, at date: Date) {
        self.date = date
        let c = Calendar(identifier: .gregorian), today = Self.day(of: date, ends: n?.ends ?? 0), weekday = c.component(.weekday, from: today) - 1
        week = ["S", "M", "T", "W", "T", "F", "S"].enumerated().map { i, letter in
            let date = iso(c.date(byAdding: .day, value: i - weekday, to: today)!), on = n?.days[date]
            return Dot(letter: letter, logged: on != nil, kept: on == true, over: n?.over?.contains(date) ?? false, today: i == weekday, ahead: i > weekday)
        }
        guard let n, !n.targets.isEmpty, let from = parse(n.date) else { return }
        let past = c.dateComponents([.day], from: from, to: today).day!, i = (past % 7 + 7) % 7 // the same weekday, however long ago
        target = n.targets[i % n.targets.count]
        gain = n.gain ?? false
        if past == 0 { (kcal, done, meals) = (n.kcal, n.done, n.meals ?? []) }
        if let goals = n.goals, i < goals.count {
            macros = zip(["Protein", "Carbs", "Fat"], goals[i]).enumerated().map { j, g in Macro(name: g.0, eaten: past == 0 ? n.macros?[j] ?? 0 : 0, goal: g.1, done: past == 0 && j == 0 && n.protein ?? false) }
        }
        if let days = n.train, i < days.count { train = days[i] }
        if let w = n.weight, let on = parse(w.date) { weight = w; weighed = Self.when(on, from: today, today: "today", before: "yesterday") }
        if let on = n.checkin.flatMap(parse), on >= today { checkin = Self.when(on, from: today, today: "Today", before: "Tomorrow") }
    }

    /// The day a moment belongs to: before the day ends, it is still the one before (src/core/dates.ts).
    static func day(of date: Date, ends: Int) -> Date {
        let c = Calendar(identifier: .gregorian), start = c.startOfDay(for: date)
        return c.component(.hour, from: date) < ends ? c.date(byAdding: .day, value: -1, to: start)! : start
    }
    /// "Today", "Yesterday", "Sunday", and past a week "Jan 4"
    private static func when(_ day: Date, from: Date, today: String, before: String) -> String {
        let days = abs(Calendar(identifier: .gregorian).dateComponents([.day], from: from, to: day).day!)
        return days == 0 ? today : days == 1 ? before : day.formatted(days < 7 ? .dateTime.weekday(.wide) : .dateTime.month(.abbreviated).day())
    }
}

private func iso(_ d: Date) -> String {
    let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: d)
    return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
}
private func parse(_ iso: String) -> Date? {
    let p = iso.split(separator: "-").compactMap { Int($0) }
    return p.count == 3 ? Calendar(identifier: .gregorian).date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil
}

extension Numbers {
    /// What the widget gallery shows before there is a plan.
    static var sample: Numbers {
        let c = Calendar(identifier: .gregorian), today = c.startOfDay(for: .now)
        let ago = { (n: Int) in iso(c.date(byAdding: .day, value: -n, to: today)!) }
        return Numbers(
            date: ago(0), kcal: 1560, done: false, targets: [2200], days: Dictionary(uniqueKeysWithValues: [0, 1, 2, 3, 5, 6].map { (ago($0), $0 != 2 && $0 != 0) }),
            macros: [118, 164, 44], goals: [[160, 240, 61]], train: [[Session(name: "Push day", min: 60, done: true)]],
            meals: [Meal(at: "08:10", name: "Oats"), Meal(at: "12:40", name: "Basil pork and rice"), Meal(at: "16:20", name: "Whey")],
            weight: Weight(date: ago(0), text: "78.4", unit: "kg", trend: [79.6, 79.5, 79.5, 79.2, 79.1, 78.8, 78.7, 78.6]), checkin: ago(-3))
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Day { Day(.sample, at: .now) }
    func getSnapshot(in context: Context, completion: @escaping (Day) -> Void) { completion(Day(.read() ?? (context.isPreview ? .sample : nil), at: .now)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Day>) -> Void) {
        // now, and each time the day turns in the coming week; the app reloads this when a number changes
        let n = Numbers.read(), c = Calendar(identifier: .gregorian), ends = n?.ends ?? 0, today = Day.day(of: .now, ends: ends)
        let turns = (1...6).map { c.date(bySettingHour: ends, minute: 0, second: 0, of: c.date(byAdding: .day, value: $0, to: today)!)! }
        completion(Timeline(entries: ([.now] + turns).map { Day(n, at: $0) }, policy: .atEnd))
    }
}
