/* NexPlay — données réelles via les fonctions Netlify (clés API côté serveur).
   Si les fonctions ou les clés sont absentes, l'app reste en mode démo (data.js). */

const LIVE = { mode: "demo", football: false, nba: false, live: false, liveTried: false, why: { football: "", nba: "", live: "" } };
const APP_VERSION = "v12";

const COMPS = {
  PL: "Premier League", FL1: "Ligue 1", PD: "LaLiga", SA: "Serie A", BL1: "Bundesliga", CL: "Ligue des champions",
  DED: "Eredivisie", PPL: "Liga Portugal", ELC: "Championship", BSA: "Brasileirão", WC: "Coupe du monde", EC: "Euro"
};
const STAND_CODES = ["FL1", "PL", "PD", "SA", "BL1", "CL"];
const compLabel = (code, fallback) => COMPS[code] || fallback || code;

async function getJSON(url, ms = 8000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: "no-store" });
    if (!r.ok) {
      let why = "";
      try { why = (await r.json()).error || ""; } catch { /* corps vide */ }
      throw new Error(why || "HTTP " + r.status);
    }
    return await r.json();
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "délai dépassé" : e.message);
  } finally { clearTimeout(t); }
}

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (n) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + n); return x; };
const dayOffset = (utc) => { const x = new Date(utc); x.setHours(0, 0, 0, 0); return Math.round((x - addDays(0)) / 864e5); };
const hhmm = (utc) => new Date(utc).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const hashColor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 32%)`; };

function regTeam(prefix, t, short) {
  if (!t || t.id == null) throw new Error("équipe inconnue");
  const name = t.name || "À déterminer";
  const key = prefix + t.id;
  TEAMS[key] = { name, short: short || t.tla || t.abbr || name.slice(0, 3).toUpperCase(), color: hashColor(name), crest: t.crest || "" };
  return key;
}

const FD_LIVE = new Set(["IN_PLAY", "LIVE"]);
function mapFootball(m) {
  const home = regTeam("fd", m.h), away = regTeam("fd", m.a);
  const live = FD_LIVE.has(m.status) || m.status === "PAUSED";
  const done = m.status === "FINISHED" || m.status === "AWARDED";
  const status = live ? "live" : done ? "ft" : "ns";
  return {
    id: "fd" + m.id, real: true, sport: "football", comp: compLabel(m.code, m.comp), utc: m.utc,
    d: dayOffset(m.utc), t: hhmm(m.utc), status,
    minute: m.status === "PAUSED" ? "Mi-temps" : "En cours",
    home, away, hs: status === "ns" ? null : m.hs, as: status === "ns" ? null : m.as
  };
}
function mapNba(g) {
  const home = regTeam("nb", g.h, g.h.abbr), away = regTeam("nb", g.a, g.a.abbr);
  return {
    id: "nb" + g.id, real: true, sport: "nba", comp: "NBA", d: dayOffset(g.utc), t: hhmm(g.utc),
    status: g.state, minute: g.label || "En cours", home, away,
    hs: g.state === "ns" ? null : g.hs, as: g.state === "ns" ? null : g.as
  };
}


/* ---------- Direct : minute, évènements, stats (API-Football) ---------- */
const statsCache = {};
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ")
  .replace(/\b(fc|cf|afc|sc|ac|as|ssc|us|rc|cd|ud|club|de|the|calcio|sv|vfb|vfl|fsv)\b/g, " ").replace(/\s+/g, " ").trim();
const sameTeam = (x, y) => {
  x = norm(x); y = norm(y);
  if (!x || !y) return false;
  if (x === y) return true;
  if (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))) return true;
  const tx = x.split(" ").filter((t) => t.length >= 4), ty = y.split(" ").filter((t) => t.length >= 4);
  return tx.some((t) => ty.includes(t));
};
const AF_LIVE = new Set(["1H", "HT", "2H", "ET", "BT", "P", "SUSP", "INT", "LIVE"]);
const AF_DONE = new Set(["FT", "AET", "PEN"]);
function minuteLabel(L) {
  switch (L.status) {
    case "HT": return "Mi-temps";
    case "BT": return "Pause";
    case "P": return "Tirs au but";
    case "SUSP": return "Suspendu";
    case "INT": return "Interrompu";
    default: return L.elapsed != null ? `${L.elapsed}${L.extra ? "+" + L.extra : ""}'` : "En cours";
  }
}
function mapEvent(e) {
  const d = e.detail || "";
  const ev = { min: e.min || 0, extra: e.extra || 0, side: e.side, kind: "other", icon: "•", player: e.player || "", assist: "", pid: e.pid || 0, note: "" };
  if (e.type === "Goal") {
    ev.kind = "goal"; ev.icon = /Missed/.test(d) ? "❌" : "⚽"; ev.player = e.player || "But";
    ev.note = d === "Own Goal" ? "But contre son camp" : d === "Penalty" ? "Penalty" : /Missed/.test(d) ? "Penalty manqué" : (e.assist ? "Passe : " + e.assist : "");
  } else if (e.type === "Card") {
    ev.kind = "card"; ev.icon = /Red/.test(d) ? "🟥" : "🟨"; ev.player = e.player || "Carton";
    ev.note = /Red/.test(d) ? (/Second/i.test(d) ? "Deuxième jaune, expulsion" : "Carton rouge") : "Carton jaune";
  } else if (e.type === "subst") {
    ev.kind = "sub"; ev.icon = "🔄"; ev.player = e.player || ""; ev.assist = e.assist || ""; ev.note = "Remplacement";
  } else if (e.type === "Var") {
    ev.kind = "var"; ev.icon = "📺"; ev.player = e.player || "VAR"; ev.note = d;
  }
  return ev;
}
function needLive(list) {
  const now = Date.now();
  return list.some((m) => m.sport === "football" && m.utc && now - new Date(m.utc) > -10 * 60e3 && now - new Date(m.utc) < 3.2 * 3600e3);
}
function mergeLive(real, live) {
  live.forEach((L) => {
    if (!L || !L.h || !L.a) return;
    const isLive = AF_LIVE.has(L.status), isDone = AF_DONE.has(L.status);
    if (!isLive && !isDone) return;
    const status = isLive ? "live" : "ft";
    const evs = (L.events || []).map(mapEvent);
    let m = real.find((x) => x.sport === "football" && !x.afId && x.utc && Math.abs(new Date(x.utc) - new Date(L.utc)) < 4 * 3600e3
      && sameTeam(TEAMS[x.home].name, L.h.name) && sameTeam(TEAMS[x.away].name, L.a.name));
    if (!m) { // match absent de football-data : on l'ajoute tel quel
      m = {
        id: "af" + L.id, real: true, sport: "football", comp: L.league || "Football", utc: L.utc, d: dayOffset(L.utc), t: hhmm(L.utc),
        home: regTeam("af", L.h), away: regTeam("af", L.a)
      };
      real.push(m);
    }
    m.status = status; m.minute = status === "live" ? minuteLabel(L) : m.minute;
    if (L.hs != null) m.hs = L.hs;
    if (L.as != null) m.as = L.as;
    m.events = evs; m.afId = L.id; m.afHome = L.h.id; m.liveOk = true;
    if (statsCache[L.id]) m.stats = statsCache[L.id].stats;
  });
}
const AF_STAT = { "Ball Possession": ["Possession", "%"], "Total Shots": ["Tirs"], "Shots on Goal": ["Tirs cadrés"], "Corner Kicks": ["Corners"],
  "Fouls": ["Fautes"], "Offsides": ["Hors-jeu"], "Yellow Cards": ["Cartons jaunes"], "Red Cards": ["Cartons rouges"] };
async function loadMatchStats(m) {
  if (!m.afId) return false;
  const c = statsCache[m.afId];
  if (c && Date.now() - c.t < 60000) { m.stats = c.stats; return false; }
  const d = await getJSON(`/api/live?type=stats&id=${m.afId}`);
  const H = (d.teams || []).find((t) => t.team === m.afHome), A = (d.teams || []).find((t) => t.team !== m.afHome);
  if (!H || !A) return false;
  const num = (v) => (v == null ? 0 : parseInt(String(v), 10) || 0);
  const stats = [];
  Object.entries(AF_STAT).forEach(([k, [label, unit]]) => {
    const hv = H.stats.find((s) => s.type === k), av = A.stats.find((s) => s.type === k);
    if (hv || av) stats.push([label, num(hv && hv.value), num(av && av.value), unit || ""]);
  });
  statsCache[m.afId] = { t: Date.now(), stats };
  m.stats = stats;
  return true;
}

/* Match terminé (ou pas encore relié) : on retrouve son id chez API-Football, puis ses évènements */
const dayCache = {};
async function loadDetails(m) {
  if (m.sport !== "football" || !m.utc || m.status === "ns" || m.detailTried) return false;
  if (m.afId && m.events && m.events.length) return false;
  m.detailTried = true;
  try {
    if (!m.afId) {
      const day = m.utc.slice(0, 10);
      let list = dayCache[day] && Date.now() - dayCache[day].t < 30 * 60e3 ? dayCache[day].v : null;
      if (!list) { const d = await getJSON(`/api/live?type=day&date=${day}`, 12000); list = d.live || []; dayCache[day] = { t: Date.now(), v: list }; }
      const L = list.find((x) => x.h && x.a && Math.abs(new Date(x.utc) - new Date(m.utc)) < 4 * 3600e3
        && sameTeam(TEAMS[m.home].name, x.h.name) && sameTeam(TEAMS[m.away].name, x.a.name));
      if (!L) { m.detailWhy = "match introuvable chez API-Football"; return false; }
      m.afId = L.id; m.afHome = L.h.id;
    }
    const d = await getJSON(`/api/live?type=fixture&id=${m.afId}`, 12000);
    const L = (d.live || [])[0];
    if (!L) { m.detailWhy = "aucun détail renvoyé"; return false; }
    m.events = (L.events || []).map(mapEvent);
    m.liveOk = true;
    return true;
  } catch (e) { m.detailWhy = e.message; return false; }
}

async function loadLive() {
  const from = ymd(addDays(-2)), to = ymd(addDays(4));
  const [fb, nb] = await Promise.allSettled([
    getJSON(`/api/football?type=matches&from=${from}&to=${to}`),
    getJSON(`/api/nba?from=${from}&to=${to}`)
  ]);
  const real = [];
  LIVE.football = fb.status === "fulfilled" && Array.isArray(fb.value.matches);
  LIVE.nba = nb.status === "fulfilled" && Array.isArray(nb.value.games);
  LIVE.why.football = fb.status === "rejected" ? fb.reason.message : "";
  LIVE.why.nba = nb.status === "rejected" ? nb.reason.message : "";
  // Un match illisible (équipe à déterminer, donnée manquante) est ignoré sans bloquer les autres
  const safe = (list, fn, sport) => {
    let bad = 0, lastErr = "";
    list.forEach((x) => { try { real.push(fn(x)); } catch (e) { bad++; lastErr = e.message; } });
    if (bad && !list.length - bad) LIVE.why[sport] = "données illisibles : " + lastErr;
  };
  if (LIVE.football) safe(fb.value.matches, mapFootball, "football");
  if (LIVE.nba) safe(nb.value.games, mapNba, "nba");
  // Direct (minute, évènements) : seulement quand un match est en cours ou sur le point de commencer
  LIVE.live = false; LIVE.liveTried = false; LIVE.why.live = "";
  if (LIVE.football && needLive(real)) {
    LIVE.liveTried = true;
    try {
      const L = await getJSON("/api/live");
      if (Array.isArray(L.live)) { mergeLive(real, L.live); LIVE.live = true; }
    } catch (e) { LIVE.why.live = e.message; }
  }
  if (real.length === 0 && (LIVE.football || LIVE.nba) && !LIVE.why.football && !LIVE.why.nba) LIVE.why.football = "aucun match sur la période";
  if (!LIVE.football && !LIVE.nba) return false;
  if (LIVE.mode !== "real") { // première bascule : on retire les données fictives
    MATCHES.length = 0;
    Object.keys(STANDINGS).forEach((k) => delete STANDINGS[k]);
    Object.keys(TEAMS).forEach((k) => { if (!/^(fd|nb|af)\d/.test(k)) delete TEAMS[k]; }); // équipes fictives
  }
  real.forEach((m) => { // on garde les détails déjà chargés (matchs terminés) d'un rafraîchissement à l'autre
    const o = MATCHES.find((x) => x.id === m.id);
    if (o && !m.afId && o.afId) { m.afId = o.afId; m.afHome = o.afHome; m.events = o.events; m.liveOk = o.liveOk; m.stats = o.stats; }
    if (o && o.detailTried && !m.liveOk) { m.detailTried = true; m.detailWhy = o.detailWhy; }
  });
  MATCHES.length = 0;
  MATCHES.push(...real);
  LIVE.mode = "real";
  return true;
}

async function loadStandings(label) {
  const code = Object.keys(COMPS).find((c) => COMPS[c] === label);
  if (!code) return false;
  const d = await getJSON(`/api/football?type=standings&comp=${code}`);
  STANDINGS[label] = (d.rows || []).map((r) => [regTeam("fd", r.team), r.j, r.v, r.n, r.d, r.pts]);
  return true;
}

async function loadAnnouncements() {
  try {
    const a = await getJSON("announcements.json?" + Date.now(), 5000);
    return { ticker: a.ticker || [], news: a.news || [], videos: a.videos || [] };
  } catch { return { ticker: [], news: [], videos: [] }; }
}

async function loadFeed() {
  try {
    const d = await getJSON("/api/news", 8000);
    return (Array.isArray(d.items) ? d.items : []).filter((i) => i && i.title && /^https?:\/\//i.test(i.url || ""));
  }
  catch { return []; }
}
