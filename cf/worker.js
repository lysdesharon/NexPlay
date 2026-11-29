/* NexPlay — Worker Cloudflare : sert /api/* avec les fonctions, tout le reste = fichiers statiques. */
import * as football from "../netlify/functions/football.js";
import * as live from "../netlify/functions/live.js";
import * as nba from "../netlify/functions/nba.js";
import * as news from "../netlify/functions/news.js";
import { run } from "./adapt.js";

const ROUTES = { football, live, nba, news };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/([a-z]+)\/?$/);
    if (m && ROUTES[m[1]]) {
      try { return await run(ROUTES[m[1]], { request, env }); }
      catch (e) { return new Response(JSON.stringify({ error: "worker", detail: String(e.message || e).slice(0, 200) }), { status: 500, headers: { "Content-Type": "application/json" } }); }
    }
    if (m) return new Response('{"error":"not_found"}', { status: 404, headers: { "Content-Type": "application/json" } });
    return env.ASSETS.fetch(request);
  }
};
