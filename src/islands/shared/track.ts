/**
 * Use the same gtag command queue as BaseLayout. The site has no GTM
 * container to translate a plain {event, tool} object into a GA4 hit.
 * Only a static tool ID is allowed, never inputs, amounts or search terms.
 */
const fired = new Set<string>();

export function trackCalculatorUse(tool: string): void {
  if (typeof window === 'undefined' || fired.has(tool)) return;
  const { gtag } = window as Window & {
    gtag?: (command: 'event', event: 'calculator_use', params: { tool: string }) => void;
  };
  if (typeof gtag !== 'function') return;
  fired.add(tool);
  gtag('event', 'calculator_use', { tool });
}
