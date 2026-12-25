#!/bin/sh
# End to end tests that only mean something on a production build: `sh scripts/on-build.sh --project=motion`. Builds with the
# mock back end into test-results, serves it, and hands the rest of the line to Playwright. BUILT=1 uses the last build.
set -e
export VITE_BACKEND=mock VISION_PROVIDER=mock
out=test-results/build port=${E2E_PORT:-5297}
[ -n "$BUILT" ] || pnpm exec vite build --outDir $out --logLevel warn
node_modules/.bin/vite preview --outDir $out --host 127.0.0.1 --port "$port" --strictPort >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT # not through pnpm: that would leave the server running
until curl -fs "http://127.0.0.1:$port" >/dev/null; do kill -0 $server; sleep 0.3; done
kill -0 $server # another program on the port would answer too
E2E_BASE_URL="http://127.0.0.1:$port" pnpm exec playwright test "$@"
