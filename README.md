# Sangre Real Caporales Santa Rosa

Página web de la agrupación, hecha con [Astro](https://astro.build) y Three.js.

## Cambiar el contenido

| Qué | Dónde |
|---|---|
| Nombre, WhatsApp, redes, música, ensayos, historia | `src/sitio.ts` |
| Avisos | un archivo por aviso en `src/content/avisos/` |
| Rifas, polladas, ensayos | un archivo por actividad en `src/content/actividades/` |
| Fotos | la imagen en `src/content/fotos/` y su título en `src/content/recuerdos.yaml` |

Para publicar algo nuevo, copia un archivo parecido y cámbiale los datos. Borra la línea
`ejemplo: true` para quitar la etiqueta «Ejemplo». El `tipo` de actividad puede ser `rifa`,
`pollada`, `ensayo` u `otro`. Las actividades con fecha pasada se archivan solas.

## Ver la página en tu computadora

```sh
npm install
npm run dev
```

## Publicar en Vercel

Importa el repositorio en Vercel. Detecta Astro sin configurar nada y, desde entonces,
cada `git push` a `main` actualiza la página.

## El 3D

- `src/scripts/bailarines.js`: modelos, trajes (`TRAJES`) y coreografía (`FRASES`)
- `src/scripts/escena.js`: plaza, templo, luces, cohetes y cámara
- `src/scripts/sonido.js`: bombo y cascabeles
