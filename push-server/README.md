# Nimazi Push Server

Sends a notification at each prayer time, even when Nimazi is closed. Tapping the notification opens Nimazi and plays the Athan.

It runs on **Cloudflare Workers** with a **D1** database. Expected traffic fits the free plan.

## How it works

1. In **Settings → Prayer Alerts**, the app subscribes the device for Web Push and sends the server:
   - the push subscription: an anonymous endpoint and keys created by the browser;
   - the device's location, rounded to about 1 km;
   - the calculation method, Asr school and minute adjustments.
2. The server fetches that device's prayer times from [Aladhan](https://aladhan.com), the same source and settings as the app, and queues the next day of alerts.
3. A cron job runs **every minute**, sends any alert that's due, and tops up queues that are running low.
4. The service worker (`sw.js`) shows the notification. Tapping it opens `index.html?athan=<Prayer>`, which shows the prayer pop-up and plays the Athan, or shows a **Play Athan** button if the browser needs a tap first.

**Stored per device:** push endpoint and keys, rounded location (or city name), calculation settings and time zone. No accounts, IP addresses or analytics. Turning alerts off deletes the device and its queue. Devices the push service reports as gone are deleted automatically.

**Limits:**
- **Sound:** alerts use the phone's standard notification sound. Browsers don't let web apps play a custom sound.
- **iPhone:** needs iOS 16.4+, with Nimazi added to the Home Screen.

## Deploy (one time, about 10 minutes)

You need a free Cloudflare account and Node 18+.

```bash
cd push-server
npm install

# 1. Log in to Cloudflare
npx wrangler login

# 2. Create the database, then paste the printed database_id into wrangler.toml
npx wrangler d1 create nimazi-push
npm run db:init

# 3. Create VAPID keys (identifies your server to push services)
npm run generate-keys
#    → paste VAPID_PUBLIC_KEY into wrangler.toml [vars]

# 4. Deploy (before adding the secret — see note below)
npm run deploy
#    → prints your Worker URL, e.g. https://nimazi-push.<subdomain>.workers.dev

# 5. Store the private key from step 3 as a secret
npx wrangler secret put VAPID_PRIVATE_KEY
```

> **Deploy before `secret put`.** If you run `wrangler secret put` before the Worker exists, Wrangler offers to create it and uploads an empty placeholder, which answers every request with error 1101. Running `npm run deploy` replaces it.

Check it: `https://nimazi-push.<subdomain>.workers.dev/health` should return `{"ok":true}`. A new cron schedule can take a few minutes to start running after the first deploy.

Then point the app at it. In **`js/push.js`**, set:

```js
const PUSH_SERVER_URL = 'https://nimazi-push.<subdomain>.workers.dev';
```

Bump the `?v=` number on the script tags (see CONTRIBUTING.md) and push. **Settings → Prayer Alerts** now uses the server. While `PUSH_SERVER_URL` is empty, Settings falls back to in-app notifications only.

If you serve Nimazi from a different domain, update `ALLOWED_ORIGINS` in `wrangler.toml`.

## Run locally

```bash
cp .dev.vars.example .dev.vars     # then fill in keys from: npm run generate-keys
npm run db:init:local
npm run dev                        # http://localhost:8787
curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"   # trigger the cron by hand
```

`DEV_ALLOW_LOCAL_PUSH=1` in `.dev.vars` lets you point a subscription at a fake push service on `localhost` for testing.

## Capacity

Workers Free allows **50 outgoing requests per cron run**:
- `MAX_SENDS_PER_RUN` (40) goes to sending pushes;
- `MAX_REFILLS_PER_RUN` (3) goes to fetching prayer times.

That's up to 40 alerts per minute, roughly 57,000 a day. If many users in one city share the same prayer minute, the extras go out over the next few minutes; alerts more than 15 minutes late are dropped. The [Workers Paid plan](https://developers.cloudflare.com/workers/platform/pricing/) ($5/month) allows far more requests per run, so `MAX_SENDS_PER_RUN` can be raised to several hundred.

## API

| Method | Path | Body | Notes |
|---|---|---|---|
| `GET` | `/health` | | `{ ok: true }` |
| `GET` | `/vapid-public-key` | | Public key the app subscribes with |
| `POST` | `/subscribe` | `{ subscription, location, lat, lng, method, school, adjustments, prayers }` | Creates or updates the device and rebuilds its queue. `prayers` lists the prayers whose bell is on (default: all five). Returns `{ ok, timezone, next }` |
| `POST` | `/unsubscribe` | `{ endpoint }` | Deletes the device and its queue |

## Files

- `src/index.js`: HTTP API and cron job
- `src/webpush.js`: Web Push encryption (RFC 8291) and VAPID (RFC 8292), WebCrypto only. Verified against the RFC 8291 test vector.
- `src/prayer.js`: Aladhan requests and calculation settings (mirrors `js/theme.js`)
- `schema.sql`: D1 tables (for a new database)
- `migrations/`: changes for an existing database. Apply in order, e.g. `npx wrangler d1 execute nimazi-push --remote --file migrations/0001_add_prayers.sql`, then `npm run deploy`
