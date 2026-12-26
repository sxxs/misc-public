import XCTest
@testable import RadarGame

final class VoiceCommandTests: XCTestCase {
    /// Words said one after the other; a number is a pause in s
    private func say(_ parts: Any..., confidence: Double = 0.9) -> [HeardWord] {
        var t = 3.0, words: [HeardWord] = []
        for part in parts {
            if let pause = part as? Double { t += pause; continue }
            for w in (part as! String).split(separator: " ") {
                words.append(HeardWord(String(w), confidence: confidence, at: t, duration: 0.3))
                t += 0.35
            }
        }
        return words
    }

    func testCommandsAndTheirVariants() {
        let all: [VoiceCommand: [String]] = [
            .remember: ["merken", "Merken!", "bitte merken", "Merken bitte", "okay, jetzt merken", "Merk dir das", "merke dir das", "Merk’s dir", "Merk's dir", "Muster merken", "Das Muster merken"],
            .again: ["noch mal", "Nochmal", "Noch einmal", "nochmal bitte", "Noch mal hören", "Noch mal ho\u{308}ren", "bitte noch einmal abspielen", "wiederholen"],
            .newPattern: ["Neues Muster", "neues muster bitte", "So, neues Muster!", "Neues Muster legen"],
        ]
        for (wanted, texts) in all {
            for text in texts {
                XCTAssertEqual(command(in: say(text))?.command, wanted, text)
                XCTAssertEqual(mayEndInCommand(text), wanted, text)
            }
        }
    }

    func testTalkAtTheTableIsNoCommand() {
        for text in ["Das muss ich mir merken", "Kannst du dir das merken", "Hast du dir das gemerkt", "nicht merken", "Ich probiere es noch mal", "noch mal von vorn",
                     "Lass mich noch mal schauen", "Das ist ein schönes neues Muster", "Neues Muster brauchen wir nicht", "kein neues Muster", "ein neues Muster", "neues Messer",
                     "neues", "Muster", "neue Muster", "noch", "mal", "bitte", "ja", "", "!", "äh so"] {
            XCTAssertNil(command(in: say(text)), text)
        }
    }

    func testOnlyTheLastCallCounts() {
        XCTAssertEqual(command(in: say("Der rote war links", 0.7, "merken"))?.command, .remember)
        XCTAssertNil(command(in: say("merken", 0.7, "nein warte")))
        XCTAssertNil(command(in: say("das muss ich mir", 0.2, "merken")))
        XCTAssertEqual(command(in: say("merken", 0.7, "merken"))?.command, .remember)
    }

    func testNewPatternNeedsSilenceBefore() {
        XCTAssertNil(command(in: say("wollen wir ein", 0.7, "neues Muster")))
        XCTAssertEqual(command(in: say("gut gemacht", 1.2, "neues Muster"))?.command, .newPattern)
        XCTAssertGreaterThan(VoiceCommand.newPattern.silence, VoiceCommand.again.silence)
    }

    func testConfidence() {
        func counts(_ text: String, _ confidence: Double) -> Bool? { command(in: say(text, confidence: confidence))?.counts }
        XCTAssertEqual(counts("merken", 0.5), true)
        XCTAssertEqual(counts("merken", 0.49), false)
        XCTAssertEqual(counts("noch mal", 0), false)
        XCTAssertEqual(counts("neues Muster", 0.79), false)
        XCTAssertEqual(counts("neues Muster", 0.8), true)
        // The weakest word of the command decides, not the politeness round it
        let words = [HeardWord("neues", confidence: 0.95, at: 0, duration: 0.3), HeardWord("Muster", confidence: 0.6, at: 0.3, duration: 0.4), HeardWord("bitte", confidence: 0.2, at: 0.7, duration: 0.3)]
        XCTAssertEqual(command(in: words), HeardCommand(command: .newPattern, confidence: 0.6))
        XCTAssertEqual(command(in: [HeardWord("merken", confidence: 0.9, at: 0, duration: 0.3), words[2]])?.confidence, 0.9)
    }

    /// Recognisers put known phrases into one piece
    func testSeveralWordsInOnePiece() {
        XCTAssertEqual(command(in: [HeardWord("neues Muster ", confidence: 0.85, at: 1, duration: 0.9)])?.command, .newPattern)
        XCTAssertEqual(command(in: [HeardWord("noch mal", confidence: 0.85, at: 1, duration: 0.6)])?.command, .again)
    }

    func testWithoutTimesNothingIsTornApart() {
        let words = "das muss ich mir merken".split(separator: " ").map { HeardWord(String($0), confidence: 1, at: 0, duration: 0) }
        XCTAssertNil(command(in: words))
    }

    func testUnfinishedTextAsksForTheFinalOne() {
        XCTAssertEqual(mayEndInCommand("Das muss ich mir merken"), .remember) // the final one then says no
        XCTAssertNil(mayEndInCommand("merken wir uns"))
        XCTAssertNil(mayEndInCommand(""))
    }
}
