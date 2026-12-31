/**
 * Prose Utility
 *
 * Renders the prose fields of an artefact's frontmatter (`problem`, `outcome`)
 * from Markdown to HTML, so they can carry links, emphasis and inline code.
 *
 * Paragraphs:
 * - The fields are written as YAML folded scalars (`>`) or plain scalars, and
 *   both fold a blank line in the source down to a single newline.
 * - Every newline in the parsed value is therefore a paragraph break.
 *
 * Inline HTML is passed through, as it is in the MDX body. The content is the
 * site's own.
 *
 * Where a field is read by machines and not shown (structured data), the same
 * text is available with the markup taken out.
 *
 * @module prose
 */

import { micromark } from "micromark";

/**
 * Renders a frontmatter prose field to HTML
 *
 * @param text - The field's value, as Markdown
 * @returns HTML, one `<p>` per paragraph
 *
 * @example
 * renderProse("I opened an [issue](https://example.com).\nNo reply yet.");
 * // returns: '<p>I opened an <a href="https://example.com">issue</a>.</p>\n<p>No reply yet.</p>\n'
 */
export function renderProse(text: string): string {
  const paragraphs = text.trim().replace(/\n+/g, "\n\n");

  return micromark(paragraphs, { allowDangerousHtml: true });
}

/**
 * The entities micromark writes into text, and the characters they stand for
 *
 * `&amp;` is last, so that an escaped entity in the source (`&amp;lt;`) comes
 * out as the text it was (`&lt;`) and is decoded once.
 */
const ENTITIES: [RegExp, string][] = [
  [/&lt;/g, "<"],
  [/&gt;/g, ">"],
  [/&quot;/g, '"'],
  [/&amp;/g, "&"],
];

/**
 * An HTML comment, or a tag
 *
 * A quoted attribute value is taken whole, so a `>` inside one
 * (`<span title="a > b">`) does not end the tag early. A `<` in the text
 * itself never starts a match: micromark has already written it as `&lt;`.
 */
const MARKUP = /<!--[\s\S]*?-->|<(?:"[^"]*"|'[^']*'|[^'">])*>/g;

/**
 * Reduces a frontmatter prose field to plain text
 *
 * Renders the field, then drops the tags and keeps the words, so a link
 * leaves its text behind and its address out. Paragraphs join with a space.
 *
 * @param text - The field's value, as Markdown
 * @returns The text alone, on one line
 *
 * @example
 * plainProse("I opened an [issue](https://example.com).\nNo reply yet.");
 * // returns: "I opened an issue. No reply yet."
 */
export function plainProse(text: string): string {
  const words = renderProse(text)
    .replace(MARKUP, "")
    .replace(/\s+/g, " ")
    .trim();

  return ENTITIES.reduce(
    (result, [entity, character]) => result.replace(entity, character),
    words,
  );
}
