# dielaufkatze.de auf dem eigenen Server

Für einen Rechner mit SSH-Zugang. Derselbe Server und derselbe Aufbau wie bei `hierkeinpony.de` (`trollchen2/tools/server/ANLEITUNG.md`) und `tippdichraus.de`. Servername, Benutzer und IP-Adresse stehen absichtlich nicht hier, dieses Repository ist öffentlich.

**Regeln für Claude:** Ändere nur, was hier steht. Bestehende Virtual Hosts, Zertifikate, Dienste und Ordner bleiben unberührt. Existiert eine der neuen Dateien oder der Ordner schon, halte an und frage.

Voraussetzung: Version 2.5.0 oder neuer ist auf `main`, `LIVE` in `jumpcat/umzug.js` steht noch auf `false`. Wurde `die-laufkatze.de` nicht gekauft, vorher in `dielaufkatze.de.conf` die Zeile `ServerAlias` löschen und unten beide Namen weglassen.

## 1. Vorher ansehen (ändert nichts)

- `dig +short` für `dielaufkatze.de`, `www.dielaufkatze.de`, `die-laufkatze.de`, `www.die-laufkatze.de`: alle wie `flipschach.de`, keine fremden AAAA-Einträge.
- `apache2ctl -S`, `apache2ctl -M | grep -E 'rewrite|headers|deflate|mime'`, `ls /var/www /etc/apache2/sites-available`, `command -v git rsync certbot`, `df -h /var/www` (gebraucht werden 20 MB).
- `/etc/logrotate.d/apache2` steht auf 14 Tage.

## 2. Einrichten

Die Dateien aus diesem Ordner auf den Server kopieren und **lesen**, dann als root:

```sh
adduser --system --group --home /var/lib/dielaufkatze --no-create-home --shell /usr/sbin/nologin dielaufkatze
install -d -m 755 -o dielaufkatze -g dielaufkatze /var/www/dielaufkatze
install -m 644 -o root -g root htaccess /var/www/dielaufkatze/.htaccess
install -m 755 -o root -g root abholen.sh /usr/local/bin/dielaufkatze-abholen
install -m 644 -o root -g root dielaufkatze.service dielaufkatze.timer /etc/systemd/system/
install -m 644 -o root -g root dielaufkatze.de.conf /etc/apache2/sites-available/
systemctl daemon-reload
systemctl start dielaufkatze.service       # erster Lauf von Hand
journalctl -u dielaufkatze.service -n 20 --no-pager
a2ensite dielaufkatze.de && apache2ctl configtest && systemctl reload apache2
certbot --apache --redirect -d dielaufkatze.de -d www.dielaufkatze.de -d die-laufkatze.de -d www.die-laufkatze.de
systemctl enable --now dielaufkatze.timer
```

In der Datei, die certbot anlegt (`…-le-ssl.conf`), müssen in **beiden** Virtual Hosts `LogFormat`, `CustomLog … ohneip` und `ErrorLogFormat` stehen: Die Datenschutzerklärung verspricht, dass keine IP-Adressen gespeichert werden.

## 3. Prüfen

```sh
for u in http://dielaufkatze.de https://www.dielaufkatze.de https://die-laufkatze.de https://www.die-laufkatze.de; do curl -sI $u/ | grep -iE '^HTTP|^location'; done   # 301 auf https://dielaufkatze.de/
curl -sI https://dielaufkatze.de/ | grep -iE 'HTTP|cache-control|content-security|set-cookie'  # 200, no-cache, CSP, kein Cookie
curl -s  https://dielaufkatze.de/stand.txt                                                     # wie: git rev-parse origin/main:jumpcat
curl -sI 'https://dielaufkatze.de/js/main.js?v=2.5.0' | grep -iE 'HTTP|content-type|cache-control'   # 200, text/javascript, immutable
curl -s -o /dev/null -w '%{http_code}\n' https://dielaufkatze.de/.htaccess                     # 403
curl -s -o /dev/null -w '%{http_code}\n' https://dielaufkatze.de/tools/stamp.mjs               # 404
for u in flipschach.de tippdichraus.de hierkeinpony.de getstormglass.com; do curl -sI https://$u/ | head -1; done   # weiterhin 200
certbot renew --dry-run
```

Danach im Browser (Safari und Chrome): erstes Türchen mit Ton, Einstellungen, Impressum und Datenschutz, neu laden, ohne Netz öffnen. Die Konsole meldet keine Fehler. Die letzte Zeile von `/var/log/apache2/dielaufkatze-access.log` enthält keine IP-Adresse.

## 4. Umschalten

Erst wenn alles aus Abschnitt 3 stimmt: `LIVE` in `umzug.js` auf `true`, in `index.html` `og:url` und `og:image` auf `https://dielaufkatze.de/`, Version erhöhen und nach `main` bringen. Dann leitet `sxxs.github.io/misc-public/jumpcat/` weiter und übergibt den Spielstand.

## Später

- Ein Push auf `main` genügt, nach etwa zwei Minuten ist die Version da. Zurück: `git revert`. Anhalten: `systemctl disable --now dielaufkatze.timer`.
- Ändern sich `htaccess`, `abholen.sh` oder die Dienstdateien, von Hand neu installieren. Bei `htaccess` steht ein Hinweis im Journal.
