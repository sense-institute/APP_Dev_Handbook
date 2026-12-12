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
      ["data", 491, "var(--g-data)", "2.4"], ["release", 633, "var(--g-ops)", "2.6"]];
    /* lines first (drawn under nodes) */
    line("M400 86V142", ["overview", "main"]);
    cards.forEach(([k, x], i) => {
      const cx = x + CW / 2, mx = 400 + (cx - 400) * 0.5;
      const sub = i < 3;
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
    bracket(35, 451, C.subs);
    bracket(491, 765, C.own);
    /* nodes */
    node("overview", 230, 22, 340, 64, { n: C.overview, num: "01", ch: "1.1", ink: "var(--strong)" });
    node("main", 140, 142, 520, 94, { n: C.main, num: "02", ch: "2.1", ink: "var(--lit)", cls: "cm-main" });
    cards.forEach(([k, x, ink, ch]) => node(k, x, CY, CW, CH, { n: C[k], ch, ink, stack: k === "feature" }));
    node("collab", 230, 540, 340, 64, { n: C.collab, num: "04", ch: "4.1", ink: "var(--strong)" });
    node("appendix", 230, 660, 340, 64, { n: C.appendix, num: "A", ch: "A.1", ink: "var(--strong)" });
    /* code travelling up from the team repos */
    if (!REDUCED) gLines.querySelectorAll(".cm-line.up").forEach((l, i) => {
      const begin = `${1.6 + i * 0.5}s`;
      const dot = S("circle", { class: "cm-pulse", r: 3.2, visibility: "hidden", style: `--ink:${["var(--g-vis)", "var(--g-login)", "var(--g-feat)"][i]}` });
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

  /* ---------- FIG: anatomy, an exploded isometric view of one folder ---------- */
  let anatSeq = 0;
  function figAnat(b) {
    let root, idOf, inkOf;
    if (b.tree === "MAIN") {
      const m = MAIN();
      root = b.node ? hubByName(b.node) : m;
      idOf = (k) => "m-" + k.key;
      inkOf = (k) => `var(--g-${k.g && k.g !== "root" ? k.g : "root"})`;
    } else {
      root = decorate(HB.TREES[b.tree], null, null);
      const pre = { SHARED: "sh-", VIS_REPO: "vis-", LOGIN_REPO: "login-", FEATURE_REPO: "feat-" }[b.tree];
      idOf = (k) => pre + slug(k.virtual ? "" : t(k.n));
      const ink = { SHARED: "var(--strong)", VIS_REPO: "var(--g-vis)", LOGIN_REPO: "var(--g-login)", FEATURE_REPO: "var(--g-feat)" }[b.tree];
      inkOf = () => ink;
    }
    const kids = root.c || [];
    const isDir = (k) => !!(k.c && k.c.length) || /\/$/.test(t(k.n)) || k.virtual;
    const title = root.virtual ? t(root.label) : (root.hub ? t(root.n) + " · " + t(root.label) : t(root.n));
    const f = { fig: HB.UI.anat.fig, title: L0(title, title), caption: HB.UI.anat.idle };
    return figWrap(f, HB.UI.anat.hint, (p, read, note) => {
      p.classList.add("anat-plate");
      const A = HB.UI.anat;
      const seg = el("div", { class: "seg anat-seg", role: "group" });
      seg.innerHTML = `<button type="button" data-v="1" aria-pressed="true">${esc(t(A.explode))}</button><button type="button" data-v="0" aria-pressed="false">${esc(t(A.assemble))}</button><button type="button" data-v="r">${esc(t(A.replay))} ↻</button>`;
      p.appendChild(seg);

      /* geometry */
      const W = 270, D = 176, C30 = 0.866, S30 = 0.5;
      const TF = 16, TL = 5;                     /* folder / file thickness */
      const n = kids.length;
      const th = kids.map((k) => (isDir(k) ? TF : TL));
      const sumT = th.reduce((a, x) => a + x, 0);
      const GAP = n > 1 ? Math.max(38, Math.min(72, (540 - sumT) / (n - 1))) : 0;
      const GAP0 = 3;
      const OX = 40 + D * C30;
      const span = sumT + GAP * Math.max(0, n - 1);
      const OY = 34 + span;
      const VH = OY + (W + D) * S30 + 26;
      const P = (x, y, z) => [OX + (x - y) * C30, OY + (x + y) * S30 - z];
      const pts = (a) => a.map((q) => q.join(",")).join(" ");
      const LX = OX + W * C30 + 54;

      const svg = S("svg", { viewBox: `0 0 920 ${Math.round(VH)}`, role: "img", "aria-label": title });
      const uid = "an" + (++anatSeq);
      const gGuide = S("g", { class: "an-guides" });
      const gStack = S("g");
      svg.appendChild(gGuide); svg.appendChild(gStack);
      const guides = [0, 1, 2].map(() => { const l = S("line", { class: "an-guide" }); gGuide.appendChild(l); return l; });

      const layers = kids.map((k, i) => {
        const ink = inkOf(k), T = th[i];
        const g = S("g", { class: "an-layer" + (isDir(k) ? "" : " file"), tabindex: 0, role: "button", style: `--ink:${ink}`, "aria-label": t(k.n) });
        const body = S("g", { class: "an-body" });
        /* faces at z = 0; the whole layer is moved by translate */
        const top = [P(0, 0, T), P(W, 0, T), P(W, D, T), P(0, D, T)];
        body.appendChild(S("polygon", { class: "an-f an-left", points: pts([P(0, D, T), P(W, D, T), P(W, D, 0), P(0, D, 0)]) }));
        body.appendChild(S("polygon", { class: "an-f an-right", points: pts([P(W, 0, T), P(W, D, T), P(W, D, 0), P(W, 0, 0)]) }));
        body.appendChild(S("polygon", { class: "an-f an-top", points: pts(top) }));
        /* contents: small blocks on the top face */
        const sub = (k.c || []).slice(0, 9);
        if (sub.length) {
          /* one row of blocks along the front edge, the part of a layer that stays in view */
          const pad = 14, gx = 8, cd = 22;
          const cw = Math.min(64, (W - pad * 2 - gx * (sub.length - 1)) / sub.length);
          const cy = D - pad - cd;
          sub.forEach((c, j) => {
            const cx = pad + j * (cw + gx);
            const h = isDir(c) ? 9 : 3, z = T;
            const tg = S("g", { class: "an-tile" + (isDir(c) ? "" : " file") });
            tg.appendChild(S("polygon", { class: "an-f an-left", points: pts([P(cx, cy + cd, z + h), P(cx + cw, cy + cd, z + h), P(cx + cw, cy + cd, z), P(cx, cy + cd, z)]) }));
            tg.appendChild(S("polygon", { class: "an-f an-right", points: pts([P(cx + cw, cy, z + h), P(cx + cw, cy + cd, z + h), P(cx + cw, cy + cd, z), P(cx + cw, cy, z)]) }));
            tg.appendChild(S("polygon", { class: "an-f an-tt", points: pts([P(cx, cy, z + h), P(cx + cw, cy, z + h), P(cx + cw, cy + cd, z + h), P(cx, cy + cd, z + h)]) }));
            body.appendChild(tg);
          });
        }
        g.appendChild(body);
        /* leader + label, anchored at the right corner of the top face */
        const [ax, ay] = P(W, 0, T);
        const lab = S("g", { class: "an-lab" });
        lab.appendChild(S("circle", { class: "an-pin", cx: ax, cy: ay, r: 2.6 }));
        lab.appendChild(S("path", { class: "an-lead", d: `M${ax + 4} ${ay}H${LX - 8}` }));
        const nm = k.virtual ? t(k.label) : t(k.n);
        lab.appendChild(S("text", { class: "an-name", x: LX, y: ay + 1 }, nm + (sub.length ? `  ·  ${(k.c || []).length}` : "")));
        const dd = t(k.hub && !k.virtual ? k.label : k.d).replace(/\*\*|`/g, "");
        const cut = LANG === "zh" ? 24 : 50;
        const first = dd.split(/(?<=\.)\s+|(?<=。)/)[0];
        lab.appendChild(S("text", { class: txtCls("an-desc"), x: LX, y: ay + 17 }, first.length > cut ? first.slice(0, cut - 1) + "…" : first));
        g.appendChild(lab);
        g._k = k; g._T = T; g._i = i; g._lift = 0; g._body = body;
        return g;
      });
      /* paint bottom layer first */
      for (let i = layers.length - 1; i >= 0; i--) gStack.appendChild(layers[i]);
      p.appendChild(svg);

      /* positions: z for layer i at explode amount e (0..1) */
      const zAt = (i, e) => { let z = 0; for (let j = n - 1; j > i; j--) z += th[j] + GAP0 + (GAP - GAP0) * e[j]; return z; };
      const E = kids.map(() => 1);
      function paint() {
        layers.forEach((g, i) => {
          const z = zAt(i, E);
          g.setAttribute("transform", `translate(0 ${(-z).toFixed(2)})`);
          g._body.setAttribute("transform", `translate(0 ${(-g._lift).toFixed(2)})`);
          g.style.setProperty("--e", E[i].toFixed(3));
        });
        /* assembly guides along the three outer edges */
        const zt = zAt(0, E) + th[0], zb = 0;
        [[0, D], [W, D], [W, 0]].forEach(([x, y], q) => {
          const [x1, y1] = P(x, y, zb), [x2, y2] = P(x, y, zt);
          guides[q].setAttribute("x1", x1); guides[q].setAttribute("y1", y1);
          guides[q].setAttribute("x2", x2); guides[q].setAttribute("y2", y2);
        });
        gGuide.style.opacity = (Math.max(...E) * 0.9).toFixed(2);
      }

      /* animation */
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      let anim = null, target = 1;
      function go(to, stagger) {
        target = to;
        seg.querySelectorAll("[data-v]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === String(to) ? "true" : "false"));
        if (REDUCED) { E.fill(to); paint(); return; }
        const from = E.slice(), t0 = performance.now(), DUR = 900, ST = stagger == null ? 60 : stagger;
        const my = anim = {};
        (function frame(now) {
          if (anim !== my || !document.body.contains(svg)) return;
          let done = true;
          E.forEach((_, i) => {
            const order = to ? i : n - 1 - i;
            const k = Math.min(1, Math.max(0, (now - t0 - order * ST) / DUR));
            if (k < 1) done = false;
            E[i] = from[i] + (to - from[i]) * ease(k);
          });
          paint();
          if (!done) requestAnimationFrame(frame);
        })(t0);
      }
      seg.addEventListener("click", (e) => {
        const x = e.target.closest("[data-v]"); if (!x) return;
        if (x.dataset.v === "r") { E.fill(0); paint(); setTimeout(() => go(1), 250); }
        else go(+x.dataset.v);
      });

      /* hover a layer: lift it, dim the rest, describe it */
      let liftAnim = null;
      function lift(on) {
        const my = liftAnim = {};
        (function frame() {
          if (liftAnim !== my) return;
          let moving = false;
          layers.forEach((g) => {
            const goal = g === on ? 18 : 0;
            g._lift += (goal - g._lift) * 0.22;
            if (Math.abs(goal - g._lift) > 0.2) moving = true; else g._lift = goal;
          });
          paint();
          if (moving && !REDUCED) requestAnimationFrame(frame);
        })();
      }
      const base = t(f.caption);
      layers.forEach((g) => {
        const k = g._k;
        const enter = () => {
          svg.classList.add("trace");
          layers.forEach((x) => x.classList.toggle("on", x === g));
          note.innerHTML = md(t(k.d));
          const cnt = (k.c || []).length;
          read.textContent = (k.virtual ? t(k.label) : t(k.n)) + (cnt ? `  ·  ${cnt} ${t(A.items)}` : "");
          lift(g);
        };
        const leave = () => { svg.classList.remove("trace"); layers.forEach((x) => x.classList.remove("on")); note.textContent = base; read.textContent = ""; lift(null); };
        g.addEventListener("mouseenter", enter); g.addEventListener("focus", enter);
        g.addEventListener("mouseleave", leave); g.addEventListener("blur", leave);
        const jump = () => {
          const row = document.getElementById(idOf(k));
          if (!row) return;
          let li = row.parentElement;
          while (li && !li.classList.contains("ftree")) { if (li.tagName === "LI") li.classList.remove("closed"); li = li.parentElement; }
          row.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
          row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash");
        };
        g.addEventListener("click", jump);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); } });
      });

      /* start assembled; explode the first time the figure comes into view */
      if (REDUCED) { paint(); return; }
      E.fill(0); paint();
      const io = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
        if (ents.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(() => go(1, 90), 200); }
      }, { threshold: 0.35 }) : null;
      if (io) requestAnimationFrame(() => io.observe(svg)); else go(1);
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
    $(".cover-right", app).appendChild(coverMap());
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
