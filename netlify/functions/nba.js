/* NexPlay — proxy balldontlie (NBA, offre gratuite : 5 appels/minute, matchs seulement).
   La clé reste côté serveur : variable d'environnement BALLDONTLIE_KEY sur Netlify. */
const cache = new Map();
const json = (code, body, maxAge = 0) => ({
  statusCode: code,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  body: JSON.stringify(body)
});
const PERIOD = { "1st Qtr": "Q1", "2nd Qtr": "Q2", "3rd Qtr": "Q3", "4th Qtr": "Q4" };

exports.handler = async (event) => {
  if (!process.env.BALLDONTLIE_KEY) return json(503, { error: "no_key" });
  const q = event.queryStringParameters || {};
  const ok = /^\d{4}-\d{2}-\d{2}$/;
  if (!ok.test(q.from || "") || !ok.test(q.to || "")) return json(400, { error: "bad_dates" });
  const url = `https://api.balldontlie.io/v1/games?start_date=${q.from}&end_date=${q.to}&per_page=100`;
  const hit = cache.get(url);
  try {
    let d;
    if (hit && Date.now() - hit.t < 60000) d = hit.v;
    else {
      const r = await fetch(url, { headers: { Authorization: process.env.BALLDONTLIE_KEY } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      d = await r.json();
      cache.set(url, { t: Date.now(), v: d });
    }
    const tm = (t) => ({ id: t.id, name: t.name, abbr: t.abbreviation, city: t.city });
    const games = (d.data || []).map((g) => {
      const iso = /^\d{4}-\d{2}-\d{2}T/.test(g.status || "");
      const state = iso ? "ns" : g.status === "Final" ? "ft" : "live";
      const period = PERIOD[g.status] || g.status;
      return {
        id: g.id, utc: g.datetime || (iso ? g.status : g.date + "T12:00:00Z"), state,
        label: state === "live" ? (period + (g.time ? " " + String(g.time).trim() : "")).trim() : "",
        h: tm(g.home_team), a: tm(g.visitor_team), hs: g.home_team_score, as: g.visitor_team_score
      };
    });
    return json(200, { games }, 30);
  } catch (e) {
    if (hit) return json(200, { games: [] }, 0);
    return json(502, { error: "upstream", detail: String(e.message || e) });
  }
};
