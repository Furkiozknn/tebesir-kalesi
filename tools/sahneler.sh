#!/bin/bash
# Ekran görüntüleri (kilit içinde): menü, oyun, yardım, son, 960x540
cd "$(dirname "$0")/.." || exit 1
o=${1:-ham}
bash tools/cek.sh ekran/$o-menu.png "" 1280 720 3000
bash tools/cek.sh ekran/$o-oyun.png "demo=1&mod=tek&tohum=7&ileri=40" 1280 720 1500
bash tools/cek.sh ekran/$o-oyun2.png "demo=1&mod=karsi&tohum=3&ileri=95" 1280 720 1500
bash tools/cek.sh ekran/$o-yardim.png "sahne=yardim" 1280 720 2000
bash tools/cek.sh ekran/$o-son.png "mod=tek&tohum=5&sahne=son" 1280 720 1500
bash tools/cek.sh ekran/$o-960.png "demo=1&mod=birlikte&tohum=9&ileri=30" 960 540 1500
