import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct IftarAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {}
    let start: Date
    let end: Date
    let label: String
}
