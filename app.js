// Fontport: turns text into NeoPop-styled vector art (SVG paths, no font needed) and PNG.
(function () {
  "use strict";
  const FONTS = window.FONTPORT_FONTS;
  const $ = (id) => document.getElementById(id);
  const NAVY = "#2e2a6b";
  const NONE = "none";        // a transparent color
  const CUSTOM = "__custom";  // palette name once the user picks a color by hand
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  // Defaults of the style options, chosen so that they draw exactly the original fixed look.
  // Sizes are % of the font size; directions are degrees on screen (0 = right, 90 = down).
  const deg = (a) => a * 180 / Math.PI, rad = (a) => a * Math.PI / 180;
  const T3D = { // block: 9 copies 0.9, 2.1 px apart at 170 px; shade: 2, 12 px past the block
    depth: 9 * Math.hypot(0.9, 2.1) / 1.7, dir: deg(Math.atan2(2.1, 0.9)), N: 9,
    shade: Math.hypot(2, 12) / 1.7, turn: deg(Math.atan2(12, 2) - Math.atan2(2.1, 0.9)) };
  const CANDY = { // line 7 px, halo 12 px, block 6 copies 2.1, 2.4 px apart at 210 px
    lw: 7 / 2.1, halo: 12 / 2.1, depth: 6 * Math.hypot(2.1, 2.4) / 2.1, dir: deg(Math.atan2(2.4, 2.1)), N: 6 };

  // STYLES[k]
  //   label, hint      the style button
  //   font, size       defaults applied when the style is picked
  //   fields           [key, label] color pickers; the renderer gets pal[key], a color value (see "colors")
  //   palettes         named presets that fill every field
  //   opts             style options, drawn automatically in "Tuỳ chỉnh kiểu" and passed to the
  //                    renderer as opts[key]. One entry:
  //                      {key, label, type: "range", min, max, step, value, unit}
  //                      {key, label, type: "check", value: true|false}
  //                      {key, label, type: "select", value, options: [[value, label], ...]}
  //                    optional on any entry:
  //                      sec: "Name"        starts a collapsible section with this title
  //                      when: "optKey"     shown only while that (check) option is on
  //                      note: (state) => "text" | ""   a short note after the control
  //                    EXTEND: add an entry here, then read opts.<key> in the style's render function.
  const PCT = " %"; // sizes in % of the font size
  const STYLES = {
    title3d: { label: "Tiêu đề 3D", hint: "Khối nổi bạc hà, tím", font: "display-black", size: 170,
      fields: [["top", "Nửa trên"], ["bottom", "Nửa dưới"], ["depthLight", "Khối (sáng)"], ["depthDark", "Khối (tối)"], ["shade", "Bóng đổ"], ["outline", "Viền ngoài"]],
      palettes: {
        "Bạc hà": { top: "#f3fffb", bottom: "#7ff0d2", depthLight: "#a47bff", depthDark: "#4b22c8", shade: "#1a0b5c", outline: "#1a0b5c" },
        "Vàng chanh": { top: "#fffbe0", bottom: "#ffd84d", depthLight: "#ffb35c", depthDark: "#d9531a", shade: "#5a1a0b", outline: "#5a1a0b" },
        "Hồng kẹo": { top: "#fff0f8", bottom: "#ff8fc6", depthLight: "#b78bff", depthDark: "#5a2fd6", shade: "#1a0b5c", outline: "#1a0b5c" },
        "Trắng xanh": { top: "#f4fbff", bottom: "#9fe3ff", depthLight: "#5ba8ff", depthDark: "#1f3fb8", shade: "#0b1a5c", outline: "#0b1a5c" } },
      opts: [
        { sec: "Khối 3D", key: "depth", label: "Độ sâu khối", type: "range", min: 0, max: 40, step: 0.5, value: T3D.depth, unit: PCT },
        { key: "dir", label: "Hướng khối", type: "range", min: 0, max: 359, step: 1, value: T3D.dir, unit: "°" },
        { sec: "Mặt chữ", key: "split", label: "Chia hai nửa màu", type: "range", min: 0, max: 100, step: 1, value: 52, unit: " %" },
        { key: "ow", label: "Độ dày viền ngoài", type: "range", min: 0, max: 10, step: 0.25, value: 0, unit: PCT },
        { sec: "Bóng đổ", key: "shadeOp", label: "Độ mờ bóng", type: "range", min: 0, max: 100, step: 1, value: 28, unit: " %" },
        { key: "shadeDist", label: "Khoảng cách bóng", type: "range", min: 0, max: 30, step: 0.5, value: T3D.shade, unit: PCT }
      ] },
    badge: { label: "Huy hiệu", hint: "Chữ trắng trên viên thuốc", font: "display", size: 72,
      fields: [["from", "Nền (trái)"], ["to", "Nền (phải)"], ["text", "Chữ"], ["textShadow", "Bóng chữ"], ["rim", "Viền"], ["shadow", "Bóng đế"]],
      palettes: {
        "Hồng cam": { from: "#ff5fb8", to: "#ff8a3d", text: "#ffffff", textShadow: "#b0247a", rim: "#ffffff", shadow: "#5a2fd6" },
        "Tím xanh": { from: "#7a4dff", to: "#27c8ff", text: "#ffffff", textShadow: "#3a1fa8", rim: "#ffffff", shadow: "#2a1b8f" },
        "Bạc hà": { from: "#22e1c7", to: "#9bff5a", text: "#1a1040", textShadow: "#ffffff", rim: "#ffffff", shadow: "#12a6b0" },
        "Vàng": { from: "#fff06a", to: "#ffb23d", text: "#3a1fa8", textShadow: "#ffffff", rim: "#ffffff", shadow: "#d9531a" } },
      opts: [ // pill: 155.6 % tall, 45 px past the text at 72 px, rim 6 px, base shadow 9 px
        { sec: "Viên thuốc", key: "pad", label: "Đệm hai bên", type: "range", min: 0, max: 150, step: 1, value: 4500 / 72, unit: PCT },
        { key: "height", label: "Chiều cao", type: "range", min: 80, max: 250, step: 1, value: 155.6, unit: PCT },
        { key: "round", label: "Bo góc", type: "range", min: 0, max: 100, step: 1, value: 100, unit: " %" },
        { key: "rim", label: "Độ dày viền", type: "range", min: 0, max: 30, step: 0.5, value: 600 / 72, unit: PCT },
        { key: "drop", label: "Độ lệch bóng đế", type: "range", min: 0, max: 40, step: 0.5, value: 900 / 72, unit: PCT },
        { key: "gloss", label: "Vệt sáng", type: "check", value: true },
        { key: "merge", label: "Gộp các dòng thành một viên", type: "check", value: false,
          note: (s) => (geoOf(s).curve ? "Chữ cong: mỗi dòng vẫn một viên." : "") }
      ] },
    candy: { label: "Candy viền", hint: "Viền tím than, khối pastel", font: "candy", size: 170,
      fields: [["face", "Mặt chữ"], ["depth", "Khối"], ["line", "Nét viền"], ["halo", "Viền sticker"]],
      palettes: {
        "Hồng": { face: "#ffffff", depth: "#ff8fc6", line: NAVY, halo: "#ffffff" },
        "Lavender": { face: "#ffffff", depth: "#a99cff", line: NAVY, halo: "#ffffff" },
        "Bạc hà": { face: "#ffffff", depth: "#8ff3d6", line: NAVY, halo: "#ffffff" },
        "Vàng": { face: "#ffffff", depth: "#ffd46b", line: NAVY, halo: "#ffffff" },
        "Mặt vàng": { face: "#ffe98a", depth: "#ff9db0", line: NAVY, halo: "#ffffff" } },
      opts: [
        { sec: "Viền", key: "lw", label: "Nét viền", type: "range", min: 0, max: 10, step: 0.1, value: CANDY.lw, unit: PCT },
        { key: "halo", label: "Viền sticker", type: "range", min: 0, max: 15, step: 0.1, value: CANDY.halo, unit: PCT },
        { sec: "Khối và bóng", key: "depth", label: "Độ sâu khối", type: "range", min: 0, max: 30, step: 0.5, value: CANDY.depth, unit: PCT },
        { key: "dir", label: "Hướng khối", type: "range", min: 0, max: 359, step: 1, value: CANDY.dir, unit: "°" },
        { key: "shadeOp", label: "Độ mờ bóng", type: "range", min: 0, max: 100, step: 1, value: 30, unit: " %" }
      ] },
    plain: { label: "Chữ trơn", hint: "Một màu, viền tuỳ chọn", font: "text", size: 64,
      fields: [["fill", "Chữ"], ["fill2", "Chữ (dưới)"], ["outline", "Viền"], ["shade", "Bóng đổ"]],
      palettes: { // "Chữ (dưới)" = "Chữ": one color until the user picks another one for the gradient
        "Tím đậm": { fill: "#2a1b8f", fill2: "#2a1b8f", outline: "#ffffff", shade: NAVY },
        "Trắng": { fill: "#ffffff", fill2: "#ffffff", outline: "#2a1b8f", shade: "#1a0b5c" },
        "Hồng": { fill: "#ff4fa3", fill2: "#ff4fa3", outline: "#ffffff", shade: "#5a2fd6" },
        "Bạc hà": { fill: "#22e1c7", fill2: "#22e1c7", outline: "#1a1040", shade: "#1a1040" } },
      opts: [
        { key: "ow", label: "Độ dày viền", type: "range", min: 0, max: 30, step: 1, value: 0, unit: " px" },
        { key: "shadow", label: "Bóng đổ cứng", type: "check", value: false },
        { key: "sAng", label: "Hướng bóng", type: "range", min: 0, max: 359, step: 1, value: 90, unit: "°", when: "shadow" },
        { key: "sDist", label: "Khoảng cách bóng", type: "range", min: 0, max: 30, step: 0.5, value: 6, unit: PCT, when: "shadow" },
        { key: "sOp", label: "Độ mờ bóng", type: "range", min: 0, max: 100, step: 1, value: 100, unit: " %", when: "shadow" }
      ] }
  };

  // ------------------------------------------------------------ geometry
  const r2 = (v) => Math.round(v * 100) / 100;
  // Path data as used here: "M x y L x y Q x1 y1 x y C x1 y1 x2 y2 x y Z", numbers separated by spaces.
  // parsePath -> [[cmd, n, n, ...], ...]; it also reads numbers that touch ("10-20", "1.5.5").
  function parsePath(d) {
    const out = [], re = /([MLQCZ])([^MLQCZ]*)/gi;
    let m;
    while ((m = re.exec(d))) out.push([m[1].toUpperCase(), ...(m[2].match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number)]);
    return out;
  }
  function movePath(d, s, tx, ty) {
    return parsePath(d).map(([cmd, ...n]) => {
      const o = [];
      for (let i = 0; i < n.length; i += 2) o.push(r2(n[i] * s + tx), r2(n[i + 1] * s + ty));
      return cmd + o.join(" ");
    }).join("");
  }
  // Affine matrices [a, b, c, d, e, f] as in SVG: x' = a·x + c·y + e, y' = b·x + d·y + f.
  // mul(m, n) applies n first, then m.
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const translateM = (x, y) => [1, 0, 0, 1, x, y];
  const scaleM = (s) => [s, 0, 0, s, 0, 0];
  const skewM = (deg) => [1, 0, -Math.tan(deg * Math.PI / 180), 1, 0, 0]; // positive leans right, around y = 0
  const rotM = (a, cx = 0, cy = 0) => { // a in radians, clockwise on screen (y down)
    const c = Math.cos(a), s = Math.sin(a);
    return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
  };
  // Parsed path -> path data string through matrix m.
  function pathStr(cmds, m) {
    let d = "";
    for (const c of cmds) {
      d += c[0];
      for (let i = 1; i < c.length; i += 2) {
        const p = apply(m, c[i], c[i + 1]);
        d += (i > 1 ? " " : "") + r2(p[0]) + " " + r2(p[1]);
      }
    }
    return d;
  }
  // Exact bounding box [x0, y0, x1, y1] of a parsed path through matrix m (curve extremes included).
  function pathBox(cmds, m, box) {
    let px = 0, py = 0, sx = 0, sy = 0;
    const add = (x, y) => {
      if (!box) box = [x, y, x, y];
      else { if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (x > box[2]) box[2] = x; if (y > box[3]) box[3] = y; }
    };
    const roots = (a, b, c) => { // real roots of a·t² + b·t + c in (0, 1)
      if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? [] : [-c / b];
      const D = b * b - 4 * a * c;
      if (D < 0) return [];
      const q = Math.sqrt(D);
      return [(-b + q) / (2 * a), (-b - q) / (2 * a)];
    };
    for (const c of cmds) {
      if (c[0] === "Z") { px = sx; py = sy; continue; }
      const p = [];
      for (let i = 1; i < c.length; i += 2) p.push(apply(m, c[i], c[i + 1]));
      if (!p.length) continue;
      const e = p[p.length - 1];
      if (c[0] === "Q" && p.length === 2) {
        for (let k = 0; k < 2; k++) {
          const a0 = k ? py : px, a1 = p[0][k], a2 = p[1][k], den = a0 - 2 * a1 + a2;
          if (Math.abs(den) < 1e-9) continue;
          const t = (a0 - a1) / den;
          if (t > 0 && t < 1) {
            const u = 1 - t;
            add(u * u * px + 2 * u * t * p[0][0] + t * t * e[0], u * u * py + 2 * u * t * p[0][1] + t * t * e[1]);
          }
        }
      } else if (c[0] === "C" && p.length === 3) {
        for (let k = 0; k < 2; k++) {
          const a0 = k ? py : px, a1 = p[0][k], a2 = p[1][k], a3 = p[2][k];
          for (const t of roots(-a0 + 3 * a1 - 3 * a2 + a3, 2 * (a0 - 2 * a1 + a2), a1 - a0)) {
            if (!(t > 0 && t < 1)) continue;
            const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
            add(w[0] * px + w[1] * p[0][0] + w[2] * p[1][0] + w[3] * e[0], w[0] * py + w[1] * p[0][1] + w[2] * p[1][1] + w[3] * e[1]);
          }
        }
      }
      add(e[0], e[1]);
      if (c[0] === "M") { sx = e[0]; sy = e[1]; }
      px = e[0]; py = e[1];
    }
    return box;
  }
  // Parsed outlines, cached per glyph entry ([advance, path, bbox] arrays are never changed once made).
  const parsed = new WeakMap();
  function cmdsOf(g) {
    let c = parsed.get(g);
    if (!c) parsed.set(g, (c = g[1] ? parsePath(g[1]) : []));
    return c;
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
  // x-height of an uploaded font: OS/2 sxHeight, else the top of "x".
  function xHeightOf(font) {
    if (font.xh == null) {
      const os2 = font.ot.tables.os2, x = otOne(font, "x");
      font.xh = (os2 && os2.sxHeight) || (x && x[2] ? x[2][3] : font.cap * 0.7);
    }
    return font.xh;
  }
  // Combining marks: U+031B (horn) sits on the right; U+0316–0333 hang below; the rest sit above.
  const HORN = "\u031B", isBelow = (m) => /[\u0316-\u0319\u031C-\u0333]/.test(m), isAbove = (m) => m !== HORN && !isBelow(m);
  function otGlyph(font, ch) {
    if (ch in font.glyphs) return font.glyphs[ch];
    let v = otOne(font, ch);
    // No precomposed glyph (common for Vietnamese): place the base letter and its combining marks.
    // Keep as much composed as the font has, e.g. "ử" -> "ư" + hook above.
    const parts = [];
    if (!v) for (const m of ch.normalize("NFD")) {
      const joined = parts.length ? (parts[parts.length - 1] + m).normalize("NFC") : "";
      if (joined.length === 1 && otOne(font, joined)) parts[parts.length - 1] = joined; else parts.push(m);
    }
    if (parts.length > 1) {
      // The font has no mark-to-base anchors we can read (opentype.js skips GPOS mark tables), so estimate:
      // marks above are centered on the letter's body and lifted by how much the letter (or the mark below
      // them) rises over the x-height; marks below are centered; the horn keeps its place on the right.
      const marks = parts.slice(1);
      let base = parts[0];
      if ((base === "i" || base === "j") && marks.some(isAbove) && otOne(font, base === "i" ? "ı" : "ȷ")) base = base === "i" ? "ı" : "ȷ";
      const b = otOne(font, base), gs = marks.map((m) => otOne(font, m));
      if (b && gs.every(Boolean)) {
        const plain = base.normalize("NFD")[0]; // body without its own marks: "ơ" -> "o", "â" -> "a"
        const body = (plain !== base && otOne(font, plain)) || b;
        const bb = body[2] || [0, 0, body[0], 0], xh = xHeightOf(font), cap = font.cap;
        const cx = (bb[0] + bb[2]) / 2;
        // Most fonts draw marks for lowercase (just over the x-height); some (Arial) draw them for capitals.
        // A mark drawn for capitals is moved by (top − cap height), so it also comes down onto lowercase.
        const lift = (y, top) => (y > (xh + cap) / 2 ? top - cap : Math.max(0, top - xh));
        let d = b[1], box = b[2] ? b[2].slice() : null, top = b[2] ? b[2][3] : 0;
        marks.forEach((m, j) => {
          const g = gs[j], mb = g[2];
          if (!g[1] || !mb) return;
          let dx, dy;
          if (m === HORN) { dx = body[0]; dy = lift(mb[3], bb[3]); }
          else if (isBelow(m)) { dx = cx - (mb[0] + mb[2]) / 2; dy = Math.min(0, bb[1]); }
          else { dx = cx - (mb[0] + mb[2]) / 2; dy = lift(mb[1], top); top = mb[3] + dy; }
          d += movePath(g[1], 1, dx, -dy);
          const t = [mb[0] + dx, mb[1] + dy, mb[2] + dx, mb[3] + dy];
          box = box ? union(box, t) : t;
        });
        v = [b[0], d, box];
      }
    }
    font.glyphs[ch] = v;
    return v;
  }
  // Glyph used for kerning: the character's own glyph, or the base letter of a composed one.
  function kernGlyph(font, ch) {
    const k = font.kidx || (font.kidx = {});
    if (!(ch in k)) {
      let g = font.ot.charToGlyph(ch);
      if (!g || !g.index) g = font.ot.charToGlyph(ch.normalize("NFD")[0]);
      k[ch] = g && g.index ? g.index : 0;
    }
    return k[ch];
  }
  // Pair kerning in font units. GPOS kerning that opentype.js can read comes first; it cannot read GPOS
  // lookups wrapped in extension lookups (type 9, e.g. Arial), so the old "kern" table fills in.
  function kernValue(ot, a, b) {
    const t = ot.position && ot.position.defaultKerningTables;
    return (t && t.length ? ot.position.getKerningValue(t, a, b) : 0) || (ot.kerningPairs && ot.kerningPairs[a + "," + b]) || 0;
  }
  const missing = new Set();
  function glyphFor(font, ch) {
    const get = font.ot ? (c) => otGlyph(font, c) : (c) => font.glyphs[c];
    const g = get(ch) || get(ch.toUpperCase());
    if (g) return g;
    if (!/\s/.test(ch)) missing.add(ch);
    return get("?") || get(" ");
  }

  // layout(text, fontKey, size, track, lh, align, geo) -> L
  //   geo: {curve: -100..100 (% of a half circle; + arches up, − smiles), skew: degrees (+ leans right),
  //         rotate: degrees (+ clockwise)}
  // Each glyph is placed rigidly: skewed around its own baseline, then set on its line (a straight line, or
  // an arc when curved) turned to the line's direction at the middle of its advance, then the whole block
  // is rotated. Styles add their screen-direction offsets (3D depth, shadows) afterwards.
  //   L = {lines, glyphs, box, size, cap, geo, G}
  //     box     exact bounds of all glyph shapes after every transform
  //     G       the block rotation matrix (applied last)
  //   glyph = {ch, line, pen, adv, base, cmds, s, m, angle, d, box}
  //     pen, adv  position along its line from the line start and advance, px (kerning and spacing applied)
  //     base      the line's baseline in the straight, unrotated layout
  //     cmds      parsed outline in FONT UNITS (y down, origin = pen on the baseline); shared, do not change
  //     s         px per font unit; m: matrix font units -> final px (scale, skew, place on line, rotate)
  //     angle     final direction of the glyph's baseline, radians (0 = left to right, + clockwise)
  //     d, box    final path data and exact bounds ("" / null for a space)
  //   line = {glyphs, d, w, x, base, cap, r, box, at(p, h), angle(p)}
  //     w, x      width and align offset in the straight layout; r: signed radius (0 = straight)
  //     at(p, h)  final [x, y] of the point p px along the line (from its start, before skew) and h px above
  //               the baseline: follows the curve and the rotation. at(p, cap / 2) is the line's center line.
  //     angle(p)  final direction of the line at p, radians
  //   Only lines with ink are in L.lines.
  function layout(text, fontKey, size, track, lh, align, geo) {
    geo = { curve: 0, skew: 0, rotate: 0, ...geo };
    const font = FONTS[fontKey], s = size / font.upm, cap = font.cap * s;
    const lines = text.normalize("NFC").split("\n").map((row, i) => {
      const base = i * size * lh, glyphs = [];
      let x = 0, prev = 0;
      for (const ch of row) {
        const g = glyphFor(font, ch);
        if (!g) continue;
        if (font.ot) {
          const k = kernGlyph(font, ch);
          if (prev && k) x += kernValue(font.ot, prev, k) * s;
          prev = k;
        }
        glyphs.push({ ch, line: i, pen: x, adv: g[0] * s, base, cmds: cmdsOf(g), s });
        x += g[0] * s + track;
      }
      return { glyphs, w: Math.max(0, x - track), base, cap };
    });
    const maxW = Math.max(...lines.map((l) => l.w), 1);
    // Curve: lines sit on concentric arcs, lower lines on smaller (arch) or larger (smile) ones, and the most
    // bent line spans an arc of θ (one line arched: R = width / θ). Distances along a line are measured on
    // its inner edge (the baseline of an arch, the cap line of a smile), so letters keep their spacing where
    // they crowd and fan out on the other side. Alignment is kept as angles: left lines start where the most
    // bent one starts, right lines end where it ends.
    const theta = Math.max(-100, Math.min(100, +geo.curve || 0)) / 100 * Math.PI;
    const curved = Math.abs(theta) > 1e-3, sg = Math.sign(theta), cx0 = maxW / 2, inner = theta < 0 ? cap : 0;
    // Signed radius of the first line's inner edge; a line's inner edge radius is that minus its baseline.
    // Tighter arcs crowd short words into a knot, so it stays at least 0.6 × size.
    const MIN_R = size * 0.6;
    const Rin = curved ? sg * Math.max(MIN_R, ...lines.map((l) => l.w / Math.abs(theta) + sg * l.base)) : 0;
    const radius = (l) => { const r = Rin - l.base; return r * Rin <= 0 || Math.abs(r) < MIN_R ? sg * MIN_R : r; };
    const A = curved ? Math.max(...lines.map((l) => l.w / Math.abs(radius(l)))) * sg : 0; // the widest arc's angle
    for (const l of lines) {
      l.x = align === "left" ? 0 : align === "right" ? maxW - l.w : (maxW - l.w) / 2;
      if (curved) {
        const ri = radius(l), r = ri - inner, cy = l.base + r; // r: signed radius of the baseline
        const a0 = align === "left" ? -A / 2 : align === "right" ? A / 2 - l.w / ri : -l.w / (2 * ri);
        l.r = r;
        l.frame = (p, h) => {
          const a = a0 + p / ri;
          let q = r + h;
          if (q * r < 0) q = 0; // past the arc's center
          return [cx0 + q * Math.sin(a), cy - q * Math.cos(a), a];
        };
      } else {
        l.r = 0;
        l.frame = (p, h) => [l.x + p, l.base - h, 0];
      }
      for (const g of l.glyphs) {
        const [fx, fy, a] = l.frame(g.pen + g.adv / 2, 0);
        g.place = mul(translateM(fx, fy), mul(rotM(a), mul(translateM(-g.adv / 2, 0), mul(skewM(geo.skew || 0), scaleM(s)))));
        g.angle = a;
      }
    }
    // Rotate the block around the middle of its ink.
    let pre = null;
    for (const l of lines) for (const g of l.glyphs) pre = pathBox(g.cmds, g.place, pre);
    if (!pre) pre = [0, -cap, maxW, 0];
    const rot = (+geo.rotate || 0) * Math.PI / 180, G = rotM(rot, (pre[0] + pre[2]) / 2, (pre[1] + pre[3]) / 2);
    let all = null;
    for (const l of lines) {
      l.d = "";
      l.box = null;
      for (const g of l.glyphs) {
        g.m = mul(G, g.place);
        delete g.place;
        g.angle += rot;
        g.d = g.cmds.length ? pathStr(g.cmds, g.m) : "";
        g.box = g.cmds.length ? pathBox(g.cmds, g.m, null) : null;
        if (g.box) { l.box = l.box ? union(l.box, g.box) : g.box.slice(); l.d += g.d; }
      }
      const frame = l.frame;
      delete l.frame;
      l.at = (p, h) => { const f = frame(p, h); return apply(G, f[0], f[1]); };
      l.angle = (p) => frame(p, 0)[2] + rot;
      if (l.box) all = all ? union(all, l.box) : l.box.slice();
    }
    return { lines: lines.filter((l) => l.d), glyphs: lines.flatMap((l) => l.glyphs), box: all || [0, 0, 1, 1], size, cap, geo, G };
  }
  // band(l, p0, p1, h, half, rad = half) -> {d, box}: a pill around line l, centered h px above its baseline,
  // half px thick each side, whose straight (or curved) part runs from p0 to p1 along the line and whose ends
  // add half px on each side. rad is the corner radius of the ends: half = round ends (a stadium), 0 = square.
  // The sides follow the line's curve and the block rotation; each end is drawn square to the line at p0/p1.
  //   l: a layout line, or anything with r (0 = straight), at(p, h) and angle(p)
  function band(l, p0, p1, h, half, rad = half) {
    if (p1 < p0) p0 = p1 = (p0 + p1) / 2;
    const pt = (q) => r2(q[0]) + " " + r2(q[1]);
    const turn = (a, m, b) => ((m[0] - a[0]) * (b[1] - m[1]) - (m[1] - a[1]) * (b[0] - m[0]) > 0 ? 1 : 0); // 1 = clockwise
    const samples = [];
    // the points of a circle (center c, radius R) furthest left/up/right/down that lie on its arc from angle t0
    // turning by s (radians, + clockwise on screen): with the samples they make the box exact on large arcs
    const extremes = (c, R, t0, s) => {
      const lo = Math.min(t0, t0 + s), hi = Math.max(t0, t0 + s), Q = Math.PI / 2;
      for (let q = Math.ceil(lo / Q); q * Q <= hi; q++) samples.push([c[0] + R * Math.cos(q * Q), c[1] + R * Math.sin(q * Q)]);
    };
    // edge at height hh from pa to pb (current point is at(pa, hh))
    const edge = (pa, pb, hh) => {
      const a = l.at(pa, hh), m = l.at((pa + pb) / 2, hh), b = l.at(pb, hh);
      for (let i = 0; i <= 16; i++) samples.push(l.at(pa + (pb - pa) * i / 16, hh));
      const q = l.r ? Math.abs(l.r + hh) : 0;
      if (!l.r || q < 0.01 || (l.r + hh) * l.r < 0) return "L" + pt(b);
      const C = l.at(pa, -l.r); // the arc's center
      extremes(C, q, Math.atan2(a[1] - C[1], a[0] - C[0]), l.angle(pb) - l.angle(pa));
      const sw = turn(a, m, b);
      return `A${r2(q)} ${r2(q)} 0 0 ${sw} ${pt(m)}A${r2(q)} ${r2(q)} 0 0 ${sw} ${pt(b)}`;
    };
    // end at p, from height h+dir·half to h−dir·half, bulging along the line direction (dir 1 = forward)
    const cap = (p, dir) => {
      const c = l.at(p, h), a = l.angle(p), from = l.at(p, h + dir * half), to = l.at(p, h - dir * half);
      if (rad < half - 1e-6) {
        // Rounded rectangle end in the frame of the line at p: f forward, s to the side we start on.
        const rr = Math.max(0, rad), f = [dir * Math.cos(a), dir * Math.sin(a)], s = [dir * Math.sin(a), -dir * Math.cos(a)];
        const loc = (u, v) => [c[0] + u * f[0] + v * s[0], c[1] + u * f[1] + v * s[1]];
        for (const [cu, cv, a0] of [[half - rr, half - rr, 90], [half - rr, rr - half, 0]])
        {
          const t0 = a0 * Math.PI / 180, C = loc(cu, cv), S = loc(cu + rr * Math.cos(t0), cv + rr * Math.sin(t0));
          for (let i = 0; i <= 6; i++) { const t = (a0 - 90 * i / 6) * Math.PI / 180; samples.push(loc(cu + rr * Math.cos(t), cv + rr * Math.sin(t))); }
          extremes(C, rr, Math.atan2(S[1] - C[1], S[0] - C[0]), Math.PI / 2); // (f, s) is mirrored: local − is screen +
        }
        const R = r2(rr), arc = (q) => (rr > 0.01 ? `A${R} ${R} 0 0 1 ${pt(q)}` : "L" + pt(q)); // clockwise: (f, s) keeps the screen's turn
        return "L" + pt(loc(half - rr, half)) + arc(loc(half, half - rr)) + "L" + pt(loc(half, rr - half)) + arc(loc(half - rr, -half)) + "L" + pt(to);
      }
      const tip = [c[0] + dir * half * Math.cos(a), c[1] + dir * half * Math.sin(a)];
      for (let i = 0; i <= 12; i++) {
        const t = a - Math.PI / 2 + (dir < 0 ? Math.PI : 0) + Math.PI * i / 12;
        samples.push([c[0] + half * Math.cos(t), c[1] + half * Math.sin(t)]);
      }
      extremes(c, half, a - Math.PI / 2 + (dir < 0 ? Math.PI : 0), Math.PI);
      if (half < 0.01) return "L" + pt(to);
      const sw = turn(from, tip, to), R = r2(half);
      return `A${R} ${R} 0 0 ${sw} ${pt(tip)}A${R} ${R} 0 0 ${sw} ${pt(to)}`;
    };
    const d = "M" + pt(l.at(p0, h + half)) + edge(p0, p1, h + half) + cap(p1, 1) + edge(p1, p0, h - half) + cap(p0, -1) + "Z";
    let box = null;
    for (const q of samples) box = box ? union(box, [q[0], q[1], q[0], q[1]]) : [q[0], q[1], q[0], q[1]];
    return { d, box };
  }
  const union = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const grow = (b, l, t, r, bt) => [b[0] - l, b[1] - t, b[2] + r, b[3] + bt];
  const shift = (b, x, y) => [b[0] + x, b[1] + y, b[2] + x, b[3] + y];

  // ------------------------------------------------------------ colors
  // A color value is "#rrggbb" (solid), "#rrggbbaa" (aa = opacity 00–ff, only written below 100 %) or "none"
  // (⊘, transparent). Opacity is kept in whole percents, aa = round(pct × 2.55), which reads back exactly.
  // Values saved before opacity existed ("#rrggbb", "none") mean what they meant.
  const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0");
  const pctOf = (c) => (c === NONE ? 0 : c.length === 9 ? Math.round(parseInt(c.slice(7), 16) / 2.55) : 100);
  const alphaOf = (c) => pctOf(c) / 100;
  const rgbOf = (c) => (c === NONE ? NONE : c.slice(0, 7));
  const withPct = (rgb, pct) => (pct >= 100 ? rgb : rgb + hex2(Math.max(0, pct) * 2.55));
  // "#abc", "abc", "#aabbcc", "aabbcc" -> "#aabbcc"; anything else -> null
  function parseHex(s) {
    s = String(s).trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, "$&$&");
    return /^[0-9a-f]{6}$/i.test(s) ? "#" + s.toLowerCase() : null;
  }
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const op = (a) => (a < 1 ? ` opacity="${r3(Math.max(0, a))}"` : "");
  // Paint of one shape in color c, times an extra opacity. A shape drawn as several stacked copies is painted
  // in plain rgb inside group(), so its opacity applies once to the whole stack and overlaps don't darken.
  const solid = (c, extra = 1) => (c === NONE ? `fill="none"` : `fill="${rgbOf(c)}"${op(alphaOf(c) * extra)}`);
  const stroked = (c, w, extra = 1) => (c === NONE ? `fill="none"`
    : `fill="${rgbOf(c)}" stroke="${rgbOf(c)}" stroke-width="${r2(w * 2)}" stroke-linejoin="round"${op(alphaOf(c) * extra)}`);
  const group = (inner, a) => (inner && a < 1 ? `<g opacity="${r3(a)}">${inner}</g>` : inner);
  // Gradient stop; opacity goes into stop-opacity.
  const stop = (o, c) => {
    const a = alphaOf(c);
    return `<stop offset="${o}" stop-color="${c === NONE ? "#000" : rgbOf(c)}"${a < 1 ? ` stop-opacity="${r3(a)}"` : ""}/>`;
  };
  // Mix of two colors, opacity included. Mixing with "none" keeps the other color.
  function lerp(a, b, t) {
    if (a === NONE) return b;
    if (b === NONE) return a;
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b), pa = pctOf(a), pb = pctOf(b);
    return withPct("#" + A.map((v, i) => hex2(v + (B[i] - v) * t)).join(""), Math.round(pa + (pb - pa) * t));
  }
  const thin = (...cs) => cs.some((c) => alphaOf(c) < 1); // some color is not fully solid (⊘ or below 100 %)
  const P = (d, attrs, dx, dy) => `<path d="${d}"${dx || dy ? ` transform="translate(${r2(dx || 0)} ${r2(dy || 0)})"` : ""} ${attrs}/>`;
  // The same shape in black (stroke w each side) for knockout masks.
  const cutP = (d, dx, dy, w) => P(d, w ? `fill="#000" stroke="#000" stroke-width="${r2(w * 2)}" stroke-linejoin="round"` : `fill="#000"`, dx, dy);
  // Linear gradient from point a (offset 0) to point b (offset 1), in the SVG's own coordinates.
  const linGrad = (id, a, b, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r2(a[0])}" y1="${r2(a[1])}" ` +
    `x2="${r2(b[0])}" y2="${r2(b[1])}">${stops}</linearGradient>`;
  // Fill running along each glyph's own "up", from the cap line (offset 0) to the baseline (offset 1): straight
  // lines share one gradient, curved lines get one per glyph (at the middle of its advance) so it follows the arc.
  function upFill(L, prefix, stops) {
    let defs = "", body = "", n = 0;
    const face = (d, l, p) => {
      const id = prefix + n++;
      defs += linGrad(id, l.at(p, l.cap), l.at(p, 0), stops);
      body += P(d, `fill="url(#${id})"`);
    };
    for (const l of L.lines) {
      if (!l.r) face(l.d, l, 0);
      else for (const g of l.glyphs) if (g.d) face(g.d, l, g.pen + g.adv / 2);
    }
    return { defs, body };
  }

  // ------------------------------------------------------------ layers and knockout
  // A renderer returns its art as layers, bottom first: {body, cut, see}
  //   body  the layer's SVG;  see: it uses a color that is not fully solid;  cut: (when see) its shapes in black
  // compose() stacks them. With "Đục lỗ" (knock) on, a see-through layer erases everything below it inside
  // its shapes (a <mask> on the group of lower layers), so its transparent parts show the background.
  const layer = (body, see, cut) => ({ body, see, cut: see ? cut() : "" });
  function compose(layers, knock, box) {
    let defs = "", body = "", n = 0;
    const [x, y] = box, w = box[2] - x, h = box[3] - y, area = `x="${x}" y="${y}" width="${w}" height="${h}"`;
    for (const ly of layers) {
      if (knock && ly.see && ly.cut && body) {
        const id = "ko" + n++;
        defs += `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/>${ly.cut}</mask>`;
        body = `<g mask="url(#${id})">${body}</g>`;
      }
      body += ly.body;
    }
    return { defs, body };
  }
  // Copies of path d moved by e·(dx, dy) for e = from down to to, in color c, stroked w each side (0 = fill only).
  function stack(d, c, from, to, dx, dy, w) {
    let body = "";
    if (c !== NONE) for (let e = from; e >= to; e--) body += P(d, w ? stroked(rgbOf(c), w) : `fill="${rgbOf(c)}"`, dx * e, dy * e);
    return layer(group(body, alphaOf(c)), thin(c), () => {
      let cut = "";
      for (let e = from; e >= to; e--) cut += cutP(d, dx * e, dy * e, w);
      return cut;
    });
  }
  // Block of N copies along a direction: count and step, keeping the default spacing per % of depth.
  function blockSteps(size, depth, dirDeg, def) {
    const len = size * depth / 100, a = rad(dirDeg);
    const N = len > 0.05 ? Math.min(60, Math.max(1, Math.round(def.N * depth / def.depth))) : 0;
    return { N, a, dx: N ? len / N * Math.cos(a) : 0, dy: N ? len / N * Math.sin(a) : 0 };
  }

  // ------------------------------------------------------------ styles
  // render(L, size, pal, opts) -> {defs, layers, box}
  //   L     layout() result, size: font size in px, pal: {field: color value}, opts: {optKey: value} (defaults filled in)
  //   Sizes in opts are % of the font size, directions degrees on screen.
  function renderTitle3d(L, size, pal, o) {
    const k = size / 170, { N, a, dx, dy } = blockSteps(size, o.depth, o.dir, T3D);
    const sl = size * o.shadeDist / 100, sa = a + rad(T3D.turn), sop = o.shadeOp / 100;
    const shx = dx * N + sl * Math.cos(sa), shy = dy * N + sl * Math.sin(sa); // the shade lies past the block
    const ow = size * o.ow / 100, m = 2 * k + ow, all = L.lines.map((l) => l.d).join(""), layers = [];
    const box = [grow(L.box, 2 + ow, 2 + ow, m, m), grow(shift(L.box, dx * N, dy * N), m, m, m, m),
      grow(shift(L.box, shx, shy), m, m, m, m)].reduce(union);
    let defs = "";
    layers.push(layer(pal.shade === NONE || !sop ? "" : P(all, ow ? stroked(pal.shade, ow, sop) : solid(pal.shade, sop), shx, shy),
      thin(pal.shade), () => cutP(all, shx, shy, ow)));
    // "Viền ngoài": a stroke around the face and every block copy, under the block.
    if (ow > 0) layers.push(stack(all, pal.outline, N, 0, dx, dy, ow));
    // Block: copies from light (next to the face) to dark. When the two ends have different opacities, each
    // copy's opacity comes from a gray mask in which nearer copies paint over farther ones, like the colors do.
    const cols = [];
    for (let e = N; e >= 1; e--) cols.push([e, lerp(pal.depthLight, pal.depthDark, N > 1 ? (e - 1) / (N - 1) : 0)]);
    if (cols.length) {
      const as = cols.map(([, c]) => alphaOf(c));
      let inner = "";
      for (const [e, c] of cols) if (c !== NONE) inner += P(all, `fill="${rgbOf(c)}"`, dx * e, dy * e);
      let body = group(inner, as[0]);
      if (inner && as.some((v) => v !== as[0])) {
        const [x, y, x1, y1] = box.map(r2);
        defs += `<mask id="dm" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${r2(x1 - x)}" height="${r2(y1 - y)}" ` +
          `style="mask-type:luminance" color-interpolation="sRGB">` +
          cols.map(([e], i) => P(all, `fill="#${hex2(as[i] * 255).repeat(3)}"`, dx * e, dy * e)).join("") + `</mask>`;
        body = `<g mask="url(#dm)">${inner}</g>`;
      }
      layers.push(layer(body, as.some((v) => v < 1), () => cols.map(([e]) => cutP(all, dx * e, dy * e)).join("")));
    }
    // Two-tone face: split at o.split % of the way down from the cap height to the baseline, along each
    // glyph's own "up", so on a curve the split follows the arc.
    const sp = o.split / 100, light = (c, t) => (c === NONE ? NONE : withPct(lerp(rgbOf(c), "#ffffff", t), pctOf(c)));
    const face = upFill(L, "fp", `${stop(0, light(pal.top, 0.7))}${stop(sp, pal.top)}${stop(sp, light(pal.bottom, 0.4))}${stop(1, pal.bottom)}`);
    defs += face.defs;
    layers.push(layer(face.body, thin(pal.top, pal.bottom), () => cutP(all)));
    return { defs, layers, box };
  }
  function renderBadge(L, size, pal, o) {
    // The pill is a band around each line's center line (cap height / 2), so it bends with the curve and
    // turns with the rotation. Shadows stay straight down the screen.
    const k = size / 72, ext = size * o.pad / 100, sw = size * o.rim / 100, drop = size * o.drop / 100, f = o.round / 100;
    const H = size * o.height / 200, lines = L.lines, layers = [];
    let defs = "", box = null;
    let units = lines.map((l) => ({ l, hc: l.cap / 2, half: H, d: l.d }));
    // "Gộp các dòng": straight lines share one pill from the first line's cap line to the last baseline.
    // On a curve the lines' arcs are not parallel, so each keeps its own.
    if (o.merge && lines.length > 1 && lines.every((l) => !l.r)) {
      const l0 = lines[0], D = lines[lines.length - 1].base - l0.base;
      const x0 = Math.min(...lines.map((l) => l.x)), x1 = Math.max(...lines.map((l) => l.x + l.w));
      const v = { r: 0, w: x1 - x0, at: (p, h) => l0.at(p + x0 - l0.x, h), angle: () => l0.angle(0) };
      units = [{ l: v, hc: (l0.cap - D) / 2, half: H + D / 2, d: lines.map((l) => l.d).join("") }];
    }
    units.forEach(({ l, hc, half, d }, i) => {
      const p0 = -ext + half, p1 = l.w + ext - half;
      const rim = band(l, p0, p1, hc, half + sw, f * (half + sw)), pill = band(l, p0, p1, hc, half, f * half);
      defs += linGrad("bg" + i, l.at(Math.min(p0, p1) - half, hc), l.at(Math.max(p0, p1) + half, hc), stop(0, pal.from) + stop(1, pal.to));
      const add = (c, shape, dy, body) => layers.push(layer(c === NONE ? "" : body, thin(c), () => cutP(shape, 0, dy)));
      add(pal.shadow, rim.d, drop, P(rim.d, solid(pal.shadow), 0, drop));
      add(pal.rim, rim.d, 0, P(rim.d, solid(pal.rim)));
      layers.push(layer(P(pill.d, `fill="url(#bg${i})"`), thin(pal.from, pal.to), () => cutP(pill.d)));
      let gloss = null;
      if (o.gloss) {
        // the streak runs g px into each end: 19 px at 72 px (as before), less on a tall pill so it stays inside the round end
        const g = Math.min(half - 37 * k, Math.sqrt(Math.max(0, half * half - (half - 10 * k) ** 2)) - 12 * k);
        gloss = band(l, p0 - g, p1 + g, hc + half - 21 * k, 11 * k, f * 11 * k);
        layers.push(layer(P(gloss.d, `fill="#ffffff" opacity="0.28"`), false));
      }
      add(pal.textShadow, d, 5 * k, P(d, solid(pal.textShadow), 0, 5 * k));
      add(pal.text, d, 0, P(d, solid(pal.text)));
      let b = union(rim.box, grow(rim.box, 0, -drop, 0, drop));
      if (gloss) b = union(b, gloss.box);
      box = box ? union(box, b) : b;
    });
    const text = union(L.box, shift(L.box, 0, 5 * k)); // with its shadow, which can drop below a short pill
    return { defs, layers, box: grow(box ? union(box, text) : text, 2, 2, 2, 2) };
  }
  function renderCandy(L, size, pal, o) {
    const lw = size * o.lw / 100, halo = size * o.halo / 100, { N, a, dx, dy } = blockSteps(size, o.depth, o.dir, CANDY);
    const t = a - rad(CANDY.dir), sop = o.shadeOp / 100; // the shade drops 0.8 × halo below the block, turned with it
    const shx = dx * N - 0.8 * halo * Math.sin(t), shy = dy * N + 0.8 * halo * Math.cos(t);
    const all = L.lines.map((l) => l.d).join(""), layers = [], hw = lw + halo;
    layers.push(layer(pal.line === NONE || !sop ? "" : P(all, stroked(pal.line, hw, sop), shx, shy), thin(pal.line), () => cutP(all, shx, shy, hw)));
    if (hw > 0.01) layers.push(stack(all, pal.halo, N, 0, dx, dy, hw));
    if (lw > 0.01) layers.push(stack(all, pal.line, N, 0, dx, dy, lw));
    layers.push(stack(all, pal.depth, N, 1, dx, dy, 0));
    layers.push(layer(pal.face === NONE ? "" : P(all, solid(pal.face)), thin(pal.face), () => cutP(all)));
    const pad = hw + 2;
    const box = [grow(L.box, pad, pad, pad, pad), grow(shift(L.box, dx * N, dy * N), pad, pad, pad, pad),
      grow(shift(L.box, shx, shy), pad, pad, pad, pad + 0.2 * halo)].reduce(union);
    return { defs: "", layers, box };
  }
  function renderPlain(L, size, pal, o) {
    const ow = +o.ow, sh = !!o.shadow, all = L.lines.map((l) => l.d).join(""), layers = [];
    const fill = pal.fill, fill2 = pal.fill2 || fill, sop = o.sOp / 100;
    // shadow distance: o.sDist % of the size, at least 2 px at the default (as before)
    const len = sh && o.sDist > 0 ? Math.max(Math.min(2, o.sDist / 3), size * o.sDist / 100) : 0, a = rad(o.sAng);
    const ox = len * Math.cos(a), oy = len * Math.sin(a);
    let defs = "", box = grow(L.box, ow + 2, ow + 2, ow + 2, ow + 2);
    if (sh) {
      layers.push(layer(pal.shade === NONE || !sop ? "" : P(all, ow ? stroked(pal.shade, ow, sop) : solid(pal.shade, sop), ox, oy),
        thin(pal.shade), () => cutP(all, ox, oy, ow)));
      box = union(box, grow(shift(L.box, ox, oy), ow + 2, ow + 2, ow + 2, ow + 2));
    }
    if (ow) layers.push(layer(pal.outline === NONE ? "" : P(all, stroked(pal.outline, ow)), thin(pal.outline), () => cutP(all, 0, 0, ow)));
    let body;
    if (fill === fill2) body = fill === NONE ? "" : P(all, solid(fill));
    else { // "Chữ" at the cap line to "Chữ (dưới)" at the baseline
      const g = upFill(L, "pg", stop(0, fill) + stop(1, fill2));
      defs += g.defs;
      body = g.body;
    }
    layers.push(layer(body, thin(fill, fill2), () => cutP(all)));
    return { defs, layers, box };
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
    curve: 0,                       // "Uốn cong", -100..100 % (+ arches up, − smiles), see layout()
    skew: 0,                        // "Nghiêng", -30..30 degrees (+ leans right)
    rotate: 0,                      // "Xoay", -180..180 degrees (+ clockwise), the whole block
    filename: "",                   // "" = automatic name, see slug()
    knock: false,                   // "Đục lỗ phần trong suốt": see-through layers erase what is below them, see compose()
    per: Object.fromEntries(Object.keys(STYLES).map((k) => [k, styleDefaults(k)]))
  };
  const cur = () => state.per[state.style];
  // Shared shape settings ("Biến dạng") as layout() takes them; 0 when missing.
  const WARP = { curve: " %", skew: "°", rotate: "°" };
  const geoOf = (s) => ({ curve: +s.curve || 0, skew: +s.skew || 0, rotate: +s.rotate || 0 });
  // opts of a style with defaults filled in, so an option added later always has a value
  const optsOf = (k) => ({ ...styleDefaults(k).opts, ...state.per[k].opts });
  // colors of a style, a field added later taking its first palette's color
  const colorsOf = (k) => ({ ...styleDefaults(k).colors, ...state.per[k].colors });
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
    const L = layout(drawnText() || " ", state.font, size, track, lh, align, geoOf(state));
    const r = RENDER[style](L, size, colorsOf(style), optsOf(style));
    const b = r.box.map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v)));
    const w = b[2] - b[0], h = b[3] - b[1], c = compose(r.layers, !!state.knock, b), defs = r.defs + c.defs;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b[0]} ${b[1]} ${w} ${h}">` +
                (defs ? `<defs>${defs}</defs>` : "") + c.body + `</svg>`;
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
  const closedSecs = new Set(); // "style/section" of option sections the user folded
  let activeK = null;           // the color field "Màu nhanh" applies to (UI only, not part of state)
  const decs = (o) => (String(o.step || 1).split(".")[1] || "").length;
  const fmtOpt = (o, v) => +(+v).toFixed(decs(o)) + (o.unit || "");
  function optControl(o) {
    const id = "opt-" + o.key, row = `data-row="${o.key}"`;
    if (o.type === "check") return `<label class="check" ${row}><input type="checkbox" id="${id}" data-opt="${o.key}"> ${o.label}` +
        `<small class="optnote" id="${id}-n"></small></label>`;
    if (o.type === "select") return `<label class="field" ${row}><span>${o.label}</span><select id="${id}" data-opt="${o.key}">` +
      o.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join("") + `</select></label>`;
    return `<label class="field" ${row}><span>${o.label} <b id="${id}-v"></b></span>` +
      `<input type="range" id="${id}" data-opt="${o.key}" min="${o.min}" max="${o.max}" step="${o.step || 1}" title="Nhấp đúp để về mặc định."></label>`;
  }
  function buildStyleControls() {
    const S = STYLES[state.style], names = Object.keys(S.palettes);
    $("palette").innerHTML = names.map((p) => `<option>${p}</option>`).join("") + `<option value="${CUSTOM}" hidden>Tuỳ chỉnh</option>`;
    // one row per color: picker, name (opacity below it), HEX, opacity, ⊘
    $("colors").innerHTML = S.fields.map(([k, label]) =>
      `<div class="swatch" data-k="${k}" data-pct="100" title="Bấm để chọn ô này cho Màu nhanh">` +
      `<label class="pick"><input type="color" class="rgb" data-k="${k}" value="${rgbOf(S.palettes[names[0]][k])}" aria-label="${label}"></label>` +
      `<span class="nm">${label}<small></small></span>` +
      `<input type="text" class="hex" data-k="${k}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${label}: mã HEX" title="Mã HEX: #RRGGBB hoặc #RGB">` +
      `<input type="range" class="alpha" data-k="${k}" min="0" max="100" step="1" aria-label="${label}: độ mờ" title="Độ mờ: 100% là đặc, 0% là trong suốt">` +
      `<button type="button" class="clear" aria-pressed="false" title="Không màu (trong suốt)" aria-label="${label}: không màu">⊘</button></div>`).join("");
    // options, in collapsible sections where the style names them
    let html = "", open = false;
    for (const o of S.opts) {
      if (o.sec) {
        if (open) html += "</div></details>";
        html += `<details class="optsec" data-sec="${o.sec}"${closedSecs.has(state.style + "/" + o.sec) ? "" : " open"}>` +
          `<summary>${o.sec}</summary><div class="optbody">`;
        open = true;
      }
      html += optControl(o);
    }
    $("opts").innerHTML = html + (open ? "</div></details>" : "");
    $("styleOpts").hidden = !S.opts.length;
    builtFor = state.style;
  }
  const swatchOf = (k) => $("colors").querySelector(`.swatch[data-k="${k}"]`);
  const activeField = () => (STYLES[state.style].fields.some(([k]) => k === activeK) ? activeK : STYLES[state.style].fields[0][0]);
  // opacity a swatch had before ⊘, used when it gets a color again (never 0, which would look like nothing happened)
  const lastPct = (k) => +swatchOf(k).dataset.pct || 100;
  // A transparent swatch keeps the last real color (and opacity) in its controls, so turning ⊘ off brings it back.
  function setSwatch(s, color) {
    const none = color === NONE, rgb = s.querySelector(".rgb"), hex = s.querySelector(".hex");
    if (!none) { rgb.value = rgbOf(color); s.dataset.pct = pctOf(color); }
    const pct = none ? 0 : pctOf(color);
    s.classList.toggle("none", none);
    s.classList.toggle("on", s.dataset.k === activeField());
    s.querySelector(".clear").setAttribute("aria-pressed", none);
    s.querySelector("small").textContent = none ? "Trong suốt" : pct + "%";
    s.querySelector(".alpha").value = pct;
    s.style.setProperty("--pct", pct / 100);
    if (!(document.activeElement === hex && parseHex(hex.value) === rgb.value)) setText(hex, rgb.value);
    hex.classList.remove("bad");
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
    const colors = colorsOf(state.style);
    document.querySelectorAll("#colors .swatch").forEach((s) => setSwatch(s, colors[s.dataset.k]));
    $("quickFor").textContent = (S.fields.find(([k]) => k === activeField()) || [])[1];
    $("knock").checked = !!state.knock;
    for (const o of S.opts) {
      const el = $("opt-" + o.key), v = opts[o.key];
      if (o.type === "check") el.checked = !!v;
      else el.value = v;
      if (o.type === "range") $("opt-" + o.key + "-v").textContent = fmtOpt(o, v);
      if (o.note) $("opt-" + o.key + "-n").textContent = o.note(state);
      $("opts").querySelector(`[data-row="${o.key}"]`).hidden = !!o.when && !opts[o.when];
    }
    $("size").value = state.size; $("sizeV").textContent = state.size + " px";
    $("track").value = state.track; $("trackV").textContent = state.track;
    $("lh").value = state.lh; $("lhV").textContent = state.lh;
    $("align").value = state.align;
    const geo = geoOf(state);
    for (const k in WARP) { $(k).value = geo[k]; $(k + "V").textContent = geo[k] + WARP[k]; }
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
  for (const k in WARP) {
    $(k).addEventListener("input", (e) => change((s) => { s[k] = +e.target.value; }, k));
    $(k).addEventListener("dblclick", () => change((s) => { s[k] = 0; })); // double-click a slider: back to 0
  }
  $("resetWarp").addEventListener("click", () => change((s) => { for (const k in WARP) s[k] = 0; }));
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
  $("opts").addEventListener("dblclick", (e) => { // double-click a slider: back to its default
    const k = e.target.dataset.opt, o = k && STYLES[state.style].opts.find((x) => x.key === k);
    if (o && o.type === "range") change((s) => { s.per[s.style].opts[k] = o.value; });
  });
  $("opts").addEventListener("toggle", (e) => { // remember folded sections (toggle does not bubble)
    const sec = e.target.dataset && e.target.dataset.sec;
    if (sec) closedSecs[e.target.open ? "delete" : "add"](state.style + "/" + sec);
  }, true);

  // colors: picker, HEX, opacity and ⊘ per field; "Màu nhanh" applies to the active field
  function setColor(k, fn, key) {
    change((s) => {
      const p = s.per[s.style];
      p.colors[k] = fn(k in p.colors ? p.colors[k] : colorsOf(s.style)[k]);
      p.palette = CUSTOM;
    }, key);
  }
  const keepPct = (k, c) => (c === NONE ? lastPct(k) : pctOf(c)); // opacity a new rgb gets
  function setActive(k) {
    if (activeK === k) return;
    activeK = k;
    document.querySelectorAll("#colors .swatch").forEach((s) => s.classList.toggle("on", s.dataset.k === k));
    $("quickFor").textContent = (STYLES[state.style].fields.find(([f]) => f === k) || [])[1];
  }
  $("colors").addEventListener("pointerdown", (e) => { const sw = e.target.closest(".swatch"); if (sw) setActive(sw.dataset.k); });
  $("colors").addEventListener("focusin", (e) => { const sw = e.target.closest(".swatch"); if (sw) setActive(sw.dataset.k); });
  $("colors").addEventListener("input", (e) => {
    const t = e.target, k = t.dataset.k;
    if (!k) return;
    if (t.classList.contains("rgb")) setColor(k, (c) => withPct(t.value, keepPct(k, c)), "color:" + k);
    else if (t.classList.contains("alpha")) setColor(k, (c) => withPct(c === NONE ? swatchOf(k).querySelector(".rgb").value : rgbOf(c), +t.value), "alpha:" + k);
    else if (t.classList.contains("hex")) {
      t.classList.remove("bad");
      // a full 6-digit code applies while typing; 3-digit codes wait for Enter or leaving the box
      if (/^#?[0-9a-f]{6}$/i.test(t.value.trim())) setColor(k, (c) => withPct(parseHex(t.value), keepPct(k, c)), "hex:" + k);
    }
  });
  let noteTimer = 0;
  $("colors").addEventListener("change", (e) => {
    const t = e.target, k = t.dataset.k;
    if (!k || !t.classList.contains("hex")) return;
    const v = parseHex(t.value), n = $("colorNote");
    if (v) { setColor(k, (c) => withPct(v, keepPct(k, c)), "hex:" + k); return; }
    const typed = t.value.trim();
    setText(t, swatchOf(k).querySelector(".rgb").value); // not applied: back to the current color
    if (!typed) return;
    t.classList.add("bad");
    n.textContent = `Mã HEX "${typed.slice(0, 12)}" không hợp lệ. Dùng dạng #RRGGBB hoặc #RGB, ví dụ #7ff0d2.`;
    n.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { n.hidden = true; t.classList.remove("bad"); }, 4000);
  });
  $("colors").addEventListener("click", (e) => {
    const b = e.target.closest(".clear");
    if (!b) return;
    const k = b.closest(".swatch").dataset.k;
    setColor(k, (c) => (c === NONE ? withPct(swatchOf(k).querySelector(".rgb").value, lastPct(k)) : NONE));
  });
  // "Màu nhanh": NeoPop colors taken from the palettes
  const QUICK = [["#ffffff", "Trắng"], ["#f3fffb", "Trắng bạc hà"], ["#7ff0d2", "Bạc hà"], ["#22e1c7", "Ngọc"], ["#9bff5a", "Xanh chanh"],
    ["#fff06a", "Vàng chanh"], ["#ffd84d", "Vàng"], ["#ff8a3d", "Cam"], ["#ff5fb8", "Hồng"], ["#ff8fc6", "Hồng kẹo"],
    ["#a47bff", "Tím nhạt"], ["#7a4dff", "Tím"], ["#4b22c8", "Tím đậm"], ["#27c8ff", "Xanh trời"], ["#2e2a6b", "Tím than"], ["#1a0b5c", "Tím đêm"]];
  $("quick").innerHTML = QUICK.map(([c, n]) => `<button type="button" class="dot" data-c="${c}" style="background:${c}" title="${n} ${c}" aria-label="${n}"></button>`).join("");
  $("quick").addEventListener("click", (e) => {
    const b = e.target.closest(".dot");
    if (!b) return;
    const k = activeField();
    setColor(k, (c) => withPct(b.dataset.c, keepPct(k, c)));
  });
  $("knock").addEventListener("change", (e) => change((s) => { s.knock = e.target.checked; }));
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
