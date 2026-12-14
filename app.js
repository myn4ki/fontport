// Fontport: turns text into NeoPop-styled vector art (SVG paths, no font needed) and PNG.
(function () {
  "use strict";
  const FONTS = window.FONTPORT_FONTS;
  const $ = (id) => document.getElementById(id);
  const NAVY = "#2e2a6b";

  // fields: the colors the user can pick for a style; palettes: presets that fill those fields.
  const STYLES = {
    title3d: { label: "Tiêu đề 3D", hint: "Khối nổi bạc hà, tím", font: "display-black", size: 170,
      fields: [["top", "Nửa trên"], ["bottom", "Nửa dưới"], ["depthLight", "Khối (sáng)"], ["depthDark", "Khối (tối)"], ["shade", "Bóng đổ"]],
      palettes: {
        "Bạc hà": { top: "#f3fffb", bottom: "#7ff0d2", depthLight: "#a47bff", depthDark: "#4b22c8", shade: "#1a0b5c" },
        "Vàng chanh": { top: "#fffbe0", bottom: "#ffd84d", depthLight: "#ffb35c", depthDark: "#d9531a", shade: "#5a1a0b" },
        "Hồng kẹo": { top: "#fff0f8", bottom: "#ff8fc6", depthLight: "#b78bff", depthDark: "#5a2fd6", shade: "#1a0b5c" },
        "Trắng xanh": { top: "#f4fbff", bottom: "#9fe3ff", depthLight: "#5ba8ff", depthDark: "#1f3fb8", shade: "#0b1a5c" } } },
    badge: { label: "Huy hiệu", hint: "Chữ trắng trên viên thuốc", font: "display", size: 72,
      fields: [["from", "Nền (trái)"], ["to", "Nền (phải)"], ["text", "Chữ"], ["textShadow", "Bóng chữ"], ["rim", "Viền"], ["shadow", "Bóng đế"]],
      palettes: {
        "Hồng cam": { from: "#ff5fb8", to: "#ff8a3d", text: "#ffffff", textShadow: "#b0247a", rim: "#ffffff", shadow: "#5a2fd6" },
        "Tím xanh": { from: "#7a4dff", to: "#27c8ff", text: "#ffffff", textShadow: "#3a1fa8", rim: "#ffffff", shadow: "#2a1b8f" },
        "Bạc hà": { from: "#22e1c7", to: "#9bff5a", text: "#1a1040", textShadow: "#ffffff", rim: "#ffffff", shadow: "#12a6b0" },
        "Vàng": { from: "#fff06a", to: "#ffb23d", text: "#3a1fa8", textShadow: "#ffffff", rim: "#ffffff", shadow: "#d9531a" } } },
    candy: { label: "Candy viền", hint: "Viền tím than, khối pastel", font: "candy", size: 170,
      fields: [["face", "Mặt chữ"], ["depth", "Khối"], ["line", "Nét viền"], ["halo", "Viền sticker"]],
      palettes: {
        "Hồng": { face: "#ffffff", depth: "#ff8fc6", line: NAVY, halo: "#ffffff" },
        "Lavender": { face: "#ffffff", depth: "#a99cff", line: NAVY, halo: "#ffffff" },
        "Bạc hà": { face: "#ffffff", depth: "#8ff3d6", line: NAVY, halo: "#ffffff" },
        "Vàng": { face: "#ffffff", depth: "#ffd46b", line: NAVY, halo: "#ffffff" },
        "Mặt vàng": { face: "#ffe98a", depth: "#ff9db0", line: NAVY, halo: "#ffffff" } } },
    plain: { label: "Chữ trơn", hint: "Một màu, viền tuỳ chọn", font: "text", size: 64,
      fields: [["fill", "Chữ"], ["outline", "Viền"], ["shade", "Bóng đổ"]],
      palettes: {
        "Tím đậm": { fill: "#2a1b8f", outline: "#ffffff", shade: NAVY },
        "Trắng": { fill: "#ffffff", outline: "#2a1b8f", shade: "#1a0b5c" },
        "Hồng": { fill: "#ff4fa3", outline: "#ffffff", shade: "#5a2fd6" },
        "Bạc hà": { fill: "#22e1c7", outline: "#1a1040", shade: "#1a1040" } } }
  };
  const EXAMPLES = ["THI THỬ", "VẬT LÝ ĐẠI CƯƠNG 2", "ĐĂNG KÝ", "CHECK MAIL!", "ĐỀ THI", "KẾT QUẢ", "08:00 · 10/01/2027", "Hạn chót: 31/12/2026"];

  let style = "title3d";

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
  function glyphFor(font, ch) {
    return font.glyphs[ch] || font.glyphs[ch.toUpperCase()] || font.glyphs[ch.normalize("NFC")] || font.glyphs["?"];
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
  function lerp(a, b, t) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }
  const P = (d, attrs, dx, dy) => `<path d="${d}"${dx || dy ? ` transform="translate(${r2(dx || 0)} ${r2(dy || 0)})"` : ""} ${attrs}/>`;
  const RR = (x, y, w, h, r, attrs) => `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(r)}" ${attrs}/>`;

  // ------------------------------------------------------------ styles -> {defs, body, box}
  function renderTitle3d(L, size, pal) {
    const k = size / 170, N = 9, dx = 0.9 * k, dy = 2.1 * k;
    let defs = "", body = "";
    const all = L.lines.map((l) => l.d).join("");
    body += P(all, `fill="${pal.shade}" opacity="0.28"`, dx * N + 2 * k, dy * N + 12 * k);
    for (let e = N; e >= 1; e--) body += P(all, `fill="${lerp(pal.depthLight, pal.depthDark, (e - 1) / (N - 1))}"`, dx * e, dy * e);
    const top0 = lerp(pal.top, "#ffffff", 0.7), bot0 = lerp(pal.bottom, "#ffffff", 0.4);
    L.lines.forEach((l, i) => {
      defs += `<linearGradient id="fp${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top0}"/><stop offset="0.52" stop-color="${pal.top}"/>` +
              `<stop offset="0.52" stop-color="${bot0}"/><stop offset="1" stop-color="${pal.bottom}"/></linearGradient>`;
      body += P(l.d, `fill="url(#fp${i})"`);
    });
    return { defs, body, box: grow(L.box, 2, 2, dx * N + 4 * k, dy * N + 14 * k) };
  }
  function renderBadge(L, size, pal) {
    const k = size / 72, h = size * 1.556;
    let defs = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${pal.from}"/><stop offset="1" stop-color="${pal.to}"/></linearGradient>`;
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
  function renderPlain(L, size, pal) {
    const fill = pal.fill, oc = pal.outline, sc = pal.shade, ow = +$("ow").value, sh = $("shadow").checked;
    const all = L.lines.map((l) => l.d).join(""), so = Math.max(2, size * 0.06);
    let body = "";
    if (sh) body += P(all, ow ? `fill="${sc}" stroke="${sc}" stroke-width="${ow * 2}" stroke-linejoin="round"` : `fill="${sc}"`, 0, so);
    if (ow) body += P(all, `fill="${oc}" stroke="${oc}" stroke-width="${ow * 2}" stroke-linejoin="round"`);
    body += P(all, `fill="${fill}"`);
    return { defs: "", body, box: grow(L.box, ow + 2, ow + 2, ow + 2, ow + 2 + (sh ? so : 0)) };
  }
  const RENDER = { title3d: renderTitle3d, badge: renderBadge, candy: renderCandy, plain: renderPlain };

  function buildSVG() {
    const text = $("text").value || " ";
    const size = +$("size").value, track = +$("track").value * size / 100, lh = +$("lh").value;
    const L = layout(text, $("font").value, size, track, lh, $("align").value);
    const r = RENDER[style](L, size, readColors());
    const b = r.box.map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v)));
    const w = b[2] - b[0], h = b[3] - b[1];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b[0]} ${b[1]} ${w} ${h}">` +
                (r.defs ? `<defs>${r.defs}</defs>` : "") + r.body + `</svg>`;
    return { svg, w, h };
  }

  // ------------------------------------------------------------ UI
  let current = null, timer = 0;
  function update() {
    $("sizeV").textContent = $("size").value + " px";
    $("trackV").textContent = $("track").value;
    $("lhV").textContent = $("lh").value;
    $("owV").textContent = $("ow").value + " px";
    $("plainOpts").style.display = style === "plain" ? "" : "none";
    clearTimeout(timer);
    timer = setTimeout(() => {
      current = buildSVG();
      $("out").innerHTML = current.svg;
      $("meta").textContent = `Kích thước: ${current.w} × ${current.h} px · SVG ${(current.svg.length / 1024).toFixed(1)} KB`;
    }, 30);
  }
  // ------------------------------------------------------------ colors
  const CUSTOM = "__custom";
  function readColors() {
    const c = {};
    document.querySelectorAll("#colors input").forEach((i) => { c[i.dataset.k] = i.value; });
    return c;
  }
  function applyPreset(name) {
    const preset = STYLES[style].palettes[name];
    if (!preset) return;
    document.querySelectorAll("#colors input").forEach((i) => {
      i.value = preset[i.dataset.k];
      i.nextElementSibling.querySelector("small").textContent = i.value;
    });
  }
  function fillPalettes() {
    const names = Object.keys(STYLES[style].palettes);
    $("palette").innerHTML = names.map((p) => `<option>${p}</option>`).join("") + `<option value="${CUSTOM}" hidden>Tuỳ chỉnh</option>`;
    $("colors").innerHTML = STYLES[style].fields.map(([k, label]) =>
      `<label class="swatch"><input type="color" data-k="${k}"><span>${label}<small></small></span></label>`).join("");
    applyPreset(names[0]);
  }
  $("colors").addEventListener("input", (e) => {
    if (!e.target.dataset.k) return;
    e.target.nextElementSibling.querySelector("small").textContent = e.target.value;
    $("palette").value = CUSTOM;
    update();
  });
  $("palette").addEventListener("change", () => { applyPreset($("palette").value); update(); });
  $("resetColors").addEventListener("click", () => {
    const sel = $("palette");
    if (sel.value === CUSTOM) sel.value = Object.keys(STYLES[style].palettes)[0];
    applyPreset(sel.value);
    update();
  });

  function pickStyle(key) {
    style = key;
    document.querySelectorAll("#styles button").forEach((b) => b.classList.toggle("on", b.dataset.k === key));
    $("font").value = STYLES[key].font;
    $("size").value = STYLES[key].size;
    fillPalettes();
    update();
  }
  function slug() {
    const t = $("text").value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
    return ("fontport-" + style + "-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).slice(0, 60);
  }
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  $("styles").innerHTML = Object.entries(STYLES).map(([k, s]) =>
    `<button type="button" role="radio" data-k="${k}"><strong>${s.label}</strong><small>${s.hint}</small></button>`).join("");
  $("styles").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pickStyle(b.dataset.k); });
  $("font").innerHTML = Object.entries(FONTS).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join("");
  $("examples").innerHTML = EXAMPLES.map((t) => `<button type="button">${t}</button>`).join("");
  $("examples").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { $("text").value = b.textContent; update(); } });
  ["text", "font", "size", "track", "lh", "align", "ow", "shadow"].forEach((id) => $(id).addEventListener("input", update));
  $("dlSvg").addEventListener("click", () => {
    current = buildSVG();
    download(new Blob([current.svg], { type: "image/svg+xml" }), slug() + ".svg");
  });
  $("dlPng").addEventListener("click", () => {
    current = buildSVG();
    const sc = +$("scale").value, img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = current.w * sc; c.height = current.h * sc;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => download(b, slug() + "@" + sc + "x.png"), "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(current.svg);
  });
  $("fontLinks").innerHTML = [["NeoPop Display VN Black", "NeoPopDisplayVN-Black.ttf"], ["NeoPop Display VN", "NeoPopDisplayVN-Regular.ttf"],
    ["NeoPop Text VN", "NeoPopTextVN-Regular.ttf"], ["NeoPop Candy VN", "NeoPopCandyVN-Regular.ttf"]]
    .map(([n, f]) => `<li><a href="fonts/${f}" download>${n} <small>(.ttf)</small></a></li>`).join("");

  pickStyle("title3d");
})();
