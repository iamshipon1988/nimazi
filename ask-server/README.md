# Ask Nimazi

The Guide at `guide.html#ask` searches the bundled English study notes in
`js/ask-library.js`. Only the **Find with AI** button calls the Worker.
Cloudflare receives the current question and, for a follow-up, the last
matched library title. The model ranks titles. Only a recognized title
can come back, and the browser supplies the answer and links locally.
A match can be wrong. The notes still need scholarly review.

## Development

Run `node --test tests/*.test.mjs` from the project root. For a local preview
run `npm run build && cp sw.js www/ && python3 -m http.server 4173 --bind 127.0.0.1 --directory www`.
Open http://127.0.0.1:4173/guide.html#ask. This preview calls the deployed
Worker when you choose AI. The unit tests use a stub.

## Deployment

Use a Workers Free account. Recheck the plan before deploying or changing
models. The [daily allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/)
is shared across the account. A paid plan can incur overages.
The rate limiter allows six requests per minute per IP at a Cloudflare
location. It does not guarantee availability. No database, API key in the
client or billing upgrade is required.

After editing library titles, redeploy the Worker alongside the web app.
From this directory run `npm ci`, `npm run check`, then `npm run deploy` when
ready. This service is independent of the push notification Worker.
Keep the Worker URL and browser origins aligned with the site and mobile apps.
