# Spécification — Tirage de circuits Mario Kart World

Version 1 · décembre 2026 · jeu à jour 1.9.0

## 1. Objectif

Dans Mario Kart World, le choix aléatoire du jeu mélange deux types de courses : les **circuits** (courses en 3 tours) et les **routes** (trajets entre deux circuits). Les routes étant bien plus nombreuses, le hasard du jeu tombe presque toujours sur elles.

L'application tire **uniquement des circuits**. Elle s'utilise surtout sur téléphone, entre deux courses, d'une main. Elle doit donc pouvoir s'installer sur l'écran d'accueil et fonctionner hors ligne.

## 2. Données — `data/courses.json`

48 circuits jouables en Course VS :

| Catégorie | `category` | Nombre | Contenu |
| --- | --- | --- | --- |
| Jeu de base | `base` | 30 | Les circuits des 8 coupes. Trophéopolis et Stade Peach figurent dans deux coupes chacun mais ne comptent qu'une fois. |
| Tracés alternatifs | `remix` | 8 | Mise à jour 1.9.0 (24 novembre 2026) : Circuit Mario Bros. 2, Désert du soleil 2, Souk Maskass 2, Stade Wario 2, Bateau volant 2, Alpes DK 2, Plage Koopa 2, Cité Fleur-de-sel 2. |
| Rétro SNES | `retro` | 10 | Mise à jour 1.8.0 (9 septembre 2026) : SNES Circuit Mario 1 à 3, SNES Île Choco 1 et 2, SNES Vallée Fantôme 1 à 3, SNES Lac Vanille 1, SNES Plage Koopa 1. |

Schéma d'une entrée :

```json
{
  "id": "mbc",
  "name": "Circuit Mario Bros.",
  "cup": "Coupe Champignon",
  "category": "base",
  "image": "captures/mbc.webp",
  "scene": { "sky1": "#6fbfee", "sky2": "#d6efff", "ground": "#4caf50", "sun": "#ffd54f", "road": "#4a4a4a", "sunSide": "right" }
}
```

- `id` est stable : il sert de clé de stockage (compteurs, historique) et de nom de fichier de capture. **Ne jamais renommer un `id` existant.**
- `cup` est le texte affiché sous le nom (« Tracé alternatif » ou « Rétro SNES » pour ces catégories).
- `scene` décrit le visuel de repli (section 5.5). `road` peut être un dégradé CSS (Route Arc-en-ciel).
- Ajouter un circuit (future mise à jour du jeu) = ajouter une entrée. Si c'est une nouvelle catégorie, ajouter aussi son interrupteur (section 5.4).

Typer le fichier côté TypeScript (`Course`, `CourseCategory`, `CourseScene`) et le valider au chargement : une entrée invalide est ignorée et signalée en console, sans faire planter l'application.

## 3. Modes de tirage

Le **pool** est l'ensemble des circuits retenus par les interrupteurs de catégorie (section 5.4). Les catégories `remix` et `retro` sont actives par défaut ; `base` l'est toujours.

Les trois modes partagent la même interface, par exemple :

```ts
interface DrawStrategy {
  readonly mode: DrawMode; // 'pure' | 'unique' | 'least'
  candidates(pool: readonly Course[], state: DrawState): DrawCandidates; // { list, startsNewCycle }
}
```

Le tirage choisit ensuite **uniformément** parmi `candidates.list`, avec un aléa injectable (`() => number`, par défaut `Math.random`).

### 3.1 Aléatoire (`pure`)

Candidats : tout le pool. Un circuit peut sortir deux fois de suite.

### 3.2 Sans doublon (`unique`)

- L'état garde `used` : les `id` déjà tirés **dans le cycle en cours**.
- Candidats : les circuits du pool absents de `used`.
- S'il n'en reste aucun, un nouveau cycle commence : `used` est vidé, tout le pool redevient candidat, et l'interface affiche « Tous les circuits sont passés : nouveau cycle. » (message temporaire, 4 s).
- Seuls les tirages faits en mode `unique` alimentent `used`.
- Si le pool change en cours de cycle (interrupteur), `used` est conservé. Les circuits ajoutés deviennent candidats, et les circuits retirés ne comptent plus dans le calcul « restants ». On ne vide pas le cycle.

### 3.3 Moins tirés (`least`)

- L'état garde `counts[id]`, le nombre total de tirages par circuit, **tous modes confondus**.
- Candidats : les circuits du pool dont le compteur est égal au minimum du pool (un circuit jamais tiré compte 0).

### 3.4 Après chaque tirage

- `counts[id]` + 1 ; `total` + 1.
- En mode `unique`, ajouter l'`id` à `used` (après remise à zéro si le cycle vient de recommencer).
- Ajouter `{ id, num: total }` en tête de l'historique (30 entrées au maximum).
- Sauvegarder (section 7).

### 3.5 Remise à zéro

Le bouton « Remettre les compteurs à zéro » vide `counts`, `used`, l'historique et `total`. Le mode et les interrupteurs sont conservés. Pas de confirmation en v1 ; une confirmation (`rds-dialog`) est une amélioration bienvenue.

### 3.6 Tests attendus (Vitest)

- `pure` : les candidats sont tout le pool.
- `unique` : sur un pool de N circuits, N tirages donnent N circuits distincts ; le tirage N + 1 signale un nouveau cycle.
- `unique` : un changement de pool en cours de cycle conserve `used`.
- `least` : seuls les circuits au compteur minimal sont candidats ; en cas d'égalité, ils le sont tous.
- Le choix final reste dans les candidats pour des aléas de 0 et de 0,999….

## 4. Animation de tirage (roulette)

Reproduire la séquence des maquettes (`startDraw` et `finish` dans `docs/maquettes/Mobile.dc.html`) :

1. Choisir la cible **avant** l'animation (section 3).
2. Construire une suite de `n` étapes, avec `n` tiré entre 16 et 22. Les `n − 1` premières sont des circuits candidats pris au hasard, jamais deux fois le même à la suite ; la dernière est la cible. S'il n'y a qu'un candidat, la roulette passe sur tout le pool mais s'arrête sur la cible.
3. Délai avant l'étape `k` (avec `p = k / (n − 1)`) : `45 + 320 × p^2.6` ms, cumulé. La roulette ralentit nettement à la fin et dure environ 2,5 s au total.
4. À chaque étape, le circuit courant :
   - est mis en surbrillance dans la grille (classe `is-hit` : agrandi à 1,08, bordure `--ds-background-tone-accent-bold`, ombre `--ds-shadow-3`) ;
   - s'affiche dans la grande carte, dont la scène tremble légèrement (`translateX` de 2 px en boucle).
5. Après la dernière étape, attendre 380 ms, puis valider le tirage (section 3.4). La carte fait alors une entrée en rebond : échelle 0,88 et rotation de −2° → échelle 1,04 → repos, en 560 ms avec `--ds-ease-emphasized-decelerate`. Le circuit tiré garde une bordure `--ds-background-action-primary` dans la grille.
6. Pendant la roulette, le bouton « Tirer » et la remise à zéro sont désactivés, et l'onglet Circuits s'affiche.
7. **Vibration** (si `navigator.vibrate` existe) : 6 ms à chaque étape une fois passée la moitié de la roulette (`p > 0.55`), puis le motif `[20, 40, 60]` à l'arrêt. Tout appel est protégé par `try/catch`.
8. **`prefers-reduced-motion: reduce`** : aucune roulette ni transition. Le résultat s'affiche directement, sans vibration.

Le résultat est annoncé par une zone `aria-live="polite"` contenant le nom du circuit.

## 5. Interface mobile (prioritaire)

Référence : `docs/maquettes/Mobile.dc.html` (390 × 844). L'écran tient en hauteur sans défilement global : seule la zone des onglets défile.

### 5.1 En-tête

- Titre « Tirage de circuits » (`.title`).
- Sous-titre (`.caption`, `--ds-text-muted`) qui résume le réglage : « {Mode} · {N} circuits », suivi de « · {R} restants » en mode Sans doublon.
- À droite, `<rds-icon-button icon="settings" label="Réglages du tirage">` qui ouvre le panneau de réglages.

### 5.2 Carte du résultat

Fond `--ds-background-surface-variant`, rayon `--ds-radius-lg`. Elle contient :

- la scène ou la capture en 16:9 ;
- une surligne (`.caption`, en majuscules) : « En attente », « Tirage en cours… » ou « Prochaine course » ;
- le nom du circuit (`.title`) ;
- des badges `rds-badge size="sm"` : la coupe (`tone="brand"`), « Tiré N fois » (`tone="neutral"`), plus « Rétro SNES » ou « Mise à jour 1.9.0 » (`tone="accent" appearance="bold"`) selon la catégorie ;
- avant tout tirage : une scène neutre en tokens, avec une pastille « ? » et le texte « Appuyez sur « Tirer » pour commencer. »

### 5.3 Onglets

`<rds-segmented-control full>` avec deux options : « Circuits » et « Historique ».

- **Circuits** : la ligne « {N} circuits en jeu », puis une grille de 3 colonnes. Chaque vignette montre la scène ou la capture en 16:10 et le nom (`.caption`). Elle porte en plus :
  - le compteur « ×N » en haut à droite dès qu'il dépasse 0 ;
  - en mode Sans doublon, une coche verte en haut à gauche, avec la vignette grisée et à 60 % d'opacité, si le circuit est déjà tiré dans le cycle ;
  - en mode Moins tirés, une opacité de 45 % si le circuit n'est pas candidat.
- **Historique** : une liste des tirages, du plus récent au plus ancien. Chaque ligne montre une vignette de 64 px, le nom, la coupe et le numéro du tirage (« #12 »). Sans tirage : « Aucun tirage pour l'instant. »

### 5.4 Panneau de réglages

Un panneau qui monte du bas de l'écran (`translateY` de 100 % → 0, `--ds-duration-long`), au-dessus d'un voile `--ds-background-scrim`. Il se ferme par le voile, la croix ou la touche Échap. Construire sur `<dialog>` natif ou sur `rds-drawer` si son placement en bas convient.

Il contient :

- « Mode de tirage » : `rds-segmented-control` (Aléatoire, Sans doublon, Moins tirés), suivi de l'explication du mode (`.helper`) :
  - Aléatoire : « Chaque circuit a la même chance à chaque tirage, même s'il vient de sortir. »
  - Sans doublon : « Aucun circuit ne revient tant que tous ne sont pas passés. Ensuite, un nouveau cycle commence. »
  - Moins tirés : « Le tirage se fait parmi les circuits les moins sortis : ils rattrapent leur retard. »
- `rds-switch` « Tracés alternatifs (8) » et `rds-switch` « Circuits rétro SNES (10) » ;
- deux lignes de statistiques :
  - Aléatoire : « Chances égales : 1 sur N » ;
  - Sans doublon : « R circuits restants sur N dans ce cycle » ;
  - Moins tirés : « K circuits au plus bas (M tirages) » ;
  - puis, dans tous les modes : « T tirages depuis la dernière remise à zéro » ;
- `rds-tertiary-button icon-before="trash-2"` « Remettre les compteurs à zéro ».

Accorder les pluriels (1 circuit, 2 circuits).

### 5.5 Visuel d'un circuit

- Si `public/{image}` existe : `<img>` en `object-fit: cover`, `loading="lazy"` dans la grille, avec un `alt` vide (le nom est affiché à côté).
- Sinon, ou si l'image échoue (`error`) : la scène CSS. Fond :
  `radial-gradient(circle at {78% | 22% si sunSide = left} 24%, sun 0 7%, transparent 7.5%), linear-gradient(180deg, sky1 0%, sky2 58%, transparent 58%), linear-gradient(180deg, ground 0%, color-mix(in srgb, ground 70%, #000) 100%)`.
  Par-dessus, une route : calque de couleur `road` découpé en `clip-path: polygon(46% 58%, 54% 58%, 84% 100%, 16% 100%)`. Dans la grande carte, on ajoute une ligne centrale en pointillés blancs.
- Un composant unique (par exemple `<mk-course-visual>` ou une fonction de rendu) sert à la carte, à la grille et à l'historique.

### 5.6 Pied d'écran

`<rds-primary-button size="lg" icon-before="refresh-cw">` « Tirer un circuit », pleine largeur, toujours visible en bas. Ajouter une marge basse `env(safe-area-inset-bottom)` pour les téléphones à encoche.

## 6. Écrans larges (≥ 900 px)

Référence : `docs/maquettes/Desktop.dc.html`. Même logique, disposition différente (en-tête, onglets et tiroir : voir 14.6) :

- un `rds-header` collant (marque, choix « Que tirer ? », mode clair ou sombre, bouton des réglages) ;
- un titre de page, puis la carte du résultat en grand (scène à gauche, informations, bouton principal et statistiques à droite) ;
- en dessous, la grille de tous les circuits (`repeat(auto-fill, minmax(168px, 1fr))`), puis « Derniers circuits ».

Les réglages ne sont plus un panneau fixe : ils s'ouvrent dans un tiroir à droite. Pas de panneau qui monte du bas.

Entre les deux formats, le passage se fait en CSS (media queries ou container queries) sur un seul jeu de composants. Pas deux applications.

## 7. Persistance

Stockage dans `localStorage`, sous la clé `mkw-tirage-v1` (la même que dans les maquettes) :

```ts
interface PersistedState {
  version: 1;
  mode: DrawMode;
  retro: boolean;
  remix: boolean;
  counts: Record<string, number>;
  used: string[];
  history: { id: string; num: number }[];
  total: number;
}
```

- Lecture et écriture protégées par `try/catch` : stockage indisponible ou JSON corrompu → on repart de l'état par défaut, sans erreur visible.
- Au chargement, ignorer les `id` inconnus (circuit retiré du fichier) sans les effacer.
- Sauvegarder après chaque tirage, changement de mode, bascule d'interrupteur et remise à zéro.

## 8. PWA

- **Manifeste** :
  - `name` « Tirage de circuits », `short_name` « Tirage » ;
  - `lang` « fr », `display` « standalone », `orientation` « portrait » ;
  - `theme_color` et `background_color` pris des tokens (`--ds-background-action-primary` #6b4226 et `--ds-body-background-color` #ffffff) ;
  - icônes 192, 512 et 512 maskable.
- **Icône** : le dépôt ne contient aucune image officielle. Repli versionné : un motif original (damier, palette Rotomeca). Icône officielle optionnelle : le logo est fourni localement dans `assets/logo-officiel.png` (non versionné), les icônes en sont dérivées dans `public/officiel/` (non versionné) et remplacent le repli au build.
- **Service worker** (vite-plugin-pwa, `registerType: 'autoUpdate'`) :
  - précache de l'application, des polices et de `courses.json` ;
  - cache runtime `CacheFirst` pour `captures/*`.
- **Polices** : `bundle.css` importe Fraunces, Figtree et JetBrains Mono depuis Google Fonts. Pour le hors-ligne, soit mettre en cache `fonts.googleapis.com` et `fonts.gstatic.com` (`StaleWhileRevalidate`, puis `CacheFirst`), soit auto-héberger les polices via `@fontsource`. Dans ce second cas, retirer l'`@import` dans une feuille d'application, sans modifier `design-system/`.
- Balises iOS : `apple-touch-icon` et `apple-mobile-web-app-capable`.

## 9. Intégration du design system

- Charger dans cet ordre : `design-system/tokens.css`, `design-system/components/bundle.css`, puis `design-system/components/bundle.js`. Le bundle est un script classique sans dépendance : l'importer pour son effet de bord (il définit les balises `rds-*` et expose `window.Rotomeca`).
- Types : `design-system/components/index.d.ts` documente les attributs. Déclarer les balises dans `HTMLElementTagNameMap` si besoin.
- **Événements** :
  - `rds-segmented-control` et `rds-switch` émettent un `change` natif sur l'élément ;
  - en plus, `rds-segmented-control:change` (`detail.value`) et `rds-switch:change` (`detail.checked`) ;
  - lire `.value` et `.checked` sur l'élément ;
  - pour refléter l'état, écrire ces mêmes propriétés et ne pas réécrire les `<option selected>`.
- Attributs booléens (`disabled`, `full`, `checked`) : les poser ou les retirer (`toggleAttribute`). Ne jamais écrire `disabled="false"`.
- Thème : `data-theme="light"` par défaut. Le mode clair ou sombre se règle avec un `rds-theme-switcher` en icône seule, dans l'en-tête mobile (à côté du bouton des réglages) comme dans l'en-tête du bureau. Le choix de l'ambiance (Programmation) n'existe que dans le tiroir du bureau.

## 10. Critères d'acceptation

1. Les 48 circuits de `courses.json` s'affichent. Couper « Tracés alternatifs » retire les 8 remixes, couper « Rétro SNES » retire les 10 rétro, et les deux coupés laissent 30 circuits.
2. En mode Sans doublon, sur un pool de N, N tirages consécutifs donnent N circuits distincts, puis le message de nouveau cycle apparaît.
3. En mode Moins tirés, le circuit tiré a toujours le compteur minimal du pool au moment du tirage.
4. La roulette ralentit visiblement, s'arrête sur le circuit annoncé, et le bouton reste désactivé pendant ce temps.
5. Avec « réduire les animations » activé dans le système, le résultat s'affiche sans animation.
6. Recharger la page conserve le mode, les interrupteurs, les compteurs, le cycle et l'historique.
7. En mode avion, une fois installée, l'application s'ouvre et tire normalement.
8. Une capture `public/captures/{id}.webp` remplace la scène CSS du circuit ; une capture absente ou cassée laisse la scène CSS.
9. Sur un écran de 360 × 640, rien n'est coupé et le bouton « Tirer » reste visible ; au-delà de 900 px de large, la disposition bureau s'applique.
10. Tout se fait au clavier (Tab, flèches dans les contrôles segmentés, Échap pour fermer les réglages), avec un focus visible.

## 11. Architecture proposée

```
src/
  main.ts                    # point d'entrée : charge le DS, l'état, monte l'interface
  domain/
    Course.ts                # types Course, CourseCategory, CourseScene + validation
    DrawState.ts             # état (counts, used, history, total) et opérations pures
    strategies/
      DrawStrategy.ts        # interface
      PureStrategy.ts
      UniqueStrategy.ts
      LeastDrawnStrategy.ts
    DrawService.ts           # choisit la stratégie, tire, applique le résultat
    RouletteSequence.ts      # construit les étapes et les délais (pur, testable)
  storage/
    StateRepository.ts       # lecture et écriture localStorage, versionnées
  ui/
    App.ts                   # orchestration, liaison état → vues
    CourseVisual.ts          # capture ou scène CSS
    ResultCard.ts
    CourseGrid.ts
    HistoryList.ts
    SettingsSheet.ts
    styles.css               # styles d'application, tokens uniquement
tests/
  domain/*.test.ts
```

L'état de l'interface passe par un petit store observable (abonnement et notification), sans bibliothèque externe.

## 12. Hors périmètre v1 (pistes)

- Confirmation avant la remise à zéro.
- Thème sombre et ambiance Programmation via `rds-theme-switcher`.
- Tirer une coupe complète (4 circuits sans doublon) d'un seul coup.
- Exclure manuellement certains circuits.
- Partager le résultat (Web Share API).

## 13. Fonctions v2

Spécification détaillée : `docs/PLAN-v2.md`. Références visuelles : `docs/maquettes/Mobile.dc copy.html` et `Desktop.dc copy.html`. Le mode Tournoi est abandonné. La persistance reste `mkw-tirage-v1` : les champs ajoutés sont optionnels et lus avec une valeur par défaut.

### 13.1 Export et import JSON

- Section « Vos données » des réglages : « Exporter mes données », « Importer des données », « Remettre les compteurs à zéro ».
- Fichier `tirage-mkw-AAAA-MM-JJ.json` : `{ "app": "mkw-tirage", "exportedAt": ISO, "data": <état persisté> }`. Un fichier sans `app === "mkw-tirage"`, non JSON ou de version inconnue est refusé : « Ce fichier n'est pas une sauvegarde valide du tirage. ».
- Un import valide ouvre la confirmation « Remplacer vos données ? » (rôle `alertdialog`) avant de remplacer réglages et tirages. L'import est interdit pendant la roulette.
- Le stockage local et le fichier partagent le même codec (`src/infrastructure/snapshotCodec.ts`).

Critères d'acceptation :
- Exporter, remettre à zéro puis réimporter restitue compteurs, historique et réglages.
- Un fichier invalide ne modifie rien et affiche le message d'erreur.
- Les `id` de circuits inconnus du fichier sont conservés.

### 13.2 Exclusion manuelle de circuits

- `DrawSettings.excluded` (liste d'`id`, conservée même si la catégorie du circuit est désactivée) : `selectPool` filtre d'abord par catégorie, puis par exclusion. Les compteurs et `used` sont conservés quand on exclut en cours de cycle.
- Garde-fou : l'exclusion qui viderait le pool est refusée (« Au moins un circuit doit rester en jeu. »).
- Appui long (500 ms, pointer) sur une vignette : elle se tasse à 0,94, le téléphone vibre 15 ms, l'exclusion bascule et un message l'annonce. Menu contextuel et loupe bloqués ; le clic qui suit est ignoré.
- Alternative clavier : l'interrupteur « Choisir les circuits à exclure » (réglages, section Circuits) passe la grille en mode sélection (vignettes `aria-pressed`, bandeau explicatif, bouton principal « Terminer la sélection »). Sur mobile, il ferme les réglages. Le tirage est impossible dans ce mode.
- Vignette exclue : désaturée, 50 % d'opacité, bordure pointillée, pastille « Exclu ». Ligne du pool : « N circuits en jeu · E exclus ». Réglages : « E circuits exclus » et « Tout réintégrer ». Astuce sous la grille tant que rien n'est exclu.

Critères d'acceptation :
- Après 10 tirages avec des circuits exclus, aucun circuit exclu n'est sorti ; les statistiques portent sur le pool filtré.
- Impossible d'exclure le dernier circuit en jeu.
- Les exclusions survivent au rechargement et à la remise à zéro des compteurs.

### 13.3 Défis (retirés en v3)

La fonction est abandonnée : plus de `data/challenges.json`, de `DrawSettings.challenges` ni de `HistoryEntry.challengeId`, et plus aucune mention dans l'interface. Un état ou un fichier exporté ancien qui contient `challenges` ou `challengeId` se relit sans erreur : les champs sont ignorés.

### 13.4 Badge « Nouveau »

- `courses.json` : champ racine `latestUpdate` (« 1.9.0 ») et champ optionnel `addedIn` par circuit (« 1.9.0 » pour les 8 tracés alternatifs, « 1.8.0 » pour les 10 circuits rétro). Pour une prochaine mise à jour du jeu : ajouter les circuits avec leur `addedIn` et changer `latestUpdate`.
- `isNew(course, counts, latestUpdate)` : vrai si `addedIn === latestUpdate` et que le circuit n'a jamais été tiré.
- Interface : pastille « Nouveau » en bas à gauche de la vignette (masquée si le circuit est exclu) ; au premier tirage, badge « Nouveau » dans la carte du résultat à la place de « Mise à jour 1.9.0 » ; badge « N nouveaux circuits à découvrir » au-dessus de la grille tant que N > 0.

Critères d'acceptation :
- Au départ, 8 circuits portent « Nouveau » ; chacun perd sa pastille à son premier tirage.

### 13.5 Sons de la roulette

- Aucun fichier audio Nintendo n'est livré par défaut. Le fichier optionnel `public/officiel/roulette.mp3` est joué s'il est présent (chargé au démarrage) : le « ting » du fichier démarre à 5,90 s (mesuré) : le fichier est démarré en retard pour que ce « ting » tombe à l'arrivée (aucun son supplémentaire ; avec mouvement réduit, seul le « ting » est joué) ; sinon, sons synthétisés originaux : un clic par étape (triangle, `1100 − 380 × p` Hz) et un arpège do5, mi5, sol5, do6. Sans fichier, l'arrivée joue l'arpège.
- Port `SoundPlayer` (`unlock`, `startRoulette`, `tick`, `stopRoulette`, `arrival`, `preview`), implémenté par `WebAudioSoundPlayer`. Le contexte audio est repris au premier geste (clic sur « Tirer » ou sur l'interrupteur).
- Avec `prefers-reduced-motion`, seule l'arrivée est jouée. `DrawSettings.sound` (défaut vrai) : interrupteur « Sons de la roulette » (section « Expérience »), l'activer joue un clic de test.

Critères d'acceptation :
- Sons activés : roulette sonore puis arrivée ; coupés : silence total.
- Sans fichier `roulette.mp3`, l'application fonctionne avec les sons synthétisés.

### 13.6 Annonce en plein écran

- Après chaque tirage, si `DrawSettings.announce` (défaut vrai) : calque `position: fixed; inset: 0` (`role="dialog"`, `aria-modal`) avec la scène ou la capture du circuit (zoom lent de 1,12 à 1 en 5 s), un dégradé sombre en bas, la surligne « Prochaine course », le nom en `.display` (2,75 rem sur mobile, `clamp(3rem, 7vw, 5.5rem)` sur bureau, entrée de 520 ms), les badges (coupe, « Nouveau »), le bouton « C'est parti » et la mention « ou touchez l'écran » (« ou cliquez n'importe où » sur bureau).
- Fermeture : toucher ou clic n'importe où, bouton, touche Échap, automatiquement après 5 s (`DrawController`), ou nouveau tirage (bouton ou secousse). Le focus va sur « C'est parti », puis revient au bouton « Tirer » visible. Avec `prefers-reduced-motion`, aucune animation mais l'annonce reste affichée.
- Plein écran natif : si `document.fullscreenEnabled` et que l'utilisateur vient d'agir (`navigator.userActivation.isActive`, ce qui exclut un tirage déclenché par une secousse), `requestFullscreen()` est appelé sur le calque à son ouverture ; `exitFullscreen()` à la fermeture. Écart avec le plan initial : l'appel se fait à l'ouverture de l'annonce, dans la fenêtre d'activation du clic, et non dans le gestionnaire du clic, car le calque n'existe pas encore à ce moment.
- Interrupteur « Annonce en plein écran » (section « Expérience »).

Critères d'acceptation :
- L'annonce se ferme au toucher, avec Échap, seule au bout de 5 s, et par un nouveau tirage.
- Désactivée dans les réglages, aucune annonce n'apparaît.

### 13.7 Capacités de l'appareil

- **Secouer pour tirer** (`DrawSettings.shake`, défaut faux). Port `ShakeDetector`, implémenté sur `devicemotion` : déclenchement si la norme de `accelerationIncludingGravity` varie de plus de 18 m/s² entre deux événements, au plus une fois toutes les 1 500 ms (`isShake`, fonction pure testée). La permission iOS (`DeviceMotionEvent.requestPermission()`) est demandée de façon synchrone dans le gestionnaire de l'interrupteur. Refus : l'interrupteur repasse à faux (« Accès aux mouvements refusé. ») ; pas de capteur : « Cet appareil ne détecte pas les secousses. ». La secousse est ignorée pendant la roulette, réglages ouverts, confirmation d'import ouverte et sélection d'exclusions. Au rechargement, l'écouteur est réattaché sans redemander la permission. Un nouveau tirage ferme l'annonce plein écran.
- **Garder l'écran allumé** (`DrawSettings.wakeLock`, défaut faux). Port `ScreenWakeLock`, sur `navigator.wakeLock.request('screen')` ; redemandé au retour au premier plan (`visibilitychange`), relâché quand on coupe l'option. `acquire()` renvoie `acquired`, `unsupported` ou `failed` (écart avec le plan, qui prévoyait un booléen) pour distinguer les messages « Votre navigateur ne permet pas de garder l'écran allumé. » et « Impossible de garder l'écran allumé pour le moment. ».
- **Raccourci d'icône** : le manifeste déclare « Tirer un circuit » (`/?action=tirer`, icône originale `public/icons/shortcut-tirer-96.png`, générée depuis `shortcut-tirer.svg` par `scripts/generate-icons.mjs`). Au démarrage, `?action=tirer` ou `#tirer` lance un tirage 500 ms après le premier rendu, puis l'adresse est nettoyée (`history.replaceState`) pour qu'un rechargement ne relance pas de tirage.

Critères d'acceptation (à vérifier sur appareil) :
- Secousse : tirage lancé, avec l'autorisation iOS demandée une seule fois.
- Écran allumé plus de 2 minutes avec l'option active.
- Le raccourci d'icône lance un tirage ; un rechargement n'en relance pas.

### 13.8 Parité bureau

Le bureau (≥ 900 px) offre les mêmes fonctions que le mobile ; seule la disposition change, avec les mêmes composants. Réglages dans un tiroir (14.6) ; le bouton principal (« Tirer un circuit » ou « Terminer la sélection ») est dans la carte du résultat. En dessous : la grille, avec le bandeau du mode sélection et son propre bouton « Terminer la sélection » ; l'appui long fonctionne à la souris. Historique en grille de cartes (vignette de 72 px, nom, coupe, numéro). La confirmation d'import, l'annonce et les messages temporaires sont en `position: fixed` (messages en bas à droite). Libellés propres au bureau : « Secouer l'appareil pour tirer », avec l'aide « La secousse ne fonctionne que sur téléphone ou tablette. ».

### 13.9 Roulette calée sur le son

Quand `roulette.mp3` est chargé et les sons activés, la roulette suit le fichier : une étape par clic (un clic toutes les 100 ms jusqu'à 3,1 s, puis toutes les 300 ms jusqu'à 5,4 s), la cible apparaissant sur le « ting » à 5,9 s. Elle dure alors environ 6 secondes, au lieu de 3 secondes avec le rythme habituel, utilisé sans fichier, avec les sons coupés ou en mouvement réduit. Le tirage de la cible est inchangé : seule l'animation est calée (`RouletteInput.timeline`, `SoundPlayer.rouletteTimeline`).

## 14. Mode Survie (v3)

Tirer au hasard un **rallye** : 6 circuits enchaînés, du départ à l'arrivée. Référence visuelle : `docs/maquettes/Mobile.dc.html`.

### 14.1 Données

- `data/rallies.json` : 14 rallyes (`id`, `name`, `addedIn`, `stops` = 6 `id` de `courses.json`, dans l'ordre) et `latestUpdate` (`"1.9.0"`). Le nom du Rallye Navet est le nom québécois, modifiable dans les données.
- `src/domain/Rally.ts` et `RallyParser.ts` : une entrée sans exactement 6 étapes, avec un circuit inconnu ou un `id` en double est ignorée et signalée en console.

### 14.2 Domaine

- Les stratégies `pure`, `unique` et `least` sont génériques (tout élément `{ id }`) : un seul code pour les circuits et les rallyes. Le **mode de tirage est commun**.
- Compteurs, cycle et historique des rallyes sont séparés (`RallyDrawState` : `counts`, `used`, `history` limité à 20, `total`). Un cycle « Sans doublon » terminé affiche « Tous les rallyes sont passés : nouveau cycle. ».
- Le pool est toujours les 14 rallyes (ni exclusion ni interrupteur de catégorie).
- `isNew` est commun aux circuits et aux rallyes (`addedIn === latestUpdate` et jamais tiré).
- `buildRoulette` prend un profil : circuits (16 à 22 étapes) ou rallyes (14 à 19 étapes, délais `55 + 340 × p^2,6` ms) ; si le son fournit une chronologie, elle prime.
- La remise à zéro vide aussi les rallyes.

### 14.3 Persistance

Champs additifs et optionnels de `mkw-tirage-v1`, sans changement de version : `rallyCounts`, `rallyUsed`, `rallyHistory`, `rallyTotal`. Absents d'un ancien état ou fichier, ils prennent leur valeur par défaut. L'export et l'import les incluent ; la confirmation d'import annonce la somme des tirages de circuits et de rallyes.

### 14.4 Interface

- Troisième onglet « Survie » (mobile) : la carte du haut montre le bandeau du rallye, la surligne (« Prochain rallye » ou « Tirage en cours… »), le nom, le parcours complet « A → B → … → F » en `.caption` et les badges « Survie · 6 courses », « Tiré N fois » et « Nouveau ».
- Bouton du bas : « Tirer un rallye ». Un tirage de rallye affiche l'onglet Survie ; un tirage de circuit affiche l'onglet Circuits.
- Contenu : ligne de statistiques et badge des nouveautés, grille de 2 colonnes (bandeau, nom, « Départ → Arrivée », compteur, coche du cycle, pastille « Nouveau »), puis « Derniers rallyes ».
- Statistiques : « Chances égales : 1 sur 14 », « R rallyes restants sur 14 dans ce cycle », « K rallyes au plus bas (M tirages) ».
- Annonce plein écran : « Survie · prochain rallye », nom, badge « Survie · 6 courses » (+ « Nouveau »), liste des 6 étapes (mini vignette, « Départ », « Étape 1 » à « Étape 4 », « Arrivée »), fermeture après 6 s, pas de ligne de route.
- Secousse : un rallye dans l'onglet Survie, un circuit ailleurs.
- Ligne de total des réglages : « X circuits tirés et Y rallyes tirés depuis la dernière remise à zéro ».

### 14.5 Visuel d'un rallye et icônes officielles

- **Bandeau de couleurs** (repli) : les 6 scènes côte à côte, ciel sur les 58 % du haut, sol sur les 42 % du bas, filets clairs entre elles (`stripBackground`). Format 16:7 dans les vignettes mobiles, 16:6 sur bureau.
- **Captures des circuits** : les 6 captures (`course.image`) sont juxtaposées par-dessus le bandeau, case par case ; une capture absente laisse voir la couleur de sa case. Les miniatures d'étapes (annonce, carte bureau) affichent aussi la capture.
- **Icône officielle** (facultative) : `public/rallies/<id>.webp`, posée par-dessus les captures, centrée sans `transform` et jamais animée (la secousse de la roulette ne touche que le fond ; l'ancienne icône reste affichée jusqu'au chargement de la suivante). Absente ou cassée, le bandeau seul s'affiche, sans erreur. Ces images appartiennent à Nintendo et **ne sont pas versionnées** (`.gitignore`) ; `pnpm fetch:rallies` les télécharge depuis le Super Mario Wiki (voir `public/rallies/README.md`).
- Le service worker met ces icônes en cache à l'usage (`CacheFirst`), sans les précacher.

### 14.6 Bureau : en-tête, onglets et tiroir de réglages

Référence : `docs/maquettes/Desktop.dc.html`.

- **En-tête** `rds-header sticky` : lien « Tirage du circuit » (`.title`, icône `refresh-cw`) ; puis un `rds-flexbox` avec, dans l'ordre, le contrôle segmenté « Que tirer ? » (« Circuits » / « Rallyes », 240 px minimum), un `rds-theme-switcher` réduit au mode clair, sombre ou système, et le bouton « Réglages du tirage ». Sous 768 px, `rds-header` replie ses actions derrière son bouton menu.
- **Onglets** : l'onglet actif est la même vue que sur mobile (`circuits` ou `survie`).
  - Circuits : titre de page (surligne « Courses en 3 tours · jamais de routes », `.display` « Circuits », résumé à droite), carte du résultat en 16:9 avec le bouton `size="lg"` et la ligne de statistiques, grille « Les circuits en jeu », « Derniers circuits ».
  - Rallyes : titre de page (surligne « Mode Survie · 6 courses d'affilée », « Rallyes », mention « Même mode de tirage que les circuits, compteurs à part. »), carte à bandeau 16:6 suivi des 6 étapes sur 3 colonnes, grille « Les 14 rallyes » (`auto-fill, minmax(260px, 1fr)` : bandeau, nom, « Départ → Arrivée », version « Jeu de base » ou « Mise à jour 1.x.0 »), « Derniers rallyes ».
- **Tiroir** `rds-drawer heading="Réglages" placement="end"`, ouvert par `show()`. Sa fermeture (`rds-dialog:close` et `close`) remet `settingsOpen` à faux, sinon la secousse resterait bloquée. Le contenu du panneau de réglages passe de la feuille mobile au tiroir selon la largeur. Sections : Mode de tirage (+ « S'applique aux circuits comme aux rallyes. »), Circuits (activer l'exclusion ferme le tiroir et affiche l'onglet Circuits), Expérience, Affichage (sélecteur d'ambiance, aide « Le mode clair ou sombre se règle depuis l'en-tête. »), Statistiques, Vos données. L'import ferme le tiroir avant la confirmation.
- **Mobile** : l'en-tête ne change pas ; le sélecteur d'ambiance n'y figure pas (piste hors v3).
