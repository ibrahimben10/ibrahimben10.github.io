# Portfolio — Ibrahim Ben Yakhlef

Portfolio bilingue (FR / EN) d'Ibrahim Ben Yakhlef, élève-ingénieur en informatique à l'ENSEEIHT (N7), Toulouse.

## Fichiers
- `index.html` : toute la page (style et script inclus)
- `assets/photo.jpg` : portrait
- `assets/video.mp4` : vidéo de présentation (optionnelle ; la section reste cachée tant qu'elle manque)
- `assets/coding.jpg` : photo en train de programmer
- `assets/cv-ibrahim-ben-yakhlef-fr.pdf` : CV en français
- `assets/resume-ibrahim-ben-yakhlef-en.pdf` : CV en anglais

## Lier GitHub
En bas de `index.html`, remplir `GITHUB_USER` (et le nom des dépôts dans `REPOS` si les projets sont sur GitHub).

## Fond 3D du haut de page
- `assets/src/hero-signal.js` : la scène (three.js), un champ de points traversé par des battements d'ECG.
- `assets/hero-signal.min.js` : le fichier chargé par la page, construit à partir de la source :
  `npx esbuild@0.24 assets/src/hero-signal.js --bundle --minify --format=esm --outfile=assets/hero-signal.min.js` (après `npm i three@0.187.0`).
- Chargé après la page, seulement sur écran large avec WebGL et sans mode « économie de données ». Sur téléphone, ou si WebGL manque, la ligne ECG 2D reste affichée. Avec « réduire les animations », la scène est une image fixe.
