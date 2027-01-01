/**
 * Content Collections Configuration
 *
 * Defines all content collections for the site with their schemas and validation rules.
 * Uses Astro's Content Collections API with Zod for type-safe content management.
 *
 * Collections:
 * - artefacts: Case studies with structured narrative format
 *
 * All collections use the glob loader to read MDX files from their respective directories.
 * Schemas enforce data structure and provide TypeScript types throughout the application.
 *
 * @module content.config
 */

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod'

/**
 * Artefacts (Case Studies) Collection
 *
 * Structured case studies following a narrative format: Description → Problem →
 * Constraints → Approach → Tech Stack → Impact → Learnings.
 *
 * Features:
 * - Required narrative sections for consistent storytelling
 * - Impact metrics (quantitative and qualitative)
 * - Featured flag for homepage showcase
 * - Optional custom order for manual curation
 */
const artefactsCollection = defineCollection({
  loader: glob({
    pattern: '**/*.mdx',
    base: './src/content/artefacts',
    // A page's address is its file name in lower case, dots included, so
    // schema.gesslar.dev.mdx is /artefacts/schema.gesslar.dev. The default
    // would strip the dots.
    generateId: ({ entry }) => entry.replace(/\.mdx$/, '').toLowerCase(),
  }),
  schema: z.object({
    /** Artefact title */
    title: z.string(),

    /** Year the artefact was completed */
    year: z.number(),

    /** URLs of the artefact */
    urls: z.array(z.object({
      href: z.url(),
      icon: z.string(),
      label: z.string().optional(),
    })).optional(),

    /** Problem being addressed */
    problem: z.string(),

    /** Brief summary of outcomes */
    description: z.string(),

    /** Detailed outcome narrative */
    outcome: z.string(),

    /** Frustration level before the artefact (0-100) */
    frustration: z.number().min(0).max(100).optional(),

    /** Satisfaction level with the outcome (0-100) */
    satisfaction: z.number().min(0).max(100).optional(),

    /** Tools, technologies, and techniques used */
    tools: z.array(z.string()),

    /** Domain areas the artefact belongs to (e.g., "MUD", "DevOps", "Automation") */
    domains: z.array(z.string()).optional(),

    /** Whether to feature on homepage */
    featured: z.boolean().default(false),

    /** Whether the artefact is on the site; false leaves out its card and its page */
    active: z.boolean().default(true),

    /** Artefact status */
    status: z.enum(['completed', 'ongoing', 'archived']).default('completed'),

    /** Custom sort order (lower numbers first) */
    order: z.number().optional(),

    /** Related artefact slugs for cross-referencing */
    relatedArtefacts: z.array(z.string()).optional(),
  }),
});

/**
 * Export all collections
 *
 * This object is used by Astro to register all content collections
 * and generate TypeScript types for type-safe content queries.
 */
export const collections = {
  artefacts: artefactsCollection,
};
