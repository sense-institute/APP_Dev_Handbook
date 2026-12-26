/* APP Development Handbook — cover, chapters, figures, language toggle. No dependencies. */
(function () {
  const HB = window.HB;
  const SVGNS = "http://www.w3.org/2000/svg";
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- language & role ---------- */
  let LANG = "en", ROLE = "all";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    const saved = localStorage.getItem("hb-lang");
    if (q === "zh" || q === "en") LANG = q;
    else if (saved === "zh" || saved === "en") LANG = saved;
    const r = localStorage.getItem("hb-role");
    if (r && HB.UI.roles[r]) ROLE = r;
  } catch (e) { /* storage blocked */ }

  const t = (x) => (x == null ? "" : typeof x === "string" ? x : x[LANG] != null ? x[LANG] : x.en);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const md = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  /* render a small Markdown file (headings, lists, tables, paragraphs, quotes) as HTML */
  function mdDoc(src) {
    const out = [], lines = src.split("\n");
    let k = 0;
    const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    while (k < lines.length) {
      const l = lines[k];
      if (!l.trim()) { k++; continue; }
      let m;
      if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { out.push(`<h${m[1].length + 2}>${md(m[2])}</h${m[1].length + 2}>`); k++; continue; }
      if (/^\s*\|/.test(l) && lines[k + 1] && /^\s*\|?\s*-{3,}/.test(lines[k + 1])) {
        const head = cells(l); k += 2; const rows = [];
        while (k < lines.length && /^\s*\|/.test(lines[k])) rows.push(cells(lines[k++]));
        out.push(`<table><thead><tr>${head.map((c) => `<th>${md(c)}</th>`).join("")}</tr></thead><tbody>` +
          rows.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("") + `</tbody></table>`);
        continue;
      }
      if (/^\s*(\d+\.|-)\s+/.test(l)) {
        const ordered = /^\s*\d+\./.test(l), items = [];
        let start = ordered ? parseInt(l, 10) : 1;
        while (k < lines.length && /^\s*(\d+\.|-)\s+/.test(lines[k])) items.push(lines[k++].replace(/^\s*(\d+\.|-)\s+/, ""));
        const tag = ordered ? "ol" : "ul";
        out.push(`<${tag}${ordered && start !== 1 ? ` start="${start}"` : ""}>${items.map((x) => `<li>${md(x)}</li>`).join("")}</${tag}>`);
        continue;
      }
      if (/^>\s?/.test(l)) {
        const q = []; while (k < lines.length && /^>\s?/.test(lines[k])) q.push(lines[k++].replace(/^>\s?/, ""));
        out.push(`<blockquote>${q.map(md).join("<br>")}</blockquote>`); continue;
      }
      const para = []; while (k < lines.length && lines[k].trim() && !/^(#|\s*\||\s*(\d+\.|-)\s|>)/.test(lines[k])) para.push(lines[k++]);
      out.push(`<p>${para.map(md).join("<br>")}</p>`);
    }
    return out.join("");
  }
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "root";
  const $ = (sel, root) => (root || document).querySelector(sel);

  function el(tag, attrs, html) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function S(tag, attrs, kids) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (kids != null) {
      if (typeof kids === "string") n.textContent = kids;
      else kids.forEach((k) => k && n.appendChild(k));
    }
    return n;
  }
  const txtCls = (base) => (LANG === "zh" ? base + " zh" : base);

  /* ---------- chapter index ---------- */
  const CHAPTERS = [];
  HB.PARTS.forEach((p) => p.chapters.forEach((c) => { c.part = p; CHAPTERS.push(c); }));
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
  const partLabel = (p) => (LANG === "zh" ? (p.id === "A" ? "附录" : `第 ${p.id} 部分`) : (p.id === "A" ? "Appendix" : `Part ${p.id}`));

  /* ---------- tree model ---------- */
  function decorate(node, parent, g) {
    node.parent = parent || null;
    node.depth = parent ? parent.depth + 1 : 0;
    node.g = node.g || g || "root";
    const nm = t(node.n);
    if (!parent) node.path = nm;
    else if (node.virtual) node.path = parent.path;
    else node.path = parent.path + nm;
    node.key = node.virtual ? "grp-" + node.n : slug(node.path);
    (node.c || []).forEach((k) => decorate(k, node, node.g === "root" ? null : node.g));
    return node;
  }
  const MAIN = () => decorate(HB.TREES.MAIN, null, null);
  const hubByName = (name) => HB.TREES.MAIN.c.find((h) => h.n === name || h.n === name + "/");
  const relOf = (n, anc) => { const parts = []; let c = n; while (c && c !== anc) { if (!c.virtual) parts.unshift(t(c.n)); c = c.parent; } return parts.join(""); };

  /* where a node of the main repo is explained */
  function targetOf(n) {
    if (!n.parent) return null;
    let hub = n; while (hub.depth > 1) hub = hub.parent;
    const ch = HB.HUB_CHAPTER[hub.g];
    if (n === hub) return { ch };
    if (["doc", "app", "data", "ext", "ops"].includes(hub.g)) return { ch, row: "m-" + n.key };
    if (hub.g === "vis") return { ch, row: "vis-" + slug(relOf(n, hub)) };
    if (hub.g === "login") return { ch, row: "login-" + slug(relOf(n, hub)) };
    if (hub.g === "feat") {
      if (n.depth < 3) return { ch };
      let a = n; while (a.depth > 2) a = a.parent;
      return { ch, row: "feat-" + slug(relOf(n, a)) };
    }
    return { ch };
  }
  const hrefOf = (tg) => (tg ? "#/" + tg.ch + (tg.row ? "/" + tg.row : "") : "#/");

  /* ---------- folder tree with connector lines ---------- */
  function tagHTML(k) { return `<span class="tag" data-k="${k}">${esc(t(HB.TAGS[k]))}</span>`; }

  function folderTree(root, opts) {
    const box = el("div", { class: "ftree" });
    const ul = el("ul");
    ul.appendChild(folderItem(root, opts, 0, ""));
    box.appendChild(ul);
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".fx");
      if (!b) return;
      const li = b.closest("li");
      li.classList.toggle("closed");
      b.setAttribute("aria-expanded", li.classList.contains("closed") ? "false" : "true");
    });
    return box;
  }
  function folderItem(node, opts, depth, rel) {
    const li = el("li", { "data-g": node.g && node.g !== "root" ? node.g : null });
    const isGroup = !!(node.hub || node.virtual);
    if (isGroup) li.classList.add("group");
    const stop = opts.maxDepth != null && depth >= opts.maxDepth;
    const kids = !stop && node.c && node.c.length ? node.c : null;
    const nm = t(node.n);
    const isFile = !(node.c && node.c.length) && !/\/$/.test(nm) && !node.virtual;
    let label = node.virtual ? esc(t(node.label)) : esc(nm);
    if (node.hub && !node.virtual) label += `<span class="fsub"> · ${esc(t(node.label))}</span>`;
    const tags = [];
    if (opts.srcTags && depth > 0 && node.src && (node.hub || (node.parent && !node.parent.virtual && node.parent.src !== node.src))) tags.push(node.src);
    if (node.sh) tags.push(node.sh);
    if (node.tag) tags.push(node.tag);
    let link = "";
    if (opts.hubLinks && node.hub) {
      const ch = HB.HUB_CHAPTER[node.g];
      if (ch) link = ` <a class="chlink" href="#/${ch}">${esc(t(HB.UI.see))} ${ch} →</a>`;
    }
    const id = opts.mainIds ? "m-" + node.key : opts.prefix + slug(rel);
    const closed = kids && depth >= (opts.openDepth == null ? 99 : opts.openDepth);
    if (closed) li.classList.add("closed");
    const toggle = kids ? `<button class="fx" type="button" aria-expanded="${closed ? "false" : "true"}" aria-label="toggle"></button>` : `<span class="fx-sp"></span>`;
    const count = kids ? `<span class="fcount">${kids.length} ${esc(t(HB.UI.items))}</span>` : "";
    const row = el("div", { class: "frow", id, style: `--d:${depth}` });
    row.innerHTML = `<div class="fname ${isFile ? "file" : ""}">${toggle}<span class="dot"></span>${label}${count}</div>` +
      `<div class="fdesc">${tags.map(tagHTML).join("")}${md(t(node.d))}${link}</div>`;
    li.appendChild(row);
    if (kids) {
      const sub = el("ul");
      kids.forEach((k) => sub.appendChild(folderItem(k, opts, depth + 1, rel + (k.virtual ? "" : t(k.n)))));
      li.appendChild(sub);
    }
    return li;
  }

  /* ---------- plate ---------- */
  function figWrap(f, hintKey, build, extraCls) {
    const frag = document.createDocumentFragment();
    const p = el("figure", { class: "plate" + (extraCls ? " " + extraCls : "") });
    p.appendChild(el("div", { class: "corner fig" }, esc(t(f.fig))));
    p.appendChild(el("div", { class: "corner title" }, esc(t(f.title))));
    p.appendChild(el("div", { class: "corner hint" }, esc(t(typeof hintKey === "string" ? HB.UI[hintKey] : hintKey))));
    const read = el("div", { class: "corner read" }, "");
    p.appendChild(read);
    frag.appendChild(p);
    const note = el("p", { class: "caption" }, esc(t(f.caption)));
    frag.appendChild(note);
    build(p, read, note);
    return frag;
  }
  const marker = (id, fill) => S("marker", { id, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" },
    [S("path", { d: "M0 0L10 5L0 10z", fill: fill || "var(--mid)" })]);
  function boxNode(x, y, w, h, title, sub, extra) {
    const g = S("g", { class: "fx-node" + (extra && extra.cls ? " " + extra.cls : ""), transform: `translate(${x} ${y})` });
    const r = S("rect", { class: "fx-box", x: 0, y: 0, width: w, height: h, rx: 6 });
    if (extra && extra.stroke) r.setAttribute("style", `stroke:${extra.stroke}`);
    g.appendChild(r);
    const ty = sub ? h / 2 - 3 : h / 2 + 5;
    g.appendChild(S("text", { class: txtCls("fx-t"), x: w / 2, y: ty }, title));
    if (sub) g.appendChild(S("text", { class: txtCls("fx-s"), x: w / 2, y: ty + 18 }, sub));
    if (extra && extra.num) g.appendChild(S("text", { class: "fx-num", x: 10, y: 16 }, extra.num));
    return g;
  }

  /* ---------- radial hierarchy map (cover) / anatomy (chapter 2.1) ---------- */
  function figTree(mode) {
    const cover = mode === "cover";
    const f = cover ? { fig: L0("MAP", "地图"), title: HB.UI.mapTitle, caption: HB.UI.mapIdle } : HB.FIGS.tree;
    return figWrap(f, cover ? HB.UI.mapHint : "hintTree", (p, read, note) => {
      p.classList.add("tree-plate");
      if (cover) p.classList.add("cover-map");
      const stage = el("div", { class: "stage" });
      p.appendChild(stage);
      const panel = cover ? null : el("div", { class: "panel" });
      if (panel) p.appendChild(panel);

      const root = MAIN();
      const nodes = [];
      (function walk(n) { nodes.push(n); (n.c || []).forEach(walk); })(root);
      const leaves = nodes.filter((n) => !n.c || !n.c.length);
      const RADII = [0, 118, 196, 266, 330];
      const GAP = 0.075;
      const hubs = root.c;
      const step = (Math.PI * 2 - GAP * hubs.length) / leaves.length;
      let cursor = -Math.PI / 2 - (Math.PI * 2) * 0.035;
      hubs.forEach((h) => {
        (function place(n) {
          if (!n.c || !n.c.length) { n.a = cursor + step / 2; cursor += step; return; }
          n.c.forEach(place);
          n.a = (n.c[0].a + n.c[n.c.length - 1].a) / 2;
        })(h);
        cursor += GAP;
      });
      root.a = 0;
      nodes.forEach((n) => { n.r = RADII[n.depth]; });
      const P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

      const svg = S("svg", { viewBox: "-560 -450 1120 900", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("circle", { class: "rt-ring", r: 372 }));
      const gLinks = S("g"), gNodes = S("g"), gGroups = S("g");
      svg.appendChild(gLinks); svg.appendChild(gGroups); svg.appendChild(gNodes);
      const ink = (g) => `var(--g-${g})`;
      nodes.forEach((n) => {
        n.link = null; n.group = null;
        if (!n.parent) return;
        const [x0, y0] = P(n.parent.a, n.parent.r);
        const [x1, y1] = P(n.a, n.r);
        let d;
        if (n.depth === 1) { const [sx, sy] = P(n.a, 52); d = `M${sx} ${sy}L${x1} ${y1}`; }
        else {
          const rm = (n.parent.r + n.r) / 2;
          const [c1x, c1y] = P(n.parent.a, rm), [c2x, c2y] = P(n.a, rm);
          d = `M${x0} ${y0}C${c1x} ${c1y} ${c2x} ${c2y} ${x1} ${y1}`;
        }
        n.link = S("path", { class: "rt-link", d, style: `stroke:${ink(n.g)}` });
        gLinks.appendChild(n.link);
      });
      nodes.forEach((n) => {
        const [x, y] = P(n.a, n.r);
        const g = S("g", { class: "rt-node" + (n.hub ? " rt-hub" : "") + (!n.parent ? " rt-root" : ""), tabindex: n.depth === 1 ? 0 : -1, role: "button", "aria-label": n.virtual ? t(n.label) : t(n.n) });
        if (!n.parent) {
          g.appendChild(S("circle", { cx: 0, cy: 0, r: 50 }));
          g.appendChild(S("text", { x: 0, y: -8 }, "<app>-main"));
          g.appendChild(S("text", { x: 0, y: 12, class: txtCls(""), style: "fill:var(--muted);font-size:11px" }, LANG === "zh" ? "主仓库" : "main repo"));
        } else if (n.hub) {
          g.appendChild(S("circle", { class: "rt-hub-ring", cx: x, cy: y, r: 20, style: `stroke:${ink(n.g)}` }));
          g.appendChild(S("text", { class: "rt-hub-text", x, y, style: `fill:${ink(n.g)}` }, n.hub));
          const [lx, ly] = P(n.a, 404);
          const c = Math.cos(n.a), s = Math.sin(n.a);
          n.group = S("text", { class: txtCls("rt-group"), x: lx, y: ly + (s > 0.6 ? 12 : s < -0.6 ? -2 : 4), "text-anchor": c > 0.25 ? "start" : c < -0.25 ? "end" : "middle" }, t(n.label));
          if (HB.COPY_OF[n.g]) n.group.appendChild(S("tspan", { class: "rt-copy", dx: 6 }, "⇠ " + t(HB.UI.copyTag)));
          gGroups.appendChild(n.group);
        } else {
          const leaf = !n.c || !n.c.length;
          g.appendChild(S("circle", { class: "rt-dot", cx: x, cy: y, r: leaf ? 3 : 4.6, style: `fill:${ink(n.g)}` }));
          const name = t(n.n), left = Math.cos(n.a) < 0;
          let lab;
          if (leaf) {
            const deg = (n.a * 180) / Math.PI;
            lab = S("text", { class: "rt-label", "dominant-baseline": "central", "text-anchor": left ? "end" : "start",
              transform: left ? `rotate(${deg + 180}) translate(${-(n.r + 9)} 0)` : `rotate(${deg}) translate(${n.r + 9} 0)` }, name);
          } else {
            lab = S("text", { class: "rt-label", x: x + (left ? -9 : 9), y: y - 9, "text-anchor": left ? "end" : "start" }, name);
          }
          g.appendChild(lab);
        }
        if (n.parent) g.appendChild(S("circle", { cx: x, cy: y, r: n.hub ? 22 : 9, fill: "transparent" }));
        n.el = g;
        gNodes.appendChild(g);
      });
      stage.appendChild(svg);

      const base = t(f.caption);
      let pinned = null;
      function idle() {
        read.textContent = "";
        if (cover) { note.textContent = base; return; }
        panel.innerHTML = `<p class="k">${esc(t(HB.UI.path))}</p><p class="path">&lt;app&gt;-main/</p><p class="idle">${esc(t(HB.UI.readoutIdle))}</p>`;
      }
      function reset() { nodes.forEach((m) => { m.el.classList.remove("on", "focus"); if (m.link) m.link.classList.remove("on"); if (m.group) m.group.classList.remove("on"); }); }
      function show(n) {
        svg.classList.add("trace");
        reset();
        let a = n;
        while (a) { a.el.classList.add("on"); if (a.link) a.link.classList.add("on"); if (a.group) a.group.classList.add("on"); a = a.parent; }
        (function down(m) { m.el.classList.add("on"); if (m.link) m.link.classList.add("on"); (m.c || []).forEach(down); })(n);
        n.el.classList.add("focus");
        const tg = targetOf(n);
        read.textContent = (n.virtual ? t(n.label) : t(n.n)) + (tg ? "  →  " + tg.ch : "");
        if (cover) { note.innerHTML = md(t(n.d)); return; }
        const crumbs = []; let c = n; while (c) { crumbs.unshift(c); c = c.parent; }
        const pathHTML = crumbs.map((m) => m.virtual ? `<i>[${esc(t(m.label))}]</i>` : esc(t(m.n))).join("");
        const tags = [];
        if (n.parent && n.src && (n.hub || (n.parent && !n.parent.virtual && n.parent.src !== n.src))) tags.push(n.src);
        if (n.sh) tags.push(n.sh);
        panel.innerHTML = `<p class="k">${esc(t(HB.UI.path))}</p><p class="path">${pathHTML}</p>` +
          (tags.length ? `<div class="tags">${tags.map(tagHTML).join("")}</div>` : "") +
          `<p class="d">${md(t(n.d))}</p>` +
          (tg ? `<a class="jump" href="${hrefOf(tg)}">${esc(t(HB.UI.jump))} ${tg.ch}</a>` : "");
      }
      function clear() { svg.classList.remove("trace"); reset(); idle(); }
      nodes.forEach((n) => {
        n.el.addEventListener("mouseenter", () => { if (n.parent) show(n); });
        n.el.addEventListener("mouseleave", () => { pinned ? show(pinned) : clear(); });
        n.el.addEventListener("focus", () => { if (n.parent) show(n); });
        n.el.addEventListener("blur", () => { pinned ? show(pinned) : clear(); });
        n.el.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!n.parent) { pinned = null; clear(); return; }
          if (cover) { location.hash = hrefOf(targetOf(n)); return; }
          if (pinned === n) { pinned = null; clear(); return; }
          pinned = n; show(n);
        });
        n.el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.el.dispatchEvent(new MouseEvent("click")); } });
      });
      idle();
    });
  }
  function L0(en, zh) { return { en, zh }; }

  /* ---------- FIG: how the repos connect ---------- */
  function figMap() {
    const f = HB.FIGS.map, N = f.nodes;
    return figWrap(f, "hintMap", (p, read, note) => {
      const svg = S("svg", { viewBox: "0 0 920 452", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-map"), marker("mk-map-lit", "var(--lit)")]));
      const lines = S("g"), boxes = S("g");
      svg.appendChild(lines); svg.appendChild(boxes);
      const items = {};
      const top = [["vis", 20], ["login", 200], ["data", 380], ["fa", 560], ["fb", 740]];
      const W = 160, TY = 18, TH = 62, MY = 186, MH = 74, BY = 370, BH = 62;
      const line = (d, cls, keys) => { const l = S("path", { class: "fx-line " + cls, d, "marker-end": "url(#mk-map)" }); l._keys = keys; lines.appendChild(l); return l; };
      top.forEach(([k, x]) => {
        const cx = x + W / 2;
        line(`M${cx - 14} ${TY + TH}V${MY - 2}`, "", [k, "main"]);
        line(`M${cx + 14} ${MY}V${TY + TH + 2}`, "dash flow rev", [k, "main"]);
        const g = boxNode(x, TY, W, TH, N[k].t, t(N[k].s));
        g._k = k; items[k] = g; boxes.appendChild(g);
      });
      const gm = boxNode(20, MY, 880, MH, N.main.t, t(N.main.s), { cls: "fx-main" });
      gm._k = "main"; items.main = gm; boxes.appendChild(gm);
      line(`M280 ${MY + MH}V${BY - 2}`, "flow", ["main", "staging"]);
      line(`M640 ${MY + MH}V${BY - 2}`, "flow", ["main", "prod"]);
      line(`M410 ${BY + BH / 2}H508`, "flow", ["staging", "prod"]);
      const gs = boxNode(150, BY, 260, BH, t(N.staging.t), t(N.staging.s)); gs._k = "staging"; items.staging = gs; boxes.appendChild(gs);
      const gp = boxNode(510, BY, 260, BH, t(N.prod.t), t(N.prod.s)); gp._k = "prod"; items.prod = gp; boxes.appendChild(gp);
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 290, y: 322 }, "dev"));
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 650, y: 322 }, "main"));
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 459, y: BY + BH / 2 - 10, "text-anchor": "middle" }, t(f.approve)));
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 190, y: 118, "text-anchor": "middle" }, t(f.up)));
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 190, y: 138, "text-anchor": "middle" }, t(f.down)));
      p.appendChild(svg);
      const allLines = Array.from(lines.children);
      const base = t(f.caption);
      Object.values(items).forEach((g) => {
        g.addEventListener("mouseenter", () => {
          const k = g._k;
          g.classList.add("on");
          allLines.forEach((l) => { const hit = l._keys.includes(k); l.classList.toggle("on", hit); l.classList.toggle("off", !hit); l.setAttribute("marker-end", hit ? "url(#mk-map-lit)" : "url(#mk-map)"); });
          note.textContent = t(N[k].d);
          read.textContent = t(N[k].t);
        });
        g.addEventListener("mouseleave", () => {
          g.classList.remove("on");
          allLines.forEach((l) => { l.classList.remove("on", "off"); l.setAttribute("marker-end", "url(#mk-map)"); });
          note.textContent = base; read.textContent = "";
        });
      });
    });
  }

  /* ---------- FIG: one action through a feature ---------- */
  let flowTimer = 0;
  function figFlow() {
    const f = HB.FIGS.flow;
    return figWrap(f, "hintFlow", (p, read) => {
      const svg = S("svg", { viewBox: "0 0 920 300", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-flow")]));
      const W = 230, H = 66;
      const pos = [[20, 30], [345, 30], [670, 30], [670, 204], [345, 204], [20, 204]];
      const tone = (name) => name.startsWith("data") ? "var(--g-data)" : "var(--g-feat)";
      ["M250 63H343", "M575 63H668", "M785 96V202", "M670 237H577", "M345 237H252"].forEach((d) =>
        svg.appendChild(S("path", { class: "fx-line", d, "marker-end": "url(#mk-flow)" })));
      const nodes = f.steps.map((s, i) => {
        const g = boxNode(pos[i][0], pos[i][1], W, H, s.t, t(s.s), { num: "0" + (i + 1), stroke: tone(s.t) });
        svg.appendChild(g);
        return g;
      });
      const travel = S("path", { d: "M135 63H460H785V237H460H135", fill: "none", stroke: "none" });
      svg.appendChild(travel);
      const dot = S("circle", { r: 5, fill: "var(--lit)", style: "filter:drop-shadow(0 0 6px rgba(255,255,255,.7))" });
      svg.appendChild(dot);
      p.appendChild(svg);
      const stops = [0, 325, 650, 824, 1149, 1474];
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      const setStep = (k) => { nodes.forEach((g, j) => g.classList.toggle("on", j === k)); read.textContent = `0${k + 1} / 06 · ${f.steps[k].t}`; };
      const place = (len) => { const pt = travel.getPointAtLength(len); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); };
      requestAnimationFrame(() => place(0));
      setStep(0);
      if (REDUCED) return;
      const my = ++flowTimer;
      let i = 0, tStart = null, phase = "hold";
      const HOLD = 900, MOVE = 1100;
      function frame(ts) {
        if (my !== flowTimer || !document.body.contains(svg)) return;
        if (tStart == null) tStart = ts;
        const dt = ts - tStart;
        if (phase === "hold") { place(stops[i]); if (dt > HOLD) { phase = "move"; tStart = ts; } }
        else if (i === stops.length - 1) { i = 0; phase = "hold"; tStart = ts; setStep(0); place(0); }
        else {
          const k = Math.min(1, dt / MOVE);
          place(stops[i] + (stops[i + 1] - stops[i]) * ease(k));
          if (k >= 1) { i += 1; phase = "hold"; tStart = ts; setStep(i); }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- FIG: same code, three data sources ---------- */
  function figSwitch() {
    const f = HB.FIGS.switch;
    return figWrap(f, "hintSwitch", (p, read) => {
      const seg = el("div", { class: "seg", role: "group" });
      const envs = ["standalone", "staging", "prod"];
      envs.forEach((k) => seg.appendChild(el("button", { type: "button", "data-k": k, "aria-pressed": "false" }, esc(t(HB.UI.env[k])))));
      p.appendChild(seg);
      const svg = S("svg", { viewBox: "0 0 920 300", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-sw"), marker("mk-sw-lit", "var(--lit)")]));
      svg.appendChild(boxNode(20, 118, 180, 64, t(f.code), "design/ · function/", { stroke: "var(--g-feat)" }));
      svg.appendChild(S("path", { class: "fx-line", d: "M200 150H262", "marker-end": "url(#mk-sw)" }));
      svg.appendChild(boxNode(264, 118, 200, 64, "data/access.ts", "getItems() · saveItem()", { cls: "fx-main" }));
      const ys = [20, 118, 216];
      const lines = {}, boxes = {};
      envs.forEach((k, j) => {
        const y = ys[j] + 32;
        const l = S("path", { class: "fx-line", d: `M464 150C540 150 520 ${y} 596 ${y}`, "marker-end": "url(#mk-sw)" });
        svg.appendChild(l); lines[k] = l;
        const tg = f.targets[k];
        const b = boxNode(600, ys[j], 300, 64, t(tg.t), t(tg.s), { stroke: "var(--g-data)" });
        svg.appendChild(b); boxes[k] = b;
      });
      p.appendChild(svg);
      function pick(k) {
        envs.forEach((e) => {
          const on = e === k;
          lines[e].classList.toggle("on", on); lines[e].classList.toggle("off", !on); lines[e].classList.toggle("flow", on);
          lines[e].setAttribute("marker-end", on ? "url(#mk-sw-lit)" : "url(#mk-sw)");
          boxes[e].classList.toggle("on", on);
          seg.querySelector(`[data-k="${e}"]`).setAttribute("aria-pressed", on ? "true" : "false");
        });
        read.textContent = `${t(f.readout)}: ${t(f.targets[k].by)}`;
      }
      seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.getAttribute("data-k")); });
      pick("standalone");
    });
  }

  /* ---------- FIG: daily development ---------- */
  function figPipe() {
    const f = HB.FIGS.pipe;
    return figWrap(f, "hintPipe", (p, read, note) => {
      const svg = S("svg", { viewBox: "0 0 920 360", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-pipe"), marker("mk-pipe-red", "var(--g-feat)")]));
      const W = 152, H = 56;
      const pos = [[20, 30], [200, 30], [380, 30], [560, 30], [740, 30], [740, 170], [560, 170], [380, 170], [200, 170]];
      const Lp = (d, extra) => svg.appendChild(S("path", Object.assign({ class: "fx-line", d, "marker-end": "url(#mk-pipe)" }, extra || {})));
      for (let i = 0; i < 4; i++) Lp(`M${pos[i][0] + W} 58H${pos[i + 1][0] - 2}`);
      Lp("M816 86V168");
      for (let i = 5; i < 8; i++) Lp(`M${pos[i][0]} 198H${pos[i + 1][0] + W + 2}`);
      Lp("M816 226V288", { class: "fx-line dash", style: "stroke:var(--g-feat)", "marker-end": "url(#mk-pipe-red)" });
      Lp("M740 318H186V106H276V88", { class: "fx-line dash", style: "stroke:var(--g-feat)", "marker-end": "url(#mk-pipe-red)" });
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 826, y: 262, style: "fill:var(--g-feat)" }, t(f.failLabel)));
      const all = [];
      f.steps.forEach((s, i) => {
        const extra = { num: "0" + (i + 1) };
        if (i === 8) extra.cls = "fx-main";
        const g = boxNode(pos[i][0], pos[i][1], W, H, t(s.t), null, extra);
        g._d = s.d; g._n = extra.num + " · " + t(s.t);
        svg.appendChild(g); all.push(g);
      });
      const fg = boxNode(740, 290, W, H, t(f.fail.t), null, { cls: "fx-acc" });
      fg._d = f.fail.d; fg._n = "× · " + t(f.fail.t);
      svg.appendChild(fg); all.push(fg);
      p.appendChild(svg);
      const base = t(f.caption);
      all.forEach((g) => {
        g.addEventListener("mouseenter", () => { all.forEach((x) => x.classList.toggle("on", x === g)); note.textContent = t(g._d); read.textContent = g._n; });
        g.addEventListener("mouseleave", () => { g.classList.remove("on"); note.textContent = base; read.textContent = ""; });
      });
    });
  }

  /* ---------- cover: first-level structure map ---------- */
  function coverMap() {
    const C = HB.UI.coverMap;
    const wrap = el("figure", { class: "cmap" });
    const svg = S("svg", { viewBox: "0 0 800 760", role: "img", "aria-label": t(C.title) });
    const gLines = S("g", { class: "cm-lines" }), gNodes = S("g");
    svg.appendChild(gLines); svg.appendChild(gNodes);
    const note = el("p", { class: "caption cm-note" }, esc(t(C.idle)));
    const items = [];
    let order = 0;
    const line = (d, keys, cls) => {
      const l = S("path", { class: "cm-line" + (cls ? " " + cls : ""), d, pathLength: 1, style: `--i:${order++}` });
      l._keys = keys; gLines.appendChild(l); return l;
    };
    function node(key, x, y, w, h, o) {
      const g = S("g", { class: "cm-node" + (o.cls ? " " + o.cls : ""), tabindex: 0, role: "link", style: `--ink:${o.ink};--i:${order++}` });
      if (o.stack) [8, 4].forEach((d) => g.appendChild(S("rect", { class: "cm-ghost", x: x + d, y: y - d, width: w, height: h, rx: 6 })));
      g.appendChild(S("rect", { class: "cm-box", x, y, width: w, height: h, rx: 6 }));
      if (o.num) g.appendChild(S("text", { class: "cm-num", x: x + 14, y: y + 22 }, o.num));
      const big = h >= 80;
      g.appendChild(S("text", { class: txtCls("cm-t") + (big ? " big" : ""), x: x + w / 2, y: y + h / 2 - (big ? 4 : 2) }, t(o.n.t)));
      g.appendChild(S("text", { class: txtCls("cm-s"), x: x + w / 2, y: y + h / 2 + (big ? 22 : 18) }, t(o.n.s)));
      if (o.ch) g.appendChild(S("text", { class: "cm-ch", x: x + w - 12, y: y + 20 }, o.ch));
      g._key = key; g._d = o.n.d; g._ch = o.ch;
      gNodes.appendChild(g); items.push(g);
      return g;
    }
    /* row geometry */
    const CW = 132, CY = 336, CH = 96;
    const cards = [["vis", 35, "var(--g-vis)", "3.2"], ["login", 177, "var(--g-login)", "3.3"], ["feature", 319, "var(--g-feat)", "3.4"],
      ["data", 461, "var(--g-data)", "3.5"], ["release", 633, "var(--g-ops)", "2.6"]];
    /* lines first (drawn under nodes) */
    line("M400 86V142", ["overview", "main"]);
    cards.forEach(([k, x], i) => {
      const cx = x + CW / 2, mx = 400 + (cx - 400) * 0.5;
      const sub = i < 4;
      line(`M${mx} 236C${mx} 290 ${cx} 282 ${cx} ${CY - (k === "feature" ? 10 : 2)}`, ["main", k], sub ? "up" : "");
      line(`M${cx} ${CY + CH}C${cx} ${CY + CH + 60} 400 ${CY + CH + 40} 400 538`, [k, "collab"]);
    });
    line("M400 604V660", ["collab", "appendix"]);
    /* group brackets */
    const bracket = (x0, x1, label) => {
      const g = S("g", { class: "cm-bracket" });
      g.appendChild(S("path", { d: `M${x0} 314V306H${x1}V314` }));
      g.appendChild(S("text", { class: txtCls(""), x: (x0 + x1) / 2, y: 298 }, t(label)));
      gNodes.appendChild(g);
    };
    bracket(35, 593, C.subs);
    bracket(633, 765, C.own);
    /* nodes */
    node("overview", 230, 22, 340, 64, { n: C.overview, num: "01", ch: "1.1", ink: "var(--strong)" });
    node("main", 140, 142, 520, 94, { n: C.main, num: "02", ch: "2.1", ink: "var(--lit)", cls: "cm-main" });
    cards.forEach(([k, x, ink, ch]) => node(k, x, CY, CW, CH, { n: C[k], ch, ink, stack: k === "feature" }));
    node("collab", 230, 540, 340, 64, { n: C.collab, num: "04", ch: "4.1", ink: "var(--strong)" });
    node("appendix", 230, 660, 340, 64, { n: C.appendix, num: "A", ch: "A.1", ink: "var(--strong)" });
    /* code travelling up from the team repos */
    if (!REDUCED) gLines.querySelectorAll(".cm-line.up").forEach((l, i) => {
      const begin = `${1.6 + i * 0.5}s`;
      const dot = S("circle", { class: "cm-pulse", r: 3.2, visibility: "hidden", style: `--ink:${["var(--g-vis)", "var(--g-login)", "var(--g-feat)", "var(--g-data)"][i]}` });
      dot.appendChild(S("set", { attributeName: "visibility", to: "visible", begin }));
      dot.appendChild(S("animateMotion", { dur: "2.8s", begin, repeatCount: "indefinite", keyPoints: "1;0", keyTimes: "0;1", calcMode: "linear", path: l.getAttribute("d") }));
      gLines.appendChild(dot);
    });
    wrap.appendChild(svg);
    wrap.appendChild(note);
    const lines = Array.from(gLines.querySelectorAll(".cm-line"));
    const on = (g) => {
      svg.classList.add("trace");
      items.forEach((x) => x.classList.toggle("on", x === g));
      lines.forEach((l) => l.classList.toggle("on", l._keys.includes(g._key)));
      note.innerHTML = md(t(g._d));
    };
    const off = () => { svg.classList.remove("trace"); items.forEach((x) => x.classList.remove("on")); lines.forEach((l) => l.classList.remove("on")); note.textContent = t(C.idle); };
    items.forEach((g) => {
      g.addEventListener("mouseenter", () => on(g));
      g.addEventListener("focus", () => on(g));
      g.addEventListener("mouseleave", off);
      g.addEventListener("blur", off);
      g.addEventListener("click", () => { location.hash = "#/" + g._ch; });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); location.hash = "#/" + g._ch; } });
    });
    if (!REDUCED) requestAnimationFrame(() => svg.classList.add("play"));
    else svg.classList.add("play", "still");
    return wrap;
  }

  /* ---------- FIG: anatomy, an exploded isometric stack plus a detail view of one layer ---------- */
  let anatSeq = 0;
  const ISO = { c: 0.866, s: 0.5 };
  const isoP = (ox, oy) => (x, y, z) => [ox + (x - y) * ISO.c, oy + (x + y) * ISO.s - z];
  const ptsOf = (a) => a.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ");
  /* an isometric box with three visible faces */
  function isoBox(P, x, y, z, w, d, h, cls) {
    const g = S("g", { class: cls || "" });
    g.appendChild(S("polygon", { class: "an-f an-left", points: ptsOf([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)]) }));
    g.appendChild(S("polygon", { class: "an-f an-right", points: ptsOf([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)]) }));
    g.appendChild(S("polygon", { class: "an-f an-top", points: ptsOf([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]) }));
    return g;
  }
  const firstSentence = (s, cut) => {
    const d = String(s || "").replace(/\*\*|`/g, "");
    const f = d.split(/(?<=\.)\s+|(?<=。)/)[0];
    return f.length > cut ? f.slice(0, cut - 1) + "…" : f;
  };

  /* ---------- pictograms: what an item is, drawn flat on the iso plate ---------- */
  const PICTO_KIND = (name) => {
    const n = String(name).toLowerCase().replace(/\/$/, "");
    const base = n.split("/").pop();
    const is = (...a) => a.includes(n) || a.includes(base);
    if (is("claude.md")) return "ai";
    if (is("_shared")) return "lock";
    if (is("tables.md", "data-core.md", "data.md")) return "table";
    if (is("schema.ts")) return "schema";
    if (is("sitemap.ts", "sitemap.md")) return "sitemap";
    if (is("page-layouts") || n.includes("page.tsx")) return "slots";
    if (is("layout", "layout.tsx")) return "frame";
    if (is("components", "ui")) return "ui";
    if (is("tokens", "colors.ts", "styles.ts")) return "swatch";
    if (is("typography.ts")) return "type";
    if (is("spacing.ts")) return "spacing";
    if (is("assets")) return "image";
    if (is("preview")) return "grid";
    if (n.includes("test") || n.includes("smoke")) return "check";
    if (n.endsWith(".yml") || is(".github", "workflows", "sync")) return "pipeline";
    if (is("mock")) return "cards";
    if (is("migrations")) return "timeline";
    if (is("access.ts")) return "gateway";
    if (is("feature.config.ts")) return "form";
    if (is("admin")) return "dash";
    if (is("views", "design")) return "screens";
    if (is("logic", "function")) return "flow";
    if (is("state")) return "loop";
    if (is("api") || n.startsWith("api/")) return "api";
    if (is("providers")) return "buttons";
    if (is("session.ts")) return "ticket";
    if (is("roles.ts")) return "badges";
    if (is("guard.ts")) return "gate";
    if (is("playground")) return "play";
    if (is("external")) return "cloud";
    if (n.startsWith(".env")) return "key";
    if (is("adapter", "database")) return "plug";
    if (is("pipeline", "collect")) return "conveyor";
    if (is("export-shared.ts", "pull.ts", "push-shared.ts", "generate-app.ts", "generate-data.ts")) return "export";
    if (is("scripts") || /\.(sh)$/.test(n) || is("migrate.ts")) return "terminal";
    if (is("docs")) return "docs";
    if (n.endsWith(".md")) return "doc";
    if (/\.(ts|tsx|js)$/.test(n)) return "code";
    return "folder";
  };

  /* draw kind `k` into group g; local box is 290 x 170 */
  function drawPicto(g, kind) {
    let j = 0;
    const add = (tag, a, cls) => { const e = S(tag, Object.assign({ class: "pk " + (cls || ""), style: `--j:${j++}` }, a)); g.appendChild(e); return e; };
    const R = (x, y, w, h, cls, rx) => add("rect", { x, y, width: w, height: h, rx: rx || 3 }, cls);
    const Ln = (x1, y1, x2, y2, cls) => add("line", { x1, y1, x2, y2, pathLength: 1 }, "pk-l " + (cls || ""));
    const Pa = (d, cls) => add("path", { d, pathLength: 1 }, "pk-l " + (cls || ""));
    const C = (cx, cy, r, cls) => add("circle", { cx, cy, r }, cls);
    const T = (x, y, s, cls) => add("text", { x, y }, "pk-t " + (cls || "")).appendChild(document.createTextNode(s));
    const lines = (x, y, w, n, gap) => { for (let i = 0; i < n; i++) Ln(x, y + i * gap, x + w * (i % 3 === 2 ? 0.55 : i % 2 ? 0.85 : 1), y + i * gap); };
    const page = (x, y, w, h) => R(x, y, w, h, "pk-o");
    const arrow = (x1, y1, x2, y2) => { Ln(x1, y1, x2, y2); const a = Math.atan2(y2 - y1, x2 - x1), s = 7; Pa(`M${x2 - s * Math.cos(a - 0.5)} ${y2 - s * Math.sin(a - 0.5)}L${x2} ${y2}L${x2 - s * Math.cos(a + 0.5)} ${y2 - s * Math.sin(a + 0.5)}`); };
    const db = (cx, cy, w, h) => { add("ellipse", { cx, cy, rx: w / 2, ry: 7 }, "pk-o"); Pa(`M${cx - w / 2} ${cy}V${cy + h}A${w / 2} 7 0 0 0 ${cx + w / 2} ${cy + h}V${cy}`); };
    switch (kind) {
      case "doc": page(40, 0, 210, 170); R(62, 20, 90, 10, "pk-f"); lines(62, 52, 166, 6, 18); break;
      case "docs": [[70, 0], [55, 12], [40, 24]].forEach(([x, y]) => page(x, y, 180, 146)); lines(62, 56, 136, 5, 18); break;
      case "ai": page(10, 0, 160, 170); R(30, 20, 70, 10, "pk-f"); lines(30, 52, 118, 6, 18);
        Pa("M190 40H280V110H232L214 128V110H190Z", "pk-o"); T(235, 82, "AI", "pk-big"); break;
      case "table": R(10, 10, 270, 30, "pk-f"); for (let r = 0; r < 4; r++) R(10, 40 + r * 30, 270, 30, "pk-o", 0); Ln(100, 10, 100, 160); Ln(190, 10, 190, 160); break;
      case "schema": R(10, 30, 270, 36, "pk-f"); [100, 190].forEach((x) => Ln(x, 30, x, 66)); for (let r = 0; r < 3; r++) R(10, 66 + r * 30, 270, 30, "pk-o pk-dash", 0); T(145, 20, "id · name · date", "pk-sm"); break;
      case "lock": Pa("M20 30H110L125 46H270V160H20Z", "pk-o"); R(118, 82, 54, 44, "pk-f"); Pa("M128 82V68A17 17 0 0 1 162 68V82"); break;
      case "sitemap": page(110, 0, 70, 46); [[20, 110], [110, 110], [200, 110]].forEach(([x, y]) => { page(x, y, 70, 46); Pa(`M145 46V78H${x + 35}V${y}`); }); break;
      case "slots": page(10, 0, 270, 170); R(10, 0, 270, 22, "pk-f", 0); [[24, 36, 150, 120], [186, 36, 80, 56], [186, 100, 80, 56]].forEach(([x, y, w, h]) => R(x, y, w, h, "pk-dash")); break;
      case "frame": page(10, 0, 270, 170); R(10, 0, 270, 24, "pk-f", 0); R(10, 24, 50, 122, "pk-f pk-soft", 0); R(10, 146, 270, 24, "pk-f", 0); R(74, 38, 192, 94, "pk-dash"); break;
      case "ui": R(20, 20, 100, 34, "pk-f", 17); T(70, 42, "OK", "pk-inv"); R(150, 20, 120, 34, "pk-o"); Ln(162, 29, 162, 45);
        R(20, 90, 70, 34, "pk-o", 17); C(73, 107, 12, "pk-f"); R(120, 90, 34, 34, "pk-o"); Pa("M127 107L135 115L148 98"); R(180, 90, 90, 60, "pk-o"); lines(190, 106, 70, 3, 14); break;
      case "swatch": [0.9, 0.65, 0.45, 0.25, 0.12].forEach((o, i) => { const r = R(12 + i * 56, 14, 44, 70, "pk-f"); r.style.fillOpacity = o; }); T(60, 140, "Aa", "pk-huge"); lines(130, 112, 140, 3, 18); break;
      case "type": T(70, 110, "Aa", "pk-huge"); [[150, 40, 5], [150, 80, 3], [150, 112, 2], [150, 140, 1]].forEach(([x, y, w]) => { const l = Ln(x, y, 270, y); l.style.strokeWidth = w; }); break;
      case "spacing": [20, 115, 210].forEach((x) => R(x, 40, 60, 90, "pk-f pk-soft")); [[80, 115], [175, 210]].forEach(([a, b]) => { arrow(a + 4, 150, b - 2, 150); arrow(b - 4, 150, a + 2, 150); }); break;
      case "image": [[10, 20], [105, 20], [200, 20]].forEach(([x, y]) => { page(x, y, 80, 120); Pa(`M${x + 6} ${y + 104}L${x + 30} ${y + 70}L${x + 48} ${y + 92}L${x + 58} ${y + 80}L${x + 74} ${y + 104}`); C(x + 58, y + 38, 9, "pk-o"); }); break;
      case "grid": for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { page(10 + c * 95, 10 + r * 82, 80, 70); R(18 + c * 95, 18 + r * 82, 40, 8, "pk-f"); } break;
      case "check": for (let r = 0; r < 3; r++) { R(30, 18 + r * 50, 30, 30, "pk-o"); Pa(`M37 ${33 + r * 50}L44 ${40 + r * 50}L55 ${25 + r * 50}`, "pk-ok"); Ln(80, 33 + r * 50, 250 - r * 30, 33 + r * 50); } break;
      case "pipeline": [30, 110, 190, 265].forEach((x, i) => { C(x, 85, 20, i === 3 ? "pk-f" : "pk-o"); T(x, 90, "0" + (i + 1), i === 3 ? "pk-inv pk-sm" : "pk-sm"); if (i < 3) arrow(x + 22, 85, x + (i === 2 ? 53 : 58), 85); }); break;
      case "cards": [[60, 40], [45, 25], [30, 10]].forEach(([x, y], i) => { R(x, y, 200, 110, i === 2 ? "pk-o" : "pk-o pk-dash"); }); T(130, 72, "{ }", "pk-big"); lines(60, 92, 130, 2, 16); break;
      case "timeline": Ln(10, 100, 280, 100); [30, 100, 170, 240].forEach((x, i) => { C(x, 100, 8, i === 3 ? "pk-f" : "pk-o"); R(x - 24, 34, 48, 40, "pk-o"); T(x, 59, "0" + (i + 1), "pk-sm"); Ln(x, 74, x, 92); }); break;
      case "gateway": [20, 70, 120].forEach((y) => R(10, y, 50, 30, "pk-o")); [35, 85, 135].forEach((y) => arrow(62, y, 108, 85)); R(110, 60, 70, 50, "pk-f"); T(145, 90, "get()", "pk-inv pk-sm"); arrow(182, 85, 218, 85); db(250, 55, 50, 60); break;
      case "form": for (let r = 0; r < 5; r++) { R(20, 10 + r * 32, 60, 20, "pk-f pk-soft"); R(92, 10 + r * 32, 180 - (r % 2) * 50, 20, "pk-o"); } break;
      case "dash": page(10, 0, 270, 170); [[40, 60], [80, 100], [120, 40], [160, 120], [200, 80]].forEach(([x, h]) => R(x, 150 - h, 26, h, "pk-f")); Pa("M30 60L90 40L150 70L250 20", "pk-ok"); break;
      case "screens": page(10, 10, 150, 110); page(130, 50, 150, 110); R(140, 60, 130, 18, "pk-f"); R(140, 86, 60, 64, "pk-f pk-soft"); lines(210, 92, 56, 3, 18); break;
      case "flow": R(10, 65, 60, 40, "pk-o"); arrow(72, 85, 108, 85); Pa("M145 50L180 85L145 120L110 85Z", "pk-o"); arrow(182, 85, 218, 60); arrow(182, 85, 218, 115); R(220, 40, 60, 36, "pk-f"); R(220, 98, 60, 36, "pk-o"); break;
      case "loop": R(10, 55, 90, 60, "pk-o"); T(55, 90, "design", "pk-sm"); R(190, 55, 90, 60, "pk-f"); T(235, 90, "data", "pk-inv pk-sm"); arrow(104, 72, 186, 72); arrow(186, 100, 104, 100); break;
      case "api": R(110, 50, 80, 70, "pk-f"); T(150, 90, "api", "pk-inv pk-sm"); arrow(10, 70, 106, 70); arrow(106, 100, 10, 100); T(55, 60, "GET", "pk-sm"); T(55, 122, "POST", "pk-sm"); arrow(194, 85, 250, 85); db(268, 60, 36, 50); break;
      case "buttons": for (let r = 0; r < 3; r++) { R(50, 15 + r * 50, 190, 36, r === 0 ? "pk-f" : "pk-o", 18); C(74, 33 + r * 50, 8, r === 0 ? "pk-inv-f" : "pk-o"); Ln(96, 33 + r * 50, 200 - r * 20, 33 + r * 50, r === 0 ? "pk-invl" : ""); } break;
      case "ticket": Pa("M30 40H260V70A15 15 0 0 0 260 100V130H30V100A15 15 0 0 0 30 70Z", "pk-o"); Ln(200, 40, 200, 130, "pk-dash"); lines(50, 66, 130, 3, 18); C(230, 85, 12, "pk-f"); break;
      case "badges": [55, 145, 235].forEach((x, i) => { C(x, 55, 18, i === 2 ? "pk-f" : "pk-o"); Pa(`M${x - 32} 135A32 36 0 0 1 ${x + 32} 135`); }); break;
      case "gate": R(100, 20, 22, 140, "pk-f"); R(180, 20, 22, 140, "pk-f"); Ln(122, 80, 180, 80); arrow(20, 60, 96, 60); Pa("M20 120L80 120"); Pa("M84 110L100 130M100 110L84 130", "pk-no"); arrow(206, 60, 280, 60); break;
      case "play": page(30, 10, 230, 150); Pa("M125 50L180 85L125 120Z", "pk-o"); T(145, 148, "mock", "pk-sm"); break;
      case "cloud": Pa("M80 80A30 30 0 0 1 130 50A40 40 0 0 1 205 70A25 25 0 0 1 205 120H90A20 20 0 0 1 80 80Z", "pk-o");
        [[110, 125, 60, 160], [150, 125, 150, 160], [190, 125, 240, 160]].forEach(([a, b, c, d]) => { Ln(a, b, c, d); R(c - 18, d, 36, 6, "pk-f"); }); break;
      case "key": C(80, 85, 34, "pk-o"); C(80, 85, 12, "pk-f"); Pa("M114 85H260M220 85V112M245 85V104"); break;
      case "plug": R(10, 60, 80, 50, "pk-o"); T(50, 90, "code", "pk-sm"); Ln(90, 85, 130, 85); R(130, 65, 40, 40, "pk-f"); Ln(170, 75, 196, 75); Ln(170, 95, 196, 95); db(240, 55, 60, 60); break;
      case "conveyor": [20, 70, 120].forEach((x, i) => { R(x, 30 + (i % 2) * 20, 34, 34, "pk-o"); arrow(x + 17, 70 + (i % 2) * 20, x + 70, 120); }); arrow(160, 125, 200, 125); db(240, 100, 60, 50); break;
      case "export": R(10, 60, 70, 50, "pk-f"); [35, 85, 135].forEach((y) => { arrow(84, 85, 186, y); R(190, y - 15, 80, 30, "pk-o"); }); break;
      case "terminal": page(10, 0, 270, 170); R(10, 0, 270, 22, "pk-f", 0); T(40, 60, ">_", "pk-big pk-left"); lines(40, 90, 200, 4, 20); break;
      case "code": page(40, 0, 210, 170); T(80, 50, "</>", "pk-big"); lines(62, 80, 166, 5, 18); break;
      default: Pa("M20 30H110L125 46H270V160H20Z", "pk-o"); lines(50, 76, 190, 4, 20);
    }
  }
  /* readable label for each kind */
  const PICTO_LABEL = {
    doc: ["document", "文档"], docs: ["documents", "文档集"], ai: ["instructions for AI", "给 AI 的说明"], table: ["table notes", "表格说明"],
    schema: ["table headers", "表头定义"], lock: ["read-only, shared", "只读共享"], sitemap: ["site map", "页面地图"], slots: ["page layout", "页面布局"],
    frame: ["site frame", "全站外框"], ui: ["UI parts", "界面零件"], swatch: ["colors and styles", "配色样式"], type: ["type", "字体"],
    spacing: ["spacing", "间距"], image: ["images and icons", "图片资源"], grid: ["preview", "预览"], check: ["tests", "测试"],
    pipeline: ["automatic job", "自动任务"], cards: ["fake data", "假数据"], timeline: ["change log", "变更记录"], gateway: ["data entry point", "数据入口"],
    form: ["settings list", "配置清单"], dash: ["admin pages", "管理页面"], screens: ["screens", "画面"], flow: ["logic", "逻辑"],
    loop: ["connects display and data", "连接显示与数据"], api: ["endpoints", "接口"], buttons: ["sign-in methods", "登录方式"], ticket: ["sign-in token", "登录凭证"],
    badges: ["roles", "角色"], gate: ["gatekeeper", "门卫"], play: ["runs alone", "独立运行"], cloud: ["outside services", "外部服务"],
    key: ["keys", "密钥"], plug: ["database plug", "数据库转接"], conveyor: ["data collection", "数据采集"], export: ["copies and sends", "复制与推送"],
    terminal: ["script", "脚本"], code: ["code", "代码"], folder: ["folder", "文件夹"],
  };

  function figAnat(b) {
    let root, rowOf, inkOf;
    if (b.tree === "MAIN") {
      const m = MAIN();
      root = b.node ? hubByName(b.node) : m;
      rowOf = (k) => "m-" + k.key;
      inkOf = (k) => `var(--g-${k.g && k.g !== "root" ? k.g : "root"})`;
    } else {
      root = decorate(HB.TREES[b.tree], null, null);
      const pre = { SHARED: "sh-", VIS_REPO: "vis-", LOGIN_REPO: "login-", FEATURE_REPO: "feat-", DATA_REPO: "data-" }[b.tree];
      rowOf = (k) => pre + slug(relOf(k, root));
      const ink = { SHARED: "var(--strong)", VIS_REPO: "var(--g-vis)", LOGIN_REPO: "var(--g-login)", FEATURE_REPO: "var(--g-feat)", DATA_REPO: "var(--g-data)" }[b.tree];
      inkOf = () => ink;
    }
    const kids = root.c || [];
    const isDir = (k) => !!(k.c && k.c.length) || /\/$/.test(t(k.n)) || !!k.virtual;
    const nameOf = (k) => (k.virtual ? t(k.label) : t(k.n));
    const title = root.virtual ? t(root.label) : (root.hub ? t(root.n) + " · " + t(root.label) : t(root.n));
    const f = { fig: HB.UI.anat.fig, title: L0(title, title), caption: HB.UI.anat.idle };
    const A = HB.UI.anat;

    return figWrap(f, HB.UI.anat.hint, (p, read, note) => {
      p.classList.add("anat-plate");
      const seg = el("div", { class: "seg anat-seg", role: "group" });
      seg.innerHTML = `<button type="button" data-v="tour" aria-pressed="false">▶ ${esc(t(A.tour))}</button>` +
        `<button type="button" data-v="1" aria-pressed="true">${esc(t(A.explode))}</button>` +
        `<button type="button" data-v="0" aria-pressed="false">${esc(t(A.assemble))}</button>`;
      p.appendChild(seg);
      const grid = el("div", { class: "anat-grid" });
      p.appendChild(grid);

      /* ---- left: the stack ---- */
      const W = 220, D = 144, TF = 15, TL = 5, n = kids.length;
      const th = kids.map((k) => (isDir(k) ? TF : TL));
      const sumT = th.reduce((a, x) => a + x, 0);
      const GAP = n > 1 ? Math.max(34, Math.min(70, (520 - sumT) / (n - 1))) : 0, GAP0 = 3;
      const OX = 24 + D * ISO.c, OY = 30 + sumT + GAP * Math.max(0, n - 1);
      const VH = OY + (W + D) * ISO.s + 24;
      const P = isoP(OX, OY);
      const LX = OX + W * ISO.c + 30;
      const svg = S("svg", { class: "an-stack", viewBox: `0 0 470 ${Math.round(VH)}`, role: "img", "aria-label": title });
      const gGuide = S("g", { class: "an-guides" }), gStack = S("g");
      svg.appendChild(gGuide); svg.appendChild(gStack);
      const guides = [0, 1, 2].map(() => gGuide.appendChild(S("line", { class: "an-guide" })));

      const layers = kids.map((k, i) => {
        const T = th[i], sub = k.c || [];
        const g = S("g", { class: "an-layer" + (isDir(k) ? "" : " file"), tabindex: 0, role: "button", style: `--ink:${inkOf(k)}`, "aria-label": nameOf(k) });
        const body = S("g", { class: "an-body" });
        body.appendChild(isoBox(P, 0, 0, 0, W, D, T));
        /* one row of blocks along the front edge: what this layer holds */
        if (sub.length) {
          const m = Math.min(sub.length, 8), pad = 12, gx = 6, cd = 20;
          const cw = Math.min(52, (W - pad * 2 - gx * (m - 1)) / m);
          sub.slice(0, m).forEach((c, j) => body.appendChild(isoBox(P, pad + j * (cw + gx), D - pad - cd, T, cw, cd, isDir(c) ? 8 : 3, "an-tile" + (isDir(c) ? "" : " file"))));
        }
        g.appendChild(body);
        const [ax, ay] = P(W, 0, T);
        const lab = S("g", { class: "an-lab" });
        lab.appendChild(S("circle", { class: "an-pin", cx: ax, cy: ay, r: 2.6 }));
        lab.appendChild(S("path", { class: "an-lead", d: `M${ax + 4} ${ay}H${LX - 6}` }));
        lab.appendChild(S("text", { class: "an-idx", x: LX, y: ay }, String(i + 1).padStart(2, "0")));
        const nm = S("text", { class: txtCls("an-name"), x: LX + 24, y: ay }, nameOf(k));
        if (root.depth === 0 && b.tree === "MAIN" && HB.COPY_OF[k.g]) nm.appendChild(S("tspan", { class: txtCls("an-copy"), dx: 8 }, "⇠ " + t(HB.UI.copyTag)));
        lab.appendChild(nm);
        g.appendChild(lab);
        g._k = k; g._i = i;
        return g;
      });
      for (let i = layers.length - 1; i >= 0; i--) gStack.appendChild(layers[i]);
      grid.appendChild(svg);

      /* ---- right: the detail view of the selected layer ---- */
      const det = el("div", { class: "an-detail", "aria-live": "polite" });
      grid.appendChild(det);

      function renderDetail(k, i) {
        const sub = k.c || [];
        const ink = inkOf(k);
        det.style.setProperty("--ink", ink);
        const cnt = sub.length ? ` · ${sub.length} ${esc(t(A.items))}` : "";
        det.innerHTML = `<div class="ad-head"><span class="ad-idx">${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}</span>` +
          `<h4>${esc(nameOf(k))}<span>${esc((PICTO_LABEL[PICTO_KIND(t(k.n))] || PICTO_LABEL.folder)[LANG === "zh" ? 1 : 0])}${cnt}</span></h4>` +
          `<p>${md(t(k.d))}</p>` +
          (b.tree === "MAIN" && !b.node && HB.COPY_OF[k.g] ? `<p class="ad-copy">⇠ ${esc(t(HB.UI.copyFrom).replace("{repo}", HB.COPY_OF[k.g]))}</p>` : "") + `</div>`;
        /* enlarged plate */
        const PW = 330, PD = 210, PT = isDir(k) ? 16 : 6;
        const cols = sub.length ? Math.min(4, Math.max(1, Math.ceil(Math.sqrt(sub.length * 1.5)))) : 0;
        const rows = cols ? Math.ceil(sub.length / cols) : 0;
        const tall = sub.some(isDir) ? 34 : 10;
        const ox = 20 + PD * ISO.c, oy = 26 + PT + tall + 16;
        const Q = isoP(ox, oy);
        const vh = oy + (PW + PD) * ISO.s + 12;
        const ps = S("svg", { class: "ad-plate", viewBox: `0 0 ${Math.round(ox + PW * ISO.c + 20)} ${Math.round(vh)}` });
        ps.appendChild(isoBox(Q, 0, 0, 0, PW, PD, PT, "ad-base"));
        const items = [];
        if (!sub.length) {
          /* nothing listed inside: draw what the item does, flat on the plate */
          const file = !isDir(k), z = PT + (file ? 3 : 0);
          if (file) ps.appendChild(isoBox(Q, 14, 12, PT, PW - 28, PD - 24, 3, "ad-sheet"));
          const [ex, ey] = Q(0, 0, z);
          const pg = S("g", { class: "ad-picto", transform: `matrix(${ISO.c} ${ISO.s} ${-ISO.c} ${ISO.s} ${ex} ${ey}) translate(20 20)` });
          drawPicto(pg, PICTO_KIND(t(k.n)));
          ps.appendChild(pg);
        } else {
          const pad = 22, gx = 14, gy = 14;
          const cw = (PW - pad * 2 - gx * (cols - 1)) / cols, cd = (PD - pad * 2 - gy * (rows - 1)) / rows;
          /* paint back to front so nearer blocks overlap farther ones */
          const depth = (j) => (j % cols) * (cw + gx) + Math.floor(j / cols) * (cd + gy);
          const order = sub.map((c, j) => j).sort((a, b) => depth(a) - depth(b));
          order.forEach((j) => {
            const c = sub[j], x = pad + (j % cols) * (cw + gx), y = pad + Math.floor(j / cols) * (cd + gy);
            const dir = isDir(c), h = dir ? 16 : 5;
            const gb = isoBox(Q, x, y, PT, cw, cd, h, "ad-block" + (dir ? "" : " file"));
            gb.style.setProperty("--j", j);
            /* a small pictogram of what the child does, on its top face */
            const sc = Math.min((cw - 10) / 290, (cd - 10) / 170);
            const [mx, my] = Q(x + (cw - 290 * sc) / 2, y + (cd - 170 * sc) / 2, PT + h);
            const mini = S("g", { class: "ad-picto mini", transform: `matrix(${ISO.c} ${ISO.s} ${-ISO.c} ${ISO.s} ${mx} ${my}) scale(${sc.toFixed(3)})` });
            drawPicto(mini, PICTO_KIND(t(c.n)));
            gb.appendChild(mini);
            /* number badge at the front corner */
            const [bx, by] = Q(x + cw - 2, y + cd - 2, PT + h);
            const badge = S("g", { class: "ad-badge" });
            badge.appendChild(S("circle", { cx: bx, cy: by + 2, r: 9 }));
            badge.appendChild(S("text", { x: bx, y: by + 3 }, String(j + 1)));
            gb.appendChild(badge);
            gb._j = j;
            ps.appendChild(gb);
            items[j] = gb;
          });
        }
        det.appendChild(ps);
        if (sub.length) {
          const ol = el("ol", { class: "ad-list" });
          sub.forEach((c, j) => {
            const li = el("li", { style: `--j:${j}`, tabindex: 0 });
            const more = (c.c || []).length ? ` <i>· ${(c.c || []).length}</i>` : "";
            li.innerHTML = `<b>${j + 1}</b><span class="nm">${esc(nameOf(c))}${more}</span><span class="ds">${esc(firstSentence(t(c.d), LANG === "zh" ? 30 : 64))}</span>`;
            const hi = (on) => { if (items[j]) items[j].classList.toggle("on", on); li.classList.toggle("on", on); ps.classList.toggle("trace", on); };
            li.addEventListener("mouseenter", () => hi(true));
            li.addEventListener("mouseleave", () => hi(false));
            li.addEventListener("click", () => jumpTo(rowOf(c)));
            if (items[j]) {
              items[j].addEventListener("mouseenter", () => hi(true));
              items[j].addEventListener("mouseleave", () => hi(false));
              items[j].addEventListener("click", () => jumpTo(rowOf(c)));
            }
            ol.appendChild(li);
          });
          det.appendChild(ol);
        }
      }

      function jumpTo(id) {
        const row = document.getElementById(id);
        if (!row) return;
        let li = row.parentElement;
        while (li && !li.classList.contains("ftree")) { if (li.tagName === "LI") li.classList.remove("closed"); li = li.parentElement; }
        row.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
        row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash");
      }

      /* ---- explode / assemble ---- */
      const E = kids.map(() => 1);
      const zAt = (i) => { let z = 0; for (let j = n - 1; j > i; j--) z += th[j] + GAP0 + (GAP - GAP0) * E[j]; return z; };
      function paint() {
        layers.forEach((g, i) => { g.setAttribute("transform", `translate(0 ${(-zAt(i)).toFixed(2)})`); g.style.setProperty("--e", E[i].toFixed(3)); });
        const zt = n ? zAt(0) + th[0] : 0;
        [[0, D], [W, D], [W, 0]].forEach(([x, y], q) => {
          const [x1, y1] = P(x, y, 0), [x2, y2] = P(x, y, zt);
          guides[q].setAttribute("x1", x1); guides[q].setAttribute("y1", y1); guides[q].setAttribute("x2", x2); guides[q].setAttribute("y2", y2);
        });
        gGuide.style.opacity = (Math.max(0, ...E) * 0.9).toFixed(2);
      }
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      let anim = null;
      function go(to, stagger, then) {
        seg.querySelector('[data-v="1"]').setAttribute("aria-pressed", to ? "true" : "false");
        seg.querySelector('[data-v="0"]').setAttribute("aria-pressed", to ? "false" : "true");
        if (REDUCED) { E.fill(to); paint(); if (then) then(); return; }
        const from = E.slice(), t0 = performance.now(), DUR = 900, ST = stagger == null ? 60 : stagger;
        const my = anim = {};
        (function frame(now) {
          if (anim !== my || !document.body.contains(svg)) return;
          let done = true;
          E.forEach((_, i) => {
            const k = Math.min(1, Math.max(0, (now - t0 - (to ? i : n - 1 - i) * ST) / DUR));
            if (k < 1) done = false;
            E[i] = from[i] + (to - from[i]) * ease(k);
          });
          paint();
          if (!done) requestAnimationFrame(frame); else if (then) then();
        })(t0);
      }

      /* ---- selection and the guided tour ---- */
      let sel = -1, touring = !REDUCED, tourT = 0, paused = false;
      function select(i) {
        if (i === sel || !layers[i]) return;
        sel = i;
        layers.forEach((g, j) => g.classList.toggle("sel", j === i));
        svg.classList.add("trace");
        renderDetail(kids[i], i);
        read.textContent = `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")} · ${nameOf(kids[i])}`;
      }
      function setTour(on) {
        touring = on && !REDUCED;
        const tb = seg.querySelector('[data-v="tour"]');
        tb.setAttribute("aria-pressed", touring ? "true" : "false");
        tb.innerHTML = (touring ? "❚❚ " : "▶ ") + esc(t(A.tour));
        clearTimeout(tourT);
        if (touring) tick();
      }
      function tick() {
        clearTimeout(tourT);
        tourT = setTimeout(() => {
          if (!document.body.contains(svg)) return;
          if (touring && !paused) select((sel + 1) % n);
          tick();
        }, 4200);
      }
      seg.addEventListener("click", (e) => {
        const x = e.target.closest("[data-v]"); if (!x) return;
        if (x.dataset.v === "tour") setTour(!touring);
        else go(+x.dataset.v);
      });
      /* pause the tour while the pointer is inside the figure */
      p.addEventListener("mouseenter", () => { paused = true; });
      p.addEventListener("mouseleave", () => { paused = false; });
      layers.forEach((g, i) => {
        g.addEventListener("mouseenter", () => select(i));
        g.addEventListener("focus", () => select(i));
        g.addEventListener("click", () => { setTour(false); jumpTo(rowOf(g._k)); });
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTour(false); jumpTo(rowOf(g._k)); } });
      });

      /* ---- start: assembled, then explode and begin the tour once in view ---- */
      if (!n) return;
      if (REDUCED) { paint(); select(0); setTour(false); return; }
      E.fill(0); paint(); select(0);
      const start = () => go(1, 80, () => setTour(true));
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((ents) => { if (ents.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(start, 200); } }, { threshold: 0.3 });
        requestAnimationFrame(() => io.observe(svg));
      } else start();
      touring = false;
    });
  }

  /* ---------- FIG: daily development, from your repo to production ---------- */
  let relTimer = 0;
  function figRelease() {
    const f = HB.FIGS.release;
    const ACT = { dev: "var(--g-login)", auto: "var(--g-ext)", sched: "var(--g-data)" };
    return figWrap(f, HB.UI.hintRelease, (p, read, note) => {
      const svg = S("svg", { viewBox: "0 0 920 330", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-rel")]));
      /* legend */
      Object.keys(ACT).forEach((k, i) => {
        const g = S("g", { transform: `translate(${20 + i * 170} 8)` });
        g.appendChild(S("circle", { cx: 5, cy: 0, r: 4, style: `fill:${ACT[k]}` }));
        g.appendChild(S("text", { class: txtCls("fx-lab"), x: 16, y: 4 }, t(f.actors[k])));
        svg.appendChild(g);
      });
      const W = 230, H = 72;
      const pos = [[20, 44], [345, 44], [670, 44], [670, 230], [345, 230], [20, 230]];
      ["M250 80H343", "M575 80H668", "M785 116V228", "M670 266H577", "M345 266H252"].forEach((d) =>
        svg.appendChild(S("path", { class: "fx-line", d, "marker-end": "url(#mk-rel)" })));
      const nodes = f.steps.map((s, i) => {
        const g = boxNode(pos[i][0], pos[i][1], W, H, t(s.t), t(s.s), { num: "0" + (i + 1), stroke: ACT[s.a], cls: s.a === "sched" ? "fx-main" : "" });
        g.appendChild(S("circle", { cx: W - 14, cy: 13, r: 4, style: `fill:${ACT[s.a]}` }));
        if (s.a === "auto") g.querySelector(".fx-box").setAttribute("stroke-dasharray", "5 4");
        svg.appendChild(g);
        return g;
      });
      const travel = S("path", { d: "M135 80H460H785V266H460H135", fill: "none", stroke: "none" });
      svg.appendChild(travel);
      const dot = S("circle", { r: 5, fill: "var(--lit)", style: "filter:drop-shadow(0 0 6px rgba(255,255,255,.7))" });
      svg.appendChild(dot);
      p.appendChild(svg);
      const stops = [0, 325, 650, 836, 1161, 1486];
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      const setStep = (k) => {
        nodes.forEach((g, j) => g.classList.toggle("on", j === k));
        read.textContent = `0${k + 1} / 06 · ${t(f.steps[k].t)}`;
        note.textContent = t(f.steps[k].d);
      };
      const place = (len) => { const pt = travel.getPointAtLength(len); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); };
      requestAnimationFrame(() => place(0));
      setStep(0);
      let hold = -1;
      nodes.forEach((g, k) => {
        g.style.cursor = "pointer";
        g.addEventListener("mouseenter", () => { hold = k; setStep(k); place(stops[k]); });
        g.addEventListener("mouseleave", () => { hold = -1; });
      });
      if (REDUCED) return;
      const my = ++relTimer;
      let i = 0, tStart = null, phase = "hold";
      const HOLD = 1700, MOVE = 1000;
      function frame(ts) {
        if (my !== relTimer || !document.body.contains(svg)) return;
        if (hold >= 0) { i = hold; phase = "hold"; tStart = ts; requestAnimationFrame(frame); return; }
        if (tStart == null) tStart = ts;
        const dt = ts - tStart;
        if (phase === "hold") { place(stops[i]); if (dt > HOLD) { phase = "move"; tStart = ts; } }
        else if (i === stops.length - 1) { i = 0; phase = "hold"; tStart = ts; setStep(0); place(0); }
        else {
          const k = Math.min(1, dt / MOVE);
          place(stops[i] + (stops[i + 1] - stops[i]) * ease(k));
          if (k >= 1) { i += 1; phase = "hold"; tStart = ts; setStep(i); }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- _shared/ contents as cards that open for detail ---------- */
  function sharedCards() {
    const root = decorate(HB.TREES.SHARED, null, null);
    const U = HB.MAP ? HB.MAP.UI : null;
    const box = el("div", { class: "shcards" });
    (root.c || []).forEach((k) => {
      const from = (k.from || []).map((f) => `<code>&lt;app&gt;-main/${esc(f)}</code>`).join(" + ");
      const how = k.how === "copy" ? t(U ? U.copied : L0("copied as is", "原样复制")) : k.how ? t(k.how) : "";
      const card = el("details", { class: "shcard" });
      card.innerHTML = `<summary><span class="shn">_shared/${esc(t(k.n))}</span>` +
        (from ? `<span class="shs">← ${from}<br><em>${esc(how)}</em></span>` : "") + `<span class="shx" aria-hidden="true"></span></summary>` +
        `<div class="shb"><p>${md(t(k.d))}</p><p class="shro">${esc(t(HB.UI.sharedOpen))}</p></div>`;
      box.appendChild(card);
    });
    return box;
  }


  const FIGS = { release: figRelease, tree: () => figTree("full"), map: figMap, flow: figFlow, switch: figSwitch, pipe: figPipe };

  /* ---------- blocks ---------- */
  let hCount = 0;
  function block(b) {
    if (b.svg) { const d = el("div", { class: "flow-fig" }); d.innerHTML = t(b.svg); return d; }
    if (b.p) return el("p", null, md(t(b.p)));
    if (b.h) return el("h3", { id: "h-" + (++hCount) }, md(t(b.h)));
    if (b.note) return el("div", { class: "note" }, md(t(b.note)));
    if (b.ul || b.ol) {
      const list = el(b.ul ? "ul" : "ol");
      (b.ul || b.ol).forEach((x) => list.appendChild(el("li", null, md(t(x)))));
      return list;
    }
    if (b.table) {
      const wrap = el("div", { class: "tbl" });
      const head = b.table.head.map((h) => `<th>${md(t(h))}</th>`).join("");
      const rows = b.table.rows.map((r) => "<tr>" + r.map((c) => `<td>${md(t(c))}</td>`).join("") + "</tr>").join("");
      wrap.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
      return wrap;
    }
    if (b.code) {
      let s = b.code;
      for (const k in b.vars) s = s.split("{" + k + "}").join(t(b.vars[k]));
      return el("pre", null, esc(s));
    }
    if (b.fig) return FIGS[b.fig]();
    if (b.tree && b.tree !== "SERVER" && !b._plain) {
      const frag = document.createDocumentFragment();
      frag.appendChild(figAnat(b));
      frag.appendChild(block(Object.assign({}, b, { _plain: true })));
      return frag;
    }
    if (b.tree) {
      if (b.tree === "MAIN") {
        const root = MAIN();
        if (b.node) return folderTree(hubByName(b.node), { srcTags: true, mainIds: true });
        return folderTree(root, { srcTags: true, mainIds: true, maxDepth: b.depth, hubLinks: true });
      }
      const pre = { SHARED: "sh-", VIS_REPO: "vis-", LOGIN_REPO: "login-", FEATURE_REPO: "feat-", DATA_REPO: "data-", SERVER: "srv-" }[b.tree];
      const root = decorate(HB.TREES[b.tree], null, null);
      return folderTree(root, { prefix: pre, openDepth: b.tree === "SERVER" || b.tree === "SHARED" ? 9 : 1 });
    }
    if (b.shared) return sharedCards();
    if (b.routeFlow) return routeFlow();
    if (b.legend) {
      const Lg = el("div", { class: "legend" });
      Lg.innerHTML = `<div class="lk">${esc(t(HB.UI.legendSource))}</div><div class="row">${["main", "vis", "login", "feature", "data", "gen"].map(tagHTML).join("")}</div>` +
        `<div class="lk">${esc(t(HB.UI.legendShare))}</div><div class="row">${["yes", "part", "no"].map(tagHTML).join("")}</div>`;
      return Lg;
    }
    if (b.parts) {
      const wrap = el("div", { class: "tbl" });
      const rows = HB.PART_ROWS.map(([g, num, name, holds, owner]) => {
        const ch = HB.HUB_CHAPTER[g];
        const cp = HB.COPY_OF[g];
        const src = cp ? `<span class="copytag" style="--ink:var(--g-${g})">${esc(t(HB.UI.copyTag))} ← ${esc(cp)}</span>`
          : `<span class="srcown">${esc(t(g === "app" ? HB.UI.srcGen : HB.UI.srcMain))}</span>`;
        return `<tr${cp ? ' class="iscopy"' : ""}><td><span class="pdot" style="background:var(--g-${g})"></span><span class="mono">${num}</span></td>` +
          `<td><code>${esc(t(name))}</code></td><td>${src}</td><td>${esc(t(holds))}</td><td>${esc(t(owner))}</td><td><a href="#/${ch}">${ch} →</a></td></tr>`;
      }).join("");
      const head = [L0("#", "#"), L0("Part", "部分"), HB.UI.srcCol, L0("Holds", "内容"), L0("Owned by", "负责"), L0("Chapter", "章节")].map((h) => `<th>${esc(t(h))}</th>`).join("");
      wrap.innerHTML = `<table class="parts"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
      return wrap;
    }
    if (b.rules) {
      const R = el("div", { class: "rules" });
      b.rules.forEach((grp) => {
        const d = el("div");
        d.innerHTML = `<h4>${esc(t(grp.h))}</h4><ol>${grp.items.map((x) => `<li>${md(t(x))}</li>`).join("")}</ol>`;
        R.appendChild(d);
      });
      return R;
    }
    return document.createTextNode("");
  }

  /* ---------- hierarchical table of contents ---------- */
  function tocHTML(mode, current) {
    const chLink = (c) => {
      const rel = ROLE !== "all" && c.who.includes(ROLE);
      const dim = ROLE !== "all" && !rel;
      return `<li class="tc${c.id === current ? " on" : ""}${rel ? " rel" : ""}${dim ? " dim" : ""}"><a href="#/${c.id}"><span class="tn">${c.id}</span><span class="tt">${esc(t(c.title))}</span></a></li>`;
    };
    if (mode === "cover") {
      /* one row per part: number and intro on the left, its chapters on the right */
      return `<ol class="toc-tree cover-toc">` + HB.PARTS.map((p) =>
        `<li class="cp"><div class="cp-head"><span class="cp-num">${p.id === "A" ? "A" : "0" + p.id}</span>` +
        `<div><p class="cp-kind">${esc(partLabel(p))}</p><h3 class="cp-title">${esc(t(p.title))}</h3><p class="cp-intro">${md(t(p.intro))}</p></div></div>` +
        `<ol class="cp-chs">${p.chapters.map(chLink).join("")}</ol></li>`).join("") + "</ol>";
    }
    return `<ol class="toc-tree">` + HB.PARTS.map((p) => {
      const inPart = current && current.split(".")[0] === p.id;
      return `<li class="tp${inPart ? " in" : ""}"><div class="tp-head"><span class="tp-num">${p.id}</span><span class="tp-title">${esc(t(p.title))}</span></div>` +
        `<ol class="tcs">${p.chapters.map(chLink).join("")}</ol></li>`;
    }).join("") + "</ol>";
  }
  function roleBar() {
    const keys = Object.keys(HB.UI.roles);
    return `<div class="rolebar"><span class="rk">${esc(t(HB.UI.readFor))}</span><div class="seg roles" role="group">` +
      keys.map((k) => `<button type="button" data-role="${k}" aria-pressed="${k === ROLE ? "true" : "false"}">${esc(t(HB.UI.roles[k]))}</button>`).join("") +
      `</div>${ROLE !== "all" ? `<p class="rnote">${esc(t(HB.UI.roleNote))}</p>` : ""}</div>`;
  }

  /* ---------- views ---------- */
  function renderCover() {
    const app = $("#app");
    app.className = "cover";
    app.innerHTML = `
      <section class="hero2">
        <div class="hero2-text">
          <p class="kicker">${esc(t(HB.UI.kicker))}</p>
          <h1>${esc(t(HB.UI.title))}</h1>
          <p class="lede">${md(t(HB.UI.lede))}</p>
          <div class="hero2-actions">
            <a class="start" href="#/1.1">${esc(t(HB.UI.start))}</a>
            <a class="ghost" href="#contents">${esc(t(HB.UI.contentsLong))} ↓</a>
          </div>
          <dl class="meta">
            <div><dt>${esc(t(HB.UI.author))}</dt><dd>${esc(HB.UI.authorName)}</dd></div>
            <div><dt>${esc(t(HB.UI.license))}</dt><dd>${esc(HB.UI.licenseText)}</dd></div>
            <div><dt>${esc(LANG === "zh" ? "版本" : "Edition")}</dt><dd>${esc(t(HB.UI.version))}</dd></div>
          </dl>
        </div>
        <div class="hero2-map"></div>
      </section>
      <section class="contents2" id="contents">
        <div class="contents2-head">
          <h2>${esc(t(HB.UI.contentsLong))}</h2>
          ${roleBar()}
        </div>
        ${tocHTML("cover")}
      </section>`;
    $(".hero2-map", app).appendChild(coverMap());
    $(".ghost", app).addEventListener("click", (e) => { e.preventDefault(); $("#contents").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); });
  }

  function renderChapter(id, rowId) {
    const c = chapterById(id);
    if (!c) { renderCover(); return; }
    const idx = CHAPTERS.indexOf(c);
    const prev = CHAPTERS[idx - 1], next = CHAPTERS[idx + 1];
    const app = $("#app");
    app.className = "chapter";
    hCount = 0;
    app.innerHTML = `
      <div class="layout">
        <nav class="toc" aria-label="Contents">
          <a class="toc-cover" href="#/">← ${esc(t(HB.UI.cover))}</a>
          ${roleBar()}
          ${tocHTML("side", id)}
        </nav>
        <article class="sec">
          <p class="crumb"><a href="#/">${esc(t(HB.UI.cover))}</a><i>/</i>${esc(partLabel(c.part))} · ${esc(t(c.part.title))}<i>/</i>${c.id}</p>
          <p class="sec-num">${c.id}</p>
          <h2>${md(t(c.title))}</h2>
          <div class="inthis"></div>
          <div class="body"></div>
          <nav class="pn">
            ${prev ? `<a class="pv" href="#/${prev.id}"><span>← ${esc(t(HB.UI.prev))}</span>${prev.id} ${esc(t(prev.title))}</a>` : `<a class="pv" href="#/"><span>← ${esc(t(HB.UI.cover))}</span>${esc(t(HB.UI.title))}</a>`}
            ${next ? `<a class="nx" href="#/${next.id}"><span>${esc(t(HB.UI.next))} →</span>${next.id} ${esc(t(next.title))}</a>` : ""}
          </nav>
        </article>
      </div>`;
    const body = $(".body", app);
    c.blocks.forEach((b) => body.appendChild(block(b)));
    const hs = Array.from(body.querySelectorAll("h3"));
    const inthis = $(".inthis", app);
    if (hs.length >= 2) {
      inthis.innerHTML = `<span class="ik">${esc(t(HB.UI.inThis))}</span>` + hs.map((h) => `<button type="button" data-to="${h.id}">${h.textContent}</button>`).join("");
      inthis.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) document.getElementById(b.dataset.to).scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" }); });
    } else inthis.remove();
    if (rowId) {
      const row = document.getElementById(rowId);
      if (row) {
        let li = row.parentElement;
        while (li && !li.classList.contains("ftree")) { if (li.tagName === "LI") li.classList.remove("closed"); li = li.parentElement; }
        setTimeout(() => { row.scrollIntoView({ block: "center" }); row.classList.add("flash"); }, 30);
        return;
      }
    }
    window.scrollTo(0, 0);
  }

  /* ---------- the six steps from a change to production, as a small looping diagram ---------- */
  function routeFlow() {
    const F = HB.FIGS.release, A = HB.MAP.ROUTE_WHO;
    const wrap = el("figure", { class: "mp-route" });
    const svg = S("svg", { viewBox: "0 0 760 250", role: "img", "aria-label": t(F.title) });
    const defs = S("defs");
    const m = S("marker", { id: "mr-a", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
    m.appendChild(S("path", { d: "M0 1L9 5L0 9", fill: "none", stroke: "var(--hi)", "stroke-width": 1.4 }));
    defs.appendChild(m); svg.appendChild(defs);
    const W = 200, H = 66, pos = [[20, 14], [280, 14], [540, 14], [540, 170], [280, 170], [20, 170]];
    ["M222 47H278", "M482 47H538", "M640 82V168", "M538 203H482", "M278 203H222"].forEach((d) =>
      svg.appendChild(S("path", { class: "mf-up", d, "marker-end": "url(#mr-a)" })));
    const nodes = F.steps.map((st, i) => {
      const [x, y] = pos[i];
      const g = S("g", { class: "mr-node" + (st.a === "auto" ? " auto" : "") });
      g.appendChild(S("rect", { x, y, width: W, height: H, rx: 6 }));
      g.appendChild(S("text", { class: "mr-n", x: x + 12, y: y + 18 }, "0" + (i + 1)));
      g.appendChild(S("text", { class: txtCls("mr-w"), x: x + W - 12, y: y + 18 }, t(A[st.a])));
      g.appendChild(S("text", { class: txtCls("mr-t"), x: x + W / 2, y: y + 44 }, t(st.t)));
      svg.appendChild(g);
      return g;
    });
    const track = "M120 14H380H640V170H380H120";
    const dot = S("circle", { class: "mf-dot", r: 4.5 });
    svg.appendChild(dot);
    wrap.appendChild(svg);
    const travel = S("path", { d: track, fill: "none", stroke: "none" });
    svg.appendChild(travel);
    const stops = [0, 260, 520, 676, 936, 1196];
    const place = (len) => { const p = travel.getPointAtLength(len); dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y); };
    const on = (k) => nodes.forEach((g, j) => g.classList.toggle("on", j === k));
    requestAnimationFrame(() => { place(0); on(0); });
    if (REDUCED) return wrap;
    let i = 0, t0 = null, moving = false, seen = false;
    requestAnimationFrame(function frame(ts) {
      /* keep running while the diagram is on the page; stop once it has been replaced */
      if (svg.isConnected) seen = true;
      else if (seen) return;
      if (t0 === null) t0 = ts;
      const dt = ts - t0;
      if (!moving && dt > 1300) { moving = true; t0 = ts; }
      else if (moving) {
        if (i === stops.length - 1) { i = 0; moving = false; t0 = ts; place(0); on(0); }
        else {
          const k = Math.min(1, dt / 800), e = 1 - Math.pow(1 - k, 3);
          place(stops[i] + (stops[i + 1] - stops[i]) * e);
          if (k >= 1) { i++; moving = false; t0 = ts; on(i); }
        }
      }
      requestAnimationFrame(frame);
    });
    return wrap;
  }

  /* ---------- idle panel: where each part comes from, as a flow diagram ---------- */
  function flowMap() {
    const F = HB.MAP.FLOW;
    const wrap = el("figure", { class: "mp-flow" });
    const svg = S("svg", { viewBox: "0 0 760 500", role: "img", "aria-label": t(F.title) });
    const defs = S("defs");
    [["mf-a", "var(--hi)"], ["mf-b", "var(--muted)"]].forEach(([id, c]) => {
      const m = S("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      m.appendChild(S("path", { d: "M0 1L9 5L0 9", fill: "none", stroke: c, "stroke-width": 1.4 }));
      defs.appendChild(m);
    });
    svg.appendChild(defs);
    const box = (x, y, w, h, title, sub, cls) => {
      const g = S("g", { class: "mf-node " + (cls || "") });
      g.appendChild(S("rect", { x, y, width: w, height: h, rx: 6 }));
      g.appendChild(S("text", { class: txtCls("mf-t"), x: x + w / 2, y: y + (sub ? h / 2 - 3 : h / 2 + 5) }, title));
      if (sub) g.appendChild(S("text", { class: txtCls("mf-s"), x: x + w / 2, y: y + h / 2 + 16 }, sub));
      svg.appendChild(g);
      return g;
    };
    const label = (x, y, s, cls, anchor) => svg.appendChild(S("text", { class: txtCls("mf-l " + (cls || "")), x, y, "text-anchor": anchor || "middle" }, s));
    /* four sub-repos */
    const W = 168, GAP = 18, X0 = (760 - (4 * W + 3 * GAP)) / 2, TY = 10, TH = 62;
    const subs = F.subs.map((r, i) => {
      const x = X0 + i * (W + GAP);
      box(x, TY, W, TH, r.repo, t(r.who));
      return x + W / 2;
    });
    /* main */
    const MX = 40, MY = 176, MW = 680, MH = 132;
    const mg = box(MX, MY, MW, MH, "<app>-main", "", "main");
    mg.querySelector(".mf-t").setAttribute("y", MY + 26);
    label(MX + MW / 2, MY + 46, t(F.mainWho), "mf-s");
    /* inside main: what it holds */
    const rows = [[F.copied, F.copiedList], [F.own, F.ownList], [F.gen, F.genList]];
    rows.forEach(([k, v], i) => {
      const y = MY + 74 + i * 20;
      label(MX + 24, y, t(k), "mf-k", "start");
      label(MX + 190, y, t(v), "mf-v", "start");
    });
    /* arrows between sub-repos and main */
    subs.forEach((cx, i) => {
      const up = `M${cx - 14} ${MY - 2}V${TY + TH + 4}`;
      const down = `M${cx + 14} ${TY + TH + 4}V${MY - 2}`;
      svg.appendChild(S("path", { class: "mf-up", d: `M${cx - 14} ${TY + TH + 4}V${MY - 4}`, "marker-end": "url(#mf-a)" }));
      svg.appendChild(S("path", { class: "mf-down", d: `M${cx + 14} ${MY - 4}V${TY + TH + 6}`, "marker-end": "url(#mf-b)" }));
      if (!REDUCED) {
        const dot = S("circle", { class: "mf-dot", r: 3.2 });
        dot.appendChild(S("animateMotion", { dur: "2.4s", begin: `${i * 0.35}s`, repeatCount: "indefinite", path: `M${cx - 14} ${TY + TH + 4}V${MY - 4}` }));
        svg.appendChild(dot);
      }
    });
    /* key for the two kinds of arrow */
    const KY = 478;
    svg.appendChild(S("path", { class: "mf-up", d: `M60 ${KY - 4}H100`, "marker-end": "url(#mf-a)" }));
    label(110, KY, t(F.upLabel), "mf-l up", "start");
    svg.appendChild(S("path", { class: "mf-down", d: `M400 ${KY - 4}H440`, "marker-end": "url(#mf-b)" }));
    label(450, KY, t(F.downLabel), "mf-l", "start");
    /* main -> staging -> production */
    const BY = 360, BH = 56, BW = 220;
    const sx = 60, px = 760 - 60 - BW;
    box(sx, BY, BW, BH, t(F.staging), t(F.stagingWhen));
    box(px, BY, BW, BH, t(F.prod), t(F.prodWhen), "prod");
    svg.appendChild(S("path", { class: "mf-up", d: `M${sx + BW / 2} ${MY + MH + 2}V${BY - 4}`, "marker-end": "url(#mf-a)" }));
    svg.appendChild(S("path", { class: "mf-up", d: `M${sx + BW + 4} ${BY + BH / 2}H${px - 4}`, "marker-end": "url(#mf-a)" }));
    label((sx + BW + px) / 2, BY + BH / 2 - 8, t(F.checkLabel), "mf-l");
    wrap.appendChild(svg);
    return wrap;
  }

  /* ---------- single page: the main repo tree with an explanation panel ---------- */
  const CH_REF = [/\s*\((?:see )?(?:chapter|Chapter|ch\.) ?[\dA]+(?:\.\d+)?(?:[–-][\d.]+)?\)/g, /\s*（见\s*[\dA]+(?:\.\d+)?(?:[–-][\d.]+)?）/g, /（[\dA]\.\d）/g];
  function scrub(node) {
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach((n) => { let s = n.nodeValue; CH_REF.forEach((r) => { s = s.replace(r, ""); }); if (s !== n.nodeValue) n.nodeValue = s; });
  }
  const shortNote = (d) => {
    const s = t(d).replace(/\*\*|`/g, "");
    let f = s.split(/(?<=\.)\s+|(?<=。)/)[0].replace(/[.。]$/, "");
    CH_REF.forEach((r) => { f = f.replace(r, ""); });
    const cut = LANG === "zh" ? 30 : 62;
    return f.length > cut ? f.slice(0, cut - 1) + "…" : f;
  };

  /* ---------- architecture diagram: repos, main, staging, production, with the six steps on it ---------- */
  /* <app>-main as an exploded smartwatch */
  function mainAnatomy() {
    const W = HB.MAP.WATCH, U = HB.MAP.UI;
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, at, parent) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; };
    /* each part is a 140 x 140 watch-shaped plate drawn flat, then tilted into an axonometric view */
    /* each part is a 140 x 140 plate drawn flat, then tilted into an axonometric view, like a product teardown */
    const E = 172, Q = 140, M3 = `matrix(.86 .25 -.86 .25 ${E} 0)`, GAPY = 37, TOP = 2, CLOSED = 92;
    const wrap = el("div", { class: "an" });
    wrap.innerHTML = `<div class="an-stage"></div><div class="an-side"><div class="an-scenes"></div>
      <div class="an-cap" aria-live="polite"><b></b><p></p></div>
      <div class="an-ctl"><button type="button" data-a="prev"></button><button type="button" data-a="play"></button><button type="button" data-a="next"></button><span class="an-n"></span></div></div>`;
    const scenes = $(".an-scenes", wrap);
    W.scenes.forEach((sc, i) => { const sp = el("span", { "data-i": i }); sp.textContent = t(sc); scenes.appendChild(sp); });
    const svg = mk("svg", { viewBox: "0 0 600 316", class: "an-svg", role: "img", "aria-label": t(HB.MAP.UI.viewing) + " <app>-main" });
    $(".an-stage", wrap).appendChild(svg);
    const defs = mk("defs", {}, svg);
    const grad = (id, stops, x2 = 1, y2 = 1) => { const g = mk("linearGradient", { id, x1: 0, y1: 0, x2, y2 }, defs); stops.forEach(([o, c]) => mk("stop", { offset: o, "stop-color": c }, g)); };
    grad("wt-metal", [[0, "#d9dce1"], [.45, "#8a8f98"], [1, "#4a4e55"]]);
    grad("wt-metal-dark", [[0, "#6d7178"], [1, "#2c2e33"]]);
    grad("wt-gold", [[0, "#7a6434"], [.5, "#4d3f22"], [1, "#2e2614"]]);
    grad("wt-board", [[0, "#2a2d31"], [1, "#16181b"]]);
    grad("wt-glass-g", [[0, "#22252b"], [.5, "#07080a"], [1, "#000"]]);
    grad("wt-cell", [[0, "#b9bdc4"], [1, "#5b5f66"]]);
    grad("wt-band", [[0, "#2d3646"], [1, "#151a22"]]);
    const parts = {}, N = W.layers.length;
    const sq = (g, inset, rx, at) => mk("rect", Object.assign({ x: inset, y: inset, width: Q - inset * 2, height: Q - inset * 2, rx }, at), g);
    /* the side of a plate: the same shape pushed down by its thickness */
    const slab = (g, depth, inset, rx, fill) => {
      for (let k = depth; k > 0; k -= 2) { const s = mk("g", { transform: `translate(0 ${k}) ${M3}` }, g); sq(s, inset, rx, { fill, class: "wt-edge" }); }
      const top = mk("g", { transform: M3, class: "wt-body" }, g);
      return top;
    };
    const art = {
      vis(g) {
        const top = slab(g, 6, 2, 30, "#1c1d20");
        sq(top, 2, 30, { fill: "url(#wt-glass-g)", class: "wt-plate" });
        sq(top, 10, 23, { fill: "#030303", class: "wt-face" });
        mk("text", { x: 70, y: 66, class: "wt-time" }, top).textContent = "10:09";
        mk("text", { x: 70, y: 66, class: "wt-screen" }, top).textContent = t(U.screen);
        mk("rect", { x: 46, y: 22, width: 48, height: 7, rx: 3.5, class: "wt-pill" }, top);
        [[34, 96, "#e5484d"], [58, 104, "#7aa2ff"], [82, 104, "#46a758"], [106, 96, "#f5d90a"]].forEach(([cx, cy, c]) => {
          mk("circle", { cx, cy, r: 8, fill: "none", stroke: c, "stroke-width": 2.2, class: "wt-comp" }, top);
        });
      },
      feat(g) {
        const top = slab(g, 8, 6, 26, "url(#wt-metal-dark)");
        sq(top, 6, 26, { fill: "url(#wt-board)", class: "wt-plate" });
        sq(top, 14, 20, { fill: "none", class: "wt-mark" });
        [[22, 24, 40, 28], [70, 24, 48, 28], [22, 60, 28, 56], [56, 60, 30, 26], [92, 60, 26, 56], [56, 92, 30, 24]].forEach(([x, y, w, h], k) =>
          mk("rect", { x, y, width: w, height: h, rx: 4, class: "wt-mod" + (k === 3 ? " hot" : "") }, top));
      },
      app(g) {
        const top = slab(g, 4, 10, 22, "#3a301a");
        sq(top, 10, 22, { fill: "url(#wt-gold)", class: "wt-plate" });
        [[30, 30, 34, 34], [74, 34, 26, 18], [78, 64, 30, 30], [32, 78, 22, 26]].forEach(([x, y, w, h]) => mk("rect", { x, y, width: w, height: h, rx: 2, class: "wt-chip" }, top));
        ["M64 47H74", "M54 91H78", "M93 52V64", "M47 64V78", "M20 112H120", "M112 20V112"].forEach((d) => mk("path", { d, class: "wt-trace" }, top));
        [[64, 47], [54, 91], [93, 64], [47, 78], [112, 112]].forEach(([cx, cy]) => mk("circle", { cx, cy, r: 2.2, class: "wt-via" }, top));
      },
      data(g) {
        const top = slab(g, 4, 30, 10, "#202226");
        sq(top, 30, 10, { fill: "url(#wt-board)", class: "wt-plate" });
        mk("rect", { x: 50, y: 50, width: 40, height: 40, rx: 3, class: "wt-chip big" }, top);
        for (let k = 0; k < 4; k++) { const p = 56 + k * 9.5; [[p, 50, p, 43], [p, 90, p, 97], [50, p, 43, p], [90, p, 97, p]].forEach(([x1, y1, x2, y2]) => mk("line", { x1, y1, x2, y2, class: "wt-pin" }, top)); }
      },
      login(g) {
        const top = slab(g, 4, 6, 26, "#16181c");
        sq(top, 6, 26, { fill: "#101216", class: "wt-plate" });
        [12, 20, 28, 36].forEach((r, k) => mk("circle", { cx: 70, cy: 70, r, class: "wt-print", "stroke-dasharray": k % 2 ? "16 5" : "24 6" }, top));
        mk("circle", { cx: 70, cy: 70, r: 4, class: "wt-print" }, top);
      },
      ext(g) {
        const top = slab(g, 18, 0, 32, "url(#wt-metal)");
        sq(top, 0, 32, { fill: "url(#wt-metal)", class: "wt-plate" });
        sq(top, 8, 26, { fill: "#1a1c20", class: "wt-mark" });
        mk("rect", { x: 40, y: 40, width: 60, height: 60, rx: 12, class: "wt-bt-chip" }, top);
        mk("path", { d: "M58 56L82 76L70 86V44L82 54L58 74", class: "wt-bt" }, top);
      },
    };
    /* the band hangs off the case (the bottom part) */
    const band = (g) => {
      const b = mk("g", { transform: `translate(0 10) ${M3}`, class: "wt-straps" }, g);
      mk("path", { d: "M34 2V-50Q34 -62 46 -62H94Q106 -62 106 -50V2Z", class: "wt-strap" }, b);
      mk("path", { d: "M34 138V214Q34 226 46 226H94Q106 226 106 214V138Z", class: "wt-strap" }, b);
      [176, 196].forEach((v) => mk("circle", { cx: 70, cy: v, r: 3, class: "wt-hole" }, b));
    };
    /* draw bottom part first so upper parts sit on top */
    W.layers.slice().reverse().forEach((ly) => {
      const i = W.layers.indexOf(ly);
      const g = mk("g", { class: "wt-part" + (ly.sub ? " sub" : "") }, svg);
      if (ly.id === "ext") band(g);
      art[ly.id](g);
      if (ly.id === "vis") { const cr = mk("g", { transform: M3 }, g); mk("rect", { x: Q - 2, y: 46, width: 12, height: 20, rx: 4, class: "wt-crown" }, cr); mk("rect", { x: Q - 1, y: 82, width: 6, height: 22, rx: 3, class: "wt-crown" }, cr); }
      const lab = mk("g", { class: "wt-label" }, g);
      const rx = E + .86 * Q, ry = .25 * Q;
      mk("line", { x1: rx + 6, y1: ry, x2: rx + 44, y2: ry, class: "wt-leader" }, lab);
      mk("circle", { cx: rx + 6, cy: ry, r: 2, class: "wt-tip" }, lab);
      mk("text", { x: rx + 52, y: ry - 3, class: "wt-n" }, lab).textContent = t(ly.n);
      mk("text", { x: rx + 52, y: ry + 13, class: "wt-f" }, lab).textContent = t(ly.f);
      parts[ly.id] = { g, i, sub: ly.sub };
    });
    const side = {};
    /* manual (bottom left) and charging dock (bottom right) */
    const docs = mk("g", { class: "wt-side" }, svg);
    mk("path", { d: "M14 286L44 278L70 288L40 297Z", class: "wt-book" }, docs);
    mk("path", { d: "M14 286V291L40 302L70 293V288", class: "wt-book side" }, docs);
    mk("text", { x: 80, y: 287, class: "wt-n sm" }, docs).textContent = t(W.side.docs.n);
    mk("text", { x: 80, y: 303, class: "wt-f" }, docs).textContent = W.side.docs.f;
    side.docs = docs;
    /* assembly line: a short conveyor belt carrying a parts box */
    const dock = mk("g", { class: "wt-side" }, svg);
    mk("path", { d: "M300 284L372 270L412 282L340 296Z", class: "wt-belt" }, dock);
    mk("path", { d: "M300 284V290L340 302L412 288V282L340 296Z", class: "wt-belt side" }, dock);
    [[312, 293], [326, 297], [340, 301]].forEach(([cx, cy]) => mk("ellipse", { cx, cy, rx: 4, ry: 2.4, class: "wt-roller" }, dock));
    mk("path", { d: "M342 276L360 272L372 276L354 280Z", class: "wt-box" }, dock);
    mk("path", { d: "M342 276V284L354 288L372 284V276L354 280Z", class: "wt-box side" }, dock);
    mk("text", { x: 422, y: 282, class: "wt-n sm" }, dock).textContent = t(W.side.flow.n);
    mk("text", { x: 422, y: 298, class: "wt-f" }, dock).textContent = W.side.flow.f;
    side.flow = dock;
    const ship = mk("g", { class: "wt-ship" }, svg);
    mk("text", { x: 372, y: CLOSED + 40, class: "wt-n" }, ship).textContent = "→ " + t(U.tryOn);
    mk("text", { x: 372, y: CLOSED + 64, class: "wt-n" }, ship).textContent = "→ " + t(U.ship);
    const axis = { classList: { toggle() {} } };
    const dot = mk("circle", { r: 5, class: "an-dot done", cx: E, cy: 0 }, svg);
    const yOpen = (i) => TOP + i * GAPY;
    const yClosed = (i) => CLOSED + i * 3;
    let i = 0, timers = [], playing = !(document.documentElement.hasAttribute("data-reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches), timer = null;
    const btn = (a) => $(`[data-a="${a}"]`, wrap);
    btn("prev").textContent = "‹ " + t(U.prev); btn("next").textContent = t(U.next) + " ›";
    const setPlay = () => { btn("play").textContent = playing ? "❚❚ " + t(U.pause) : "▶ " + t(U.play); };
    function place(st) {
      Object.keys(parts).forEach((id) => {
        const P = parts[id];
        let x = 0, y = st.mode === "closed" ? yClosed(P.i) : yOpen(P.i);
        if (st.mode === "incoming" && P.sub) x = 0;
        P.g.style.transform = `translate(${x}px, ${y}px)`;
        P.g.classList.toggle("on", st.on.includes(id));
        P.g.classList.toggle("closed", st.mode === "closed");
        P.g.classList.toggle("arrive", st.mode === "incoming" && P.sub);
      });
      Object.keys(side).forEach((id) => { side[id].classList.toggle("on", st.on.includes(id)); side[id].classList.toggle("hide", st.mode === "closed" && !st.on.includes(id)); });
      svg.classList.toggle("is-closed", st.mode === "closed");
      ship.setAttribute("transform", "translate(40 0)");
      svg.classList.toggle("show-screen", !!st.screen);
      ship.classList.toggle("on", !!st.ship);
      axis.classList.toggle("hide", st.mode === "closed");
    }
    function route(st) {
      timers.forEach(clearTimeout); timers = [];
      dot.classList.add("done");
      if (!st.route) return;
      const cy = (id) => yOpen(parts[id].i) + .25 * Q;
      dot.setAttribute("cy", cy(st.route[0]));
      timers.push(setTimeout(() => dot.classList.remove("done"), 500));
      st.route.forEach((id, k) => timers.push(setTimeout(() => {
        dot.setAttribute("cy", cy(id));
        Object.keys(parts).forEach((pid) => parts[pid].g.classList.toggle("on", pid === id));
      }, 600 + k * 520)));
      timers.push(setTimeout(() => dot.classList.add("done"), 600 + st.route.length * 520 + 200));
    }
    function draw() {
      const st = W.steps[i];
      if (st.mode === "incoming") {
        /* parts start outside on the right, then slide in */
        Object.keys(parts).forEach((id) => { const P = parts[id]; if (P.sub) { P.g.style.transition = "none"; P.g.style.transform = `translate(360px, ${yOpen(P.i)}px)`; P.g.classList.add("arrive"); } });
        void svg.getBoundingClientRect();
        Object.keys(parts).forEach((id) => { parts[id].g.style.transition = ""; });
        requestAnimationFrame(() => place(st));
      } else place(st);
      route(st);
      scenes.querySelectorAll("span").forEach((sp) => sp.classList.toggle("on", +sp.dataset.i === st.scene));
      $(".an-cap b", wrap).textContent = t(st.h);
      $(".an-cap p", wrap).innerHTML = md(t(st.p));
      $(".an-n", wrap).textContent = `${i + 1} / ${W.steps.length}`;
    }
    function go(n) { i = (n + W.steps.length) % W.steps.length; draw(); schedule(); }
    function schedule() {
      clearTimeout(timer);
      if (playing) timer = setTimeout(() => { if (wrap.isConnected) go(i + 1); else schedule(); }, W.steps[i].route ? 5200 : 4200);
    }
    btn("prev").addEventListener("click", () => go(i - 1));
    btn("next").addEventListener("click", () => go(i + 1));
    btn("play").addEventListener("click", () => { playing = !playing; setPlay(); schedule(); });
    scenes.addEventListener("click", (e) => { const sp = e.target.closest("span"); if (sp) go(W.steps.findIndex((x) => x.scene === +sp.dataset.i)); });
    wrap._resume = () => { schedule(); };
    setPlay(); draw(); schedule();
    return wrap;
  }

  function archMap(onPick) {
    const F = HB.MAP.FLOW, steps = HB.FIGS.release.steps;
    const svg = S("svg", { class: "mp-arch-svg", viewBox: "0 0 760 330", role: "img", "aria-label": t(F.title) });
    const defs = S("defs");
    [["ma-a", "var(--hi)"], ["ma-b", "var(--muted)"]].forEach(([id, c]) => {
      const m = S("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      m.appendChild(S("path", { d: "M0 1L9 5L0 9", fill: "none", stroke: c, "stroke-width": 1.4 }));
      defs.appendChild(m);
    });
    svg.appendChild(defs);
    const boxes = {};
    const box = (id, x, y, w, h, title, sub, cls) => {
      const g = S("g", { class: "ma-node " + (cls || ""), "data-repo": id || null, tabindex: id ? 0 : null, role: id ? "button" : null });
      g.appendChild(S("rect", { x, y, width: w, height: h, rx: 6 }));
      g.appendChild(S("text", { class: txtCls("ma-t"), x: x + w / 2, y: y + (sub ? h / 2 - 3 : h / 2 + 5) }, title));
      if (sub) g.appendChild(S("text", { class: txtCls("ma-s"), x: x + w / 2, y: y + h / 2 + 15 }, sub));
      svg.appendChild(g);
      if (id) {
        boxes[id] = g;
        g.addEventListener("click", () => onPick(id));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(id); } });
      }
      return g;
    };
    const badge = (n, x, y) => {
      const g = S("g", { class: "ma-badge", "data-step": n });
      g.appendChild(S("circle", { cx: x, cy: y, r: 10 }));
      g.appendChild(S("text", { x, y: y + 4 }, String(n)));
      svg.appendChild(g);
      return g;
    };
    const line = (d, dashed, mk) => svg.appendChild(S("path", { class: dashed ? "ma-down" : "ma-up", d, "marker-end": `url(#${mk || (dashed ? "ma-b" : "ma-a")})` }));
    /* row 1: the four sub-repos */
    const W = 160, GAP = 16, X0 = 40, TY = 6, TH = 54;
    const ids = ["vis", "login", "data", "feature"];
    const cx = {};
    F.subs.forEach((r, i) => {
      const x = X0 + i * (W + GAP);
      box(ids[i], x, TY, W, TH, r.repo, t(r.who), "sub");
      cx[ids[i]] = x + W / 2;
    });
    /* main */
    const MX = 40, MY = 122, MW = 688, MH = 56;
    box("main", MX, MY, MW, MH, "<app>-main", t(F.mainWho), "main");
    ids.forEach((id) => {
      line(`M${cx[id] - 12} ${TY + TH + 3}V${MY - 3}`);
      line(`M${cx[id] + 12} ${MY - 3}V${TY + TH + 5}`, true);
    });
    /* staging and production */
    const BY = 236, BH = 50, BW = 220, sx = 120, px = 760 - 32 - BW;
    box(null, sx, BY, BW, BH, t(F.staging), t(F.stagingWhen), "stage");
    box(null, px, BY, BW, BH, t(F.prod), t(F.prodWhen), "prod");
    line(`M${sx + BW / 2} ${MY + MH + 3}V${BY - 3}`);
    line(`M${sx + BW + 3} ${BY + BH / 2}H${px - 3}`);
    /* the six steps, placed where they happen */
    const bads = [badge(1, 22, TY + TH / 2), badge(2, 22, (TY + TH + MY) / 2), badge(3, sx + BW / 2 - 22, (MY + MH + BY) / 2),
      badge(4, sx - 16, BY + BH / 2), badge(5, (sx + BW + px) / 2, BY + BH / 2 - 16), badge(6, px + BW + 16 > 750 ? px - 16 : px + BW + 16, BY + BH / 2)];
    /* key */
    const KY = 318;
    svg.appendChild(S("path", { class: "ma-up", d: `M40 ${KY - 4}H74`, "marker-end": "url(#ma-a)" }));
    svg.appendChild(S("text", { class: txtCls("ma-l"), x: 82, y: KY }, t(F.upLabel)));
    svg.appendChild(S("path", { class: "ma-down", d: `M380 ${KY - 4}H414`, "marker-end": "url(#ma-b)" }));
    svg.appendChild(S("text", { class: txtCls("ma-l"), x: 422, y: KY }, t(F.downLabel)));

    /* a dot walks the route, one sub-repo after another */
    const dot = S("circle", { class: "ma-dot", r: 4.5 });
    svg.appendChild(dot);
    const cap = el("p", { class: "mp-step" });
    const setStep = (k) => {
      bads.forEach((b, j) => b.classList.toggle("on", j === k));
      cap.innerHTML = `<b>${esc(t(HB.MAP.UI.step))} ${k + 1}/6 · ${esc(t(steps[k].t))}</b>${esc(t(steps[k].d))}`;
    };
    const legs = (id) => [
      { step: 0, hold: 1300, at: [cx[id] - 12, TY + TH + 3] },
      { step: 1, move: [[cx[id] - 12, TY + TH + 3], [cx[id] - 12, MY - 3]] },
      { step: 2, move: [[sx + BW / 2, MY + MH + 3], [sx + BW / 2, BY - 3]] },
      { step: 3, hold: 1300, at: [sx + BW / 2, BY - 3] },
      { step: 4, move: [[sx + BW + 3, BY + BH / 2], [px - 3, BY + BH / 2]] },
      { step: 5, hold: 1500, at: [px - 3, BY + BH / 2] },
    ];
    let order = 0, plan = legs(ids[0]), li = 0, t0 = null, seen = false;
    const put = (x, y) => { dot.setAttribute("cx", x); dot.setAttribute("cy", y); };
    setStep(0); put(...plan[0].at);
    if (!REDUCED) requestAnimationFrame(function frame(ts) {
      if (svg.isConnected) seen = true; else if (seen) return;
      if (t0 === null) { t0 = ts; setStep(plan[li].step); }
      const leg = plan[li], dt = ts - t0;
      if (leg.hold != null) { put(...leg.at); if (dt > leg.hold) { li++; t0 = null; } }
      else {
        const k = Math.min(1, dt / 900), e = 1 - Math.pow(1 - k, 3);
        const [[x1, y1], [x2, y2]] = leg.move;
        put(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e);
        if (k >= 1) { li++; t0 = null; }
      }
      if (li >= plan.length) { order = (order + 1) % ids.length; plan = legs(ids[order]); li = 0; }
      requestAnimationFrame(frame);
    });
    const wrap = el("div", { class: "mp-arch" });
    wrap.appendChild(svg);
    wrap.appendChild(cap);
    wrap._select = (id) => Object.keys(boxes).forEach((k) => boxes[k].classList.toggle("sel", k === id));
    return wrap;
  }

  let mapPin = null, mapTeam = null, mapRepo = "main";
  function renderMap() {
    const M = HB.MAP, U = M.UI, X = HB.EXPLAIN || {};
    const app = $("#app");
    app.className = "map";
    document.body.classList.add("is-map");
    const bar = $(".bar");
    if (bar) document.documentElement.style.setProperty("--barh", bar.offsetHeight + "px");
    app.innerHTML = `
      <header class="mp-head">
        <h1>${esc(t(HB.UI.title))}</h1>
      </header>
      <div class="mp-grid">
        <aside class="mp-left">
          <div class="mp-arch-slot"></div>
          <div class="mp-explain" aria-live="polite"></div>
        </aside>
        <div class="mp-tree-wrap"><p class="mp-hint"></p><div class="mp-tree" role="tree"></div></div>
      </div>`;
    const explain = $(".mp-explain", app), tree = $(".mp-tree", app), hint = $(".mp-hint", app), wrapEl = $(".mp-tree-wrap", app);
    const arch = archMap((id) => { mapTeam = null; markTeam(null); setRepo(id); });
    $(".mp-arch-slot", app).appendChild(arch);
    let rows = [];
    let anat = null;
    const chip = (label, value) => `<span class="mp-chip"><i>${esc(t(label))}</i>${esc(value)}</span>`;
    const typeOf = (name, kids) => (kids || /\/$/.test(name) ? "dir" : "file");

    /* ---- the tree on the right ---- */
    const addRow = (glyph, label, data, cls) => {
      const r = el("div", { class: "mp-row " + (cls || ""), tabindex: data ? 0 : null, role: data ? "treeitem" : null });
      r.innerHTML = `<span class="mp-g">${esc(glyph)}</span><span class="mp-n">${label}</span>`;
      r._data = data;
      tree.appendChild(r);
      if (data) rows.push(r);
      return r;
    };
    function buildMain() {
      const G = M.GROUPS;
      addRow("", `<b>${esc(M.root.n)}</b>`, { kind: "root", name: M.root.n, path: M.root.n, type: "root", owner: "pm", src: "main", ex: X.root }, "root");
      const walk = (items, prefix, gid, rel, g, lastAll, over) => {
        items.forEach((k, i) => {
          const last = i === items.length - 1 && lastAll, name = t(k.n), path = rel + name, o = over || {};
          const src = o.src || g.src, egid = o.gid || gid;
          addRow(prefix + (last ? "└── " : "├── "), esc(name), { kind: "item", name, path: "<app>-main/" + (o.folder || g.folder || "") + path, type: typeOf(name, k.c && k.c.length),
            owner: o.owner || g.owner, src, d: k.d, info: M.EXTRA[gid + "/" + path] || [],
            ex: X[`${egid}/${path}`] || X[`${egid}:${name}`] || X[`*:${name}`] }, (k.c && k.c.length) || /\/$/.test(name) ? "dir" : "file");
          if (k.c && k.c.length) walk(k.c, prefix + (last ? "    " : "│   "), gid, path, g, true, over);
        });
      };
      G.forEach((g, gi) => {
        const lastGroup = gi === G.length - 1;
        addRow("│", "", null, "gap");
        const gd = { kind: "group", name: t(g.title), path: "<app>-main/" + (g.folder || ""), type: "group", owner: g.owner, src: g.src, d: g.d, info: g.info, ex: X["g" + g.id] };
        const copyRepo = { vis: "vis", login: "login", feature: "feature", data: "data" }[g.src];
        if (g.folder && copyRepo) {
          /* copied from a sub-repo: one folded line with its source; click to open that repo */
          const R = M.REPOS[copyRepo];
          addRow("│   ", `<span class="mp-gid">── ${g.no}</span> <b>${esc(t(g.title))}</b><span class="mp-pull">${esc(t(U.pulled).replace("{r}", R.name))}</span>`,
            Object.assign({}, gd, { type: "dir", openRepo: copyRepo, where: t(U.openRepo).replace("{r}", R.name) }), "ghead folded");
          return;
        }
        addRow("│   ", `<span class="mp-gid">── ${g.no || g.id}</span> ${esc(t(g.title))}`, gd, "ghead");
        walk(g.items, "", g.id, "", g, lastGroup);
      });
    }
    function buildRepo(id) {
      const R = M.REPOS[id], T = HB.TREES[R.tree];
      const shared = HB.TREES.SHARED.c;
      addRow("", `<b>${esc(R.name)}/</b>`, { kind: "root", name: R.name + "/", path: R.name + "/", type: "root", owner: R.owner, ex: X["g" + R.gid] }, "root");
      const walk = (items, prefix, rel, ctx) => {
        items.forEach((k, i) => {
          const last = i === items.length - 1, name = t(k.n), path = rel + name;
          const top = rel === "";
          const isShared = ctx === "shared" || (top && name === "_shared/");
          const only = ctx === "only" || (top && (name === "playground/" || name.startsWith(".github/")));
          let data;
          if (ctx === "shared") {
            const from = (k.from || []).map((f) => "<app>-main/" + f).join(" + ");
            data = { kind: "item", name, path: R.name + "/_shared/" + path, type: typeOf(name, false), owner: "pm",
              where: t(U.fromMain).replace("{f}", from) + (k.how && k.how !== "copy" ? " · " + t(k.how) : ""), ex: { say: k.d }, info: M.EXTRA["shared/" + path] || [] };
          } else if (isShared) {
            data = { kind: "item", name, path: R.name + "/" + path, type: "dir", owner: "pm", where: t(U.fromMain).replace("{f}", "<app>-main"), ex: X["*:_shared/"], info: M.sharedInfo(R.name) };
          } else {
            data = { kind: "item", name, path: R.name + "/" + path, type: typeOf(name, k.c && k.c.length), owner: R.owner,
              where: "",
              ex: X[`${R.gid}/${path}`] || X[`${R.gid}:${name}`] || X[`*:${name}`] || { say: k.d }, info: M.EXTRA[R.gid + "/" + path] || [] };
          }
          addRow(prefix + (last ? "└── " : "├── "), esc(name), data, data.type === "dir" ? "dir" : "file");
          const kids = (isShared && ctx !== "shared" ? shared : k.c || []).filter((x) => !(x.notFor || []).includes(id));
          if (kids && kids.length) walk(kids, prefix + (last ? "    " : "│   "), isShared && ctx !== "shared" ? "" : path, isShared ? "shared" : only ? "only" : ctx);
        });
      };
      walk(T.c, "", "", null);
    }

    /* ---- the explanation area on the left ---- */
    function show(data) {
      explain.classList.remove("in"); void explain.offsetWidth; explain.classList.add("in");
      if (!data) {
        const R = M.REPOS[mapRepo];
        const ex = mapRepo === "main" ? X.root : X["g" + R.gid];
        const isMain = mapRepo === "main";
        explain.innerHTML = `<p class="mp-path">${esc(t(U.viewing))} · ${esc(R.name)} ${esc(t(U.onGithub))}</p>` +
          `<h2>${esc(R.name)}</h2>` +
          (ex ? `<p class="mp-desc">${md(t(ex.say))}</p>` + (ex.eg && !isMain ? `<div class="mp-eg"><b>${esc(t(U.eg))}</b><p>${md(t(ex.eg))}</p></div>` : "") : "") +
          `<p class="mp-tip">${esc(t(U.hint))}</p>`;
        scrub(explain);
        if (isMain) {
          /* main: title line plus the anatomy; it keeps its place when the panel is redrawn */
          explain.innerHTML = `<p class="mp-path">${esc(t(U.viewing))} · ${esc(R.name)}</p>`;
          if (!anat) anat = mainAnatomy();
          explain.appendChild(anat);
          anat._resume();
        }
        return;
      }
      const ex = data.ex;
      const pin = "";
      let where = data.where;
      if (!where && data.src) where = t(M.SRC[data.src].tag);
      const to = M.SHARE_OF[data.path.replace(/^<app>-main\//, "")];
      const tpl = HB.TEMPLATES && HB.TEMPLATES[data.path.replace(/^<app>-main\//, "").replace(/^.*_shared\/(?=AI_README\.md$)/, "").replace(/^.*_shared\/data\.md$/, "docs/data.md")];
      explain.innerHTML = `<p class="mp-path">${esc(data.path)}</p>${pin}<h2>${esc(data.name)}</h2>` +
        `<div class="mp-chips">${chip(U.type, t(U.types[data.type || "file"]))}</div>` +
        (where ? `<p class="mp-where">${esc(where)}</p>` : "") +
        (to ? `<p class="mp-where">→ ${esc(t(U.pushedTo))} _shared/${esc(to.n)}</p>` : "") +
        `<p class="mp-desc">${md(t(ex && ex.say ? ex.say : data.d))}</p>` +
        (ex && ex.eg && !tpl ? `<div class="mp-eg"><b>${esc(t(U.eg))}</b><p>${md(t(ex.eg))}</p></div>` : "") +
        /* 00 Main_docs files: show the template itself instead of an example */
        (tpl ? `<div class="mp-tpl"><b>${esc(t(U.tpl))}</b><div class="mp-doc">${mdDoc(tpl)}</div></div>` : "");
      const info = (data.info || []).filter(Boolean);
      if (info.length) {
        const more = el("details", { class: "mp-more" });
        if (info.some((b) => b.open)) more.open = true;
        more.innerHTML = `<summary>${esc(t(U.more))}</summary>`;
        info.forEach((b) => more.appendChild(block(b)));
        explain.appendChild(more);
      }
      scrub(explain);
    }
    function showTeam(id) {
      const tm = M.TEAMS.find((x) => x.id === id);
      explain.classList.remove("in"); void explain.offsetWidth; explain.classList.add("in");
      explain.innerHTML = `<p class="mp-path">${esc(t(U.team))}</p><h2>${esc(t(M.OWNER[tm.id]))}</h2>`;
      tm.blocks.forEach((b) => explain.appendChild(block(b)));
      scrub(explain);
    }
    const mark = (r) => rows.forEach((x) => x.classList.toggle("on", x === r));
    function bindRows() {
      rows.forEach((r) => {
        r.addEventListener("mouseenter", () => { if (!mapPin) { mark(r); show(r._data); } });
        r.addEventListener("focus", () => { if (!mapPin) { mark(r); show(r._data); } });
        r.addEventListener("click", () => {
          if (r._data.openRepo) { setRepo(r._data.openRepo); return; }
          if (mapPin === r) { mapPin = null; r.classList.remove("pin"); show(r._data); return; }
          if (mapPin) mapPin.classList.remove("pin");
          mapPin = r; r.classList.add("pin"); mark(r); show(r._data);
        });
        r.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); r.click(); } });
      });
    }
    const idle = () => { if (mapTeam) showTeam(mapTeam); else show(null); };
    tree.addEventListener("mouseleave", () => { if (!mapPin) { mark(null); idle(); } });
    explain.addEventListener("click", (e) => { if (e.target.closest(".mp-unpin")) { mapPin.classList.remove("pin"); mapPin = null; mark(null); idle(); } });
    if (!renderMap._esc) {
      renderMap._esc = true;
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mapPin) { mapPin.classList.remove("pin"); mapPin = null; document.querySelectorAll(".mp-row.on").forEach((x) => x.classList.remove("on")); renderMap._idle(); } });
    }
    renderMap._idle = idle;

    function setRepo(id) {
      mapRepo = id; mapPin = null;
      tree.innerHTML = ""; rows = [];
      if (id === "main") buildMain(); else buildRepo(id);
      bindRows();
      arch._select(id);
      hint.innerHTML = `<b>${esc(M.REPOS[id].name)}</b> ${esc(t(U.onGithub))} · ${esc(t(U.pickRepo))}`;
      wrapEl.scrollTop = 0;
      idle();
    }
    const markTeam = (id) => app.querySelectorAll("[data-team]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.team === id ? "true" : "false"));
    mapTeam = null;
    setRepo(mapRepo);
  }

  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [id, rowId] = h.split("/");
    document.documentElement.lang = LANG === "zh" ? "zh-CN" : "en";
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === LANG ? "true" : "false"));
    $("#bar-title").textContent = t(HB.UI.title);
    $("#foot-l").textContent = HB.UI.licenseText + " · " + t(HB.UI.title);
    $("#foot-r").textContent = t(HB.UI.top);
    /* one page: every old chapter link lands on the map */
    document.title = t(HB.UI.title) + " · Sense Institute";
    renderMap();
  }

  function setLang(l) {
    if (l === LANG) return;
    const y = window.scrollY;
    LANG = l;
    try { localStorage.setItem("hb-lang", l); } catch (e) { /* ignore */ }
    try {
      const u = new URL(location.href);
      if (l === "zh") u.searchParams.set("lang", "zh"); else u.searchParams.delete("lang");
      history.replaceState(null, "", u);
    } catch (e) { /* ignore */ }
    route();
    window.scrollTo(0, y);
  }
  function setRole(r) {
    ROLE = r;
    try { localStorage.setItem("hb-role", r); } catch (e) { /* ignore */ }
    const y = window.scrollY;
    document.querySelectorAll(".rolebar").forEach((rb) => { rb.outerHTML = roleBar(); });
    document.querySelectorAll(".toc-tree").forEach((tt) => {
      const cover = tt.classList.contains("cover-toc");
      const cur = (location.hash.replace(/^#\/?/, "").split("/")[0]) || null;
      tt.outerHTML = tocHTML(cover ? "cover" : "side", cur);
    });
    window.scrollTo(0, y);
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("#foot-r")) { e.preventDefault(); window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); return; }
    const b = e.target.closest(".lang button");
    if (b) { setLang(b.dataset.lang); return; }
    const r = e.target.closest("[data-role]");
    if (r) setRole(r.dataset.role);
  });
  window.addEventListener("hashchange", route);
  route();
})();
