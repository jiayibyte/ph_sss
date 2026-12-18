import { expect, it, vi } from 'vitest';
import { trackCalculatorUse } from '../islands/shared/track';

it('queues one GA4 command per calculator with just its tool identifier', () => {
  const gtag = vi.fn();
  vi.stubGlobal('window', {gtag});
  try {
    trackCalculatorUse('prc-schedule-search');
    trackCalculatorUse('prc-schedule-search');
    expect(gtag.mock.calls).toEqual([
      ['event', 'calculator_use', { tool: 'prc-schedule-search' }],
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});
