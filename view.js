// What a window shows of the picture. Everything is placed on a page 1080 units wide and 1920 tall, which is what a phone sees.
// Anything wider than a phone sees further to each side, and comes a little closer so the words stay large.
window.VIEW = {
  FROM: .625, MAX: 2.45,                       // wider than 5:8 counts as wide; past 2.45:1 the sides fade out
  shape: () => innerWidth / innerHeight,
  at(a, t = 0) { if (a <= this.FROM) return { x: 0, y: 0, w: 1080, h: 1920 }; a = Math.min(a, this.MAX);
    const c = x => Math.min(1, Math.max(0, x)), s = x => { x = c(x); return x * x * (3 - 2 * x); }, near = c((a - .5625) / .7375), low = s((t - 30.6) / 2.8) * (1 - s((t - 44.6) / 1.8));   // steps back a little for Bethlehem and the stable
    const h = 1920 + (1490 + 90 * low - 1920) * near, mid = 960 + (890 + 50 * low - 960) * near; return { x: 540 - h * a / 2, y: mid - h / 2, w: h * a, h }; },
  // the page layout for this window: sets .wide and the measures style.css uses. Returns the shape in use
  fit(a = this.shape()) { const d = document.documentElement, v = this.at(a), wide = a > this.FROM; d.classList.toggle('wide', wide); d.classList.toggle('broad', v.w >= 1900); d.classList.toggle('faded', a > this.MAX); d.style.setProperty('--u', innerHeight / v.h + 'px'); d.style.setProperty('--oy', v.y); d.style.setProperty('--ar', Math.min(a, this.MAX)); return a; },
};
