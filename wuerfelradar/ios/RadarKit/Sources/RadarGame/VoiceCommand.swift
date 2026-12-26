import Foundation

/// What a player can say instead of pressing a button
public enum VoiceCommand: String, CaseIterable, Sendable {
    /// "Merken": the pattern lies there
    case remember
    /// "Neues Muster": gives the present round up
    case newPattern
    /// "Noch mal": hear the judgement once more
    case again

    /// So sure the recogniser has to be of every word. A wrong `newPattern` destroys a round, the others do little harm.
    public var leastConfidence: Double { self == .newPattern ? 0.8 : 0.5 }

    /// s without a word before and after. People talk at the table, and only a call of its own is meant for the app.
    public var silence: Double { self == .newPattern ? 1 : 0.5 }

    /// Whole calls, without spaces: recognisers write "noch mal" and "nochmal"
    private var calls: Set<String> {
        switch self {
        case .remember: ["merken", "merke", "merkdirdas", "merkedirdas", "merksdir", "merkesdir", "merkdiresdas", "mustermerken", "dasmustermerken", "dasmerken", "merkdirdasmuster"]
        // Not "ein neues Muster": recognisers make it of "kein neues Muster"
        case .newPattern: ["neuesmuster", "neuesmusterlegen"]
        case .again: ["nochmal", "nocheinmal", "nochmalhören", "nocheinmalhören", "nochmalabspielen", "nocheinmalabspielen", "nochmalpiepen", "nocheinmalpiepen",
                      "nochmalprüfen", "nocheinmalprüfen", "wiederholen", "wiederholung"]
        }
    }

    /// Said around a command without a meaning of their own
    private static let fillers: Set<String> = ["bitte", "ok", "okay", "so", "also", "jetzt", "ja", "äh", "ähm", "und"]

    /// The command and the words that make it
    fileprivate static func exactly(_ words: ArraySlice<HeardWord>) -> (command: VoiceCommand, words: ArraySlice<HeardWord>)? {
        var rest = words
        while let first = rest.first, fillers.contains(first.text) { rest.removeFirst() }
        while let last = rest.last, fillers.contains(last.text) { rest.removeLast() }
        let call = rest.map(\.text).joined()
        return allCases.first { $0.calls.contains(call) }.map { ($0, rest) }
    }
}

/// One word as the recogniser has understood it
public struct HeardWord: Equatable, Sendable {
    public var text: String
    /// 0 to 1
    public var confidence: Double
    /// s from the beginning of the recording
    public var at, duration: Double
    public init(_ text: String, confidence: Double, at: Double, duration: Double) {
        self.text = text; self.confidence = confidence; self.at = at; self.duration = duration
    }
}

/// A command that was heard, and whether it counts
public struct HeardCommand: Equatable, Sendable {
    public var command: VoiceCommand
    /// That of the least certain word
    public var confidence: Double
    public var counts: Bool { confidence >= command.leastConfidence }
}

/// The command in the last thing that was said, if nothing else was said with it. "Das muss ich mir merken" is none.
public func command(in words: [HeardWord]) -> HeardCommand? {
    var calls: [[HeardWord]] = []
    for word in words.flatMap(split) {
        if let last = calls.last?.last, word.at - last.at - last.duration < VoiceCommand.remember.silence { calls[calls.count - 1].append(word) } else { calls.append([word]) }
    }
    guard let call = calls.last, let found = VoiceCommand.exactly(call[...]) else { return nil }
    if calls.count > 1, let before = calls[calls.count - 2].last, call[0].at - before.at - before.duration < found.command.silence { return nil }
    return HeardCommand(command: found.command, confidence: found.words.map(\.confidence).min() ?? 0)
}

/// Whether an unfinished text may end in a command, so that it is worth asking for the final one. Times and confidence
/// are only known then.
public func mayEndInCommand(_ text: String) -> VoiceCommand? {
    let words = normal(text).map { HeardWord($0, confidence: 0, at: 0, duration: 0) }
    return (0..<min(6, words.count)).lazy.compactMap { VoiceCommand.exactly(words.suffix($0 + 1))?.command }.first
}

/// A recogniser may put several words into one piece
private func split(_ word: HeardWord) -> [HeardWord] {
    let parts = normal(word.text), share = word.duration / Double(max(1, parts.count))
    return parts.enumerated().map { HeardWord($1, confidence: word.confidence, at: word.at + share * Double($0), duration: share) }
}

private func normal(_ text: String) -> [String] {
    // "ä" may come as one character or as two
    text.precomposedStringWithCanonicalMapping.lowercased().replacingOccurrences(of: "'", with: "").replacingOccurrences(of: "’", with: "")
        .split { !$0.isLetter && !$0.isNumber }.map(String.init)
}
