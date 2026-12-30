# hierkeinpony.de auf dem eigenen Server

Für einen Rechner mit SSH-Zugang. Derselbe Server und derselbe Aufbau wie bei `tippdichraus.de` (`ausreden/werkzeug/server/ANLEITUNG.md` und `AUTOMATIK.md`). Servername, Benutzer und IP-Adresse stehen absichtlich nicht hier, dieses Repository ist öffentlich.

**Regeln für Claude:** Ändere nur, was hier steht. Bestehende Virtual Hosts, Zertifikate, Dienste und Ordner bleiben unberührt. Existiert eine der neuen Dateien oder der Ordner schon, halte an und frage.

Voraussetzung: Die Vorbereitung (Branch `kein-pony-umzug`) ist auf `main`, `LIVE` in `umzug.js` steht noch auf `false`.

## 1. Vorher ansehen (ändert nichts)

- `dig +short` für `hierkeinpony.de`, `www.hierkeinpony.de`, `hier-kein-pony.de`, `www.hier-kein-pony.de`: alle wie `flipschach.de`, keine fremden AAAA-Einträge.
- `apache2ctl -S`, `apache2ctl -M | grep -E 'rewrite|headers|deflate|mime'`, `ls /var/www /etc/apache2/sites-available`, `command -v git rsync certbot`, `df -h /var/www` (gebraucht werden 50 MB).
- `/etc/logrotate.d/apache2` steht auf 14 Tage.

## 2. Einrichten

Die Dateien aus diesem Ordner auf den Server kopieren und **lesen**, dann als root:

```sh
adduser --system --group --home /var/lib/hierkeinpony --no-create-home --shell /usr/sbin/nologin hierkeinpony
install -d -m 755 -o hierkeinpony -g hierkeinpony /var/www/hierkeinpony
install -m 644 -o root -g root htaccess /var/www/hierkeinpony/.htaccess
install -m 755 -o root -g root abholen.sh /usr/local/bin/hierkeinpony-abholen
install -m 644 -o root -g root hierkeinpony.service hierkeinpony.timer /etc/systemd/system/
install -m 644 -o root -g root hierkeinpony.de.conf /etc/apache2/sites-available/
systemctl daemon-reload
systemctl start hierkeinpony.service       # erster Lauf von Hand
journalctl -u hierkeinpony.service -n 20 --no-pager
a2ensite hierkeinpony.de && apache2ctl configtest && systemctl reload apache2
certbot --apache --redirect -d hierkeinpony.de -d www.hierkeinpony.de -d hier-kein-pony.de -d www.hier-kein-pony.de
systemctl enable --now hierkeinpony.timer
```

In der Datei, die certbot anlegt (`…-le-ssl.conf`), müssen in **beiden** Virtual Hosts `CustomLog … kurzip` und `ErrorLogFormat` stehen (das Format kommt aus `/etc/apache2/conf-enabled/weblog-kurzip.conf`): Die Datenschutzerklärung verspricht, dass IP-Adressen nur gekürzt gespeichert werden.

## 3. Prüfen

```sh
for u in http://hierkeinpony.de https://www.hierkeinpony.de https://hier-kein-pony.de https://www.hier-kein-pony.de; do curl -sI $u/ | grep -iE '^HTTP|^location'; done   # 301 auf https://hierkeinpony.de/
curl -sI https://hierkeinpony.de/ | grep -iE 'HTTP|cache-control|content-security|set-cookie'  # 200, no-cache, CSP, kein Cookie
curl -s  https://hierkeinpony.de/stand.txt                                                     # wie: git rev-parse origin/main:trollchen2
curl -sI https://hierkeinpony.de/speech/win-01.mp3 | grep -iE 'HTTP|content-type'              # 200, audio/mpeg
curl -s -o /dev/null -w '%{http_code}\n' https://hierkeinpony.de/.htaccess                     # 403
curl -s -o /dev/null -w '%{http_code}\n' https://hierkeinpony.de/tools/pruefen.js              # 404
for u in flipschach.de tippdichraus.de getstormglass.com; do curl -sI https://$u/ | head -1; done   # weiterhin 200
certbot renew --dry-run
```

Danach im Browser (Safari und Chrome): erstes Level mit Ton, Sterben, bis der Erzähler spricht, Technik, Impressum, neu laden, ohne Netz öffnen. Die Konsole meldet keine Fehler. Die letzte Zeile von `/var/log/apache2/hierkeinpony-access.log` enthält nur eine gekürzte IP-Adresse (letzte Zahl 0).

## 4. Umschalten

Erst wenn alles aus Abschnitt 3 stimmt: den Branch `kein-pony-umschalten` nach `main` bringen. Er setzt `LIVE` auf `true`. Dann leitet `sxxs.github.io/misc-public/trollchen2/` weiter und übergibt die Spielstände.

## Später

- Ein Push auf `main` genügt, nach etwa zwei Minuten ist die Version da. Zurück: `git revert`. Anhalten: `systemctl disable --now hierkeinpony.timer`.
- Ändern sich `htaccess`, `abholen.sh` oder die Dienstdateien, von Hand neu installieren. Bei `htaccess` steht ein Hinweis im Journal.
