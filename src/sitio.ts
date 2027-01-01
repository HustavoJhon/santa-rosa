// ════════════════════════════════════════════════════════
//  DATOS DE LA AGRUPACIÓN: cambia lo que está entre comillas
// ════════════════════════════════════════════════════════
export const sitio = {
  nombre: 'Sangre Real Caporales Santa Rosa',
  corto: 'Sangre Real',
  oficial: 'Asociación Folclórica Sangre Real Caporales Santa Rosa',
  lugar: 'San Sebastián, Cusco',

  // Con código de país y sin espacios ni «+». Ejemplo: '51984123456'
  // Mientras esté vacío, los botones de WhatsApp salen desactivados.
  whatsapp: '',

  // Pega el enlace completo. Las que queden vacías no se muestran.
  redes: {
    Facebook: 'https://www.facebook.com/profile.php?id=100078426213262',
    Instagram: '',
    TikTok: '',
    YouTube: '',
  },

  // Música propia (opcional): pon el archivo en la carpeta «public»
  // y escribe aquí su nombre, por ejemplo '/saya.mp3'.
  // Vacío = suenan bombo y cascabeles al ritmo de los bailarines.
  musica: '',

  // Ensayos: qué días, a qué hora y dónde
  ensayos: 'Escríbenos y te contamos los días, la hora y el lugar de ensayo.',

  // Cuando escribas tu historia, borra «ejemplo: true» de cada parte.
  historia: [
    {
      titulo: 'Cómo empezamos',
      texto: 'Cuenta aquí quiénes fundaron la agrupación, en qué año y qué los animó a bailar para Santa Rosa.',
      ejemplo: true,
    },
    {
      titulo: 'La primera vez en la plaza',
      texto: 'Cuenta aquí cómo fue la primera entrada en la plaza de San Sebastián: cuántos eran, qué traje llevaban y quién los acompañó.',
      ejemplo: true,
    },
    {
      // Fuente: Municipalidad de San Sebastián y perucaporal.com
      titulo: 'Entrada de danzas, enero de 2025',
      texto: 'El sábado 25 de enero de 2025 bailamos en la gran entrada en honor al Patrón San Sebastián, por la avenida Cusco hasta la plaza. También somos parte de la Asociación de Caporales del Cusco.',
      ejemplo: false,
    },
    {
      titulo: 'La familia de hoy',
      texto: 'Cuenta aquí cuántos son ahora, quiénes dirigen los bloques y qué sueñan para la próxima fiesta.',
      ejemplo: true,
    },
  ],
};

export const enlaceWhatsapp = (mensaje: string) =>
  sitio.whatsapp ? `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(mensaje)}` : undefined;
