/* Adaptateur Cloudflare Pages : réutilise les fonctions Netlify (netlify/functions/*.js) telles quelles.
   Les variables d'environnement Cloudflare sont recopiées dans process.env avant chaque appel. */
export async function run(mod, ctx) {
  const g = globalThis;
  g.process = g.process || { env: {} };
  g.process.env = g.process.env || {};
  for (const [k, v] of Object.entries(ctx.env || {})) if (typeof v === "string") g.process.env[k] = v;
  const handler = mod.handler || (mod.default && mod.default.handler);
  const url = new URL(ctx.request.url);
  const res = await handler({ queryStringParameters: Object.fromEntries(url.searchParams) });
  return new Response(res.body, { status: res.statusCode, headers: res.headers });
}
