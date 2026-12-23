#!/bin/sh
# Check a running Meetly instance without sending a paid request to DeepSeek.
set -eu
base=${1:-http://127.0.0.1:8080}
page=$(curl --retry 5 --retry-connrefused -fsS "$base/")
printf '%s' "$page" | grep -q 'id="root"'
asset=$(printf '%s' "$page" | sed -n 's/.*src="\(\/assets\/[^"]*\.js\)".*/\1/p' | head -n 1)
test -n "$asset"
curl -fsS "$base$asset" -o /dev/null
echo "OK: HTML and JavaScript"
curl -fsS "$base/api/health" | grep -q '"ok"'
echo "OK: API health"
status=$(curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' \
  -d '{"text":"   "}' "$base/api/summarize")
if [ "$status" != 400 ]; then
  echo "Expected HTTP 400 for whitespace, got $status" >&2
  exit 1
fi
echo "OK: empty input rejected"
