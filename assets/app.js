/* APP Development Handbook — rendering, figures, language toggle. No dependencies. */
(function () {
  const HB = window.HB;
  const SVGNS = "http://www.w3.org/2000/svg";
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- language ---------- */
  let LANG = "en";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    const saved = localStorage.getItem("hb-lang");
    if (q === "zh" || q === "en") LANG = q;
    else if (saved === "zh" || saved === "en") LANG = saved;
  } catch (e) { /* storage blocked: keep English */ }

  const t = (x) => (x == null ? "" : typeof x === "string" ? x : x[LANG] != null ? x[LANG] : x.en);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const md = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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

  /* ---------- tree model (shared by Fig. 1 and the folder trees) ---------- */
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

  /* ---------- folder tree with connector lines ---------- */
  function tagHTML(k) { return `<span class="tag" data-k="${k}">${esc(t(HB.TAGS[k]))}</span>`; }

  function folderTree(root, opts) {
    decorate(root, null, null);
    const box = el("div", { class: "ftree" });
    const ul = el("ul");
    ul.appendChild(folderItem(root, opts, true));
    box.appendChild(ul);
    return box;
  }
  function folderItem(node, opts, isRoot) {
    const li = el("li", { "data-g": node.g !== "root" ? node.g : null });
    const isGroup = !!(node.hub || node.virtual);
    if (isGroup) li.classList.add("group");
    const hasKids = node.c && node.c.length;
    const nm = t(node.n);
    const isFile = !hasKids && !/\/$/.test(nm) && !node.virtual;
    let label = node.virtual ? t(node.label) : nm;
    if (node.hub && !node.virtual) label = nm + `<span style="color:var(--muted);font-weight:400"> · ${esc(t(node.label))}</span>`;
    else label = esc(label);
    const tags = [];
    if (opts.srcTags && !isRoot && node.src && (node.hub || (node.parent && !node.parent.virtual && node.parent.src !== node.src))) tags.push(node.src);
    if (node.sh) tags.push(node.sh);
    if (node.tag) tags.push(node.tag);
    const row = el("div", { class: "frow", id: opts.prefix + node.key, style: `--d:${node.depth}` });
    row.innerHTML = `<div class="fname ${isFile ? "file" : ""}"><span class="dot"></span>${label}</div>` +
      `<div class="fdesc">${tags.map(tagHTML).join("")}${md(t(node.d))}</div>`;
    li.appendChild(row);
    if (hasKids) {
      const sub = el("ul");
      node.c.forEach((k) => sub.appendChild(folderItem(k, opts, false)));
      li.appendChild(sub);
    }
    return li;
  }

  /* ---------- plate (figure card) ---------- */
  function plate(f, hintKey, extraCls) {
    const p = el("figure", { class: "plate" + (extraCls ? " " + extraCls : "") });
    p.style.margin = "28px 0 12px";
    p.appendChild(el("div", { class: "corner fig" }, esc(t(f.fig))));
    p.appendChild(el("div", { class: "corner title" }, esc(t(f.title))));
    p.appendChild(el("div", { class: "corner hint" }, esc(t(HB.UI[hintKey]))));
    const read = el("div", { class: "corner read" }, "");
    p.appendChild(read);
    return { p, read };
  }
  function figWrap(f, hintKey, build, extraCls) {
    const frag = document.createDocumentFragment();
    const { p, read } = plate(f, hintKey, extraCls);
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

  /* ---------- FIG. 1: radial anatomy of the main repo ---------- */
  function figTree() {
    const f = HB.FIGS.tree;
    return figWrap(f, "hintTree", (p, read) => {
      p.classList.add("tree-plate");
      const stage = el("div", { class: "stage" });
      const panel = el("div", { class: "panel" });
      p.appendChild(stage);
      p.appendChild(panel);

      const root = decorate(HB.TREES.MAIN, null, null);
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
        if (!n.parent) return;
        const [x0, y0] = P(n.parent.a, n.parent.r);
        const [x1, y1] = P(n.a, n.r);
        let d;
        if (n.depth === 1) {
          const [sx, sy] = P(n.a, 52);
          d = `M${sx} ${sy}L${x1} ${y1}`;
        } else {
          const rm = (n.parent.r + n.r) / 2;
          const [c1x, c1y] = P(n.parent.a, rm);
          const [c2x, c2y] = P(n.a, rm);
          d = `M${x0} ${y0}C${c1x} ${c1y} ${c2x} ${c2y} ${x1} ${y1}`;
        }
        n.link = S("path", { class: "rt-link", d, style: `stroke:${ink(n.g)}` });
        gLinks.appendChild(n.link);
      });

      nodes.forEach((n) => {
        const [x, y] = P(n.a, n.r);
        const g = S("g", { class: "rt-node" + (n.hub ? " rt-hub" : "") + (!n.parent ? " rt-root" : ""), tabindex: n.depth <= 1 ? 0 : -1, role: "button", "aria-label": n.virtual ? t(n.label) : t(n.n) });
        if (!n.parent) {
          g.appendChild(S("circle", { cx: 0, cy: 0, r: 50 }));
          g.appendChild(S("text", { x: 0, y: -8 }, "<app>-main"));
          g.appendChild(S("text", { x: 0, y: 12, class: txtCls(""), style: "fill:var(--muted);font-size:11px" }, LANG === "zh" ? "主仓库" : "main repo"));
        } else if (n.hub) {
          g.appendChild(S("circle", { class: "rt-hub-ring", cx: x, cy: y, r: 20, style: `stroke:${ink(n.g)}` }));
          g.appendChild(S("text", { class: "rt-hub-text", x, y, style: `fill:${ink(n.g)}` }, n.hub));
          const ga = n.a, gr = 404;
          const [lx, ly] = P(ga, gr);
          const c = Math.cos(ga), s = Math.sin(ga);
          n.group = S("text", { class: txtCls("rt-group"), x: lx, y: ly + (s > 0.6 ? 10 : s < -0.6 ? -2 : 4), "text-anchor": c > 0.25 ? "start" : c < -0.25 ? "end" : "middle" }, t(n.label));
          gGroups.appendChild(n.group);
        } else {
          const leaf = !n.c || !n.c.length;
          g.appendChild(S("circle", { class: "rt-dot", cx: x, cy: y, r: leaf ? 3 : 4.6, style: `fill:${ink(n.g)}` }));
          let lab;
          const name = t(n.n);
          if (leaf) {
            const deg = (n.a * 180) / Math.PI;
            const left = Math.cos(n.a) < 0;
            lab = S("text", { class: "rt-label", "dominant-baseline": "central", "text-anchor": left ? "end" : "start",
              transform: left ? `rotate(${deg + 180}) translate(${-(n.r + 9)} 0)` : `rotate(${deg}) translate(${n.r + 9} 0)` }, name);
          } else {
            const left = Math.cos(n.a) < 0;
            lab = S("text", { class: "rt-label", x: x + (left ? -9 : 9), y: y - 9, "text-anchor": left ? "end" : "start" }, name);
          }
          g.appendChild(lab);
        }
        // larger invisible hit area
        if (n.parent) g.appendChild(S("circle", { cx: x, cy: y, r: n.hub ? 22 : 9, fill: "transparent" }));
        n.el = g;
        gNodes.appendChild(g);
      });

      stage.appendChild(svg);

      let pinned = null;
      function idle() {
        panel.innerHTML = `<p class="k">${esc(t(HB.UI.path))}</p><p class="path">&lt;app&gt;-main/</p><p class="idle">${esc(t(HB.UI.readoutIdle))}</p>`;
        read.textContent = "";
      }
      function show(n) {
        svg.classList.add("trace");
        nodes.forEach((m) => { m.el.classList.remove("on", "focus"); if (m.link) m.link.classList.remove("on"); if (m.group) m.group.classList.remove("on"); });
        let a = n;
        while (a) { a.el.classList.add("on"); if (a.link) a.link.classList.add("on"); if (a.group) a.group.classList.add("on"); a = a.parent; }
        (function down(m) { m.el.classList.add("on"); if (m.link) m.link.classList.add("on"); (m.c || []).forEach(down); })(n);
        n.el.classList.add("focus");
        let hubNode = n; while (hubNode.parent && hubNode.parent.parent) hubNode = hubNode.parent;
        if (hubNode.group) hubNode.group.classList.add("on");
        const crumbs = [];
        let c = n; while (c) { crumbs.unshift(c); c = c.parent; }
        const pathHTML = crumbs.map((m) => m.virtual ? `<i>[${esc(t(m.label))}]</i>` : esc(t(m.n))).join("");
        const tags = [];
        if (n.parent && n.src && !(n.src === "main" && !n.hub && !n.virtual)) tags.push(n.src);
        if (n.sh) tags.push(n.sh);
        const target = "m-" + n.key;
        panel.innerHTML = `<p class="k">${esc(t(HB.UI.path))}</p><p class="path">${pathHTML}</p>` +
          (tags.length ? `<div class="tags">${tags.map(tagHTML).join("")}</div>` : "") +
          `<p class="d">${md(t(n.d))}</p>` +
          (n.parent ? `<a class="jump" href="#${target}" data-jump="${target}">${esc(t(HB.UI.jump))}</a>` : "");
        read.textContent = n.virtual ? t(n.label) : t(n.n);
      }
      function clear() {
        svg.classList.remove("trace");
        nodes.forEach((m) => { m.el.classList.remove("on", "focus"); if (m.link) m.link.classList.remove("on"); if (m.group) m.group.classList.remove("on"); });
        idle();
      }
      nodes.forEach((n) => {
        n.el.addEventListener("mouseenter", () => { if (!n.parent) return; show(n); });
        n.el.addEventListener("mouseleave", () => { pinned ? show(pinned) : clear(); });
        n.el.addEventListener("focus", () => { if (n.parent) show(n); });
        n.el.addEventListener("blur", () => { pinned ? show(pinned) : clear(); });
        n.el.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!n.parent || pinned === n) { pinned = null; clear(); return; }
          pinned = n; show(n);
        });
        n.el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.el.dispatchEvent(new MouseEvent("click")); } });
      });
      panel.addEventListener("click", (e) => {
        const a = e.target.closest("[data-jump]");
        if (!a) return;
        e.preventDefault();
        const row = document.getElementById(a.getAttribute("data-jump"));
        if (row) {
          row.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
          row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash");
        }
      });
      idle();
    });
  }

  /* ---------- FIG. 2: how the repos connect ---------- */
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
      const gm = boxNode(20, MY, 880, MH, t(N.main.t) || N.main.t, t(N.main.s), { cls: "fx-main" });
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
        g.style.cursor = "default";
        g.addEventListener("mouseenter", () => {
          const k = g._k;
          g.classList.add("on");
          allLines.forEach((l) => { const hit = l._keys.includes(k); l.classList.toggle("on", hit); l.classList.toggle("off", !hit); l.setAttribute("marker-end", hit ? "url(#mk-map-lit)" : "url(#mk-map)"); });
          note.textContent = t(N[k].d);
          read.textContent = typeof N[k].t === "string" ? N[k].t : t(N[k].t);
        });
        g.addEventListener("mouseleave", () => {
          g.classList.remove("on");
          allLines.forEach((l) => { l.classList.remove("on", "off"); l.setAttribute("marker-end", "url(#mk-map)"); });
          note.textContent = base; read.textContent = "";
        });
      });
    });
  }

  /* ---------- FIG. 3: one action through a feature ---------- */
  function figFlow() {
    const f = HB.FIGS.flow;
    return figWrap(f, "hintFlow", (p, read) => {
      const svg = S("svg", { viewBox: "0 0 920 300", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-flow")]));
      const W = 230, H = 66;
      const pos = [[20, 30], [345, 30], [670, 30], [670, 204], [345, 204], [20, 204]];
      const tone = (name) => name.startsWith("design") ? "var(--g-vis)" : name.startsWith("data") ? "var(--g-data)" : "var(--g-feat)";
      const route = "M250 63H343M575 63H668M785 96V202M670 237H577M345 237H252";
      svg.appendChild(S("path", { class: "fx-line", d: "M250 63H343", "marker-end": "url(#mk-flow)" }));
      svg.appendChild(S("path", { class: "fx-line", d: "M575 63H668", "marker-end": "url(#mk-flow)" }));
      svg.appendChild(S("path", { class: "fx-line", d: "M785 96V202", "marker-end": "url(#mk-flow)" }));
      svg.appendChild(S("path", { class: "fx-line", d: "M670 237H577", "marker-end": "url(#mk-flow)" }));
      svg.appendChild(S("path", { class: "fx-line", d: "M345 237H252", "marker-end": "url(#mk-flow)" }));
      const nodes = f.steps.map((s, i) => {
        const g = boxNode(pos[i][0], pos[i][1], W, H, s.t, t(s.s), { num: "0" + (i + 1), stroke: tone(s.t) });
        svg.appendChild(g);
        return g;
      });
      // guide path through box centres for the travelling light
      const travel = S("path", { d: "M135 63H460H785V237H460H135", fill: "none", stroke: "none" });
      svg.appendChild(travel);
      const dot = S("circle", { r: 5, fill: "var(--lit)", style: "filter:drop-shadow(0 0 6px rgba(255,255,255,.7))" });
      svg.appendChild(dot);
      p.appendChild(svg);
      void route;
      const stops = [0, 325, 650, 824, 1149, 1474];
      const total = 1474;
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      let i = 0;
      function setStep(k) {
        nodes.forEach((g, j) => g.classList.toggle("on", j === k));
        read.textContent = `0${k + 1} / 06 · ${f.steps[k].t}`;
      }
      function place(len) { const pt = travel.getPointAtLength(len); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); }
      if (REDUCED) { place(0); setStep(0); return; }
      let tStart = null, phase = "hold";
      const HOLD = 900, MOVE = 1100;
      function frame(ts) {
        if (!document.body.contains(svg)) return;
        if (tStart == null) { tStart = ts; setStep(i); }
        const el2 = ts - tStart;
        if (phase === "hold") {
          place(stops[i]);
          if (el2 > HOLD) { phase = "move"; tStart = ts; }
        } else {
          const from = stops[i], to = i === stops.length - 1 ? total : stops[i + 1];
          if (i === stops.length - 1) { i = 0; phase = "hold"; tStart = ts; setStep(0); place(0); }
          else {
            const k = Math.min(1, el2 / MOVE);
            place(from + (to - from) * ease(k));
            if (k >= 1) { i += 1; phase = "hold"; tStart = ts; setStep(i); }
          }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- FIG. 4: same code, three data sources ---------- */
  function figSwitch() {
    const f = HB.FIGS.switch;
    return figWrap(f, "hintSwitch", (p, read, note) => {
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

  /* ---------- FIG. 5: daily development pipeline ---------- */
  function figPipe() {
    const f = HB.FIGS.pipe;
    return figWrap(f, "hintPipe", (p, read, note) => {
      const svg = S("svg", { viewBox: "0 0 920 360", role: "img", "aria-label": t(f.title) });
      svg.appendChild(S("defs", null, [marker("mk-pipe"), marker("mk-pipe-red", "var(--g-feat)")]));
      const W = 152, H = 56;
      const pos = [[20, 30], [200, 30], [380, 30], [560, 30], [740, 30], [740, 170], [560, 170], [380, 170], [200, 170]];
      const L = (d, extra) => svg.appendChild(S("path", Object.assign({ class: "fx-line", d, "marker-end": "url(#mk-pipe)" }, extra || {})));
      for (let i = 0; i < 4; i++) L(`M${pos[i][0] + W} 58H${pos[i + 1][0] - 2}`);
      L("M816 86V168");
      for (let i = 5; i < 8; i++) L(`M${pos[i][0]} 198H${pos[i + 1][0] + W + 2}`);
      L("M816 226V288", { class: "fx-line dash", style: "stroke:var(--g-feat)", "marker-end": "url(#mk-pipe-red)" });
      L("M740 318H186V106H276V88", { class: "fx-line dash", style: "stroke:var(--g-feat)", "marker-end": "url(#mk-pipe-red)" });
      svg.appendChild(S("text", { class: txtCls("fx-lab"), x: 826, y: 262, style: "fill:var(--g-feat)" }, t(f.failLabel)));
      const all = [];
      f.steps.forEach((s, i) => {
        const extra = { num: (i + 1 < 10 ? "0" : "") + (i + 1) };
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

  const FIGS = { tree: figTree, map: figMap, flow: figFlow, switch: figSwitch, pipe: figPipe };

  /* ---------- section blocks ---------- */
  function block(b, sec) {
    if (b.p) return el("p", null, md(t(b.p)));
    if (b.h) return el("h3", null, md(t(b.h)));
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
      const isMain = b.tree === "MAIN";
      return folderTree(HB.TREES[b.tree], { srcTags: isMain, prefix: isMain ? "m-" : slug(b.tree) + "-" });
    }
    if (b.legend) {
      const L = el("div", { class: "legend" });
      L.innerHTML = `<div class="lk">${esc(t(HB.UI.legendSource))}</div><div class="row">${["main", "vis", "login", "feature", "gen"].map(tagHTML).join("")}</div>` +
        `<div class="lk">${esc(t(HB.UI.legendShare))}</div><div class="row">${["yes", "part", "no"].map(tagHTML).join("")}</div>`;
      return L;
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

  /* ---------- page ---------- */
  let spy = null;
  function render() {
    document.documentElement.lang = LANG === "zh" ? "zh-CN" : "en";
    document.title = t(HB.UI.title) + " · SENSE";
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === LANG ? "true" : "false"));
    $("#bar-title").textContent = t(HB.UI.title);

    const hero = $("#hero");
    hero.innerHTML = `<p class="kicker">${esc(t(HB.UI.kicker))}</p><h1>${esc(t(HB.UI.title))}</h1>` +
      `<p class="lede">${md(t(HB.UI.lede))}</p><p class="ph">${esc(t(HB.UI.placeholders))}</p>`;
    hero.appendChild(figTree());

    const toc = $("#toc-list");
    toc.innerHTML = HB.SECTIONS.map((s) => `<li><a href="#${s.id}" data-sec="${s.id}"><span>${s.num}</span>${esc(t(s.title))}</a></li>`).join("");
    $("#toc-head").textContent = t(HB.UI.contents);

    const host = $("#sections");
    host.innerHTML = "";
    HB.SECTIONS.forEach((s) => {
      const sec = el("section", { class: "sec", id: s.id });
      sec.appendChild(el("p", { class: "sec-num" }, s.num));
      sec.appendChild(el("h2", null, md(t(s.title))));
      s.blocks.forEach((b) => sec.appendChild(block(b, s)));
      host.appendChild(sec);
    });
    $("#foot-l").textContent = t(HB.UI.footer);
    $("#foot-r").textContent = t(HB.UI.top);

    if (spy) spy.disconnect();
    if ("IntersectionObserver" in window) {
      const links = Array.from(toc.querySelectorAll("a"));
      spy = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.sec === en.target.id));
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      host.querySelectorAll(".sec").forEach((s) => spy.observe(s));
    }
  }

  function setLang(l) {
    if (l === LANG) return;
    const y = window.scrollY;
    const anchor = Array.from(document.querySelectorAll(".sec")).find((s) => s.getBoundingClientRect().bottom > 80);
    LANG = l;
    try { localStorage.setItem("hb-lang", l); } catch (e) { /* ignore */ }
    try {
      const u = new URL(location.href);
      if (l === "zh") u.searchParams.set("lang", "zh"); else u.searchParams.delete("lang");
      history.replaceState(null, "", u);
    } catch (e) { /* ignore */ }
    render();
    if (anchor && y > 200) { const n = document.getElementById(anchor.id); if (n) window.scrollTo(0, n.offsetTop - 60); }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".lang button");
    if (b) setLang(b.dataset.lang);
  });
  render();
  if (location.hash) { const n = document.getElementById(location.hash.slice(1)); if (n) setTimeout(() => n.scrollIntoView(), 50); }
})();
