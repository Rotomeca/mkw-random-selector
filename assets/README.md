# Logo officiel (optionnel)

Pour utiliser le logo Mario Kart World comme icône de l'application, déposez ici un fichier `logo-officiel.png` (PNG, de préférence transparent, au moins 1000 px de large).

Ce fichier n'est **pas** versionné (voir `.gitignore`) : chaque fork fournit le sien. Les icônes en sont dérivées dans `public/officiel/` (également ignoré) par `pnpm dev` et `pnpm build`, ou à la main avec `node scripts/generate-icons.mjs`.

Sans ce fichier, l'application utilise l'icône originale (`public/icon.svg` et les PNG `public/pwa-*.png`).
