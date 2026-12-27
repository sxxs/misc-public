"""Renders the character voices in advance with Qwen3-TTS (Apache 2.0). Runs on a CPU (about 5 s of work per second of speech).

  pip install torch qwen-tts soundfile faster-whisper scipy
  node werkzeug/saetze.mjs > saetze.json
  python werkzeug/stimmen.py saetze.json <folder with models> <work folder>     # renders what is missing, checks it, writes stimmen/

Models from huggingface.co: Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign as `vd`, Qwen/Qwen3-TTS-12Hz-1.7B-Base as `base`.
Every character is designed once from a description (werkzeug/vorlagen keeps that reference; check by ear and with a classifier that it is the right gender), then all lines are cloned from it, so the voice stays the same.
"""
import concurrent.futures, difflib, json, os, re, subprocess, sys
import numpy as np, scipy.signal as sig, soundfile as sf, torch
K = 'wie in einem deutschen Kinderhörspiel.'
FIGUREN = {
  'BRÖMMEL': ('Eine vornehme, strenge deutsche Museumsdirektorin um die sechzig, helle, scharfe, sehr artikulierte Stimme, schnell, theatralisch, ungeduldig und herrisch, ' + K, 'Sie haben zehn Sekunden. Wer sind Sie? Endlich jemand mit Erfahrung! Sie sind eingestellt.'), # designed for the director, came out as a strict man: just right for the night guard
  'SCHACHT': ("gender: Female. age: 50 years old. pitch: medium-high female pitch, slightly nasal. A haughty headmistress: icy, cutting, precise, bossy, raises her voice at questions, German children's radio play.", 'Sie haben zehn Sekunden. Wer sind Sie? Endlich jemand mit Erfahrung! Sie sind eingestellt.'),
  'KOWALKE': ('Ein alter, knurriger deutscher Hausmeister, sehr tiefe, raue, kratzige Stimme, müde, trocken und lässig, brummt mit Ruhrpott-Charme, ' + K, 'Na. Neu hier? Ich bin seit dreißig Jahren hier. Weißt du, wie oft ich schuld war? Nie!'),
  'AUDIOGUIDE': ('Eine glatte, überfreundliche deutsche Frauenstimme wie eine Museumsführung vom Band, gleichmäßig, sachlich, professionell, mit einem Hauch Verachtung.', 'Hier sehen Sie einen Menschen, der gerade lügt. Das Ding ist nicht kaputt. Das Ding ist enttäuscht.'),
  'STATUE': ('Ein uralter, würdevoller römischer Kaiser, der Schnupfen hat: tiefe, verschnupfte, nasale, erschöpfte Männerstimme, sehr langsam, pathetisch und leidend, spricht Deutsch.', 'Entschuldigung. Ich war krank. Jetzt geht es mir wieder besser. Und wer sind Sie?'),
  'IDA': ("gender: Female. age: 9 years old child. pitch: high, clear little girl's voice. Smart, dry, precise, skeptical, a bit cheeky, speaks clearly, German children's radio play.", 'Nein. Einer fehlt. Ich sage immer die Wahrheit. Und warum hat der Dino eine Nase aus Gips?'),
  'ZAHL': ("gender: Male. age: 35 years old. pitch: medium-high male tenor, thin and nervous. A pedantic, overwhelmed substitute teacher, hectic, slightly squeaky when excited, German children's radio play.", 'Kinder! Nichts anfassen! Durchzählen! Vierundzwanzig. Alle da. Sehr gut! Das kommt in den Test.'),
  'MAMA': ("gender: Female. age: 85 years old, very elderly. pitch: low female pitch. texture: raspy, croaky, hoarse, trembling old woman. Bossy, dry, mischievous grandmother in a German radio play for children.", 'So. Da bin ich wieder. Ich war nur kurz weg. Nummer eins. Haken dran. Und wer bist du?'),
  'MUTTER': ("gender: Female. age: 42 years old, adult mother. pitch: medium-low, warm. speed: calm, a little slow. texture: warm, dry, relaxed. A patient, ironic mother in a German radio play for children who has long seen through everything.", 'Aha. Und wo ist es? Bei uns ist nie alles in Ordnung. Aber der Aufzug ist wirklich lieb.'),
  'DINO': ("gender: Male. age: 80 years old, elderly gentleman. pitch: very low bass. speed: slow, careful. volume: soft, quiet. texture: deep, warm, gentle, slightly breathy. An extremely polite old gentleman who does not want to startle anybody, German children's radio play.", 'Entschuldigen Sie bitte. Ich war nur kurz weg. Das hätte man mir auch mal sagen können. Doch. Gleich.'),
  'FAHRGAST': ("gender: Male. age: 60 years old. pitch: medium male baritone, light. speed: calm, a little hesitant. volume: soft, quiet. texture: gentle, slightly dry and rusty from not having spoken for years. A shy, extremely polite gentleman in a German children's radio play, friendly, dignified, a bit lost.", 'Guten Abend. Ich wollte vor zwanzig Jahren nur kurz nach oben fahren. Seitdem wohne ich hier. Es ist sehr schön, wenn man einen Schirm hat.'),
  'OPA': ("gender: Male. age: 80 years old. pitch: very low bass. speed: calm. texture: gravelly, crackling, weathered, warm, amused. A very old sea bear of a grandfather who sells ice cream, deep growling voice, kind, German children's radio play.", 'Ich sehe Rot. Schön. Dann warten wir so lange. Nach Ihnen, bitte. Wir haben ja Zeit. Und was darf es für Sie sein?'),
  'DRÜBEN': ("gender: Female. age: 12 years old girl. pitch: high, bright, clear. speed: measured, very articulate. A girl imitating an important official on the radio, precise, formal, polite, full sentences with small pauses, German children's radio play.", 'Hier ist Drüben. Verstanden. Bei uns ist auch Rot. Haben Sie noch Zeit? Das ist nett. Nach Ihnen. Ende.'),
  'LEHNE': ("gender: Male. age: 35 years old. pitch: medium male, light. speed: measured. texture: dry, flat, sober, slightly nasal, grumpy, tired. A lanky delivery man, deadpan, unimpressed, German children's radio play.", 'Lehne mein Name. Dreiundfünfzig Stühle. Ich trage nicht. Ich liefere. Und wann geht es hier weiter?'),
  'KURZ': ("gender: Female. age: 38 years old, adult woman. pitch: medium female pitch. speed: even, steady. texture: matter-of-fact, crisp, calm, like somebody reading out a manual. A technician who repairs traffic lights, dry, correct, German children's radio play.", 'Hier ist Kurz. Nur Kurz. Ich komme, sobald es weitergeht. Ich darf am Steuer nicht. Wo genau stehen Sie denn?'),
  'BRÄUTIGAM': ("gender: Male. age: 34 years old, grown man. pitch: medium-low male. speed: lively, uneven. texture: soft, round, slightly husky, worried and friendly. A big gentle man who panics politely, German children's radio play.", 'Sagen Sie ihr, nein, sagen Sie ihr nichts. Doch. Alles! Ich heirate morgen um elf! Ich habe einen Strauß für dich. Er wird nur langsam müde.')}
AUSSPRACHE = {'Beneidenswert.': 'Be-neidens-wert.', # otherwise Ben-eidenswert
  'Zweitausend': 'Zwei Tausend', 'zweitausend': 'zwei tausend', # what the model is told to say; as one word it says Zweit-ausend
  '… ausgestorben': 'Ausgestorben', # she goes on after an interruption; a line must not begin with dots
  'Das Wort nicht kann': 'Das Wort: „Nicht“ – kann'} # a quoted word needs a pause before and after it
def laut(t):
    for a, b in AUSSPRACHE.items(): t = t.replace(a, b)
    return t
EXTRA = {'AUDIOGUIDE': 'highpass=f=350,lowpass=f=4200,',
  'DINO': 'atempo=0.84,', # in no hurry for 66 million years
  'MAMA': 'asetrate=24000*0.88,aresample=24000,atempo=1.19,adelay=100:all=1,vibrato=f=6:d=0.16,atrim=start=0.1,asetpts=PTS-STARTPTS,'} # older than her daughter: lower and a little shaky. ffmpeg's vibrato starts with garbage from memory, hence the silence that is cut off again
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'stimmen')
saetze = json.load(open(sys.argv[1])); modelle, arbeit = sys.argv[2:4]; nur = sys.argv[4:]; os.makedirs(arbeit, exist_ok=True); os.makedirs(ZIEL, exist_ok=True)
roh = lambda i: f'{arbeit}/{i}.wav'; ref = lambda w: f'{arbeit}/vorlage-{w}.wav'; wort = lambda t: re.sub(r'[^a-zäöüß ]', '', t.lower().replace('24', 'vierundzwanzig').replace('25', 'fünfundzwanzig')) # the checker writes digits

def modell(n):
    from qwen_tts import Qwen3TTSModel
    return Qwen3TTSModel.from_pretrained(f'{modelle}/{n}', device_map='cpu', dtype=torch.bfloat16)
def sprechen(liste, saat):
    m = modell('base')
    for w in FIGUREN:
        L = sorted((s for s in liste if s['wer'] == w), key=lambda s: len(s['text'])); v = L and m.create_voice_clone_prompt(ref_audio=ref(w), ref_text=FIGUREN[w][1])
        for i in range(0, len(L), 6):
            g = L[i:i + 6]; torch.manual_seed(saat); W, sr = m.generate_voice_clone(text=[laut(s['text']) for s in g], language=['German'] * len(g), voice_clone_prompt=v * len(g), max_new_tokens=160)
            for s, x in zip(g, W): sf.write(roh(s['id']), x, sr)
            print(w, i + len(g), '/', len(L), flush=True)
def pruefen(liste): # compares a transcript with the text, returns what sounds wrong, is cut off or far too long
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8'); schlecht = []
    for s in liste:
        x, sr = sf.read(roh(s['id'])); t = ' '.join(a.text for a in m.transcribe(sig.resample_poly(x, 2, 3).astype(np.float32), language='de', beam_size=2)[0]); q = difflib.SequenceMatcher(None, wort(s['text']).replace(' ', ''), wort(t).replace(' ', '')).ratio(); d = len(x) / sr
        if q < .8 or d > 1.6 + len(s['text']) * .13: schlecht.append(s); print('%.2f %.1fs' % (q, d), s['wer'], s['id'], s['text'], '->', t.strip(), flush=True)
    return schlecht
def ausgeben():
    def eins(s):
        x, sr = sf.read(roh(s['id'])); n = sr // 50; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); d = max(.2, (e > .03 * e.max()).sum() / 50); cps = len(s['text']) / d # characters per second without pauses
        ruhig = f'atempo={max(.82, 21 / cps):.3f},' if cps > 21 and s['wer'] != 'AUDIOGUIDE' else '' # some short lines come out hasty
        f = ruhig + EXTRA.get(s['wer'], '') + 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-18:TP=-2:LRA=11'
        if ruhig: print('ruhiger', '%.1f' % cps, s['wer'], s['text'])
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', roh(s['id']), '-af', f, '-ar', '24000', '-ac', '1', '-b:a', '48k', f"{ZIEL}/{s['id']}.mp3"], check=True)
    with concurrent.futures.ThreadPoolExecutor(4) as p: list(p.map(eins, saetze))
    ids = [s['id'] for s in saetze]; json.dump(sorted(ids), open(f'{ZIEL}/liste.json', 'w'))
    for f in os.listdir(ZIEL):
        if f.endswith('.mp3') and f[:-4] not in ids and not f.startswith('vorlage'): os.remove(f'{ZIEL}/{f}')

if __name__ == '__main__':
    if nur == ['ausgeben']: ausgeben(); sys.exit()
    for w in FIGUREN:
        v = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vorlagen', w.lower().replace('ö', 'oe').replace('ä', 'ae').replace('ü', 'ue') + '.flac')
        if not os.path.exists(ref(w)) and os.path.exists(v): x, sr = sf.read(v); sf.write(ref(w), x, sr)
    fehlt = [w for w in FIGUREN if not os.path.exists(ref(w))]
    if fehlt:
        m = modell('vd')
        for w in fehlt: torch.manual_seed(1); x, sr = m.generate_voice_design(text=FIGUREN[w][1], language='German', instruct=FIGUREN[w][0]); sf.write(ref(w), x[0], sr)
        del m
    offen = [s for s in saetze if s['id'] in nur or not os.path.exists(roh(s['id']))]; saat = 7
    if offen: sprechen(offen, saat)
    offen = pruefen(offen)
    while offen and saat < 10: saat += 1; sprechen(offen, saat); offen = pruefen(offen)
    ausgeben(); print('fertig, weiterhin auffällig:', [s['text'] for s in offen])
