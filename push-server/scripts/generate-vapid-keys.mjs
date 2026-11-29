// Generate a VAPID key pair (P-256) for the push server. No dependencies.
// Usage: node scripts/generate-vapid-keys.mjs
const { subtle } = globalThis.crypto;
const b64url = (buf) => Buffer.from(buf).toString('base64url');

const keys = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const publicKey = b64url(await subtle.exportKey('raw', keys.publicKey));
const privateKey = (await subtle.exportKey('jwk', keys.privateKey)).d;

console.log(`VAPID_PUBLIC_KEY  (put in wrangler.toml [vars]):\n${publicKey}\n`);
console.log(`VAPID_PRIVATE_KEY (keep secret — run "npx wrangler secret put VAPID_PRIVATE_KEY" and paste it):\n${privateKey}`);
