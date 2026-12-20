# Deploying Westie Wiki

The app is a single Next.js server with a SQLite file database — it runs anywhere a Node
process and a persistent disk exist. The instructions below use [Fly.io](https://fly.io)
(free-tier friendly, persistent volumes, simple CLI), with notes for alternatives at the end.

## What you need

- A [Fly.io](https://fly.io) account (sign up in the browser)
- The `flyctl` CLI: `brew install flyctl`
- This repository

## Fly.io walkthrough

The repo already contains a ready `fly.toml` (app name `westie-wiki`, region `sjc`, volume
mounted at `/data`, `DATABASE_PATH` and `SEED=1` set). The app has been created on Fly; to
deploy:

1. **Log in**

   ```sh
   fly auth login
   ```

2. **Deploy** (from the repo root)

   ```sh
   fly deploy --ha=false
   ```

   `--ha=false` matters: it keeps a single machine. Fly otherwise creates two machines for
   high availability, and each would get its own volume — SQLite would split-brain. The
   `data` volume is created automatically on first deploy from the `[[mounts]]` section.

   `SEED=1` in fly.toml loads the starter content (25 moves, verified clips, 2 curricula)
   on first boot and is a no-op once moves exist.

3. **Open it**

   ```sh
   fly apps open
   ```

### Continuous deployment

The Fly Deploy workflow builds one Linux image in GitHub Actions. It reuses
Docker layers and Chromium downloads between runs. Lint, unit tests and TypeScript
use the dependencies from the image. The browser suite runs against the container
with a disposable SQLite database on the runner. The test data never enters the image.

PRs targeting `main` and manual runs only test the production image. The separate
PR preview workflow handles preview hosting. On pushes to `main`, releases run
one at a time. If the tested commit is still current, Actions pushes that exact image
to Fly using the app-scoped `FLY_API_TOKEN`, deploys with `--ha=false` and checks
the public homepage. The job summary records the image tag.

To retry a failed release, rerun the latest push workflow in Actions. If a newer
commit has landed, use that commit's run. The release step skips outdated commits.

### Pull request previews

Same-repository PRs that include the workflow in their merge commit update a public `https://westie-wiki-pr-<number>.fly.dev` app. The bot
posts one link after the homepage responds. Closing or merging destroys the app.
Forks are skipped. Only grant repository write access to trusted contributors.

Use a dedicated [Fly organization](https://fly.io/docs/blueprints/review-apps-guide/)
for previews. Its [organization token](https://fly.io/docs/security/tokens/) can
create and destroy apps across that organization. Keep production separate.
With both CLIs signed in, replace the slug and run from the repo root in Bash:

```bash
set -o pipefail
org=your-preview-org-slug
fly tokens create org --org "$org" --name westie-pr-previews --expiry 8760h |
  gh secret set FLY_PREVIEW_TOKEN &&
  gh variable set FLY_PREVIEW_ORG --body "$org"
```

Rotate the token before the year expires. The workflow skips runs until the variable
is set. To start an already-open PR or retry cleanup for a closed one, use Actions →
PR preview → Run workflow on main, or run:

```sh
gh workflow run preview.yml --ref main -f pr=1
```

Each deployment refreshes the preview from the public content of westie.wiki.
Rerun the workflow to refresh without a code change. For stacked branches that
predate the workflow, dispatch manually on updates and after closing the PR.

Deploy main to production first. The export step uses the existing production
`FLY_API_TOKEN` to run `src/db/export-preview.ts` on the single production machine.
It reads SQLite in a read-only transaction and builds a fresh database with selected
public content, including dance annotations. A disabled placeholder account replaces
authors. Accounts, comments, revision history, reports, analytics, private activity,
and credentials stay out of the preview. Export failures stop deployment.

Only the filtered snapshot enters the preview image. One auto-stopping machine
runs the PR migrations on its own writable copy. Edits can disappear on restart or
deploy. Use throwaway credentials. No production volume or secrets are attached. Fly builds and machines can incur charges. If cleanup fails,
rerun the workflow for that PR before removing the token or disabling previews.

### Password-reset email (Resend)

Password reset works out of the box but only *logs* the reset link to the server console
(`fly logs`) until an email provider is configured. To actually deliver email:

1. Create a free [Resend](https://resend.com) account (100 emails/day free).
2. Add the `westie.wiki` domain in Resend and create the DNS records it asks for at your
   registrar (TXT + DKIM records — Resend shows exactly what to add).
3. Create an API key and set it on the app:

   ```sh
   fly secrets set RESEND_API_KEY=re_xxxxxxxx
   ```

The From address defaults to `Westie Wiki <noreply@westie.wiki>`; override with
`fly secrets set MAIL_FROM='...'` if needed.

### Backups

Three layers protect the database:

1. **Fly volume snapshots** — automatic, daily, ~5-day retention. Last-resort only.
2. **Nightly off-site backup (already active)** — `.github/workflows/db-backup.yml` pulls a
   consistent snapshot off the volume every night, verifies `PRAGMA integrity_check`,
   encrypts it with [age](https://age-encryption.org) to the public key in the
   `BACKUP_AGE_RECIPIENT` repository variable, and stores only the encrypted file as a
   GitHub Actions artifact for 30 days. The repo is public and anyone signed in to GitHub can
   download its artifacts, so the snapshot must never be uploaded unencrypted (it holds user
   emails and password hashes). The private key lives offline at
   `~/.config/westie-wiki/backup-age-key.txt` on the maintainer's machine; keep a second copy
   in a password manager. Run the backup on demand from the Actions tab ("DB Backup" → Run
   workflow). To restore: download the artifact, then
   `age -d -i ~/.config/westie-wiki/backup-age-key.txt backup.db.gz.age | gunzip > backup.db`,
   then `fly ssh sftp shell -a westie-wiki` → `put backup.db /data/wcs-wiki.db` (with the app
   stopped: `fly machine stop <id>` first, `fly machine start <id>` after).
3. **Continuous replication with Litestream (optional, recommended once the site matters)** —
   the image ships with Litestream; it activates when secrets are set. With Cloudflare R2
   (free tier: 10 GB):

   1. Create an R2 bucket (e.g. `westie-wiki-backup`) in the Cloudflare dashboard.
   2. Create an R2 API token with edit access to that bucket.
   3. Set the secrets:

      ```sh
      fly secrets set \
        LITESTREAM_REPLICA_URL=s3://westie-wiki-backup/db \
        LITESTREAM_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com \
        LITESTREAM_ACCESS_KEY_ID=... \
        LITESTREAM_SECRET_ACCESS_KEY=...
      ```

   The app restarts under `litestream replicate` (10-second sync interval, 30-day retention).
   On a fresh volume the entrypoint auto-restores from the replica before starting — so a
   destroyed volume recovers to within seconds of the last write. Manual restore:
   `litestream restore -config /app/litestream.yml /data/wcs-wiki.db` via `fly ssh console`.

## Alternatives

- **Railway / Render**: both build the Dockerfile directly. Attach a persistent disk mounted
  at `/data`, set `DATABASE_PATH=/data/wcs-wiki.db`, and set `SEED=1` for the first deploy.
- **A VPS**: `docker build -t wcs-wiki . && docker run -d -p 3000:3000 -v wcs-wiki-data:/data -e SEED=1 wcs-wiki`,
  then put Caddy or nginx in front for TLS.
- **Vercel**: not recommended as-is — serverless has no persistent disk for SQLite. You'd need
  to swap the Drizzle driver to Turso/libSQL or Postgres first (the schema and queries port
  directly).

## Notes for production

- Sessions are stored in the database; no extra secret configuration is required.
- Rate limiting (auth forms and all write actions) is in-memory per process, keyed on the
  `Fly-Client-IP` header or the user id — fine for one machine, resets on deploy.
- All write actions require an account; browsing is public.
- In production the seed gives the `archivist` account a random password that is never
  printed, so nobody can log in as it. It exists only to own the starter content and must
  not be listed in `ADMIN_USERNAMES`.
- Links in emails (verification, password reset) are built from `SITE_URL` (default
  `https://westie.wiki` in production), never from the request's `Host` header.
