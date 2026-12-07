#!/bin/sh
# Stamp asset URLs so browsers fetch fresh CSS/JS after each deploy.
V=$(date +%Y%m%d%H%M)
FILES="index.html numbers.html bonds.html teacher.html teacher-data.js labels.js shared.js bonds-progress.js $(find bonds -name '*.js' 2>/dev/null) shapes.html shapes-logic.js shapes-progress.js $(find shapes -name '*.js' 2>/dev/null) picnic.html picnic-logic.js picnic-progress.js $(find picnic -name '*.js' 2>/dev/null) ribbon.html ribbon-logic.js ribbon-progress.js $(find ribbon -name '*.js' 2>/dev/null) position.html dungeon-logic.js dungeon-progress.js $(find dungeon -name '*.js' 2>/dev/null)"
sed -i '' -E "s/(\.(css|js))\?v=[0-9]+/\1?v=$V/g" $FILES
echo "stamped $V"
