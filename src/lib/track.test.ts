import { expect, it, vi } from 'vitest';
import { trackCalculatorUse } from '../islands/shared/track';

it('queues one GA4 command per calculator with just its tool identifier', () => {
  const dataLayer: IArguments[] = [];
  vi.stubGlobal('window', {dataLayer});
  try {
    trackCalculatorUse('prc-schedule-search');
    trackCalculatorUse('prc-schedule-search');
    expect(dataLayer.map(event => Array.from(event))).toEqual([
      ['event', 'calculator_use', { tool: 'prc-schedule-search' }],
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});
