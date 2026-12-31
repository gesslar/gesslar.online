/**
 * Page Metadata Configuration
 *
 * Centralized SEO metadata for all static pages. Single source of truth
 * for titles and descriptions to ensure consistency across the site.
 *
 * Usage:
 * ```astro
 * ---
 * import BaseLayout from '../layouts/BaseLayout.astro';
 * import SEO from '../components/SEO.astro';
 * import { pagesConfig } from '../pages.config';
 * ---
 *
 * <BaseLayout>
 *   <SEO
 *     slot="head"
 *     title={pagesConfig.artefacts.title}
 *     description={pagesConfig.artefacts.description}
 *   />
 *   <!-- Page content -->
 * </BaseLayout>
 * ```
 *
 * @module pages.config
 */

/**
 * Page metadata interface
 */
interface PageMeta {
  /** Page title (used in browser tab and SEO) */
  title: string;

  /** Page description (used in meta tags and SEO) */
  description: string;

  /** Page heading (displayed as h1, optional - defaults to title) */
  heading?: string;

  /** Page intro text (displayed below heading, optional) */
  intro?: string;
}

/**
 * Pages configuration object
 *
 * Contains metadata for all static pages. Dynamic pages (like individual
 * artefact or article pages) generate their own metadata from content.
 */
export const pagesConfig = {
  /**
   * Home page (/)
   * Note: Home page uses siteConfig for title/description as it represents the site itself
   */
  home: {
    title: 'Home',
    description: 'The personal, technical diary of Brian M. Workman (gesslar), detailing various coding solutions to problems I (he?) discovered.',
  },

  /**
   * Artefacts listing page (/artefacts)
   */
  artefacts: {
    title: 'Artefacts',
    description: 'Detailed case studies showcasing problem spaces, technical decisions around solving them, and the measurable impact across various domains of interest.',
    heading: 'Artefacts',
    intro: "Welcome to the Gesslar Extended Universe: a pile of tools, packages and websites, each one a grudge I held long enough to fix (until I stopped noticing (and then I did more until it was really fixed (this is getting recursive))).",
  },

  /**
   * 0BSD page (/0bsd)
   */
  zeroBsd: {
    title: "0BSD",
    description: "What is 0BSD and why do I use it nearly exclusively?",
    heading: "0BSD",
    intro: "This is going to be a bit ranty..."
  },

  /**
   * Grievances page (/grievances)
   */
  grievances: {
    title: "Grievances",
    description: "Pull requests and issues I have filed in other people's repositories.",
    heading: "Grievances",
    intro: "Every one of these is a grievance I took up with someone else's project: pull requests that landed, ones still waiting, and issues I opened.",
  },

  /**
   * Why page (/why)
   */
  why: {
    title: "Why",
    description: "Why do I do the things that I do?",
    heading: "idk what you want from me, but here's what I got"
  },
} as const;

/**
 * Type export for the pages configuration
 */
export type PagesConfig = typeof pagesConfig;

/**
 * Type export for a single page metadata
 */
export type PageConfig = PageMeta;
