# Abschlussbericht: dielaufkatze.de eingerichtet

25.12.2026, nach `ANLEITUNG.md`, Abschnitte 1 bis 3. **https://dielaufkatze.de/ läuft mit Version 2.5.0** und holt sich neue Versionen selbst von `main`. Abschnitt 4 (Umschalten) ist nicht gemacht: `LIVE` in `umzug.js` steht weiter auf `false`.

## Abweichung von der Anleitung

Nur `dielaufkatze.de` und `www.dielaufkatze.de` sind eingerichtet. `die-laufkatze.de` ist nicht registriert und nicht geplant. Auf dem Server fehlt deshalb die Zeile `ServerAlias`, und das Zertifikat gilt nur für die zwei Namen. `dielaufkatze.de.conf` und `ANLEITUNG.md` hier im Ordner nennen den zweiten Namen noch.

## Eingerichtet

- Systembenutzer `dielaufkatze`, Ordner `/var/www/dielaufkatze` mit `.htaccess`, Skript `/usr/local/bin/dielaufkatze-abholen`
- Dienst und Timer `dielaufkatze` (alle zwei Minuten, startet nach einem Neustart von selbst)
- Virtual Hosts für Port 80 und 443, Zertifikat bis 25.03.2027, erneuert sich selbst

Bestehende Seiten, Zertifikate und Dienste wurden nicht geändert, Apache wurde nur neu geladen.

## Geprüft

| Prüfung | Ergebnis |
|---|---|
| `http` und `www` leiten auf https://dielaufkatze.de/ | ja (301), `http://www` in zwei Schritten |
| Startseite | 200, `no-cache`, Content-Security-Policy, kein Cookie |
| `stand.txt` | gleich `git rev-parse origin/main:jumpcat` |
| `js/main.js?v=2.5.0` | 200, `text/javascript`, `immutable` |
| `.htaccess`, `tools/stamp.mjs` | 403, 404 |
| Log-Format ohne IP in beiden Hosts auf Port 443 | ja, keine IPv4-Adresse im Zugriffslog |
| flipschach.de, tippdichraus.de, hierkeinpony.de, getstormglass.com | weiterhin 200 |
| `certbot renew --dry-run` | erfolgreich für alle Zertifikate |
| Chrome | erstes Türchen mit Tonsignal, Einstellungen, Impressum, Datenschutz, Neuladen, Start ohne Netz; keine Fehler in der Konsole, keine fremden Adressen |
| Safari | erstes Türchen läuft, Service Worker aktiv |

Türchen 1 hat in beiden Browsern der eingebaute Bot gespielt (`?bot`), kein Mensch.

## Offen

- **Safari:** Ton, Einstellungen und Start ohne Netz sind nicht geprüft. Die Konsole zeigte blockierte Schriften und Meldungen eines Werbeblockers. Das Spiel enthält keine eingebetteten Schriften, und in Chrome ohne Erweiterungen fehlen die Meldungen; vermutlich stammen sie von Safari-Erweiterungen.
- **iPhone, iPad und Android:** nicht geprüft.
- **Abschnitt 4:** umschalten, sobald Safari von Hand geprüft ist.
