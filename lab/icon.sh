#!/bin/sh
# Draws rocketchat.icns again. Run it after a change of lab/icon.blood.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
made=$(mktemp -d)
trap 'rm -rf "$made"' EXIT
blood build rocketchat.icon.main -o build/icon
./build/icon "$made/icon.png"
mkdir "$made/icon.iconset"
for side in 16 32 128 256 512; do
    sips -z "$side" "$side" "$made/icon.png" --out "$made/icon.iconset/icon_${side}x${side}.png" > /dev/null
    twice=$((side * 2))
    sips -z "$twice" "$twice" "$made/icon.png" --out "$made/icon.iconset/icon_${side}x${side}@2x.png" > /dev/null
done
iconutil -c icns "$made/icon.iconset" -o rocketchat.icns
cp "$made/icon.png" build/icon.png
