#!/bin/sh
# Runs on the server every two minutes (tippdichraus.timer) and publishes what is new in ausreden/ on main. Installed by hand as
# /usr/local/bin/tippdichraus-abholen and never replaced by itself: nothing that comes out of the repository is executed here.
# Only kinds of files that a browser plays are copied. No .htaccess: a change to that is reported, and a person installs it.
set -eu
umask 022
QUELLE=${QUELLE:-https://github.com/sxxs/misc-public.git}; ZWEIG=${ZWEIG:-main}; KOPIE=${KOPIE:-/var/lib/tippdichraus/kopie}; ZIEL=${ZIEL:-/var/www/tippdichraus}
[ -d "$KOPIE/.git" ] || { git clone -q --depth 1 --filter=blob:none --sparse --branch "$ZWEIG" "$QUELLE" "$KOPIE"; git -C "$KOPIE" sparse-checkout set ausreden; }
cd "$KOPIE"
git fetch -q --depth 1 origin "$ZWEIG"
NEU=$(git rev-parse FETCH_HEAD:ausreden); ALT=$(cat "$ZIEL/stand.txt" 2>/dev/null || true)
[ "$NEU" != "$ALT" ] || exit 0
git reset -q --hard FETCH_HEAD
cd ausreden
V=$(sed -n "s/.*const VERSION = '\([0-9.]*\)'.*/\1/p" js/main.js)
[ -n "$V" ] && grep -q "js/main.js?v=$V\"" index.html || { echo "version in main.js and index.html differ, nothing published" >&2; exit 1; }
[ -s index.html ] && [ -s js/main.js ] && [ -s folgen/folge-1.txt ] || { echo 'incomplete, nothing published' >&2; exit 1; }
# code and sounds first, pages last; nothing is deleted, whoever is playing may still need the old files
rsync -rt --no-links --chmod=D755,F644 --exclude=/werkzeug/ --exclude='.*' --exclude='/*.html' --include='*/' \
  --include='*.js' --include='*.css' --include='*.txt' --include='*.json' --include='*.webmanifest' --include='*.mp3' --include='*.jpg' --include='*.png' --include='*.svg' --include='*.ico' --include='*.woff2' --include=/LICENSE \
  --exclude='*' --prune-empty-dirs ./ "$ZIEL/"
rsync -t --no-links --chmod=F644 ./*.html "$ZIEL/"
echo "$NEU" > "$ZIEL/stand.txt"
echo "published $V ($(git rev-parse --short FETCH_HEAD))"
cmp -s werkzeug/server/htaccess "$ZIEL/.htaccess" || echo 'NOTE: werkzeug/server/htaccess differs from .htaccess on the server, install it by hand' >&2
