/**
 * Today's Brief — why to open Cryptological again today.
 *
 * Charts barely move day to day. This module turns the same series the
 * dashboard already has into a changing headline, last-visit deltas, and a
 * rotating set of charts worth opening. Pure functions; no React / IO except
 * optional localStorage helpers for visit memory.
 */

import { calculateRiskMetric } from './riskMetric';
import { getCycleBottomDaysLeft, getBtcReferenceDate } from './cycleBottomDaysLeft';
import { calculateMayerMultiple, calculateRSI } from '../scenes/marketOverviewMetrics';

export const BRIEFING_VISIT_KEY = 'cryptological_briefing_visit_v1';

const MS_PER_DAY = 86400000;

export const DISCOVERY_CHARTS = [
  {
    to: '/pi-cycle',
    title: 'Pi Cycle Top',
    why: 'The 111/350 SMA cross that has marked prior cycle tops.',
  },
  {
    to: '/puell-multiple',
    title: 'Puell Multiple',
    why: 'Miner revenue vs the yearly average — a classic cycle timer.',
  },
  {
    to: '/logarithmic-regression',
    title: 'Log Regression',
    why: 'Where price sits versus the long-term power-law corridor.',
  },
  {
    to: '/tail-curvature',
    title: 'Tail Curvature',
    why: 'Asymmetric quantiles for the rare dislocation zones under 1%.',
  },
  {
    to: '/running-roi-risk',
    title: 'Running ROI Risk',
    why: '1-year ROI mapped onto historical buy and sell zones.',
  },
  {
    to: '/market-heat-index',
    title: 'Market Heat Index',
    why: 'Tune the weights yourself and see what “hot” actually means.',
  },
  {
    to: '/dynamic-dca',
    title: 'DCA Simulator',
    why: 'Backtest buy/sell rules against this tape versus HODL.',
  },
  {
    to: '/workbench',
    title: 'Workbench',
    why: 'Overlay any series — the most underused tool in the app.',
  },
  {
    to: '/monthly-returns',
    title: 'Monthly Returns',
    why: 'Seasonality is easy to forget until a historically strong month hits.',
  },
  {
    to: '/on-chain-historical-risk',
    title: 'On-Chain Risk',
    why: 'Network-based risk, independent of the price-only metric.',
  },
  {
    to: '/recursive-apex-decay',
    title: 'Recursive Apex Decay',
    why: 'Projects the next floor and peak from prior apex decay.',
  },
  {
    to: '/historical-volatility',
    title: 'Historical Volatility',
    why: 'Vol regimes change the meaning of every other chart.',
  },
  {
    to: '/btc-mvrv-z',
    title: 'MVRV Z-Score',
    why: 'Market vs realized value, z-scored against full history.',
  },
  {
    to: '/bitcoin-floor-echo',
    title: 'Floor Echo',
    why: 'Capitulation confluence that has lined up with prior bottoms.',
  },
  {
    to: '/bitcoin-dominance',
    title: 'Bitcoin Dominance',
    why: 'Whether capital is concentrating in BTC or rotating out.',
  },
];

export function dayOfYear(isoDate) {
  if (!isoDate) return 0;
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 0;
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  return Math.floor((d.getTime() - start) / MS_PER_DAY);
}

export function numericValue(point) {
  if (point == null) return null;
  const raw = typeof point === 'object' ? point.value : point;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function seriesPointDaysAgo(series, daysAgo) {
  if (!series?.length) return null;
  const last = series[series.length - 1];
  if (daysAgo <= 0) return last;
  const lastT = new Date(last.time).getTime();
  if (Number.isNaN(lastT)) return null;
  const target = lastT - daysAgo * MS_PER_DAY;
  for (let i = series.length - 1; i >= 0; i -= 1) {
    const t = new Date(series[i].time).getTime();
    if (!Number.isNaN(t) && t <= target) return series[i];
  }
  return series[0];
}

export function pctChangeFrom(series, daysAgo) {
  const last = series?.[series.length - 1];
  const prev = seriesPointDaysAgo(series, daysAgo);
  const a = numericValue(last);
  const b = numericValue(prev);
  if (a == null || b == null || b === 0) return null;
  return ((a - b) / b) * 100;
}

export function fearGreedLabel(value) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value <= 25) return 'Extreme Fear';
  if (value <= 45) return 'Fear';
  if (value <= 55) return 'Neutral';
  if (value <= 75) return 'Greed';
  return 'Extreme Greed';
}

export function riskBandLabel(risk01) {
  if (risk01 == null || !Number.isFinite(risk01)) return '—';
  if (risk01 <= 0.2) return 'Deep value';
  if (risk01 <= 0.35) return 'Accumulation';
  if (risk01 <= 0.55) return 'Mid-cycle';
  if (risk01 <= 0.75) return 'Elevated';
  if (risk01 <= 0.9) return 'High risk';
  return 'Euphoria';
}

export function formatUsd(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  return `$${n.toLocaleString(undefined, {
    maximumFractionDigits: n >= 1000 ? 0 : 2,
  })}`;
}

export function formatSignedPct(n, digits = 1) {
  if (n == null || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(digits)}%`;
}

export function formatSignedPoints(n, digits = 1, suffix = '') {
  if (n == null || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(digits)}${suffix}`;
}

function latestFearGreedValue(latestFearAndGreed, fearAndGreedData) {
  const fromLatest = numericValue(latestFearAndGreed);
  if (fromLatest != null) return fromLatest;
  if (!fearAndGreedData?.length) return null;
  return numericValue(fearAndGreedData[fearAndGreedData.length - 1]);
}

function latestRisk01(btcData) {
  if (!btcData?.length) return null;
  try {
    const riskArr = calculateRiskMetric(btcData);
    const last = riskArr?.[riskArr.length - 1];
    const r = last?.Risk;
    return Number.isFinite(r) ? r : null;
  } catch {
    return null;
  }
}

function latestMayer(btcData) {
  const series = calculateMayerMultiple(btcData);
  if (!series.length) return null;
  return numericValue(series[series.length - 1]);
}

function latestRsi(btcData, period = 14) {
  const series = calculateRSI(btcData, period);
  if (!series.length) return null;
  return numericValue(series[series.length - 1]);
}

function latestDominance(dominanceData) {
  if (!dominanceData?.length) return null;
  const last = dominanceData[dominanceData.length - 1];
  const raw = last?.btc ?? last?.value;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  // Series is stored as a 0–100 percentage in some caches and 0–1 in others.
  return n <= 1.5 ? n * 100 : n;
}

export function pickDiscoveryChart(dayIndex, excludePaths = []) {
  const exclude = new Set(excludePaths);
  const pool = DISCOVERY_CHARTS.filter((c) => !exclude.has(c.to));
  const source = pool.length ? pool : DISCOVERY_CHARTS;
  const idx = ((dayIndex % source.length) + source.length) % source.length;
  return source[idx];
}

function pushUnique(list, item) {
  if (!item?.to) return;
  if (list.some((existing) => existing.to === item.to)) return;
  list.push(item);
}

export function pickSignalCharts(readings) {
  const picks = [];
  const { risk01, fearGreed, rsiDaily, daysLeft, change7d, mayer } = readings || {};

  if (daysLeft != null && daysLeft <= 60) {
    pushUnique(picks, {
      to: '/market-cycles',
      title: 'Market Cycles',
      why:
        daysLeft <= 21
          ? 'The average top-to-bottom window is nearly spent — overlay prior bears.'
          : 'Late in the typical post-top window — overlay 2018 and 2022 on this path.',
      kind: 'signal',
    });
  }

  if (risk01 != null && risk01 <= 0.35) {
    pushUnique(picks, {
      to: '/risk-color',
      title: 'Risk Colour',
      why: 'Price is in a historically cheap risk band. See where it sits on the map.',
      kind: 'signal',
    });
    pushUnique(picks, {
      to: '/dynamic-dca',
      title: 'DCA Simulator',
      why: 'Low-risk tapes are where buy rules historically earn their keep.',
      kind: 'signal',
    });
  } else if (risk01 != null && risk01 >= 0.8) {
    pushUnique(picks, {
      to: '/risk',
      title: 'Bitcoin Risk',
      why: 'Risk is stretched. Check how long previous cycles spent this high.',
      kind: 'signal',
    });
    pushUnique(picks, {
      to: '/pi-cycle',
      title: 'Pi Cycle Top',
      why: 'High risk plus a Pi Cycle cross has marked prior blow-off tops.',
      kind: 'signal',
    });
  }

  if (fearGreed != null && (fearGreed <= 25 || fearGreed >= 75)) {
    pushUnique(picks, {
      to: '/fear-and-greed-chart',
      title: 'Fear & Greed Chart',
      why:
        fearGreed <= 25
          ? 'Extreme fear often clusters near durable lows. See the full history.'
          : 'Extreme greed is a late-cycle tell. Compare to prior euphoria spikes.',
      kind: 'signal',
    });
  }

  if (rsiDaily != null && (rsiDaily <= 30 || rsiDaily >= 70)) {
    pushUnique(picks, {
      to: '/bitcoin',
      title: 'Bitcoin Price',
      why:
        rsiDaily <= 30
          ? 'Daily RSI is oversold. Context on the raw price chart matters more than the oscillator alone.'
          : 'Daily RSI is stretched. Check whether price is making a new high or stalling.',
      kind: 'signal',
    });
  }

  if (mayer != null && mayer < 0.8) {
    pushUnique(picks, {
      to: '/logarithmic-regression',
      title: 'Log Regression',
      why: 'Mayer Multiple is discounted vs the 200-day. The long-term corridor shows how unusual that is.',
      kind: 'signal',
    });
  } else if (mayer != null && mayer > 2.2) {
    pushUnique(picks, {
      to: '/btc-20-ext',
      title: '20 Week Extension',
      why: 'Price is extended vs the 200-day. The 20-week bubble chart is the next check.',
      kind: 'signal',
    });
  }

  if (change7d != null && Math.abs(change7d) >= 8) {
    pushUnique(picks, {
      to: '/historical-volatility',
      title: 'Historical Volatility',
      why: 'A double-digit week is a regime shift until proven otherwise.',
      kind: 'signal',
    });
  }

  if (!picks.length) {
    pushUnique(picks, {
      to: '/risk-color',
      title: 'Risk Colour',
      why: 'Quiet tape. The colour chart is still the fastest cycle map in the app.',
      kind: 'signal',
    });
    pushUnique(picks, {
      to: '/market-cycles',
      title: 'Market Cycles',
      why: 'Compare this post-top path to 2018 and 2022 while nothing is screaming.',
      kind: 'signal',
    });
  }

  return picks.slice(0, 2);
}

export function buildHeadline(readings) {
  const {
    risk01,
    fearGreed,
    rsiDaily,
    daysLeft,
    change1d,
    change7d,
    btcPrice,
  } = readings || {};

  if (daysLeft != null && daysLeft <= 30) {
    return `Late in the average bottom window — ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.`;
  }
  if (risk01 != null && risk01 <= 0.25) {
    const fg = fearGreed != null ? `, ${fearGreedLabel(fearGreed).toLowerCase()}` : '';
    return `Accumulation tape (risk ${risk01.toFixed(2)}${fg}).`;
  }
  if (risk01 != null && risk01 >= 0.85) {
    return `Stretched: Bitcoin risk ${risk01.toFixed(2)} with ${fearGreedLabel(fearGreed).toLowerCase()}.`;
  }
  if (fearGreed != null && fearGreed <= 25) {
    return `Extreme fear at ${Math.round(fearGreed)} — historically a better tape for patience.`;
  }
  if (fearGreed != null && fearGreed >= 75) {
    return `Greed is back (${Math.round(fearGreed)}). Treat late-cycle tells as live.`;
  }
  if (rsiDaily != null && rsiDaily <= 30) {
    return `Oversold bounce setup: daily RSI ${rsiDaily.toFixed(0)}.`;
  }
  if (rsiDaily != null && rsiDaily >= 70) {
    return `Short-term stretch: daily RSI ${rsiDaily.toFixed(0)}.`;
  }
  if (change7d != null && change7d <= -8) {
    return `Rough week: BTC ${formatSignedPct(change7d)} over 7 days.`;
  }
  if (change7d != null && change7d >= 8) {
    return `Sharp 7-day bounce: BTC ${formatSignedPct(change7d)}.`;
  }
  const band = riskBandLabel(risk01);
  const dayMove = change1d != null ? ` BTC ${formatSignedPct(change1d)} on the day.` : '';
  if (band !== '—') {
    return `${band} tape.${dayMove}`;
  }
  if (btcPrice != null) {
    return `BTC ${formatUsd(btcPrice)}.${dayMove}`;
  }
  return 'Reading the tape…';
}

export function buildSubhead(readings) {
  const parts = [];
  const { daysLeft, daysElapsed, risk01, fearGreed, change7d, rsiDaily } = readings || {};
  if (daysLeft != null) {
    parts.push(
      `${daysElapsed ?? '—'}d since the Oct 2025 top · ${daysLeft}d left on the 370-day average`
    );
  }
  if (risk01 != null) {
    parts.push(`Risk ${risk01.toFixed(2)} (${riskBandLabel(risk01).toLowerCase()})`);
  }
  if (fearGreed != null) {
    parts.push(`Fear & Greed ${Math.round(fearGreed)}`);
  }
  if (change7d != null) {
    parts.push(`7-day ${formatSignedPct(change7d)}`);
  } else if (rsiDaily != null) {
    parts.push(`RSI ${rsiDaily.toFixed(0)}`);
  }
  if (!parts.length) return 'Loading the same signals you already trust, written as a daily check-in.';
  return parts.slice(0, 3).join(' · ');
}

export function diffSnapshots(current, previous) {
  if (!current || !previous) return [];
  const items = [];

  if (current.btcPrice != null && previous.btcPrice != null && previous.btcPrice !== 0) {
    const pct = ((current.btcPrice - previous.btcPrice) / previous.btcPrice) * 100;
    if (Math.abs(pct) >= 0.4) {
      items.push({
        id: 'btc',
        label: 'BTC',
        text: formatSignedPct(pct),
        direction: pct >= 0 ? 'up' : 'down',
      });
    }
  }

  if (current.fearGreed != null && previous.fearGreed != null) {
    const delta = current.fearGreed - previous.fearGreed;
    if (Math.abs(delta) >= 3) {
      items.push({
        id: 'fg',
        label: 'F&G',
        text: formatSignedPoints(delta, 0),
        direction: delta >= 0 ? 'up' : 'down',
      });
    }
  }

  if (current.risk01 != null && previous.risk01 != null) {
    const delta = current.risk01 - previous.risk01;
    if (Math.abs(delta) >= 0.015) {
      items.push({
        id: 'risk',
        label: 'Risk',
        text: formatSignedPoints(delta, 2),
        direction: delta >= 0 ? 'up' : 'down',
      });
    }
  }

  if (current.daysLeft != null && previous.daysLeft != null) {
    const delta = current.daysLeft - previous.daysLeft;
    if (delta !== 0) {
      items.push({
        id: 'cycle',
        label: 'Days left',
        text: formatSignedPoints(delta, 0),
        direction: delta >= 0 ? 'up' : 'down',
      });
    }
  }

  return items;
}

export function toPersistedSnapshot(readings, asOf) {
  return {
    asOf: asOf || null,
    btcPrice: readings?.btcPrice ?? null,
    fearGreed: readings?.fearGreed ?? null,
    risk01: readings?.risk01 ?? null,
    daysLeft: readings?.daysLeft ?? null,
  };
}

function emptyStorageState() {
  return { lastVisit: null, sessionDate: null, sessionSnapshot: null };
}

export function readBriefingVisitState(storage) {
  if (!storage?.getItem) return emptyStorageState();
  try {
    const raw = storage.getItem(BRIEFING_VISIT_KEY);
    if (!raw) return emptyStorageState();
    const parsed = JSON.parse(raw);
    return {
      lastVisit: parsed.lastVisit || null,
      sessionDate: parsed.sessionDate || null,
      sessionSnapshot: parsed.sessionSnapshot || null,
    };
  } catch {
    return emptyStorageState();
  }
}

/**
 * First load of a new calendar day promotes yesterday's session to lastVisit.
 * Same-day reloads keep lastVisit so the "since last visit" strip stays stable.
 */
export function commitBriefingVisit(snapshot, todayISO, storage) {
  const prev = readBriefingVisitState(storage);
  let lastVisit = prev.lastVisit || null;
  if (prev.sessionDate && prev.sessionDate !== todayISO && prev.sessionSnapshot) {
    lastVisit = { date: prev.sessionDate, snapshot: prev.sessionSnapshot };
  }
  const next = {
    lastVisit,
    sessionDate: todayISO,
    sessionSnapshot: snapshot,
  };
  try {
    storage?.setItem?.(BRIEFING_VISIT_KEY, JSON.stringify(next));
  } catch {
    /* quota / private mode */
  }
  return lastVisit;
}

export function buildDailyBriefing({
  btcData = [],
  fearAndGreedData = [],
  latestFearAndGreed = null,
  dominanceData = [],
  lastVisit = null,
  asOf: asOfOverride = null,
} = {}) {
  const ready = Array.isArray(btcData) && btcData.length > 0;
  const asOf = asOfOverride || (ready ? getBtcReferenceDate(btcData) : null);
  const cycle = asOf ? getCycleBottomDaysLeft(asOf) : { daysLeft: null, daysElapsed: null };

  const readings = {
    btcPrice: ready ? numericValue(btcData[btcData.length - 1]) : null,
    change1d: pctChangeFrom(btcData, 1),
    change7d: pctChangeFrom(btcData, 7),
    fearGreed: latestFearGreedValue(latestFearAndGreed, fearAndGreedData),
    risk01: latestRisk01(btcData),
    daysLeft: cycle.daysLeft,
    daysElapsed: cycle.daysElapsed,
    rsiDaily: latestRsi(btcData, 14),
    mayer: latestMayer(btcData),
    dominance: latestDominance(dominanceData),
  };
  readings.fearGreedLabel = fearGreedLabel(readings.fearGreed);
  readings.riskLabel = riskBandLabel(readings.risk01);

  const snapshot = toPersistedSnapshot(readings, asOf);
  const previousSnapshot = lastVisit?.snapshot || null;
  const sinceLastVisit =
    lastVisit?.date && lastVisit.date !== asOf
      ? diffSnapshots(snapshot, previousSnapshot)
      : [];

  const lookToday = pickSignalCharts(readings).map((item) => ({ ...item }));
  const discovery = pickDiscoveryChart(dayOfYear(asOf), lookToday.map((item) => item.to));
  if (discovery) {
    lookToday.push({ ...discovery, kind: 'discovery' });
  }

  const notables = [];
  if (readings.change1d != null && Math.abs(readings.change1d) >= 3) {
    notables.push({
      text: `BTC moved ${formatSignedPct(readings.change1d)} since the previous daily close.`,
      to: '/bitcoin',
    });
  }
  if (readings.rsiDaily != null && (readings.rsiDaily <= 30 || readings.rsiDaily >= 70)) {
    notables.push({
      text: `Daily RSI is ${readings.rsiDaily.toFixed(0)} (${readings.rsiDaily <= 30 ? 'oversold' : 'overbought'}).`,
      to: '/bitcoin',
    });
  }
  if (readings.fearGreed != null && (readings.fearGreed <= 25 || readings.fearGreed >= 75)) {
    notables.push({
      text: `Sentiment is in ${readings.fearGreedLabel.toLowerCase()} (${Math.round(readings.fearGreed)}).`,
      to: '/fear-and-greed-chart',
    });
  }
  if (!notables.length && ready) {
    notables.push({
      text: 'No extreme print today — that is the point of checking. Pin a couple of charts below so tomorrow is a 30-second scan.',
      to: '/charts',
    });
  }

  return {
    asOf,
    ready,
    headline: buildHeadline(readings),
    subhead: buildSubhead(readings),
    readings,
    snapshot,
    sinceLastVisit,
    lastVisitDate: lastVisit?.date || null,
    lookToday,
    notables,
  };
}

export default buildDailyBriefing;
