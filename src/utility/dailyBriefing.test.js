import {
  BRIEFING_VISIT_KEY,
  buildDailyBriefing,
  buildHeadline,
  commitBriefingVisit,
  dayOfYear,
  diffSnapshots,
  fearGreedLabel,
  formatSignedPct,
  formatUsd,
  pctChangeFrom,
  pickDiscoveryChart,
  pickSignalCharts,
  readBriefingVisitState,
  riskBandLabel,
  seriesPointDaysAgo,
} from './dailyBriefing';

function makeBtcSeries({ n = 420, start = '2024-01-01', startPrice = 40000, dailyReturn = 0.001 } = {}) {
  const startDate = new Date(`${start}T00:00:00Z`);
  const data = [];
  let price = startPrice;
  for (let i = 0; i < n; i += 1) {
    const d = new Date(startDate.getTime() + i * 86400000);
    price *= 1 + dailyReturn;
    data.push({
      time: d.toISOString().split('T')[0],
      value: price,
    });
  }
  return data;
}

function memoryStorage(initial = {}) {
  const store = { ...initial };
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    _store: store,
  };
}

describe('dailyBriefing helpers', () => {
  test('dayOfYear is stable for ISO dates', () => {
    expect(dayOfYear('2026-01-01')).toBe(1);
    expect(dayOfYear('2026-09-04')).toBeGreaterThan(240);
  });

  test('seriesPointDaysAgo walks back by calendar days', () => {
    const series = [
      { time: '2026-09-01', value: 100 },
      { time: '2026-09-02', value: 110 },
      { time: '2026-09-04', value: 120 },
    ];
    expect(seriesPointDaysAgo(series, 0).value).toBe(120);
    expect(seriesPointDaysAgo(series, 2).time).toBe('2026-09-02');
  });

  test('pctChangeFrom uses the prior close', () => {
    const series = [
      { time: '2026-09-01', value: 100 },
      { time: '2026-09-02', value: 110 },
    ];
    expect(pctChangeFrom(series, 1)).toBeCloseTo(10, 5);
  });

  test('fearGreedLabel and riskBandLabel cover extremes', () => {
    expect(fearGreedLabel(12)).toBe('Extreme Fear');
    expect(fearGreedLabel(80)).toBe('Extreme Greed');
    expect(riskBandLabel(0.12)).toBe('Deep value');
    expect(riskBandLabel(0.95)).toBe('Euphoria');
  });

  test('formatters', () => {
    expect(formatUsd(112345)).toMatch(/\$112,345/);
    expect(formatSignedPct(2.34)).toBe('+2.3%');
    expect(formatSignedPct(-1)).toBe('-1.0%');
  });
});

describe('pickSignalCharts / discovery', () => {
  test('low risk suggests risk colour and DCA', () => {
    const picks = pickSignalCharts({ risk01: 0.2, fearGreed: 40, daysLeft: 200 });
    expect(picks.map((p) => p.to)).toEqual(expect.arrayContaining(['/risk-color', '/dynamic-dca']));
  });

  test('late cycle window suggests market cycles', () => {
    const picks = pickSignalCharts({ daysLeft: 20, risk01: 0.5, fearGreed: 50 });
    expect(picks[0].to).toBe('/market-cycles');
    expect(picks[0].why).toMatch(/nearly spent/i);
  });

  test('mid-late window uses calmer market-cycles copy', () => {
    const picks = pickSignalCharts({ daysLeft: 40, risk01: 0.5, fearGreed: 50 });
    expect(picks[0].to).toBe('/market-cycles');
    expect(picks[0].why).toMatch(/late in the typical post-top window/i);
  });

  test('quiet tape still returns two fallbacks', () => {
    const picks = pickSignalCharts({ risk01: 0.5, fearGreed: 50, rsiDaily: 50, daysLeft: 180, mayer: 1.2, change7d: 1 });
    expect(picks).toHaveLength(2);
  });

  test('discovery rotates and skips excluded paths', () => {
    const a = pickDiscoveryChart(0, []);
    const b = pickDiscoveryChart(1, []);
    expect(a.to).not.toBe(b.to);
    const skipped = pickDiscoveryChart(0, [a.to]);
    expect(skipped.to).not.toBe(a.to);
  });
});

describe('headline + snapshot diff', () => {
  test('headline mentions late bottom window', () => {
    expect(buildHeadline({ daysLeft: 12, risk01: 0.4, fearGreed: 40 })).toMatch(/12 days left/i);
  });

  test('headline mentions extreme fear', () => {
    expect(buildHeadline({ daysLeft: 200, risk01: 0.5, fearGreed: 18 })).toMatch(/extreme fear/i);
  });

  test('headline mentions accumulation without a broken sentence', () => {
    expect(buildHeadline({ daysLeft: 200, risk01: 0.18, fearGreed: 20 })).toMatch(
      /accumulation tape \(risk 0\.18, extreme fear\)/i
    );
  });

  test('diffSnapshots reports meaningful moves only', () => {
    const items = diffSnapshots(
      { btcPrice: 110000, fearGreed: 40, risk01: 0.4, daysLeft: 36 },
      { btcPrice: 100000, fearGreed: 40, risk01: 0.4, daysLeft: 37 }
    );
    expect(items.map((i) => i.id)).toEqual(expect.arrayContaining(['btc', 'cycle']));
    expect(items.find((i) => i.id === 'fg')).toBeUndefined();
  });
});

describe('visit memory', () => {
  test('first visit has no lastVisit; next day promotes the session', () => {
    const storage = memoryStorage();
    const first = commitBriefingVisit({ btcPrice: 100, fearGreed: 40 }, '2026-09-03', storage);
    expect(first).toBeNull();
    const second = commitBriefingVisit({ btcPrice: 110, fearGreed: 45 }, '2026-09-04', storage);
    expect(second.date).toBe('2026-09-03');
    expect(second.snapshot.btcPrice).toBe(100);
    const sameDay = commitBriefingVisit({ btcPrice: 111, fearGreed: 46 }, '2026-09-04', storage);
    expect(sameDay.date).toBe('2026-09-03');
    expect(readBriefingVisitState(storage).sessionSnapshot.btcPrice).toBe(111);
    expect(storage._store[BRIEFING_VISIT_KEY]).toBeTruthy();
  });
});

describe('buildDailyBriefing', () => {
  test('produces a ready brief with look-today charts from BTC history', () => {
    const btcData = makeBtcSeries({ n: 430, start: '2025-07-01', startPrice: 100000, dailyReturn: -0.002 });
    const fearAndGreedData = btcData.map((p, i) => ({
      time: p.time,
      value: String(20 + (i % 10)),
    }));
    const brief = buildDailyBriefing({
      btcData,
      fearAndGreedData,
      lastVisit: {
        date: '2026-08-01',
        snapshot: { btcPrice: 200000, fearGreed: 80, risk01: 0.9, daysLeft: 80 },
      },
    });
    expect(brief.ready).toBe(true);
    expect(brief.headline).toBeTruthy();
    expect(brief.readings.btcPrice).toBeGreaterThan(0);
    expect(brief.lookToday.length).toBeGreaterThanOrEqual(2);
    expect(brief.lookToday.some((c) => c.kind === 'discovery')).toBe(true);
    expect(brief.snapshot.asOf).toBeTruthy();
  });

  test('empty data is not ready and still returns a headline', () => {
    const brief = buildDailyBriefing({});
    expect(brief.ready).toBe(false);
    expect(brief.headline).toBeTruthy();
    expect(brief.lookToday.length).toBeGreaterThan(0);
  });

  test('dominance stored as 0-1 is shown as a percentage', () => {
    const btcData = makeBtcSeries({ n: 220, start: '2026-01-01' });
    const brief = buildDailyBriefing({
      btcData,
      dominanceData: [{ time: '2026-09-04', btc: 0.54 }],
    });
    expect(brief.readings.dominance).toBeCloseTo(54, 5);
  });
});
