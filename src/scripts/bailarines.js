// Bailarines de caporales: modelos, trajes y coreografía.
// Cada bailarín es un esqueleto de Object3D; las piezas se dibujan con InstancedMesh
// para que toda la tropa cueste pocas llamadas de dibujo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, max, min, abs, floor, PI } = Math;
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };

/* ───────────── Trajes ───────────── */

export const TRAJES = [
  { nombre: 'Rosa', base: '#d1124f', segundo: '#fff0e6', bordado: '#ffc233', muestra: '#e5185d' },
  { nombre: 'Cobalto', base: '#1a35c4', segundo: '#f4257a', bordado: '#ffc94a', muestra: '#2b4bf0' },
  { nombre: 'Verde', base: '#087a4c', segundo: '#ffb400', bordado: '#ffe08a', muestra: '#0a9a5f' },
  { nombre: 'Morado', base: '#5a169c', segundo: '#19b8c9', bordado: '#ffd15c', muestra: '#7a28cc' },
];

// Satén bordado: espirales, rosas y lentejuelas. El mismo dibujo sirve de mapa de metal.
function dibujarTela(ctx, n, { fondo, hilo, detalle, metal }) {
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, n, n);
  const u = n / 256;
  const espiral = (x, y, r, giro) => {
    ctx.beginPath();
    for (let a = 0; a < 11; a += 0.25) {
      const rr = (r * a) / 11;
      ctx.lineTo(x + cos(a * giro) * rr, y + sin(a * giro) * rr);
    }
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = hilo;
  ctx.lineWidth = 5 * u;
  for (const [x, y, g] of [[64, 64, 1], [192, 64, -1], [64, 192, -1], [192, 192, 1]]) {
    espiral(x * u, y * u, 34 * u, g);
  }
  // rosas en los cruces
  for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) {
    ctx.fillStyle = detalle;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      ctx.beginPath();
      ctx.arc((x + cos(a) * 15) * u, (y + sin(a) * 15) * u, 11 * u, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = hilo;
    ctx.beginPath();
    ctx.arc(x * u, y * u, 8 * u, 0, 7);
    ctx.fill();
  }
  // lentejuelas
  ctx.fillStyle = metal || hilo;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 16; j++) {
      if ((i + j) % 2) continue;
      ctx.beginPath();
      ctx.arc((i * 16 + 8) * u, (j * 16 + 8) * u, 1.9 * u, 0, 7);
      ctx.fill();
    }
  }
}

function crearTela() {
  const n = 512;
  const lienzos = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: n, height: n }));
  const [mapa, brillo] = lienzos.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });
  mapa.colorSpace = THREE.SRGBColorSpace;
  // G = aspereza, B = metal
  dibujarTela(lienzos[1].getContext('2d'), n, { fondo: 'rgb(0,120,20)', hilo: 'rgb(0,70,235)', detalle: 'rgb(0,110,40)' });
  const material = new THREE.MeshPhysicalMaterial({
    map: mapa, metalnessMap: brillo, roughnessMap: brillo, metalness: 1, roughness: 1,
    sheen: 0.35, sheenRoughness: 0.4, side: THREE.DoubleSide,
  });
  return {
    material,
    pintar(fondo, hilo, detalle) {
      dibujarTela(lienzos[0].getContext('2d'), n, { fondo, hilo, detalle });
      mapa.needsUpdate = true;
      material.sheenColor.set(fondo);
    },
  };
}

/* ───────────── Ayudas de geometría ───────────── */

function torno(puntos, { seg = 20, sz = 1, sx = 1, ru = 2, rv = 1 } = {}) {
  const p = puntos[0][1] > puntos.at(-1)[1] ? [...puntos].reverse() : puntos;
  const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(max(r, 0.0001), y)), seg);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  return g.scale(sx, 1, sz);
}
const bola = (r, x, y, z, ex = 1, ey = 1, ez = 1, seg = 14) =>
  new THREE.SphereGeometry(r, seg, max(6, floor(seg * 0.7))).scale(ex, ey, ez).translate(x, y, z);

// Pliegues de pollera: el radio ondula con el ángulo, más fuerte hacia el ruedo.
function plisar(g, n, fuerza, rMin, rMax) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    const k = 1 + fuerza * suave((r - rMin) / (rMax - rMin)) * sin(a * n);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  g.computeVertexNormals();
  return g;
}

/* ───────────── Piezas del traje ───────────── */

function crearPiezas() {
  const piezas = { m: {}, f: {} };
  const poner = (sexo, tipo, material, ...geos) => {
    const t = (piezas[sexo][tipo] ??= {});
    (t[material] ??= []).push(...geos);
  };

  // — Comunes: cabeza —
  for (const s of ['m', 'f']) {
    poner(s, 'cabeza', 'piel',
      bola(0.125, 0, 0.14, 0, 0.9, 1.1, 0.96, 28),
      bola(0.022, 0, 0.125, 0.122, 0.85, 1.15, 1),
      bola(0.028, 0.113, 0.13, 0, 0.45, 1, 0.8), bola(0.028, -0.113, 0.13, 0, 0.45, 1, 0.8),
      torno([[0.055, -0.07], [0.05, 0.06]]));
    for (const l of [1, -1]) {
      poner(s, 'cabeza', 'blanco', bola(0.021, l * 0.044, 0.155, 0.106, 1.15, 0.85, 0.5));
      poner(s, 'cabeza', 'negro',
        bola(0.0125, l * 0.044, 0.155, 0.1155, 1, 1.15, 0.5),
        new THREE.BoxGeometry(0.044, 0.008, 0.012).rotateZ(l * (s === 'm' ? 0.12 : -0.12)).translate(l * 0.045, 0.188, 0.109));
    }
    // sonrisa
    poner(s, 'cabeza', 'labio',
      new THREE.TorusGeometry(0.034, s === 'f' ? 0.0075 : 0.0065, 6, 16, PI * 0.8)
        .rotateZ(PI * 1.1).rotateX(0.28).translate(0, 0.106, 0.116));
    // pelo
    poner(s, 'cabeza', 'negro',
      new THREE.SphereGeometry(0.134, 24, 16, 0, PI * 2, 0, PI * 0.56).scale(0.93, 1.06, 0.98).rotateX(-0.5).translate(0, 0.145, -0.008));
  }

  // — Varón: torso —
  const torsoM = [[0.15, -0.16], [0.18, -0.08], [0.212, 0.04], [0.205, 0.13], [0.15, 0.2], [0.07, 0.235]];
  poner('m', 'pecho', 'tela', torno(torsoM, { sz: 0.7, ru: 4, rv: 2, seg: 32 }));
  poner('m', 'pecho', 'oro', torno([[0.068, 0.215], [0.085, 0.235], [0.088, 0.285], [0.07, 0.285]], { sz: 0.95 }));
  // pechera de lentejuelas en V
  poner('m', 'pecho', 'tela2', bola(0.13, 0, 0.065, 0.075, 1, 1.1, 0.66, 24));
  for (const l of [1, -1]) {
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = l * 0.148 * (1 - t * 0.97), y = 0.19 - t * 0.27;
      poner('m', 'pecho', 'oro', bola(0.0145, x, y, 0.7 * 0.212 * Math.sqrt(max(0, 1 - (x / 0.235) ** 2)) + 0.012 + 0.014 * sin(t * PI), 1, 1, 0.8, 8));
    }
    // hombreras aladas con flecos
    const ala = (g) => g.rotateZ(l * 0.26).translate(l * 0.25, 0.19, 0);
    poner('m', 'pecho', 'tela2', ala(torno([[0.02, 0.05], [0.1, 0.038], [0.16, 0.005], [0.165, -0.012], [0.02, -0.01]], { sz: 0.92, sx: 1.05 })));
    poner('m', 'pecho', 'tela', ala(torno([[0.02, 0.09], [0.07, 0.075], [0.112, 0.035], [0.02, 0.03]], { sz: 0.92 })));
    poner('m', 'pecho', 'oro',
      ala(new THREE.TorusGeometry(0.164, 0.011, 8, 28).rotateX(PI / 2).scale(1.05, 1, 0.92).translate(0, -0.004, 0)),
      ala(new THREE.TorusGeometry(0.11, 0.008, 6, 24).rotateX(PI / 2).scale(1, 1, 0.92).translate(0, 0.036, 0)),
      ala(bola(0.022, 0, 0.095, 0)));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * PI * 2;
      poner('m', 'pecho', 'oro', ala(new THREE.ConeGeometry(0.009, 0.05, 5).rotateX(PI).translate(cos(a) * 0.17, -0.034, sin(a) * 0.15)));
    }
  }
  // faja
  poner('m', 'cadera', 'tela', torno([[0.125, -0.12], [0.168, -0.06], [0.17, 0.02], [0.16, 0.1]], { sz: 0.78, ru: 4 }));
  poner('m', 'cadera', 'oro',
    torno([[0.17, 0.0], [0.184, 0.01], [0.184, 0.028], [0.17, 0.035]], { sz: 0.8 }),
    torno([[0.165, 0.1], [0.18, 0.108], [0.18, 0.122], [0.16, 0.13]], { sz: 0.8 }),
    bola(0.052, 0, 0.066, 0.138, 1.15, 0.9, 0.3, 20));
  poner('m', 'cadera', 'tela2', torno([[0.172, 0.03], [0.176, 0.065], [0.17, 0.105]], { sz: 0.8, ru: 4, rv: 0.4, seg: 28 }));

  // — Varón: brazos con vuelos —
  poner('m', 'brazo', 'tela', torno([[0.05, 0.05], [0.1, 0.015], [0.112, -0.04], [0.076, -0.085], [0.104, -0.12], [0.072, -0.165], [0.092, -0.2], [0.05, -0.27]], { ru: 2, rv: 1.4 }));
  poner('m', 'brazo', 'oro', torno([[0.07, -0.078], [0.083, -0.087], [0.07, -0.096]]), torno([[0.065, -0.158], [0.079, -0.167], [0.065, -0.176]]));
  poner('m', 'antebrazo', 'tela', torno([[0.03, 0.045], [0.056, 0.01], [0.06, -0.05], [0.05, -0.14], [0.046, -0.18]], { rv: 0.8 }));
  poner('m', 'antebrazo', 'tela2', torno([[0.046, -0.13], [0.06, -0.15], [0.084, -0.215], [0.05, -0.2]], { rv: 0.3 }));
  poner('m', 'antebrazo', 'oro', new THREE.TorusGeometry(0.083, 0.007, 6, 18).rotateX(PI / 2).translate(0, -0.214, 0));
  const mano = () => [bola(0.05, 0, -0.045, 0, 0.75, 1.15, 1), bola(0.019, 0, -0.035, 0.05, 1, 1.5, 1),
    bola(0.042, 0, -0.09, 0.008, 0.6, 1, 1.05)];
  poner('m', 'mano', 'blanco', ...mano());
  // látigo del caporal
  poner('m', 'latigo', 'oro', new THREE.CylinderGeometry(0.011, 0.014, 0.2, 8).rotateX(PI / 2).translate(0, -0.065, 0.04));
  poner('m', 'latigo', 'negro', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    [0, -0.045, 0.14], [0.01, -0.06, 0.26], [0.02, -0.2, 0.34], [0, -0.33, 0.26], [-0.02, -0.38, 0.14]].map((p) => new THREE.Vector3(...p))), 24, 0.007, 6));

  // — Varón: piernas y botas con cascabeles —
  poner('m', 'pantorrilla', 'tela', bola(0.084, 0, 0.0, 0.004, 1, 1, 1, 16));
  poner('m', 'muslo', 'tela', torno([[0.05, 0.07], [0.094, 0.03], [0.102, -0.06], [0.088, -0.22], [0.082, -0.36], [0.07, -0.46]], { ru: 2, rv: 1.8 }));
  for (const l of [1, -1]) {
    poner('m', 'muslo', 'oro', new THREE.CapsuleGeometry(0.009, 0.32, 3, 6).rotateZ(-l * 0.045).translate(l * 0.09, -0.17, 0));
  }
  const bota = [[0.05, -0.42], [0.053, -0.36], [0.07, -0.24], [0.078, -0.12], [0.088, -0.02], [0.1, 0.035], [0.082, 0.035]];
  poner('m', 'pantorrilla', 'bota', torno(bota));
  poner('m', 'pantorrilla', 'oro', new THREE.TorusGeometry(0.098, 0.009, 6, 20).rotateX(PI / 2).translate(0, 0.033, 0));
  const radioBota = (y) => mezcla(0.055, 0.086, (y + 0.36) / 0.34);
  for (let f = 0; f < 5; f++) {
    const y = -0.045 - f * 0.068, r = radioBota(y) + 0.012;
    poner('m', 'pantorrilla', 'tela2', torno([[r - 0.012, y + 0.024], [r - 0.002, y + 0.016], [r - 0.002, y + 0.01], [r - 0.012, y + 0.006]], { rv: 0.05 }));
    for (let i = 0; i < 9; i++) {
      const a = ((i + (f % 2) / 2) / 9) * PI * 2;
      poner('m', 'pantorrilla', 'oro', bola(0.0195, cos(a) * r, y - 0.008, sin(a) * r, 1, 1, 1, 6));
    }
  }
  const pie = (tacon) => [
    bola(0.055, 0, -0.045, 0.07, 0.82, 0.62, 1.75, 16),
    bola(0.05, 0, -0.01, 0.0, 0.95, 1.1, 1.1, 14),
    new THREE.CylinderGeometry(tacon ? 0.03 : 0.042, tacon ? 0.022 : 0.04, 0.06, 12).translate(0, -0.055, -0.018)];
  poner('m', 'pie', 'bota', ...pie(false));

  // — Sombrero del caporal —
  const inclinar = (g) => g.rotateX(-0.1).translate(0, 0.232, -0.012);
  poner('m', 'cabeza', 'tela', inclinar(torno([[0.11, -0.016], [0.2, -0.022], [0.262, 0.012], [0.268, 0.024], [0.2, -0.008], [0.128, 0.004], [0.124, 0.06], [0.112, 0.115], [0.08, 0.13], [0, 0.118]], { seg: 32, ru: 4, rv: 2 })));
  poner('m', 'cabeza', 'oro',
    inclinar(new THREE.TorusGeometry(0.266, 0.009, 6, 36).rotateX(PI / 2).translate(0, 0.019, 0)),
    inclinar(torno([[0.126, 0.006], [0.134, 0.012], [0.133, 0.038], [0.124, 0.044]])),
    inclinar(bola(0.026, 0, 0.065, 0.118, 1, 1, 0.4)));

  // — Mujer: torso —
  poner('f', 'pecho', 'tela', torno([[0.118, -0.18], [0.125, -0.1], [0.152, 0.01], [0.158, 0.06], [0.145, 0.13], [0.1, 0.19], [0.06, 0.215]], { sz: 0.8, ru: 3, rv: 2, seg: 32 }));
  poner('f', 'pecho', 'tela2', torno([[0.1, 0.183], [0.15, 0.13], [0.178, 0.085], [0.158, 0.1]], { sz: 0.86, ru: 4, rv: 0.4, seg: 28 }));
  poner('f', 'pecho', 'oro',
    torno([[0.056, 0.2], [0.07, 0.213], [0.064, 0.245], [0.054, 0.245]]),
    new THREE.TorusGeometry(0.177, 0.0065, 6, 32).rotateX(PI / 2).scale(1, 1, 0.86).translate(0, 0.086, 0));
  for (let i = 0; i < 6; i++) poner('f', 'pecho', 'oro', bola(0.011, 0, 0.055 - i * 0.04, 0.131 - i * 0.0055, 1, 1, 0.7, 8));

  // — Mujer: mangas abombadas —
  poner('f', 'brazo', 'tela2', torno([[0.03, 0.065], [0.085, 0.045], [0.125, -0.01], [0.122, -0.075], [0.08, -0.13], [0.05, -0.14]], { seg: 28, ru: 3, rv: 1.3 }));
  poner('f', 'brazo', 'tela', torno([[0.05, -0.12], [0.07, -0.135], [0.1, -0.18], [0.045, -0.155]], { ru: 2, rv: 0.4 }));
  poner('f', 'brazo', 'oro', new THREE.TorusGeometry(0.098, 0.006, 6, 20).rotateX(PI / 2).translate(0, -0.178, 0));
  poner('f', 'brazo', 'piel', torno([[0.042, -0.13], [0.037, -0.25], [0.02, -0.275]]));
  poner('f', 'antebrazo', 'piel', torno([[0.015, 0.035], [0.036, 0.01], [0.037, -0.05], [0.027, -0.21]]));
  poner('f', 'antebrazo', 'oro', torno([[0.029, -0.15], [0.039, -0.157], [0.037, -0.19], [0.028, -0.196]]));
  poner('f', 'mano', 'piel', ...mano().map((g) => g.scale(0.72, 0.8, 0.72)));

  // — Pollera con enaguas —
  const perfil = [[0.128, 0.075], [0.15, 0.045], [0.215, 0.0], [0.295, -0.075], [0.355, -0.16], [0.392, -0.235]];
  const falda = (pts, o) => plisar(torno(pts, { seg: 108, ...o }), 18, 0.055, 0.14, 0.39);
  poner('f', 'falda', 'tela', falda(perfil, { ru: 8, rv: 2 }));
  poner('f', 'falda', 'oro',
    falda([[0.394, -0.222], [0.403, -0.235], [0.402, -0.252], [0.39, -0.255]]),
    falda([[0.353, -0.145], [0.364, -0.16], [0.367, -0.172], [0.358, -0.175]]),
    torno([[0.125, 0.06], [0.138, 0.066], [0.136, 0.088], [0.122, 0.092]]));
  poner('f', 'falda', 'tela2', falda([[0.368, -0.176], [0.392, -0.225], [0.396, -0.222], [0.373, -0.172]], { ru: 10, rv: 0.2 }));
  poner('f', 'falda', 'blanco',
    plisar(torno([[0.16, 0.0], [0.29, -0.12], [0.365, -0.272]], { seg: 108 }), 24, 0.07, 0.14, 0.36),
    plisar(torno([[0.13, -0.02], [0.24, -0.15], [0.315, -0.285]], { seg: 108 }), 20, 0.08, 0.12, 0.32));
  poner('f', 'cadera', 'tela', torno([[0.03, -0.14], [0.13, -0.1], [0.15, -0.02], [0.12, 0.08]], { sz: 0.85 }));

  // — Mujer: piernas —
  poner('f', 'muslo', 'piel', torno([[0.04, 0.06], [0.082, 0.02], [0.086, -0.08], [0.068, -0.27], [0.055, -0.4], [0.05, -0.47]]));
  poner('f', 'pantorrilla', 'piel', torno([[0.02, 0.05], [0.053, 0.01], [0.055, -0.06]]));
  poner('f', 'pantorrilla', 'tela2', torno([[0.04, -0.42], [0.042, -0.35], [0.06, -0.2], [0.064, -0.1], [0.069, -0.045], [0.056, -0.045]], { rv: 1.2 }));
  poner('f', 'pantorrilla', 'oro',
    new THREE.TorusGeometry(0.066, 0.008, 6, 20).rotateX(PI / 2).translate(0, -0.046, 0),
    ...Array.from({ length: 9 }, (_, i) => bola(0.014, cos(i * 0.7) * 0.07, -0.075, sin(i * 0.7) * 0.07, 1, 1, 1, 8)));
  poner('f', 'pie', 'tela2', ...pie(true).map((g) => g.scale(0.84, 1, 0.9)));

  // — Sombrero y trenzas —
  const ladear = (g) => g.rotateZ(-0.09).rotateX(-0.08).translate(0.008, 0.245, -0.008);
  poner('f', 'cabeza', 'tela', ladear(torno([[0.1, -0.014], [0.16, -0.018], [0.196, 0.006], [0.2, 0.016], [0.155, -0.004], [0.116, 0.004], [0.113, 0.055], [0.092, 0.098], [0.05, 0.118], [0, 0.122]], { seg: 30, ru: 4, rv: 2 })));
  poner('f', 'cabeza', 'oro',
    ladear(new THREE.TorusGeometry(0.199, 0.007, 6, 32).rotateX(PI / 2).translate(0, 0.012, 0)),
    ladear(torno([[0.114, 0.006], [0.123, 0.012], [0.121, 0.032], [0.112, 0.038]])));
  poner('f', 'cabeza', 'rosa', ladear(bola(0.03, 0.1, 0.045, 0.072, 1, 1, 0.7)), ladear(bola(0.02, 0.118, 0.03, 0.045)));
  poner('f', 'cabeza', 'oro', bola(0.014, 0.11, 0.085, 0.02), bola(0.014, -0.11, 0.085, 0.02));
  for (let i = 0; i < 9; i++) {
    poner('f', 'trenza', 'negro', bola(0.027 - i * 0.001, (i % 2 ? 1 : -1) * 0.006, -0.018 - i * 0.033, 0, 1.05, 0.95, 0.9, 10));
  }
  poner('f', 'trenza', 'rosa', bola(0.027, 0, -0.32, 0, 1, 0.8, 1, 10));
  poner('f', 'trenza', 'tela2', torno([[0.012, -0.325], [0.022, -0.36], [0.034, -0.41]], { rv: 0.3 }));

  // Une todo lo que comparte hueso y material
  for (const s of ['m', 'f']) {
    for (const t of Object.keys(piezas[s])) {
      for (const m of Object.keys(piezas[s][t])) piezas[s][t][m] = mergeGeometries(piezas[s][t][m]);
    }
  }
  return piezas;
}

/* ───────────── Esqueleto ───────────── */

function crearEsqueleto(sexo, escala) {
  const raiz = new THREE.Group();
  const h = {};
  const hueso = (nombre, padre, x, y, z = 0) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    padre.add(o);
    return (h[nombre] = o);
  };
  const f = sexo === 'f';
  hueso('cadera', raiz, 0, 1);
  hueso('pecho', h.cadera, 0, 0.29);
  hueso('cabeza', h.pecho, 0, f ? 0.265 : 0.3);
  if (f) hueso('falda', h.cadera, 0, 0.05);
  for (const [n, l] of [['I', 1], ['D', -1]]) {
    hueso('brazo' + n, h.pecho, l * (f ? 0.168 : 0.225), f ? 0.13 : 0.15);
    hueso('antebrazo' + n, h['brazo' + n], 0, -0.265);
    hueso('mano' + n, h['antebrazo' + n], 0, f ? -0.205 : -0.215);
    hueso('muslo' + n, h.cadera, l * (f ? 0.075 : 0.088), -0.04);
    hueso('pantorrilla' + n, h['muslo' + n], 0, -0.44);
    hueso('pie' + n, h['pantorrilla' + n], 0, -0.42);
    if (f) hueso('trenza' + n, h.cabeza, l * 0.095, 0.06, -0.045);
  }
  raiz.scale.setScalar(escala);
  return { raiz, h };
}

/* ───────────── Coreografía ─────────────
   Frases de 8 pulsos. Cada una define cuánto sube la patada, los brazos, etc. */
const FRASES = [
  { patada: 1, brazos: 0, lado: 0 },
  { patada: 0.75, brazos: 0.25, lado: 1 },
  { patada: 0.35, brazos: 1, lado: 0 },
  { patada: 1, brazos: 0.5, lado: 0, giro: 1 },
];

function estadoCoreografia(p) {
  const n = floor(p / 8), t = p - n * 8;
  const a = FRASES[(((n - 1) % 4) + 4) % 4], b = FRASES[((n % 4) + 4) % 4];
  const k = suave(t / 1.5);
  return {
    patada: mezcla(a.patada, b.patada, k),
    brazos: mezcla(a.brazos, b.brazos, k),
    lado: b.lado ? sin((t / 8) * PI * 2) * 0.35 : 0,
    giro: b.giro ? suave((t - 4) / 3.4) * PI * 2 : 0,
  };
}

const _v = new THREE.Vector3();

function posar(b, pulso, salto) {
  const { h, raiz } = b;
  const p = pulso + b.desfase;
  const c = estadoCoreografia(p);
  const s = sin(p * PI);
  const kI = max(0, s), kD = max(0, -s);
  // adelanto de la rodilla: flexiona al subir, estira al patear
  const adelanto = sin(p * PI + 0.75);
  const rI = max(0, adelanto), rD = max(0, -adelanto);
  const rebote = abs(s);

  raiz.position.set(b.x + c.lado * (b.sexo === 'm' ? 1 : -1), 0, b.z);
  raiz.rotation.y = b.mira + c.giro * b.sentido;

  if (b.sexo === 'm') {
    const amp = c.patada;
    for (const [n, l, k, r] of [['I', 1, kI, rI], ['D', -1, kD, rD]]) {
      const apoyo = l > 0 ? kD : kI;
      h['muslo' + n].rotation.set(-1.5 * k * amp - 0.16 - 0.1 * apoyo, 0, l * (0.1 + 0.3 * k * amp));
      h['pantorrilla' + n].rotation.x = 0.28 + 1.35 * r * (0.35 + 0.65 * amp) * (k > 0 ? 1 : 0.35);
      h['pie' + n].rotation.x = mezcla(-0.12, 0.45, k);
      // brazos: abiertos y al contratiempo; en la frase "arriba" se levantan
      const contra = l * s;
      h['brazo' + n].rotation.set(
        mezcla(-0.35 + 0.75 * contra, -0.25, c.brazos), 0,
        l * mezcla(0.85 + 0.35 * abs(s), 2.25 + 0.2 * s * l, c.brazos));
      h['antebrazo' + n].rotation.set(mezcla(-1.25 - 0.35 * contra, -0.35, c.brazos), 0, l * mezcla(0.25, 0.55, c.brazos));
      h['mano' + n].rotation.x = 0.3 * s;
    }
    h.cadera.rotation.set(0.06, s * 0.2, s * 0.06);
    h.pecho.rotation.set(0.1 - 0.16 * rebote * amp, -s * 0.34, -s * 0.13);
    h.cabeza.rotation.set(-0.06 + 0.06 * rebote, s * 0.16, s * 0.07);
  } else {
    const cad = sin(p * PI + 0.3);
    for (const [n, l, k, r] of [['I', 1, kI, rI], ['D', -1, kD, rD]]) {
      h['muslo' + n].rotation.set(-0.62 * k - 0.12, 0, l * 0.04 - cad * 0.13);
      h['pantorrilla' + n].rotation.x = 0.2 + 0.95 * r * (k > 0 ? 1 : 0.3);
      h['pie' + n].rotation.x = 0.1 + 0.3 * k;
    }
    // una mano en la cintura y la otra saludando; cambian cada frase
    const cambio = suave(((p / 8) % 1) * 6);
    const par = (floor(p / 8) % 2 + 2) % 2;
    const arribaI = mezcla(1 - par, par, cambio);
    for (const [n, l, arriba] of [['I', 1, arribaI], ['D', -1, 1 - arribaI]]) {
      const u = max(arriba, c.brazos);
      h['brazo' + n].rotation.set(mezcla(0.35, -0.3, u), 0, l * mezcla(0.95, 2.1 + 0.16 * s, u));
      h['antebrazo' + n].rotation.set(mezcla(-0.55, -0.35, u), 0, l * mezcla(-1.75, 0.6 + 0.3 * sin(p * PI + 1), u));
      h['mano' + n].rotation.set(0, 0, l * 0.35 * sin(p * PI * 2) * u);
    }
    h.cadera.rotation.set(0.04, s * 0.24, cad * 0.17);
    h.pecho.rotation.set(-0.04, -s * 0.2, -cad * 0.2);
    h.cabeza.rotation.set(0, s * 0.18, cad * 0.12);
    // la pollera llega tarde y se abre con el giro
    const vuelo = b.giroPrevio === undefined ? 0 : min(1, abs(c.giro - b.giroPrevio) * 8);
    b.giroPrevio = c.giro;
    b.vuelo = mezcla(b.vuelo || 0, vuelo, 0.12);
    h.falda.rotation.set(0.1 * sin(p * PI * 2 - 0.9), 0, -cad * 0.1 - 0.16 * sin(p * PI - 0.9));
    const abre = 1 + 0.05 * abs(sin(p * PI - 0.5)) + 0.13 * b.vuelo;
    h.falda.scale.set(abre, 1 - 0.3 * b.vuelo, abre);
    for (const [n, l] of [['I', 1], ['D', -1]]) {
      h['trenza' + n].rotation.set(0.24 + 0.1 * rebote, 0, l * 0.18 - 0.28 * sin(p * PI - 0.8) + l * 0.5 * b.vuelo);
    }
  }

  // Apoya en el suelo el pie más bajo y añade el saltito
  h.cadera.position.y = 1;
  raiz.updateMatrixWorld(true);
  const ySuelo = (o) => min(_v.set(0, -0.08, 0.14).applyMatrix4(o.matrixWorld).y, _v.set(0, -0.085, -0.02).applyMatrix4(o.matrixWorld).y);
  const bajo = min(ySuelo(h.pieI), ySuelo(h.pieD));
  const brinco = (b.sexo === 'm' ? 0.075 * c.patada : 0.03) * sin(rebote * PI * 0.5) ** 2;
  raiz.position.y = -bajo + brinco + salto * (b.sexo === 'm' ? 0.55 : 0.34);
  raiz.updateMatrixWorld(true);
}

/* ───────────── Tropa ───────────── */

// [sexo, x, z, mira]
const FORMACION = [
  ['m', -0.72, 0.95, 0.12], ['f', 0.72, 1.0, -0.14],
  ['f', -2.15, -0.5, 0.16], ['m', 2.15, -0.5, -0.16],
  ['m', 0, -1.15, 0],
  ['m', -3.5, -1.9, 0.2], ['f', -1.35, -2.3, 0.06], ['f', 1.35, -2.3, -0.06], ['f', 3.5, -1.9, -0.2],
  ['f', -4.9, -3.4, 0.25], ['m', -2.6, -3.9, 0.1], ['m', 2.6, -3.9, -0.1], ['m', 4.9, -3.4, -0.25],
];

export function crearTropa({ ligera = false } = {}) {
  const grupo = new THREE.Group();
  const tela = crearTela(), tela2 = crearTela();
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const materiales = {
    tela: tela.material, tela2: tela2.material,
    oro: std({ color: '#ffbe3d', metalness: 1, roughness: 0.24 }),
    piel: std({ color: '#a8633d', roughness: 0.62 }),
    negro: std({ color: '#120c10', roughness: 0.68 }),
    bota: std({ color: '#fff6ee', roughness: 0.3 }),
    blanco: std({ color: '#fffaf5', roughness: 0.7, side: THREE.DoubleSide }),
    labio: std({ color: '#a11230', roughness: 0.5 }),
    rosa: std({ color: '#ff3b7f', roughness: 0.5 }),
  };

  const bailarines = (ligera ? FORMACION.slice(0, 9) : FORMACION).map(([sexo, x, z, mira], i) => ({
    sexo, x, z, mira, sentido: x < 0 ? 1 : -1, desfase: i < 2 ? 0 : sin(i * 7.3) * 0.035,
    ...crearEsqueleto(sexo, (sexo === 'm' ? 1 : 0.95) * (1 + sin(i * 3.7) * 0.018)),
  }));

  const piezas = crearPiezas();
  const mallas = [];
  for (const sexo of ['m', 'f']) {
    const del = bailarines.filter((b) => b.sexo === sexo);
    for (const [tipo, porMaterial] of Object.entries(piezas[sexo])) {
      const nodos = del.flatMap(({ h }) =>
        tipo === 'latigo' ? [h.manoD] : h[tipo] ? [h[tipo]] : [h[tipo + 'I'], h[tipo + 'D']]);
      for (const [mat, geo] of Object.entries(porMaterial)) {
        const malla = new THREE.InstancedMesh(geo, materiales[mat], nodos.length);
        malla.castShadow = true;
        malla.receiveShadow = true;
        malla.frustumCulled = false;
        malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        grupo.add(malla);
        mallas.push({ malla, nodos });
      }
    }
  }

  return {
    grupo,
    vestir(i) {
      const t = TRAJES[i];
      tela.pintar(t.base, t.bordado, t.segundo);
      tela2.pintar(t.segundo, t.bordado, t.base);
    },
    bailar(pulso, salto = 0) {
      for (const b of bailarines) posar(b, pulso, salto);
      for (const { malla, nodos } of mallas) {
        for (let i = 0; i < nodos.length; i++) malla.setMatrixAt(i, nodos[i].matrixWorld);
        malla.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
