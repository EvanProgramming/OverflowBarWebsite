#!/bin/sh
# Refresh the release screenshots and silent demos. The site builds from the committed exports.
set -eu
docs=${1:?Provide the tagged OverflowBar checkout}/docs/assets
demo=${2:?Provide the captured setup demo directory}
out="$(dirname "$0")/../assets"

for file in "$docs/layout-preview.png" "$docs/setup-example.png" "$docs/permission-guide.gif" \
            "$demo/open.png" "$demo/closed.png" "$demo/tools-open.png" "$demo/native-row.mp4"; do
  test -s "$file" || { echo "Missing $file" >&2; exit 1; }
done

for name in layout-preview setup-example; do
  cwebp -quiet -mt -m 6 -q 93 -sharp_yuv "$docs/$name.png" -o "$out/$name.webp"
done
for state in open closed tools-open; do
  name="row-$state"
  if [ "$state" = tools-open ]; then name=second-row-redesign; fi
  cwebp -quiet -mt -m 6 -q 91 -sharp_yuv "$demo/$state.png" -o "$out/$name.webp"
done

ffmpeg -v error -y -i "$docs/permission-guide.gif" -map 0:v:0 -an -vf 'fps=30,format=yuv420p' \
  -c:v libx264 -preset slow -crf 16 -movflags +faststart "$out/permission-guide.mp4"
ffmpeg -v error -y -ss 1.9 -i "$out/permission-guide.mp4" -frames:v 1 -c:v libwebp -quality 92 "$out/permission-guide.webp"
ffmpeg -v error -y -i "$demo/native-row.mp4" -vf 'fps=60,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.8' \
  -c:v libx264 -crf 16 -preset slow -an -map_metadata -1 -movflags +faststart "$out/reveal.mp4"
