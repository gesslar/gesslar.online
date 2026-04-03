/**
 * Content Collections Configuration
 *
 * Defines all content collections for the site with their schemas and validation rules.
 * Uses Astro's Content Collections API with Zod for type-safe content management.
 *
 * Collections:
 * - artefacts: Case studies with structured narrative format
 * - writing: Blog posts and articles
 * - uses: Tools, stack, and environment documentation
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
  loader: glob({ pattern: '**/*.mdx', base: './src/content/artefacts' }),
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

    /** Artefact status */
    status: z.enum(['completed', 'ongoing', 'archived']).default('completed'),

    /** Custom sort order (lower numbers first) */
    order: z.number().optional(),

    /** Related artefact slugs for cross-referencing */
    relatedArtefacts: z.array(z.string()).optional(),
  }),
});

/**
 * Writing (Blog) Collection
 *
 * Blog posts and technical articles with MDX support.
 *
 * Features:
 * - Draft mode for unpublished content
 * - Publish and update dates
 * - Optional tags for categorization
 */
const writingCollection = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/writing' }),
  schema: z.object({
    /** Article title */
    title: z.string(),

    /** Article description for SEO and previews */
    description: z.string(),

    /** Original publication date */
    publishDate: z.coerce.date(),

    /** Last updated date (optional) */
    updatedDate: z.coerce.date().optional(),

    /** Tags for categorization */
    tags: z.array(z.string()).optional(),

    /** Whether the article is a draft (hidden from production) */
    draft: z.boolean().default(false),
  }),
});

/**
 * Uses Collection
 *
 * Documentation of tools, technologies, and environment used in development workflow.
 *
 * Features:
 * - Three categories (tools, stack, environment)
 * - Items with name, description, and optional URL
 * - Custom order for intentional presentation
 */
const usesCollection = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/uses' }),
  schema: z.object({
    /** Category for grouping */
    category: z.enum(['tools', 'stack', 'environment']),

    /** List of items in this category */
    items: z.array(z.object({
      name: z.string(),
      description: z.string(),
      url: z.url().optional(),
    })),

    /** Sort order within category */
    order: z.number(),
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
  writing: writingCollection,
  uses: usesCollection,
};
