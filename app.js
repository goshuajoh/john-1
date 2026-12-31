// The interactive poster: the same light, letters and pictures as the film, moved by the viewer.
{
const $ = id => document.getElementById(id), stage = $('stage'), touch = $('touch'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const VERSES = [0, 12.3, 16.4, 21.9, 32.5, 37.5];   // where 1:1, 1:3, 1:4, 1:5, 1:9 and 1:14 begin, for the arrow keys
const SAY = [[0, 'In the beginning was the Word,'], [6.4, 'and the Word was with God,'], [9.2, 'and the Word was God.'], [12.7, 'Through Him all things were made,'], [16.9, 'In Him was life,'], [19.2, 'and that life was the light of men.'], [22.5, 'The Light shines in the darkness,'], [27.2, 'and the darkness'], [30, 'has not overcome it.'], [33.9, 'The true Light was coming into the world.'], [39, 'The Word became flesh and made His dwelling among us. John 1:14']];
const PULSE = [-1.1, .15, 1.6, 2.35, 3.15, 4.4], DARK = 26.9, LEAST = 29.72, STAR = 33.88, REST = 44.6, WAIT = 11;

// ---- sound: the film's score, plus a held chord while the picture waits for you
const snd = { on: true, vol: 1 };
{ const C = window.AudioContext || window.webkitAudioContext, O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (O && window.SCORE) { const raw = Uint8Array.from(atob(window.SCORE), c => c.charCodeAt(0)).buffer; new O(2, 1, 44100).decodeAudioData(raw, b => { snd.buf = b; if (mode === 'play') snd.score(t); }, () => {}); }
  // an iPhone treats sound on a page like a ringtone and mutes it with the silent switch, so say that this is music being played. Older ones have
  // no way to say it, but do the same once an audio element is playing, even a silent one
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  snd.claim = () => { if (navigator.audioSession) { try { navigator.audioSession.type = snd.on ? 'playback' : 'ambient'; } catch {} return; } if (!ios) return;
    if (!snd.still) { const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), put = (at, x) => [...x].forEach((c, i) => { b[at + i] = c.charCodeAt(0); }); put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true); snd.still = new Audio('data:audio/wav;base64,' + btoa(String.fromCharCode(...b))); snd.still.loop = true; snd.still.setAttribute('playsinline', ''); }
    if (snd.on && !document.hidden) snd.still.play().catch(() => {}); else snd.still.pause(); };
  snd.wake = () => { if (!C) return; snd.claim(); if (!snd.ctx) { const x = snd.ctx = new C(); snd.out = x.createGain(); snd.out.gain.value = snd.on ? 1 : 0; const lim = x.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; snd.out.connect(lim).connect(x.destination);
      const n = x.sampleRate * 2.8 | 0, ir = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } snd.room = x.createConvolver(); snd.room.buffer = ir; const g = x.createGain(); g.gain.value = .5; snd.room.connect(g).connect(snd.out); }
    // phones only let sound begin when a finger lifts, so this runs then too, and the music joins the picture where it is
    if (snd.ctx.state !== 'running') { const p = snd.ctx.resume(); if (p) p.then(() => { if (mode === 'play' && !snd.live) snd.score(t); }, () => {}); } };
  const ramp = (p, v, s) => { const n = snd.ctx.currentTime; p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(v, n + s); };
  snd.hush = (s = .06) => { if (!snd.src) return; const { src, g } = snd; snd.src = null; ramp(g.gain, 0, s); src.stop(snd.ctx.currentTime + s + .02); };
  snd.score = (at, fade = .04) => { if (!snd.ctx || !snd.buf) return; snd.hush(); const src = snd.ctx.createBufferSource(), g = snd.ctx.createGain(); src.buffer = snd.buf; g.gain.value = 0; src.connect(g).connect(snd.out); src.start(0, clamp(at, 0, snd.buf.duration - .05)); ramp(g.gain, 1, fade); snd.src = src; snd.g = g; snd.live = snd.ctx.state === 'running'; };
  snd.pad = (freqs, level, cut, rise = 1.4) => { snd.rest(); if (!snd.ctx) return; const x = snd.ctx, g = x.createGain(), f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; f.connect(g); g.connect(snd.out); g.connect(snd.room); const os = []; for (const hz of freqs) for (const d of [-4, 5]) { const o = x.createOscillator(), a = x.createGain(); o.type = 'triangle'; o.frequency.value = hz; o.detune.value = d; a.gain.value = 1 / freqs.length; o.connect(a).connect(f); o.start(); os.push(o); } ramp(g.gain, level, rise); snd.held = { g, f, os }; };
  snd.rest = (s = .5) => { const h = snd.held; if (!h) return; snd.held = null; ramp(h.g.gain, 0, s); h.os.forEach(o => o.stop(snd.ctx.currentTime + s + .05)); };
  snd.bell = (hz, v = .1, later = 0) => { if (!snd.ctx) return; const x = snd.ctx, n = x.currentTime + later; for (const [k, a, d] of [[1, 1, 2.2], [2.003, .4, 1.2], [4.01, .18, .6]]) { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * a, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(snd.out); g.connect(snd.room); o.start(n); o.stop(n + d + .05); } };
  snd.beat = v => { if (!snd.ctx) return; const x = snd.ctx; for (const [w, k] of [[0, 1], [.24, .6]]) { const n = x.currentTime + w, o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(92, n); o.frequency.exponentialRampToValueAtTime(44, n + .16); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * k, n + .01); g.gain.exponentialRampToValueAtTime(.0001, n + .42); o.connect(g).connect(snd.out); o.start(n); o.stop(n + .5); } };
  snd.set = on => { snd.on = on; snd.claim(); if (snd.ctx) ramp(snd.out.gain, on ? 1 : 0, .2); }; }
const NOTES = [329.63, 392, 440, 493.88, 587.33, 659.26, 783.99, 880, 987.77, 1174.66]; let step = 0;

const poster = window.poster = { get now() { return { mode, t, level, pull, held, cost: poster.cost, settled, sound: snd.ctx ? snd.ctx.state : "none", playing: !!snd.src, taps: taps.length, spin, bits: bits.length }; } };

// ---- where we are in the story
let film, mode = 'load', t = 0, drift = 0, from = 0, began = 0, since = 0, last = 0, kick = 0, held = false, pull = 0, pullY = 0, rung = 0, nextBeat = 0, told = -1, idleRing = 0, leaving = false, shut = false;
let done = { dark: false, star: false }, pulses = PULSE.slice(), taps = [], spin = 0, spinV = 0; const tried = {};
const TIPS = [[1.3, 5, 'water', 'Touch the water', 74], [13, 16.1, 'stars', 'Swipe to turn the stars', 77], [17.2, 20.8, 'tree', 'Swipe to turn the tree', 77], [30.9, 32.6, 'letters', 'Stir the letters', 80]];
let begin = 'Touch the light'; if (matchMedia('(hover: hover) and (pointer: fine)').matches) { TIPS[0][3] = 'Click the water'; TIPS[1][3] = 'Drag to turn the stars'; TIPS[2][3] = 'Drag to turn the tree'; begin = 'Click the light'; }
const buzz = p => { if (!calm && navigator.vibrate) try { navigator.vibrate(p); } catch {} };
const ptr = { x: 540, y: 960, tx: 540, ty: 960, s: 0, ts: 0, down: false, at: -9, up: -999, id: null }, view = [0, 0];
// the part of the page this window shows, in page units (a phone: 0..1080 by 0..1920), and the shape of the window
let shape = VIEW.fit(); const seen = () => VIEW.at(shape, t), isWide = () => shape > VIEW.FROM;
let hintNow = ''; const hint = (s, y = 72) => { if (s === hintNow) return; hintNow = s; const h = $('hint'); if (s) { h.textContent = s; h.style.top = (isWide() ? 85 : y) + '%'; } h.classList.toggle('on', !!s); };
const label = (s, cls = 'quiet') => { touch.className = cls; touch.textContent = s; };
const icon = () => { const p = mode === 'play'; $('playIcon').setAttribute('d', p ? 'M7 5h3.4v14H7zM13.6 5H17v14h-3.4z' : 'M7.5 4.8v14.4L19 12z'); $('play').setAttribute('aria-label', p ? 'Pause' : 'Play'); $('play').hidden = !p && mode !== 'pause'; $('read').hidden = mode === 'rest'; };   // at rest the page offers its own two buttons

function go(at) { t = from = at; began = performance.now(); mode = 'play'; done = { dark: at > DARK + .3 || (done.dark && at >= DARK), star: at > STAR + .3 || (done.star && at >= STAR) }; leaving = at >= REST; held = false; taps = []; if (at < 12 || at > 21) spin = spinV = 0; if (at < 12) pulses = PULSE.map(p => p + drift); snd.rest(); snd.score(at); hint(''); $('end').hidden = true; label('Touch to stir the letters'); icon(); }
function pause() { if (mode !== 'play') return; mode = 'pause'; snd.hush(.25); icon(); }
function gate(name) { mode = name; since = performance.now(); held = false; pull = 0; rung = 0; snd.hush(.9); icon();
  if (name === 'dark') { t = Math.min(t, DARK + .05); snd.pad([82.41, 87.31, 164.81, 174.61], .16, 420, 1); nextBeat = 0; hint('Try to put out the light. Press and hold.', 71); label('Press and hold to try to put out the light', 'quiet hold'); }
  if (name === 'star') { t = Math.min(t, STAR + .05); snd.pad([164.81, 196, 246.94, 329.63, 493.88], .13, 1500, .7); hint('Draw the light down', 74); label('Draw the light down to Bethlehem', 'quiet grab'); }
  if (name === 'rest') { t = REST; snd.pad([98, 146.83, 196, 246.94, 293.66], .10, 1100, 2.5); $('end').hidden = false; label('Touch the light in the manger', 'quiet hold'); } }
function press() { snd.wake(); held = true;
  if (mode === 'ready') { $('ring').classList.remove('on'); go(0); kick = 1; snd.bell(659.26, .10); snd.bell(987.77, .05, .03); return; }
  if (mode === 'pause') return go(t);
  if (mode === 'rest' || mode === 'play') { kick = mode === 'rest' || t < 5.4 ? 1 : .6; snd.bell(NOTES[4 + step++ % 5], .06); if (mode === 'rest') { buzz(12); burst(545, 1300, 16); } if (t < 6.4 && splash(1)) return; if (t < 5.4) { pulses = pulses.concat(t + drift).sort((a, b) => a - b); const past = pulses.findIndex(p => p > t + drift) - 1; pulses.splice(past > 1 || past < 0 ? 0 : 5, 1); } } }
function release() { if (!held) return; held = false;
  if (mode === 'dark') { if (t > 28.8) { done.dark = true; buzz([25, 45, 70]); go(29.95); burst(540, 690, 40, 1500); } else hint('Hold a little longer', 71); since = performance.now(); }
  if (mode === 'star') { if (pull > .45 || pull < .05) { done.star = true; go(t); } since = performance.now(); } }

// ---- letters of light under the finger: they trail behind it, then find their way back to the light
const sp = $('sparks').getContext('2d'), bits = []; let glyphs = [], spW = 0, spH = 0, painted = false;
{ const c = [...'ΛΟΓΣλόγοςφωζἀρχθ']; glyphs = c.map((ch, i) => { const k = document.createElement('canvas'); k.width = k.height = 72; const g = k.getContext('2d'); g.font = '700 44px "Palatino Linotype", Palatino, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = i % 3 ? '#ffe6bf' : '#fff6e6'; g.shadowColor = '#ffb765'; g.shadowBlur = 9; g.fillText(ch, 36, 38); g.shadowBlur = 0; g.fillText(ch, 36, 38); return k; }); }
const halo = document.createElement('canvas'); { halo.width = halo.height = 128; const g = halo.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgb(255 222 170 / .55)'); q.addColorStop(.25, 'rgb(255 180 95 / .20)'); q.addColorStop(1, 'rgb(255 150 60 / 0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
const spark = (x, y, vx, vy, life = 1.5) => { if (bits.length > 130) bits.shift(); bits.push({ x, y, vx, vy, age: 0, life: life * (.7 + .6 * Math.random()), k: Math.random() * glyphs.length | 0, z: 26 + 34 * Math.random() ** 2, r: Math.random() * 6.28, w: (Math.random() - .5) * 3 }); };
function burst(x, y, n, v = 520) { if (calm) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.25 + .75 * Math.random()); spark(x + 20 * Math.cos(a), y + 20 * Math.sin(a), q * Math.cos(a), q * Math.sin(a) - v * .25, 1.7); } }
function trail(x, y, dx, dy) { const v = Math.hypot(dx, dy); if (v < 3) return; const n = Math.min(4, Math.random() + v / 26 | 0); for (let i = 0; i < n; i++) { const u = Math.random(); spark(x - dx * u + (Math.random() - .5) * 26, y - dy * u + (Math.random() - .5) * 26, dx * 2.2 + (Math.random() - .5) * 90, dy * 2.2 + (Math.random() - .5) * 90); } }
function sparkle(dt) { if (!bits.length && !(ptr.down && ptr.s > .05)) { if (painted) { sp.clearRect(0, 0, spW, spH); painted = false; } return; }
  const v = seen(), w = Math.min(isWide() ? 1920 : 1080, Math.round(stage.clientWidth * Math.min(2, window.devicePixelRatio || 1))), h = Math.round(w * v.h / v.w); if (w !== spW || h !== spH) { spW = w; spH = h; $('sparks').width = w; $('sparks').height = h; }
  const k = spW / v.w, X = x => (x - v.x) * k, Y = y => (y - v.y) * k, home = t > 37.4 ? [545, 1300] : mode === 'star' || t > 33.9 ? [540, 1470] : film.lamp(t, view); painted = true; sp.globalCompositeOperation = 'source-over'; sp.setTransform(1, 0, 0, 1, 0, 0); sp.clearRect(0, 0, spW, spH); sp.globalCompositeOperation = 'lighter';
  if (ptr.down && mode !== 'dark') { sp.globalAlpha = clamp(ptr.s) * .75; const z = 330 * k; sp.drawImage(halo, X(ptr.x) - z / 2, Y(ptr.y) - z / 2, z, z); }
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; const u = b.age / b.life; if (u >= 1) { bits.splice(i, 1); continue; } const dx = home[0] - b.x, dy = home[1] - b.y, d = Math.hypot(dx, dy) + 1, pull = 2600 * u * u; b.vx += dx / d * pull * dt; b.vy += dy / d * pull * dt; const drag = Math.exp(-dt * 2.6); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
    sp.globalAlpha = Math.min(1, u * 9) * (1 - u) ** .8 * Math.min(1, d / 70); const z = b.z * (1 - .45 * u) * 1.5 * k, c = Math.cos(b.r * .3), s = Math.sin(b.r * .3); sp.setTransform(c, s, -s, c, X(b.x), Y(b.y)); sp.drawImage(glyphs[b.k], -z / 2, -z / 2, z, z); }
  sp.setTransform(1, 0, 0, 1, 0, 0); sp.globalAlpha = 1; }
let lastSplash = [0, 0, 0]; function splash(size) { const q = film.water(ptr.tx, ptr.ty, t, { view, drift }); if (!q) return false; tried.water = true; lastSplash = [performance.now(), ptr.tx, ptr.ty]; taps = taps.filter(a => t + drift - a[2] < 4).concat([[q[0], q[1], t + drift, clamp(q[2] * .13, .25, 2.2) * size]]).slice(-8); return true; }

// ---- hands
const place = e => { const r = stage.getBoundingClientRect(), v = seen(); return [v.x + (e.clientX - r.left) / r.width * v.w, v.y + (e.clientY - r.top) / r.height * v.h]; };
addEventListener('pointermove', e => { if (ptr.down && e.pointerId !== ptr.id) return; const [x, y] = place(e), dx = x - ptr.tx, dy = y - ptr.ty, v = Math.hypot(dx, dy); ptr.tx = x; ptr.ty = y; ptr.at = performance.now(); if (e.pointerType === 'mouse' || ptr.down) ptr.ts = clamp(.35 + v / 60 + (ptr.down ? .5 : 0)); if (mode === 'star' && held && ptr.down) pull = clamp((y - pullY) / 620);
  if (ptr.down) { if (mode !== 'dark') trail(x, y, dx, dy); if (mode === 'play' && t < 6.4 && performance.now() - lastSplash[0] > 110 && Math.hypot(x - lastSplash[1], y - lastSplash[2]) > 60) splash(.6);
    if (mode === 'play' && t > 12 && t < 21.8) { const a = dx / 1080 * (t < 16.6 ? 2.6 : 3.4), ms = Math.max(8, e.timeStamp - ptr.when); spin += a; spinV = mix(spinV, a / ms * 1000, .4); if (Math.abs(spin) > .12) tried[t < 16.6 ? 'stars' : 'tree'] = true; } }
  ptr.when = e.timeStamp; stir(v); }, { passive: true });
touch.addEventListener('pointerdown', e => { if (e.button || ptr.down) return; ptr.id = e.pointerId; ptr.when = e.timeStamp; spinV = 0; try { touch.setPointerCapture(e.pointerId); } catch {} const [x, y] = place(e); if (e.pointerType !== 'mouse') { ptr.x = x; ptr.y = y; } ptr.tx = x; ptr.ty = y; ptr.ts = 1; ptr.down = true; ptr.at = performance.now(); pullY = y; press(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(n, e => { if (n === 'pointerup') snd.wake(); if (!ptr.down || e.pointerId !== ptr.id) return; ptr.down = false; ptr.up = performance.now(); if (e.timeStamp - ptr.when > 90) spinV = 0; ptr.ts = 0; release(); });
// Safari is choosier than Chrome about which event may start sound, so every kind of lifted finger tries
for (const n of ['touchend', 'click']) touch.addEventListener(n, () => snd.wake());
touch.addEventListener('contextmenu', e => e.preventDefault());
touch.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) press(); });
touch.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
touch.addEventListener('blur', () => { if (!ptr.down) release(); });
let lastNote = 0; function stir(v) { const now = performance.now(), letters = mode === 'play' && (t > 12.6 && t < 21 || t > 30.2 && t < 33); if (!letters || v < 14 || now - lastNote < 130) return; lastNote = now; if (t > 30) tried.letters = true; snd.bell(NOTES[clamp(Math.floor((1 - ptr.ty / 1920) * 11), 0, 9)] * 2, .022); }

// ---- buttons
$('play').addEventListener('click', () => { snd.wake(); if (mode === 'play') return pause(); if (mode === 'dark') done.dark = true; if (mode === 'star') done.star = true; go(mode === 'rest' ? 0 : t); });
$('sound').addEventListener('click', () => { snd.wake(); snd.set(!snd.on); $('sound').setAttribute('aria-pressed', snd.on); });
$('again').addEventListener('click', () => { snd.wake(); go(REST); touch.focus({ preventScroll: true }); });
let reading = false; const open = () => { reading = mode === 'play'; pause(); $('book').showModal(); }; $('read').addEventListener('click', open); $('read2').addEventListener('click', open); $('close').addEventListener('click', () => $('book').close()); $('book').addEventListener('close', () => { if (reading && mode === 'pause') go(t); reading = false; }); $('book').addEventListener('click', e => { if (e.target === $('book')) $('book').close(); });
addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('tab'); }); addEventListener('pointerdown', () => document.documentElement.classList.remove('tab'), { capture: true, passive: true });
addEventListener('keydown', e => { if ($('book').open || mode === 'ready' || mode === 'load') return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; let i = VERSES.length - 1; while (i && VERSES[i] > t + .01) i--; if (d < 0 && t - VERSES[i] > 2) i++; done = {}; go(VERSES[clamp(i + d, 0, 5)]); });
$('film').addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); $('film').addEventListener('webglcontextrestored', () => location.reload());   // phones may drop the picture while the page is in the background
document.addEventListener('visibilitychange', () => { if (!snd.ctx) return; if (document.hidden) { pause(); snd.ctx.suspend(); if (snd.still) snd.still.pause(); } else snd.ctx.resume(); });

// ---- picture quality: timed once on this device, then lowered only if that really helps
const LEVELS = [[360, 1, .35], [540, 1, .65], [720, 1, 1], [720, 2, 1.7], [1080, 1, 2.2], [1080, 2, 3.7], [1440, 1, 3.9], [1440, 2, 6.6]]; // each level is a page width; a wide window gets the same number of dots in its own shape, enlarged to the screen with the words kept sharp
const px = () => window.devicePixelRatio || 1, dots = w => { if (!isWide()) return [w]; const a = Math.min(shape, VIEW.MAX), h = Math.round(Math.sqrt(w * w * 16 / 9 / a)), k = Math.min(px(), (poster.cost > 20 ? 1920 : 3840) / stage.clientWidth); return [Math.round(h * a), h, x => VIEW.at(shape, x), [Math.round(stage.clientWidth * k), Math.round(stage.clientHeight * k)]]; }, setLevel = () => film.resize(...dots(LEVELS[level][0]));
const pick = () => { const ms = poster.cost, wide = isWide(), need = wide ? Math.sqrt(stage.clientWidth * stage.clientHeight * 9 / 16) * px() * .98 : stage.clientWidth * px() * 1.6; level = 0;
  LEVELS.forEach(([w, n, k], i) => { if (wide) { const less = Math.max(0, ...LEVELS.map(l => l[0]).filter(x => x < w)); if (ms * k < (n > 1 ? 15 : 40) && (w <= 540 || less < need)) level = i; } else if (w <= 1080 && ms * k < 15 && (w <= 540 || LEVELS[i - 1][0] < need)) level = i; }); settled = false; trial = sum = count = 0; best = 99; setLevel(); };
let level = 2, sum = 0, count = 0, best = 99, trial = 0, settled = false;
function choose() { const g = film.gl, one = new Uint8Array(4), cost = n => { film.draw(3, { samples: 1 }); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); const a = performance.now(); for (let i = 0; i < n; i++) { film.draw(3 + i / 30, { samples: 1 }); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); } return (performance.now() - a) / n; };
  level = 2; setLevel(); cost(1); poster.cost = +cost(4).toFixed(1); pick(); }
function pace(ms) { if (ms > 250 || settled) return; sum += ms; if (++count < 45) return; const avg = sum / count; sum = count = 0;
  if (trial) { if (avg > trial * .88) { level++; setLevel(); settled = true; } trial = 0; return; }   // no faster, so the screen sets the pace: put it back
  best = Math.min(best, avg); if (avg > 26 && avg > best * 1.35 && level > 0 || avg > 45 && level > 0) { trial = avg; level--; setLevel(); } }

// ---- every frame
function frame(now) { requestAnimationFrame(frame); const ms = now - last; if (ms < 13) return; last = now; pace(ms); const dt = Math.min(.1, ms / 1000);
  if (mode === 'play') { t = from + (performance.now() - began) / 1000;
    if (!done.dark && t >= DARK && t < 29.5) gate('dark'); else if (!done.star && t >= STAR && t < 35) gate('star'); else if (!leaving && t >= REST) gate('rest');
    else if (t >= film.DUR) { done = {}; go(t - film.DUR); }
    if (mode === 'play') { const tip = TIPS.find(([a, b, k]) => t > a && t < b && !tried[k]); hint(tip ? tip[3] : '', tip ? tip[4] : 77); } }
  else drift += dt;
  if (mode === 'ready' && now - idleRing > 3200) { idleRing = now; pulses = pulses.concat(t + drift).slice(-6); }
  if (mode === 'dark') { const rate = held ? 1.05 : -1.5; t = clamp(t + rate * dt, DARK, LEAST); if (held && t >= LEAST - .02) hint('Now let go', 71); if (snd.held) snd.held.f.frequency.value = 420 - 260 * (t - DARK) / 2.82; if (now > nextBeat) { const k = (t - DARK) / 2.82; snd.beat(.34 - .12 * k); if (held) buzz(14); nextBeat = now + 950 + 700 * k; } if (!held && t <= DARK && now - since > WAIT * 1000) { done.dark = true; go(DARK); } }
  if (mode === 'star') { if (!held) pull = Math.max(0, pull - dt * 1.4); t += (STAR + pull * 1.25 - t) * (1 - Math.exp(-dt * 11)); while (rung < Math.floor(pull * 9)) snd.bell(NOTES[9 - rung++ % 10], .06); if (pull >= 1) { done.star = true; buzz(35); go(t); burst(540, 1470, 26, 620); } else if (!held && now - since > WAIT * 1000) { done.star = true; go(STAR); } }
  if (!ptr.down) { spin += spinV * dt; spinV *= Math.exp(-dt * 1.5); }
  kick *= Math.exp(-dt * 2.4); if (mode === 'rest') kick = Math.max(kick, .45 * Math.exp(-(((ptr.tx - 545) / 260) ** 2) - (((ptr.ty - 1310) / 200) ** 2)) * (performance.now() - ptr.at < 4000));
  if (!ptr.down) ptr.ts *= Math.exp(-dt * 1.1); const a = 1 - Math.exp(-dt * 12); ptr.x += (ptr.tx - ptr.x) * a; ptr.y += (ptr.ty - ptr.y) * a; ptr.s += (ptr.ts - ptr.s) * a;
  const near = now - ptr.at < 6000, sway = .16, b = 1 - Math.exp(-dt * 2.6), vis = seen(), vx = calm ? 0 : near ? clamp((ptr.tx - vis.x) / vis.w * 2 - 1, -1, 1) : sway * Math.sin(now / 3100), vy = calm ? 0 : near ? clamp((ptr.ty - vis.y) / vis.h * 2 - 1, -1, 1) : sway * Math.sin(now / 4300); view[0] += (vx - view[0]) * b; view[1] += (vy - view[1]) * b;
  film.draw(t, { samples: LEVELS[level][1], view, drift, kick, calm, pulses: t < 12 ? pulses : null, taps: t < 7 ? taps : null, spin, ptr: [ptr.x, ptr.y, t < 39.6 && mode !== 'dark' ? ptr.s : 0] }); sparkle(dt);
  let k = SAY.length - 1; while (k && SAY[k][0] > t) k--; if (mode !== 'ready' && k !== told) { told = k; $('say').textContent = SAY[k][1]; }
  const still = now - ptr.at > 2200 && (mode === 'play' || mode === 'dark' || mode === 'star'), root = document.documentElement.classList; root.toggle('still', still);
  if (still) shut = true; else if (shut && !ptr.down && now - ptr.up > 350) shut = false; root.toggle('shut', shut);   // the touch that brings the controls back must not also press one
}

// ---- the window: phones load the tall pictures, wider windows the wide ones, and a turned phone or a dragged window swaps them
const art = async wide => { const n = wide ? 'ART_WIDE' : 'ART'; if (!window[n]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = wide ? 'art-wide.js' : 'art.js'; s.onload = ok; s.onerror = () => no(new Error('missing ' + s.src)); document.head.append(s); }); return window[n]; };
let turn = 0; async function refit() { if (!film) { shape = VIEW.fit(); return; } const a = VIEW.shape(), wide = a > VIEW.FROM, mine = ++turn; if (wide !== isWide()) { try { await film.wide(wide, await art(wide)); } catch (e) { console.error(e); return; } if (mine !== turn) return; }
  const swap = wide || isWide(); shape = VIEW.fit(a); if (!swap) return; pick(); if (hintNow) { const h = hintNow; hintNow = ''; hint(h, 74); } if (mode === 'ready') film.draw(0, { samples: 1, view }); }
addEventListener('resize', () => { clearTimeout(refit.wait); refit.wait = setTimeout(refit, 120); });

(async () => {
  try { const wide = isWide(); film = createFilm($('film'), { width: 720, wide, images: await art(wide), sharp: true, smoke: 168 }); await film.ready; choose(); if (wide !== VIEW.shape() > VIEW.FROM) refit(); }
  catch (e) { console.error(e); label('', 'quiet'); touch.disabled = true; $('hint').style.pointerEvents = 'auto'; hint('This device can’t draw the moving picture, but you can still read John 1 above.', 45); return; }
  film.draw(0, { samples: 1, view }); $('film').classList.add('on'); $('title').classList.add('off'); $('ring').classList.add('on'); touch.disabled = false; label(begin, 'hold'); mode = 'ready'; last = performance.now(); requestAnimationFrame(frame);
})();
}
