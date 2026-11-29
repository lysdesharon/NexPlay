/* NexPlay — direct football via API-Football (api-sports.io) : minute, scores, évènements, stats.
   Clé côté serveur : variable d'environnement API_FOOTBALL_KEY sur Netlify.
   Offre gratuite = 100 appels/jour : un seul appel est partagé entre tous les visiteurs (cache). */
const BASE = "https://v3.football.api-sports.io";
// Ligue 1, Premier League, LaLiga, Serie A, Bundesliga, C1, C3, C4, Pays-Bas, Portugal, D2 anglaise, Brésil,
// Coupe du monde, Euro, Ligue des nations, CAN, amicaux, C1 africaine, éliminatoires Afrique et Europe
const DEFAULT_LEAGUES = "61-39-140-135-78-2-3-848-88-94-40-71-1-4-5-6-10-12-29-32";
// lues à chaque appel (et non au chargement) pour fonctionner aussi sur Cloudflare
const leagues = () => process.env.FOOTBALL_LEAGUES || DEFAULT_LEAGUES;
const ttl = () => Math.max(10, Number(process.env.LIVE_TTL_SECONDS) || 120);
const cache = new Map();
let remaining = null;

const json = (code, body, maxAge = 0) => ({
  statusCode: code,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
    ...(maxAge ? { "Netlify-CDN-Cache-Control": `public, max-age=${maxAge}, stale-while-revalidate=${maxAge}` } : {})
  },
  body: JSON.stringify(body)
});

async function get(path, ttl) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.t < ttl * 1000) return hit.v;
  if (remaining !== null && remaining <= 3 && hit) return hit.v; // quota presque épuisé : dernières données
  const r = await fetch(BASE + path, { headers: { "x-apisports-key": process.env.API_FOOTBALL_KEY } });
  const rem = r.headers.get("x-ratelimit-requests-remaining");
  if (rem !== null) remaining = Number(rem);
  if (!r.ok) throw new Error("HTTP " + r.status);
  const v = await r.json();
  const errs = v.errors && (Array.isArray(v.errors) ? v.errors : Object.values(v.errors));
  if (errs && errs.length) { if (hit) return hit.v; throw new Error(errs.map(String).join(" | ")); }
  cache.set(path, { t: Date.now(), v });
  return v;
}

const tm = (t) => ({ id: t.id, name: t.name, logo: t.logo || "" });

const fx = (f) => ({
  id: f.fixture.id, utc: f.fixture.date, status: f.fixture.status.short,
  elapsed: f.fixture.status.elapsed, extra: f.fixture.status.extra || 0,
  league: f.league && f.league.name, leagueId: f.league && f.league.id,
  h: tm(f.teams.home), a: tm(f.teams.away), hs: f.goals.home, as: f.goals.away,
  events: (f.events || []).map((e) => ({
    min: e.time && e.time.elapsed, extra: (e.time && e.time.extra) || 0,
    side: e.team && f.teams.home && e.team.id === f.teams.home.id ? "home" : "away",
    type: e.type, detail: e.detail, player: e.player && e.player.name, assist: e.assist && e.assist.name,
    pid: e.player && e.player.id, aid: e.assist && e.assist.id
  }))
});

exports.handler = async (event) => {
  const LEAGUES = leagues(), TTL = ttl();
  if (!process.env.API_FOOTBALL_KEY) return json(503, { error: "no_key" });
  const q = event.queryStringParameters || {};
  try {
    if (q.type === "stats") {
      if (!/^\d{1,12}$/.test(q.id || "")) return json(400, { error: "bad_id" });
      const d = await get(`/fixtures/statistics?fixture=${q.id}`, TTL);
      const teams = (d.response || []).map((t) => ({ team: t.team && t.team.id, stats: (t.statistics || []).map((s) => ({ type: s.type, value: s.value })) }));
      return json(200, { teams, remaining }, TTL);
    }
    if (q.type === "day") { // matchs terminés d'un jour (liste, mise en cache 1 h pour tous les visiteurs)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date || "")) return json(400, { error: "bad_date" });
      const ids = new Set(LEAGUES.split("-").map(Number));
      const d = await get(`/fixtures?date=${q.date}`, 3600);
      const live = (d.response || []).filter((f) => f.league && ids.has(f.league.id)).map(fx);
      return json(200, { live, remaining }, 600);
    }
    if (q.type === "fixture") { // évènements d'un match terminé (même famille d'appels que les stats), cache 6 h
      if (!/^\d{1,12}$/.test(q.id || "")) return json(400, { error: "bad_id" });
      const home = Number(q.home) || 0;
      const d = await get(`/fixtures/events?fixture=${q.id}`, 21600);
      const events = (d.response || []).map((e) => ({
        min: e.time && e.time.elapsed, extra: (e.time && e.time.extra) || 0,
        side: e.team && e.team.id === home ? "home" : "away",
        type: e.type, detail: e.detail, player: e.player && e.player.name, assist: e.assist && e.assist.name,
        pid: e.player && e.player.id, aid: e.assist && e.assist.id
      }));
      return json(200, { events, remaining }, 600);
    }
    const d = await get(`/fixtures?live=${LEAGUES}`, TTL);
    const live = (d.response || []).map(fx);
    return json(200, { live, remaining }, TTL);
  } catch (e) {
    return json(502, { error: "upstream", detail: String(e.message || e).slice(0, 200) });
  }
};
