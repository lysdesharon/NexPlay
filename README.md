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

## Passer aux vraies données (2 clés gratuites)
Les clés restent côté serveur (fonctions Netlify dans `netlify/functions/`). Sans clé, l'app reste en mode démo.

1. **Football** — créer un compte gratuit sur football-data.org, copier le jeton (token).
   Offre gratuite : 12 compétitions (Ligue 1, Premier League, LaLiga, Serie A, Bundesliga, Ligue des champions…),
   10 appels/minute, **scores différés** (pas de temps réel). Les écussons des équipes viennent de cette API.
2. **NBA** — créer un compte gratuit sur balldontlie.io, copier la clé.
   Offre gratuite : matchs et scores, 5 appels/minute. Pas de classement ni de logos.
3. Sur Netlify : Site configuration → Environment variables → ajouter
   `FOOTBALL_DATA_TOKEN` et `BALLDONTLIE_KEY`, puis Deploys → Trigger deploy.

Le bandeau vert « Données réelles » apparaît sur l'accueil quand ça marche.

## Direct (minute, buts, cartons, stats)
Troisième clé : API-Football (api-football.com), variable Netlify `API_FOOTBALL_KEY`.
- La fonction `live.js` ne s'appelle que quand un match a lieu (de 10 min avant le coup d'envoi à 3 h après).
- Un seul appel est partagé entre tous les visiteurs (cache). Offre gratuite = 100 appels/jour.
- Réglage : `LIVE_TTL_SECONDS` (défaut 120). Avec un plan payant, on peut descendre à 15–30 secondes.
- Compétitions suivies : modifiables avec `FOOTBALL_LEAGUES` (identifiants API-Football séparés par des tirets).

## Bandeau d'annonces, actualités, vidéos
Tout se modifie dans `announcements.json` (éditable depuis GitHub sur téléphone) :
- `ticker` : phrases qui défilent dans le bandeau (les matchs en direct s'y ajoutent automatiquement)
- `news` : `{ "title": "...", "sub": "...", "emoji": "📰", "sport": "football" }`
- `videos` : `{ "title": "...", "sub": "...", "tag": "RÉSUMÉ", "dur": "4:12", "yt": "IDENTIFIANT_YOUTUBE", "sport": "nba" }`

## Logos et photos
Les écussons football sont fournis par l'API football-data.org (affichés tels quels, pas copiés dans le dépôt).
Les logos et photos de joueurs restent protégés (marques, droit à l'image) : ils ne sont pas « libres de droit »
par défaut. Pour des photos de joueurs, il faut une API qui les fournit avec licence (offres payantes) ou
l'autorisation des clubs. À vérifier avant toute monétisation de NexPlay.

## Vidéos
Dans `js/data.js`, renseigner `yt` avec l'identifiant d'une vidéo YouTube d'une chaîne officielle
(ligue ou club, intégration autorisée). Sans identifiant, la carte affiche « Bientôt disponible ».
