// Background: a still render of a silicon die (bg/wide.webp, bg/tall.webp, made offline by tools/render.js
// from tools/scene3d.js) with small light pulses travelling along its wires, drawn on a light 2D canvas.
// The picture stays fixed on screen; the pulses play in a loop. Pauses when the tab is hidden; still under reduced motion.
{
  const canvas = document.getElementById('bg');
  const root = document.documentElement;
  const ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (ctx) init();

  function init() {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const tallMQ = matchMedia('(max-aspect-ratio: 1/1)');
    const data = {};
    let cur = null, W = 0, H = 0, dpr = 1;
    let scale = 1, ox = 0, oy = 0, imgW = 0, imgH = 0;

    // one soft blue-white dot, reused for every pulse
    const dot = document.createElement('canvas'); dot.width = dot.height = 64;
    { const q = dot.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(225,238,255,1)'); r.addColorStop(0.25, 'rgba(156,196,255,.75)'); r.addColorStop(1, 'rgba(156,196,255,0)');
      q.fillStyle = r; q.fillRect(0, 0, 64, 64); }

    const load = (name) => data[name] || (data[name] = fetch('bg/' + name + '.json').then((r) => r.json()).catch(() => null));

    // Some embedded viewers size the frame to the whole page; then cover one screen's worth at the top.
    const fit = () => {
      const w = innerWidth, shh = screen.height || 900;
      const tall = innerHeight > shh * 1.3;
      const h = tall ? Math.min(innerHeight, Math.round(shh * 1.1)) : innerHeight;
      root.classList.toggle('tallframe', tall);
      canvas.style.height = tall ? h + 'px' : '';
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      load(tallMQ.matches ? 'tall' : 'wide').then((d) => {
        if (!d) return; cur = d;
        // match CSS background-size: cover, centred
        imgH = 1000; imgW = imgH * d.aspect;
        scale = Math.max(W / imgW, H / imgH); ox = (W - imgW * scale) / 2; oy = (H - imgH * scale) / 2;
        draw(now());
      });
    };

    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    function draw(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!cur) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const hs = imgH * scale;
      for (const s of cur.sig) {
        let d = ((t * s.v / s.l + s.o) % 1) * s.l, k = 0;
        while (k < s.s.length - 1 && d > s.s[k]) { d -= s.s[k]; k++; }
        const a = s.c[k], b = s.c[k + 1], f = Math.min(1, d / s.s[k]);
        // perspective-correct: depth and clip-space position interpolate linearly along the wire
        const da = 1 / a[2], db = 1 / b[2], dep = da + (db - da) * f;
        const x = (a[0] * da + (b[0] * db - a[0] * da) * f) / dep, y = (a[1] * da + (b[1] * db - a[1] * da) * f) / dep;
        const sx = ox + (x + 1) / 2 * imgW * scale, sy = oy + (1 - y) / 2 * hs;
        const size = 0.21 * hs / dep, alpha = 0.95 * (1 - smooth(10, 40, dep));
        if (alpha < 0.02 || sx < -size || sy < -size || sx > W + size || sy > H + size) continue;
        ctx.globalAlpha = alpha; ctx.drawImage(dot, sx - size / 2, sy - size / 2, size, size);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    const now = () => (motion.matches ? 0.5 : performance.now() / 1000);
    let running = false, raf = 0, last = 0;
    const loop = () => { if (!running) return; const t = performance.now() / 1000; if (t - last >= 1 / 30 - 0.002) { last = t; draw(t); } raf = requestAnimationFrame(loop); };
    const play = () => { if (running || motion.matches || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
    const onMotion = () => { motion.matches ? (stop(), draw(now())) : play(); };
    motion.addEventListener ? motion.addEventListener('change', onMotion) : motion.addListener(onMotion);
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120); });

    fit(); root.classList.add('gl'); play();
  }
}
