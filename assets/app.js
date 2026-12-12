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
        lab.appendChild(S("text", { class: txtCls("an-name"), x: LX + 24, y: ay }, nameOf(k)));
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
          `<h4>${esc(nameOf(k))}<span>${isDir(k) ? esc(t(A.folder)) : esc(t(A.file))}${cnt}</span></h4>` +
          `<p>${md(t(k.d))}</p></div>`;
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
        if (!sub.length && isDir(k)) {
          /* a folder whose contents are not listed: an open tray */
          const rim = 22, x0 = 34, y0 = 28, w = PW - 68, d = PD - 56;
          const tr = S("g", { class: "ad-block ad-tray", style: "--j:0" });
          tr.appendChild(isoBox(Q, x0, y0, PT, w, d, 2, "ad-tray-floor"));
          [[x0, y0, w, 4], [x0, y0, 4, d]].forEach(([x, y, ww, dd]) => tr.appendChild(isoBox(Q, x, y, PT, ww, dd, rim, "ad-wall")));
          [[x0, y0 + d - 4, w, 4], [x0 + w - 4, y0, 4, d]].forEach(([x, y, ww, dd]) => tr.appendChild(isoBox(Q, x, y, PT, ww, dd, rim, "ad-wall front")));
          ps.appendChild(tr);
        } else if (!sub.length) {
          /* a file: a sheet with lines of text */
          const sh = isoBox(Q, 40, 34, PT, PW - 80, PD - 68, 3, "ad-block file");
          for (let r = 0; r < 7; r++) {
            const y = 54 + r * 16, x0 = 60, x1 = PW - 60 - (r % 3 === 2 ? 70 : r % 2 ? 24 : 0);
            const a = Q(x0, y, PT + 3), c = Q(x1, y, PT + 3);
            sh.appendChild(S("line", { class: "ad-line", x1: a[0], y1: a[1], x2: c[0], y2: c[1], style: `--j:${r}` }));
          }
          sh.style.setProperty("--j", 0);
          ps.appendChild(sh);
        } else {
          const pad = 22, gx = 14, gy = 14;
          const cw = (PW - pad * 2 - gx * (cols - 1)) / cols, cd = (PD - pad * 2 - gy * (rows - 1)) / rows;
          /* paint back to front so nearer blocks overlap farther ones */
          const depth = (j) => (j % cols) * (cw + gx) + Math.floor(j / cols) * (cd + gy);
          const order = sub.map((c, j) => j).sort((a, b) => depth(a) - depth(b));
          order.forEach((j) => {
            const c = sub[j], x = pad + (j % cols) * (cw + gx), y = pad + Math.floor(j / cols) * (cd + gy);
            const dir = isDir(c), h = dir ? 26 : 5;
            const gb = isoBox(Q, x, y, PT, cw, cd, h, "ad-block" + (dir ? "" : " file"));
            gb.style.setProperty("--j", j);
            /* grandchildren as small tiles on top */
            const gc = (c.c || []).slice(0, 6);
            if (gc.length) {
              const gp = 6, gw = (cw - gp * 2 - 4 * (gc.length - 1)) / gc.length;
              gc.forEach((_, q) => gb.appendChild(isoBox(Q, x + gp + q * (gw + 4), y + cd / 2 - 6, PT + h, gw, 12, 4, "ad-gc")));
            }
            const [bx, by] = Q(x + cw / 2, y + cd / 2, PT + h + (gc.length ? 4 : 0));
            const badge = S("g", { class: "ad-badge" });
            badge.appendChild(S("circle", { cx: bx, cy: by - 1, r: 9 }));
            badge.appendChild(S("text", { x: bx, y: by }, String(j + 1)));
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
    const box = el("div", { class: "shcards" });
    (root.c || []).forEach((k) => {
      const d = t(k.d);
      const cut = d.search(/[:：]/);
      const src = cut > 0 ? d.slice(0, cut) : "";
      const body = cut > 0 ? d.slice(cut + 1).trim() : d;
      const card = el("details", { class: "shcard" });
      card.innerHTML = `<summary><span class="shn">${esc(t(k.n))}</span>${src ? `<span class="shs">${md(src)}</span>` : ""}<span class="shx" aria-hidden="true"></span></summary>` +
        `<div class="shb"><p>${md(body)}</p><p class="shro">${esc(t(HB.UI.sharedOpen))}</p></div>`;
      box.appendChild(card);
    });
    return box;
  }

  const FIGS = { release: figRelease, tree: () => figTree("full"), map: figMap, flow: figFlow, switch: figSwitch, pipe: figPipe };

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
      const pre = { SHARED: "sh-", VIS_REPO: "vis-", LOGIN_REPO: "login-", FEATURE_REPO: "feat-", DATA_REPO: "data-", SERVER: "srv-" }[b.tree];
      const root = decorate(HB.TREES[b.tree], null, null);
      return folderTree(root, { prefix: pre, openDepth: b.tree === "SERVER" || b.tree === "SHARED" ? 9 : 1 });
    }
    if (b.shared) return sharedCards();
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
