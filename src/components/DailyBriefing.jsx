import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Chip, Skeleton, Typography, useTheme } from '@mui/material';
import { Link } from 'react-router-dom';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import { tokens } from '../theme';
import { useChartData, useChartDataActions } from '../hooks/useChartData';
import {
  buildDailyBriefing,
  commitBriefingVisit,
  formatSignedPct,
  formatUsd,
} from '../utility/dailyBriefing';
import { getHeatColor } from '../scenes/marketOverviewMetrics';
import { trackBriefChartClick, trackBriefView } from '../utils/plausibleEvents';
import useIsMobile from '../hooks/useIsMobile';

function StatTile({ label, value, hint, color, colors, isMobile }) {
  return (
    <Box
      sx={{
        px: { xs: 1.25, md: 1.5 },
        py: { xs: 1.1, md: 1.35 },
        borderRadius: 2,
        bgcolor: colors.primary[600],
        border: `1px solid ${colors.primary[400]}`,
        minWidth: 0,
      }}
    >
      <Typography
        sx={{
          color: colors.grey[400],
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          mb: 0.4,
        }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          color: color || colors.grey[100],
          fontWeight: 800,
          fontSize: isMobile ? '1.15rem' : '1.35rem',
          lineHeight: 1.15,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
      {hint && (
        <Typography sx={{ color: colors.grey[400], fontSize: 12, mt: 0.35 }}>{hint}</Typography>
      )}
    </Box>
  );
}

const DailyBriefing = memo(({ colors: colorsProp }) => {
  const theme = useTheme();
  const colors = colorsProp || tokens(theme.palette.mode);
  const isMobile = useIsMobile();
  const {
    btcData,
    fearAndGreedData,
    latestFearAndGreed,
    dominanceData,
  } = useChartData();
  const { fetchBtcData, fetchFearAndGreedData, fetchLatestFearAndGreed, fetchDominanceData } =
    useChartDataActions();

  const [lastVisit, setLastVisit] = useState(null);
  const visitCommitted = useRef(false);
  const viewTracked = useRef(false);

  useEffect(() => {
    Promise.allSettled([
      fetchBtcData?.(),
      fetchFearAndGreedData?.(),
      fetchLatestFearAndGreed?.(),
      fetchDominanceData?.(),
    ]).catch(() => {});
  }, [fetchBtcData, fetchFearAndGreedData, fetchLatestFearAndGreed, fetchDominanceData]);

  const brief = useMemo(
    () =>
      buildDailyBriefing({
        btcData,
        fearAndGreedData,
        latestFearAndGreed,
        dominanceData,
        lastVisit,
      }),
    [btcData, fearAndGreedData, latestFearAndGreed, dominanceData, lastVisit]
  );

  useEffect(() => {
    if (!brief.ready) return;
    const remembered = commitBriefingVisit(brief.snapshot, brief.asOf, window.localStorage);
    if (!visitCommitted.current) {
      visitCommitted.current = true;
      setLastVisit(remembered);
    }
  }, [brief.ready, brief.snapshot, brief.asOf]);

  useEffect(() => {
    if (!brief.ready || viewTracked.current) return;
    viewTracked.current = true;
    trackBriefView(brief.readings.riskLabel || 'unknown');
  }, [brief.ready, brief.readings.riskLabel]);

  const { readings } = brief;
  const riskHeat = readings.risk01 != null ? readings.risk01 * 100 : null;
  const accent = riskHeat != null ? getHeatColor(riskHeat) : colors.greenAccent[400];
  const changeColor = (n) => {
    if (n == null) return colors.grey[100];
    if (n > 0) return colors.greenAccent[400];
    if (n < 0) return colors.redAccent[400];
    return colors.grey[100];
  };

  const lastVisitLabel = brief.lastVisitDate
    ? new Date(`${brief.lastVisitDate}T00:00:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : null;

  return (
    <Box
      sx={{
        mb: 3,
        p: { xs: 2, md: 3 },
        borderRadius: 3,
        background: `linear-gradient(135deg, ${colors.primary[600]} 0%, ${colors.primary[700]} 55%, rgba(76,206,172,0.08) 100%)`,
        border: `1px solid ${colors.primary[400]}`,
        boxShadow: '0 12px 40px rgba(0,0,0,0.28)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 92% 12%, ${accent}22 0%, transparent 52%)`,
          pointerEvents: 'none',
        }}
      />
      <Box sx={{ position: 'relative' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 1,
            flexWrap: 'wrap',
            mb: 0.75,
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1.4,
              textTransform: 'uppercase',
              color: colors.greenAccent[400],
            }}
          >
            Today&apos;s brief
          </Typography>
          <Typography sx={{ color: colors.grey[400], fontSize: 12 }}>
            {brief.asOf
              ? new Date(`${brief.asOf}T00:00:00`).toLocaleDateString('en-GB', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Waiting for daily close'}
          </Typography>
        </Box>

        {brief.ready ? (
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.35rem', md: '1.75rem' },
              lineHeight: 1.25,
              color: colors.grey[100],
              mb: 0.75,
              maxWidth: 820,
            }}
          >
            {brief.headline}
          </Typography>
        ) : (
          <Skeleton variant="text" width="70%" height={42} sx={{ bgcolor: colors.primary[500] }} />
        )}

        <Typography
          sx={{
            color: colors.grey[300],
            fontSize: { xs: '0.9rem', md: '1rem' },
            lineHeight: 1.5,
            maxWidth: 720,
            mb: 1.5,
          }}
        >
          {brief.ready
            ? brief.subhead
            : 'Pulling Bitcoin, risk, and sentiment so this page is a daily check-in — not a wall of identical charts.'}
        </Typography>

        {brief.sinceLastVisit.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 2 }}>
            <Typography sx={{ color: colors.grey[400], fontSize: 12, fontWeight: 700 }}>
              Since {lastVisitLabel}
            </Typography>
            {brief.sinceLastVisit.map((item) => (
              <Chip
                key={item.id}
                size="small"
                label={`${item.label} ${item.text}`}
                sx={{
                  bgcolor: item.direction === 'up' ? 'rgba(76,206,172,0.16)' : 'rgba(219,79,74,0.16)',
                  color: item.direction === 'up' ? colors.greenAccent[300] : colors.redAccent[300],
                  fontWeight: 700,
                  border: `1px solid ${
                    item.direction === 'up' ? colors.greenAccent[700] : colors.redAccent[700]
                  }`,
                }}
              />
            ))}
          </Box>
        )}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
              lg: 'repeat(6, minmax(0, 1fr))',
            },
            gap: 1.25,
            mb: 2.5,
          }}
        >
          <StatTile
            label="Bitcoin"
            value={brief.ready ? formatUsd(readings.btcPrice) : '—'}
            hint={readings.dominance != null ? `Dom ${readings.dominance.toFixed(1)}%` : 'Daily close'}
            colors={colors}
            isMobile={isMobile}
          />
          <StatTile
            label="1 day"
            value={formatSignedPct(readings.change1d)}
            color={changeColor(readings.change1d)}
            colors={colors}
            isMobile={isMobile}
          />
          <StatTile
            label="7 day"
            value={formatSignedPct(readings.change7d)}
            color={changeColor(readings.change7d)}
            colors={colors}
            isMobile={isMobile}
          />
          <StatTile
            label="Fear & Greed"
            value={readings.fearGreed != null ? String(Math.round(readings.fearGreed)) : '—'}
            hint={readings.fearGreedLabel}
            color={
              readings.fearGreed != null
                ? getHeatColor(readings.fearGreed)
                : colors.grey[100]
            }
            colors={colors}
            isMobile={isMobile}
          />
          <StatTile
            label="BTC risk"
            value={readings.risk01 != null ? readings.risk01.toFixed(2) : '—'}
            hint={readings.riskLabel}
            color={riskHeat != null ? getHeatColor(riskHeat) : colors.grey[100]}
            colors={colors}
            isMobile={isMobile}
          />
          <StatTile
            label="Days left"
            value={readings.daysLeft != null ? String(readings.daysLeft) : '—'}
            hint="Avg. top → bottom"
            colors={colors}
            isMobile={isMobile}
          />
        </Box>

        {brief.notables.length > 0 && (
          <Box sx={{ mb: 2.25 }}>
            {brief.notables.map((note) => (
              <Typography
                key={note.text}
                sx={{ color: colors.grey[300], fontSize: '0.9rem', lineHeight: 1.5, mb: 0.5 }}
              >
                {note.text}
              </Typography>
            ))}
          </Box>
        )}

        <Typography
          sx={{
            color: colors.grey[200],
            fontWeight: 700,
            fontSize: '0.95rem',
            mb: 1,
          }}
        >
          Look at these today
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
            gap: 1.25,
          }}
        >
          {brief.lookToday.map((item) => (
            <Box
              key={item.to}
              sx={{
                p: 1.75,
                borderRadius: 2,
                bgcolor: colors.primary[600],
                border: `1px solid ${colors.primary[400]}`,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 132,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                <Chip
                  size="small"
                  label={item.kind === 'discovery' ? 'Worth a look' : 'Live signal'}
                  sx={{
                    height: 22,
                    fontSize: 11,
                    fontWeight: 700,
                    bgcolor:
                      item.kind === 'discovery'
                        ? 'rgba(104,112,250,0.18)'
                        : 'rgba(76,206,172,0.16)',
                    color:
                      item.kind === 'discovery' ? colors.blueAccent[300] : colors.greenAccent[300],
                  }}
                />
              </Box>
              <Typography sx={{ color: colors.grey[100], fontWeight: 700, mb: 0.5 }}>
                {item.title}
              </Typography>
              <Typography sx={{ color: colors.grey[300], fontSize: '0.85rem', flex: 1, mb: 1.25 }}>
                {item.why}
              </Typography>
              <Button
                component={Link}
                to={item.to}
                onClick={() => trackBriefChartClick(item.to)}
                size="small"
                startIcon={<ShowChartIcon />}
                sx={{
                  alignSelf: 'flex-start',
                  textTransform: 'none',
                  fontWeight: 700,
                  color: colors.grey[900],
                  backgroundColor: colors.greenAccent[500],
                  '&:hover': { backgroundColor: colors.greenAccent[400] },
                }}
              >
                Open
              </Button>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
});

export default DailyBriefing;
