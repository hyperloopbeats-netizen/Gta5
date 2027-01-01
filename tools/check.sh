#!/bin/sh
# Every check the repository has, in the order CI runs them. Needs Python 3 and Node 20 or later.
set -e
cd "$(dirname "$0")/.."
python3 src/build.py --check        # the committed index.html and assets match the source
python3 src/build.py                # builds src/game.out.js for the checks below
node -e "new Function(require('fs').readFileSync('src/game.out.js', 'utf8')); console.log('script parses')"
(cd src && node dup.js)             # no name is declared twice
node --test tests/*.test.js         # unit tests
npx --yes eslint@9 src/game.out.js  # no undefined or unused names
