// La plaza de San Sebastián al anochecer: cielo, cerros, templo, luces, cohetes y pétalos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearTropa } from './bailarines.js';

const { sin, cos, PI, random, max, min, abs, floor } = Math;
export const BPM = 104;

// Azar repetible, para que la plaza sea siempre la misma
function azarFijo(semilla) {
  let s = semilla;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const lienzo = (w, h, dibujar) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

function crearCielo() {
  const tex = lienzo(16, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#120a3a');
    g.addColorStop(0.24, '#2b1470');
    g.addColorStop(0.37, '#7a1f86');
    g.addColorStop(0.45, '#e0336f');
    g.addColorStop(0.5, '#ff8a4c');
    g.addColorStop(1, '#ff8a4c');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  return new THREE.Mesh(
    new THREE.SphereGeometry(90, 32, 32),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
}

function crearCerros() {
  const g = new THREE.Group();
  const r = azarFijo(77);
  [['#4a1f6e', -62, 15, 1.1], ['#2e1557', -50, 9.5, 2.3], ['#1d0f42', -40, 5, 4.1]].forEach(([color, z, alto, f]) => {
    const forma = new THREE.Shape().moveTo(-90, -3);
    for (let x = -90; x <= 90; x += 1.5) {
      forma.lineTo(x, alto * (0.62 + 0.24 * sin(x * 0.06 * f + f) + 0.14 * sin(x * 0.17 + f * 3) + 0.03 * sin(x * 0.9 * f)));
    }
    forma.lineTo(90, -3);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color, fog: false }));
    m.position.z = z;
    g.add(m);
  });
  // luces de casas en la ladera
  const pos = [];
  for (let i = 0; i < 260; i++) pos.push((r() - 0.5) * 120, 0.3 + r() * r() * 4.2, -39.6);
  const p = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)),
    new THREE.PointsMaterial({ color: '#ffc27a', size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
  g.add(p);
  return g;
}

function crearPiso() {
  const r = azarFijo(9);
  const tex = lienzo(512, 512, (x, w) => {
    x.fillStyle = '#33253d';
    x.fillRect(0, 0, w, w);
    const filas = 8, a = w / filas;
    for (let j = 0; j < filas; j++) {
      const n = 5, off = (j % 2) * (w / n / 2);
      const tonos = Array.from({ length: n }, () => 62 + r() * 34);
      for (let i = -1; i <= n; i++) {
        const t = tonos[(i + n) % n]; // igual en ambos bordes, para que no se note la unión
        x.fillStyle = `rgb(${t + 14},${t - 4},${t + 6})`;
        x.beginPath();
        x.roundRect(i * (w / n) + off + 2.5, j * a + 2.5, w / n - 5, a - 5, 6);
        x.fill();
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 32);
  tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.08 }));
  m.rotation.x = -PI / 2;
  m.receiveShadow = true;
  return m;
}

// Templo de dos torres, simplificado, inspirado en la iglesia de la plaza
function crearTemplo() {
  const g = new THREE.Group();
  const geos = { piedra: [], clara: [], luz: [], teja: [] };
  const caja = (m, w, h, d, x, y, z) => geos[m].push(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z));
  const arco = (m, w, h, x, y, z) => {
    const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(-w / 2, h - w / 2);
    s.absarc(0, h - w / 2, w / 2, PI, 0, true);
    s.lineTo(w / 2, 0);
    geos[m].push(new THREE.ShapeGeometry(s, 10).translate(x, y, z));
  };
  caja('piedra', 6, 7.2, 8, 0, 0, -4.4);
  geos.teja.push(new THREE.CylinderGeometry(0.01, 3.5, 1.5, 4, 1).rotateY(PI / 4).scale(1.25, 1, 0.5).translate(0, 7.9, -1.6));
  for (const l of [-1, 1]) {
    const x = l * 4.3;
    caja('piedra', 3, 7.2, 3, x, 0, -0.9);
    caja('clara', 3.3, 0.3, 3.3, x, 7.2, -0.9);
    caja('piedra', 2.6, 2.7, 2.6, x, 7.5, -0.9);
    caja('clara', 3.0, 0.26, 3.0, x, 10.2, -0.9);
    arco('luz', 0.62, 1.7, x - 0.55, 7.9, 0.42);
    arco('luz', 0.62, 1.7, x + 0.55, 7.9, 0.42);
    geos.clara.push(new THREE.SphereGeometry(1.15, 20, 10, 0, PI * 2, 0, PI / 2).scale(1, 1.1, 1).translate(x, 10.45, -0.9));
    caja('clara', 0.1, 0.9, 0.1, x, 11.6, -0.9);
    caja('clara', 0.5, 0.1, 0.1, x, 12.1, -0.9);
    for (const e of [-1, 1]) for (const f of [-1, 1]) {
      geos.clara.push(new THREE.ConeGeometry(0.16, 0.7, 4).translate(x + e * 1.25, 10.8, -0.9 + f * 1.25));
    }
    for (const y of [2.4, 4.8]) caja('clara', 3.12, 0.14, 3.12, x, y, -0.9);
    arco('luz', 0.5, 1.1, x, 5.4, 0.62);
  }
  // portada en retablo
  for (const [y, w, h] of [[0, 4.6, 3.5], [3.5, 4, 2.3], [5.8, 2.6, 1.6]]) {
    caja('piedra', w, h, 0.5, 0, y, -0.3);
    caja('clara', w + 0.35, 0.2, 0.75, 0, y + h - 0.1, -0.3);
    for (const k of [0.46, 0.34]) for (const l of [-1, 1]) {
      geos.clara.push(new THREE.CylinderGeometry(0.11, 0.13, h - 0.2, 10).translate(l * w * k, y + h / 2, 0.06));
    }
  }
  arco('clara', 2.1, 3.15, 0, 0, -0.03);
  arco('luz', 1.7, 2.9, 0, 0, -0.015);
  arco('luz', 0.9, 1.5, 0, 3.8, -0.03);
  geos.clara.push(new THREE.TorusGeometry(0.42, 0.1, 8, 20).translate(0, 6.55, -0.03));
  const mat = {
    piedra: new THREE.MeshStandardMaterial({ color: '#a8604f', roughness: 0.92 }),
    clara: new THREE.MeshStandardMaterial({ color: '#dba184', roughness: 0.85 }),
    luz: new THREE.MeshBasicMaterial({ color: '#ffc14d', toneMapped: false, fog: false }),
    teja: new THREE.MeshStandardMaterial({ color: '#8a3426', roughness: 0.9 }),
  };
  for (const k in geos) g.add(new THREE.Mesh(mergeGeometries(geos[k]), mat[k]));
  for (const x of [-4.3, 0, 4.3]) {
    const l = new THREE.SpotLight(x ? '#ff9a4d' : '#ff5c93', 85, 22, 0.62, 0.8, 1.6);
    l.position.set(x * 0.9, 0.3, 5.4);
    l.target.position.set(x, 7, -0.5);
    g.add(l, l.target);
  }
  g.scale.setScalar(0.8);
  g.position.set(0, 0, -23);
  return g;
}

const texHalo = () => lienzo(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.75)');
  g.addColorStop(0.4, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
});

// Guirnaldas de focos que cruzan la plaza
function crearGuirnaldas(halo) {
  const g = new THREE.Group();
  const colores = ['#ffd27a', '#ff4f8f', '#ffd27a', '#5fd7ff', '#ffd27a', '#7dffb0'].map((c) => new THREE.Color(c));
  const pos = [], col = [];
  const cable = new THREE.LineBasicMaterial({ color: '#1a0f2e' });
  const tender = (a, b, caida, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const v = new THREE.Vector3().lerpVectors(a, b, t);
      v.y -= caida * 4 * t * (1 - t);
      pts.push(v);
      const c = colores[i % colores.length];
      pos.push(v.x, v.y - 0.07, v.z);
      col.push(c.r, c.g, c.b);
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cable));
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const centro = V(0, 7.2, -9);
  for (const [x, y, z] of [[-11, 4.6, 1], [-12, 4.8, -5], [11, 4.6, 1], [12, 4.8, -5], [-3.6, 7.6, -22], [3.6, 7.6, -22]]) {
    tender(centro, V(x, y, z), 1.1, 22);
  }
  const geo = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.5, map: halo, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  return g;
}

function crearCohetes(halo) {
  const N = 5, M = 90;
  const pos = new Float32Array(N * M * 3).fill(-999), col = new Float32Array(N * M * 3);
  const geo = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(pos, 3))
    .setAttribute('color', new THREE.BufferAttribute(col, 3));
  const puntos = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.62, map: halo, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  puntos.frustumCulled = false;
  const paleta = ['#ff3b7f', '#ffc233', '#5fd7ff', '#ffffff', '#7dffb0'].map((c) => new THREE.Color(c));
  const cohetes = Array.from({ length: N }, (_, i) => ({ t: -1 - i * 1.3 }));
  const lanzar = (c, x, y) => {
    c.t = 0;
    c.x = x ?? (random() < 0.65 ? -1 : 1) * (6.5 + random() * 9);
    c.y = y ?? 6.5 + random() * 3.5;
    c.color = paleta[floor(random() * paleta.length)];
    c.dir = Array.from({ length: M }, () => {
      const u = random() * 2 - 1, a = random() * PI * 2, r = Math.sqrt(1 - u * u), v = 3.2 + random() * 1.1;
      return [r * cos(a) * v, u * v, r * sin(a) * v];
    });
  };
  return {
    puntos,
    lanzar: () => lanzar(cohetes.reduce((a, b) => (b.t > a.t ? b : a))),
    avanzar(dt) {
      cohetes.forEach((c, i) => {
        c.t += dt;
        if (!c.dir) { if (c.t > 0) lanzar(c); else return; }
        if (c.t > 3.6) { c.dir = null; c.t = -random() * 5; }
        const sube = 0.8;
        for (let j = 0; j < M; j++) {
          const o = (i * M + j) * 3;
          if (!c.dir) { pos[o + 1] = -999; continue; }
          let x, y, z = -30, f;
          if (c.t < sube) {
            const k = c.t / sube - j * 0.006;
            x = c.x; y = c.y * k; f = j < 18 && k > 0 ? 0.8 - j / 24 : 0;
          } else {
            const t = c.t - sube, fr = (1 - Math.exp(-1.5 * t)) / 1.5, d = c.dir[j];
            x = c.x + d[0] * fr; y = c.y + d[1] * fr - 0.55 * t * t; z += d[2] * fr;
            f = max(0, 1 - t / 2.7) * (0.7 + 0.3 * sin(t * 30 + j));
          }
          pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
          col[o] = c.color.r * f; col[o + 1] = c.color.g * f; col[o + 2] = c.color.b * f;
        }
      });
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
  };
}

// Pétalos de rosa para la santa
function crearPetalos(n) {
  const forma = new THREE.SphereGeometry(0.055, 7, 5, 0, PI, 0.3, PI * 0.6).scale(1, 1.25, 0.45);
  const malla = new THREE.InstancedMesh(forma, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }), n);
  malla.frustumCulled = false;
  const tonos = ['#ff2f74', '#ff6c9c', '#e5185d', '#ffd1de'].map((c) => new THREE.Color(c));
  const r = azarFijo(31);
  const datos = Array.from({ length: n }, (_, i) => {
    malla.setColorAt(i, tonos[i % 4]);
    return { x: (r() - 0.5) * 13, z: -5 + r() * 8, y: r() * 7, v: 0.35 + r() * 0.35, f: r() * 9 };
  });
  const o = new THREE.Object3D();
  return {
    malla,
    avanzar(t) {
      datos.forEach((d, i) => {
        const y = 7 - ((7 - d.y + t * d.v) % 7);
        o.position.set(d.x + sin(t * 0.8 + d.f) * 0.5, y + 0.02, d.z + cos(t * 0.6 + d.f) * 0.3);
        o.rotation.set(t * 1.1 + d.f, t * 0.7 + d.f * 2, d.f);
        o.updateMatrix();
        malla.setMatrixAt(i, o.matrix);
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}

export function crearEscena(canvas, { ligera = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let densidad = min(window.devicePixelRatio || 1, ligera ? 1.5 : 2);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog('#5b2468', 16, 62);
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.3;

  const halo = texHalo();
  const cohetes = crearCohetes(halo);
  const petalos = crearPetalos(ligera ? 60 : 130);
  const tropa = crearTropa({ ligera });
  tropa.vestir(0);
  escena.add(crearCielo(), crearCerros(), crearPiso(), crearTemplo(), crearGuirnaldas(halo), cohetes.puntos, petalos.malla, tropa.grupo);

  // Luces: cálida principal, rosa y azul a contraluz
  escena.add(new THREE.HemisphereLight('#8a7bff', '#ff6a5a', 0.4));
  const principal = new THREE.SpotLight('#fff0dc', 165, 30, 0.62, 0.7, 1.7);
  principal.position.set(3.4, 7.6, 8.4);
  principal.target.position.set(0, 0.8, -0.8);
  principal.castShadow = true;
  principal.shadow.mapSize.setScalar(ligera ? 1024 : 2048);
  principal.shadow.camera.near = 3;
  principal.shadow.camera.far = 24;
  principal.shadow.bias = -0.0006;
  principal.shadow.normalBias = 0.02;
  const contraRosa = new THREE.SpotLight('#ff3f8e', 130, 26, 0.6, 0.8, 1.7);
  contraRosa.position.set(-6.5, 5.5, -6);
  contraRosa.target.position.set(1, 1.4, -1);
  const contraAzul = new THREE.SpotLight('#4f7bff', 170, 26, 0.8, 0.8, 1.7);
  contraAzul.position.set(7, 5, -5.5);
  for (const l of [principal, contraRosa, contraAzul]) escena.add(l, l.target);

  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const vista = { giro: 0, giroMeta: 0, px: 0, py: 0, dist: 8, alto: 1.35, mira: 1.1 };
  let salto = -1, t = 0;

  function medir() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(densidad);
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // En horizontal la pareja va a la derecha del título; en vertical, arriba.
    const apaisado = w / h > 1.05;
    vista.dist = apaisado ? 7.9 : 10.4;
    camara.fov = apaisado ? 30 : 36;
    camara.setViewOffset(w, h, apaisado ? -w * 0.225 : 0, apaisado ? -h * 0.07 : h * 0.17, w, h);
  }

  function dibujar(pulso, dt) {
    t += dt;
    vista.giro += (vista.giroMeta - vista.giro) * min(1, dt * 6);
    let alturaSalto = 0;
    if (salto >= 0) {
      salto += dt / 0.75;
      if (salto >= 1) salto = -1;
      else alturaSalto = 4 * salto * (1 - salto);
    }
    tropa.bailar(pulso, alturaSalto);
    petalos.avanzar(t);
    cohetes.avanzar(dt);
    const a = vista.giro + sin(t * 0.17) * 0.07 + vista.px * 0.05;
    camara.position.set(sin(a) * vista.dist, vista.alto + vista.py * 0.15, 0.6 + cos(a) * vista.dist);
    camara.lookAt(0, vista.mira, 0.4);
    renderer.render(escena, camara);
  }

  medir();
  return {
    medir, dibujar, camara, vista, renderer,
    vestir: tropa.vestir,
    festejar() { if (salto < 0) salto = 0; cohetes.lanzar(); },
    bajarCalidad() {
      if (densidad <= 1) return false;
      densidad = max(1, densidad * 0.75);
      medir();
      return true;
    },
  };
}

// Conecta la escena con la página: bucle, arrastre, toque y pausa fuera de pantalla.
export function iniciarPortada(canvas) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ligera = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
  const e = crearEscena(canvas, { ligera });
  const inicio = performance.now();
  const pulso = (ms = performance.now()) => ((ms - inicio) / 60000) * BPM;
  const POSE = 2.42;

  let visible = true, antes = 0, cuadro = 0, lentos = 0, medidos = 0;
  function bucle(ms) {
    cuadro = requestAnimationFrame(bucle);
    const crudo = (ms - antes) / 1000;
    antes = ms;
    e.dibujar(pulso(ms), min(0.05, max(0, crudo)));
    // Si el equipo no llega a ~33 fps, baja la resolución
    if (crudo < 0.3) { medidos++; if (crudo > 0.03) lentos++; }
    if (medidos >= 90) { if (lentos > 55) e.bajarCalidad(); medidos = lentos = 0; }
  }
  const arrancar = () => { if (!cuadro && visible && !document.hidden && !quieto) { antes = performance.now(); cuadro = requestAnimationFrame(bucle); } };
  const parar = () => { cancelAnimationFrame(cuadro); cuadro = 0; };
  const unaVez = () => { if (!cuadro) { e.vista.giro = e.vista.giroMeta; e.dibujar(quieto ? POSE : pulso(), 0); } };

  new IntersectionObserver(([x]) => { visible = x.isIntersecting; visible ? arrancar() : parar(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? parar() : arrancar()));
  new ResizeObserver(() => { e.medir(); unaVez(); }).observe(canvas);

  let toque = null;
  canvas.addEventListener('pointerdown', (ev) => {
    toque = { x: ev.clientX, y: ev.clientY, giro: e.vista.giroMeta, movido: false };
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'mouse') {
      e.vista.px = (ev.clientX / innerWidth) * 2 - 1;
      e.vista.py = (ev.clientY / innerHeight) * 2 - 1;
    }
    if (!toque) return;
    const dx = ev.clientX - toque.x;
    if (abs(dx) > 6) toque.movido = true;
    if (toque.movido) { e.vista.giroMeta = max(-1.1, min(1.1, toque.giro - dx * 0.005)); unaVez(); }
  });
  canvas.addEventListener('pointerup', () => { if (toque && !toque.movido && !quieto) e.festejar(); toque = null; });
  canvas.addEventListener('pointercancel', () => { toque = null; });

  arrancar();
  unaVez();
  return { pulso, vestir(i) { e.vestir(i); unaVez(); } };
}
