import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const avisos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/avisos' }),
  schema: z.object({
    titulo: z.string(),
    fecha: z.coerce.date(),
    importante: z.boolean().default(false),
    ejemplo: z.boolean().default(false),
  }),
});

const actividades = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/actividades' }),
  schema: z.object({
    titulo: z.string(),
    tipo: z.enum(['rifa', 'pollada', 'ensayo', 'otro']),
    fecha: z.coerce.date(),
    hora: z.string(),
    lugar: z.string(),
    precio: z.string(),
    ejemplo: z.boolean().default(false),
  }),
});

const recuerdos = defineCollection({
  loader: file('./src/content/recuerdos.yaml'),
  schema: ({ image }) => z.object({
    foto: image(),
    titulo: z.string(),
    cuando: z.string().optional(),
    ejemplo: z.boolean().default(false),
  }),
});

export const collections = { avisos, actividades, recuerdos };
