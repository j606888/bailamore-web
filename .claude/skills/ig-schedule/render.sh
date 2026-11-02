#!/bin/bash
# 用法：render.sh <工作資料夾(內含 data.js)> <輸出資料夾>
# 把 template.html 與字標複製到工作資料夾，用 headless Chrome 輸出每張 1080×1350 PNG。
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$SKILL_DIR/../../.." && pwd)"
WORK="$1"; OUT="$2"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -f "$WORK/data.js" ] || { echo "missing $WORK/data.js"; exit 1; }
cp "$SKILL_DIR/template.html" "$WORK/index.html"
cp "$REPO/public/bailamore_green.svg" "$WORK/"
# 從 data.js 讀出每個城市的資料夾名稱與張數
node -e '
  const fs=require("fs"); const vm=require("vm"); const ctx={};
  vm.runInNewContext(fs.readFileSync(process.argv[1],"utf8")+";this.M=MONTH;this.C=CITIES;",ctx);
  for (const [slug,c] of Object.entries(ctx.C)) {
    const folder=c.zh.replace("教室","");
    console.log([slug,folder,0,`01-${folder}${ctx.M.zh}課表`].join("\t"));
    c.tracks.forEach((t,i)=>console.log([slug,folder,i+1,`${String(i+2).padStart(2,"0")}-${t.zh}-${t.dance.replace(/ & /g,"-").replace(/ /g,"")}`].join("\t")));
  }' "$WORK/data.js" | while IFS=$'\t' read -r slug folder i name; do
  mkdir -p "$OUT/$folder"
  "$CH" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --window-size=1080,1350 --virtual-time-budget=10000 \
    --screenshot="$OUT/$folder/$name.png" "file://$WORK/index.html?city=$slug&i=$i" 2>/dev/null
  echo "$OUT/$folder/$name.png"
done
