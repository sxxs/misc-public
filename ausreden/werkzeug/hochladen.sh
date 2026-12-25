#!/bin/sh
# Uploads the game to its server with rsync over SSH.
#   AUSREDEN_SERVER=user@host sh ausreden/werkzeug/hochladen.sh [--dry-run]
# AUSREDEN_ORDNER: folder on the server, default /var/www/tippdichraus. Nothing is ever deleted there: whoever is playing may still need old files.
# Order: sounds, pictures and code first, the pages last, so that no page asks for a file that is not there yet.
set -eu
cd "$(dirname "$0")/.."
: "${AUSREDEN_SERVER:?set AUSREDEN_SERVER=user@host}"
ZIEL=${AUSREDEN_ORDNER:-/var/www/tippdichraus}; ZIEL=${ZIEL%/}
case "$ZIEL" in /var/www/?*) ;; *) echo "refusing to upload to $ZIEL: expected a folder below /var/www/" >&2; exit 1 ;; esac
TROCKEN=; case "${1:-}" in '') ;; --dry-run|-n) TROCKEN=--dry-run ;; *) echo "unknown option: $1" >&2; exit 2 ;; esac
RSYNC=rsync; if ! rsync --version 2>/dev/null | head -1 | grep -q 'version 3'; then RSYNC=/opt/homebrew/bin/rsync; [ -x "$RSYNC" ] || { echo 'rsync 3 is missing: brew install rsync' >&2; exit 1; }; fi
[ -z "$(git status --porcelain -- .)" ] || { echo 'uncommitted changes in ausreden/: commit them first' >&2; exit 1; }
node werkzeug/pruefen.mjs || { echo 'pruefen.mjs is not green' >&2; exit 1; }
schick() { "$RSYNC" -rlt --chmod=D755,F644 --itemize-changes $TROCKEN "$@"; }
schick --exclude=/werkzeug/ --exclude='/*.html' --exclude='*.md' --exclude='.*' ./ "$AUSREDEN_SERVER:$ZIEL/"
schick werkzeug/server/htaccess "$AUSREDEN_SERVER:$ZIEL/.htaccess"
schick ./*.html "$AUSREDEN_SERVER:$ZIEL/"
[ -n "$TROCKEN" ] && echo 'dry run, nothing has changed' || echo "uploaded $(sed -n "s/.*const VERSION = '\([0-9.]*\)'.*/\1/p" js/main.js)"
