/**
 * Astro Configuration
 *
 * Main configuration file for the Astro site. Defines build settings, integrations,
 * environment variables schema, image optimization, and markdown processing.
 *
 * Configuration Sections:
 * - Output mode: Static site generation (SSG)
 * - Integrations: MDX for rich content, Sitemap for SEO
 * - Environment variables: Type-safe schema with defaults
 * - Image optimization: Sharp-based processing with responsive sizes
 * - Markdown: Syntax highlighting with Shiki
 *
 * Setup:
 * 1. Copy .env.example to .env
 * 2. Set SITE_URL and other environment variables
 * 3. Run `npm run dev` for development or `npm run build` for production
 *
 * @see https://astro.build/config
 */

import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import icon from 'astro-icon';
import elixirHeex from '@shikijs/langs/elixir-heex';
import lpcGrammar, { lpcdocGrammar } from '@gesslar/lpc-language-tmgrammar-hl';
import lpmlGrammar from '@gesslar/lpml-language-tmgrammar-hl';
import { createReadStream, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Load environment variables from .env file
 *
 * Uses Vite's loadEnv to read environment variables at build time.
 * Falls back to 'production' if NODE_ENV is not set.
 */
const { SITE_URL } = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), '');

/**
 * Extra languages for code blocks
 *
 * Expressive Code (through Starlight) highlights the fenced code blocks, and
 * these are the grammars Shiki's bundle does not hand it.
 *
 * - markdown: lpcdoc includes rules from the Markdown grammar
 * - elixir-heex: Markdown embeds Elixir, whose grammar asks for elixir-heex.
 *   Shiki ships that grammar outside its bundled list, so every `markdown`
 *   block warned that it could not be found.
 * - LPC, with lpcdoc for Markdown inside its doc comments
 * - LPML: the grammar's name is "LPML", so the alias is what lets a block
 *   say `lpml`
 */
const codeLangs = [
  'markdown',
  ...elixirHeex,
  lpcGrammar,
  lpcdocGrammar,
  { ...lpmlGrammar, aliases: ['lpml'] },
];

/**
 * Where a build leaves the search index
 */
const pagefindDir = fileURLToPath(new URL('./dist/pagefind/', import.meta.url));

/**
 * Content types of the index's files. Everything else in the index is binary.
 */
const pagefindTypes = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

/**
 * Serves the last build's search index under `astro dev`
 *
 * Starlight builds the Pagefind index only in `astro build`, so the dev server
 * has nothing at /pagefind. This hands it the index the last build left in
 * dist, which makes search work in dev against the pages as they were built.
 * With no build yet, the request falls through and the search dialog says so.
 *
 * @returns {import('vite').Plugin} The Vite plugin
 */
const pagefindInDev = () => ({
  name: 'pagefind-in-dev',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/pagefind', (req, res, next) => {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      const file = join(pagefindDir, decodeURIComponent(pathname));
      const isFile =
        file.startsWith(pagefindDir) &&
        statSync(file, { throwIfNoEntry: false })?.isFile();

      if (!isFile) return next();

      res.setHeader('Content-Type', pagefindTypes[extname(file)] ?? 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      // A build can replace the file between the check above and the read.
      createReadStream(file)
        .on('error', () => {
          if (!res.headersSent) res.statusCode = 404;
          res.end();
        })
        .pipe(res);
    });
  },
});

/**
 * Astro configuration object
 *
 * Defines all build-time settings, integrations, and optimizations for the site.
 *
 * @see https://astro.build/config
 */
export default defineConfig({
  /**
   * Output mode: Static Site Generation (SSG)
   *
   * Generates static HTML files at build time for optimal performance
   * and hosting flexibility. All pages are pre-rendered.
   */
  output: 'static',

  /**
   * HTML whitespace handling
   *
   * Astro 7 changed the default to 'jsx', which strips the whitespace between
   * inline elements. `true` keeps the output this site was written against.
   */
  compressHTML: true,

  /**
   * Scoped style strategy
   *
   * Starlight used to force 'where' and stopped at 0.43, which raises the
   * specificity of every scoped rule. 'where' keeps the cascade this site's
   * styles were written against.
   */
  scopedStyleStrategy: 'where',

  /**
   * Astro integrations
   *
   * - MDX: Enables MDX support for rich content authoring with JSX components
   * - Sitemap: Automatically generates sitemap.xml for search engines
   */
  integrations: [
    starlight({
      title: 'gesslar.online',
      disable404Route: true,
      expressiveCode: { shiki: { langs: codeLangs } },
    }),
    icon(),
    mdx(),
    sitemap(),
  ],

  /**
   * Vite plugins
   *
   * - pagefindInDev: lets search work under `astro dev`, from the last build
   */
  vite: {
    plugins: [pagefindInDev()],
  },

  /**
   * Site URL
   *
   * Base URL for the site, loaded from SITE_URL environment variable.
   * Required for:
   * - Sitemap generation
   * - Canonical URLs
   * - Open Graph tags
   * - RSS feeds
   *
   * Set SITE_URL in your .env file (e.g., https://example.com)
   */
  site: SITE_URL || 'https://gesslar.online',

  /**
   * Environment variables schema (Astro v5+)
   *
   * Defines type-safe environment variables with validation and defaults.
   * All variables are client-side accessible and public.
   *
   * Categories:
   * - Site: URL, language, title, description
   * - Author: Name, title, bio, email, location
   * - Social: GitHub, LinkedIn, Twitter, Mastodon, Bluesky
   */
  env: {
    schema: {
      // Site configuration
      SITE_URL: envField.string({ context: 'client', access: 'public', default: 'https://example.com' }),
      SITE_LANGUAGE: envField.string({ context: 'client', access: 'public', default: 'en' }),
      SITE_TITLE: envField.string({ context: 'client', access: 'public', default: 'Professional Portfolio' }),
      SITE_DESCRIPTION: envField.string({ context: 'client', access: 'public', default: 'Engineering leader specializing in system architecture, technical decision-making, and delivering measurable business impact.' }),

      // Author information
      SITE_AUTHOR_NAME: envField.string({ context: 'client', access: 'public', default: 'Your Name' }),
      SITE_AUTHOR_TITLE: envField.string({ context: 'client', access: 'public', default: 'Senior Software Engineer' }),
      SITE_AUTHOR_BIO: envField.string({ context: 'client', access: 'public', default: 'Engineering leader focused on solving complex technical challenges through thoughtful architecture and pragmatic trade-off analysis.' }),
      SITE_AUTHOR_EMAIL: envField.string({ context: 'client', access: 'public', default: 'hello@example.com' }),
      SITE_AUTHOR_LOCATION: envField.string({ context: 'client', access: 'public', default: '' }),

      // Social media links (empty string = hidden)
      SOCIAL_GITHUB: envField.string({ context: 'client', access: 'public', default: '' }),
      SOCIAL_LINKEDIN: envField.string({ context: 'client', access: 'public', default: '' }),
      SOCIAL_TWITTER: envField.string({ context: 'client', access: 'public', default: '' }),
      SOCIAL_MASTODON: envField.string({ context: 'client', access: 'public', default: '' }),
      SOCIAL_BLUESKY: envField.string({ context: 'client', access: 'public', default: '' }),
    },
  },

  /**
   * Image optimization configuration
   *
   * Uses Astro's built-in Sharp-based image service for automatic optimization.
   *
   * Features:
   * - Automatic format conversion (AVIF, WebP, PNG, JPEG)
   * - Responsive image generation with srcset
   * - Build-time optimization for static images
   * - Memory-safe processing with pixel limits
   *
   * The limitInputPixels setting prevents memory issues when processing
   * very large images (~16K x 16K pixels maximum).
   */
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
      config: {
        // Limit concurrent image processing to avoid memory issues
        limitInputPixels: 268402689, // ~16K x 16K pixels
      }
    },
    // Remote image patterns (currently empty - add patterns as needed)
    remotePatterns: [],
  },

  /**
   * Markdown configuration
   *
   * Configures markdown processing and syntax highlighting.
   *
   * Shiki Configuration:
   * - Theme: GitHub Dark for consistent code highlighting
   * - Wrap: Enables line wrapping for long code lines
   */
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true
    }
  }
});
