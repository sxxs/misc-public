#!/bin/zsh
# Fetches the recorded sessions from a paired iPhone, by cable or Wi-Fi.
#
#   werkzeug/protokolle-holen.sh <Zielordner> [Gerätename oder UDID]
#
# Needs Xcode and an app that was signed for development: iOS lets nobody else read the data of an app.
# With a bundle identifier of your own: WUERFELRADAR_ID=... werkzeug/protokolle-holen.sh ...
set -eu -o pipefail

id=${WUERFELRADAR_ID:-io.github.sxxs.wuerfelradar}
sterben() { print -u2 -- "$1"; exit 1 }

[[ $# -ge 1 && $# -le 2 && $1 != -* ]] || sterben "So geht es: $0 <Zielordner> [Gerätename oder UDID]"
ziel=${1:A}
geraet=${2:-}

# The recordings show somebody's table and the repository is public
da=$ziel
while [[ ! -d $da ]]; do da=${da:h}; done
oben=$da
while true; do
  [[ ! -e $oben/.git ]] || sterben "$ziel liegt in einem Git-Repo. Nimm einen Ordner außerhalb, Aufnahmen gehören nicht ins Repo."
  [[ $oben != / ]] || break
  oben=${oben:h}
done

arbeit=$(mktemp -d)
trap 'rm -rf -- "$arbeit"' EXIT

if [[ -z $geraet ]]; then
  xcrun devicectl list devices --quiet --json-output "$arbeit/geraete.json" >/dev/null || sterben "devicectl antwortet nicht. Ist Xcode eingerichtet?"
  xcrun python3 - "$arbeit/geraete.json" >"$arbeit/liste" <<'ENDE'
import json, sys
for d in json.load(open(sys.argv[1])).get("result", {}).get("devices", []):
    p = d.get("properties", {})
    # Older versions of Xcode know only the second name of each group
    hardware = p.get("hardware") or d.get("hardwareProperties", {})
    connection = p.get("connection") or d.get("connectionProperties", {})
    state = p.get("state") or d.get("deviceProperties", {})
    if "iPhone" not in (hardware.get("productFamily"), hardware.get("deviceType")) or connection.get("pairingState") != "paired":
        continue
    print(hardware.get("udid") or d.get("identifier"), state.get("name", "?"), hardware.get("marketingName") or hardware.get("productType", "?"), sep="\t")
ENDE
  zeilen=(${(f)"$(<"$arbeit/liste")"})
  case ${#zeilen} in
    0) sterben "Kein gekoppeltes iPhone gefunden. Verbinde es per Kabel, entsperre es und vertraue diesem Mac." ;;
    1) geraet=${zeilen[1]%%$'\t'*} ;;
    *) print -u2 -- "Mehrere iPhones. Nenne eines davon als zweites Argument:"
       print -u2 -l -- $zeilen
       exit 1 ;;
  esac
fi

mkdir -p "$ziel" "$arbeit/kopie"
print "Hole die Protokolle …"
xcrun devicectl device copy from --device "$geraet" --domain-type appDataContainer --domain-identifier "$id" \
  --source "Library/Application Support/Protokolle" --destination "$arbeit/kopie" --quiet \
  || sterben "Das ging nicht. Ist das iPhone entsperrt und in der Nähe, die App von Xcode installiert und schon einmal gestartet?"

# Whether devicectl puts the folder itself or only what is in it there, the sessions are where a sitzung.json lies
neu=0
for kopf in "$arbeit"/kopie/**/sitzung.json(N); do
  sitzung=${kopf:h}
  name=${sitzung:t}
  [[ $name =~ '^[0-9]+-[a-z0-9]+$' ]] || continue
  # The same session fetched earlier is older and may be incomplete
  rm -rf -- "${ziel:?}/$name"
  mv -- "$sitzung" "$ziel/$name"
  neu=$((neu + 1))
done
[[ $neu -gt 0 ]] || sterben "Es kam nichts an. Vielleicht hat die App noch nichts aufgezeichnet."

print "$neu Sitzungen in $ziel\n"
xcrun python3 - "$ziel" <<'ENDE'
import json, pathlib, sys
states = {"ended": "beendet", "background": "im Hintergrund", "running": "ohne Ende: läuft oder brach ab", "broken": "ABGEBROCHEN"}
def number(folder): return int(folder.name.split("-")[0]) if folder.name.split("-")[0].isdigit() else 0
for folder in sorted((f.parent for f in pathlib.Path(sys.argv[1]).glob("*/sitzung.json")), key=number):
    try: head = json.loads((folder / "sitzung.json").read_text())
    except ValueError: print(folder.name, "sitzung.json beschädigt"); continue
    kinds, last = {}, 0
    course = folder / "verlauf.jsonl"
    for line in course.read_text(errors="replace").splitlines() if course.exists() else []:
        try: entry = json.loads(line)
        except ValueError: continue
        kinds[entry["kind"]] = kinds.get(entry["kind"], 0) + 1
        last = entry["t"]
    counts = ", ".join(f"{kinds[k]} {name}" for k, name in [("verdict", "Urteile"), ("unclear", "unklar"), ("problem", "Probleme"), ("error", "Fehler")] if k in kinds)
    print(f'{folder.name}  {head["begun"]}  {head["model"]}, {head["system"]}, App {head["app"]} ({head["build"]}){", Demo" if head["demo"] else ""}  '
          f'{head.get("duration") or last:.0f} s, {len(list(folder.glob("momente/*.json")))} Momente{", " + counts if counts else ""}, {states.get(head["state"], head["state"])}')
ENDE
print "\nNachrechnen: swift run -c release --package-path ${0:A:h}/nachspiel --scratch-path <Bauordner> nachspiel ${(q-)ziel}/<Sitzung>"
