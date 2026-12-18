/**
 * Use the same gtag command queue as BaseLayout. The site has no GTM
 * container to translate a plain {event, tool} object into a GA4 hit.
 * Only a static tool ID is allowed, never inputs, amounts or search terms.
 */
const fired = new Set<string>();

function gtag(_command: 'event', _event: 'calculator_use', _params: { tool: string }): void {
  const w = window as Window & { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(arguments);
}

export function trackCalculatorUse(tool: string): void {
  if (typeof window === 'undefined' || fired.has(tool)) return;
  fired.add(tool);
  gtag('event', 'calculator_use', { tool });
}
