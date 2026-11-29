// ============================================================
//  Web Push, with no dependencies (WebCrypto only), so it runs on
//  Cloudflare Workers and in Node 20+.
//
//  • Payload encryption: RFC 8291 (Message Encryption for Web Push)
//    using the aes128gcm content coding from RFC 8188.
//  • Server identity:    RFC 8292 (VAPID), an ES256-signed JWT.
// ============================================================

const enc = new TextEncoder();

export function b64urlEncode(bytes) {
    let bin = '';
    for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(str) {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function concat(...parts) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
}

// HKDF (extract + expand) via WebCrypto
async function hkdf(salt, ikm, info, length) {
    const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8);
    return new Uint8Array(bits);
}

/**
 * Encrypt a payload for one subscription (RFC 8291, aes128gcm).
 * @param {Uint8Array} plaintext
 * @param {string} p256dhB64  subscription.keys.p256dh (base64url, 65-byte P-256 point)
 * @param {string} authB64    subscription.keys.auth   (base64url, 16 bytes)
 * @returns {Promise<Uint8Array>} request body
 */
export async function encryptPayload(plaintext, p256dhB64, authB64, { salt, serverKeys } = {}) {
    const uaPublic = b64urlDecode(p256dhB64);
    const authSecret = b64urlDecode(authB64);
    if (uaPublic.length !== 65 || authSecret.length !== 16) throw new Error('Invalid subscription keys');

    // Ephemeral application-server key pair (tests may inject fixed keys)
    const asKeys = serverKeys || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));

    const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));

    // IKM = HKDF(auth_secret, ecdh_secret, "WebPush: info" || 0x00 || ua_public || as_public, 32)
    const keyInfo = concat(enc.encode('WebPush: info\0'), uaPublic, asPublic);
    const ikm = await hkdf(authSecret, ecdhSecret, keyInfo, 32);

    salt = salt || crypto.getRandomValues(new Uint8Array(16));
    const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
    const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

    // Single record: plaintext || 0x02 (last-record delimiter)
    const padded = concat(plaintext, new Uint8Array([2]));
    const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded));

    // Header: salt(16) || record size(4, big-endian) || key id length(1) || key id (as_public)
    const rs = 4096;
    const header = concat(salt, new Uint8Array([(rs >>> 24) & 255, (rs >>> 16) & 255, (rs >>> 8) & 255, rs & 255]), new Uint8Array([asPublic.length]), asPublic);
    return concat(header, ciphertext);
}

/**
 * VAPID Authorization header value (RFC 8292).
 * @param {string} endpoint      push service URL
 * @param {string} subject       "mailto:…" or "https://…"
 * @param {string} publicKeyB64  base64url raw P-256 public key (65 bytes)
 * @param {string} privateKeyB64 base64url private scalar d (32 bytes)
 */
export async function vapidAuthorization(endpoint, subject, publicKeyB64, privateKeyB64, nowSec = Math.floor(Date.now() / 1000)) {
    const pub = b64urlDecode(publicKeyB64);
    const jwk = {
        kty: 'EC', crv: 'P-256',
        x: b64urlEncode(pub.slice(1, 33)),
        y: b64urlEncode(pub.slice(33, 65)),
        d: privateKeyB64,
        ext: true,
    };
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);

    const header = b64urlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const claims = b64urlEncode(enc.encode(JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: nowSec + 12 * 60 * 60,
        sub: subject,
    })));
    const unsigned = `${header}.${claims}`;
    // WebCrypto returns the raw r||s (IEEE P1363) signature JWS expects
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned));
    return `vapid t=${unsigned}.${b64urlEncode(sig)}, k=${publicKeyB64}`;
}

/**
 * Send one push message. Resolves to the push service's HTTP status.
 * 201 = accepted; 404/410 = subscription is gone and should be deleted.
 */
export async function sendPush(subscription, payload, vapid, { ttl = 1800, urgency = 'high', topic } = {}) {
    const body = await encryptPayload(enc.encode(JSON.stringify(payload)), subscription.p256dh, subscription.auth);
    const headers = {
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        TTL: String(ttl),
        Urgency: urgency,
        Authorization: await vapidAuthorization(subscription.endpoint, vapid.subject, vapid.publicKey, vapid.privateKey),
    };
    if (topic) headers.Topic = topic;   // replaces an undelivered message with the same topic
    const res = await fetch(subscription.endpoint, { method: 'POST', headers, body });
    return res.status;
}
