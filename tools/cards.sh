#!/bin/bash
# Photographs a theme for its page: the picture people see when a link to it is shared. Skips the ones that have one.
#   bash tools/cards.sh            every theme from the gallery that has no picture yet
cd "$(dirname "$0")/.." && mkdir -p wear
python3 -m http.server 8098 >/dev/null 2>&1 & server=$!; trap 'kill $server' EXIT; sleep 1
node -e 'for (const t of JSON.parse(require("fs").readFileSync("gallery/index.json"))) console.log(t.id + "\t" + encodeURIComponent(t.name))' | while IFS=$'\t' read -r id name; do
  [ -e "wear/$id.jpg" ] || [ -e "wear/$id.png" ] && continue
  "${CHROME:-google-chrome}" --headless=new --no-sandbox --hide-scrollbars --window-size=1200,630 --virtual-time-budget=8000 --screenshot="$PWD/wear/$id.png" "http://localhost:8098/site/try.html?dress=$id&show=card&name=$name" 2>/dev/null
done
