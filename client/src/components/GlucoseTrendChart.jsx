import { useId, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../hooks/useTheme.js';
import { formatDisplayDate, formatShortDate } from '../utils/dateUtils.js';

function TrendTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload;
  if (!point || point.average === null || point.average === undefined) {
    return null;
  }

  return (
    <div
      className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs space-y-1"
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <p className="font-semibold text-ink">{formatDisplayDate(point.date)}</p>
      <p className="text-sm font-bold text-brand tabular-nums">
        {Number(point.average).toFixed(1)} mg/dl
      </p>
      <p className="text-muted tabular-nums">
        {point.count} reading{point.count === 1 ? '' : 's'}
        {point.lowest !== null && point.highest !== null
          ? point.lowest === point.highest
            ? ` · ${point.lowest} mg/dl`
            : ` · ${point.lowest}–${point.highest} mg/dl`
          : ''}
      </p>
    </div>
  );
}

function GlucoseTrendChart({ points = [], height = 280 }) {
  const { isDark } = useTheme();
  const gradientId = useId().replace(/:/g, '');

  const lineColor = isDark ? '#9272F5' : '#7047EB';
  const gridColor = isDark ? '#2A2E47' : '#E8EAF2';
  const tickColor = isDark ? '#9AA0B8' : '#74788D';
  const surfaceColor = isDark ? '#1A1D30' : '#FFFFFF';

  const yDomain = useMemo(() => {
    const values = points
      .map((p) => p.average)
      .filter((v) => typeof v === 'number' && Number.isFinite(v));

    if (values.length === 0) {
      return [40, 200];
    }

    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const paddedMin = Math.max(40, Math.floor((minVal - 15) / 10) * 10);
    const paddedMax = Math.min(600, Math.ceil((maxVal + 15) / 10) * 10);

    return paddedMin === paddedMax
      ? [Math.max(40, paddedMin - 10), Math.min(600, paddedMax + 10)]
      : [paddedMin, paddedMax];
  }, [points]);

  const xInterval = useMemo(() => {
    if (points.length <= 8) {
      return 0;
    }
    if (points.length <= 16) {
      return 1;
    }
    return 4;
  }, [points.length]);

  return (
    <div
      className="w-full"
      style={{ height }}
      role="img"
      aria-label="Glucose daily average trend chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity={isDark ? 0.3 : 0.22} />
              <stop offset="100%" stopColor={lineColor} stopOpacity={0.01} />
            </linearGradient>
          </defs>

          <CartesianGrid
            stroke={gridColor}
            strokeDasharray="4 4"
            vertical={false}
          />

          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fill: tickColor, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: gridColor }}
            interval={xInterval}
            minTickGap={14}
          />

          <YAxis
            domain={yDomain}
            tick={{ fill: tickColor, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={52}
          />

          <Tooltip
            content={<TrendTooltip />}
            cursor={{
              stroke: lineColor,
              strokeOpacity: 0.25,
              strokeDasharray: '4 4',
            }}
          />

          <Area
            type="monotone"
            dataKey="average"
            stroke={lineColor}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            connectNulls={false}
            dot={{
              r: 4,
              fill: surfaceColor,
              stroke: lineColor,
              strokeWidth: 2.25,
            }}
            activeDot={{
              r: 6,
              fill: lineColor,
              stroke: surfaceColor,
              strokeWidth: 2.5,
            }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default GlucoseTrendChart;
