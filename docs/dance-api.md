# Dance import API v1

Run `npm run db:migrate` before starting the upgraded server. The deployment startup script does this automatically.

## Authentication

Lookup is public. Sign in with a verified account and open **Profile → Dance import API → Create token** to authorize writes. Copy the token once into a secret store. Send it only to your trusted server over HTTPS in the Authorization header. Keep it out of URLs, logs, and browser code. Cookies alone cannot authorize these endpoints.

Each account has one token that expires in 90 days. Replacing it, revoking it, blocking the account or completing a password reset invalidates it. Writes are attributed to the token owner and share the existing per-account limit of 150 writes in ten minutes. Each annotation counts toward that limit, including retries.

## Look up one video

```sh
curl 'https://westie.wiki/api/v1/dances?youtubeId=mJXElZDDDyY'
```

A 200 response includes `dance` (id, slug, path, youtubeId, title, competition, placement), `dancers`, `event` and `annotations` (id, moveName, startSec, endSec). A missing video returns 404. Use the exact 11-character YouTube ID.

## Create a dance

POST JSON to `/api/v1/dances`. Only youtubeId is required. Include known metadata on the first submission.

```json
{
  "youtubeId": "mJXElZDDDyY",
  "dancers": [
    {"name": "Ben Morris", "role": "leader"},
    {"name": "Cameo McHenry", "role": "follower"}
  ],
  "eventName": "Bavarian Open",
  "eventYear": 2025,
  "competition": "Champions Jack & Jill",
  "placement": "1st place"
}
```

Save the body as dance.json and supply WESTIE_TOKEN through your secret store.

```sh
curl --fail-with-body --json @dance.json -H "Authorization: Bearer $WESTIE_TOKEN" https://westie.wiki/api/v1/dances
```

Up to 20 dancers may be provided. Each requires a name (120 characters maximum) and may have a role of leader or follower. eventYear requires eventName. Maximum lengths are 150 for eventName, 80 for competition, 40 for placement and 500 for the optional note. YouTube title lookup is best effort.

The response includes dance and created. A new dance returns 201. A retry returns 200 with the existing dance and leaves its metadata intact.

## Add approved annotations

POST JSON to `/api/v1/dances/annotations` with the same headers. This writes public clips immediately. Send only reviewed rows. The server checks the explicit status on each item, relying on the importing client to reflect the actual human decision.

```json
{
  "youtubeId": "mJXElZDDDyY",
  "annotations": [
    {"status": "approved", "moveName": "One Footed Spin", "startSec": 148, "endSec": 154}
  ]
}
```

Send 1–50 items per existing dance. Times are numeric seconds to tenths, from 0 up to but excluding 86400. The end must follow the start. Use an existing move name or an unambiguous alias. An optional note accepts up to 500 characters.

Each batch commits together. The response includes danceSlug and annotations in input order with id, moveSlug, startSec, endSec and created. A repeat of the same dance, resolved move and times returns the existing clip without changing it. Changes to times or move create distinct clips. HTTP 201 indicates at least one new clip and 200 indicates all existed. Dance creation is a separate transaction.

## Errors

The response contains an error string. Input indexes start at zero. Invalid fields or approvals return 400, missing or invalid credentials 401, unverified accounts 403, missing dances 404, bodies above 64 KiB 413, non-JSON content types 415, unresolved moves 422 and rate limits 429. Retry transient errors with the same payload after checking the lookup endpoint.
