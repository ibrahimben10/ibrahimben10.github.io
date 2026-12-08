# Portfolio — Ibrahim Ben Yakhlef

Portfolio bilingue (FR / EN) d'Ibrahim Ben Yakhlef, élève-ingénieur en informatique à l'ENSEEIHT (N7), Toulouse.

## Fichiers
- `index.html` : la page (contenu FR / EN)
- `assets/css/manga.css` : le style « shōnen » : couverture de manga, encre, trames, trois aplats (thèmes jour et nuit)
- `assets/js/site.js` : langue, thème, palette de commandes, terminal caché, mode cinéma, easter eggs
- `assets/js/labs.js` : labo de Fourier, oscilloscope ECG, terminal Ada, écrans d’arcade
- `assets/fonts/` : polices auto-hébergées (Dela Gothic One, Zen Kaku Gothic New, IBM Plex Mono ; licence SIL OFL)
- `assets/photo.jpg` : portrait
- `assets/video.mp4` : vidéo de présentation (optionnelle ; la section reste cachée tant qu'elle manque)
- `assets/coding.jpg` : photo en train de programmer
- `assets/cv-ibrahim-ben-yakhlef-fr.pdf` : CV en français
- `assets/resume-ibrahim-ben-yakhlef-en.pdf` : CV en anglais

## Lier GitHub
En bas de `index.html`, remplir `GITHUB_USER` (et le nom des dépôts dans `REPOS` si les projets sont sur GitHub).


## Univers 3D du haut de page
- `assets/src/manga.js` : la scène three.js (des cases de manga dessinées en code qui volent dans la couverture).
- `assets/manga.min.js` : le fichier chargé par la page, construit à partir de la source :
  `npm i three@0.187.0 && npx esbuild@0.24 assets/src/manga.js --bundle --minify --format=esm --outfile=assets/manga.min.js`
- Chargé après la page, seulement avec WebGL, sans mode « économie de données » ni appareil très limité. Sinon, un icosaèdre fixe dessiné en SVG le remplace. Avec « réduire les animations », la scène est une image fixe.

## Raccourcis
- `Ctrl K` / `⌘ K` : palette de commandes · touche `` ` `` : terminal (tape `help`)
- Code Konami (↑ ↑ ↓ ↓ ← → ← → B A) : une surprise mathématique
