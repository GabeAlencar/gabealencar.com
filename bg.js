// Ambient background: a slowly drifting 3D field of circuit traces with signals
// running along them and a few wireframe dies floating above. Drawn with three.js r128.
// Low contrast on purpose, cyan on near-black; pauses when the tab is hidden; one still frame under reduced motion.
{
  const canvas = document.getElementById('bg');
  const root = document.documentElement;
  const off = () => root.classList.add('nogl');
  let gl = false;
  try { const c = document.createElement('canvas'); gl = !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { gl = false; }
  if (!window.THREE || !gl) off();
  else { try { init(); } catch (e) { console.warn(e); off(); } }

  function init() {
    const T3 = THREE;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const small = Math.min(screen.width, screen.height) < 700;

    const renderer = new T3.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
    const scene = new T3.Scene();
    const camera = new T3.PerspectiveCamera(50, 1, 0.1, 200);
    scene.fog = new T3.Fog(0xffffff, 20, 70);

    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (a) => a[Math.floor(rnd() * a.length)];

    // ---- traces: Manhattan routes with 45 degree corners on a large plane ----
    const SPAN = 70, NP = small ? 120 : 260;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const paths = [];
    for (let p = 0; p < NP; p++) {
      let x = Math.round((rnd() - 0.5) * SPAN), z = Math.round((rnd() - 0.5) * SPAN);
      let d = Math.floor(rnd() * 4);
      const pts = [[x, z]];
      const segs = 2 + Math.floor(rnd() * 4);
      for (let s = 0; s < segs; s++) {
        const L = 2 + Math.floor(rnd() * 7);
        x += dirs[d][0] * L; z += dirs[d][1] * L; pts.push([x, z]);
        if (s < segs - 1) { const turn = rnd() < 0.5 ? 1 : 3, nd = (d + turn) % 4; x += dirs[d][0] + dirs[nd][0]; z += dirs[d][1] + dirs[nd][1]; pts.push([x, z]); d = nd; }
      }
      paths.push(pts);
    }
    const lineArr = [], viaArr = [];
    paths.forEach((pts) => {
      for (let i = 1; i < pts.length; i++) lineArr.push(pts[i - 1][0], 0, pts[i - 1][1], pts[i][0], 0, pts[i][1]);
      [pts[0], pts[pts.length - 1]].forEach(([x, z]) => viaArr.push(x, 0, z));
    });
    const lineGeo = new T3.BufferGeometry(); lineGeo.setAttribute('position', new T3.Float32BufferAttribute(lineArr, 3));
    const lineMat = new T3.LineBasicMaterial({ transparent: true, opacity: 0.16 });
    const field = new T3.Group(); scene.add(field);
    field.add(new T3.LineSegments(lineGeo, lineMat));

    const sprite = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); return new T3.CanvasTexture(c); };
    const ringTex = sprite((g) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(32, 32, 20, 0, 7); g.stroke(); });
    const dotTex = sprite((g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const viaGeo = new T3.BufferGeometry(); viaGeo.setAttribute('position', new T3.Float32BufferAttribute(viaArr, 3));
    const viaMat = new T3.PointsMaterial({ map: ringTex, size: 0.45, transparent: true, opacity: 0.3, depthWrite: false });
    field.add(new T3.Points(viaGeo, viaMat));

    // ---- signals moving along the traces ----
    const sig = [];
    paths.forEach((pts, i) => {
      if (rnd() > (small ? 0.35 : 0.5)) return;
      const seg = []; let len = 0;
      for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); len += l; }
      sig.push({ pts, seg, len, off: rnd(), speed: 2 + rnd() * 3 });
    });
    const sigPos = new Float32Array(sig.length * 3);
    const sigGeo = new T3.BufferGeometry(); sigGeo.setAttribute('position', new T3.BufferAttribute(sigPos, 3));
    const sigMat = new T3.PointsMaterial({ map: dotTex, size: 0.7, transparent: true, opacity: 0.85, depthWrite: false });
    field.add(new T3.Points(sigGeo, sigMat));
    const moveSignals = (t) => {
      sig.forEach((s, i) => {
        let d = ((t * s.speed / s.len + s.off) % 1) * s.len, k = 0;
        while (k < s.seg.length - 1 && d > s.seg[k]) { d -= s.seg[k]; k++; }
        const a = s.pts[k], b = s.pts[k + 1], f = Math.min(1, d / s.seg[k]);
        sigPos[i * 3] = a[0] + (b[0] - a[0]) * f; sigPos[i * 3 + 1] = 0.02; sigPos[i * 3 + 2] = a[1] + (b[1] - a[1]) * f;
      });
      sigGeo.attributes.position.needsUpdate = true;
    };

    // ---- a few wireframe dies hovering above the traces ----
    const dieMat = new T3.LineBasicMaterial({ transparent: true, opacity: 0.32 });
    const dies = [];
    const NDIE = small ? 5 : 9;
    for (let i = 0; i < NDIE; i++) {
      const s = 1.2 + rnd() * 2.2;
      const g = new T3.Group();
      const body = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(s, s * 0.18, s)), dieMat);
      const core = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(s * 0.55, s * 0.08, s * 0.55)), dieMat);
      core.position.y = s * 0.13;
      g.add(body, core);
      // pins along two edges
      const pins = [];
      for (let k = 0; k < 6; k++) { const o = -s / 2 + (k + 0.5) * s / 6; pins.push(o, -s * 0.09, s / 2, o, -s * 0.09, s / 2 + s * 0.12, o, -s * 0.09, -s / 2, o, -s * 0.09, -s / 2 - s * 0.12); }
      const pg = new T3.BufferGeometry(); pg.setAttribute('position', new T3.Float32BufferAttribute(pins, 3));
      g.add(new T3.LineSegments(pg, dieMat));
      g.position.set((rnd() - 0.5) * 40, 2 + rnd() * 5, (rnd() - 0.5) * 40);
      g.rotation.y = rnd() * Math.PI;
      dies.push({ g, spin: (rnd() - 0.5) * 0.12, bob: rnd() * 6, y: g.position.y });
      scene.add(g);
    }

    // ---- oscilloscope colours: cyan traces on the page's near-black ----
    const applyTheme = () => {
      let bg;
      try { bg = new T3.Color(getComputedStyle(document.body).backgroundColor); } catch (e) { bg = new T3.Color('#05080a'); }
      renderer.setClearColor(bg, 1);
      scene.fog.color.copy(bg);
      lineMat.color.set('#3fe3ee'); lineMat.opacity = small ? 0.18 : 0.2;
      viaMat.color.set('#3fe3ee'); viaMat.opacity = 0.32;
      sigMat.color.set('#7ff3f9'); sigMat.opacity = 1; sigMat.blending = T3.AdditiveBlending;
      dieMat.color.set('#f2cf5b'); dieMat.opacity = 0.3;
      draw(now());
    };

    // ---- camera drift, scroll parallax and a little pointer parallax ----
    let px = 0, py = 0, sx = 0, sy = 0, scrollY = window.scrollY;
    addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });
    addEventListener('scroll', () => { scrollY = window.scrollY; if (motion.matches) draw(now()); }, { passive: true });
    const now = () => performance.now() / 1000;
    const start = now();

    function draw(t) {
      const still = motion.matches;
      const tt = still ? 0 : t - start;
      sx += (px - sx) * 0.04; sy += (py - sy) * 0.04;
      const sc = Math.min(scrollY * 0.004, 24);
      const k = camera.aspect < 0.8 ? 1.25 : 1;
      camera.position.set(Math.sin(tt * 0.035) * 8 + sx * 2.5, (15 - sy * 1.5) * k, (16 + Math.cos(tt * 0.03) * 4) * k - sc);
      camera.lookAt(Math.sin(tt * 0.035) * 8 + sx * 1.5, 0, -6 - sc);
      field.rotation.y = tt * 0.004;
      dies.forEach((d) => { d.g.rotation.y += still ? 0 : d.spin * 0.016; d.g.position.y = d.y + (still ? 0 : Math.sin(tt * 0.4 + d.bob) * 0.4); });
      moveSignals(still ? 0.5 : tt);
      renderer.render(scene, camera);
    }

    // Some embedded viewers size the frame to the whole page; then a fixed canvas would be
    // thousands of pixels tall. In that case draw one screen's worth at the top instead.
    const fit = () => {
      const w = innerWidth, sh = screen.height || 900;
      const tall = innerHeight > sh * 1.3;
      const h = tall ? Math.min(innerHeight, Math.round(sh * 1.1)) : innerHeight;
      root.classList.toggle('tallframe', tall);
      canvas.style.height = tall ? h + 'px' : '';
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(now());
    };
    addEventListener('resize', fit);

    let running = false, raf = 0, last = 0;
    const minGap = small ? 1 / 30 : 1 / 60; // cap the frame rate on phones to save battery
    const loop = () => { if (!running) return; const t = now(); if (t - last >= minGap - 0.002) { last = t; draw(t); } raf = requestAnimationFrame(loop); };
    const play = () => { if (running || motion.matches || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
    const onMotion = () => { motion.matches ? (stop(), draw(now())) : play(); };
    motion.addEventListener ? motion.addEventListener('change', onMotion) : motion.addListener(onMotion);


    fit(); applyTheme(); root.classList.add('gl'); play();
  }
}
