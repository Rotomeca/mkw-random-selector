// Télécharge les icônes officielles des rallyes dans public/rallies/<id>.webp.
// Source : Super Mario Wiki (API MediaWiki). Les images sont la propriété de Nintendo
// et ne sont pas versionnées (voir public/rallies/README.md).
// Usage : node scripts/fetch-rally-images.mjs [--force]
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const API = 'https://www.mariowiki.com/api.php';
const USER_AGENT = 'mkw-tirage-image-fetcher/1.0';
const force = process.argv.includes('--force');
const outDir = fileURLToPath(new URL('../public/rallies/', import.meta.url));

/** id du rallye (data/rallies.json) → nom du fichier sur le wiki ; `null` : aucune icône connue (repli). */
const WIKI_NAMES = {
  turbo: 'Golden', // « Golden Rally » sur le wiki : mêmes 6 étapes que le Rallye Turbo
  glace: 'Ice',
  lune: 'Moon',
  epines: 'Spiny',
  cerises: 'Cherry',
  gland: 'Acorn',
  nuage: 'Cloud',
  coeur: 'Heart',
  foreuse: 'Drill',
  boomerang: 'Boomerang',
  helice: 'Propeller',
  navet: 'Turnip',
  plume: 'Feather',
  maneki: 'Lucky Cat',
};

const fileTitle = (name) => `File:Mario Kart World ${name} Rally Icon.png`;

/** URL de l'hébergeur d'images, déduite du nom (chemin MediaWiki : 1er puis 2 premiers caractères du MD5). */
function galleryUrl(name) {
  const file = `Mario_Kart_World_${name.replaceAll(' ', '_')}_Rally_Icon.png`;
  const hash = createHash('md5').update(file).digest('hex');
  return `https://mario.wiki.gallery/images/${hash[0]}/${hash.slice(0, 2)}/${file}`;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status} sur ${url}`);
  return response.json();
}

/** Titre de fichier → URL directe de l'image, pour tous les titres en une requête. */
async function resolveUrls(titles) {
  const query = new URLSearchParams({
    action: 'query',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url',
    format: 'json',
  });
  const data = await fetchJson(`${API}?${query}`);
  const urls = new Map();
  const aliases = new Map((data.query.normalized ?? []).map((n) => [n.to, n.from]));
  for (const page of Object.values(data.query.pages)) {
    const url = page.imageinfo?.[0]?.url;
    if (url) urls.set(aliases.get(page.title) ?? page.title, url);
  }
  return urls;
}

await mkdir(outDir, { recursive: true });

const wanted = Object.entries(WIKI_NAMES).filter(([id, name]) => {
  if (name === null) {
    console.log(`- ${id} : pas d'icône connue, le bandeau sert de repli`);
    return false;
  }
  if (!force && existsSync(`${outDir}${id}.webp`)) {
    console.log(`= ${id} : déjà présent`);
    return false;
  }
  return true;
});

let failures = 0;
if (wanted.length > 0) {
  let urls = new Map();
  try {
    urls = await resolveUrls(wanted.map(([, name]) => fileTitle(name)));
  } catch (error) {
    console.warn(`! API du wiki injoignable : ${error.message}`);
  }

  for (const [id, name] of wanted) {
    // Si l'API du wiki est injoignable (proxy, blocage), on tente directement l'hébergeur d'images.
    const url = urls.get(fileTitle(name)) ?? galleryUrl(name);
    if (!url) {
      console.warn(`! ${id} : image introuvable (${fileTitle(name)})`);
      failures += 1;
      continue;
    }
    try {
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const webp = await sharp(Buffer.from(await response.arrayBuffer())).webp({ quality: 90 }).toBuffer();
      await writeFile(`${outDir}${id}.webp`, webp);
      console.log(`+ ${id}`);
    } catch (error) {
      console.warn(`! ${id} : ${error.message}`);
      failures += 1;
    }
  }
}

// Un échec n'est pas fatal : l'application retombe sur le bandeau fait maison.
if (failures > 0) console.warn(`${failures} image(s) manquante(s) : le bandeau servira de repli.`);
