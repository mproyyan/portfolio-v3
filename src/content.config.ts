import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const garden = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/garden' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    planted: z.coerce.date(),
    tended: z.coerce.date().optional(),
    stage: z.enum(['seedling', 'budding', 'evergreen']).default('seedling'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    summary: z.string(),
    year: z.string(),
    role: z.string(),
    stack: z.array(z.string()).default([]),
    url: z.string().optional(),
    linkLabel: z.string().optional(),
    repo: z.string().optional(),
    images: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    order: z.number().default(99),
  }),
});

export const collections = { garden, projects };
