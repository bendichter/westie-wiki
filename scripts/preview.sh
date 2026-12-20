#!/usr/bin/env bash
set -euo pipefail
: "${FLY_API_TOKEN:?Set the FLY_PREVIEW_TOKEN secret}"
: "${FLY_PREVIEW_ORG:?Set the FLY_PREVIEW_ORG variable}"
[[ "$PR" =~ ^[1-9][0-9]*$ ]]
repo="repos/$GITHUB_REPOSITORY"
app="westie-wiki-pr-$PR"
url="https://$app.fly.dev"

# Reconcile current state even if an older event was queued or rerun.
pr=$(gh api "$repo/pulls/$PR")
if [[ $(jq -r '.head.repo.full_name' <<< "$pr") != "$GITHUB_REPOSITORY" ]]; then
  echo "Skipping external PR."
  exit 0
fi
sha=$(jq -er '.head.sha' <<< "$pr")
state=$(jq -er '.state' <<< "$pr")
apps=$(flyctl apps list --org "$FLY_PREVIEW_ORG" --quiet | awk '{print $1}')
if [[ "$state" == closed ]]; then
  if grep -Fxq "$app" <<< "$apps"; then
    flyctl apps destroy "$app" --yes
  fi
  body="Preview removed when this pull request closed."
else
  source_dir=$(mktemp -d)
  trap 'rm -rf "$source_dir"' EXIT
  gh api "$repo/tarball/$sha" | tar -xz --strip-components=1 -C "$source_dir"
  # Replace the PR config, including any symlink, with the trusted preview config.
  rm -f "$source_dir/fly.toml"
  cp fly.preview.toml "$source_dir/fly.toml"
  # Include the snapshot in the final image even for branches predating previews.
  # Each new machine starts with its own writable copy and runs normal migrations.
  test -s "$RUNNER_TEMP/preview.db"
  rm -f "$source_dir/preview.db"
  cp "$RUNNER_TEMP/preview.db" "$source_dir/preview.db"
  [[ -f "$source_dir/Dockerfile" && ! -L "$source_dir/Dockerfile" ]]
  printf '\nCOPY preview.db /app/preview.db\n' >> "$source_dir/Dockerfile"
  if ! grep -Fxq "$app" <<< "$apps"; then
    flyctl apps create "$app" --org "$FLY_PREVIEW_ORG" --yes
  fi
  # First deploy can succeed without a public address. Reconcile both
  # families before building so DNS can propagate during the build.
  ips=$(flyctl ips list --app "$app" --json)
  if ! jq -e 'any(.[]; .Type == "v6")' <<< "$ips" >/dev/null; then
    flyctl ips allocate-v6 --app "$app"
  fi
  if ! jq -e 'any(.[]; .Type == "shared_v4" or .Type == "v4")' <<< "$ips" >/dev/null; then
    flyctl ips allocate-v4 --shared --app "$app"
  fi
  (cd "$source_dir" && flyctl deploy --app "$app" --local-only --ha=false --yes)
  curl --fail --silent --show-error --retry 10 --retry-all-errors --retry-delay 5 \
    --max-time 20 --output /dev/null "$url/"
  body="[Open live preview]($url) · \`${sha:0:7}\`"$'\n\n'"Snapshot of public wiki content. Edits are temporary. Use test credentials only."
  echo "$body" >> "$GITHUB_STEP_SUMMARY"
fi

marker='<!-- westie-wiki-preview -->'
comment=$(gh api --paginate "$repo/issues/$PR/comments" \
  --jq '.[] | select(.user.login == "github-actions[bot]" and (.body | startswith("<!-- westie-wiki-preview -->"))) | .id')
if [[ -n "$comment" ]]; then
  gh api --silent -X PATCH "$repo/issues/comments/$comment" -f body="$marker"$'\n'"$body"
elif [[ "$state" == open ]]; then
  gh api --silent -X POST "$repo/issues/$PR/comments" -f body="$marker"$'\n'"$body"
fi
