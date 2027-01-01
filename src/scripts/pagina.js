const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Portada 3D: se carga aparte para que el texto aparezca al instante ── */
async function portada() {
  const canvas = $('#escena');
  try {
    const [{ iniciarPortada }, { crearSonido }] = await Promise.all([import('./escena.js'), import('./sonido.js')]);
    const escena = iniciarPortada(canvas);
    canvas.classList.add('lista');
    $('#controles').hidden = false;
    $$('input[name=traje]').forEach((r) => r.addEventListener('change', () => escena.vestir(+r.value)));
    escena.vestir(+($('input[name=traje]:checked')?.value ?? 0));
    const boton = $('#sonido');
    const sonido = crearSonido(escena.pulso, boton.dataset.musica);
    boton.addEventListener('click', async () => {
      const si = await sonido.alternar().catch(() => false);
      boton.setAttribute('aria-pressed', si);
      boton.textContent = si ? 'Quitar música' : 'Poner música';
    });
  } catch (error) {
    // Sin WebGL queda la imagen fija de fondo
    console.warn('No se pudo iniciar la escena 3D', error);
    canvas.remove();
  }
}
portada();

/* ── Fechas: cuenta para el 30 de agosto y actividades pasadas ── */
const hoy = new Date();
const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
{
  let fiesta = new Date(dia.getFullYear(), 7, 30);
  if (fiesta < dia) fiesta = new Date(dia.getFullYear() + 1, 7, 30);
  const faltan = Math.round((fiesta - dia) / 864e5);
  const cuenta = $('#cuenta');
  cuenta.textContent = faltan === 0 ? '¡Hoy es el día de Santa Rosa!'
    : `${faltan === 1 ? 'Falta 1 día' : `Faltan ${faltan} días`} para el 30 de agosto, día de Santa Rosa`;
  cuenta.hidden = false;
}
for (const t of $$('#tarjetas .tarjeta')) {
  const [a, m, d] = t.dataset.fecha.split('-').map(Number);
  if (new Date(a, m - 1, d) < dia) {
    $('.pie', t)?.remove();
    $('#pasadas .tarjetas').prepend(t);
    $('#pasadas').hidden = false;
  }
}
$('#sin-actividades').hidden = $$('#tarjetas .tarjeta').length > 0;

/* ── Ronda de fotos en 3D ── */
{
  const ronda = $('#ronda'), giro = $('.giro', ronda), fotos = $$('.foto', ronda);
  const n = fotos.length, paso = 360 / n;
  let angulo = 0, meta = 0, arrastre = null, visible = false, cuadro = 0, libre = !quieto, actual = -1;

  function pintar() {
    giro.style.setProperty('--a', `${angulo}deg`);
    fotos.forEach((f, i) => {
      const frente = Math.cos(((i * paso + angulo) * Math.PI) / 180);
      f.style.setProperty('--luz', (0.3 + 0.7 * Math.max(0, frente)).toFixed(3));
      f.style.pointerEvents = frente > 0.3 ? '' : 'none';
      f.tabIndex = frente > 0.3 ? 0 : -1;
    });
    const i = ((Math.round(-angulo / paso) % n) + n) % n;
    if (i !== actual) { actual = i; $('#foto-titulo').textContent = fotos[i].dataset.titulo; }
  }
  function bucle() {
    if (libre && !arrastre) meta -= 0.06;
    angulo += (meta - angulo) * (quieto ? 1 : 0.1);
    pintar();
    const sigue = visible && (libre || arrastre || Math.abs(meta - angulo) > 0.02);
    cuadro = sigue ? requestAnimationFrame(bucle) : 0;
  }
  const mover = () => { if (!cuadro) cuadro = requestAnimationFrame(bucle); };
  const ir = (d) => {
    libre = false;
    $('#foto-titulo').ariaLive = 'polite';
    meta = (Math.round(meta / paso) - d) * paso;
    mover();
  };

  if (n) {
    // No anunciar cada foto mientras gira sola
    $('#foto-titulo').ariaLive = 'off';
    pintar();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) mover(); }).observe(ronda);
    $('#foto-antes').addEventListener('click', () => ir(-1));
    $('#foto-despues').addEventListener('click', () => ir(1));
    ronda.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') ir(-1);
      if (e.key === 'ArrowRight') ir(1);
    });
    ronda.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) libre = false; });

    let arrastro = false;
    ronda.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, meta }; arrastro = false; });
    addEventListener('pointermove', (e) => {
      if (!arrastre) return;
      const dx = e.clientX - arrastre.x;
      if (Math.abs(dx) > 6) { arrastro = true; libre = false; }
      if (arrastro) { meta = arrastre.meta + dx * 0.22; mover(); }
    });
    const soltar = () => {
      if (arrastre && arrastro) { meta = Math.round(meta / paso) * paso; mover(); }
      arrastre = null;
    };
    addEventListener('pointerup', soltar);
    addEventListener('pointercancel', soltar);

    const visor = $('#visor');
    fotos.forEach((f) => f.addEventListener('click', () => {
      if (arrastro) return;
      const img = $('img', f), grande = $('img', visor);
      grande.srcset = img.srcset;
      grande.sizes = '92vw';
      grande.src = img.src;
      grande.alt = img.alt;
      $('p', visor).textContent = [f.dataset.titulo, f.dataset.cuando].filter(Boolean).join(', ');
      libre = false;
      visor.showModal();
    }));
    $('#visor-cerrar').addEventListener('click', () => visor.close());
    visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });
  }
}

/* ── Formulario: arma el mensaje y abre WhatsApp ── */
$('#formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  const numero = e.target.dataset.whatsapp;
  if (!numero) return;
  const d = new FormData(e.target);
  const mensaje = `Hola, soy ${d.get('nombre')} y quiero unirme a la familia.\nDónde: ${d.get('bloque')}\nExperiencia: ${d.get('experiencia')}`;
  window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
});
