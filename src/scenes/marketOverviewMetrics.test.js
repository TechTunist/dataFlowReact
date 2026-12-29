import { buildMarketOverviewSnapshot, getHeatColor, GAUGE_COLORS } from './marketOverviewMetrics';

function makeDailyBtc(days, startPrice, endPrice) {
  const out = [];
  const start = new Date('2022-01-01T00:00:00Z');
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * 86400 * 1000).toISOString().slice(0, 10);
    const ratio = days > 1 ? i / (days - 1) : 1;
    const value = startPrice + (endPrice - startPrice) * ratio;
    out.push({ time: d, value });
  }
  return out;
}

describe('marketOverviewMetrics', () => {
  test('getHeatColor clamps negative and >100 inputs safely', () => {
    expect(getHeatColor(-25)).toBe(GAUGE_COLORS[0]);
    expect(getHeatColor(0)).toBe(GAUGE_COLORS[0]);
    expect(getHeatColor(150)).toBe(GAUGE_COLORS[GAUGE_COLORS.length - 1]);
  });

  test('marketHeat composite is monotonic (bear bottom is cold, bull top is hot)', () => {
    // Build a 400-day downtrend ending well below 200DMA (Mayer ~0.6), low MVRV (0.9), extreme fear (15)
    const coldBtc = makeDailyBtc(400, 100000, 40000);
    const coldSnapshot = buildMarketOverviewSnapshot({
      btcData: coldBtc,
      mvrvData: coldBtc.map((p) => ({ time: p.time, value: 0.9 })),
      fearAndGreedData: [{ time: coldBtc[coldBtc.length - 1].time, value: 15 }],
    });

    // Build a 400-day strong uptrend ending well above 200DMA (Mayer > 2.1), high MVRV (3.2), extreme greed (90)
    const hotBtc = makeDailyBtc(400, 20000, 200000);
    const hotSnapshot = buildMarketOverviewSnapshot({
      btcData: hotBtc,
      mvrvData: hotBtc.map((p) => ({ time: p.time, value: 3.2 })),
      fearAndGreedData: [{ time: hotBtc[hotBtc.length - 1].time, value: 90 }],
    });

    const coldHeat = coldSnapshot.metrics.find((m) => m.id === 'marketHeat').heat;
    const hotHeat = hotSnapshot.metrics.find((m) => m.id === 'marketHeat').heat;

    expect(coldHeat).not.toBeNull();
    expect(hotHeat).not.toBeNull();
    expect(coldHeat).toBeLessThan(30);
    expect(hotHeat).toBeGreaterThan(75);
    expect(hotHeat).toBeGreaterThan(coldHeat);
  });
});
