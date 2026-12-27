// The 3D stage: a portrait that breaks into particles, and the shapes those particles build.
import {
  BufferAttribute, BufferGeometry, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, Texture, Vector2, Vector4, WebGLRenderer,
} from 'three';

const COLORS = { ink: '#08090d', cobalt: '#2b3cff', hot: '#ff5a2e', paper: '#eeefe9' };
const rand = Math.random;
const range = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const smooth = (a, b, v) => { const t = range(a, b, v); return t * t * (3 - 2 * t); };

/* ---------- Shapes. Each returns one point [x, y, z]. ---------- */
function database() {
  const y = (Math.floor(rand() * 3) - 1) * 1.12;
  const h = 0.4;
  const a = rand() * Math.PI * 2;
  const k = rand();
  if (k < 0.42) return [Math.cos(a) * 1.6, y + (rand() < 0.5 ? h : -h), Math.sin(a) * 1.6];
  if (k < 0.72) return [Math.cos(a) * 1.6, y + (rand() * 2 - 1) * h, Math.sin(a) * 1.6];
  if (k < 0.8) { const b = a * 0.05 + 0.9; return [Math.cos(b) * 1.66, y + (rand() - 0.5) * 0.12, Math.sin(b) * 1.66]; }
  const r = Math.sqrt(rand()) * 1.6;
  return [Math.cos(a) * r, y + (rand() < 0.75 ? h : -h), Math.sin(a) * r];
}
function padlock() {
  const W = 1.35, H = 1.05, D = 0.45, cy = -0.7;
  if (rand() < 0.3) { // shackle
    const t = rand() * 2.1 - 0.05, a = rand() * Math.PI * 2, r = 0.19, R = 0.82;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    if (t < 1.5) { const b = (t / 1.5) * Math.PI; return [Math.cos(b) * (R + cx), 1 + Math.sin(b) * (R + cx), cz]; }
    return [(rand() < 0.5 ? -R : R) + cx, 0.3 + rand() * 0.7, cz];
  }
  for (;;) {
    const u = rand() * 2 - 1, v = rand() * 2 - 1, k = rand();
    let p;
    if (k < 0.3) { // bright edges
      const s = rand() < 0.5 ? 1 : -1, z = rand() < 0.5 ? D : -D;
      p = rand() < 0.55 ? [u * W, s * H, z] : [s * W, v * H, z];
    } else if (k < 0.8) p = [u * W, v * H, rand() < 0.7 ? D : -D];
    else if (k < 0.9) p = [rand() < 0.5 ? W : -W, v * H, u * D];
    else p = [u * W, rand() < 0.5 ? H : -H, v * D];
    // rounded corners
    const ax = Math.max(0, Math.abs(p[0]) - (W - 0.25)), ay = Math.max(0, Math.abs(p[1]) - (H - 0.25));
    if (Math.hypot(ax, ay) > 0.26) continue;
    // keyhole
    if (p[2] > D * 0.9) {
      const d = Math.hypot(p[0], p[1] - 0.18);
      if (d < 0.28 || (Math.abs(p[0]) < 0.11 && p[1] < 0.1 && p[1] > -0.55)) {
        if (rand() < 0.6) continue;
        p[2] = D - 0.35;
      }
    }
    return [p[0], p[1] + cy, p[2]];
  }
}
function outline(x, y, w, h, z) {
  const t = rand() * (w + h) * 2;
  if (t < w) return [x + t, y, z];
  if (t < w * 2) return [x + t - w, y - h, z];
  if (t < w * 2 + h) return [x, y - (t - w * 2), z];
  return [x + w, y - (t - w * 2 - h), z];
}
const block = (x, y, w, h, z) => [x + rand() * w, y - rand() * h, z];
function browser() {
  const k = rand();
  const jz = (rand() - 0.5) * 0.02;
  if (k < 0.2) return outline(-2.2, 1.45, 4.4, 2.9, jz);
  if (k < 0.25) return [-2.2 + rand() * 4.4, 1.05, jz];
  if (k < 0.29) { const a = rand() * 6.283, r = Math.sqrt(rand()) * 0.075; return [-1.95 + Math.floor(rand() * 3) * 0.24 + Math.cos(a) * r, 1.25 + Math.sin(a) * r, jz]; }
  if (k < 0.33) return outline(-1.1, 1.34, 2.4, 0.18, jz);
  if (k < 0.43) return block(-1.98, 0.8 - Math.floor(rand() * 6) * 0.33, 0.62, 0.09, jz);          // menu
  if (k < 0.55) return block(-1.05, 0.82, 1.7, 0.3, 0.14);                                          // heading
  if (k < 0.65) return block(-1.05, 0.34 - Math.floor(rand() * 3) * 0.19, 1.5 + Math.floor(rand() * 2) * 0.35, 0.06, 0.1);
  if (k < 0.85) { const i = Math.floor(rand() * 7); return block(-1.05 + i * 0.27, -1.2 + [0.4, 0.62, 0.5, 0.85, 0.7, 1.0, 0.92][i], 0.17, [0.4, 0.62, 0.5, 0.85, 0.7, 1.0, 0.92][i], 0.18); }
  if (k < 0.91) return outline(1.15, 0.35, 1.5, 1.35, 0.75);                                        // floating card
  const a = rand() * 6.283 * 0.72 + 1.2, r = 0.36 + rand() * 0.1;
  return [1.9 + Math.cos(a) * r, -0.32 + Math.sin(a) * r, 0.75];
}
function orbit() {
  const a = rand() * Math.PI * 2;
  const r = rand() < 0.75 ? 4.6 + (rand() + rand() - 1) * 1.1 : 3.6 + rand() * 4.5;
  return [Math.cos(a) * r, (rand() + rand() + rand() - 1.5) * 0.55, Math.sin(a) * r];
}
function fill(n, make) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) out.set(make(), i * 3);
  return out;
}

/* ---------- Portrait: points taken from the photo, denser where there is detail. ---------- */
function samplePortrait(image, n) {
  const w = 260, h = Math.round((w * image.naturalHeight) / image.naturalWidth);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const L = (x, y) => { const i = (y * w + x) * 4; return (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; };
  for (let i = 0, guard = 0; i < n && guard < n * 60; guard++) {
    const x = 1 + Math.floor(rand() * (w - 2)), y = 1 + Math.floor(rand() * (h - 2)), k = (y * w + x) * 4;
    if (d[k + 3] < 200) continue;
    const l = L(x, y), edge = Math.abs(l - L(x + 1, y)) + Math.abs(l - L(x, y + 1));
    if (rand() > 0.22 + l * 0.6 + edge * 3) continue;
    pos.set([(x + rand()) / w - 0.5, 1 - (y + rand()) / h, (rand() - 0.5) * 0.02], i * 3);
    const lift = l < 0.25 ? 0.13 : 0;
    col.set([d[k] / 255 + lift * 0.8, d[k + 1] / 255 + lift * 0.9, d[k + 2] / 255 + lift * 1.8], i * 3);
    i++;
  }
  return { pos, col, aspect: w / h };
}

const pointsVertex = /* glsl */`
attribute vec3 aRing, aDb, aLock, aWin, aCol; attribute vec4 aRnd;
uniform float uA, uB, uT, uTime, uSize, uAlpha, uSpread;
uniform vec4 uPlace[5]; uniform vec2 uSpin[5];
uniform vec3 uA1, uA2, uB1, uB2;
varying vec3 vCol; varying float vAlpha;
vec3 turn(vec3 p, vec2 s) {
  float c = cos(s.x), n = sin(s.x); p.xz = mat2(c, -n, n, c) * p.xz;
  c = cos(s.y); n = sin(s.y); p.yz = mat2(c, n, -n, c) * p.yz; return p;
}
vec3 shape(float k) {
  if (k < .5) return position * uPlace[0].w + uPlace[0].xyz;
  if (k < 1.5) return turn(aRing, uSpin[1] + vec2(aRnd.z * .4, 0.)) * uPlace[1].w + uPlace[1].xyz;
  if (k < 2.5) return turn(aDb, uSpin[2]) * uPlace[2].w + uPlace[2].xyz;
  if (k < 3.5) return turn(aLock, uSpin[3]) * uPlace[3].w + uPlace[3].xyz;
  return turn(aWin, uSpin[4]) * uPlace[4].w + uPlace[4].xyz;
}
void main() {
  float t = clamp(uT * 1.55 - aRnd.x * .55, 0., 1.);
  t = t * t * t * (t * (t * 6. - 15.) + 10.);
  vec3 a = shape(uA), b = shape(uB), p = mix(a, b, t);
  float fly = sin(t * 3.14159);
  vec3 q = p * .9 + aRnd.yzw * 2.;
  vec3 swirl = vec3(sin(q.y * 1.7 + uTime * .6) + cos(q.z * 1.3), sin(q.z * 1.5 + uTime * .5) + cos(q.x * 1.9), sin(q.x * 1.4 - uTime * .4) + cos(q.y * 1.1));
  p += swirl * fly * uSpread * (.35 + aRnd.w);
  p += swirl * .008;
  vec3 ca = uA < .5 ? aCol : mix(uA1, uA2, step(.72, aRnd.y));
  vec3 cb = uB < .5 ? aCol : mix(uB1, uB2, step(.72, aRnd.y));
  vCol = mix(ca, cb, smoothstep(.15, .85, t));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float face = max(uA < .5 ? 1. - t : 0., uB < .5 ? t : 0.);
  gl_PointSize = uSize * mix(.55 + aRnd.z * aRnd.z * 1.5, 1.05, face) / -mv.z;
  vAlpha = uAlpha * mix(.55 + .45 * aRnd.w, 1., face);
  gl_Position = projectionMatrix * mv;
}`;
const pointsFragment = /* glsl */`
varying vec3 vCol; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .32, d) * vAlpha;
  if (a < .01) discard;
  gl_FragColor = vec4(vCol, a);
}`;
const photoFragment = /* glsl */`
uniform sampler2D map; uniform float uGone, uTime, uFoot; uniform vec2 uPointer;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec4 c = texture2D(map, vUv);
  // shoulders melt into the dark instead of ending at the edge of the photo
  float side = smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x);
  float a = c.a * mix(side, 1., smoothstep(.3, .42, vUv.y));
  a *= smoothstep(0., .001 + uFoot, vUv.y);
  // coloured light from both sides of the stage
  float l = 1. - texture2D(map, vUv + vec2(-.03, .012), 4.5).a;
  float r = 1. - texture2D(map, vUv + vec2(.03, .012), 4.5).a;
  float body = smoothstep(.0, .3, vUv.y);
  vec3 col = c.rgb;
  float room = 1. - smoothstep(.08, .62, dot(c.rgb, vec3(.3, .59, .11))) * .82; // skin keeps its own colour
  col += vec3(.17, .24, 1.) * l * (.75 + uPointer.x * -.35) * body * room;
  col += vec3(1., .33, .14) * r * (.6 + uPointer.x * .35) * body * room;
  // dissolve
  float n = noise(vUv * vec2(60., 66.)) * .4 + noise(vUv * vec2(190., 208.)) * .6;
  n = n * .16 + (1. - vUv.y) * .84; // sweeps down from the hair in fine grains
  float cut = uGone * 1.12 - .06;
  float keep = smoothstep(cut - .03, cut + .03, n);
  float ember = (1. - smoothstep(cut, cut + .05, n)) * step(.001, uGone);
  col = mix(col, vec3(.55, .62, 1.), ember * .85);
  gl_FragColor = vec4(col, a * keep);
  if (gl_FragColor.a < .004) discard;
}`;

export function createStage(canvas, image, progress) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  const small = innerWidth < 760;
  const ratio = Math.min(devicePixelRatio, small ? 2 : 1.6);
  renderer.setPixelRatio(ratio);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 12;

  /* Photo */
  const map = new Texture(image);
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const photoU = { map: { value: map }, uGone: { value: 1 }, uFoot: { value: 0 }, uTime: { value: 0 }, uPointer: { value: new Vector2() } };
  const photo = new Mesh(
    new PlaneGeometry(1, 1).translate(0, 0.5, 0),
    new ShaderMaterial({ uniforms: photoU, transparent: true, depthTest: false, depthWrite: false, fragmentShader: photoFragment,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' }),
  );
  photo.renderOrder = 1;

  /* Particles */
  const n = small ? 26000 : 64000;
  const face = samplePortrait(image, n);
  const geo = new BufferGeometry();
  const rnd = new Float32Array(n * 4).map(rand);
  for (const [name, data, size] of [['position', face.pos, 3], ['aCol', face.col, 3], ['aRing', fill(n, orbit), 3], ['aDb', fill(n, database), 3],
    ['aLock', fill(n, padlock), 3], ['aWin', fill(n, browser), 3], ['aRnd', rnd, 4]]) geo.setAttribute(name, new BufferAttribute(data, size));
  const color = (v) => ({ value: new Color().setStyle(v, '') });
  const U = {
    uA: { value: 1 }, uB: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uAlpha: { value: 0 }, uSpread: { value: 0.4 },
    uPlace: { value: Array.from({ length: 5 }, () => new Vector4(0, 0, 0, 1)) },
    uSpin: { value: Array.from({ length: 5 }, () => new Vector2()) },
    uA1: color('#fff'), uA2: color('#fff'), uB1: color('#fff'), uB2: color('#fff'),
  };
  const dots = new Points(geo, new ShaderMaterial({ uniforms: U, vertexShader: pointsVertex, fragmentShader: pointsFragment, transparent: true, depthTest: false, depthWrite: false }));
  dots.frustumCulled = false;
  scene.add(dots, photo);
  const uSpinFlat = U.uSpin.value;

  const palette = [['#ffffff', '#ffffff'], ['#dfe3ff', '#5b69ff'], ['#ffffff', '#aeb7ff'], [COLORS.ink, '#7a1d06'], [COLORS.ink, COLORS.cobalt]].map((p) => p.map((c) => new Color().setStyle(c, '')));

  /* Layout */
  const box = { w: 1, h: 1, W: 1, H: 1, tall: false, face: 1 };
  const size = () => {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    box.H = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    box.W = box.H * camera.aspect;
    box.w = w; box.h = h;
    box.tall = w / h < 0.95;
    photoU.uFoot.value = box.tall ? 0.22 : 0;
    box.face = Math.min(box.H * (box.tall ? 0.62 : 0.88), (box.W * (box.tall ? 1.32 : 0.62)) / face.aspect);
    U.uSize.value = h * ratio * (box.tall ? 0.021 : 0.026);
  };
  size();
  addEventListener('resize', size);

  /* The backdrop: colours that open as circles from behind the shape */
  const wipes = ['cobalt', 'hot', 'paper'].map((c) => document.querySelector(`#bg .${c}`));
  const drawn = ['', '', ''];
  const wipe = (i, r) => {
    const at = box.tall ? '50% 30%' : '74% 50%';
    const css = r <= 0 ? 'circle(0px at 50% 50%)' : r >= 1 ? 'none' : `circle(${(r * r * Math.hypot(box.w, box.h)).toFixed(1)}px at ${at})`;
    if (css !== drawn[i]) { drawn[i] = css; wipes[i].style.clipPath = css; wipes[i].style.visibility = r <= 0 ? 'hidden' : 'visible'; }
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  const s = { ...progress };
  let intro = scrollY > innerHeight * 0.5 ? 1 : 0;
  let last = 0;
  let frame = 0;
  let clock = 0;
  const visible = () => (progress.contact > 0 || progress.cover < 1) && !document.hidden;

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!visible()) return;
    clock += dt;
    const k = 1 - Math.exp(-dt * 9);
    for (const key in progress) s[key] += (progress[key] - s[key]) * k;
    pointer.x += (pointer.tx - pointer.x) * dt * 4;
    pointer.y += (pointer.ty - pointer.y) * dt * 4;
    intro = Math.min(1, intro + dt / (progress.hero > 0.02 ? 0.5 : 2.3));

    /* Which two shapes are we between, and how far along? */
    let a, b, t, gone, push = 0;
    if (progress.contact > 0) {
      a = 1; b = 0; t = range(0.1, 0.92, s.contact); gone = 1 - smooth(0.72, 1, s.contact);
      wipe(0, 0); wipe(1, 0); wipe(2, 0);
    } else {
      if (intro < 1) { a = 1; b = 0; t = range(0, 0.8, intro); gone = 1 - smooth(0.62, 1, intro); }
      else if (progress.arrive <= 0 && s.arrive < 0.002) { a = 0; b = 1; t = range(0.16, 1, s.hero); gone = smooth(0.04, 0.34, s.hero); push = s.hero; }
      else if (s.arrive < 0.998) { a = 1; b = 2; t = s.arrive; gone = 1; }
      else if (s.chapters < 0.5) { a = 2; b = 3; t = range(0.24, 0.42, s.chapters); gone = 1; }
      else { a = 3; b = 4; t = range(0.6, 0.78, s.chapters); gone = 1; }
      wipe(0, range(0.25, 1, s.arrive));
      wipe(1, range(0.26, 0.44, s.chapters));
      wipe(2, range(0.62, 0.8, s.chapters));
    }

    U.uA.value = a; U.uB.value = b; U.uT.value = t;
    U.uTime.value = photoU.uTime.value = clock;
    U.uSpread.value = b === 0 || a === 0 ? 0.55 : 0.32;
    U.uAlpha.value = smooth(0, 0.12, gone) * (a <= 1 && b <= 1 ? 1 - 0.35 * (a === 0 ? t : 1 - t) : 1);
    U.uA1.value = palette[a][0]; U.uA2.value = palette[a][1]; U.uB1.value = palette[b][0]; U.uB2.value = palette[b][1];
    dots.visible = U.uAlpha.value > 0.005;

    const P = U.uPlace.value;
    const zoom = 1 + smooth(0, 0.6, push) * 0.22;
    P[0].set(0, -box.H / 2 + (box.tall ? box.H * 0.135 : 0) - (zoom - 1) * box.face * 0.45, 0, box.face * zoom);
    const x = box.tall ? 0 : box.W * 0.235, y = box.tall ? box.H * 0.18 : 0;
    const fit = box.tall ? Math.min(box.W / 4.9, box.H * 0.096) : Math.min(1.22, box.W / 9);
    P[1].set(0, 0, 0, box.tall ? 0.52 : 0.86);
    P[2].set(x, y, 0, fit); P[3].set(x, y + fit * 0.1, 0, fit * 1.12); P[4].set(x - fit * (box.tall ? 0.2 : 0.22), y, 0, fit * (box.tall ? 0.92 : 0.84));
    const px = pointer.x, py = pointer.y;
    const set = (i, yaw, pitch) => { uSpinFlat[i].x = yaw; uSpinFlat[i].y = pitch; };
    set(1, clock * 0.1 + s.hero * 1.5 + s.about * 1.2, 0.5 + s.about * 0.5 + py * 0.1);
    set(2, clock * 0.3 + s.chapters * 4, 0.42 + py * 0.15);
    set(3, Math.sin(clock * 0.45) * 0.5 + px * 0.35 - 0.25, 0.12 + py * 0.15);
    set(4, Math.sin(clock * 0.4) * 0.3 + px * 0.35 - 0.38, 0.12 + py * 0.15);

    photo.visible = gone < 0.999;
    photo.scale.set(face.aspect * box.face * zoom, box.face * zoom, 1);
    photo.position.set(0, P[0].y, 0);
    photoU.uGone.value = gone;
    photoU.uPointer.value.x = px;
    camera.position.x = px * 0.16;
    camera.position.y = -py * 0.08;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(draw);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(frame); document.documentElement.classList.add('no-stage'); });
}
