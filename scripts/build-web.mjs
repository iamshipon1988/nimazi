// Copies the web app into www/, the folder Capacitor bundles into the
// iOS and Android apps. Only what the app loads goes in: the website's
// own repo files (push server, docs, brand kit, native projects) stay out.
//
//   npm run build        # www/ only
//   npm run sync         # www/ + copy into ios/ and android/

import { readFileSync, writeFileSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');

// Folders and files under assets/ that the pages use
const INCLUDE = [
    'css',
    'js',
    'athan',
    'assets/favicon',
    'assets/images',
    'assets/badges',
    'assets/svg/nimazi-symbol-white.svg',
    'assets/svg/nimazi-logo.svg',
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Website builds never load the membership script. Store billing needs an explicit opt-in.
const sales = process.env.NIMAZI_MEMBERSHIPS === 'store' ? 'enabled' : 'disabled';
for (const name of readdirSync(root)) {
    if (name === 'support.html') continue; // External checkout is website-only.
    if (name.endsWith('.html') && !name.startsWith('__') && statSync(join(root, name)).isFile()) {
        const html = readFileSync(join(root, name), 'utf8')
            .replace('</head>', '<link rel="stylesheet" href="css/membership.css">\n</head>')
            .replace('</body>', '<script src="js/membership.js" data-sales="' + sales + '"></script>\n</body>');
        writeFileSync(join(out, name), html);
    }
}

for (const rel of INCLUDE) {
    const from = join(root, rel);
    if (!existsSync(from)) throw new Error(`Missing ${rel}`);
    mkdirSync(dirname(join(out, rel)), { recursive: true });
    cpSync(from, join(out, rel), { recursive: true });
}

// sw.js is not used inside the app (see registerNimaziServiceWorker), so it is left out.
console.log('www/ ready');
