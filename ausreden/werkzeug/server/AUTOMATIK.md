# Neue Versionen automatisch veröffentlichen

Der Server sieht alle zwei Minuten nach, ob sich auf `main` etwas in `ausreden/` geändert hat, und holt es sich. GitHub bekommt keinen Zugang zum Server. Ein Push auf `main` genügt dann, die Seite zieht nach etwa zwei Minuten nach.

- `abholen.sh` läuft als eigener Benutzer `tippdichraus`, der nur in den Ordner des Spiels schreiben darf. Es kopiert nur Dateiarten, die das Spiel braucht, keine Programme für den Server und keine `.htaccess`, und führt nichts aus dem Repository aus.
- Passen die Versionsnummern nicht zusammen, veröffentlicht es nichts.
- `https://tippdichraus.de/stand.txt` nennt den veröffentlichten Stand (`git rev-parse HEAD:ausreden`). Der Ablauf `tippdichraus.de` unter „Actions“ bei GitHub prüft das nach jedem Push. Kommt die Version nicht an, schlägt er fehl, und GitHub schickt eine Mail.

## Einmal einrichten

Für einen Rechner mit SSH-Zugang (siehe `ANLEITUNG.md`, dieselben Regeln: nichts anderes ändern, bei vorhandenen Dateien anhalten und fragen, keine Servernamen ins Repository). Vorher den Stand von `main` holen.

Auf dem Server als root, die drei Dateien aus diesem Ordner vorher dorthin kopieren und **lesen**:

```sh
command -v git rsync                       # fehlt eins: apt install git rsync
adduser --system --group --home /var/lib/tippdichraus --no-create-home --shell /usr/sbin/nologin tippdichraus
install -m 755 -o root -g root abholen.sh /usr/local/bin/tippdichraus-abholen
install -m 644 -o root -g root tippdichraus.service tippdichraus.timer /etc/systemd/system/
install -m 644 -o root -g root htaccess /var/www/tippdichraus/.htaccess
chown -R tippdichraus:tippdichraus /var/www/tippdichraus
chown root:root /var/www/tippdichraus/.htaccess
systemctl daemon-reload
systemctl start tippdichraus.service       # erster Lauf von Hand
journalctl -u tippdichraus.service -n 20 --no-pager
systemctl enable --now tippdichraus.timer
```

## Prüfen

```sh
systemctl list-timers tippdichraus.timer --no-pager     # nächster Lauf in höchstens zwei Minuten
curl -s https://tippdichraus.de/stand.txt               # gleich wie: git rev-parse origin/main:ausreden
curl -s https://tippdichraus.de/js/main.js | grep -o "VERSION = '[^']*'"
curl -sI https://tippdichraus.de/ | grep -iE 'HTTP|cache-control|content-security'   # 200, no-cache, CSP
curl -s -o /dev/null -w '%{http_code}\n' https://tippdichraus.de/.htaccess            # 403
curl -sI https://flipschach.de/ | head -1               # weiterhin 200
```

Danach bei GitHub den Ablauf `tippdichraus.de` einmal neu starten: Er muss grün werden.

## Später

- **Zurück zur vorigen Version:** die Änderung auf `main` rückgängig machen (`git revert`), der Server zieht nach.
- **Anhalten:** `systemctl disable --now tippdichraus.timer`.
- **`htaccess`, `abholen.sh` oder die Dienstdateien geändert:** von Hand neu installieren. Bei `htaccess` steht ein Hinweis im Journal.
- `hochladen.sh` ist nur noch für den Notfall. Danach gehören die Dateien dem angemeldeten Benutzer: `chown -R` wiederholen.
