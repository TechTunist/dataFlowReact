import { renderHook, act } from '@testing-library/react';
import { useWorkbenchDerivedSeries } from './useWorkbenchDerivedSeries';

describe('useWorkbenchDerivedSeries', () => {
  const s1 = [
    { time: '2020-01-01', value: 100 },
    { time: '2020-01-02', value: 110 },
    { time: '2020-01-03', value: 120 },
  ];
  const s2 = [
    // Starts later than s1, includes an explicit 0 value
    { time: '2020-01-02', value: 0 },
    { time: '2020-01-03', value: 20 },
  ];

  const seriesMap = { S1: s1, S2: s2 };
  const makeHook = () =>
    renderHook(() =>
      useWorkbenchDerivedSeries({
        getRawSeriesData: (id) => seriesMap[id] || [],
        ensureSeriesLoaded: jest.fn(),
        mgmt: {
          setActiveDerivedSeries: jest.fn(),
          setSnackbar: jest.fn(),
        },
      })
    );

  test('does not emit corrupt points before Series 2 starts, and preserves zero values for + - *', () => {
    const { result } = makeHook();

    let added;
    act(() => {
      added = result.current.computeDerivedData(s1, s2, '+');
    });

    expect(added).toEqual([
      { time: '2020-01-02', value: 110 },
      { time: '2020-01-03', value: 140 },
    ]);

    let multiplied;
    act(() => {
      multiplied = result.current.computeDerivedData(s1, s2, '*');
    });

    expect(multiplied).toEqual([
      { time: '2020-01-02', value: 0 },
      { time: '2020-01-03', value: 2400 },
    ]);
  });

  test('skips division by zero cleanly while computing valid ratios', () => {
    const { result } = makeHook();

    let divided;
    act(() => {
      divided = result.current.computeDerivedData(s1, s2, '/');
    });

    expect(divided).toEqual([{ time: '2020-01-03', value: 6 }]);
  });
});
