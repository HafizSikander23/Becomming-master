#!/bin/sh
# Renders each src/*.html to a 1920x1200 PNG next to this script
cd "$(dirname "$0")"
for f in "$@"; do
  "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars \
    --window-size=1920,1200 --virtual-time-budget=4000 \
    --screenshot="$(pwd -W)/m-$f.png" "file:///$(pwd -W)/src/$f.html" 2>/dev/null
done
