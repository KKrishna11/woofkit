#!/usr/bin/env node
/* Injects the counts host into the Content-Security-Policy at deploy time.
   The host lives in exactly one place: config.js counts.base. Change it there
   (kvdb today, his own API later) and the deploy rewrites connect-src in every
   page to match, so nobody has to remember seven files.
   Run by .github/workflows/pages.yml before the artifact is uploaded.
   Usage: node scripts/csp-host.mjs [dir] */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.argv[2] || '.');
const cfg = fs.readFileSync(path.join(DIR, 'config.js'), 'utf8');

const baseMatch = cfg.match(/counts\s*:\s*\{[\s\S]*?base\s*:\s*'([^']*)'/);
if (!baseMatch || !baseMatch[1]) {
  console.error('csp-host: no counts.base in config.js, leaving the CSP as it is');
  process.exit(0);
}
let origin;
try { origin = new URL(baseMatch[1]).origin; } catch { console.error('csp-host: counts.base is not a URL:', baseMatch[1]); process.exit(1); }

const GIPHY = 'https://media.giphy.com https://*.giphy.com';
const pages = fs.readdirSync(DIR).filter((f) => f.endsWith('.html'));
let changed = 0;
for (const f of pages) {
  const p = path.join(DIR, f);
  const s = fs.readFileSync(p, 'utf8');
  if (!s.includes('Content-Security-Policy')) continue;
  // replace whatever host list connect-src currently has with the one from config
  let next = s.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?connect-src )'self'[^;]*;/, `$1'self' ${origin} ${GIPHY};`);
  // a visible, harmless marker so a deploy can be checked for having injected it
  const marker = `<meta name="counts-host" content="${origin}">`;
  if (next.includes('<meta name="counts-host"')) next = next.replace(/<meta name="counts-host"[^>]*>/, marker);
  else next = next.replace(/(<meta http-equiv="Content-Security-Policy"[^>]*>)/, `$1\n${marker}`);
  if (next !== s) { fs.writeFileSync(p, next); changed++; }
  const check = fs.readFileSync(p, 'utf8').match(/connect-src ([^;]*);/);
  console.log(`${f}: connect-src ${check ? check[1] : '(missing)'}`);
}
console.log(`csp-host: counts host ${origin} written into ${changed} of ${pages.length} pages`);
