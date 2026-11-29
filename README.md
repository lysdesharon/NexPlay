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
- `functions/api/` + `cf/adapt.js` + `_headers` — mêmes fonctions pour Cloudflare Pages (adresse `/api/...`)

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

## Actualités et transferts
Onglet **Actus** : transferts, actualités et vidéos. Tout se modifie dans `announcements.json` (éditable depuis l'app GitHub sur téléphone), le site se met à jour dès l'enregistrement.

Transfert :
```json
{ "type": "transfer", "player": "Prénom Nom", "from": "Club A", "to": "Club B", "fee": "20 M€",
  "status": "officiel", "date": "2026-11-28", "sport": "football",
  "text": "Détails du transfert.\nDeuxième paragraphe.", "source": "Communiqué du club", "url": "https://..." }
```
Actualité :
```json
{ "type": "news", "title": "Titre", "sub": "Résumé court", "text": "Texte complet", "date": "2026-11-28",
  "sport": "nba", "emoji": "🏀", "source": "Nom de la source", "url": "https://...", "image": "https://..." }
```
- `status` : `officiel` (vert), `rumeur` (orange) ou autre mot libre.
- Les écussons s'affichent automatiquement quand le club est dans les matchs chargés, sinon ce sont des initiales.
- Écris tes propres textes et cite ta source : ne copie pas les articles d'autres sites (droit d'auteur, et Google AdSense refuse le contenu copié).
- Garde `"news": []` vide s'il n'y a rien à annoncer.

### « À lire ailleurs » (optionnel)
Variable Netlify `NEWS_FEEDS` : `Nom|https://adresse-du-flux, Nom2|https://autre-flux`.
L'app affiche seulement les titres avec un lien vers le site d'origine (jamais le texte). Vérifie que les conditions de chaque flux RSS autorisent cet usage. Sans variable, cette section n'apparaît pas.

## Bandeau d'annonces
Dans `announcements.json`, `ticker` : phrases qui défilent dans le bandeau (les matchs en direct s'y ajoutent automatiquement).

## Vidéos
Dans `announcements.json`, `videos` : `{ "title": "...", "sub": "...", "tag": "RÉSUMÉ", "dur": "4:12", "yt": "IDENTIFIANT_YOUTUBE", "sport": "nba" }`
(chaîne officielle d'une ligue ou d'un club, intégration autorisée). Les vidéos sont dans l'onglet Actus → Vidéos.

## Logos et photos
Les écussons football sont fournis par l'API football-data.org (affichés tels quels, pas copiés dans le dépôt).
Les logos et photos de joueurs restent protégés (marques, droit à l'image) : ils ne sont pas « libres de droit »
par défaut. Pour des photos de joueurs, il faut une API qui les fournit avec licence (offres payantes) ou
l'autorisation des clubs. À vérifier avant toute monétisation de NexPlay.

## Vidéos
Dans `js/data.js`, renseigner `yt` avec l'identifiant d'une vidéo YouTube d'une chaîne officielle
(ligue ou club, intégration autorisée). Sans identifiant, la carte affiche « Bientôt disponible ».


## Hébergement sur Cloudflare Pages (gratuit)
1. dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git → dépôt `nexplay`, branche `main`.
2. Build command : (vide) · Build output directory : `/` (la racine).
3. Settings → Variables and secrets : ajouter `FOOTBALL_DATA_TOKEN`, `BALLDONTLIE_KEY`, `API_FOOTBALL_KEY` (et `NEWS_FEEDS` si utilisé), puis Deployments → Retry deployment.
Le même code fonctionne aussi sur Netlify (redirection `/api/*` dans `netlify.toml`).

### Si Cloudflare crée un « Worker » (et non un projet Pages)
Le fichier `wrangler.jsonc` est prévu pour ça : `cf/worker.js` sert `/api/*` et le reste est statique.
Build command : vide · Deploy command : `npx wrangler deploy`. Les variables se mettent ensuite dans Settings → Variables and secrets.
