import Foundation
import NachspielKit

do {
    let wish = try Wish(Array(CommandLine.arguments.dropFirst()))
    try wish.checkTarget()
    var report = Report(wish) { print($0) }
    guard report.run() else { exit(1) }
    if !report.differing.isEmpty {
        print("\nMit denselben Werten kommt etwas anderes heraus bei: \(report.differing.map(String.init).joined(separator: ", ")). Ist RadarKit neuer als die App, die aufgezeichnet hat?")
        exit(2)
    }
} catch let mistake as Wish.Mistake {
    print("\(mistake.text)\n\n\(Wish.usage)")
    exit(1)
}
