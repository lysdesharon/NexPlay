/* NexPlay — données de démonstration (mode démo, sans clé API).
   Les scores, classements et vidéos ci-dessous sont FICTIFS.
   Pour passer en données réelles : brancher une API sportive sous licence
   côté serveur (voir README) et remplacer ce fichier par un appel fetch. */

const T = (name, short, color) => ({ name, short, color });

const TEAMS = {
  psg: T("Paris SG", "PSG", "#0A2A5E"), om: T("Marseille", "OM", "#0E8FD1"),
  ol: T("Lyon", "OL", "#1B3A8A"), mon: T("Monaco", "MON", "#C8102E"),
  rm: T("Real Madrid", "RMA", "#6B5CE7"), bar: T("FC Barcelone", "BAR", "#A50044"),
  atm: T("Atlético", "ATM", "#C8372D"), sev: T("Séville", "SEV", "#D33B3B"),
  mci: T("Man. City", "MCI", "#4FA8E0"), ars: T("Arsenal", "ARS", "#D8232A"),
  liv: T("Liverpool", "LIV", "#C8102E"), che: T("Chelsea", "CHE", "#1B4FA3"),
  bay: T("Bayern", "BAY", "#D4122E"), dor: T("Dortmund", "BVB", "#C99A00"),
  int: T("Inter", "INT", "#1D4E9E"), mil: T("AC Milan", "MIL", "#B5121B"),
  lal: T("Lakers", "LAL", "#6B3FA0"), bos: T("Celtics", "BOS", "#1B8A4B"),
  gsw: T("Warriors", "GSW", "#1D5FB8"), mia: T("Heat", "MIA", "#B3122B"),
  den: T("Nuggets", "DEN", "#1F4E8C"), mil2: T("Bucks", "MIL", "#2E7D4F"),
  nyk: T("Knicks", "NYK", "#E0711B"), phx: T("Suns", "PHX", "#D4601F"),
  okc: T("Thunder", "OKC", "#1B8FD1"), dal: T("Mavericks", "DAL", "#1B63B5")
};

/* d = décalage en jours par rapport à aujourd'hui, t = heure locale */
const MATCHES = [
  { id: 1, sport: "football", comp: "Ligue 1", d: 0, t: "20:45", status: "live", minute: 67, home: "psg", away: "om", hs: 2, as: 1,
    events: [[12, "home", "⚽", "Dembélé"], [34, "away", "⚽", "Aubameyang"], [51, "home", "⚽", "Barcola"], [58, "away", "🟨", "Rongier"]],
    stats: [["Possession", 61, 39, "%"], ["Tirs", 14, 7], ["Tirs cadrés", 6, 3], ["Corners", 7, 2], ["Fautes", 9, 13]] },
  { id: 2, sport: "football", comp: "Ligue des champions", d: 0, t: "21:00", status: "live", minute: 23, home: "rm", away: "mci", hs: 0, as: 1,
    events: [[17, "away", "⚽", "Haaland"], [21, "home", "🟨", "Tchouaméni"]],
    stats: [["Possession", 48, 52, "%"], ["Tirs", 4, 5], ["Tirs cadrés", 1, 3], ["Corners", 2, 3], ["Fautes", 5, 4]] },
  { id: 3, sport: "nba", comp: "NBA", d: 0, t: "02:30", status: "live", minute: "Q3 5:42", home: "bos", away: "lal", hs: 78, as: 74,
    stats: [["Tirs réussis", 29, 27], ["3 pts", 11, 9], ["Rebonds", 34, 31], ["Passes", 18, 22], ["Balles perdues", 8, 10]],
    box: [["J. Tatum", "BOS", 24, 8, 4], ["J. Brown", "BOS", 18, 5, 3], ["L. James", "LAL", 22, 7, 9], ["A. Davis", "LAL", 19, 12, 2]] },
  { id: 4, sport: "football", comp: "Premier League", d: 0, t: "17:30", status: "ft", home: "ars", away: "liv", hs: 1, as: 1,
    events: [[29, "home", "⚽", "Saka"], [73, "away", "⚽", "Salah"]],
    stats: [["Possession", 54, 46, "%"], ["Tirs", 12, 10], ["Tirs cadrés", 4, 4], ["Corners", 6, 5], ["Fautes", 11, 10]] },
  { id: 5, sport: "football", comp: "LaLiga", d: 0, t: "19:00", status: "ft", home: "bar", away: "atm", hs: 3, as: 0,
    events: [[9, "home", "⚽", "Yamal"], [44, "home", "⚽", "Lewandowski"], [80, "home", "⚽", "Raphinha"]],
    stats: [["Possession", 66, 34, "%"], ["Tirs", 18, 6], ["Tirs cadrés", 8, 1], ["Corners", 9, 2], ["Fautes", 8, 14]] },
  { id: 6, sport: "football", comp: "Ligue 1", d: 0, t: "22:00", status: "ns", home: "ol", away: "mon", hs: null, as: null },
  { id: 7, sport: "football", comp: "Bundesliga", d: 1, t: "18:30", status: "ns", home: "bay", away: "dor" },
  { id: 8, sport: "football", comp: "Serie A", d: 1, t: "20:45", status: "ns", home: "int", away: "mil" },
  { id: 9, sport: "football", comp: "Premier League", d: 1, t: "16:00", status: "ns", home: "che", away: "mci" },
  { id: 10, sport: "nba", comp: "NBA", d: 1, t: "01:00", status: "ns", home: "gsw", away: "den" },
  { id: 11, sport: "nba", comp: "NBA", d: 1, t: "02:30", status: "ns", home: "nyk", away: "mia" },
  { id: 12, sport: "nba", comp: "NBA", d: 0, t: "00:30", status: "ft", home: "okc", away: "dal", hs: 118, as: 109,
    stats: [["Tirs réussis", 43, 39], ["3 pts", 14, 12], ["Rebonds", 44, 40], ["Passes", 28, 22], ["Balles perdues", 9, 13]],
    box: [["S. Gilgeous-Alexander", "OKC", 34, 5, 7], ["L. Dončić", "DAL", 31, 9, 8]] },
  { id: 13, sport: "football", comp: "Ligue des champions", d: -1, t: "21:00", status: "ft", home: "bay", away: "psg", hs: 2, as: 2,
    events: [[22, "home", "⚽", "Kane"], [48, "away", "⚽", "Dembélé"], [70, "home", "⚽", "Musiala"], [88, "away", "⚽", "Hakimi"]],
    stats: [["Possession", 52, 48, "%"], ["Tirs", 13, 11], ["Tirs cadrés", 5, 5], ["Corners", 5, 6], ["Fautes", 10, 9]] },
  { id: 14, sport: "football", comp: "LaLiga", d: -1, t: "20:00", status: "ft", home: "sev", away: "rm", hs: 0, as: 2,
    events: [[33, "away", "⚽", "Mbappé"], [77, "away", "⚽", "Vinícius Jr."]],
    stats: [["Possession", 41, 59, "%"], ["Tirs", 6, 15], ["Tirs cadrés", 2, 7], ["Corners", 3, 8], ["Fautes", 12, 8]] },
  { id: 15, sport: "nba", comp: "NBA", d: -1, t: "02:00", status: "ft", home: "phx", away: "bos", hs: 104, as: 111,
    stats: [["Tirs réussis", 38, 41], ["3 pts", 10, 15], ["Rebonds", 37, 42], ["Passes", 21, 26], ["Balles perdues", 12, 8]],
    box: [["D. Booker", "PHX", 29, 4, 6], ["J. Tatum", "BOS", 33, 9, 5]] },
  { id: 16, sport: "football", comp: "Ligue 1", d: 2, t: "21:00", status: "ns", home: "om", away: "ol" },
  { id: 17, sport: "football", comp: "Premier League", d: 2, t: "17:30", status: "ns", home: "liv", away: "che" },
  { id: 18, sport: "nba", comp: "NBA", d: 2, t: "01:30", status: "ns", home: "lal", away: "gsw" }
];

const STANDINGS = {
  "Ligue 1": [["psg", 13, 10, 2, 1, 22], ["mon", 13, 8, 3, 2, 19], ["om", 13, 8, 2, 3, 18], ["ol", 13, 7, 3, 3, 15]],
  "Premier League": [["ars", 13, 10, 2, 1, 21], ["mci", 13, 9, 2, 2, 20], ["liv", 13, 8, 3, 2, 18], ["che", 13, 7, 3, 3, 15]],
  "LaLiga": [["rm", 13, 10, 1, 2, 25], ["bar", 13, 10, 1, 2, 24], ["atm", 13, 8, 3, 2, 19], ["sev", 13, 5, 3, 5, 9]],
  "Serie A": [["int", 13, 9, 2, 2, 20], ["mil", 13, 8, 3, 2, 18]],
  "Bundesliga": [["bay", 13, 11, 1, 1, 27], ["dor", 13, 8, 2, 3, 17]],
  "NBA": [["okc", 20, 17, 3], ["bos", 22, 16, 6], ["den", 21, 14, 7], ["lal", 21, 13, 8], ["nyk", 21, 13, 8], ["gsw", 21, 12, 9], ["mia", 21, 11, 10], ["dal", 22, 11, 11], ["phx", 21, 10, 11]]
};

/* Vidéos : renseigner "yt" avec l'identifiant d'une vidéo YouTube officielle
   (chaîne de la ligue ou du club, intégration autorisée). Sans identifiant,
   la carte affiche « Bientôt disponible ». */
const VIDEOS = [
  { id: "v1", sp: "football", pn: 0, title: "Résumé : Bayern 2-2 PSG", sub: "Ligue des champions · 4 min", tag: "RÉSUMÉ", dur: "4:12", c: ["#0A2A5E", "#1677FF"], yt: "" },
  { id: "v2", sp: "football", pn: 2, title: "Les plus beaux buts de la semaine", sub: "Football · Top 10", tag: "TOP 10", dur: "6:30", c: ["#C8102E", "#6B3FA0"], yt: "" },
  { id: "v3", sp: "nba", pn: 0, title: "Celtics 111-104 Suns : les temps forts", sub: "NBA · Highlights", tag: "NBA", dur: "9:05", c: ["#1B8A4B", "#1D5FB8"], yt: "" },
  { id: "v4", sp: "football", pn: 1, title: "Mbappé double la mise à Séville", sub: "LaLiga · Résumé", tag: "RÉSUMÉ", dur: "3:48", c: ["#6B5CE7", "#00D9FF"], yt: "" },
  { id: "v5", sp: "nba", pn: 1, title: "Top 5 actions NBA de la nuit", sub: "NBA · Top 5", tag: "TOP 5", dur: "2:50", c: ["#E0711B", "#B3122B"], yt: "" },
  { id: "v6", sp: "football", pn: 3, title: "Analyse : le choc Arsenal – Liverpool", sub: "Premier League · Analyse", tag: "ANALYSE", dur: "8:20", c: ["#D8232A", "#0A2A5E"], yt: "" }
];

const hAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const NEWS = [
  { id: "n0", type: "transfer", sp: "football", pn: 4, e: "🔁", title: "Joueur Démo rejoint Marseille", sub: "Exemple de transfert fictif.", text: "Ceci est une actualité de démonstration. Tes vraies actualités s'ajoutent dans le fichier announcements.json.", date: hAgo(2), player: "Joueur Démo", from: "Club Exemple", to: "Marseille", fee: "15 M€", status: "officiel", source: "Démo", url: "" },
  { id: "n1", type: "transfer", sp: "football", pn: 1, e: "🔁", title: "Rumeur : Joueur Test vers Arsenal", sub: "Exemple de rumeur fictive.", text: "Actualité de démonstration.", date: hAgo(5), player: "Joueur Test", from: "Équipe Exemple", to: "Arsenal", fee: "", status: "rumeur", source: "Démo", url: "" },
  { id: "n2", type: "news", sp: "football", pn: 0, e: "🏆", title: "Ligue des champions : le point avant la dernière journée de poule", sub: "Football · actualité de démonstration", text: "Actualité de démonstration.", date: hAgo(4), source: "Démo", url: "" },
  { id: "n3", type: "news", sp: "nba", pn: 2, e: "🏀", title: "NBA Cup : les Celtics et le Thunder en tête de leur groupe", sub: "NBA · actualité de démonstration", text: "Actualité de démonstration.", date: hAgo(6), source: "Démo", url: "" },
  { id: "n4", type: "news", sp: "football", pn: 1, e: "🩹", title: "Infirmerie : le point sur les blessés du week-end", sub: "Football · actualité de démonstration", text: "Actualité de démonstration.", date: hAgo(26), source: "Démo", url: "" }
];
const FEED = [];

/* Photos libres de droits (Unsplash License) — chargées depuis images.unsplash.com.
   Si une photo ne charge pas, le dégradé de secours reste affiché. */
const PHOTOS = {
  football: [
    ["1762013315117-1c8005ad2b41", "Eduard Delputte"],
    ["1549333580-4cb2c5c8e421", "Christopher Alvarenga"],
    ["1780255440268-294ac67d0d9a", "Anton Borzenkov"],
    ["1777715330440-025d52e54435", "Tanya Barrow"],
    ["1710788901525-c481abf1487c", "Fahim mohammed jaseem"]
  ],
  nba: [
    ["1662065931035-2e7b2dc03ef8", "Ludo Poiré"],
    ["1559369064-c4d65141e408", "Patrick Schöpflin"],
    ["1669046239665-5dcfc2ecc468", "Jorgen Hendriksen"]
  ]
};
const photoUrl = (p, w = 800) => `https://images.unsplash.com/photo-${p[0]}?auto=format&fit=crop&q=70&w=${w}`;
const photoFor = (sport, n = 0) => {
  const a = PHOTOS[sport === "nba" ? "nba" : "football"];
  const k = typeof n === "number" ? n : [...String(n)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7);
  return a[Math.abs(k) % a.length];
};
