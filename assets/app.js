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
      const top = [["vis", 20], ["login", 250], ["fa", 480], ["fb", 710]];
      const W = 190, TY = 18, TH = 62, MY = 186, MH = 74, BY = 370, BH = 62;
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
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 230, y: 118, "text-anchor": "middle" }, t(f.up)));
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 230, y: 138, "text-anchor": "middle" }, t(f.down)));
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
      const tone = (name) => name.startsWith("design") ? "var(--g-vis)" : name.startsWith("data") ? "var(--g-data)" : "var(--g-feat)";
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

  const FIGS = { tree: () => figTree("full"), map: figMap, flow: figFlow, switch: figSwitch, pipe: figPipe };

  /* ---------- blocks ---------- */
  let hCount = 0;
  function block(b) {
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
    if (b.tree) {
      if (b.tree === "MAIN") {
        const root = MAIN();
        if (b.node) return folderTree(hubByName(b.node), { srcTags: true, mainIds: true });
        return folderTree(root, { srcTags: true, mainIds: true, maxDepth: b.depth, hubLinks: true });
      }
      const pre = { SHARED: "sh-", VIS_REPO: "vis-", LOGIN_REPO: "login-", FEATURE_REPO: "feat-", SERVER: "srv-" }[b.tree];
      const root = decorate(HB.TREES[b.tree], null, null);
      return folderTree(root, { prefix: pre, openDepth: b.tree === "SERVER" || b.tree === "SHARED" ? 9 : 1 });
    }
    if (b.legend) {
      const Lg = el("div", { class: "legend" });
      Lg.innerHTML = `<div class="lk">${esc(t(HB.UI.legendSource))}</div><div class="row">${["main", "vis", "login", "feature", "gen"].map(tagHTML).join("")}</div>` +
        `<div class="lk">${esc(t(HB.UI.legendShare))}</div><div class="row">${["yes", "part", "no"].map(tagHTML).join("")}</div>`;
      return Lg;
    }
    if (b.parts) {
      const wrap = el("div", { class: "tbl" });
      const rows = HB.PART_ROWS.map(([g, num, name, holds, owner]) => {
        const ch = HB.HUB_CHAPTER[g];
        return `<tr><td><span class="pdot" style="background:var(--g-${g})"></span><span class="mono">${num}</span></td>` +
          `<td><code>${esc(t(name))}</code></td><td>${esc(t(holds))}</td><td>${esc(t(owner))}</td><td><a href="#/${ch}">${ch} →</a></td></tr>`;
      }).join("");
      const head = [L0("#", "#"), L0("Part", "部分"), L0("Holds", "内容"), L0("Owned by", "负责"), L0("Chapter", "章节")].map((h) => `<th>${esc(t(h))}</th>`).join("");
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
    const cover = mode === "cover";
    return `<ol class="toc-tree${cover ? " cover-toc" : ""}">` + HB.PARTS.map((p) => {
      const chs = p.chapters.map((c) => {
        const rel = ROLE !== "all" && c.who.includes(ROLE);
        const dim = ROLE !== "all" && !rel;
        return `<li class="tc${c.id === current ? " on" : ""}${rel ? " rel" : ""}${dim ? " dim" : ""}"><a href="#/${c.id}"><span class="tn">${c.id}</span><span class="tt">${esc(t(c.title))}</span></a></li>`;
      }).join("");
      const inPart = current && current.split(".")[0] === p.id;
      return `<li class="tp${inPart ? " in" : ""}"><div class="tp-head"><span class="tp-num">${p.id}</span><span class="tp-title">${esc(t(p.title))}</span></div>` +
        (cover ? `<p class="tp-intro">${md(t(p.intro))}</p>` : "") + `<ol class="tcs">${chs}</ol></li>`;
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
      <section class="cover-left">
        <p class="kicker">${esc(t(HB.UI.kicker))}</p>
        <h1>${esc(t(HB.UI.title))}</h1>
        <p class="lede">${md(t(HB.UI.lede))}</p>
        <dl class="meta">
          <dt>${esc(t(HB.UI.author))}</dt><dd>${esc(HB.UI.authorName)}</dd>
          <dt>${esc(t(HB.UI.license))}</dt><dd>${esc(HB.UI.licenseText)}</dd>
          <dt>${esc(LANG === "zh" ? "版本" : "Edition")}</dt><dd>${esc(t(HB.UI.version))}</dd>
        </dl>
        <a class="start" href="#/1.1">${esc(t(HB.UI.start))}</a>
        <div class="cover-toc-wrap">
          <p class="toc-head">${esc(t(HB.UI.contentsLong))}</p>
          ${roleBar()}
          ${tocHTML("cover")}
        </div>
      </section>
      <section class="cover-right"></section>`;
    $(".cover-right", app).appendChild(figTree("cover"));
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

  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [id, rowId] = h.split("/");
    document.documentElement.lang = LANG === "zh" ? "zh-CN" : "en";
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === LANG ? "true" : "false"));
    $("#bar-title").textContent = t(HB.UI.title);
    $("#foot-l").textContent = HB.UI.licenseText + " · " + t(HB.UI.title);
    $("#foot-r").textContent = t(HB.UI.top);
    if (!id) { document.title = t(HB.UI.title) + " · Sense Institute"; renderCover(); window.scrollTo(0, 0); }
    else {
      const c = chapterById(id);
      document.title = (c ? c.id + " " + t(c.title) + " · " : "") + t(HB.UI.title);
      renderChapter(id, rowId);
    }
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
