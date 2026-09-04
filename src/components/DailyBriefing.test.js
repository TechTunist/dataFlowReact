import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import DailyBriefing from './DailyBriefing';

jest.mock('../hooks/useChartData', () => {
  const btcData = Array.from({ length: 420 }, (_, i) => {
    const d = new Date(Date.UTC(2025, 6, 1 + i));
    return {
      time: d.toISOString().split('T')[0],
      value: 90000 * Math.pow(0.999, i),
    };
  });
  return {
    useChartData: () => ({
      btcData,
      fearAndGreedData: [{ time: btcData[btcData.length - 1].time, value: '22' }],
      latestFearAndGreed: { value: 22, value_classification: 'Extreme Fear' },
      dominanceData: [{ time: btcData[btcData.length - 1].time, btc: 55 }],
    }),
    useChartDataActions: () => ({
      fetchBtcData: jest.fn(),
      fetchFearAndGreedData: jest.fn(),
      fetchLatestFearAndGreed: jest.fn(),
      fetchDominanceData: jest.fn(),
    }),
  };
});

jest.mock('../hooks/useIsMobile', () => () => false);

const theme = createTheme({ palette: { mode: 'dark' } });

describe('DailyBriefing', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('shows since-last-visit chips when yesterday is stored', () => {
    window.localStorage.setItem(
      'cryptological_briefing_visit_v1',
      JSON.stringify({
        sessionDate: '2026-08-01',
        sessionSnapshot: { btcPrice: 40000, fearGreed: 80, risk01: 0.9, daysLeft: 80 },
        lastVisit: null,
      })
    );
    render(
      <MemoryRouter>
        <ThemeProvider theme={theme}>
          <DailyBriefing />
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/BTC \+48\.0%/)).toBeInTheDocument();
    expect(screen.getByText(/F&G -58/)).toBeInTheDocument();
  });

  test('renders today\'s brief with stats and look-today charts', () => {
    render(
      <MemoryRouter>
        <ThemeProvider theme={theme}>
          <DailyBriefing />
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/today's brief/i)).toBeInTheDocument();
    expect(screen.getByText(/look at these today/i)).toBeInTheDocument();
    expect(screen.getAllByText(/fear & greed/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/btc risk/i)).toBeInTheDocument();
    const opens = screen.getAllByRole('link', { name: /open/i });
    expect(opens.length).toBeGreaterThanOrEqual(2);
    expect(opens[0]).toHaveAttribute('href');
  });
});
