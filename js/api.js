/* NexPlay — données réelles via les fonctions Netlify (clés API côté serveur).
   Si les fonctions ou les clés sont absentes, l'app reste en mode démo (data.js). */

const LIVE = { mode: "demo", football: false, nba: false, why: { football: "", nba: "" } };
const APP_VERSION = "v6";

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
    id: "fd" + m.id, real: true, sport: "football", comp: compLabel(m.code, m.comp),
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

async function loadLive() {
  const from = ymd(addDays(-2)), to = ymd(addDays(4));
  const [fb, nb] = await Promise.allSettled([
    getJSON(`/.netlify/functions/football?type=matches&from=${from}&to=${to}`),
    getJSON(`/.netlify/functions/nba?from=${from}&to=${to}`)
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
  if (real.length === 0 && (LIVE.football || LIVE.nba) && !LIVE.why.football && !LIVE.why.nba) LIVE.why.football = "aucun match sur la période";
  if (!LIVE.football && !LIVE.nba) return false;
  if (LIVE.mode !== "real") { // première bascule : on retire les données fictives
    MATCHES.length = 0;
    Object.keys(STANDINGS).forEach((k) => delete STANDINGS[k]);
  }
  MATCHES.length = 0;
  MATCHES.push(...real);
  LIVE.mode = "real";
  return true;
}

async function loadStandings(label) {
  const code = Object.keys(COMPS).find((c) => COMPS[c] === label);
  if (!code) return false;
  const d = await getJSON(`/.netlify/functions/football?type=standings&comp=${code}`);
  STANDINGS[label] = (d.rows || []).map((r) => [regTeam("fd", r.team), r.j, r.v, r.n, r.d, r.pts]);
  return true;
}

async function loadAnnouncements() {
  try {
    const a = await getJSON("announcements.json?" + Date.now(), 5000);
    return { ticker: a.ticker || [], news: a.news || [], videos: a.videos || [] };
  } catch { return { ticker: [], news: [], videos: [] }; }
}
