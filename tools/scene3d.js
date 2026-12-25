// Ambient background: a close-up of a silicon die. Two layers of metal interconnect run across a
// detailed floor plan, joined by vias, with signals moving along the wires. Drawn with three.js r128.
// Physically based metal with a soft studio reflection, light shadows on larger screens, a faint
// blue sheen on the silicon. Blue, white and black only. Pauses when the tab is hidden; one still frame under reduced motion.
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
    const BG = new T3.Color('#05070a');

    const renderer = new T3.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: small ? 'low-power' : 'default' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
    renderer.outputEncoding = T3.sRGBEncoding;
    renderer.toneMapping = T3.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setClearColor(BG, 1);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;

    const scene = new T3.Scene();
    scene.fog = new T3.Fog(BG, 10, 40);
    const camera = new T3.PerspectiveCamera(42, 1, 0.1, 120);

    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ---- soft studio reflection for the metal (generated, no image files) ----
    {
      const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
      const e = ec.getContext('2d');
      const sky = e.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, '#0b1424'); sky.addColorStop(0.45, '#070b14'); sky.addColorStop(0.55, '#020405'); sky.addColorStop(1, '#000000');
      e.fillStyle = sky; e.fillRect(0, 0, 512, 256);
      const soft = (x, y, r, col) => { const g = e.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = g; e.fillRect(0, 0, 512, 256); };
      soft(140, 60, 90, 'rgba(225,235,255,.95)');  // large white softbox
      soft(380, 80, 70, 'rgba(235,242,255,.5)');   // white fill
      soft(260, 30, 160, 'rgba(60,120,255,.3)');   // blue bounce
      const eq = new T3.CanvasTexture(ec); eq.mapping = T3.EquirectangularReflectionMapping; eq.encoding = T3.sRGBEncoding;
      const pm = new T3.PMREMGenerator(renderer);
      scene.environment = pm.fromEquirectangular(eq).texture;
      eq.dispose(); pm.dispose();
    }

    // ---- the silicon: a detailed floor plan with a faint thin-film colour shift ----
    const SPAN = 64;
    const FW = small ? 1536 : 2048, u = FW / 200;
    const fp = document.createElement('canvas'); fp.width = fp.height = FW;
    const g = fp.getContext('2d');
    g.fillStyle = '#0a0c11'; g.fillRect(0, 0, FW, FW);
    let s2 = 11; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    // standard-cell rows: thousands of tiny cells of slightly different shades
    for (let y = 0; y < 200; y += 0.6) {
      let x = 0;
      while (x < 200) { const w = 0.2 + r2() * 1.1, l = 12 + Math.floor(r2() * 12); g.fillStyle = `rgb(${l},${l + 2},${l + 7})`; g.fillRect(x * u, y * u, w * u - 1, 0.5 * u); x += w; }
    }
    // contacts: a sprinkle of tiny bright squares where the wires land
    for (let i = 0; i < (small ? 14000 : 22000); i++) { const l = 60 + Math.floor(r2() * 70); g.fillStyle = `rgba(${l},${l + 10},${l + 30},.55)`; g.fillRect(r2() * FW, r2() * FW, 0.18 * u, 0.18 * u); }
    const pal = [['#1b2c4f', '#0c1526'], ['#24365a', '#10192c'], ['#2c4a80', '#132240'], ['#1a1d24', '#0c0e12'], ['#2a2f3a', '#12151b']];
    const blk = (x, y, w, h, c, rows, cols) => {
      const gr = g.createLinearGradient(x * u, y * u, (x + w) * u, (y + h) * u); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      g.fillStyle = gr; g.fillRect(x * u, y * u, w * u, h * u);
      g.lineWidth = Math.max(1, u * 0.1); g.strokeStyle = 'rgba(255,255,255,.07)';
      if (rows) for (let k = y + rows; k < y + h; k += rows) { g.beginPath(); g.moveTo(x * u, k * u); g.lineTo((x + w) * u, k * u); g.stroke(); }
      if (cols) for (let k = x + cols; k < x + w; k += cols) { g.beginPath(); g.moveTo(k * u, y * u); g.lineTo(k * u, (y + h) * u); g.stroke(); }
      g.strokeStyle = 'rgba(200,220,255,.18)'; g.strokeRect(x * u, y * u, w * u, h * u);
    };
    // macro blocks of uneven sizes: SRAM banks, core tiles, a GPU-like array, analog
    const place = (x0, y0, w0, h0, depth) => {
      if (depth > 3 || (depth > 1 && r2() < 0.3)) {
        const c = pal[Math.floor(r2() * pal.length)], m = 0.8, k = r2();
        const x = x0 + m, y = y0 + m, w = w0 - 2 * m, h = h0 - 2 * m;
        if (k < 0.3) blk(x, y, w, h, c, 0.55 + r2() * 0.6, 0);
        else if (k < 0.55) { const n = 2 + Math.floor(r2() * 5); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) blk(x + i * w / n + 0.3, y + j * h / n + 0.3, w / n - 0.6, h / n - 0.6, c, 0, 0); }
        else if (k < 0.75) blk(x, y, w, h, c, 0, 0.5 + r2() * 0.8);
        else if (k < 0.9) { blk(x, y, w, h * 0.45, c, 0, 1.1); blk(x, y + h * 0.5, w, h * 0.5, pal[(Math.floor(k * 10)) % pal.length], 0.7, 0); }
        return; // else leave standard cells showing
      }
      if (w0 > h0) { const s = 0.35 + r2() * 0.3; place(x0, y0, w0 * s, h0, depth + 1); place(x0 + w0 * s, y0, w0 * (1 - s), h0, depth + 1); }
      else { const s = 0.35 + r2() * 0.3; place(x0, y0, w0, h0 * s, depth + 1); place(x0, y0 + h0 * s, w0, h0 * (1 - s), depth + 1); }
    };
    place(0, 0, 100, 100, 0); place(100, 0, 100, 100, 0); place(0, 100, 100, 100, 0); place(100, 100, 100, 100, 0);
    // thin-film interference: soft, low-alpha hue washes
    g.globalCompositeOperation = 'soft-light';
    for (let i = 0; i < 14; i++) {
      const x = r2() * FW, y = r2() * FW, r = FW * (0.15 + r2() * 0.3), col = i % 2 ? 'rgba(80,140,255,.28)' : 'rgba(230,238,255,.16)';
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, FW, FW);
    }
    g.globalCompositeOperation = 'source-over';
    const dieTex = new T3.CanvasTexture(fp);
    dieTex.wrapS = dieTex.wrapT = T3.RepeatWrapping; dieTex.repeat.set(small ? 2 : 3, small ? 2 : 3); dieTex.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    dieTex.encoding = T3.sRGBEncoding;
    const silMat = new T3.MeshStandardMaterial({ map: dieTex, color: 0xc4cad4, metalness: 0.55, roughness: 0.38, envMapIntensity: 0.6 });
    const field = new T3.Group(); scene.add(field);
    const silicon = new T3.Mesh(new T3.PlaneGeometry(SPAN * 1.5, SPAN * 1.5), silMat);
    silicon.rotation.x = -Math.PI / 2; silicon.receiveShadow = true; field.add(silicon);

    // ---- two layers of metal interconnect, routed Manhattan style ----
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const route = (n, step, horizFirst) => {
      const out = [];
      for (let p = 0; p < n; p++) {
        let x = Math.round((rnd() - 0.5) * SPAN / step) * step, z = Math.round((rnd() - 0.5) * SPAN / step) * step;
        let d = horizFirst ? (rnd() < 0.5 ? 0 : 2) : (rnd() < 0.5 ? 1 : 3);
        const pts = [[x, z]], segs = 2 + Math.floor(rnd() * 4);
        for (let s = 0; s < segs; s++) { const L = (2 + Math.floor(rnd() * 8)) * step; x += dirs[d][0] * L; z += dirs[d][1] * L; pts.push([x, z]); d = (d + (rnd() < 0.5 ? 1 : 3)) % 4; }
        out.push(pts);
        // about a third of routes travel as a bus: parallel copies offset diagonally keep their spacing through each turn
        if (rnd() < 0.35) { const n = 2 + Math.floor(rnd() * 5), pitch = step * 0.5;
          for (let b = 1; b < n; b++) out.push(pts.map(([px2, pz]) => [px2 + b * pitch, pz + b * pitch])); }
      }
      return out;
    };
    const layers = [
      { paths: route(small ? 240 : 460, 0.25, true), y: 0.03, w: 0.036, h: 0.025, color: 0x9aa4b4, rough: 0.4 },  // local layer, finest pitch
      { paths: route(small ? 170 : 300, 0.5, false), y: 0.12, w: 0.07, h: 0.045, color: 0xc4ccd8, rough: 0.28 },  // intermediate layer
      { paths: route(small ? 70 : 110, 1.0, true), y: 0.36, w: 0.16, h: 0.07, color: 0xe8eef6, rough: 0.18 }     // top layer
    ];
    const box = new T3.BoxGeometry(1, 1, 1);
    const tmp = new T3.Object3D();
    const vias = [];
    layers.forEach((L) => {
      let n = 0; L.paths.forEach((p) => (n += p.length - 1));
      const mat = new T3.MeshStandardMaterial({ color: L.color, metalness: 1, roughness: L.rough, envMapIntensity: 1.2 });
      const mesh = new T3.InstancedMesh(box, mat, n);
      let i = 0;
      L.paths.forEach((pts) => {
        for (let k = 1; k < pts.length; k++) {
          const [ax, az] = pts[k - 1], [bx, bz] = pts[k];
          const len = Math.hypot(bx - ax, bz - az) + L.w;
          tmp.position.set((ax + bx) / 2, L.y, (az + bz) / 2);
          tmp.rotation.set(0, ax === bx ? Math.PI / 2 : 0, 0);
          tmp.scale.set(len, L.h, L.w); tmp.updateMatrix(); mesh.setMatrixAt(i++, tmp.matrix);
        }
        if (L.y > 0.1) { const lo = L.y > 0.3 ? 0.12 : 0.03; vias.push([pts[0][0], pts[0][1], lo, L.y], [pts[pts.length - 1][0], pts[pts.length - 1][1], lo, L.y]); }
      });
      mesh.castShadow = true; mesh.receiveShadow = true;
      field.add(mesh);
      L.mesh = mesh;
    });
    // vias: short tungsten-grey pillars from the lower layer up to the upper layer
    {
      const vgeo = new T3.CylinderGeometry(0.05, 0.05, 1, 10);
      const vmat = new T3.MeshStandardMaterial({ color: 0xaab3c2, metalness: 1, roughness: 0.35 });
      const vm = new T3.InstancedMesh(vgeo, vmat, vias.length);
      vias.forEach(([x, z, y0, y1], i) => { tmp.position.set(x, (y0 + y1) / 2, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, y1 - y0, 1); tmp.updateMatrix(); vm.setMatrixAt(i, tmp.matrix); });
      vm.castShadow = true; field.add(vm);
    }

    // ---- signals: small glowing pulses travelling along the wires ----
    const sprite = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); return new T3.CanvasTexture(c); };
    const dotTex = sprite((q) => { const r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); });
    const sig = [];
    layers.forEach((L, li) => L.paths.forEach((pts) => {
      if (li === 0 || rnd() > (small ? 0.3 : 0.45)) return;
      const seg = []; let len = 0;
      for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); len += l; }
      sig.push({ pts, seg, len, y: L.y + L.h / 2 + 0.03, off: rnd(), speed: (1.5 + li) + rnd() * 3 });
    }));
    const sigPos = new Float32Array(sig.length * 3);
    const sigGeo = new T3.BufferGeometry(); sigGeo.setAttribute('position', new T3.BufferAttribute(sigPos, 3));
    const sigMat = new T3.PointsMaterial({ map: dotTex, color: 0x9cc4ff, size: 0.42, transparent: true, opacity: 0.95, blending: T3.AdditiveBlending, depthWrite: false });
    field.add(new T3.Points(sigGeo, sigMat));
    const moveSignals = (t) => {
      sig.forEach((s, i) => {
        let d = ((t * s.speed / s.len + s.off) % 1) * s.len, k = 0;
        while (k < s.seg.length - 1 && d > s.seg[k]) { d -= s.seg[k]; k++; }
        const a = s.pts[k], b = s.pts[k + 1], f = Math.min(1, d / s.seg[k]);
        sigPos[i * 3] = a[0] + (b[0] - a[0]) * f; sigPos[i * 3 + 1] = s.y; sigPos[i * 3 + 2] = a[1] + (b[1] - a[1]) * f;
      });
      sigGeo.attributes.position.needsUpdate = true;
    };

    // ---- light: one soft key with shadows, a cool rim and a dim fill ----
    scene.add(new T3.HemisphereLight(0xc4d6ff, 0x020304, 0.25));
    const key = new T3.DirectionalLight(0xffffff, 1.3);
    key.position.set(-10, 16, 8); key.target.position.set(0, 0, -4);
    { key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.radius = 3; key.shadow.bias = -0.0004;
      const sc = key.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 50; }
    scene.add(key, key.target);
    const rim = new T3.DirectionalLight(0x4a8dff, 0.9); rim.position.set(12, 5, -14); scene.add(rim);

    // ---- camera: low and close, slow drift, scroll and pointer parallax ----
    let px = 0, py = 0, sx = 0, sy = 0, scrollY = window.scrollY;
    addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });
    addEventListener('scroll', () => { scrollY = window.scrollY; if (motion.matches) draw(now()); }, { passive: true });
    const now = () => performance.now() / 1000;
    const start = now();

    function draw(t) {
      const still = motion.matches;
      const tt = still ? 0 : t - start;
      sx += (px - sx) * 0.04; sy += (py - sy) * 0.04;
      const sc = Math.min(scrollY * 0.003, 16);
      const k = camera.aspect < 0.8 ? 1.2 : 1;
      const cx = Math.sin(tt * 0.03) * 6 + sx * 1.5;
      camera.position.set(cx, (6.5 - sy * 0.8) * k, (7 + Math.cos(tt * 0.025) * 2) * k - sc);
      camera.lookAt(cx + sx * 0.8, 0, -5 - sc);
      field.rotation.y = 0.18 + tt * 0.003;
      moveSignals(still ? 0.5 : tt);
      renderer.render(scene, camera);
    }

    // Some embedded viewers size the frame to the whole page; then draw one screen's worth at the top.
    const fit = () => {
      const w = innerWidth, shh = screen.height || 900;
      const tall = innerHeight > shh * 1.3;
      const h = tall ? Math.min(innerHeight, Math.round(shh * 1.1)) : innerHeight;
      root.classList.toggle('tallframe', tall);
      canvas.style.height = tall ? h + 'px' : '';
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(now());
    };
    addEventListener('resize', fit);

    let running = false, raf = 0, last = 0;
    const minGap = small ? 1 / 30 : 1 / 60;
    const loop = () => { if (!running) return; const t = now(); if (t - last >= minGap - 0.002) { last = t; draw(t); } raf = requestAnimationFrame(loop); };
    const play = () => { if (running || motion.matches || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
    const onMotion = () => { motion.matches ? (stop(), draw(now())) : play(); };
    motion.addEventListener ? motion.addEventListener('change', onMotion) : motion.addListener(onMotion);

    fit(); root.classList.add('gl'); play();
  }
}
