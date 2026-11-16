/**
 * Embed snippets for the /embed/<slug>/ pages — shared by the "Embed this
 * calculator" box on each tool page and the /free-calculator-widgets/ hub so
 * the two never drift. Fixed height with max-width so it degrades on phones.
 *
 * The credit line under the iframe tells a reader where the calculator comes
 * from. It is not there to pass ranking credit, so its link carries
 * rel="nofollow": Google's spam policies count links embedded in widgets that
 * are distributed across sites as link spam, and this snippet is exactly that —
 * one piece of HTML handed to many sites. (It shipped as a plain followed link,
 * described here as "the real backlink", until 2026-11-11.)
 */
import { SITE } from '../../site.config';

export const EMBED_HEIGHT = 760;

/** "/sss-contribution-table/" → "sss-contribution-table" (also the OG card and embed page slug). */
export function pageSlug(pagePath: string): string {
  return pagePath.replace(/\//g, '');
}

export function embedUrl(pagePath: string): string {
  return `${SITE.url}/embed/${pageSlug(pagePath)}/`;
}

export function embedSnippet(pagePath: string, title: string): string {
  return (
    `<iframe src="${embedUrl(pagePath)}" title="${title} – AyTool" width="100%" height="${EMBED_HEIGHT}" style="max-width:720px;border:0" loading="lazy"></iframe>\n` +
    `<p><a href="${SITE.url}${pagePath}" rel="nofollow">${title}</a> by AyTool</p>`
  );
}
