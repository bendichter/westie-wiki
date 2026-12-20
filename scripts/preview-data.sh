#!/usr/bin/env bash
# Runs before fetching any PR files. Only this step has a production Fly token.
set -euo pipefail
[[ "$PR" =~ ^[1-9][0-9]*$ ]]
pr=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR")
if [[ $(jq -r '.head.repo.full_name' <<< "$pr") != "$GITHUB_REPOSITORY" ||
      $(jq -r '.state' <<< "$pr") != open ]]; then
  exit 0
fi

# During a production rollout the machine can be restarting or leased to
# fly deploy even after the homepage responds. Never guess between machines.
remote="/tmp/preview-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT.b64"
execute() {
  flyctl machine exec -a westie-wiki "$machine" "$1" --timeout 30
}
for delay in 0 5 10 20 30; do
  sleep "$delay"
  curl -fsS --retry 3 --max-time 15 -o /dev/null https://westie.wiki/
  machine=$(flyctl machines list -a westie-wiki --json |
    jq -r '[.[] | select(.state == "started")] | if length == 1 then .[0].id else empty end')
  if [[ -n "$machine" ]] && size=$(execute "/app/node_modules/.bin/tsx /app/src/db/export-preview.ts $remote"); then
    break
  fi
  echo "Waiting for one available production machine..."
done
[[ "${size:-}" =~ ^[1-9][0-9]*$ ]] || { echo "Public export failed. Stopping preview."; exit 1; }
trap 'execute "rm -f $remote" >/dev/null || true' EXIT

# Keep each exec response small. gzip verifies the complete stream before use.
for ((i=0; i*32768<size; i++)); do
  execute "dd if=$remote bs=32768 skip=$i count=1 status=none"
done | base64 --decode | gzip -d > "$RUNNER_TEMP/preview.db"
test "$(sqlite3 "$RUNNER_TEMP/preview.db" 'PRAGMA integrity_check')" = ok
