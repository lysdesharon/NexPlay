/* NexPlay — proxy football-data.org (offre gratuite : 10 appels/minute, scores différés).
   Le jeton reste côté serveur : variable d'environnement FOOTBALL_DATA_TOKEN sur Netlify. */
const BASE = "https://api.football-data.org/v4";
const CODES = ["PL", "FL1", "PD", "SA", "BL1", "CL", "DED", "PPL", "ELC", "BSA", "WC", "EC"];
const cache = new Map();

async function get(path, ttlSec) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.t < ttlSec * 1000) return hit.v;
  try {
    const r = await fetch(BASE + path, { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_TOKEN } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const v = await r.json();
    cache.set(path, { t: Date.now(), v });
    return v;
  } catch (e) {
    if (hit) return hit.v; // en cas d'erreur ou de limite atteinte : dernières données connues
    throw e;
  }
}
const team = (t) => ({ id: t.id, name: t.shortName || t.name, tla: t.tla || (t.name || "").slice(0, 3).toUpperCase(), crest: t.crest || "" });
const json = (code, body, maxAge = 0) => ({
  statusCode: code,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (!process.env.FOOTBALL_DATA_TOKEN) return json(503, { error: "no_key" });
  const q = event.queryStringParameters || {};
  try {
    if (q.type === "standings") {
      if (!CODES.includes(q.comp)) return json(400, { error: "bad_comp" });
      const d = await get(`/competitions/${q.comp}/standings`, 3600);
      const tbl = (d.standings || []).find((s) => s.type === "TOTAL") || (d.standings || [])[0];
      const rows = ((tbl && tbl.table) || []).map((r) => ({ pos: r.position, team: team(r.team), j: r.playedGames, v: r.won, n: r.draw, d: r.lost, pts: r.points }));
      return json(200, { comp: q.comp, rows }, 300);
    }
    const ok = /^\d{4}-\d{2}-\d{2}$/;
    if (!ok.test(q.from || "") || !ok.test(q.to || "")) return json(400, { error: "bad_dates" });
    const d = await get(`/matches?dateFrom=${q.from}&dateTo=${q.to}`, 60);
    const matches = (d.matches || []).map((m) => ({
      id: m.id, code: m.competition && m.competition.code, comp: m.competition && m.competition.name,
      utc: m.utcDate, status: m.status, h: team(m.homeTeam), a: team(m.awayTeam),
      hs: m.score && m.score.fullTime ? m.score.fullTime.home : null,
      as: m.score && m.score.fullTime ? m.score.fullTime.away : null
    }));
    return json(200, { matches }, 30);
  } catch (e) {
    return json(502, { error: "upstream", detail: String(e.message || e) });
  }
};
