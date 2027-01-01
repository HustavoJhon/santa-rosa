// Bombo y cascabeles sintetizados, a tiempo con los bailarines.
// Si hay un archivo de música en src/sitio.ts, se reproduce ese archivo.
import { BPM } from './escena.js';

// [pulso dentro del compás, instrumento, fuerza]
const COMPAS = [
  [0, 'bombo', 1], [0.5, 'cascabel', 0.7], [0.75, 'bombo', 0.45],
  [1, 'bombo', 0.75], [1.5, 'cascabel', 0.7],
  [2, 'bombo', 1], [2.5, 'cascabel', 0.7], [2.75, 'bombo', 0.45],
  [3, 'bombo', 0.75], [3.25, 'bombo', 0.4], [3.5, 'cascabel', 1], [3.5, 'bombo', 0.55],
];

export function crearSonido(obtenerPulso, archivo) {
  let sonando = false;

  if (archivo) {
    const audio = new Audio(archivo);
    audio.loop = true;
    return {
      async alternar() {
        sonando = !sonando;
        if (sonando) await audio.play(); else audio.pause();
        return sonando;
      },
    };
  }

  let ctx, salida, ruido, reloj, hasta = 0;

  function preparar() {
    ctx = new AudioContext();
    const compresor = ctx.createDynamicsCompressor();
    salida = ctx.createGain();
    salida.gain.value = 0.6;
    salida.connect(compresor).connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const golpes = {
    bombo(t, f) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(128, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.13);
      g.gain.setValueAtTime(f, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      o.connect(g).connect(salida);
      o.start(t);
      o.stop(t + 0.4);
    },
    cascabel(t, f) {
      // tres sacudidas muy seguidas: el rebote de la bota
      for (const [dt, k] of [[0, 1], [0.035, 0.6], [0.08, 0.35]]) {
        const s = ctx.createBufferSource(), a = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = ruido;
        a.type = 'bandpass';
        a.frequency.value = 7200;
        a.Q.value = 3.5;
        g.gain.setValueAtTime(0.55 * f * k, t + dt);
        g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.09);
        s.connect(a).connect(g).connect(salida);
        s.start(t + dt);
        s.stop(t + dt + 0.1);
      }
    },
  };

  function programar() {
    const ahora = obtenerPulso(), limite = ahora + 0.6;
    hasta = Math.max(hasta, ahora);
    for (let c = Math.floor(hasta / 4); c * 4 < limite; c++) {
      for (const [p, nombre, f] of COMPAS) {
        const pulso = c * 4 + p;
        if (pulso >= hasta && pulso < limite) golpes[nombre](ctx.currentTime + ((pulso - ahora) * 60) / BPM, f);
      }
    }
    hasta = limite;
  }

  document.addEventListener('visibilitychange', () => {
    if (!sonando) return;
    if (document.hidden) { clearInterval(reloj); ctx.suspend(); }
    else { ctx.resume(); reloj = setInterval(programar, 100); }
  });

  return {
    async alternar() {
      if (!ctx) preparar();
      sonando = !sonando;
      if (sonando) {
        await ctx.resume();
        programar();
        reloj = setInterval(programar, 100);
      } else {
        clearInterval(reloj);
        await ctx.suspend();
      }
      return sonando;
    },
  };
}
