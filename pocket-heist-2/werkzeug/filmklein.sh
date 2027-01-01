#!/bin/sh
# The films once more, small, for a bad line (film.js chooses): sh werkzeug/filmklein.sh [names without .mp4]
# 960 wide, a fifth of the size. Needs ffmpeg. Run it whenever a film was rendered again.
cd "$(dirname "$0")/../film" && mkdir -p klein
[ $# -gt 0 ] || set -- $(ls *.mp4 | sed 's/\.mp4$//' | grep -v periskop)
for f in "$@"; do
  ffmpeg -v error -y -i $f.mp4 -vf scale=960:-2:flags=lanczos -c:v libx264 -preset slow -crf 29 -profile:v main -pix_fmt yuv420p -maxrate 700k -bufsize 1400k -g 48 -c:a aac -b:a 64k -movflags +faststart klein/$f.mp4
done
