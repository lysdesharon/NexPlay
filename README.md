# NexPlay — Every Game. Every Moment.

PWA sportive (football + NBA) au style app de streaming : scores en direct, calendrier,
classements, résumés vidéo, équipes favorites. Thème sombre, installable, fonctionne hors ligne.

**Mode démo** : toutes les données (matchs, scores, classements) sont fictives et vivent dans `js/data.js`.

## Mettre en ligne (depuis le téléphone)
1. Créer un dépôt GitHub `NexPlay` et y envoyer tous les fichiers de ce dossier (Add file → Upload files).
2. Sur Netlify : Add new site → Import from GitHub → choisir `NexPlay` → laisser le build vide, publish directory `.`.
3. Ouvrir le lien sur le téléphone → menu du navigateur → « Installer l'application ».

## Structure
- `index.html` — coquille de l'app
- `css/style.css` — design (fond #06111F, cyan #00D9FF, bleu #1677FF, rouge direct #FF3B4F, police Manrope)
- `js/data.js` — données de démonstration
- `js/app.js` — écrans (Accueil, Scores, Vidéos, Classements, Favoris), fiche match, recherche
- `sw.js` + `manifest.webmanifest` — PWA et hors ligne
- `netlify.toml` — configuration Netlify

## Brancher de vraies données
Utiliser une API sportive sous licence (ex. Sportradar, API-Football), appelée depuis une fonction
Netlify (la clé reste côté serveur), puis remplacer `MATCHES`/`STANDINGS` dans `js/data.js` par un `fetch`.

## Vidéos
Dans `js/data.js`, renseigner `yt` avec l'identifiant d'une vidéo YouTube d'une chaîne officielle
(ligue ou club, intégration autorisée). Sans identifiant, la carte affiche « Bientôt disponible ».

## Photos
Les photos viennent d'Unsplash (licence Unsplash, usage libre) et sont chargées depuis images.unsplash.com ;
les crédits des photographes sont affichés en bas de l'accueil. Ce ne sont pas des photos de vrais matchs
de ces équipes : les photos d'agences (AFP, Getty…) sont sous licence payante.
