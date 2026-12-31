// "The Word became flesh": John 1 as one light that never leaves the screen.
// createFilm(canvas) -> { ready, draw(t, opts), DUR }. draw() depends on t alone.
// Scripture: Berean Standard Bible (public domain).
window.FILM = {
  DUR: 46.5,
  // id, lines, font px, centre y of first line, in, out, seconds to reveal, extras
  COPY: [
    { id: 'v1a', text: ['In the beginning'], size: 118, y: 452, in: -1.4, out: 5.5, span: 0 },
    { id: 'v1b', text: ['was the Word,'], size: 118, y: 580, in: 1.55, out: 5.6, span: .55 },
    { id: 'v1r', text: ['John 1:1'], size: 46, y: 688, in: 2.6, out: 5.4, span: .3, k: .62 },
    { id: 'v1c', text: ['and the Word was with God,'], size: 68, y: 1420, in: 6.5, out: 9.0, span: .7 },
    { id: 'v1d', text: ['and the Word was God.'], size: 68, y: 1420, in: 9.25, out: 11.35, span: .5 },
    { id: 'v3', text: ['Through Him', 'all things were made,'], size: 92, y: 1262, in: 12.75, out: 16.5, span: .8 },
    { id: 'v4a', text: ['In Him was life,'], size: 104, y: 1292, in: 17.0, out: 19.05, span: .45 },
    { id: 'v4b', text: ['and that life was', 'the light of men.'], size: 104, y: 1276, in: 19.25, out: 21.9, span: .6 },
    { id: 'v5a', text: ['The Light shines', 'in the darkness,'], size: 112, y: 1090, in: 22.5, out: 26.7, span: .7, k: 1.05, smoke: .38, shade: 1.3 },
    { id: 'v5b', text: ['and the darkness'], size: 88, y: 1110, in: 27.25, out: 29.55, span: .5, k: .42 },
    { id: 'v5c', text: ['has not', 'overcome', 'it.'], size: 196, y: 960, in: 30.10, out: 33.0, span: .30, k: 1.25, shade: 1.45 },
    { id: 'v9', text: ['The true Light …', 'was coming', 'into the world.'], size: 96, y: 560, in: 33.9, out: 36.55, span: .7 },
    { id: 'v14a', text: ['The Word', 'became flesh'], size: 146, y: 700, in: 39.0, out: 45.2, span: .5, k: 1.05 },
    { id: 'v14b', text: ['and made His dwelling among us.'], size: 56, y: 962, in: 41.4, out: 45.2, span: .8, k: .95 },
    { id: 'v14r', text: ['John 1:14'], size: 44, y: 1040, in: 42.4, out: 45.1, span: .2, k: .6 },
    { id: 'loop', text: ['In the beginning'], size: 118, y: 452, in: 45.30, out: 99, span: .25 },   // hands the last frame to the first
  ],
  // the same words set for a wide screen: longer lines, larger letters
  BROAD: {
    v1a: { size: 150, y: 396 }, v1b: { size: 150, y: 556 }, v1r: { size: 50, y: 684 }, loop: { size: 150, y: 396 },
    v1c: { size: 84, y: 1414 }, v1d: { size: 84, y: 1414 }, v3: { text: ['Through Him all things were made,'], size: 112, y: 1270 },
    v4a: { size: 124, y: 1292 }, v4b: { text: ['and that life was the light of men.'], size: 112, y: 1292 },
    v5a: { text: ['The Light shines in the darkness,'], size: 120, y: 1120 }, v5b: { size: 104, y: 1120 }, v5c: { text: ['has not overcome it.'], size: 204, y: 1090 },
    v9: { text: ['The true Light …', 'was coming into the world.'], size: 108, y: 560 },
    v14a: { text: ['The Word became flesh'], size: 164, y: 742 }, v14b: { size: 74, y: 892 }, v14r: { size: 48, y: 984 },
  },
  FONT: '"EB Garamond", "Palatino Linotype", Georgia, serif',
};

window.createFilm = function (canvas, opt = {}) {
  const { DUR, COPY, FONT } = window.FILM, S = window.SHADERS, TXS = opt.sharp ? 1 : Math.max((opt.width || 1080) / 1080, .7); let W = opt.width || 1080, H = Math.round(W * 16 / 9), PXS = W / 1080;
  // what the screen shows of the page, in page units: a phone sees 0..1080 by 0..1920, a wide screen sees further to each side
  let FS = [1080, 1920], FO = [0, 0], CF = [1, 1, 0, 0], see = null; const aim = t => { const v = see ? see(t) : { x: 0, y: 0, w: 1080, h: 1920 }, kx = 1080 / v.w, ky = 1920 / v.h; FS = [v.w, v.h]; FO = [v.x, v.y]; CF = [kx, ky, kx - 1 - 2 * v.x / v.w, 1 - ky + 2 * v.y / v.h]; PXS = W / v.w; };
  canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This page needs WebGL 2.'); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear');
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const eo = (x, p = 3) => 1 - (1 - cl(x)) ** p, ei = (x, p = 3) => cl(x) ** p, seg = (a, b, x) => cl((x - a) / (b - a));
  // smooth keyframes: [[time, value], ...], eased between neighbours
  const key = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], (k[i][2] || (x => x * x * (3 - 2 * x)))((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };

  // ---- GL helpers
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = (name, v, f) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { name, p, a, b, u: {} }; };
  const P = {}; for (const n of ['halo', 'ocean', 'lamp', 'sky', 'planet', 'smoke', 'blit', 'plate', 'beam', 'bright', 'down', 'up', 'rays', 'final', 'big']) P[n] = prog(n, S.QUAD, S[n]);
  P.text = prog('text', S.textV, S.textF); P.dust = prog('dust', S.dustV, S.dustF);
  const verify = () => { for (const q of Object.values(P)) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(q.name + ': ' + (gl.getShaderInfoLog(q.a) || '') + (gl.getShaderInfoLog(q.b) || '') + gl.getProgramInfoLog(q.p)); };
  const loc = (q, n) => q.u[n] ??= [gl.getUniformLocation(q.p, n)];
  let cur; const use = q => { cur = q; gl.useProgram(q.p); };
  const set = (o) => { for (const n in o) { const l = loc(cur, n)[0]; if (!l) continue; const v = o[n]; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.int !== undefined) gl.uniform1i(l, v.int); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else gl.uniform1fv(l, v); } };
  const tex = (n, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc(cur, n)[0], unit); };
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const card = gl.createVertexArray(); gl.bindVertexArray(card); const vc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vc); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const none = gl.createVertexArray(); const tri = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const params = (min, mag, wrap = gl.CLAMP_TO_EDGE) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); };
  const target = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); params(gl.LINEAR, gl.LINEAR); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const into = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : canvas.width, r ? r.h : canvas.height); };
  let sub, acc, smo, chain, ray, post, OUT = null; const alloc = () => { post = OUT ? target(W, H) : null; sub = target(W, H); acc = target(W, H); const sw = opt.smoke && Math.round(Math.sqrt(opt.smoke * opt.smoke * 16 / 9 * W / H)); smo = opt.smoke ? target(sw, Math.round(sw * H / W)) : target(W >> 1, H >> 1); chain = []; for (let i = 0, w = W >> 1, h = H >> 1; i < 7; i++, w = Math.max(2, w >> 1), h = Math.max(2, h >> 1)) chain.push([target(w, h), target(w, h)]); ray = [target(W >> 2, H >> 2), target(W >> 2, H >> 2)]; }; alloc();
  // resize(width) is the phone page; resize(width, height, t => { x, y, w, h }, [w, h]) shows that part of a wider page, drawn at width x height and enlarged to [w, h] with the words at full sharpness
  const resize = (w, h = Math.round(w * 16 / 9), look = null, show = null) => { see = look; const [cw, ch] = show || [w, h]; if (w === W && h === H && !show === !OUT && canvas.width === cw && canvas.height === ch) return; OUT = show; for (const r of [sub, acc, smo, ...chain.flat(), ...ray, ...(post ? [post] : [])]) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } W = w; H = h; canvas.width = cw; canvas.height = ch; alloc(); };
  const image = (src, flip = true) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); params(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); ok(t); }; im.onerror = () => no(new Error('missing ' + src)); im.src = src; });

  // ---- letters: a sheet of 32 Greek characters, plus the shapes they gather into
  const sheet = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "Palatino Linotype", "Times New Roman", serif';
    [...'ΛΟΓΣλόγοςἘνἀρχῇθεφωτὸζαδσκΩΘΦπημ'].slice(0, 32).forEach((ch, i) => g.fillText(ch, (i % 8 + .5) * 128, ((i >> 3) + .52) * 128)); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); params(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); return t; };
  let seed = 4711; const rnd = () => ((seed = Math.imul(seed ^ seed >>> 15, seed | 1) + 0x6D2B79F5 | 0) >>> 0) / 4294967296, gs = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / .707 * .5; };
  const shapes = () => { let best = null; for (let k = 0; k < 36; k++) { const q = tree(9001 + k * 7717); if (!best || q.score < best.score) best = q; } seed = 99; return pack(best); };
  const tree = sd => { seed = sd; // tree: xyz + growth (w<1 wood, w>=1 leaf); rows 192+: the child's outline from Blender
    const wood = [], tips = []; let deep = 0;
    const grow = (p, dir, len, r, lvl, g0) => { const n = Math.ceil(len * 34 / (1 + lvl * .1)); let q = p.slice(), v = dir.slice(); for (let i = 0; i < n; i++) { v[0] += gs() * .085 * (1 + lvl * .35); v[1] += gs() * .05 + .012 * lvl; v[2] += gs() * .085 * (1 + lvl * .35); const m = Math.hypot(...v); v = v.map(x => x / m); q = q.map((x, k) => x + v[k] * len / n); const g = g0 + (i + 1) / n * len * .27; deep = Math.max(deep, g); const rr = r * (1 - .55 * i / n); wood.push([q.slice(), rr, g]);
        if (lvl > 1 && i > n * .3) tips.push([q.slice(), g]); if (lvl < 5 && i > n * (lvl ? .30 : .42) && rnd() < (lvl ? .16 : .30) ) kid(q, v, len * (.5 + .25 * rnd()), rr * .6, lvl + 1, g); }
      if (lvl < 5) for (let k = 0; k < 2 + (rnd() < .5); k++) kid(q, v, len * (.62 + .16 * rnd()), r * .5, lvl + 1, g0 + len * .27); };
    const kid = (q, v, len, r, lvl, g) => { if (wood.length > 22000) return; const a = (turn += 2.4) + gs() * .5, s = .62 + rnd() * .42; grow(q, [v[0] + Math.cos(a) * s, v[1] * .8 + .12, v[2] + Math.sin(a) * s], len, r, lvl, g); };
    let turn = rnd() * 6; grow([0, 0, 0], [.02, 1, 0], .95, .085, 0, 0); for (let i = 0; i < 700; i++) { const a = rnd() * 6.283, u = rnd(); wood.push([[Math.cos(a) * u * .30, .02 + .07 * (1 - u) ** 2, Math.sin(a) * u * .30], .02 * (1 - u), .0]); }
    let mx = 0, lo = 9, hi = -9, ty = 0; for (const b of tips) { mx += b[0][0] / tips.length; lo = Math.min(lo, b[0][0]); hi = Math.max(hi, b[0][0]); ty = Math.max(ty, b[0][1]); } const wide = hi - lo, score = Math.abs(mx) / wide * 6 + Math.abs((hi + lo) / wide) * 1.5 + Math.abs(wide / ty - 1.12) * 2; return { wood, tips, deep, score }; };
  const pack = ({ wood, tips, deep }) => { const d = new Float32Array(256 * 256 * 4); const base = []; for (const w of wood) if (w[2] < .30) base.push(w); let top = 0; for (const w of wood) top = Math.max(top, w[0][1]); const k = 2.55 / top;
    const puff = []; for (let i = 0; i < 74; i++) { const a = i * 2.39996, v = 1 - 1.62 * (i + .5) / 74, h = Math.sqrt(Math.max(0, 1 - v * v)), q = .80 + .24 * rnd(); puff.push([Math.cos(a) * h * .47 * q * top, (.70 + v * .37 * q) * top, Math.sin(a) * h * .44 * q * top, .050 + .045 * rnd()]); }
    for (let i = 0; i < 46000; i++) { let x, y, z, w; if (i % 100 >= 30) { const b = puff[Math.floor(rnd() * puff.length)]; x = b[0] + gs() * b[3] * top; y = b[1] + gs() * b[3] * .72 * top; z = b[2] + gs() * b[3] * top; w = 1 + cl(.45 + .5 * y / top, .3, .97); } else if (i % 100 < 30) { const b = i % 100 < 12 ? base[Math.floor(rnd() * base.length)] : wood[Math.floor(rnd() * wood.length)], a = rnd() * 6.283; x = b[0][0] + Math.cos(a) * b[1]; y = b[0][1] + gs() * .012; z = b[0][2] + Math.sin(a) * b[1]; w = Math.min(.98, b[2] / deep); } else { const b = tips[Math.floor(rnd() * tips.length)]; x = b[0][0] + gs() * .075; y = b[0][1] + gs() * .06; z = b[0][2] + gs() * .075; w = 1 + Math.min(.98, b[1] / deep); } d.set([x * k, y * k, z * k, w], i * 4); }
    const uv = window.CHILD_UV; for (let i = 0; i < 9000; i++) d.set([uv[i * 2] / 65535, uv[i * 2 + 1] / 65535, 0, 0], (192 * 256 + i) * 4);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 256, 0, gl.RGBA, gl.FLOAT, d); params(gl.NEAREST, gl.NEAREST); return t; };

  // ---- words: red = letter shape, green = its place in the line (for the reveal)
  const words = (glyphs, w, h) => { const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(w * 1.5 * TXS); c.height = Math.round(h * 1.5 * TXS); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(c.width / w, c.height / h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return [c, g]; };
    const [c, g] = mk(), [c2, g2] = mk(); g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (const q of glyphs) { g.font = `400 ${q.size}px ${FONT}`; g.lineWidth = q.size * (q.fat ?? .014); g.fillText(q.ch, q.x, q.y); g.strokeText(q.ch, q.x, q.y); const v = Math.round(q.o * 255); g2.fillStyle = `rgb(${v},${v},${v})`; if (q.tall) g2.fillRect(q.x - q.size * .02, q.y - q.size * .73, q.w + q.size * .04, q.size * .81); else g2.fillRect(q.x - q.size * .02, q.y - q.size, q.w + q.size * .04, q.size * 1.4); }
    const A = g.getImageData(0, 0, c.width, c.height), B = g2.getImageData(0, 0, c.width, c.height); for (let i = 0; i < A.data.length; i += 4) A.data[i + 1] = B.data[i]; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A); gl.generateMipmap(gl.TEXTURE_2D); params(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); return t; };
  const m2 = document.createElement('canvas').getContext('2d'); let T = [], broadT, cross;
  const PITCH = 252, XS = 300;                               // WORD runs down, GOD runs across, one shared O: a cross
  const set_ = copy => copy.map(c => { m2.font = `400 ${c.size}px ${FONT}`; const lh = c.size * 1.06, n = c.text.join('').length, pad = c.size * .5; const wd = Math.max(...c.text.map(s => m2.measureText(s).width)), w = wd + pad * 2, h = lh * c.text.length + pad * 1.2; let k = 0; const gl_ = [];
      c.text.forEach((s, li) => { const x0 = (w - m2.measureText(s).width) / 2; [...s].forEach((ch, i) => gl_.push({ ch, size: c.size, x: x0 + m2.measureText(s.slice(0, i)).width, w: m2.measureText(ch).width, y: pad + li * lh + c.size * .72, o: n > 1 ? k++ / (n - 1) : 0 })); });
      return { ...c, w: wd, tex: words(gl_, w, h), rect: [540 - w / 2, c.y - c.size * .5 - pad, w, h] }; });
  const layout = () => { T = set_(COPY);
    const w = 1000, h = 1300, cx = w / 2, cy = 400, g = []; for (const [ch, dx, dy, o] of [['W', 0, -1, 0], ['R', 0, 1, .14], ['D', 0, 2, .28], ['G', -1, 0, .86], ['D', 1, 0, 1]]) { m2.font = `400 ${XS}px ${FONT}`; const b = m2.measureText(ch), ww = b.width; g.push({ ch, size: XS, w: ww, x: cx + dx * 266 - (b.actualBoundingBoxRight - b.actualBoundingBoxLeft) / 2, y: cy + dy * PITCH + XS * .325, o, fat: .008, tall: true }); }
    cross = { tex: words(g, w, h), w, h, cx, cy }; };

  // ---- the story as numbers over time
  const PULSE = [-1.1, .15, 1.6, 2.35, 3.15, 4.4], TAN = Math.tan(20 * Math.PI / 180);
  const STAB = [.5, .7683], KID = [.5002, .6822];
  function state(t, view, live = {}) {
    const s = { t }, c = t + (live.drift || 0), kick = live.kick || 0; /* c keeps running while the story waits */ const vx = view[0], vy = view[1];
    // where the light sits on the page (px)
    s.lx = 540 + key(t, [[33, 0], [34, 0], [46, 0]]); s.ly = key(t, [[0, 905], [5.2, 900], [7.0, 610], [11.2, 610], [12.2, 820], [15, 850], [16.6, 1085], [21.5, 1085], [23.4, 700], [31.6, 690], [34.2, 300], [36.5, 292], [37.5, 292], [44.9, 292], [46.5, 905]]);
    // camera orbits the light: distance, pitch, yaw
    s.d = t < 11.9 ? key(t, [[0, 15.5], [5.6, 11.2], [9, 10], [10.7, 9.6], [11.9, .30, x => 1 - (1 - x ** 2.4)]]) : key(t, [[11.9, 27], [15.6, 17.5, x => eo(x, 2.2)], [17, 11], [21.6, 9.6], [23.5, 8.6], [29.4, 7.6], [30, 7.9], [33, 10], [46.5, 10]]);
    s.pitch = t < 11.9 ? key(t, [[0, -1.9], [5.6, -2.0], [7.6, 0], [11.9, 0]]) : key(t, [[11.9, 34], [14.8, 26], [16.9, 1.2], [22, .4], [24, 0], [46, 0]]);
    s.yaw = t < 11.9 ? 0 : key(t, [[11.9, -20], [16.9, 0], [46, 0]]); s.pitch += vy * -5; s.yaw += vx * 7;
    const a = s.pitch * Math.PI / 180, b = s.yaw * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); s.CP = [s.d * ca * sb, s.d * sa, s.d * ca * cb]; s.CM = [cb, 0, -sb, -sa * sb, ca, -sa * cb, ca * sb, sa, ca * cb];
    s.SH = [s.lx / 540 - 1, 1 - s.ly / 960]; if (t >= 33.6) { s.CP = [0, 0, 10]; s.CM = [1, 0, 0, 0, 1, 0, 0, 0, 1]; s.SH = [0, 0]; }
    const spoken = PULSE.reduce((m, p) => m + (t > p ? Math.exp(-(t - p) * 2.6) * Math.min(1, (t - p) * 14) : 0), 0);
    s.LI = key(t, [[0, .80], [5, 1], [12, 1], [15, 1.0], [17, 1], [21.4, 1], [25.5, .9], [27.6, .34], [29.0, .16], [29.72, .10], [30.02, 2.2, x => x ** 3], [30.9, 1.5], [33, 1.05], [36, 1.05], [46.5, .80]]) * (1 + .55 * spoken * (t < 7 ? 1 : 0)) * (1 + .035 * Math.sin(c * 9.1) + .03 * Math.sin(c * 5.3 + 1)) * (1 + (t < 12 ? .9 : .35) * kick);
    if (t > 26 && t < 29.9) s.LI *= 1 + .22 * Math.sin(c * 23) * Math.sin(c * 7.1);
    s.sz = key(t, [[0, 1], [5, 1.15], [12, 1.8], [15, 2.1], [17, 2.3], [21.5, 2.1], [25, 1.5], [29.6, .62], [30.05, 3.2], [31, 2.2], [33, 1.35], [36.5, 1.35], [44.9, 1.1], [46.5, 1]]);
    // the O
    const px1 = 960 / TAN; s.R = .345 * eo(seg(5.7, 7.2, t), 4); s.rw = ss(5.7, 6.5, t) * (t < 11.95 ? 1 : 0); s.RR = s.R * px1 / Math.max(s.d, .12); s.corona = key(t, [[5.7, .3], [7.5, .75], [9.3, .8], [9.75, 1.9], [11, 1.2], [11.9, 1.6]]);
    s.flash = 1.6 * Math.exp(-(((t - 11.92) / (t < 11.92 ? .20 : .42)) ** 2)) + (t > 29.95 ? 2.6 * Math.exp(-(t - 30.0) * 11) * ss(29.95, 30.03, t) : 0) + 1.0 * Math.exp(-(((t - 37.42) / .17) ** 2));
    // worlds
    s.ocean = 1 - ss(5.3, 7.2, t) + ss(45.5, 46.5, t); s.WY = -key(t, [[0, 1.02], [5.2, 1.15], [7.4, 5.5], [44, 1.02]]);
    s.crossOn = t > 5.9 && t < 11.95 ? 1 : 0; s.PR = key(t, [[15, 900], [17.2, 5200, x => ei(x, 1.7)], [22, 6800]]); s.PY = s.ly + key(t, [[14.6, 1150], [16.7, 16, x => eo(x, 2.6)], [22, 18]]); s.planet = ss(14.6, 14.9, t) * (1 - ss(23.2, 24.8, t)); s.GR = ss(16.1, 17.5, t);
    s.sky = ss(30.0, 31.2, t) * (1 - ss(45.0, 46.0, t)); s.skyTint = [.0032, .0062, .0150];
    // darkness
    s.smoke = ss(21.2, 23.2, t) * (1 - ss(30.5, 31.9, t)); s.CV = t < 30 ? key(t, [[21.2, 3.4], [22.9, 1.75], [25.2, .98], [27.0, .52], [28.7, .24], [29.75, .10]]) : .10 + 7 * eo(seg(30, 31.9, t), 2.4); s.DN = key(t, [[21, 1.1], [25, 1.9], [29.8, 2.6], [30.1, 2.2], [31.6, .5]]); s.SW = key(t, [[21, 0], [29.8, 7.2, x => x], [32, 9.4, x => eo(x, 2)]]); s.HT = s.LI * key(t, [[21, 1.2], [24.5, 1.5], [26.4, 1.7], [27.6, 3.6], [29.4, 5.5], [30.0, 7], [30.1, 3.4], [31.5, 1.6]]);
    // Bethlehem, then down the beam into the stable
    const dive = ei(seg(36.35, 37.45, t), 2.6); s.town = t > 32.6 && t < 37.6 ? 1 : 0; s.townY = mix(.62, 0, eo(seg(32.7, 35.0, t), 3)); s.townDZ = mix(0, 5.5, eo(seg(33, 37, t), 1.6)) + dive * 34; s.townS = 1 + dive * 2.1; s.townK = ss(33.0, 34.6, t);
    s.beam = t < 37.6 ? ss(33.9, 34.3, t) : ss(37.5, 38.6, t) * (1 - ss(44.9, 45.7, t)); s.beamG = t < 37.6 ? 1.06 * eo(seg(33.9, 35.2, t), 2) : 1.1;
    s.stable = ss(37.28, 37.5, t) * (1 - ss(45.0, 46.1, t)); s.stS = 1 + .55 * (1 - eo(seg(37.3, 38.7, t), 3.4)); s.stDZ = mix(0, .62, seg(37.3, 46.5, t)); if (see) { s.stDZ *= .4; s.townDZ = (s.townDZ - dive * 34) * .5 + dive * 34; } s.child = key(t, [[37.4, .03], [38.3, .08], [39.05, .22], [39.75, 1.25], [41, 1.08], [46, 1.12]]) * (1 + .03 * Math.sin(c * 3.1)) * (1 + .45 * kick); s.cold = key(t, [[37.4, 1.15], [39.2, .70], [40.4, .34], [46, .30]]);
    // the letters
    const D = { SA: 0, SB: 0, MX: 0, STG: .6, CRL: 0, BR: 1, FOC: s.d, DOF: 60 }; s.D = D;
    if (t < 6) Object.assign(D, { SA: 0, SB: 1, MX: seg(4.6, 7.6, t), CRL: .9, BR: 1.0 });
    else if (t < 11.92) Object.assign(D, { SA: 0, SB: 1, MX: seg(4.6, 7.6, t), CRL: .9, BR: 1.0, DOF: 40 });
    else if (t < 15.4) Object.assign(D, { SA: 2, SB: 2, BR: 1.35, DOF: 220 });
    else if (t < 18.7) Object.assign(D, { SA: 2, SB: 3, MX: seg(15.4, 17.5, t), STG: .8, CRL: .8, BR: 1.35, DOF: 70 });
    else if (t < 29.98) Object.assign(D, { SA: 3, SB: 4, MX: seg(18.75, 21.2, t), STG: 1.3, CRL: 1.1, BR: 1.35, DOF: 60 });
    else if (t < 33.6) Object.assign(D, { SA: 5, SB: 5, BR: 2.0 * (1 - ss(32.6, 33.6, t)), DOF: 110 });
    else if (t < 37.4) Object.assign(D, { SA: 6, SB: 6, BR: 1.1 * ss(34.0, 35, t) * (1 - dive), DOF: 0, FOC: 10 });
    else Object.assign(D, { SA: 6, SB: 7, MX: seg(37.55, 39.7, t), STG: 1.6, CRL: .20, BR: 1.25 * ss(37.4, 38, t) * (1 - ss(44.9, 45.6, t)), DOF: 0, FOC: 10 });
    D.GX = .04 + .96 * eo(seg(11.92, 13.6, t), 4); D.TG = .02 + 1.05 * eo(seg(16.2, 18.7, t), 1.9); D.CV = t > 22.4 && t < 29.98 ? Math.max(s.CV * 2.1, .2) : 99; D.BU = eo(seg(29.98, 33.6, t), 3.2); if (s.t >= 45.5) { D.SA = D.SB = 0; D.MX = 0; D.BR = ss(45.5, 46.5, t); D.FOC = 15.5; D.DOF = 60; }
    s.spike = ss(32.6, 34.4, t) * (1 - ss(45, 46, t)); s.haze = key(t, [[0, 1], [12, 1], [15, .5], [22, .8], [30, 1.6], [34, .55], [46.5, 1]]);
    if (t > 37.4 && t < 46) s.LI = s.LI * mix(.62, 1, ss(45.2, 46.3, t)); if (t >= 45.2) { const k = ss(45.2, 46.5, t); s.ly = mix(292, 905, k); if (t > 45.5) { s.d = 15.5; const a0 = -1.9 * Math.PI / 180; s.CP = [0, s.d * Math.sin(a0), s.d * Math.cos(a0)]; s.CM = [1, 0, 0, 0, Math.cos(a0), -Math.sin(a0), 0, Math.sin(a0), Math.cos(a0)]; s.SH = [0, 1 - s.ly / 960]; } }
    // lens
    s.shake = t > 30 && t < 31.6 ? 9 * Math.exp(-(t - 30) * 4.5) : 0; s.ray = key(t, [[0, .22], [6, .35], [9.2, .55], [9.7, 1.0], [11.8, 1.1], [13, .35], [16, .45], [18, .60], [21, .5], [24, .55], [29, .35], [30.05, .9], [32, .6], [34, .30], [38, .22], [39.6, .50], [46.5, .22]]);
    s.exp = key(t, [[0, 1], [29, 1], [30, 1.05], [33, 1.0], [39, 1.06], [46.5, 1]]); s.streak = key(t, [[0, .5], [5, .5], [9, .22], [11.8, .5], [13, .35], [22, .3], [29.8, .15], [30.05, 1.1], [32, .5], [36, .35], [38, .12], [46.5, .5]]); s.sat = key(t, [[0, 1.02], [39, 1.02], [41, 1.08], [46, 1.02]]);
    if (live.calm) { s.shake = 0; s.flash *= .25; }
    return s;
  }

  // two sets of Blender pictures: tall for phones, wide for everything else (WIDE = how many page widths they span)
  let A = {}, tall, broad, TX;
  const WIDE = 3900 / 1080, pictures = async (from, base, tail = '', pw = 1) => { const [ts, tl, td, mc, ms, md] = await Promise.all(['town_star.png', 'town_lamp.jpg', 'town_depth.png', 'manger_child.png', 'manger_star.jpg', 'manger_depth.png'].map(f => { const n = f.replace('.', tail + '.'); return image(from?.[n] ?? base + n); })); return { ts, tl, td, mc, ms, md, pw }; };
  const wide = async (on, from) => { const base = opt.base ?? 'assets/'; if (on) broad ??= await pictures(from, base, '_wide', 1 / WIDE); else tall ??= await pictures(from, base); A = on ? broad : tall; };
  const ready = (async () => {
    if (document.fonts) { await document.fonts.load(`400 100px "EB Garamond"`, 'The Word'); await document.fonts.ready; }
    await wide(!!opt.wide, opt.images);
    gl.bindVertexArray(quad); TX = { sheet: sheet(), data: shapes() }; layout(); verify();
  })();

  // the point on the water under a place on the page, or null when that place is sky
  function water(x, y, t, o = {}) { const s = state(t, o.view || [0, 0], o); if (!(s.ocean > .3)) return null; const a = (x / 540 - 1 - s.SH[0]) * .5625 * TAN, b = (1 - y / 960 - s.SH[1]) * TAN, M = s.CM, d = [0, 1, 2].map(i => M[i] * a + M[i + 3] * b - M[i + 6]); if (d[1] > -.012 * Math.hypot(...d)) return null; const k = (s.WY - s.CP[1]) / d[1]; return [s.CP[0] + d[0] * k, s.CP[2] + d[2] * k, k * Math.hypot(...d)]; }
  const NONE = new Array(32).fill(0);
  function draw(t, o = {}) {
    const view = o.view || [0, 0], shutter = o.shutter ?? .55, fps = o.fps || 30, K = o.samples ?? 8, frame = Math.round((t + (o.drift || 0)) * fps), drift = o.drift || 0, pulses = st => o.pulses || PU(st).map(p => p + drift), ptr = o.ptr || [0, 0, 0], nt = Math.min(8, o.taps?.length || 0), taps = nt ? Object.assign(new Array(32).fill(0), o.taps.slice(-8).flat()) : NONE;
    gl.disable(gl.DEPTH_TEST); aim(t); const mid = state(t, view, o), copy = FS[0] < 1900 ? T : broadT ??= set_(COPY.map(c => ({ ...c, ...window.FILM.BROAD[c.id] })));
    if (mid.smoke > 0) { into(smo); gl.disable(gl.BLEND); use(P.smoke); set({ FS, FO, T: t + drift, J: [0, 0], SH: mid.SH, CP: mid.CP, CM: mid.CM, TN: TAN, LP: [mid.lx, mid.ly], LI: mid.LI, CV: mid.CV, DN: mid.DN * mid.smoke, SW: mid.SW, HT: mid.HT }); tri(); }
    const card_ = () => { gl.bindVertexArray(card); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, on = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const spell = (s, st, V, F = {}) => { const w0 = 9.6 * TAN / 960; on(); use(P.text); tex('S', 0, cross.tex); tex('SM', 1, smo.t); set({ FIN: 0, ...V, ...F, R: [-cross.cx * w0, -cross.cy * w0, cross.w * w0, cross.h * w0], WM: 1, TT: st - 6.35, SPN: 3.35, OUT: 1, K: .95, COL: [1, .84, .62], WL: 1, SMK: 0 }); card_(); };
    const say = (st, V, F = {}) => { for (const w of copy) { const tt = st - w.in, out = 1 - ss(w.out - .55, w.out, st); if (tt <= 0 || out <= 0) continue; on(); use(P.text); tex('S', 0, w.tex); tex('SM', 1, smo.t); set({ FIN: 0, ...V, ...F, R: w.rect, WM: 0, TT: tt, SPN: w.span, OUT: out, SHD: w.shade ?? 1, K: (w.k ?? .92), COL: [1, .90, .74], WL: 0, SMK: w.smoke && st > 23.5 ? w.smoke : 0 }); card_(); } };
    into(acc); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let k = 0; k < K; k++) {
      const st = Math.max(0, t + ((k + .5) / K - .5) * shutter / fps), s = state(st, view, o); let jx = ((k * .7549 + .31) % 1) - .5, jy = ((k * .5698 + .67) % 1) - .5; if (s.shake) { jx += s.shake * Math.sin(st * 71); jy += s.shake * Math.sin(st * 93 + 1); }
      const V = { FS, FO, CF, T: st + drift, J: [jx, jy], SH: s.SH, CP: s.CP, CM: s.CM, TN: TAN, LP: [s.lx, s.ly], LI: s.LI }; into(sub); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const add = () => gl.blendFunc(gl.ONE, gl.ONE), over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const dust = (extra = {}) => { const D = s.D; if (D.BR <= 0) return; add(); use(P.dust); tex('DATA', 0, TX.data); tex('AT', 1, TX.sheet); const kz = KZ(s); set({ ...V, T: LT(st) + drift, WY: s.WY, PXS, PTR: ptr, SPIN: o.spin || 0, TAPS: taps, NT: nt, SA: { int: D.SA }, SB: { int: D.SB }, MX: D.MX, STG: D.STG, CRL: D.CRL, GX: D.GX, TG: D.TG, CV: D.CV, RP: st < 37.4 ? ss(33.9, 34.6, st) * (1 - ss(36.2, 36.7, st)) : ss(38.6, 39.1, st), BR: D.BR, RINGR: Math.max(s.R, .05), FOC: D.FOC, DOF: D.DOF, PU: pulses(st), BM: st < 37.4 ? [.5, .155, .5, STAB[1]] : [.5, .155, .5, kz.y], PLN: [s.PR, s.PY, s.planet], RPW: st < 37.4 ? [.10, .50] : [.26, .74], CH: [kz.cx, kz.cy, kz.s, key(st, [[37.9, 0], [38.1, 1], [39.9, 1], [41.8, .26], [46, .24]])], BU: D.BU || 0, FACE: ss(40.2, 41.6, st), ...extra }); gl.bindVertexArray(none); gl.drawArrays(gl.POINTS, 0, 90000); };
      if (s.ocean > 0) { over(); use(P.ocean); set({ ...V, T: LT(st) + drift, PU: pulses(st), WY: s.WY, A: s.ocean, TAPS: taps, NT: nt }); tri(); }
      if (s.sky > 0) { over(); use(P.sky); set({ ...V, A: s.sky, SC: 1, OY: 0, TINT: s.skyTint }); tri(); }
      const isGal = st >= 11.92 && st < 15.4, trees = st >= 15.4 && st < 29.98;
      if (isGal) dust();
      const lamp = () => { add(); use(P.lamp); set({ ...V, RR: s.RR, RW: s.rw, SP: s.spike, CO: s.corona, SZ: s.sz, HZ: s.haze, FL: 0 }); tri(); };
      if (s.stable <= 0 || st < 37.5 || true) lamp();
      if (s.planet > 0) { over(); use(P.planet); set({ ...V, A: s.planet, PR: s.PR, PY: s.PY, GR: s.GR }); tri(); }
      if (s.town) { over(); use(P.plate); tex('PA', 0, A.ts); tex('PB', 1, A.tl); tex('PD', 2, A.td); set({ ...V, PW: A.pw, PC: [STAB[0], STAB[1] - .012], MV: [view[0] * 2.4, 0], DZ: s.townDZ, SCL: s.townS, KA: .78 * s.townK, KB: 1.45 * s.townK, A: 1, NR: 6, FR: 420, QD: 1, FG: .0042, FC: [.010 * s.townK, .016 * s.townK, .030 * s.townK], OFY: s.townY, AB: 1 }); tri(); }
      if (s.beam > 0 && st < 37.6) { add(); use(P.beam); set({ ...V, B0: [540, s.ly], B1: [540, 1920 * STAB[1] + s.townY * 1920], W0: 2, W1: 46, A: .105 * s.beam * (1 - ss(36.6, 37.3, st)), GRW: s.beamG }); tri(); }
      if (s.stable > 0) { const z = KZ(s); over(); use(P.plate); tex('PA', 0, A.mc); tex('PB', 1, A.ms); tex('PD', 2, A.md); set({ ...V, PW: A.pw, PC: [.5, .60], MV: [view[0] * .085, view[1] * -.05], DZ: s.stDZ, SCL: s.stS, KA: .95 * s.cold, KB: 1.0 * s.child, A: s.stable, NR: 2.5, FR: 9, QD: 0, FG: .012, FC: [.004, .006, .012], OFY: 0, AB: 0 }); tri();
        add(); use(P.beam); set({ ...V, B0: [540, 292], B1: [540, 1920 * z.y], W0: 2, W1: 66, A: .075 * s.beam * s.stable, GRW: 1.1 }); tri(); use(P.halo); set({ ...V, HP: [1080 * z.cx + 12 * z.s, 1920 * z.y], HS: z.s, HK: s.stable * s.child * (1 - ss(44.9, 46, st)), FACE: ss(40.2, 41.6, st) }); tri(); }
      if (!isGal && s.D.SA !== undefined) dust();
      if (s.crossOn) spell(s, st, V);
      if (s.smoke > 0) { over(); use(P.blit); tex('S', 0, smo.t); set({ K: 1 }); tri(); if (st > 24) { add(); use(P.lamp); set({ ...V, LI: s.LI * ss(24, 27, st), RR: 0, RW: 0, SP: 0, CO: 0, SZ: s.sz, HZ: s.haze * .5, FL: 0 }); tri(); } }
      if (s.flash > .002) { add(); use(P.lamp); set({ ...V, LI: 0, RR: 1, RW: 0, SP: 0, CO: 0, SZ: 1, HZ: 0, FL: s.flash }); tri(); }
      if (!o.noText) say(st, V);
      into(acc); add(); use(P.blit); tex('S', 0, sub.t); set({ K: 1 / K }); tri();
    }
    // lens: bloom pyramid, shafts from the light, film
    gl.disable(gl.BLEND); into(chain[0][0]); use(P.bright); tex('S', 0, acc.t); set({ PX: [1 / W, 1 / H] }); tri(); use(P.down); for (let i = 1; i < chain.length; i++) { into(chain[i][0]); tex('S', 0, chain[i - 1][0].t); set({ PX: [1 / chain[i - 1][0].w, 1 / chain[i - 1][0].h] }); tri(); }
    const wt = [.10, .13, .16, .20, .24, .30, .34]; let prev = null; for (let i = chain.length - 1; i >= 0; i--) { into(chain[i][1]); gl.disable(gl.BLEND); use(P.blit); tex('S', 0, chain[i][0].t); set({ K: wt[i] }); tri(); if (prev) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(P.up); tex('S', 0, prev.t); set({ PX: [1 / prev.w, 1 / prev.h], K: 1 }); tri(); } prev = chain[i][1]; }
    gl.disable(gl.BLEND); const kz = KZ(mid), at = mid.stable > .5 ? [kz.cx * 1080, kz.y * 1920] : [mid.lx, mid.ly], src = [(at[0] - FO[0]) / FS[0], 1 - (at[1] - FO[1]) / FS[1]]; use(P.rays); into(ray[0]); tex('S', 0, chain[1][0].t); set({ FS, RF: see ? 820 : 0, C: src, LN: .75, TH: mid.t > 33.3 && mid.t < 37.4 ? 1.1 : mid.t >= 37.4 && mid.t < 45.6 ? .5 : .12 }); tri(); into(ray[1]); tex('S', 0, ray[0].t); set({ RF: 0, C: src, LN: .16, TH: 0 }); tri();
    const look = { EXP: mid.exp, FADE: 1, SAT: mid.sat * 1.16 }; into(post); use(P.final); tex('S', 0, acc.t); tex('B', 1, chain[0][1].t); tex('Y', 2, ray[1].t); set({ LP: src, SX: 1080 / FS[0], FRM: frame % 997, RAY: mid.ray * .42, BLM: .13, STR: mid.streak * .35, ...look }); tri();
    if (post) { into(null); use(P.big); tex('S', 0, post.t); set({ PX: [W, H] }); tri(); gl.enable(gl.BLEND); const V = { FS, FO, CF, T: t + drift, J: [0, 0], SH: mid.SH, CP: mid.CP, CM: mid.CM, TN: TAN, LP: [mid.lx, mid.ly], LI: mid.LI }, F = { FIN: 1.12, ...look }; if (mid.crossOn) spell(mid, t, V, F); if (!o.noText) say(t, V, F); gl.disable(gl.BLEND); }
  }
  // the last second plays the seconds before frame 0, so the film loops without a seam
  function LT(t) { return t >= 45.5 ? t - DUR : t; }
  function PU(t) { return t >= 44 ? PULSE.map(p => (t >= 45.5 ? p : p + DUR)) : PULSE; }
  // where the child sits once the manger picture has been pushed in and shifted
  function KZ(s) { const z = 5.25, k = z / (z - s.stDZ) * s.stS; return { cx: .5, cy: .60, s: k, y: .60 + (KID[1] - .60) * k }; }
  return { ready, draw, resize, wide, programs: P, water, lamp: (t, view) => { const s = state(t, view); return [s.lx, s.ly]; }, DUR, gl, state, finish: () => gl.finish() };
};
