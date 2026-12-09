# Captures des circuits

Déposez ici vos propres captures d'écran, prises sur votre Switch, une par circuit.

- **Nom du fichier** : l'`id` du circuit dans `data/courses.json`, suivi de `.webp` (par exemple `mbc.webp` pour Circuit Mario Bros., `rac.webp` pour Route Arc-en-ciel, `svf2.webp` pour SNES Vallée Fantôme 2).
- **Format** : WebP de préférence, en 16:9 et 1280 × 720 au maximum. Une capture plein écran de la Switch convient : l'application recadre pour la vignette (16:10) et la grande carte (16:9).
- **Conseil de prise** : en Contre-la-montre, vue de derrière le kart, sans menu affiché.
- **Circuit sans capture** : l'application affiche à la place une scène dessinée en CSS avec les couleurs du circuit. On peut donc en ajouter au fur et à mesure.

Pour convertir un dossier de captures PNG ou JPG en WebP :

```
for f in *.jpg *.png; do cwebp -q 80 -resize 1280 0 "$f" -o "${f%.*}.webp"; done
```

Pensez ensuite à renommer chaque fichier avec l'`id` de son circuit.
