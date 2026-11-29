/* NexPlay — flux d'actualités (RSS/Atom) : titres + liens vers la source, jamais le texte complet.
   Variable Netlify NEWS_FEEDS : "Nom|https://adresse-du-flux, Nom2|https://autre-flux"
   Choisis uniquement des flux dont les conditions autorisent cet usage. Sans variable : désactivé. */
const getFeeds = () => (process.env.NEWS_FEEDS || "").split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
  const i = s.indexOf("|");
  return i > 0 ? { name: s.slice(0, i).trim(), url: s.slice(i + 1).trim() } : { name: "", url: s };
}).filter((f) => /^https:\/\//.test(f.url)).slice(0, 6);

const TTL = 600;
let cache = { t: 0, items: [] };
const json = (code, body, maxAge = 0) => ({
  statusCode: code,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  body: JSON.stringify(body)
});
const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, "")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();
const tag = (x, name) => { const m = x.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i")); return m ? decode(m[1]) : ""; };

function parse(xml, feed) {
  const host = (() => { try { return new URL(feed.url).hostname.replace(/^www\./, ""); } catch { return ""; } })();
  return [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].slice(0, 8).map((m) => {
    const x = m[0];
    let link = tag(x, "link");
    if (!link) { const h = x.match(/<link[^>]*href=["']([^"']+)["']/i); link = h ? h[1] : ""; }
    const date = tag(x, "pubDate") || tag(x, "published") || tag(x, "updated");
    const t = date ? new Date(date) : null;
    return { title: tag(x, "title"), url: link, source: feed.name || host, date: t && !isNaN(t) ? t.toISOString() : "" };
  }).filter((i) => i.title && /^https?:\/\//.test(i.url));
}

async function pull(feed) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(feed.url, { signal: ctl.signal, headers: { "User-Agent": "NexPlay/1.0 (+headline reader)" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return parse(await r.text(), feed);
  } finally { clearTimeout(timer); }
}

exports.handler = async () => {
  const FEEDS = getFeeds();
  if (!FEEDS.length) return json(503, { error: "no_feeds" });
  if (Date.now() - cache.t < TTL * 1000 && cache.items.length) return json(200, { items: cache.items }, TTL);
  const res = await Promise.allSettled(FEEDS.map(pull));
  const items = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 20);
  if (!items.length) return cache.items.length ? json(200, { items: cache.items }, 60) : json(502, { error: "upstream" });
  cache = { t: Date.now(), items };
  return json(200, { items }, TTL);
};
