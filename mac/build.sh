#!/bin/sh
# Builds "Evoframe Wallpaper.app" in mac/build for this Mac.
# Needs Node.js 20 or newer and the Xcode command line tools (xcode-select --install).
set -eu
cd "$(dirname "$0")/.."
node bin/build.js
app="mac/build/Evoframe Wallpaper.app"
rm -rf "mac/build/Evoframe Wallpaper.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp mac/EvoframeWallpaper/Info.plist "$app/Contents/Info.plist"
cp dist/wallpaper.html "$app/Contents/Resources/wallpaper.html"
# The 3D wallpaper needs Three.js from gpu/. Without it the app plays the canvas player.
if (cd gpu && npm ci --no-audit --no-fund && node build-wallpaper.js); then
  cp dist/wallpaper-3d.html "$app/Contents/Resources/wallpaper-3d.html"
else
  echo "Skipped the 3D wallpaper: it needs npm ci in gpu/. The app plays the canvas player."
fi
swiftc -O -swift-version 5 -parse-as-library -target "$(uname -m)-apple-macos13.0" \
  -framework AppKit -framework WebKit -framework ServiceManagement \
  mac/EvoframeWallpaper/EvoframeWallpaper.swift -o "$app/Contents/MacOS/Evoframe Wallpaper"
# A local signature lets macOS run the app built on this Mac.
codesign --force --sign - "$app"
echo "Built $app. Open it, then pick a run from the sparkles icon in the menu bar."
