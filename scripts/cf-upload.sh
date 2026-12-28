#!/usr/bin/env bash
# Upload the built PWA (dist/, except the exercise photos served from GitHub) to the Kairo Cloudflare Worker.
# Usage: npm run build && KAIRO_DEPLOY_KEY=... scripts/cf-upload.sh [apk-path]
# The Worker script itself is bundled with:
#   npx esbuild worker/index.js --bundle --format=esm --platform=node --target=es2022 --minify \
#     --alias:@neondatabase/serverless=./worker/neon-lite.js --alias:web-push=./worker/webpush-lite.js \
#     --external:node:crypto --external:node:util --outfile=worker.bundle.js
set -euo pipefail
BASE="${KAIRO_ORIGIN:-https://kairo.infinitywebandapps.workers.dev}"
: "${KAIRO_DEPLOY_KEY:?set KAIRO_DEPLOY_KEY}"
cd "$(dirname "$0")/../dist"
find . -type f -not -path "./ex/*" | sed 's|^\./||' | while read -r f; do
  for try in 1 2 3; do
    code=$(curl -s -o /dev/null -w "%{http_code}" -X PUT -H "x-deploy-key: $KAIRO_DEPLOY_KEY" --data-binary @"$f" "$BASE/__deploy/$f")
    [ "$code" = 200 ] && break; sleep 2
  done
  [ "$code" = 200 ] || { echo "FAILED $f ($code)"; exit 1; }
done
if [ -n "${1:-}" ]; then curl -sf -X PUT -H "x-deploy-key: $KAIRO_DEPLOY_KEY" --data-binary @"$1" "$BASE/__deploy/Kairo.apk" >/dev/null; fi
echo "Uploaded to $BASE"
