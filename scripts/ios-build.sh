#!/bin/sh
# The iPhone app's pages, ready for Xcode's Run (docs/IOS.md): built against the real Supabase, with the icon drawn from
# its SVG, and copied into ios/. IOS_MOCK=1 builds them with no account behind them, to look at the app alone.
. "$HOME/.nvm/nvm.sh" && nvm use 24 >/dev/null || { echo "Capacitor needs Node 24: nvm install 24"; exit 1; }
set -eu
if [ -n "${IOS_MOCK:-}" ]; then NATIVE=1 VITE_BACKEND=mock vite build --logLevel warn
else NATIVE=1 sh scripts/live-env.sh vite build --logLevel warn || { echo "The pages did not build. If nothing is printed above, sign in once with: supabase login"; exit 1; }
fi
ICON=ios/App/App/Assets.xcassets/AppIcon.appiconset
# through JPEG, because the App Store takes no icon with transparency
sips -s format jpeg -s formatOptions 100 --resampleWidth 1024 design/brand/app-icon.svg --out dist-ios/icon.jpg >/dev/null
sips -s format png dist-ios/icon.jpg --out "$ICON/icon.png" >/dev/null
rm dist-ios/icon.jpg
cap sync ios
