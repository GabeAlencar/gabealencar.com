// Renders the approved bg.js scene offline (headless-gl + node canvas) to a poster image,
// and exports the screen-space signal paths so the site can animate them on a light 2D canvas.
const path = require('path');
const R = process.env.NODE_MODULES ? process.env.NODE_MODULES.replace(/\/?$/, '/') : '';
const THREE = require(R + 'three');
const createGL = require(R + 'gl');
const { createCanvas } = require(R + '@napi-rs/canvas');
const fs = require('fs');
const [,, outBase, W0, H0, SS] = process.argv;
const OW = +W0, OH = +H0, ss = +SS || 1.5;
const W = Math.round(OW * ss), H = Math.round(OH * ss);
const gl = createGL(W, H, { antialias: true, preserveDrawingBuffer: true });
if (!gl) throw new Error('no gl');
const fakeCanvas0 = { width: W, height: H };
try { Object.defineProperty(gl, 'canvas', { value: fakeCanvas0, configurable: true }); } catch (e) { gl.canvas = fakeCanvas0; }
global.document = { createElement: () => createCanvas(4, 4) };
global.self = global; global.window = global;
const fakeCanvas = Object.assign(fakeCanvas0, { style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl });
function toData(c) {
  const ctx = c.getContext('2d'); const id = ctx.getImageData(0, 0, c.width, c.height);
  const src = id.data, w = c.width, h = c.height, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  t.generateMipmaps = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
  t.minFilter = t.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true; return t;
}
const T = Object.assign(Object.create(THREE), {
  CanvasTexture: function (c) { return toData(c); },
  WebGLRenderer: function (opts) { return new THREE.WebGLRenderer({ canvas: fakeCanvas, context: gl, antialias: true }); }
});
const src = fs.readFileSync(path.join(__dirname, 'scene3d.js'), 'utf8');
const a = src.indexOf('const T3 = THREE;'), b = src.indexOf('    // ---- camera:');
let body = src.slice(a, b).replace('const T3 = THREE;', 'const T3 = __T;');
body = body.replace("const motion = matchMedia('(prefers-reduced-motion: reduce)');", '').replace('const small = Math.min(screen.width, screen.height) < 700;', 'const small = false;');
body = body.replace('renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));', 'renderer.setPixelRatio(1);');
const fn = new Function('__T', 'canvas', body + '\n; return { renderer, scene, camera, field, sig };');
const { renderer, scene, camera, field, sig } = fn(T, fakeCanvas);
renderer.setSize(W, H, false);
camera.aspect = W / H; camera.updateProjectionMatrix();
const k = camera.aspect < 0.8 ? 1.2 : 1;
camera.position.set(0, 6.5 * k, 9 * k); camera.lookAt(0, 0, -5);
field.rotation.y = 0.18;
// hide the 3D signal points: the site animates them in 2D
field.children.forEach((c) => { if (c.isPoints) c.visible = false; });
scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
renderer.render(scene, camera);
const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
const big = createCanvas(W, H), bc = big.getContext('2d'), img = bc.createImageData(W, H);
for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
bc.putImageData(img, 0, 0);
const out = createCanvas(OW, OH), oc = out.getContext('2d'); oc.imageSmoothingQuality = 'high'; oc.drawImage(big, 0, 0, OW, OH);
fs.writeFileSync(outBase + '.webp', out.encodeSync('webp', 82));
fs.writeFileSync(outBase + '.png', out.encodeSync('png'));
// signal paths: corners as perspective-correct NDC (x*iw, y*iw, iw) with world length per segment
const v = new THREE.Vector3(), m = field.matrixWorld, view = camera.matrixWorldInverse;
const list = [];
sig.forEach((s) => {
  const c = [];
  for (const [x, z] of s.pts) {
    v.set(x, s.y, z).applyMatrix4(m).applyMatrix4(view); const depth = -v.z; if (depth < 0.8) return;
    v.applyMatrix4(camera.projectionMatrix);
    c.push([+(v.x).toFixed(4), +(v.y).toFixed(4), +(1 / depth).toFixed(5)]);
  }
  if (c.length !== s.pts.length) return;
  // keep only signals that come on screen somewhere
  if (!c.some(([x, y]) => Math.abs(x) < 1.1 && Math.abs(y) < 1.1)) return;
  list.push({ c, s: s.seg.map((l) => +l.toFixed(3)), l: +s.len.toFixed(3), v: +s.speed.toFixed(3), o: +s.off.toFixed(4) });
});
// world point size 0.42, height fraction per unit 1/depth: 0.42 * (H/2) / depth / H
fs.writeFileSync(outBase + '.json', JSON.stringify({ aspect: +(OW / OH).toFixed(5), size: 0.21 * 2 * Math.tan(0) + 0.21 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), sig: list }));
console.log('rendered', OW, OH, 'signals', list.length, 'of', sig.length);
