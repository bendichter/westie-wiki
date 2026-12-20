#!/usr/bin/env bash
# Runs before fetching any PR files. Only this step has a production Fly token.
set -euo pipefail
[[ "$PR" =~ ^[1-9][0-9]*$ ]]
pr=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR")
if [[ $(jq -r '.head.repo.full_name' <<< "$pr") != "$GITHUB_REPOSITORY" ||
      $(jq -r '.state' <<< "$pr") != open ]]; then
  exit 0
fi

curl -fsS --retry 3 -o /dev/null https://westie.wiki/
machine=$(flyctl machines list -a westie-wiki --json |
  jq -er '[.[] | select(.state == "started")] | select(length == 1) | .[0].id')
remote="/tmp/preview-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT.b64"
execute() {
  flyctl machine exec -a westie-wiki "$machine" "$1" --timeout 30
}
trap 'execute "rm -f $remote" >/dev/null || true' EXIT

# Keep each exec response small. gzip verifies the complete stream before use.
size=$(execute "/app/node_modules/.bin/tsx /app/src/db/export-preview.ts $remote")
[[ "$size" =~ ^[1-9][0-9]*$ ]]
for ((i=0; i*32768<size; i++)); do
  execute "dd if=$remote bs=32768 skip=$i count=1 status=none"
done | base64 --decode | gzip -d > "$RUNNER_TEMP/preview.db"
test "$(sqlite3 "$RUNNER_TEMP/preview.db" 'PRAGMA integrity_check')" = ok
