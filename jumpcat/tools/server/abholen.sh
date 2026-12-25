#!/bin/sh
# Runs on the server every two minutes (dielaufkatze.timer) and publishes what is new in jumpcat/ on main. Installed by hand as
# /usr/local/bin/dielaufkatze-abholen and never replaced by itself: nothing that comes out of the repository is executed here.
# Only kinds of files that a browser plays are copied. No .htaccess: a change to that is reported, and a person installs it.
set -eu
umask 022
QUELLE=${QUELLE:-https://github.com/sxxs/misc-public.git}; ZWEIG=${ZWEIG:-main}; KOPIE=${KOPIE:-/var/lib/dielaufkatze/kopie}; ZIEL=${ZIEL:-/var/www/dielaufkatze}
[ -d "$KOPIE/.git" ] || { git clone -q --depth 1 --filter=blob:none --sparse --branch "$ZWEIG" "$QUELLE" "$KOPIE"; git -C "$KOPIE" sparse-checkout set jumpcat; }
cd "$KOPIE"
git fetch -q --depth 1 origin "$ZWEIG"
NEU=$(git rev-parse FETCH_HEAD:jumpcat); ALT=$(cat "$ZIEL/stand.txt" 2>/dev/null || true)
[ "$NEU" != "$ALT" ] || exit 0
git reset -q --hard FETCH_HEAD
cd jumpcat
V=$(sed -n "s/.*const VERSION = '\([0-9.]*\)'.*/\1/p" js/shared/const.js)
[ -n "$V" ] && grep -q "main.js?v=$V\"" index.html || { echo "version in const.js and index.html differ, nothing published" >&2; exit 1; }
[ -s index.html ] && [ -s js/main.js ] && [ -s js/sim/world.js ] && [ -s sw.js ] && grep -q "VERSION = '$V'" sw.js || { echo 'incomplete, nothing published' >&2; exit 1; }
# code and pictures first, pages last; nothing is deleted, whoever is playing may still need the old files
rsync -rt --no-links --chmod=D755,F644 --exclude=/tools/ --exclude=/test/ --exclude=/package.json --exclude=/js/art/gallery.js --exclude='.*' --exclude='/*.html' --exclude=/sw.js --include='*/' \
  --include='*.js' --include='*.css' --include='*.json' --include='*.jpg' --include='*.png' --include='*.svg' --include='*.ico' \
  --exclude='*' --prune-empty-dirs ./ "$ZIEL/"
rsync -t --no-links --chmod=F644 index.html impressum.html datenschutz.html "$ZIEL/"
rsync -t --no-links --chmod=F644 sw.js "$ZIEL/"      # last: it makes browsers fetch the whole new set
echo "$NEU" > "$ZIEL/stand.txt"
echo "published $V ($(git rev-parse --short FETCH_HEAD))"
cmp -s tools/server/htaccess "$ZIEL/.htaccess" || echo 'NOTE: tools/server/htaccess differs from .htaccess on the server, install it by hand' >&2
