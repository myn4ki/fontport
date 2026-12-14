// Fontport: turns text into NeoPop-styled vector art (SVG paths, no font needed) and PNG.
(function () {
  "use strict";
  const FONTS = window.FONTPORT_FONTS;
  const $ = (id) => document.getElementById(id);
  const NAVY = "#2e2a6b";
  const NONE = "none";        // a transparent color
  const CUSTOM = "__custom";  // palette name once the user picks a color by hand
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  // STYLES[k]
  //   label, hint      the style button
  //   font, size       defaults applied when the style is picked
  //   fields           [key, label] color pickers; the renderer gets pal[key] ("#rrggbb" or "none")
  //   palettes         named presets that fill every field
  //   opts             style options, drawn automatically in "Tuỳ chỉnh kiểu" and passed to the
  //                    renderer as opts[key]. One entry:
  //                      {key, label, type: "range", min, max, step, value, unit}
  //                      {key, label, type: "check", value: true|false}
  //                      {key, label, type: "select", value, options: [[value, label], ...]}
  //                    EXTEND: add an entry here, then read opts.<key> in the style's render function.
  const STYLES = {
    title3d: { label: "Tiêu đề 3D", hint: "Khối nổi bạc hà, tím", font: "display-black", size: 170,
      fields: [["top", "Nửa trên"], ["bottom", "Nửa dưới"], ["depthLight", "Khối (sáng)"], ["depthDark", "Khối (tối)"], ["shade", "Bóng đổ"]],
      palettes: {
        "Bạc hà": { top: "#f3fffb", bottom: "#7ff0d2", depthLight: "#a47bff", depthDark: "#4b22c8", shade: "#1a0b5c" },
        "Vàng chanh": { top: "#fffbe0", bottom: "#ffd84d", depthLight: "#ffb35c", depthDark: "#d9531a", shade: "#5a1a0b" },
        "Hồng kẹo": { top: "#fff0f8", bottom: "#ff8fc6", depthLight: "#b78bff", depthDark: "#5a2fd6", shade: "#1a0b5c" },
        "Trắng xanh": { top: "#f4fbff", bottom: "#9fe3ff", depthLight: "#5ba8ff", depthDark: "#1f3fb8", shade: "#0b1a5c" } },
      opts: [] },
    badge: { label: "Huy hiệu", hint: "Chữ trắng trên viên thuốc", font: "display", size: 72,
      fields: [["from", "Nền (trái)"], ["to", "Nền (phải)"], ["text", "Chữ"], ["textShadow", "Bóng chữ"], ["rim", "Viền"], ["shadow", "Bóng đế"]],
      palettes: {
        "Hồng cam": { from: "#ff5fb8", to: "#ff8a3d", text: "#ffffff", textShadow: "#b0247a", rim: "#ffffff", shadow: "#5a2fd6" },
        "Tím xanh": { from: "#7a4dff", to: "#27c8ff", text: "#ffffff", textShadow: "#3a1fa8", rim: "#ffffff", shadow: "#2a1b8f" },
        "Bạc hà": { from: "#22e1c7", to: "#9bff5a", text: "#1a1040", textShadow: "#ffffff", rim: "#ffffff", shadow: "#12a6b0" },
        "Vàng": { from: "#fff06a", to: "#ffb23d", text: "#3a1fa8", textShadow: "#ffffff", rim: "#ffffff", shadow: "#d9531a" } },
      opts: [] },
    candy: { label: "Candy viền", hint: "Viền tím than, khối pastel", font: "candy", size: 170,
      fields: [["face", "Mặt chữ"], ["depth", "Khối"], ["line", "Nét viền"], ["halo", "Viền sticker"]],
      palettes: {
        "Hồng": { face: "#ffffff", depth: "#ff8fc6", line: NAVY, halo: "#ffffff" },
        "Lavender": { face: "#ffffff", depth: "#a99cff", line: NAVY, halo: "#ffffff" },
        "Bạc hà": { face: "#ffffff", depth: "#8ff3d6", line: NAVY, halo: "#ffffff" },
        "Vàng": { face: "#ffffff", depth: "#ffd46b", line: NAVY, halo: "#ffffff" },
        "Mặt vàng": { face: "#ffe98a", depth: "#ff9db0", line: NAVY, halo: "#ffffff" } },
      opts: [] },
    plain: { label: "Chữ trơn", hint: "Một màu, viền tuỳ chọn", font: "text", size: 64,
      fields: [["fill", "Chữ"], ["outline", "Viền"], ["shade", "Bóng đổ"]],
      palettes: {
        "Tím đậm": { fill: "#2a1b8f", outline: "#ffffff", shade: NAVY },
        "Trắng": { fill: "#ffffff", outline: "#2a1b8f", shade: "#1a0b5c" },
        "Hồng": { fill: "#ff4fa3", outline: "#ffffff", shade: "#5a2fd6" },
        "Bạc hà": { fill: "#22e1c7", outline: "#1a1040", shade: "#1a1040" } },
      opts: [
        { key: "ow", label: "Độ dày viền", type: "range", min: 0, max: 30, step: 1, value: 0, unit: " px" },
        { key: "shadow", label: "Bóng đổ cứng", type: "check", value: false }
      ] }
  };

  // ------------------------------------------------------------ geometry
  const r2 = (v) => Math.round(v * 100) / 100;
  function movePath(d, s, tx, ty) {
    return d.replace(/([MLQCZ])([^MLQCZ]*)/g, (m, cmd, args) => {
      const n = args.trim() ? args.trim().split(/\s+/).map(Number) : [];
      const o = [];
      for (let i = 0; i < n.length; i += 2) o.push(r2(n[i] * s + tx), r2(n[i + 1] * s + ty));
      return cmd + o.join(" ");
    });
  }
  // A font the user uploaded is read with opentype.js; its glyphs are converted on first use
  // into the same [advance, path (y down), bbox (y up)] form as the built-in fonts.
  function otOne(font, ch) {
    const g = font.ot.charToGlyph(ch);
    if (!g || g.index === 0) return null;
    const d = g.getPath(0, 0, font.upm).commands.map((c) =>
      c.type === "M" || c.type === "L" ? c.type + r2(c.x) + " " + r2(c.y)
      : c.type === "Q" ? "Q" + [c.x1, c.y1, c.x, c.y].map(r2).join(" ")
      : c.type === "C" ? "C" + [c.x1, c.y1, c.x2, c.y2, c.x, c.y].map(r2).join(" ")
      : "Z").join("");
    const bb = d ? g.getBoundingBox() : null;
    return [g.advanceWidth, d, bb ? [bb.x1, bb.y1, bb.x2, bb.y2] : null];
  }
  function otGlyph(font, ch) {
    if (ch in font.glyphs) return font.glyphs[ch];
    let v = otOne(font, ch);
    // No precomposed glyph (common for Vietnamese): stack the base letter and its combining marks.
    // Keep as much composed as the font has, e.g. "ử" -> "ư" + hook above.
    const parts = [];
    if (!v) for (const m of ch.normalize("NFD")) {
      const joined = parts.length ? (parts[parts.length - 1] + m).normalize("NFC") : "";
      if (joined.length === 1 && otOne(font, joined)) parts[parts.length - 1] = joined; else parts.push(m);
    }
    if (parts.length > 1) {
      const gs = parts.map((p) => otOne(font, p));
      if (gs.every(Boolean)) {
        let x = 0, d = "", box = null;
        for (const g of gs) {
          if (g[1]) d += x ? movePath(g[1], 1, x, 0) : g[1];
          if (g[2]) {
            const b = [g[2][0] + x, g[2][1], g[2][2] + x, g[2][3]];
            box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b;
          }
          x += g[0];
        }
        v = [x, d, box];
      }
    }
    font.glyphs[ch] = v;
    return v;
  }
  const missing = new Set();
  function glyphFor(font, ch) {
    const get = font.ot ? (c) => otGlyph(font, c) : (c) => font.glyphs[c];
    const g = get(ch) || get(ch.toUpperCase());
    if (g) return g;
    if (!/\s/.test(ch)) missing.add(ch);
    return get("?") || get(" ");
  }
  // returns lines [{d, w, box:[x0,y0,x1,y1], base, x}] and overall box
  function layout(text, fontKey, size, track, lh, align) {
    const font = FONTS[fontKey], s = size / font.upm;
    const rows = text.normalize("NFC").split("\n");
    const lines = rows.map((row, i) => {
      const base = i * size * lh;
      let x = 0, d = "", box = null;
      for (const ch of row) {
        const g = glyphFor(font, ch);
        if (!g) continue;
        if (g[1]) d += movePath(g[1], s, x, base);
        if (g[2]) {
          const b = [x + g[2][0] * s, base - g[2][3] * s, x + g[2][2] * s, base - g[2][1] * s];
          box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b;
        }
        x += g[0] * s + track;
      }
      const w = Math.max(0, x - track);
      return { d, w, box: box || [0, base - font.cap * s, w, base], base, x: 0, cap: font.cap * s };
    });
    const maxW = Math.max(...lines.map((l) => l.w), 1);
    for (const l of lines) {
      const dx = align === "left" ? 0 : align === "right" ? maxW - l.w : (maxW - l.w) / 2;
      if (dx) { l.d = movePath(l.d.replace(/([MLQCZ])/g, "$1"), 1, dx, 0); l.box = [l.box[0] + dx, l.box[1], l.box[2] + dx, l.box[3]]; }
      l.x = dx;
    }
    let all = null;
    for (const l of lines) if (l.d) all = all ? union(all, l.box) : l.box.slice();
    return { lines: lines.filter((l) => l.d), box: all || [0, 0, 1, 1] };
  }
  const union = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const grow = (b, l, t, r, bt) => [b[0] - l, b[1] - t, b[2] + r, b[3] + bt];
  // Colors may be "none" (transparent). Mixing with "none" keeps the other color.
  const stop = (o, c) => `<stop offset="${o}" stop-color="${c === NONE ? "#000" : c}"${c === NONE ? ` stop-opacity="0"` : ""}/>`;
  function lerp(a, b, t) {
    if (a === NONE) return b;
    if (b === NONE) return a;
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }
  const P = (d, attrs, dx, dy) => `<path d="${d}"${dx || dy ? ` transform="translate(${r2(dx || 0)} ${r2(dy || 0)})"` : ""} ${attrs}/>`;
  const RR = (x, y, w, h, r, attrs) => `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(r)}" ${attrs}/>`;

  // ------------------------------------------------------------ styles
  // render(L, size, pal, opts) -> {defs, body, box}
  //   L     layout() result, size: font size in px, pal: {field: color}, opts: {optKey: value} (defaults filled in)
  function renderTitle3d(L, size, pal) {
    const k = size / 170, N = 9, dx = 0.9 * k, dy = 2.1 * k;
    let defs = "", body = "";
    const all = L.lines.map((l) => l.d).join("");
    body += P(all, `fill="${pal.shade}" opacity="0.28"`, dx * N + 2 * k, dy * N + 12 * k);
    for (let e = N; e >= 1; e--) body += P(all, `fill="${lerp(pal.depthLight, pal.depthDark, (e - 1) / (N - 1))}"`, dx * e, dy * e);
    const light = (c, t) => (c === NONE ? NONE : lerp(c, "#ffffff", t));
    L.lines.forEach((l, i) => {
      defs += `<linearGradient id="fp${i}" x1="0" y1="0" x2="0" y2="1">${stop(0, light(pal.top, 0.7))}${stop(0.52, pal.top)}` +
              `${stop(0.52, light(pal.bottom, 0.4))}${stop(1, pal.bottom)}</linearGradient>`;
      body += P(l.d, `fill="url(#fp${i})"`);
    });
    return { defs, body, box: grow(L.box, 2, 2, dx * N + 4 * k, dy * N + 14 * k) };
  }
  function renderBadge(L, size, pal) {
    const k = size / 72, h = size * 1.556;
    let defs = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="0">${stop(0, pal.from)}${stop(1, pal.to)}</linearGradient>`;
    let body = "", box = null;
    for (const l of L.lines) {
      const cx = l.x + l.w / 2, w = l.w + 90 * k, top = l.base - l.cap / 2 - h / 2, x = cx - w / 2, sw = 6 * k;
      body += RR(x - sw, top - sw + 9 * k, w + 2 * sw, h + 2 * sw, h / 2 + sw, `fill="${pal.shadow}"`);
      body += RR(x - sw, top - sw, w + 2 * sw, h + 2 * sw, h / 2 + sw, `fill="${pal.rim}"`);
      body += RR(x, top, w, h, h / 2, `fill="url(#bg)"`);
      body += RR(x + 26 * k, top + 10 * k, w - 52 * k, 22 * k, 11 * k, `fill="#ffffff" opacity="0.28"`);
      body += P(l.d, `fill="${pal.textShadow}"`, 0, 5 * k);
      body += P(l.d, `fill="${pal.text}"`);
      const b = [x - sw, top - sw, x + w + sw, top + h + sw + 9 * k];
      box = box ? union(box, b) : b;
    }
    return { defs, body, box: grow(box || L.box, 2, 2, 2, 2) };
  }
  function renderCandy(L, size, pal) {
    const k = size / 210, lw = 7 * k, halo = 12 * k, N = 6, sx = 2.1 * k, sy = 2.4 * k;
    const all = L.lines.map((l) => l.d).join("");
    const st = (c, w) => `fill="${c}" stroke="${c}" stroke-width="${r2(w * 2)}" stroke-linejoin="round"`;
    let body = "";
    body += P(all, `${st(pal.line, lw + halo)} opacity="0.3"`, sx * N, sy * N + halo * 0.8);
    for (let e = N; e >= 0; e--) body += P(all, st(pal.halo, lw + halo), sx * e, sy * e);
    for (let e = N; e >= 0; e--) body += P(all, st(pal.line, lw), sx * e, sy * e);
    for (let e = N; e >= 1; e--) body += P(all, `fill="${pal.depth}"`, sx * e, sy * e);
    body += P(all, `fill="${pal.face}"`);
    const pad = lw + halo + 2;
    return { defs: "", body, box: grow(L.box, pad, pad, pad + sx * N, pad + sy * N + halo) };
  }
  function renderPlain(L, size, pal, opts) {
    const fill = pal.fill, oc = pal.outline, sc = pal.shade, ow = +opts.ow, sh = !!opts.shadow;
    const all = L.lines.map((l) => l.d).join(""), so = Math.max(2, size * 0.06);
    let body = "";
    if (sh) body += P(all, ow ? `fill="${sc}" stroke="${sc}" stroke-width="${ow * 2}" stroke-linejoin="round"` : `fill="${sc}"`, 0, so);
    if (ow) body += P(all, `fill="${oc}" stroke="${oc}" stroke-width="${ow * 2}" stroke-linejoin="round"`);
    body += P(all, `fill="${fill}"`);
    return { defs: "", body, box: grow(L.box, ow + 2, ow + 2, ow + 2, ow + 2 + (sh ? so : 0)) };
  }
  const RENDER = { title3d: renderTitle3d, badge: renderBadge, candy: renderCandy, plain: renderPlain };

  // ------------------------------------------------------------ state
  // Every setting lives in `state` as plain JSON data. Inputs only change state (through change());
  // syncUI() redraws the controls from it and render() draws the art from it.
  // per[style] keeps each style's palette, colors and opts, so switching styles and back loses nothing.
  function styleDefaults(k) {
    const S = STYLES[k], name = Object.keys(S.palettes)[0];
    return { palette: name, colors: { ...S.palettes[name] }, opts: Object.fromEntries(S.opts.map((o) => [o.key, o.value])) };
  }
  let state = {
    text: $("text").value,
    style: "title3d",
    font: STYLES.title3d.font,      // key in FONTS; uploaded fonts are "user-N" and stay in memory
    size: STYLES.title3d.size,      // px
    track: 0,                       // letter spacing, % of size
    lh: 1.25,                       // line height, × size
    align: "center",                // "left" | "center" | "right"
    upper: false,                   // draw the text in CHỮ HOA (the typed text is kept as is)
    filename: "",                   // "" = automatic name, see slug()
    per: Object.fromEntries(Object.keys(STYLES).map((k) => [k, styleDefaults(k)]))
  };
  const cur = () => state.per[state.style];
  // opts of a style with defaults filled in, so an option added later always has a value
  const optsOf = (k) => ({ ...styleDefaults(k).opts, ...state.per[k].opts });
  // The text actually drawn. CHỮ HOA is applied here only.
  const drawnText = () => (state.upper ? state.text.toLocaleUpperCase("vi") : state.text);

  // ------------------------------------------------------------ undo / redo
  // change(fn, key) runs fn(state) and records one history step. Changes with the same key less than
  // MERGE_MS apart (typing, dragging a slider) merge into one step. Pass no key for one-off changes.
  const past = [], future = [], MAX_STEPS = 100, MERGE_MS = 400;
  let lastKey = null, lastAt = 0;
  function change(fn, key) {
    const before = JSON.stringify(state), now = Date.now();
    fn(state);
    const after = JSON.stringify(state);
    if (after === before) return;
    const merge = key && key === lastKey && now - lastAt < MERGE_MS;
    if (!merge) {
      past.push(before);
      if (past.length > MAX_STEPS) past.shift();
    } else if (past[past.length - 1] === after) {
      past.pop(); // merged edits ended where they started (typed, then deleted): no step left
    }
    future.length = 0;
    lastKey = key || null;
    lastAt = now;
    refresh();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(JSON.stringify(state));
    state = JSON.parse(from.pop());
    lastKey = null;
    refresh();
  }
  const undo = () => travel(past, future), redo = () => travel(future, past);

  // ------------------------------------------------------------ render
  let current = null, timer = 0;
  function buildSVG() {
    missing.clear();
    const { size, lh, align, style } = state, track = state.track * size / 100;
    const L = layout(drawnText() || " ", state.font, size, track, lh, align);
    const r = RENDER[style](L, size, cur().colors, optsOf(style));
    const b = r.box.map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v)));
    const w = b[2] - b[0], h = b[3] - b[1];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b[0]} ${b[1]} ${w} ${h}">` +
                (r.defs ? `<defs>${r.defs}</defs>` : "") + r.body + `</svg>`;
    return { svg, w, h };
  }
  function render() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      current = buildSVG();
      $("out").innerHTML = current.svg;
      $("meta").textContent = `Kích thước: ${current.w} × ${current.h} px · SVG ${(current.svg.length / 1024).toFixed(1)} KB`;
      $("fname").placeholder = slug();
      showNote();
    }, 30);
  }
  function refresh() { syncUI(); render(); }

  // ------------------------------------------------------------ UI from state
  // Sets a text field without moving the caret more than needed (undo puts it after the changed part).
  function setText(el, v) {
    if (el.value === v) return;
    const old = el.value, focused = document.activeElement === el;
    el.value = v;
    if (!focused) return;
    let s = 0;
    while (s < old.length && s < v.length && old[old.length - 1 - s] === v[v.length - 1 - s]) s++;
    el.setSelectionRange(v.length - s, v.length - s);
  }
  let builtFor = null; // the style whose palette, color and option controls are in the DOM
  function buildStyleControls() {
    const S = STYLES[state.style], names = Object.keys(S.palettes);
    $("palette").innerHTML = names.map((p) => `<option>${p}</option>`).join("") + `<option value="${CUSTOM}" hidden>Tuỳ chỉnh</option>`;
    $("colors").innerHTML = S.fields.map(([k, label]) =>
      `<div class="swatch" data-k="${k}"><label class="pick"><input type="color" data-k="${k}" value="${S.palettes[names[0]][k]}" aria-label="${label}"></label>` +
      `<span>${label}<small></small></span>` +
      `<button type="button" class="clear" aria-pressed="false" title="Không màu (trong suốt)" aria-label="${label}: không màu">⊘</button></div>`).join("");
    $("opts").innerHTML = S.opts.map((o) => {
      const id = "opt-" + o.key;
      if (o.type === "check") return `<label class="check"><input type="checkbox" id="${id}" data-opt="${o.key}"> ${o.label}</label>`;
      if (o.type === "select") return `<label class="field"><span>${o.label}</span><select id="${id}" data-opt="${o.key}">` +
        o.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join("") + `</select></label>`;
      return `<label class="field"><span>${o.label} <b id="${id}-v"></b></span>` +
        `<input type="range" id="${id}" data-opt="${o.key}" min="${o.min}" max="${o.max}" step="${o.step || 1}"></label>`;
    }).join("");
    $("styleOpts").hidden = !S.opts.length;
    builtFor = state.style;
  }
  // A transparent swatch keeps the last real color in its picker, so turning ⊘ off brings it back.
  function setSwatch(s, color) {
    const none = color === NONE, input = s.querySelector("input");
    if (!none) input.value = color;
    s.classList.toggle("none", none);
    s.querySelector(".clear").setAttribute("aria-pressed", none);
    s.querySelector("small").textContent = none ? "Trong suốt" : input.value;
  }
  function syncUI() {
    const S = STYLES[state.style], per = cur(), opts = optsOf(state.style);
    setText($("text"), state.text);
    $("upper").checked = state.upper;
    document.querySelectorAll("#styles button").forEach((b) => {
      b.classList.toggle("on", b.dataset.k === state.style);
      b.setAttribute("aria-checked", b.dataset.k === state.style);
    });
    $("font").value = state.font;
    if (builtFor !== state.style) buildStyleControls();
    $("palette").value = per.palette;
    document.querySelectorAll("#colors .swatch").forEach((s) => setSwatch(s, per.colors[s.dataset.k]));
    for (const o of S.opts) {
      const el = $("opt-" + o.key), v = opts[o.key];
      if (o.type === "check") el.checked = !!v;
      else el.value = v;
      if (o.type === "range") $("opt-" + o.key + "-v").textContent = v + (o.unit || "");
    }
    $("size").value = state.size; $("sizeV").textContent = state.size + " px";
    $("track").value = state.track; $("trackV").textContent = state.track;
    $("lh").value = state.lh; $("lhV").textContent = state.lh;
    $("align").value = state.align;
    setText($("fname"), state.filename);
    $("undo").disabled = !past.length;
    $("redo").disabled = !future.length;
  }

  // ------------------------------------------------------------ inputs -> state
  $("text").addEventListener("input", (e) => change((s) => { s.text = e.target.value; }, "text"));
  $("upper").addEventListener("change", (e) => change((s) => { s.upper = e.target.checked; }));
  $("font").addEventListener("change", (e) => change((s) => { s.font = e.target.value; }));
  ["size", "track", "lh"].forEach((id) => $(id).addEventListener("input", (e) => change((s) => { s[id] = +e.target.value; }, id)));
  $("align").addEventListener("change", (e) => change((s) => { s.align = e.target.value; }));
  $("fname").addEventListener("input", (e) => change((s) => { s.filename = e.target.value; }, "fname"));
  $("opts").addEventListener("input", (e) => {
    const k = e.target.dataset.opt;
    if (!k) return;
    const o = STYLES[state.style].opts.find((x) => x.key === k);
    const v = o.type === "check" ? e.target.checked
      : o.type === "range" ? +e.target.value
      : (o.options.find(([ov]) => String(ov) === e.target.value) || [e.target.value])[0]; // keeps the option's own type
    change((s) => { s.per[s.style].opts[k] = v; }, "opt:" + k);
  });

  // colors
  $("colors").addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    change((s) => { const p = s.per[s.style]; p.colors[k] = e.target.value; p.palette = CUSTOM; }, "color:" + k);
  });
  $("colors").addEventListener("click", (e) => {
    const b = e.target.closest(".clear");
    if (!b) return;
    const sw = b.closest(".swatch"), k = sw.dataset.k;
    change((s) => {
      const p = s.per[s.style];
      p.colors[k] = p.colors[k] === NONE ? sw.querySelector("input").value : NONE;
      p.palette = CUSTOM;
    });
  });
  function usePalette(name) {
    change((s) => {
      const p = s.per[s.style], pals = STYLES[s.style].palettes;
      if (!pals[name]) name = Object.keys(pals)[0];
      p.palette = name;
      p.colors = { ...pals[name] };
    });
  }
  $("palette").addEventListener("change", (e) => usePalette(e.target.value));
  $("resetColors").addEventListener("click", () => usePalette(cur().palette));

  function pickStyle(key) {
    change((s) => {
      s.style = key;
      if (!FONTS[s.font].ot) s.font = STYLES[key].font; // keep an uploaded font
      s.size = STYLES[key].size;
    });
  }
  $("styles").innerHTML = Object.entries(STYLES).map(([k, s]) =>
    `<button type="button" role="radio" data-k="${k}"><strong>${s.label}</strong><small>${s.hint}</small></button>`).join("");
  $("styles").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pickStyle(b.dataset.k); });

  // history: buttons, Ctrl/⌘+Z, Ctrl/⌘+Shift+Z, Ctrl/⌘+Y. Page history replaces the text boxes' own undo.
  $("undo").addEventListener("click", undo);
  $("redo").addEventListener("click", redo);
  const mod = MAC ? "⌘" : "Ctrl+";
  $("undo").title = `Hoàn tác (${mod}Z)`;
  $("redo").title = `Làm lại (${mod}Shift+Z)`;
  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return;
    const k = e.key.toLowerCase();
    if (k === "z") { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
    else if (k === "y" && !e.shiftKey) { e.preventDefault(); redo(); }
  });
  document.addEventListener("beforeinput", (e) => { // Undo/Redo from a text box's context menu
    if (e.inputType === "historyUndo" || e.inputType === "historyRedo") {
      e.preventDefault();
      (e.inputType === "historyUndo" ? undo : redo)();
    }
  });

  // ------------------------------------------------------------ user fonts
  let uploadMsg = null, userCount = 0;
  function showNote() {
    const n = $("fontNote"), warn = missing.size ? `Font này thiếu ký tự: ${[...missing].join(" ")} (đã thay bằng dấu ?).` : "";
    const msg = [uploadMsg && uploadMsg.text, warn].filter(Boolean).join(" ");
    n.hidden = !msg;
    n.textContent = msg;
    n.className = "note" + (uploadMsg && uploadMsg.ok && !warn ? " ok" : "");
  }
  function fillFonts() {
    const sel = $("font");
    const opts = (own) => Object.entries(FONTS).filter(([, f]) => !!f.ot === own).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join("");
    sel.innerHTML = `<optgroup label="NeoPop">${opts(false)}</optgroup>` + (userCount ? `<optgroup label="Font của bạn">${opts(true)}</optgroup>` : "");
    sel.value = state.font;
  }
  async function addFontFiles(files) {
    let last = null;
    const added = [], failed = [];
    for (const file of files) {
      try {
        if (/\.woff2$/i.test(file.name)) throw new Error("woff2");
        const ot = opentype.parse(await file.arrayBuffer());
        const fn = ot.names.fullName || {};
        const name = fn.en || Object.values(fn)[0] || file.name.replace(/\.[^.]+$/, "");
        const os2 = ot.tables.os2;
        last = "user-" + (++userCount);
        FONTS[last] = { name, upm: ot.unitsPerEm, cap: (os2 && os2.sCapHeight) || Math.round(ot.ascender * 0.7), glyphs: {}, ot };
        added.push(name);
      } catch (e) {
        failed.push(file.name);
      }
    }
    fillFonts();
    uploadMsg = {
      ok: !failed.length,
      text: (added.length ? `Đã thêm: ${added.join(", ")}. Font chỉ được đọc trên máy bạn, tải lại trang thì cần thêm lại.` : "") +
            (failed.length ? ` Không đọc được: ${failed.join(", ")} (hỗ trợ .ttf, .otf, .woff).` : "")
    };
    if (last) change((s) => { s.font = last; });
    else refresh();
  }
  $("uploadBtn").addEventListener("click", () => $("fontFile").click());
  $("fontFile").addEventListener("change", (e) => { addFontFiles([...e.target.files]); e.target.value = ""; });
  const isFont = (f) => /\.(ttf|otf|woff2?)$/i.test(f.name);
  document.addEventListener("dragover", (e) => {
    if ([...e.dataTransfer.items].some((i) => i.kind === "file")) { e.preventDefault(); document.querySelector(".controls").classList.add("drop"); }
  });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.querySelector(".controls").classList.remove("drop"); });
  document.addEventListener("drop", (e) => {
    document.querySelector(".controls").classList.remove("drop");
    const files = [...e.dataTransfer.files].filter(isFont);
    if (files.length) { e.preventDefault(); addFontFiles(files); }
  });

  // ------------------------------------------------------------ export
  // Automatic file name, shown as the "Tên file" placeholder.
  function slug() {
    const t = drawnText().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
    return ("fontport-" + state.style + "-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).slice(0, 60);
  }
  // The name the user typed, minus characters file systems reject (\ / : * ? " < > | and control
  // characters) and a typed .svg/.png ending. Vietnamese letters are kept.
  function cleanName(s) {
    return s.normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ")
      .replace(/\.(svg|png)$/i, "").replace(/^[\s.]+|[\s.]+$/g, "").slice(0, 120);
  }
  const fileName = (ext, sc) => {
    const own = cleanName(state.filename);
    return own ? own + "." + ext : slug() + (sc ? "@" + sc + "x" : "") + "." + ext;
  };
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function pngBlob(art, sc) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = art.w * sc; c.height = art.h * sc;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("Không tạo được PNG"))), "image/png");
      };
      img.onerror = () => reject(new Error("Không vẽ được SVG"));
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(art.svg);
    });
  }
  let toastTimer = 0;
  function toast(msg, ok) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "toast " + (ok ? "ok" : "err");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.textContent = ""; }, ok ? 2500 : 7000);
  }
  $("dlSvg").addEventListener("click", () => {
    current = buildSVG();
    download(new Blob([current.svg], { type: "image/svg+xml" }), fileName("svg"));
  });
  $("dlPng").addEventListener("click", () => {
    current = buildSVG();
    const sc = +$("scale").value;
    pngBlob(current, sc).then((b) => download(b, fileName("png", sc)), (e) => toast(e.message, false));
  });
  $("copyPng").addEventListener("click", () => {
    if (!window.isSecureContext || !navigator.clipboard || !navigator.clipboard.write || typeof ClipboardItem === "undefined")
      return toast("Trình duyệt này không cho sao chép ảnh. Hãy bấm Tải PNG rồi kéo file vào Canva.", false);
    current = buildSVG();
    const sc = +$("scale").value;
    // Safari only allows the write if the ClipboardItem is made right in the click, so the PNG goes in as a Promise.
    const item = new ClipboardItem({ "image/png": pngBlob(current, sc) });
    navigator.clipboard.write([item]).then(
      () => toast(`Đã sao chép PNG ${sc}×. Dán vào Canva bằng ${mod}V.`, true),
      (e) => toast((e && e.name === "NotAllowedError" ? "Trình duyệt không cho phép ghi ảnh vào bộ nhớ tạm."
        : "Không sao chép được ảnh.") + " Hãy bấm Tải PNG rồi kéo file vào Canva.", false));
  });

  $("fontLinks").innerHTML = [["NeoPop Display VN Black", "NeoPopDisplayVN-Black.ttf"], ["NeoPop Display VN", "NeoPopDisplayVN-Regular.ttf"],
    ["NeoPop Text VN", "NeoPopTextVN-Regular.ttf"], ["NeoPop Candy VN", "NeoPopCandyVN-Regular.ttf"]]
    .map(([n, f]) => `<li><a href="fonts/${f}" download>${n} <small>(.ttf)</small></a></li>`).join("");

  fillFonts();
  refresh();
})();
