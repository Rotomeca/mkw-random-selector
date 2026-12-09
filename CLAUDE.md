# Tirage de circuits — Mario Kart World

PWA mobile-first qui tire au hasard le prochain **circuit** de Mario Kart World (courses en 3 tours uniquement, jamais les routes de liaison). Trois modes de tirage, animation de roulette, historique et compteurs gardés sur l'appareil.

La spécification complète est dans `docs/SPEC.md` : la lire en entier avant d'écrire du code.

## Stack (décidée)

- **Vite + TypeScript** en mode `strict`, **sans framework** : l'interface est assemblée avec les Web Components `rds-*` du design system Rotomeca (dossier `design-system/`).
- **vite-plugin-pwa** (Workbox) pour le manifeste, le service worker et le hors-ligne.
- **Vitest** pour les tests du domaine (logique de tirage).
- Hébergement statique (GitHub Pages, Netlify ou équivalent) : aucun serveur, aucune API.

## Contenu du dossier

| Chemin | Rôle |
| --- | --- |
| `docs/SPEC.md` | Spécification fonctionnelle et UI : la source de vérité. |
| `docs/maquettes/Mobile.dc.html` | Maquette mobile validée (390 × 844) : **référence visuelle et comportementale principale**. |
| `docs/maquettes/Desktop.dc.html` | Maquette bureau validée : référence pour les écrans larges. |
| `data/courses.json` | Les 48 circuits (30 de base, 8 tracés alternatifs, 10 rétro SNES) avec leurs couleurs de scène. |
| `design-system/` | Design system Rotomeca : `tokens.css`, `tokens.json`, `components/bundle.css`, `components/bundle.js`, `components/index.d.ts`. |
| `assets/` | Logo officiel optionnel `logo-officiel.png`, non versionné (voir son README) ; icônes dérivées dans `public/officiel/`, non versionné. Repli : `public/icon.svg` et `pwa-*.png`. |
| `public/captures/` | Emplacement des captures d'écran des circuits (voir son README). |

Les maquettes sont au format « Design Component » d'un outil de maquettage (`<x-dc>`, `{{trous}}`, `<sc-for>`, `<sc-if>`, classe `DCLogic`) : **ne pas les copier telles quelles**. En reprendre la structure, les styles, les textes et la logique, puis les réécrire en TypeScript et HTML standard.

## Règles

- **Design system d'abord.** Utiliser les composants `rds-*` existants (boutons, contrôle segmenté, switch, badge, bouton icône, icône) et les tokens `--ds-*` pour toute couleur, espacement, rayon, ombre, durée et courbe. Aucune couleur en dur dans l'interface, hors couleurs de scène des circuits (données). Les classes typographiques `.display`, `.headline`, `.title`, `.body-lg`, `.body`, `.label`, `.helper`, `.caption` viennent de `tokens.css`.
- **Ne pas modifier `design-system/`** : c'est une copie du système de l'auteur. Un manque se signale, il ne se corrige pas sur place.
- **Domaine pur et testé.** La logique de tirage (`src/domain/`) ne touche ni au DOM ni au stockage ; elle reçoit un générateur aléatoire injectable pour être testable de façon déterministe.
- **Interface en français**, vouvoiement, phrases courtes, casse de phrase, boutons à l'infinitif. Pas d'emoji dans l'interface.
- **Accessibilité** : vrais `<button>`, focus visible, `aria-live` sur le résultat, `prefers-reduced-motion` respecté (voir la spécification).
- **Nommage** : classes, types et interfaces en PascalCase ; méthodes et variables en camelCase ; un fichier par classe ou module cohérent ; pas de `any`.

## Commandes attendues

```
npm run dev       # serveur de développement
npm run build     # build de production (dist/)
npm run preview   # prévisualisation du build
npm run test      # tests Vitest
npm run lint      # vérification TypeScript (tsc --noEmit) et ESLint
```

## Définition de « terminé »

Tous les critères d'acceptation de `docs/SPEC.md` (section 10) sont vérifiés, `npm run test` et `npm run build` passent sans erreur, et Lighthouse (mobile) donne une PWA installable.
