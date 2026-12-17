/**
 * Ana sayfanın 3B sahnesi: Beyazıt Meydanı, kapı ve kapının ardındaki dünya.
 * Tek çekim: setProgress(0) meydanda durur, setProgress(1) kürenin önüne varır.
 * Modeller kodla çizilir. Yalnızca index.html yükler.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry,
  CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight,
  InstancedMesh, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, PointLight, Points, QuadraticBezierCurve3, RepeatWrapping, RingGeometry,
  SRGBColorSpace, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer
} from '/vendor/three-0.187.0/three.min.js';

const BEYAZIT = { lat: 41.0122, lon: 28.9637 };
const GLOBE_R = 9;
const GLOBE_POS = new Vector3(0, 5, -50);
const { clamp, lerp, smoothstep, damp } = MathUtils;

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- Dokular ---------- */
function stoneTexture() {
  const rnd = seeded(7);
  const t = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d0bd'; g.fillRect(0, 0, w, h);
    const rows = 8; const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -40 : 0;
      while (x < w) {
        const bw = 92 + Math.floor(rnd() * 3) * 18;
        const l = 74 + rnd() * 11;
        g.fillStyle = `hsl(${38 + rnd() * 6}, ${17 + rnd() * 9}%, ${l}%)`;
        g.fillRect(x + 1, r * rh + 1, bw - 2, rh - 2);
        x += bw;
      }
      g.fillStyle = 'rgba(70,60,44,.34)'; g.fillRect(0, r * rh, w, 1.6);
    }
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,238' : '74,62,44'},${rnd() * 0.12})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

function cobbleTexture() {
  const rnd = seeded(19);
  const t = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#4a443a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) {
      const l = 38 + rnd() * 13;
      g.fillStyle = `hsl(38, 10%, ${l}%)`;
      g.beginPath();
      g.rect(x * 43 + (y % 2) * 21 + 1.5, y * 32 + 1.5, 39, 28);
      g.fill();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

const latticeTexture = () => paint(256, 384, (g, w, h) => {
  g.fillStyle = '#b5aa94'; g.fillRect(0, 0, w, h);
  g.lineWidth = 7; g.strokeStyle = '#e9e1cf';
  for (let i = -h; i < w + h; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke();
  }
  g.lineWidth = 14; g.strokeRect(5, 5, w - 10, h - 10);
});

/** Kapıdaki yeşil kitabelerin yerini tutar. Yazı taklidi yapmaz, yalnızca altın geçme bezeme. */
const panelTexture = (w, h) => paint(w, h, (g) => {
  g.fillStyle = '#16452c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d8b65a'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
  g.lineWidth = 3;
  const r = h * 0.3;
  for (let x = h / 2; x < w; x += r * 1.1) {
    g.beginPath(); g.arc(x, h / 2, r, 0, 7); g.stroke();
    g.beginPath(); g.arc(x, h / 2, r * 0.42, 0, 7); g.stroke();
  }
});

const inscriptionTexture = () => paint(1024, 96, (g, w, h) => {
  g.fillStyle = '#cfc5b1'; g.fillRect(0, 0, w, h);
  g.font = '700 54px Georgia, "Times New Roman", serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(60,44,16,.55)'; g.fillText('T.C. İSTANBUL ÜNİVERSİTESİ', w / 2 + 2, h / 2 + 4);
  g.fillStyle = '#9a7420'; g.fillText('T.C. İSTANBUL ÜNİVERSİTESİ', w / 2, h / 2 + 2);
});

/** Kuledeki saatler İstanbul'un gerçek saatini gösterir. */
function drawClock(g, size) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date());
  const val = (type) => Number(parts.find((p) => p.type === type).value);
  const m = val('minute'); const hr = (val('hour') % 12) + m / 60;
  const c = size / 2;
  g.clearRect(0, 0, size, size);
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(c, c, c - 5, 0, 7); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#4d4433'; g.stroke();
  g.lineCap = 'round'; g.strokeStyle = '#17140e';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.lineWidth = i % 3 ? 3 : 7;
    g.beginPath();
    g.moveTo(c + Math.sin(a) * c * 0.72, c - Math.cos(a) * c * 0.72);
    g.lineTo(c + Math.sin(a) * c * 0.84, c - Math.cos(a) * c * 0.84); g.stroke();
  }
  const hand = (a, l, lw) => {
    g.lineWidth = lw; g.beginPath(); g.moveTo(c, c);
    g.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l); g.stroke();
  };
  hand((hr / 12) * Math.PI * 2, c * 0.42, 9);
  hand((m / 60) * Math.PI * 2, c * 0.64, 6);
}

/* ---------- Kapı ---------- */
/** At nalı kemer: ayaklar w genişliğinde, kemer r yarıçapında. */
function archPath(shape, cx, w, yc, r) {
  const th = Math.acos(Math.min(1, w / 2 / r));
  const ys = yc - r * Math.sin(th);
  shape.lineTo(cx - w / 2, 0);
  shape.lineTo(cx - w / 2, ys);
  shape.absarc(cx, yc, r, Math.PI + th, -th, true);
  shape.lineTo(cx + w / 2, 0);
}

function archShape(w, yc, r) {
  const s = new Shape();
  s.moveTo(w / 2, 0);
  archPath(s, 0, w, yc, r);
  return s;
}

function buildGate(lowPower) {
  const gate = new Group();
  const stoneMap = stoneTexture();
  stoneMap.repeat.set(0.16, 0.16);
  const stone = new MeshLambertMaterial({ map: stoneMap });
  const towerMap = stoneMap.clone(); towerMap.repeat.set(4, 1.7); towerMap.needsUpdate = true;
  const towerStone = new MeshLambertMaterial({ map: towerMap });
  const trim = new MeshLambertMaterial({ color: '#d8cfbc' });
  const dark = new MeshBasicMaterial({ color: '#15130f' });
  const gold = new MeshLambertMaterial({ color: '#d8b65a', emissive: '#3c2c08' });
  const warm = new MeshBasicMaterial({ color: '#ffcf7d' });
  const add = (geo, mat, x, y, z, parent = gate) => {
    const m = new Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  };
  const box = (w, h, d, mat, x, y, z) => add(new BoxGeometry(w, h, d), mat, x, y, z);

  const body = new Shape();
  body.moveTo(-7, 15); body.lineTo(-7, 0);
  archPath(body, -4.75, 1.9, 3.5, 1.02);
  archPath(body, 0, 4.2, 5.8, 2.5);
  archPath(body, 4.75, 1.9, 3.5, 1.02);
  body.lineTo(7, 0); body.lineTo(7, 15);
  add(new ExtrudeGeometry(body, { depth: 5, bevelEnabled: false, curveSegments: 28 }), stone, 0, 0, -5);

  // Silmeler ve taç
  box(14.5, 0.35, 5.6, trim, 0, 11.35, -2.5);
  box(14.5, 0.3, 5.6, trim, 0, 13.35, -2.5);
  box(15.1, 0.6, 6.2, trim, 0, 15.1, -2.5);
  box(6.6, 1.7, 4.6, trim, 0, 16.2, -2.5);
  box(7.1, 0.35, 5, trim, 0, 17.2, -2.5);
  box(4.6, 0.7, 4.2, trim, 0, 17.7, -2.5);
  const dentil = new InstancedMesh(new BoxGeometry(0.22, 0.34, 0.3), trim, 44);
  const o = new Object3D();
  for (let i = 0; i < 44; i++) {
    o.position.set(-7.1 + (i / 43) * 14.2, 14.62, 0.14); o.updateMatrix(); dentil.setMatrixAt(i, o.matrix);
  }
  gate.add(dentil);

  const flat = (w, h, map, x, y) => add(new PlaneGeometry(w, h), new MeshLambertMaterial({ map }), x, y, 0.04);
  flat(12.4, 1.16, inscriptionTexture(), 0, 12.35);
  flat(5.6, 1.15, panelTexture(512, 104), 0, 10.4);
  flat(2.7, 1.15, panelTexture(256, 108), -5, 10.4);
  flat(2.7, 1.15, panelTexture(256, 108), 5, 10.4);
  const lat = latticeTexture();
  flat(2.6, 3.9, lat, -5, 7.4); flat(2.6, 3.9, lat, 5, 7.4);
  const oval = add(new CircleGeometry(0.62, 32), new MeshLambertMaterial({ color: '#16452c' }), 0, 16.2, -0.16);
  oval.scale.x = 1.45;
  const ring = add(new RingGeometry(0.6, 0.72, 32), gold, 0, 16.2, -0.15);
  ring.scale.x = 1.45;

  // Kemerin iki renkli taşları
  const voussoirs = (cx, yc, r, n, len) => {
    const from = -0.56; const step = (Math.PI - 2 * from) / n; const tones = [[], []];
    for (let i = 0; i < n; i++) {
      const a = from + i * step; const s = new Shape();
      s.absarc(0, 0, r - 0.01, a, a + step, false);
      s.absarc(0, 0, r + len, a + step, a, true);
      tones[i % 2].push(s);
    }
    tones.forEach((shapes, i) => add(
      new ExtrudeGeometry(shapes, { depth: 0.16, bevelEnabled: false, curveSegments: 4 }),
      new MeshLambertMaterial({ color: i ? '#e9e1d0' : '#9d7263' }), cx, yc, 0.02
    ));
  };
  voussoirs(0, 5.8, 2.5, 25, 0.8);
  voussoirs(-4.75, 3.5, 1.02, 13, 0.42);
  voussoirs(4.75, 3.5, 1.02, 13, 0.42);

  // Yeşil mermer sütunlar
  const marble = new MeshLambertMaterial({ color: '#5d6f61' });
  for (const x of [-3.35, -2.6, 2.6, 3.35, -6.2, 6.2]) {
    add(new CylinderGeometry(0.21, 0.24, 3.5, 12), marble, x, 2.15, 0.32);
    box(0.62, 0.42, 0.62, trim, x, 4.1, 0.3);
    box(0.62, 0.4, 0.62, trim, x, 0.2, 0.3);
  }

  // Yan kuleler
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = clockCanvas.height = 192;
  const clockMap = new CanvasTexture(clockCanvas);
  clockMap.colorSpace = SRGBColorSpace;
  const tick = () => { drawClock(clockCanvas.getContext('2d'), 192); clockMap.needsUpdate = true; };
  tick();
  const merlons = new InstancedMesh(new BoxGeometry(0.62, 0.95, 0.5), trim, 48);
  let mi = 0;
  for (const side of [-1, 1]) {
    const t = new Group(); t.position.set(side * 10.7, 0, -2.6); gate.add(t);
    const tm = add(new CylinderGeometry(4.1, 4.3, 10.4, 8), towerStone, 0, 5.2, 0, t); tm.rotation.y = Math.PI / 8;
    const c1 = add(new CylinderGeometry(4.5, 4.15, 0.7, 8), trim, 0, 10.5, 0, t); c1.rotation.y = Math.PI / 8;
    const c2 = add(new CylinderGeometry(4.28, 4.28, 0.2, 8), trim, 0, 5.3, 0, t); c2.rotation.y = Math.PI / 8;
    for (let f = -1; f <= 1; f++) {
      const face = new Group(); face.rotation.y = f * Math.PI / 4; t.add(face);
      const d = 3.97;
      add(new ShapeGeometry(archShape(1.14, 1.5, 0.66)), trim, 0, 6.1, d, face);
      add(new ShapeGeometry(archShape(0.8, 1.35, 0.46)), warm, 0, 6.2, d + 0.03, face);
      add(new ShapeGeometry(archShape(1.96, 2.2, 1)), trim, 0, 0, d + 0.02, face);
      add(new ShapeGeometry(archShape(1.7, 2.1, 0.86)), dark, 0, 0, d + 0.05, face);
      if (f === 0) add(new CircleGeometry(0.72, 40), new MeshBasicMaterial({ map: clockMap, transparent: true }), 0, 9.1, d + 0.04, face);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const k = Math.cos(Math.PI / 8) / Math.cos(((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8);
      o.position.set(side * 10.7 + Math.sin(a) * 4.15 * k, 11.3, -2.6 + Math.cos(a) * 4.15 * k);
      o.rotation.set(0, a, 0); o.updateMatrix(); merlons.setMatrixAt(mi++, o.matrix);
    }
    box(26, 2.6, 0.7, stone, side * 28, 1.3, -3);
    box(26, 0.25, 1, trim, side * 28, 2.7, -3);
  }
  gate.add(merlons);

  // Kapının iki yanındaki serviler
  const rnd = seeded(31);
  const trees = new InstancedMesh(
    new LatheGeometry([[0.12, -0.5], [0.2, -0.45], [0.86, -0.38], [1, -0.22], [0.9, 0.02], [0.62, 0.26], [0.28, 0.43], [0, 0.5]].map(([x, y]) => new Vector2(x, y)), 9),
    new MeshLambertMaterial({ color: '#2c3826' }), lowPower ? 18 : 36
  );
  for (let i = 0; i < trees.count; i++) {
    const side = i % 2 ? 1 : -1; const h = 9 + rnd() * 9;
    o.position.set(side * (17 + rnd() * 30), h / 2 + 0.4, -6 - rnd() * 7);
    o.scale.set(1.1 + rnd() * 0.9, h, 1.1 + rnd() * 0.9); o.rotation.set(0, rnd() * 3, 0); o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
  }
  gate.add(trees);

  // Beyazıt Kulesi
  const prof = [[5.2, 0], [4.4, 5], [4.5, 5.2], [3.3, 5.6], [3.7, 7.2], [2.5, 9.6], [2.6, 10], [2.15, 10.3], [1.85, 22], [2, 22.2],
    [1.9, 22.8], [2.75, 25.6], [2.6, 26.4], [3, 27], [2.8, 27.4], [2.8, 28.8], [3.05, 29], [1.9, 30], [1.8, 31.2], [2.1, 31.4],
    [1.35, 32], [1.3, 33], [1.5, 33.2], [0.8, 34], [0.7, 35], [0.1, 36], [0.1, 41]].map(([x, y]) => new Vector2(x, y));
  const kMap = stoneMap.clone(); kMap.repeat.set(5, 8); kMap.needsUpdate = true;
  const kule = new Group(); kule.position.set(20.5, 0, -15); kule.scale.setScalar(0.66);
  add(new LatheGeometry(prof, 16), new MeshLambertMaterial({ map: kMap, side: DoubleSide }), 0, 0, 0, kule);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const win = add(new PlaneGeometry(0.5, 0.95), warm, Math.sin(a) * 2.84, 28.1, Math.cos(a) * 2.84, kule);
    win.rotation.y = a;
  }
  gate.add(kule);
  return { gate, tick };
}

/* ---------- Güvercinler: hareketin tamamı ekran kartında ---------- */
function buildPigeons(count) {
  const bird = [
    0, 0.02, 0.3, 0.07, 0, 0, -0.07, 0, 0, 0.07, 0, 0, 0, 0.02, -0.36, -0.07, 0, 0, // gövde
    0.05, 0.02, 0.14, 0.62, 0.02, -0.06, 0.05, 0.02, -0.14, // sağ kanat
    -0.05, 0.02, 0.14, -0.05, 0.02, -0.14, -0.62, 0.02, -0.06 // sol kanat
  ];
  const verts = bird.length / 3;
  const pos = new Float32Array(count * bird.length);
  const seed = new Float32Array(count * verts * 4);
  const rnd = seeded(101);
  for (let i = 0; i < count; i++) {
    const s = [rnd(), rnd(), rnd(), rnd()];
    pos.set(bird, i * bird.length);
    for (let v = 0; v < verts; v++) seed.set(s, (i * verts + v) * 4);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('seed', new BufferAttribute(seed, 4));
  const mat = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { t: { value: 0 }, lift: { value: 0 } },
    vertexShader: `
      uniform float t; uniform float lift; attribute vec4 seed; varying float vShade;
      vec3 fly(float k){
        float a = k*(.22+seed.y*.16) + seed.x*6.283;
        float r = 9. + seed.z*13.;
        return vec3(cos(a)*r*1.35 + sin(k*.31+seed.w*9.)*2., 7.5 + seed.w*9. + sin(k*.7+seed.x*20.)*1.1, 9. + sin(a)*r*.62);
      }
      void main(){
        float up = smoothstep(seed.y*.6, seed.y*.6+.4, lift);
        vec3 p0 = fly(t); vec3 dir = normalize(fly(t+.08)-p0+vec3(0.,1e-4,0.));
        float ga = seed.x*6.283 + sin(t*.2+seed.z*30.)*.5;
        vec3 ground = vec3((seed.x-.5)*30., .16 + max(0.,sin(t*3.+seed.w*40.))*.03, 6. + seed.z*17.);
        dir = normalize(mix(vec3(sin(ga),0.,cos(ga)), dir, up));
        vec3 side = normalize(cross(vec3(0.,1.,0.), dir)); vec3 upv = cross(dir, side);
        vec3 v = position * 1.15;
        float wing = smoothstep(.08,.6,abs(position.x));
        float flap = sin(t*(13.+seed.w*5.)+seed.x*30.);
        v.y += wing * flap * .42 * up;
        v.x *= mix(mix(1.,.16,wing), 1., up);
        vec3 w = mix(ground, p0, up) + side*v.x + upv*v.y + dir*v.z;
        vShade = .5 + .35*seed.z + wing*flap*.12*up;
        gl_Position = projectionMatrix * viewMatrix * vec4(w,1.);
      }`,
    fragmentShader: 'varying float vShade; void main(){ gl_FragColor = vec4(mix(vec3(.10,.095,.085), vec3(.62,.60,.55), vShade*.62), 1.); }'
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/* ---------- Küre ---------- */
function latLon(lat, lon, r) {
  const la = lat * Math.PI / 180; const lo = lon * Math.PI / 180;
  return new Vector3(Math.cos(la) * Math.sin(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.cos(lo) * r);
}

function buildGlobe() {
  const globe = new Group();
  const spin = new Group();
  globe.add(spin);
  globe.position.copy(GLOBE_POS);
  spin.add(new Mesh(new SphereGeometry(GLOBE_R, 56, 40), new ShaderMaterial({
    vertexShader: 'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); f=1.-max(0.,dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float f; void main(){ vec3 c=mix(vec3(.105,.098,.084), vec3(.20,.185,.155), f*f); c+=vec3(.37,.76,.90)*pow(f,5.)*.55; gl_FragColor=vec4(c,1.); }'
  })));
  globe.add(new Mesh(new SphereGeometry(GLOBE_R * 1.16, 48, 32), new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=max(0.,dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float f; void main(){ gl_FragColor=vec4(vec3(.37,.70,.82)*pow(f,3.)*.75,1.); }'
  })));
  return { globe, spin };
}

function landPoints(dots, dpr) {
  const n = dots.length / 2; const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) latLon(dots[i * 2 + 1] / 100, dots[i * 2] / 100, GLOBE_R * 1.004).toArray(pos, i * 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  const pts = new Points(geo, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { px: { value: dpr }, vh: { value: 800 } },
    vertexShader: 'uniform float px; uniform float vh; varying float e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); e=max(0.,dot(normalize(normalMatrix*normalize(position)),normalize(-p.xyz))); gl_PointSize=clamp(vh*px*.22/-p.z,1.,9.*px); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float e; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(.945,.937,.90,smoothstep(.5,.34,d)*(.22+.62*e)); }'
  }));
  pts.renderOrder = 1;
  return pts;
}

/* ---------- Sahne ---------- */
export function createGateScene(canvas, options = {}) {
  const { lowPower = false, onFrame = () => {}, onPick = () => {}, onHover = () => {}, onLost = () => {} } = options;
  const renderer = new WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  const scene = new Scene();
  scene.fog = new Fog('#4b4234', 34, 92);
  const camera = new PerspectiveCamera(40, 1, 0.1, 260);

  const sky = new Mesh(new SphereGeometry(200, 24, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: { night: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float night; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 n=normalize(d); float y=n.y;
        vec3 c=mix(vec3(.80,.58,.34), vec3(.50,.39,.28), smoothstep(.0,.17,y));
        c=mix(c, vec3(.20,.185,.165), smoothstep(.10,.36,y));
        c=mix(c, vec3(.10,.095,.085), smoothstep(.32,.75,y));
        c=mix(c, vec3(.085,.079,.068), night);
        vec3 g=floor(n*150.); float s=step(.9975,h(g))*smoothstep(.5,.1,length(fract(n*150.)-.5));
        c+=s*.55*max(night, smoothstep(.2,.6,y));
        gl_FragColor=vec4(c,1.); }`
  }));
  scene.add(sky);

  const { gate, tick } = buildGate(lowPower);
  scene.add(gate);
  const cob = cobbleTexture(); cob.repeat.set(34, 17);
  const ground = new Mesh(new PlaneGeometry(170, 84), new MeshLambertMaterial({ map: cob }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 34); gate.add(ground);
  const pigeons = buildPigeons(lowPower ? 46 : 96);
  gate.add(pigeons);

  scene.add(new HemisphereLight('#a9b8c2', '#5a4a33', 1.15));
  const dusk = new DirectionalLight('#ffd2a0', 1.1); dusk.position.set(-22, 16, 26); scene.add(dusk);
  const lamps = lowPower ? [[-7.4, 1, 4.5], [7.4, 1, 4.5]] : [[-6, 0.8, 3.6], [6, 0.8, 3.6], [-13.5, 0.8, 4.4], [13.5, 0.8, 4.4]];
  for (const [x, y, z] of lamps) {
    const l = new PointLight('#ffc06a', lowPower ? 120 : 70, 24, 1.7); l.position.set(x, y, z); gate.add(l);
  }
  const inner = new PointLight('#ffd9a0', 20, 14, 1.5); inner.position.set(0, 4.5, -2.6); gate.add(inner);

  const { globe, spin } = buildGlobe();
  scene.add(globe);
  let land = null;
  const markers = new Group();
  spin.add(markers);

  const target = { p: 0, mx: 0, my: 0, rx: 0.84, ry: -0.3, lift: 0.28 };
  const cur = { p: 0, mx: 0, my: 0, rx: 0.84, ry: -0.8, lift: 0.28, reveal: 0 };
  let cities = []; let active = -1; let interactive = false; let drag = null;
  let w = 1; let h = 1; let portrait = false; let running = false; let raf = 0; let last = 0; let time = 0;
  let slow = 0; let frames = 0;

  function resize() {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    portrait = w / h < 0.85;
    globe.scale.setScalar(portrait ? 0.78 : 1);
    camera.aspect = w / h; camera.fov = portrait ? 52 : 40;
    renderer.setSize(w, h, false);
    if (land) land.material.uniforms.vh.value = h;
  }

  function placeCamera() {
    const e = smoothstep(cur.p, 0, 0.8);
    const startZ = portrait ? 33 : 26; const endZ = GLOBE_POS.z + (portrait ? 34 : 26);
    const z = lerp(startZ, endZ, e);
    const outside = smoothstep(z, 2, startZ * 0.85);
    const past = 1 - smoothstep(z, -20, -7);
    camera.position.set(
      cur.mx * lerp(0.5, 3.4, outside) * (1 - past * 0.6),
      lerp(4.1, 2, outside) + lerp(0, 1.1, past) - cur.my * lerp(0.3, 1, outside),
      z
    );
    camera.lookAt(0, lerp(4.8, 7.2, outside), lerp(-14, GLOBE_POS.z, past));
    // Yazıya yer aç: geniş ekranda sahne sağa, telefonda aşağı (kapı) ve yukarı (küre) kayar
    const side = outside * 0.2 + past * 0.2;
    const vx = portrait ? 0 : -side * w;
    const vy = (portrait ? -outside * 0.23 + past * 0.235 : -past * 0.1) * h;
    camera.setViewOffset(w, h, vx, vy, w, h);
    gate.visible = z > -9;
    sky.material.uniforms.night.value = 1 - smoothstep(z, -14, 6);
  }

  const tmp = new Vector3(); const nrm = new Vector3(); const camDir = new Vector3();
  function project(city) {
    tmp.copy(city.top); spin.localToWorld(tmp);
    nrm.copy(tmp).sub(GLOBE_POS).normalize();
    camDir.copy(camera.position).sub(tmp).normalize();
    const facing = nrm.dot(camDir);
    tmp.project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * w, y: (-tmp.y * 0.5 + 0.5) * h, facing };
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now;
    const dt = clamp(raw, 0, 0.05); time += dt;
    // Cihaz yetişemiyorsa çözünürlüğü düşür, hareketi değil
    if (raw < 0.25) { frames++; if (raw > 0.027) slow++; }
    if (frames >= 50) {
      if (slow > 24 && dpr > 0.9) {
        dpr = Math.max(0.85, dpr * 0.8); renderer.setPixelRatio(dpr); resize();
        if (land) land.material.uniforms.px.value = dpr;
      }
      frames = 0; slow = 0;
    }
    cur.p = damp(cur.p, target.p, 7, dt);
    cur.mx = damp(cur.mx, target.mx, 3, dt); cur.my = damp(cur.my, target.my, 3, dt);
    const drift = active < 0 && !drag ? Math.sin(time * 0.16) * 0.11 : 0;
    cur.rx = damp(cur.rx, target.rx, 4, dt); cur.ry = damp(cur.ry, target.ry + drift, 4, dt);
    target.lift = Math.max(0.28 + target.p * 2.2, target.lift - dt * 0.14);
    cur.lift = damp(cur.lift, Math.min(1, target.lift), 2.2, dt);
    cur.reveal = damp(cur.reveal, cur.p > 0.48 ? 1 : 0, 1.6, dt);
    spin.rotation.x = cur.rx; spin.rotation.y = cur.ry;
    pigeons.material.uniforms.t.value = time; pigeons.material.uniforms.lift.value = cur.lift;
    for (const c of cities) {
      const on = c.index === active;
      c.pillar.scale.y = damp(c.pillar.scale.y, Math.max(0.001, cur.reveal) * (on ? 1.25 : 1), 6, dt);
      if (c.arc) {
        const u = c.arc.material.uniforms;
        u.reveal.value = cur.reveal; u.t.value = time; u.on.value = damp(u.on.value, on ? 1 : 0, 6, dt);
      }
      c.ring.scale.setScalar(on ? 1.5 + Math.sin(time * 3.4) * 0.22 : 1);
    }
    placeCamera();
    renderer.render(scene, camera);
    onFrame(cur.p, project, cities);
  }

  function start() {
    if (running) return;
    running = true; last = performance.now(); tick(); raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function setLand(dots) {
    land = landPoints(dots, dpr); land.material.uniforms.vh.value = h; spin.add(land);
  }

  function setCities(list) {
    markers.clear();
    const home = latLon(BEYAZIT.lat, BEYAZIT.lon, GLOBE_R);
    const yellow = new MeshBasicMaterial({ color: '#F8E71C' });
    const ringMat = new MeshBasicMaterial({ color: '#F8E71C', side: DoubleSide, transparent: true, opacity: 0.6, depthWrite: false });
    const up = new Vector3(0, 1, 0); const out = new Vector3(0, 0, 1);
    cities = list.map((c, index) => {
      const at = latLon(c.lat, c.lon, GLOBE_R); const n = at.clone().normalize();
      const height = 0.3 + Math.min(1.5, Math.sqrt(c.count) * 0.24);
      const geo = new CylinderGeometry(0.05, 0.075, height, 8); geo.translate(0, height / 2, 0);
      const pillar = new Mesh(geo, yellow);
      pillar.position.copy(at); pillar.quaternion.setFromUnitVectors(up, n); pillar.scale.y = 0.001;
      const ring = new Mesh(new RingGeometry(0.15, 0.2, 28), ringMat);
      ring.position.copy(n).multiplyScalar(GLOBE_R * 1.006); ring.quaternion.setFromUnitVectors(out, n);
      markers.add(pillar, ring);
      let arc = null;
      const dist = at.distanceTo(home);
      if (dist > 0.35) {
        const mid = home.clone().add(at).normalize().multiplyScalar(GLOBE_R + Math.min(5.5, 0.5 + dist * 0.42));
        arc = new Mesh(new TubeGeometry(new QuadraticBezierCurve3(home, mid, at), 44, 0.028, 5), new ShaderMaterial({
          transparent: true, depthWrite: false,
          uniforms: { reveal: { value: 0 }, t: { value: 0 }, on: { value: 0 }, off: { value: index * 0.37 } },
          vertexShader: 'varying float u; void main(){ u=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'uniform float reveal; uniform float t; uniform float on; uniform float off; varying float u; void main(){ if(u>reveal) discard; float k=fract(t*.22+off); float g=1.-smoothstep(0.,.12,abs(u-k)); vec3 c=mix(vec3(.37,.76,.90), vec3(.97,.91,.11), max(on,g)); gl_FragColor=vec4(c,.42+.5*max(g,on)); }'
        }));
        arc.renderOrder = 2; markers.add(arc);
      }
      return { ...c, index, pillar, ring, arc, top: n.clone().multiplyScalar(GLOBE_R + height + 0.12) };
    });
  }

  function focusCity(i) {
    active = i; const c = cities[i]; if (!c) return;
    target.rx = clamp(c.lat * Math.PI / 180, -0.9, 1);
    const want = -c.lon * Math.PI / 180;
    target.ry = want + Math.round((cur.ry - want) / (Math.PI * 2)) * Math.PI * 2;
  }

  function nearest(x, y) {
    let best = -1; let bd = lowPower ? 34 : 26;
    cities.forEach((c, i) => {
      const s = project(c); const d = Math.hypot(s.x - x, s.y - y);
      if (s.facing > 0.05 && d < bd) { bd = d; best = i; }
    });
    return best;
  }

  /* Fare ve parmak */
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = local(e);
    drag = { x, y, rx: target.rx, ry: cur.ry, moved: false };
    if (interactive && e.isTrusted) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!interactive) return;
    const [x, y] = local(e);
    if (drag) {
      if (Math.hypot(x - drag.x, y - drag.y) > 5) drag.moved = true;
      if (drag.moved) {
        active = -1; target.ry = drag.ry + (x - drag.x) * 0.0062;
        if (e.pointerType === 'mouse') target.rx = clamp(drag.rx + (y - drag.y) * 0.005, -0.9, 1.1);
      }
    } else if (e.pointerType === 'mouse') {
      const i = nearest(x, y); canvas.style.cursor = i >= 0 ? 'pointer' : 'grab'; onHover(i);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    const [x, y] = local(e);
    if (drag && !drag.moved) {
      if (interactive) { const i = nearest(x, y); if (i >= 0) { focusCity(i); onPick(i); } } else target.lift = 1.15;
    }
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); onLost(); });

  const clockTimer = setInterval(() => { if (running) tick(); }, 20000);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();

  return {
    start, stop, setLand, setCities, focusCity,
    setProgress(p) { target.p = p; },
    jump(p) { target.p = cur.p = p; },
    setPointer(x, y) { target.mx = x; target.my = y; },
    setInteractive(v) { interactive = v; canvas.style.cursor = v ? 'grab' : ''; if (!v) drag = null; },
    stats: () => ({ dpr, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, p: cur.p }),
    dispose() { stop(); clearInterval(clockTimer); ro.disconnect(); renderer.dispose(); }
  };
}
