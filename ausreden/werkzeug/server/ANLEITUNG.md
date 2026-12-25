# tippdichraus.de auf dem eigenen Server

Für einen Rechner mit SSH-Zugang zum Server. Name des Servers und Benutzer stehen absichtlich nicht hier, dieses Repository ist öffentlich. Es ist derselbe Server wie bei Flip Schach: Zugang und Aufbau stehen dort in `docs/WEB.md`.

**Regeln für Claude:** Ändere nur, was hier steht. Bestehende Virtual Hosts, Zertifikate und Ordner bleiben unberührt. Existiert eine der neuen Dateien oder der Ordner schon, halte an und frage. Schreibe keine Zugangsdaten, Servernamen oder IP-Adressen in dieses Repository.

## 1. Vorher ansehen (ändert nichts)

- `dig +short` für `tippdichraus.de`, `www.tippdichraus.de`, `tipp-dich-raus.de`, `www.tipp-dich-raus.de`: alle vier zeigen auf dieselbe Adresse wie `flipschach.de`. Gibt es AAAA-Einträge, müssen auch sie zum Server gehören, sonst scheitert das Zertifikat. Fehlt ein `www`-Name, anhalten und melden.
- Auf dem Server: `apache2ctl -S`, `apache2ctl -M | grep -E 'rewrite|headers|deflate|mime'`, `ls /var/www /etc/apache2/sites-available`, Platz mit `df -h /var/www` (gebraucht werden 30 MB).
- Protokolle: Der Virtual Host in `tippdichraus.de.conf` schreibt keine IP-Adressen. Nachsehen, ob `/etc/logrotate.d/apache2` auf 14 Tage steht und `other_vhosts_access.log` nichts von dieser Domain mitschreibt.

## 2. Einrichten

1. Ordner `/var/www/tippdichraus` anlegen, Besitzer `www-data`.
2. `tippdichraus.de.conf` nach `/etc/apache2/sites-available/` kopieren, `a2ensite tippdichraus.de`, `apache2ctl configtest`, `systemctl reload apache2`.
3. Hochladen, erst zur Probe:
   ```sh
   export AUSREDEN_SERVER=benutzer@server
   sh ausreden/werkzeug/hochladen.sh --dry-run
   sh ausreden/werkzeug/hochladen.sh
   ```
4. `certbot --apache --redirect -d tippdichraus.de -d www.tippdichraus.de -d tipp-dich-raus.de -d www.tipp-dich-raus.de`
5. In der Datei, die certbot anlegt (`…-le-ssl.conf`), prüfen, dass in **beiden** Virtual Hosts `LogFormat`, `CustomLog … ohneip` und `ErrorLogFormat` stehen. `certbot renew --dry-run` muss klappen.

## 3. Prüfen

```sh
curl -sI http://tippdichraus.de/ | head -3                  # 301 auf https://tippdichraus.de/
curl -sI https://www.tippdichraus.de/ | head -3             # 301 auf https://tippdichraus.de/
curl -sI https://tipp-dich-raus.de/ | head -3               # ebenso
curl -sI https://www.tipp-dich-raus.de/ | head -3           # ebenso
curl -sI https://tippdichraus.de/ | grep -iE 'HTTP|cache-control|content-security|set-cookie'  # 200, no-cache, kein Cookie
curl -s  https://tippdichraus.de/js/main.js | grep -o "VERSION = '[^']*'"
curl -sI "https://tippdichraus.de/js/main.js?v=1.0" | grep -i cache-control                    # immutable
curl -sI https://tippdichraus.de/bilder/vorschau-1.jpg | grep -i content-type                  # image/jpeg
curl -s -o /dev/null -w '%{http_code}\n' https://tippdichraus.de/.htaccess                     # 403
curl -s -o /dev/null -w '%{http_code}\n' https://tippdichraus.de/werkzeug/pruefen.mjs           # 404
curl -sI https://flipschach.de/ | head -1                   # weiterhin 200
```

Danach im Browser (Safari): Startseite, ein paar Sätze mit Ton, neu laden, „Weiter“, `erwachsene.html`, Impressum. Die Konsole meldet keine Fehler. Auf dem Server zeigt die letzte Zeile von `/var/log/apache2/tippdichraus-access.log` keine IP-Adresse.

Ergebnis melden: jede Prüfung mit ihrer Ausgabe, ohne Servername und IP-Adresse. Erst danach kommt die Weiterleitung der alten Adresse auf `main`.

## Später

Jede neue Version: Stand von `main` holen, `hochladen.sh --dry-run`, `hochladen.sh`, dann die Zeile mit `VERSION` prüfen. Ein Push allein veröffentlicht nichts mehr.
Zurück zur vorigen Version: den alten Stand auschecken und ebenso hochladen.
