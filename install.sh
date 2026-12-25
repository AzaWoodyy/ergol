#!/bin/sh
# Builds the app and puts it in the Applications folder. Run it again after each change: an open app keeps running the
# old one until you quit it. `./install.sh build` leaves the app in build/ and installs nothing.
set -eu
cd "$(dirname "$0")"
PATH="$HOME/.blood/bin:$PATH"
name="Ergol"
here="/Applications/$name.app"
made=$(mktemp -d)
trap 'rm -rf "$made"' EXIT
app="$made/$name.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
blood build --release -o "$app/Contents/MacOS/ergol"
cp ergol.icns LICENSE "$app/Contents/Resources/"
# The language is compiled into the app, and its license asks to come along.
cp .claude/skills/blood/LICENSE "$app/Contents/Resources/LICENSE-Blood"
# NSAllowsLocalNetworking lets http reach a server on this Mac, and no other. LSFileQuarantineEnabled makes macOS check a
# saved file before it opens for the first time.
cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
    <key>CFBundleName</key><string>$name</string>
    <key>CFBundleIdentifier</key><string>local.ergol</string>
    <key>CFBundleExecutable</key><string>ergol</string>
    <key>CFBundleIconFile</key><string>ergol</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>0.1.0</string>
    <key>LSApplicationCategoryType</key><string>public.app-category.social-networking</string>
    <key>LSMinimumSystemVersion</key><string>15.0</string>
    <key>LSFileQuarantineEnabled</key><true/>
    <key>NSHighResolutionCapable</key><true/>
    <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PLIST
codesign --force --sign - "$app"
if [ "${1:-}" = build ]; then
    mkdir -p build
    rm -rf "build/$name.app"
    mv "$app" "build/$name.app"
    echo "The app is in build/$name.app."
    exit
fi
# The old app leaves only once the new one is beside it, so a failure on the way keeps one of them whole.
rm -rf "$here.new" "$here.old"
mv "$app" "$here.new"
if [ -e "$here" ]; then mv "$here" "$here.old"; fi
mv "$here.new" "$here"
rm -rf "$here.old"
echo "$name is in /Applications."
