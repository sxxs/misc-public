import Foundation
import RadarGame
import RadarLog
import RadarTypes
import RadarVision

/// What the command line asks for
public struct Wish: Equatable {
    public var folder = ""
    public var settings: [String: Double] = [:]
    public var pictures: String?
    public var moment: Int?
    /// All data of every line
    public var everything = false

    public struct Mistake: Error, Equatable { public var text: String }

    public static let usage = """
    nachspiel <Ordner> [--moment 7] [--set satMin=0.3]... [--bilder <Ordner>] [--alles]

      <Ordner>   eine Sitzung (mit sitzung.json) oder der Ordner mit allen Sitzungen
      --moment   nur diesen Moment nachrechnen, ohne den Verlauf
      --set      mit einem anderen Wert nachrechnen, mehrfach möglich
      --bilder   beschriftete Bilder dort ablegen, außerhalb des Repos
      --alles    alle Daten zu jeder Zeile

    Einstellungen: \(Settings().values.keys.sorted().joined(separator: ", "))
    """

    public init(_ arguments: [String]) throws {
        var rest = arguments[...]
        func value(_ name: String) throws -> String {
            guard let v = rest.popFirst() else { throw Mistake(text: "\(name) braucht einen Wert") }
            return v
        }
        while let a = rest.popFirst() {
            switch a {
            case "--moment":
                let v = try value(a)
                guard let n = Int(v) else { throw Mistake(text: "Kein Moment: \(v)") }
                moment = n
            case "--set":
                let v = try value(a), parts = v.split(separator: "=", maxSplits: 1).map(String.init)
                guard parts.count == 2, let x = Double(parts[1].replacingOccurrences(of: ",", with: ".")) else { throw Mistake(text: "So geht es: --set satMin=0.3, nicht \(v)") }
                guard Settings().values[parts[0]] != nil else { throw Mistake(text: "Die Einstellung \(parts[0]) gibt es nicht. Möglich: \(Settings().values.keys.sorted().joined(separator: ", "))") }
                settings[parts[0]] = x
            case "--bilder": pictures = try value(a)
            case "--alles": everything = true
            case _ where a.hasPrefix("-"): throw Mistake(text: "Unbekannt: \(a)")
            case _ where folder.isEmpty: folder = a
            default: throw Mistake(text: "Nur ein Ordner, nicht auch \(a)")
            }
        }
        if folder.isEmpty { throw Mistake(text: "Es fehlt der Ordner der Sitzung") }
        guard Settings(values: settings) != nil else { throw Mistake(text: "Ein Wert passt nicht, frames zum Beispiel ist eine ganze Zahl") }
    }

    /// The pictures show somebody's table and the repository is public
    public func checkTarget() throws {
        guard let pictures, var folder = Optional(URL(fileURLWithPath: pictures).standardizedFileURL.resolvingSymlinksInPath()) else { return }
        while true {
            if FileManager.default.fileExists(atPath: folder.appendingPathComponent(".git").path) {
                throw Mistake(text: "\(pictures) liegt in einem Git-Repo. Nimm einen Ordner außerhalb, Aufnahmen gehören nicht ins Repo.")
            }
            guard folder.path != "/" else { return }
            folder = folder.deletingLastPathComponent()
        }
    }
}

public struct Report {
    private let wish: Wish
    private let out: (String) -> Void
    /// Moments whose result differs although nothing was changed
    public private(set) var differing: [Int] = []

    public init(_ wish: Wish, out: @escaping (String) -> Void) { self.wish = wish; self.out = out }

    /// Returns false if there is nothing to read
    public mutating func run() -> Bool {
        let url = URL(fileURLWithPath: wish.folder), folder = SessionFolder(url)
        guard let head = folder.readHead() else { return overview(url) }
        out(Self.title(folder.info, head))
        for fact in head.facts { out("  \(fact)") }
        if wish.moment == nil { course(folder) }
        moments(folder)
        return true
    }

    // MARK: Overview

    private func overview(_ url: URL) -> Bool {
        let all = SessionLibrary(url).folders()
        guard !all.isEmpty else {
            out("Hier liegt keine Sitzung: \(url.path)")
            return false
        }
        for folder in all { out(Self.title(folder.info, folder.readHead())) }
        return true
    }

    static func title(_ info: SessionInfo, _ head: SessionHead?) -> String {
        guard let head else { return "\(info.id)  sitzung.json fehlt oder ist beschädigt" }
        let day = DateFormatter()
        day.locale = Locale(identifier: "de_DE")
        day.dateFormat = "dd.MM.yyyy HH:mm"
        let end = switch head.state {
        case .ended: "beendet"
        case .background: "zuletzt im Hintergrund"
        case .running: "ohne Ende: läuft noch oder brach ab"
        case .broken: "ABGEBROCHEN"
        }
        return "\(info.id)  \(day.string(from: info.begun))  \(head.model), \(head.system), App \(head.app) (\(head.build))\(head.debug ? " Debug" : "")\(head.demo ? ", Demo" : "")"
            + "  \(number(info.duration, 0)) s, \(info.entries) Zeilen, \(info.moments) Momente, \(number(Double(info.bytes) / 1e6)) MB, \(end)"
    }

    // MARK: Course

    private func course(_ folder: SessionFolder) {
        out("\nVerlauf (Sekunden seit Beginn)")
        for e in folder.entries() {
            let mark = [.problem, .error, .unclear].contains(e.kind) ? "!" : " "
            let kind = e.kind.rawValue.padding(toLength: 12, withPad: " ", startingAt: 0)
            out("\(mark)\(Self.time(e.t)) \(kind) \(e.full)\(e.data?["repeated"].map { " (noch \($0)-mal)" } ?? "")")
            details(e).forEach { out(String(repeating: " ", count: 23) + $0) }
        }
    }

    private static func time(_ t: Double) -> String {
        let s = number(t, 2)
        return String(repeating: " ", count: max(0, 9 - s.count)) + s
    }

    private func details(_ e: Entry) -> [String] {
        guard let data = e.data else { return [] }
        if wish.everything, e.text != FrameHistory.text { return data.sorted { $0.key < $1.key }.map { "\($0.key): \($0.value)" } }
        switch e.kind {
        case .measure:
            var lines = Self.pieces(data["pieces"])
            lines += Self.pieces(data["odd"]).map { "kein Teil: \($0)" }
            lines.append("Blattkante oder Hütchen \(data["drift"] ?? "?")\(data["drift"].map { if case .number = $0 { " cm" } else { "" } } ?? "") neben dem Soll, Bewegung \(data["motion"] ?? "?") %, \(data["frames"] ?? "?") Bilder, davon \(data["raisedFrames"] ?? "?") mit Hand laut LiDAR und \(data["oddFrames"] ?? "?") mit Fremdem")
            return lines
        case .performance where e.text == FrameHistory.text:
            let rows = FrameHistory.rows(e)
            // Twice per second is enough to see how it came to that; every change of what is seen matters
            var shown = -Double.infinity, before = ""
            return ["    Zeit  Bewegung  Teile  Fremdes  Hand  Lage  ms"] + rows.enumerated().compactMap { i, row in
                guard case .number(let t)? = row["t"] else { return nil }
                let state = ["pieces", "odd", "raised", "tracking"].map { row[$0]?.description ?? "" }
                guard wish.everything || t - shown >= 0.5 || state.joined() != before || i == rows.count - 1 else { return nil }
                shown = t
                before = state.joined()
                return "\(Self.time(t))  \(row["motion"] ?? "")  \(state.joined(separator: "  "))  \(row["cost"] ?? "")"
            }
        case .phase, .verdict, .colors, .tap: return []
        default:
            let text = Value.group(data.filter { !["repeated", "moment", Entry.typed].contains($0.key) }).description
            return text.count <= 2 ? [] : [text.count > 180 ? "\(text.prefix(180)) …" : text]
        }
    }

    private static func pieces(_ value: Value?) -> [String] {
        guard case .list(let all)? = value else { return [] }
        return all.compactMap { piece in
            guard case .group(let p) = piece else { return nil }
            func n(_ key: String, _ digits: Int) -> String { if case .number(let x)? = p[key] { number(x, digits) } else { "?" } }
            return "\(p["color"] ?? "ohne Farbe") \(n("x", 1))|\(n("y", 1)), \(n("width", 1)) × \(n("height", 1)) cm, Farbton \(n("hue", 0))°, Sättigung \(n("saturation", 2))"
                + (p["lidar"] == nil ? "" : ", LiDAR \(n("lidar", 1)) cm") + (p["covered"] == true ? ", verdeckt" : "")
        }
    }

    // MARK: Moments

    private mutating func moments(_ folder: SessionFolder) {
        let numbers = folder.momentNumbers().filter { wish.moment == nil || wish.moment == $0 }
        out(numbers.isEmpty ? "\nKeine Momente\(wish.moment.map { " mit der Nummer \($0)" } ?? "")" : "\nMomente\(wish.settings.isEmpty ? "" : ", nachgerechnet mit " + wish.settings.sorted { $0.key < $1.key }.map { "\($0.key)=\($0.value)" }.joined(separator: ", "))")
        for n in numbers {
            do { show(try folder.moment(n), folder) } catch { out("\n\(n): nicht lesbar, \(error)") }
        }
    }

    private mutating func show(_ m: Moment, _ folder: SessionFolder) {
        out("\n\(m.number): \(m.reason), \(number(m.t, 2)) s, Lage \(m.tracking)")
        if m.format > Moment.currentFormat { out("  Neueres Format \(m.format), das Programm kennt \(Moment.currentFormat)") }
        if let l = m.look {
            out("  Belichtung \(number(l.exposure * 1000)) ms, ISO \(number(l.iso, 0)), \(l.exposureHeld ? "festgehalten" : "automatisch"); Weißabgleich \(l.balance.map { number($0, 2) }.joined(separator: " / ")), \(l.balanceHeld ? "festgehalten" : "automatisch")")
        }
        let changed = Settings().changes(to: m.settings)
        if !changed.isEmpty { out("  Vom Standard abweichend: \(changed.map { "\($0.name)=\($0.new)" }.joined(separator: ", "))") }
        if let sheet = m.sheet {
            let view = SheetView(sheet: sheet, camera: m.camera)
            out("  \(m.field?.kind == .table ? "Feld" : "Blatt") \(number(sheet.size.width)) × \(number(sheet.size.depth)) cm, Kamera \(number(view.cameraOnSheet.z)) cm hoch, Blick \(number(view.angle, 0))° steil\(m.field.map { view.sees($0, rim: 0) } ?? view.wholeSheetVisible ? "" : ", ragt aus dem Bild")")
        } else { out("  Kein Feld gesetzt") }
        if let field = m.field, field.kind == .table {
            out("  Hütchen als Ecken: \(field.outline.enumerated().map { i, p in "\(word(field.marks.indices.contains(i) ? field.marks[i].color : nil)) \(number(p.x))|\(number(p.y))" }.joined(separator: ", ")). Leerer Tisch: \(m.ground.map { "aus \($0.pictures) Bildern gelernt" } ?? "nicht gelernt")")
        }
        if m.format >= 2 { out("  Tischfläche: \(m.plane == nil ? "unbekannt" : "bekannt")\(m.plane.flatMap { p in m.sheet.map { s in Self.gap(p, s) } } ?? "")") }

        guard let url = folder.picture(of: m) else { return out("  Ohne Bild, nichts nachzurechnen. Aufgezeichnet: \(m.sight.map(Self.words) ?? "nichts")") }
        guard let image = PictureReader.read(url) else { return out("  Bild nicht lesbar: \(url.lastPathComponent)") }
        guard image.width == m.camera.width, image.height == m.camera.height else { return out("  Bild hat \(image.width) × \(image.height) statt \(m.camera.width) × \(m.camera.height) px") }
        let depth = folder.depth(of: m)
        if m.depth != nil, depth == nil { out("  Tiefe nicht lesbar, Ergebnis ohne LiDAR") }

        let settings = Settings(values: m.settings.values.merging(wish.settings) { $1 }) ?? m.settings
        let new = replay(m, image: image, depth: depth, settings: settings)
        if m.sheet != nil {
            out("  aufgezeichnet: \(m.sight.map(Self.words) ?? "nicht ausgewertet")")
            out("  nachgerechnet: \(Self.words(new))")
            if let old = m.sight {
                switch Comparison(old, new) {
                case .identical: out("  = identisch")
                case .rounding: out("  = gleich bis auf Rundung")
                case .different(let list):
                    if settings == m.settings { differing.append(m.number) }
                    for line in list { out("  ≠ \(line)") }
                }
            }
            let drift = eyes(m, image: image, depth: depth)?.drift()
            out("  \(m.field?.kind == .table ? "Hütchen" : "Blattkante") neben dem Soll: \(drift.map { $0.isFinite ? "\(number($0, 2)) cm" : "nicht gefunden" } ?? "nicht prüfbar")")
            if let pattern = m.pattern, m.reason == "Urteil" {
                out("  Urteil aus diesem einen Bild (die App nimmt den Median aus \(settings.frames)): \(judge(pattern: pattern, found: new.pieces, tolerance: settings.tolerance).text)")
            }
        }
        guard let target = wish.pictures else { return }
        let file = URL(fileURLWithPath: target).appendingPathComponent("\(folder.url.standardizedFileURL.lastPathComponent)-\(String(format: "%03d", m.number)).png")
        try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        let done = annotate(image, m, seen: new, settings: settings).map { PictureReader.write($0, to: file) } ?? false
        out(done ? "  Bild: \(file.path)" : "  Bild nicht geschrieben: \(file.path)")
    }

    /// How far the table as measured in this picture lies above or below the field
    private static func gap(_ plane: TablePlane, _ sheet: Sheet) -> String {
        let n = plane.normal, m = Vec3(sheet.origin.x + (sheet.right.x * sheet.size.width + sheet.back.x * sheet.size.depth) / 200, sheet.origin.y + (sheet.right.y * sheet.size.width + sheet.back.y * sheet.size.depth) / 200, sheet.origin.z + (sheet.right.z * sheet.size.width + sheet.back.z * sheet.size.depth) / 200), d = (m.x - plane.point.x) * n.x + (m.y - plane.point.y) * n.y + (m.z - plane.point.z) * n.z
        return ", Feld \(number(abs(d) * 100, 2)) cm \(d < 0 ? "darunter" : "darüber")"
    }

    private static func words(_ s: Sight) -> String {
        let pieces = s.pieces.map { "\(word($0.color)) \(place($0))\($0.covered ? " verdeckt" : "")" }
        let odd = s.odd.map { "kein Teil \(place($0)) (\(number($0.width)) × \(number($0.height)) cm)" }
        return (pieces.isEmpty ? ["keine Teile"] : pieces).joined(separator: ", ") + (odd.isEmpty ? "" : "; " + odd.joined(separator: ", ")) + (s.raised ? "; Hand laut LiDAR" : "")
    }
}
