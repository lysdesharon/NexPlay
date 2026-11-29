/* NexPlay — logique de l'application (vanilla JS, PWA) */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("nexplay." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("nexplay." + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
  };

  const state = {
    tab: store.get("tab", "home") === "videos" ? "news" : store.get("tab", "home"),
    nf: "all",
    sport: store.get("sport", "all"),
    day: 0,
    comp: store.get("comp", "Ligue 1"),
    favs: new Set(store.get("favs", [])),
    q: "",
    heroIdx: 0
  };

  /* ---------- utilitaires ---------- */
  const team = (k) => TEAMS[k];
  const badge = (k, cls = "") => {
    const t = team(k);
    const img = t.crest ? `<img src="${esc(t.crest)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    return `<div class="badge ${cls}${t.crest ? " crest" : ""}" style="background:${t.color}"><span>${esc(t.short.slice(0, 3))}</span>${img}</div>`;
  };
  const dayDate = (d) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d); return x; };
  const dayLabel = (d) => d === 0 ? "Aujourd'hui" : d === 1 ? "Demain" : d === -1 ? "Hier"
    : dayDate(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const isLive = (m) => m.status === "live";
  const hasScore = (m) => m.status !== "ns";
  const statusTxt = (m) => isLive(m)
    ? `<span class="live-pill">${typeof m.minute === "number" ? m.minute + "'" : esc(m.minute)}</span>`
    : m.status === "ft" ? `<span class="ft">Terminé</span>` : `<span>${esc(m.t)}</span>`;
  const vid = (v, big) => `
    <div class="vcard" data-video="${v.id}">
      <div class="vthumb" style="background-color:${v.c[0]};${bg(v.sp, v.pn, 600, 0.1, 0.65)}">
        <span class="tag">${esc(v.tag)}</span><span class="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span><span class="dur">${esc(v.dur)}</span>
      </div>
      <h3>${esc(v.title)}</h3><p>${esc(v.sub)}</p>
    </div>`;

  const bg = (sport, n, w = 800, top = 0.35, bot = 0.9) =>
    `background-image:linear-gradient(180deg,rgba(6,17,31,${top}),rgba(6,17,31,${bot})),url('${photoUrl(photoFor(sport, n), w)}');background-size:cover;background-position:center`;
  const sortM = (a, b) => (isLive(b) - isLive(a)) || a.t.localeCompare(b.t);
  const byDay = (d) => MATCHES.filter((m) => m.d === d && (state.sport === "all" || m.sport === state.sport)).sort(sortM);
  const matchById = (id) => MATCHES.find((m) => String(m.id) === String(id));

  /* ---------- cartes ---------- */
  function mcard(m) {
    const h = team(m.home), a = team(m.away);
    const lead = hasScore(m) ? (m.hs > m.as ? "h" : m.as > m.hs ? "a" : "") : "";
    return `<div class="mcard" data-match="${m.id}">
      <div class="ph" style="${bg(m.sport, m.id, 500, 0.15, 0.85)}"><div class="top"><span>${esc(m.comp)}</span>${statusTxt(m)}</div></div>
      <div class="mrow">${badge(m.home, "sm")}<span class="n">${esc(h.name)}</span><span class="s ${lead === "h" ? "w" : ""}" data-k="${m.id}:hs">${hasScore(m) ? m.hs : ""}</span></div>
      <div class="mrow">${badge(m.away, "sm")}<span class="n">${esc(a.name)}</span><span class="s ${lead === "a" ? "w" : ""}" data-k="${m.id}:as">${hasScore(m) ? m.as : ""}</span></div>
    </div>`;
  }
  function mli(m) {
    const h = team(m.home), a = team(m.away);
    const lead = hasScore(m) ? (m.hs > m.as ? "h" : m.as > m.hs ? "a" : "") : "";
    return `<div class="mli" data-match="${m.id}">
      <div class="st">${statusTxt(m)}</div>
      <div class="tm"><div>${badge(m.home, "sm")}<span class="n">${esc(h.name)}</span></div><div>${badge(m.away, "sm")}<span class="n">${esc(a.name)}</span></div></div>
      <div class="sc"><b class="${lead === "h" ? "w" : ""}" data-k="${m.id}:hs">${hasScore(m) ? m.hs : "–"}</b><b class="${lead === "a" ? "w" : ""}" data-k="${m.id}:as">${hasScore(m) ? m.as : "–"}</b></div>
    </div>`;
  }
  function grouped(list) {
    if (!list.length) return `<div class="empty"><b>Aucun match</b>Rien au programme pour ce filtre.</div>`;
    const g = {};
    list.forEach((m) => (g[m.comp] ||= []).push(m));
    return Object.entries(g).map(([c, ms]) => `<div class="group"><div class="group-h"><i></i>${esc(c)}</div>${ms.map(mli).join("")}</div>`).join("");
  }
  const sportChips = () => `<div class="chips" data-chips="sport">
    ${[["all", "Tout"], ["football", "⚽ Football"], ["nba", "🏀 NBA"]].map(([k, l]) => `<button class="chip ${state.sport === k ? "on" : ""}" data-sport="${k}">${l}</button>`).join("")}</div>`;

  /* ---------- vues ---------- */
  function heroList() {
    const live = MATCHES.filter(isLive);
    if (live.length) return live;
    const today = MATCHES.filter((m) => m.d === 0);
    if (today.length) return today.slice(0, 3);
    return MATCHES.slice().sort((x, y) => Math.abs(x.d) - Math.abs(y.d)).slice(0, 3);
  }
  function heroHtml() {
    const hero = heroList();
    if (!hero.length) return "";
    const h = hero[state.heroIdx % hero.length];
    const ht = team(h.home), at = team(h.away);
    return `<div class="hero" data-match="${h.id}" style="${bg(h.sport, h.id + state.heroIdx, 900, 0.25, 0.9)}">
        <div class="meta">${isLive(h) ? '<span class="live-pill">EN DIRECT</span>' : ""}<span>${esc(h.comp)}</span></div>
        <div class="teams">
          <div>${badge(h.home, "lg")}<div class="tn">${esc(ht.name)}</div></div>
          <div class="score"><span data-k="${h.id}:hs">${hasScore(h) ? h.hs : "–"}</span> : <span data-k="${h.id}:as">${hasScore(h) ? h.as : "–"}</span></div>
          <div>${badge(h.away, "lg")}<div class="tn">${esc(at.name)}</div></div>
        </div>
        <div class="meta" style="justify-content:center">${isLive(h) ? `<span data-k="${h.id}:min">${typeof h.minute === "number" ? h.minute + "'" : esc(h.minute)}</span>` : esc(h.t)}</div>
        <div class="cta"><span class="btn">Voir le match</span></div>
      </div>
      <div class="dots">${hero.map((_, i) => `<i class="${i === state.heroIdx % hero.length ? "on" : ""}"></i>`).join("")}</div>`;
  }

  /* ---------- actualités & transferts ---------- */
  const safeUrl = (u) => (/^https:\/\//i.test(u || "") ? u : "");
  function relTime(iso) {
    if (!iso) return "";
    const t = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + "T12:00:00" : iso);
    if (isNaN(t)) return "";
    const min = Math.round((Date.now() - t) / 60000);
    if (min < 1) return "à l'instant";
    if (min < 60) return `il y a ${min} min`;
    if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
    if (min < 2880) return "hier";
    return t.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  }
  function clubBadge(name) {
    const ks = Object.keys(TEAMS).filter((x) => sameTeamName(TEAMS[x].name, name));
    const k = ks.find((x) => TEAMS[x].crest) || ks[0];
    if (k) return badge(k, "sm");
    const ini = String(name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
    return `<div class="badge sm" style="background:${hashColor(name || "?")}"><span>${esc(ini)}</span></div>`;
  }
  const sameTeamName = (x, y) => typeof sameTeam === "function" && sameTeam(x, y);
  const statusPill = (s) => {
    const v = String(s || "").toLowerCase();
    if (!v) return "";
    const cls = v.startsWith("off") ? "ok" : v.startsWith("rum") ? "warn" : "";
    return `<span class="pill ${cls}">${esc(v.toUpperCase())}</span>`;
  };
  const transferCard = (n) => `
    <div class="tcard" data-news="${esc(n.id)}">
      <div class="tc-top">${statusPill(n.status)}<span>${esc(relTime(n.date))}</span></div>
      <div class="tc-name">${esc(n.player || n.title)}</div>
      <div class="tc-move">
        <div class="tc-club">${clubBadge(n.from)}<span>${esc(n.from || "—")}</span></div>
        <div class="tc-arrow">→</div>
        <div class="tc-club">${clubBadge(n.to)}<span>${esc(n.to || "—")}</span></div>
      </div>
      <div class="tc-fee">${esc(n.fee || "Montant non communiqué")}</div>
    </div>`;
  const newsCard = (n) => `
    <div class="news" data-news="${esc(n.id)}">
      <div class="img" style="${n.image ? `background-image:linear-gradient(180deg,rgba(6,17,31,.05),rgba(6,17,31,.5)),url('${esc(n.image)}');background-size:cover;background-position:center` : bg(n.sp, n.pn, 300, 0.05, 0.5)}"><span>${n.e}</span></div>
      <div><h3>${esc(n.title)}</h3><p>${esc(n.sub || "")}${n.sub && n.date ? " · " : ""}${esc(relTime(n.date))}</p></div>
    </div>`;
  const feedItem = (f) => `<a class="feed" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer"><div><h3>${esc(f.title)}</h3><p>${esc(f.source)}${f.date ? " · " + esc(relTime(f.date)) : ""}</p></div><span>↗</span></a>`;
  const transfers = () => NEWS.filter((n) => n.type === "transfer");
  const articles = () => NEWS.filter((n) => n.type !== "transfer");
  function openNews(id) {
    const n = NEWS.find((x) => x.id === id); if (!n) return;
    const url = safeUrl(n.url);
    const paras = String(n.text || n.sub || "").split(/\n+/).filter(Boolean).map((t) => `<p style="margin:10px 0;color:#c9d8e8;line-height:1.55">${esc(t)}</p>`).join("");
    $("#sheetBody").innerHTML = `<div style="padding-top:18px">
      ${n.type === "transfer" ? `<div style="margin-bottom:12px">${transferCard(n).replace('data-news="' + esc(n.id) + '"', "")}</div>` : `<div class="news-hero" style="${n.image ? `background-image:linear-gradient(180deg,rgba(6,17,31,.1),rgba(6,17,31,.85)),url('${esc(n.image)}')` : bg(n.sp, n.pn, 800, 0.1, 0.85)}"></div>`}
      <h2 style="font-size:19px;padding-right:34px;line-height:1.3">${esc(n.title)}</h2>
      <p style="color:var(--mut);font-size:12.5px;margin-top:6px">${esc(n.source || "")}${n.source && n.date ? " · " : ""}${esc(relTime(n.date))}</p>
      ${paras}
      ${url ? `<p style="margin-top:14px"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Lire la source ↗</a></p>` : ""}
    </div>`;
    $("#sheet").hidden = false; delete $("#sheet").dataset.open; document.body.style.overflow = "hidden";
  }

  const modeBanner = () => LIVE.mode === "real"
    ? `<span class="demo ok">● Données réelles — football${LIVE.nba ? " + NBA" : ""}${LIVE.live ? " · direct (minute et évènements)" : " · scores différés"}</span>${LIVE.liveTried && !LIVE.live ? `<span class="demo">Direct indisponible : ${esc(LIVE.why.live || "…")}</span>` : ""}`
    : `<span class="demo">● Mode démo — données fictives · football : ${esc(LIVE.why.football || "…")} · NBA : ${esc(LIVE.why.nba || "…")}</span>`;
  const pickerKeys = () => {
    const s = new Set(); MATCHES.forEach((m) => { s.add(m.home); s.add(m.away); });
    state.favs.forEach((k) => s.add(k));
    return [...s].filter((k) => TEAMS[k]).sort((x, y) => TEAMS[x].name.localeCompare(TEAMS[y].name, "fr"));
  };
  const pending = new Set();
  function ensureStand(label) {
    if (LIVE.mode !== "real" || STANDINGS[label] || pending.has(label)) return;
    pending.add(label);
    loadStandings(label).catch(() => { STANDINGS[label] = []; }).finally(() => { pending.delete(label); if (state.tab === "standings" && !state.q) render(true); });
  }

  const views = {
    home() {
      const live = MATCHES.filter(isLive);
      const upcoming = MATCHES.filter((m) => m.status === "ns" && m.d <= 1).sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
      const results = MATCHES.filter((m) => m.status === "ft").slice(0, 6);
      return `${modeBanner()}<div id="heroBox">${heroHtml()}</div>
      ${live.length ? `<div class="sec"><div class="sec-h"><h2>En direct</h2><button data-go="scores">Tout voir</button></div><div class="row">${live.map(mcard).join("")}</div></div>` : ""}
      <div class="sec"><div class="sec-h"><h2>À venir</h2><button data-go="scores">Calendrier</button></div><div class="row">${upcoming.map(mcard).join("")}</div></div>
      ${VIDEOS.length ? `<div class="sec"><div class="sec-h"><h2>Résumés &amp; vidéos</h2><button data-go="videos">Tout voir</button></div><div class="row">${VIDEOS.map((v) => vid(v)).join("")}</div></div>` : ""}
      <div class="sec"><div class="sec-h"><h2>Derniers résultats</h2></div><div class="row">${results.map(mcard).join("")}</div></div>
      ${transfers().length ? `<div class="sec"><div class="sec-h"><h2>Transferts</h2><button data-nf="transfer" data-go="news">Tout voir</button></div><div class="row">${transfers().slice(0, 6).map(transferCard).join("")}</div></div>` : ""}
      ${articles().length ? `<div class="sec"><div class="sec-h"><h2>Actualités</h2><button data-nf="news" data-go="news">Tout voir</button></div><div class="pad">${articles().slice(0, 4).map(newsCard).join("")}</div></div>` : ""}
      <p class="note">${LIVE.mode === "real" ? "Football : football-data.org" + (LIVE.live ? " et API-Football (direct)" : " (scores différés)") + " · " + (LIVE.nba ? "NBA : balldontlie · " : "") : ""}NexPlay ${APP_VERSION} — Every Game. Every Moment.<br>Photos : Unsplash — ${[...new Set([...PHOTOS.football, ...PHOTOS.nba].map((p) => p[1]))].join(", ")}</p>`;
    },

    scores() {
      const days = [-2, -1, 0, 1, 2, 3, 4];
      return `${sportChips()}
      <div class="dates">${days.map((d) => { const x = dayDate(d); return `<button class="dpill ${state.day === d ? "on" : ""}" data-day="${d}"><small>${x.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</small><b>${x.getDate()}</b></button>`; }).join("")}</div>
      <div class="pad" style="color:var(--mut);font-size:12.5px;font-weight:600;text-transform:capitalize">${esc(dayLabel(state.day))}</div>
      ${grouped(byDay(state.day))}`;
    },

    news() {
      const chips = [["all", "Tout"], ["transfer", "Transferts"], ["news", "Actus"], ["videos", "Vidéos"]];
      const head = `<div class="chips" style="margin-top:6px">${chips.map(([k, l]) => `<button class="chip ${state.nf === k ? "on" : ""}" data-nf="${k}">${l}</button>`).join("")}</div>`;
      if (state.nf === "videos") return head + views.videos();
      let body = "";
      if (state.nf !== "news" && transfers().length) body += `<div class="sec"><div class="sec-h"><h2>Transferts</h2></div><div class="pad tgrid">${transfers().map(transferCard).join("")}</div></div>`;
      if (state.nf !== "transfer" && articles().length) body += `<div class="sec"><div class="sec-h"><h2>Actualités</h2></div><div class="pad">${articles().map(newsCard).join("")}</div></div>`;
      if (state.nf !== "transfer" && FEED.length) body += `<div class="sec"><div class="sec-h"><h2>À lire ailleurs</h2></div><div class="pad">${FEED.map(feedItem).join("")}<p class="note" style="padding:6px 0 0">Titres et liens vers les sites d'origine.</p></div></div>`;
      if (!body) body = `<div class="empty"><b>Aucune actualité pour l'instant</b>Les transferts et les nouvelles apparaîtront ici.</div>`;
      return head + body;
    },

    videos() {
      if (!VIDEOS.length) return `<div class="empty"><b>Les vidéos arrivent bientôt</b>Les résumés officiels apparaîtront ici.</div>`;
      return `<div class="sec" style="margin-top:8px"><div class="sec-h"><h2>Vidéos</h2></div><div class="vgrid">${VIDEOS.map((v) => vid(v)).join("")}</div></div>
      <p class="note">Les vidéos proviendront des chaînes officielles des ligues et des clubs (lecture intégrée autorisée).</p>`;
    },

    standings() {
      const comps = LIVE.mode === "real" ? STAND_CODES.map((c) => COMPS[c]) : Object.keys(STANDINGS);
      if (!comps.includes(state.comp)) state.comp = comps[0];
      const rows = STANDINGS[state.comp];
      const nba = state.comp === "NBA";
      const chipsHtml = `<div class="chips" style="margin-top:6px">${comps.map((c) => `<button class="chip ${state.comp === c ? "on" : ""}" data-comp="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
      if (!rows) { ensureStand(state.comp); return chipsHtml + `<div class="skeleton"></div><div class="skeleton"></div>`; }
      if (!rows.length) return chipsHtml + `<div class="empty"><b>Classement indisponible</b>Réessaie dans une minute.</div>`;
      const head = nba
        ? `<div class="trow h nba"><span>#</span><span>Équipe</span><span>V</span><span>D</span><span>%</span><span></span></div>`
        : `<div class="trow h"><span>#</span><span>Équipe</span><span>J</span><span>V</span><span>N</span><span>D</span><span>Pts</span></div>`;
      const body = rows.map((r, i) => {
        const pos = `<span class="pos ${!nba && i === 0 ? "q1" : !nba && i === 1 ? "q2" : ""}">${i + 1}</span>`;
        const t = `<span class="t">${badge(r[0], "sm")}<span>${esc(team(r[0]).name)}</span></span>`;
        if (nba) { const pct = ((r[2] / (r[2] + r[3])) * 100).toFixed(0); return `<div class="trow nba">${pos}${t}<span>${r[2]}</span><span>${r[3]}</span><span>${pct}%</span><span></span></div>`; }
        const [, j, v, n, d, p] = r;
        return `<div class="trow">${pos}${t}<span>${j}</span><span>${v}</span><span>${n}</span><span>${d}</span><span class="p">${p}</span></div>`;
      }).join("");
      return `${chipsHtml}
      <div class="table">${head}${body}</div>
      <p class="note">${LIVE.mode === "real" ? "Classements : football-data.org." : "Classements de démonstration."}</p>`;
    },

    favs() {
      const ids = [...state.favs];
      const list = MATCHES.filter((m) => state.favs.has(m.home) || state.favs.has(m.away)).sort((a, b) => a.d - b.d || sortM(a, b));
      const picker = `<div class="sec"><div class="sec-h"><h2>${ids.length ? "Mes équipes" : "Choisis tes équipes"}</h2></div>
        <div class="chips" style="flex-wrap:wrap;overflow:visible">${pickerKeys().map((k) => `<button class="chip ${state.favs.has(k) ? "on" : ""}" data-fav="${k}">${esc(TEAMS[k].name)}</button>`).join("")}</div></div>`;
      const body = ids.length ? (list.length ? `<div class="sec"><div class="sec-h"><h2>Leurs matchs</h2></div>${grouped(list)}</div>` : `<div class="empty"><b>Pas de match prévu</b>Tes équipes ne jouent pas dans la période affichée.</div>`) : "";
      return picker + body;
    },

    search() {
      const q = state.q.trim().toLowerCase();
      const list = MATCHES.filter((m) => [team(m.home).name, team(m.away).name, m.comp].join(" ").toLowerCase().includes(q)).sort((a, b) => a.d - b.d);
      return `<div class="sec" style="margin-top:6px"><div class="sec-h"><h2>Résultats pour « ${esc(state.q)} »</h2></div></div>${grouped(list)}`;
    }
  };

  /* ---------- rendu ---------- */
  const view = $("#view");
  function render(keepScroll) {
    const y = window.scrollY;
    const name = state.q.trim() ? "search" : state.tab;
    view.innerHTML = views[name]();
    $$(".tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.tab === state.tab));
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }
  function go(tab) { state.tab = tab; state.q = ""; $("#searchInput").value = ""; store.set("tab", tab); render(); }

  /* ---------- évènements du match (deux colonnes) ---------- */
  const PHOTO = (id) => `https://media.api-sports.io/football/players/${encodeURIComponent(id)}.png`;
  function normEv(e) { // anciens évènements de démo : tableaux [minute, côté, icône, nom]
    return Array.isArray(e) ? { min: e[0], extra: 0, side: e[1], icon: e[2], kind: e[2] === "⚽" ? "goal" : e[2] === "🟨" || e[2] === "🟥" ? "card" : "other", player: e[3], assist: "", pid: 0, note: "" } : e;
  }
  function avatar(e) {
    const ini = String(e.player || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    const img = e.pid ? `<img src="${PHOTO(e.pid)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    return `<div class="pav"><span>${esc(ini)}</span>${img}</div>`;
  }
  function evCard(e) {
    const min = `${e.min}${e.extra ? "+" + e.extra : ""}'`;
    const note = e.kind === "sub" && e.assist ? "↔ " + e.assist : e.note;
    return `<div class="evcard">${avatar(e)}<div class="evt"><b>${esc(e.player)}</b><small class="mn">${e.icon} ${min}</small>${note ? `<small>${esc(note)}</small>` : ""}</div></div>`;
  }
  function evColumns(ev, m) {
    const col = (side, key) => {
      const list = ev.filter((e) => e.side === side);
      return `<div class="evcol"><div class="evh">${badge(key, "sm")}<b>${esc(team(key).name)}</b></div>${list.length ? list.map(evCard).join("") : '<div class="evnone">Rien à signaler</div>'}</div>`;
    };
    return `<div class="evcols">${col("home", m.home)}${col("away", m.away)}</div>`;
  }

  /* ---------- fiche match ---------- */
  function openMatch(id, tab = "sum") {
    const m = matchById(id); if (!m) return;
    const h = team(m.home), a = team(m.away);
    const ev = (m.events || []).map(normEv).sort((x, y) => (y.min + y.extra / 100) - (x.min + x.extra / 100));
    const sumHtml = m.sport === "nba"
      ? ((m.box || []).length ? `<div class="table" style="margin:0">${m.box.map((p) => `<div class="trow" style="grid-template-columns:1fr 40px 40px 40px"><span class="t"><span>${esc(p[0])} <small style="color:var(--mut)">${esc(p[1])}</small></span></span><span class="p">${p[2]} pts</span><span>${p[3]} reb</span><span>${p[4]} pd</span></div>`).join("")}</div>` : `<div class="empty">${m.real ? "Statistiques indisponibles avec l'offre gratuite." : "Statistiques disponibles pendant le match."}</div>`)
      : (ev.length ? evColumns(ev, m) : `<div class="empty">${m.status === "ns" ? "Le match n'a pas encore commencé." : m.real ? (m.liveOk ? "Aucun évènement pour l'instant." : m.detailTried ? "Détails indisponibles pour ce match." + (m.detailWhy ? `<br><small>${esc(m.detailWhy)}</small>` : "") : "Chargement des détails…") : "Aucun évènement marquant."}</div>`);
    const statsHtml = (m.stats || []).length ? m.stats.map((s) => {
      const tot = (s[1] + s[2]) || 1; const u = s[3] || "";
      return `<div class="stat"><div class="l"><span>${s[1]}${u}</span><span>${esc(s[0])}</span><span>${s[2]}${u}</span></div><div class="bar"><i style="flex:${s[1] / tot}"></i><i style="flex:${s[2] / tot}"></i></div></div>`;
    }).join("") : `<div class="empty">${m.real ? (m.afId ? "Statistiques en cours de chargement…" : "Statistiques indisponibles pour ce match.") : "Statistiques indisponibles avant le coup d'envoi."}</div>`;
    $("#sheetBody").innerHTML = `
      <div class="md-head" style="${bg(m.sport, m.id, 800, 0.3, 0.92)}"><div class="md-comp">${esc(m.comp)} · ${esc(dayLabel(m.d))}</div>
        <div class="md-score">
          <div>${badge(m.home, "lg")}<div class="tn">${esc(h.name)}</div></div>
          <div><div class="big"><span data-k="${m.id}:hs">${hasScore(m) ? m.hs : "–"}</span> : <span data-k="${m.id}:as">${hasScore(m) ? m.as : "–"}</span></div><div style="margin-top:4px">${isLive(m) ? `<span class="live-pill"><span data-k="${m.id}:min">${typeof m.minute === "number" ? m.minute + "'" : esc(m.minute)}</span></span>` : `<span class="ft">${m.status === "ft" ? "Terminé" : esc(m.t)}</span>`}</div></div>
          <div>${badge(m.away, "lg")}<div class="tn">${esc(a.name)}</div></div>
        </div></div>
      <div class="tabs2"><button class="${tab === "sum" ? "on" : ""}" data-mtab="sum" data-id="${m.id}">${m.sport === "nba" ? "Joueurs" : "Résumé"}</button><button class="${tab === "stats" ? "on" : ""}" data-mtab="stats" data-id="${m.id}">Stats</button></div>
      <div>${tab === "sum" ? sumHtml : statsHtml}</div>
      <div class="chips" style="padding:16px 0 0;flex-wrap:wrap">
        <button class="chip ${state.favs.has(m.home) ? "on" : ""}" data-fav="${m.home}" data-sheetfav="${m.id}">♥ Suivre ${esc(h.short)}</button>
        <button class="chip ${state.favs.has(m.away) ? "on" : ""}" data-fav="${m.away}" data-sheetfav="${m.id}">♥ Suivre ${esc(a.short)}</button>
      </div>`;
    $("#sheet").hidden = false; $("#sheet").dataset.open = m.id; document.body.style.overflow = "hidden";
    if (m.real && m.sport === "football" && m.status !== "ns" && !m.liveOk && !m.detailTried) {
      loadDetails(m).then(() => { if (!$("#sheet").hidden && String($("#sheet").dataset.open) === String(m.id)) openMatch(m.id, $(".tabs2 .on")?.dataset.mtab || "sum"); }).catch(() => {});
    }
    if (m.afId && !m.stats) {
      loadMatchStats(m).then((ok) => {
        if (ok && !$("#sheet").hidden && String($("#sheet").dataset.open) === String(m.id)) openMatch(m.id, $(".tabs2 .on")?.dataset.mtab || "sum");
      }).catch(() => {});
    }
  }
  function openVideo(id) {
    const v = VIDEOS.find((x) => x.id === id); if (!v) return;
    $("#sheetBody").innerHTML = `<div style="padding-top:18px"><h2 style="font-size:18px;padding-right:36px">${esc(v.title)}</h2>
      ${v.yt ? `<div class="vplayer"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?rel=0&playsinline=1" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
        : `<div class="vthumb" style="background-color:${v.c[0]};${bg(v.sp, v.pn, 800, 0.2, 0.75)};margin:14px 0"><span class="tag">${esc(v.tag)}</span><span style="font-weight:800;background:rgba(6,17,31,.65);padding:8px 14px;border-radius:12px">Bientôt disponible</span></div>`}
      <p style="color:var(--mut);font-size:13px">${esc(v.sub)}</p></div>`;
    $("#sheet").hidden = false; delete $("#sheet").dataset.open; document.body.style.overflow = "hidden";
  }
  function closeSheet() { $("#sheet").hidden = true; delete $("#sheet").dataset.open; $("#sheetBody").innerHTML = ""; document.body.style.overflow = ""; }

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 1800);
  }
  function toggleFav(k) {
    state.favs.has(k) ? state.favs.delete(k) : state.favs.add(k);
    store.set("favs", [...state.favs]);
    toast(state.favs.has(k) ? `♥ ${TEAMS[k].name} ajouté aux favoris` : `${TEAMS[k].name} retiré`);
  }

  /* ---------- événements ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-match],[data-video],[data-sport],[data-day],[data-comp],[data-fav],[data-go],[data-close],[data-mtab],[data-news],[data-nf]");
    if (!t) return;
    if (t.matches("[data-close]")) return closeSheet();
    if (t.dataset.mtab) return openMatch(t.dataset.id, t.dataset.mtab);
    if (t.dataset.fav) {
      toggleFav(t.dataset.fav);
      if (t.dataset.sheetfav) openMatch(t.dataset.sheetfav, $(".tabs2 .on")?.dataset.mtab || "sum"); else render(true);
      return;
    }
    if (t.dataset.news) return openNews(t.dataset.news);
    if (t.dataset.nf) { state.nf = t.dataset.nf; if (t.dataset.go) return go("news"); return render(true); }
    if (t.dataset.tab) return go(t.dataset.tab);
    if (t.dataset.go) { if (t.dataset.go === "videos") state.nf = "videos"; return go(t.dataset.go === "videos" ? "news" : t.dataset.go); }
    if (t.dataset.match) return openMatch(t.dataset.match);
    if (t.dataset.video) return openVideo(t.dataset.video);
    if (t.dataset.sport) { state.sport = t.dataset.sport; store.set("sport", state.sport); return render(true); }
    if (t.dataset.day) { state.day = Number(t.dataset.day); return render(true); }
    if (t.dataset.comp) { state.comp = t.dataset.comp; store.set("comp", state.comp); return render(true); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  $("#searchBtn").addEventListener("click", () => {
    const bar = $("#searchBar"); bar.hidden = !bar.hidden;
    if (!bar.hidden) $("#searchInput").focus(); else { state.q = ""; $("#searchInput").value = ""; render(); }
  });
  $("#searchInput").addEventListener("input", (e) => { state.q = e.target.value; render(); });

  /* ---------- direct ---------- */
  function updateDom() {
    $$("[data-k]").forEach((el) => {
      const [id, f] = el.dataset.k.split(":"); const m = matchById(id); if (!m) return;
      el.textContent = f === "min" ? (typeof m.minute === "number" ? m.minute + "'" : m.minute) : m[f];
    });
  }
  function tick() { // simulation : mode démo uniquement
    if (LIVE.mode !== "demo") return;
    MATCHES.filter(isLive).forEach((m) => {
      if (m.sport === "football") {
        m.minute = Math.min(90, m.minute + 1);
        if (Math.random() < 0.06) { Math.random() < 0.5 ? m.hs++ : m.as++; }
        if (m.minute >= 90) { m.status = "ft"; }
      } else {
        m.hs += Math.floor(Math.random() * 4); m.as += Math.floor(Math.random() * 4);
      }
    });
    updateDom(); buildTicker();
  }
  setInterval(tick, 12000);

  /* ---------- bandeau d'annonces ---------- */
  let announce = { ticker: [], news: [], videos: [] };
  function buildTicker() {
    const items = [...announce.ticker.map((t) => "📣 " + t)];
    MATCHES.filter(isLive).forEach((m) => items.push(`🔴 ${team(m.home).short} ${m.hs}-${m.as} ${team(m.away).short} · ${typeof m.minute === "number" ? m.minute + "'" : m.minute}`));
    const box = $("#ticker"), track = $("#tickerTrack");
    if (!items.length) { box.hidden = true; return; }
    const html = items.map((t) => `<span>${esc(t)}</span>`).join("");
    if (track.dataset.sig !== html) { track.innerHTML = html + html; track.dataset.sig = html; }
    box.hidden = false;
  }
  function applyAnnouncements() {
    if (LIVE.mode !== "real") return;
    NEWS.length = 0; VIDEOS.length = 0;
    announce.news.forEach((n, i) => NEWS.push({
      id: "a" + i, type: n.type === "transfer" ? "transfer" : "news", sp: n.sport === "nba" ? "nba" : "football", pn: i,
      e: n.emoji || (n.type === "transfer" ? "🔁" : "📰"), title: n.title || n.player || "", sub: n.sub || "", text: n.text || "",
      date: n.date || "", player: n.player || "", from: n.from || "", to: n.to || "", fee: n.fee || "", status: n.status || "",
      source: n.source || "", url: safeUrl(n.url), image: safeUrl(n.image)
    }));
    NEWS.sort((x, y) => String(y.date).localeCompare(String(x.date)));
    announce.videos.forEach((v, i) => VIDEOS.push({ id: "a" + i, sp: v.sport === "nba" ? "nba" : "football", pn: i, title: v.title || "", sub: v.sub || "", tag: v.tag || "VIDÉO", dur: v.dur || "", c: ["#0A2A5E", "#1677FF"], yt: v.yt || "" }));
  }

  /* ---------- chargement des vraies données ---------- */
  const sig = () => JSON.stringify(MATCHES.map((m) => [m.id, m.status, m.hs, m.as, m.minute, m.events ? m.events.length : 0, m.stats ? m.stats.length : 0])) + LIVE.mode + announce.ticker.join("|") + FEED.length + NEWS.length;
  let lastFeed = 0;
  async function refresh(first) {
    let before = sig();
    try { await loadLive(); } catch (e) { LIVE.why.football = "erreur : " + e.message; }
    if (first) { announce = await loadAnnouncements(); applyAnnouncements(); before = ""; }
    if (LIVE.mode === "real" && (first || Date.now() - lastFeed > 600000)) {
      lastFeed = Date.now();
      const f = await loadFeed();
      FEED.length = 0; FEED.push(...f);
    }
    buildTicker();
    const openId = $("#sheet").dataset.open;
    if (openId) { const om = matchById(openId); if (om && om.afId) { try { await loadMatchStats(om); } catch { /* stats facultatives */ } } }
    if (sig() !== before) {
      if ($("#sheet").hidden) render(!first);
      else { updateDom(); if (openId) openMatch(openId, $(".tabs2 .on")?.dataset.mtab || "sum"); }
    }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && LIVE.mode === "real") refresh(false); });
  setInterval(() => { if (!document.hidden && LIVE.mode === "real") refresh(false); }, 60000);
  setInterval(() => {
    const box = $("#heroBox");
    if (box && state.tab === "home" && !state.q && $("#sheet").hidden) { state.heroIdx++; box.innerHTML = heroHtml(); }
  }, 7000);

  /* ---------- PWA ---------- */
  let deferred;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("#installBtn").hidden = false; });
  $("#installBtn").addEventListener("click", async () => {
    if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $("#installBtn").hidden = true;
  });
  window.addEventListener("appinstalled", () => { $("#installBtn").hidden = true; toast("NexPlay est installée ✓"); });
  const net = () => ($("#offline").hidden = navigator.onLine);
  window.addEventListener("online", net); window.addEventListener("offline", net); net();
  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  view.innerHTML = `<div class="skeleton" style="height:210px"></div><div class="skeleton"></div><div class="skeleton"></div>`;
  refresh(true).catch(() => render());
})();
