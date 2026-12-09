// Génère les icônes de la PWA.
//  - Avec assets/logo-officiel.png (non versionné) : jeu officiel dans public/officiel/.
//  - Sans lui : régénère le jeu de repli depuis public/icon.svg (sauf avec --officiel-only).
// Usage : node scripts/generate-icons.mjs [--officiel-only]
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const BACKGROUND = '#6b4226';
const path = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const officielOnly = process.argv.includes('--officiel-only');
const logoPath = path('assets/logo-officiel.png');

// Icône du raccourci « Tirer un circuit » : originale, toujours régénérée depuis son SVG.
await sharp(await readFile(path('public/icons/shortcut-tirer.svg'))).resize(96, 96).png().toFile(path('public/icons/shortcut-tirer-96.png'));

/** Logo large : placé en « contain » au centre d'un carré plein, avec `ratio` de la largeur utilisée. */
async function squareIcon(logo, size, ratio, transparent) {
  const inner = Math.round(size * ratio);
  const resized = await sharp(logo).resize(inner, inner, { fit: 'inside' }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: transparent ? { r: 0, g: 0, b: 0, alpha: 0 } : BACKGROUND } })
    .composite([{ input: resized, gravity: 'center' }])
    .png();
}

if (existsSync(logoPath)) {
  const dir = path('public/officiel');
  await mkdir(dir, { recursive: true });
  const logo = await readFile(logoPath);
  const targets = [
    // Fond transparent pour les icônes « any » et le favicon ; fond plein quand la plateforme l'exige
    // (iOS remplit la transparence en noir ; le maskable doit couvrir toute la surface).
    ['pwa-192.png', 192, 0.96, true],
    ['pwa-512.png', 512, 0.96, true],
    ['favicon.png', 64, 1, true],
    ['apple-touch-icon.png', 180, 0.88, false],
    ['pwa-maskable-512.png', 512, 0.7, false], // zone de sécurité du maskable
  ];
  for (const [name, size, ratio, transparent] of targets) {
    await (await squareIcon(logo, size, ratio, transparent)).toFile(`${dir}/${name}`);
  }
  console.log('Icônes officielles générées dans public/officiel/');
} else if (!officielOnly) {
  const svg = await readFile(path('public/icon.svg'));
  const out = (name) => path(`public/${name}`);
  await sharp(svg).resize(192, 192).png().toFile(out('pwa-192.png'));
  await sharp(svg).resize(512, 512).png().toFile(out('pwa-512.png'));
  await sharp(svg).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
  // Maskable : motif réduit à 70 % au centre, fond plein tout autour.
  const inner = await sharp(svg).resize(358, 358).png().toBuffer();
  await sharp({ create: { width: 512, height: 512, channels: 4, background: BACKGROUND } })
    .composite([{ input: inner, gravity: 'center' }])
    .png()
    .toFile(out('pwa-maskable-512.png'));
  console.log('Icônes de repli régénérées.');
}
