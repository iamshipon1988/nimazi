import WidgetKit
import SwiftUI
import ActivityKit

struct FastEntry: TimelineEntry {
    var date: Date
    var name: String
    var time: Date?
    var label: String
}

struct FastTimeline: TimelineProvider {
    let empty = FastEntry(date: Date(), name: "Nimazi", time: nil, label: "Open Nimazi")
    func placeholder(in context: Context) -> FastEntry { empty }
    func getSnapshot(in context: Context, completion: @escaping (FastEntry) -> Void) { completion(entries()[0]) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<FastEntry>) -> Void) {
        completion(Timeline(entries: entries(), policy: .never))
    }
    func entries() -> [FastEntry] {
        let now = Date()
        let defaults = UserDefaults(suiteName: "group.com.nimazi.ios")
        let events = (defaults?.array(forKey: "fastEvents") as? [[String: Any]] ?? []).compactMap { row -> FastEntry? in
            guard let at = row["at"] as? Double, let name = row["name"] as? String,
                  let label = row["label"] as? String else { return nil }
            let time = Date(timeIntervalSince1970: at / 1000)
            return time > now ? FastEntry(date: now, name: name, time: time, label: label) : nil
        }
        var start = now
        var result = events.map { event -> FastEntry in
            defer { start = event.time! }
            return FastEntry(date: start, name: event.name, time: event.time, label: event.label)
        }
        result.append(FastEntry(date: start, name: "Nimazi", time: nil, label: defaults?.string(forKey: "widgetEmpty") ?? "Open Nimazi"))
        return result
    }
}
struct FastFace: View {
    let entry: FastEntry
    var body: some View {
        VStack(alignment: .leading) {
            Label(entry.name, systemImage: "moon.stars.fill").font(.headline)
            if let time = entry.time { Text(time, style: .timer).monospacedDigit().font(.title2) }
            Text(entry.label).font(.caption)
        }
    }
}
struct FastWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "RamadanTimes", provider: FastTimeline()) { entry in
            if #available(iOS 17, *) {
                FastFace(entry: entry).containerBackground(.indigo.gradient, for: .widget)
            } else { FastFace(entry: entry).padding() }
        }.configurationDisplayName("Nimazi · Ramadan").description("Suhoor and Iftar countdowns")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
@available(iOSApplicationExtension 16.2, *)
struct IftarActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: IftarAttributes.self) { context in
            HStack { Label(context.attributes.label, systemImage: "moon.stars.fill"); Spacer()
                if context.isStale { Text(context.attributes.end, style: .time) }
                else { Text(timerInterval: context.attributes.start...context.attributes.end, countsDown: true) }
            }.padding().activityBackgroundTint(.indigo).foregroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(context.attributes.label) }
                DynamicIslandExpandedRegion(.trailing) { Text(timerInterval: context.attributes.start...context.attributes.end, countsDown: true) }
            } compactLeading: { Image(systemName: "moon.stars.fill") } compactTrailing: {
                Text(timerInterval: context.attributes.start...context.attributes.end, countsDown: true).frame(width: 48)
            } minimal: { Image(systemName: "moon.fill") }
        }
    }
}
@main struct NimaziWidgets: WidgetBundle {
    var body: some Widget {
        FastWidget()
        if #available(iOSApplicationExtension 16.2, *) { IftarActivity() }
    }
}
