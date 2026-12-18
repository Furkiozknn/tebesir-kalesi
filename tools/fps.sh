#!/bin/bash
# Gerçek zamanlı başlıksız Chrome'da kare iş süresi: tools/fps.sh "<sorgu>" [genislik] [yukseklik]
cd "$(dirname "$0")/.." || exit 1
rm -rf "/c/Users/furki/AppData/Local/Temp/tebesir_chrome_prof"
timeout 60 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --mute-audio --disable-background-timer-throttling --disable-renderer-backgrounding \
  --user-data-dir="C:\\Users\\furki\\AppData\\Local\\Temp\\tebesir_chrome_prof" --window-size="${2:-1280},${3:-720}" \
  --timeout=15000 --dump-dom "http://127.0.0.1:8767/index.html?olc=1&$1" 2>/dev/null | grep -o "OLC [^<]*" | head -1
rm -rf "/c/Users/furki/AppData/Local/Temp/tebesir_chrome_prof"
