'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  LineChart as LineChartIcon,
  Minus,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  ZoomIn,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SubsystemType } from '@/iot/types';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import {
  getInsightToneClasses,
  getSensorCondition,
  getTrendSummary,
} from '@/lib/sensorInsights';
import { SubsystemIcon } from '@/ui/common/SubsystemIcon';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

export interface ChartParameterGroup {
  parameter: string;
  unit: string | null;
  subsystem: SubsystemType;
  points: { timeLabel: string; recorded_at: string; value: number }[];
  latest: number;
  avg: number;
  min: number;
  max: number;
}

type ChartMode = 'area' | 'line' | 'bar';

const CHART_PALETTE = ['#144738', '#0284C7', '#D97706', '#4F46E5', '#E11D48'];

export function formatSensorValue(val: unknown, unit: string | null): string {
  const numeric = Array.isArray(val) ? val[0] : val;
  if (typeof numeric === 'number') {
    const formatted = Number.isInteger(numeric)
      ? String(numeric)
      : numeric.toFixed(2).replace(/\.?0+$/, '');
    return unit ? `${formatted} ${unit}` : formatted;
  }
  if (typeof numeric === 'string') {
    return unit ? `${numeric} ${unit}` : numeric;
  }
  return '-';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    value?: number | string;
    payload?: { recorded_at?: string };
  }>;
  parameter: string;
  unit: string | null;
  average: number;
}

function CustomSensorTooltip({
  active,
  payload,
  parameter,
  unit,
  average,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const rawVal = Number(payload[0]?.value);
  const recordedAt = payload[0]?.payload?.recorded_at;
  if (Number.isNaN(rawVal)) return null;

  const cond = getSensorCondition(parameter, rawVal);
  const tone = getInsightToneClasses(cond.tone);
  const diff = rawVal - average;
  const diffStr = `${diff >= 0 ? '+' : ''}${diff.toFixed(1).replace(/\.0$/, '')}`;

  return (
    <div className="min-w-[185px] rounded-xl border border-[#DCE4DC] bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-[#22332D] dark:bg-[#111B17]/95">
      <p className="text-[10px] font-medium text-[#7A877F] dark:text-[#7E9087]">
        {recordedAt ? formatFullDateTime(recordedAt) : '-'}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <span className="text-sm font-bold tabular-nums text-[#121D18] dark:text-white">
          {formatSensorValue(rawVal, unit)}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${tone.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
          {cond.label}
        </span>
      </div>
      <p className="mt-1.5 border-t border-[#E4E6DE] pt-1.5 text-[10px] tabular-nums text-[#55635C] dark:border-[#22332D] dark:text-[#98A8A0]">
        Selisih dari rata-rata:{' '}
        <strong className="text-[#121D18] dark:text-white">
          {diffStr} {unit || ''}
        </strong>
      </p>
    </div>
  );
}

interface ParameterChartCardProps {
  group: ChartParameterGroup;
  colorIndex: number;
  expanded?: boolean;
}

export function ParameterChartCard({
  group,
  colorIndex,
  expanded = false,
}: ParameterChartCardProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('area');
  const [showAvgLine, setShowAvgLine] = useState<boolean>(true);
  const [showBrush, setShowBrush] = useState<boolean>(false);

  const strokeColor = CHART_PALETTE[colorIndex % CHART_PALETTE.length];
  const gradientId = `grad-${colorIndex}-${group.parameter.replace(/\W+/g, '')}`;

  const condition = useMemo(
    () => getSensorCondition(group.parameter, group.latest),
    [group.parameter, group.latest]
  );
  const toneStyles = getInsightToneClasses(condition.tone);

  const trend = useMemo(
    () => getTrendSummary(group.points.map((p) => p.value)),
    [group.points]
  );

  const chartHeight = expanded ? 340 : 250;
  const threshold = condition.threshold;

  const yDomainMax = useMemo(() => {
    const baseMax = threshold ? Math.max(group.max, threshold.value * 1.1) : group.max;
    return Math.ceil(baseMax * 1.05);
  }, [group.max, threshold]);

  const yDomainMin = useMemo(() => {
    if (threshold && threshold.direction === 'below') {
      return 0;
    }
    const pad = Math.max(1, (group.max - group.min) * 0.12);
    return Math.max(0, Math.floor(group.min - pad));
  }, [group.min, group.max, threshold]);

  const commonAxes = (
    <>
      <CartesianGrid
        strokeDasharray="3 3"
        stroke="#94A3B8"
        strokeOpacity={0.2}
        vertical={false}
      />
      <XAxis
        dataKey="timeLabel"
        tick={{ fontSize: 11, fill: '#64748B' }}
        tickLine={false}
        axisLine={false}
        minTickGap={24}
      />
      <YAxis
        domain={[yDomainMin, yDomainMax]}
        tick={{ fontSize: 11, fill: '#64748B' }}
        tickLine={false}
        axisLine={false}
        width={48}
      />
      <Tooltip
        content={
          <CustomSensorTooltip
            parameter={group.parameter}
            unit={group.unit}
            average={group.avg}
          />
        }
      />
      {threshold && threshold.direction === 'above' && (
        <ReferenceArea
          y1={threshold.value}
          y2={yDomainMax}
          fill="#DC2626"
          fillOpacity={0.07}
        />
      )}
      {threshold && threshold.direction === 'below' && (
        <ReferenceArea
          y1={0}
          y2={threshold.value}
          fill="#DC2626"
          fillOpacity={0.07}
        />
      )}
      {threshold && (
        <ReferenceLine
          y={threshold.value}
          stroke="#DC2626"
          strokeDasharray="4 4"
          strokeOpacity={0.75}
          label={{
            value: threshold.label,
            position: 'insideTopRight',
            fontSize: 10,
            fill: '#DC2626',
          }}
        />
      )}
      {showAvgLine && (
        <ReferenceLine
          y={group.avg}
          stroke="#64748B"
          strokeDasharray="3 3"
          strokeOpacity={0.65}
          label={{
            value: `Rata-rata ${formatSensorValue(group.avg, group.unit)}`,
            position: 'insideBottomLeft',
            fontSize: 10,
            fill: '#64748B',
          }}
        />
      )}
      {showBrush && group.points.length > 8 && (
        <Brush
          dataKey="timeLabel"
          height={22}
          stroke={strokeColor}
          fill="#F2F5F2"
          travellerWidth={8}
        />
      )}
    </>
  );

  return (
    <div className="animate-enter rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-2xs transition hover:border-[#BFD0BF] dark:border-[#20322B] dark:bg-[#111B17] dark:hover:border-[#304A40]">
      {/* Header: Parameter + Value + Condition Badge */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SubsystemIcon type={group.subsystem} size="sm" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
                {group.parameter}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${toneStyles.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${toneStyles.dot}`} />
                {condition.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
              {getSubsystemTitle(group.subsystem)} • {group.points.length} sampel
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xl font-bold text-[#144738] dark:text-emerald-300">
            <AnimatedNumber
              value={group.latest}
              decimals={1}
              suffix={group.unit ? ` ${group.unit}` : ''}
            />
          </p>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums ${
              trend.direction === 'up'
                ? 'text-amber-700 dark:text-amber-300'
                : trend.direction === 'down'
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-[#55635C] dark:text-[#98A8A0]'
            }`}
          >
            {trend.direction === 'up' ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : trend.direction === 'down' ? (
              <TrendingDown className="h-3.5 w-3.5" />
            ) : (
              <Minus className="h-3.5 w-3.5" />
            )}
            {trend.label}
          </span>
        </div>
      </div>

      {/* Plain-Indonesian Explanation Strip */}
      <p className="mt-2.5 rounded-xl bg-[#F4F7F4] px-3 py-2 text-[11px] leading-relaxed text-[#4B5A52] dark:bg-[#17231E] dark:text-[#A4B4AC]">
        {condition.hint}
      </p>

      {/* KPI Strip + Interactive Chart Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          <div className="rounded-lg bg-[#F2F5F2] px-2.5 py-1 dark:bg-[#182520]">
            <p className="text-[10px] text-[#7A877F]">Min</p>
            <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
              {formatSensorValue(group.min, group.unit)}
            </p>
          </div>
          <div className="rounded-lg bg-[#F2F5F2] px-2.5 py-1 dark:bg-[#182520]">
            <p className="text-[10px] text-[#7A877F]">Rata-rata</p>
            <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
              {formatSensorValue(group.avg, group.unit)}
            </p>
          </div>
          <div className="rounded-lg bg-[#F2F5F2] px-2.5 py-1 dark:bg-[#182520]">
            <p className="text-[10px] text-[#7A877F]">Maks</p>
            <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
              {formatSensorValue(group.max, group.unit)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Chart Mode Switcher */}
          <div className="flex items-center rounded-xl border border-[#DCE4DC] bg-[#F6F8F6] p-0.5 dark:border-[#20322B] dark:bg-[#182520]">
            <button
              type="button"
              onClick={() => setChartMode('area')}
              title="Tampilan Area"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                chartMode === 'area'
                  ? 'bg-[#144738] text-white shadow-2xs'
                  : 'text-[#55635C] hover:text-[#121D18] dark:text-[#98A8A0]'
              }`}
            >
              <Activity className="h-3 w-3" />
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartMode('line')}
              title="Tampilan Garis"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                chartMode === 'line'
                  ? 'bg-[#144738] text-white shadow-2xs'
                  : 'text-[#55635C] hover:text-[#121D18] dark:text-[#98A8A0]'
              }`}
            >
              <LineChartIcon className="h-3 w-3" />
              Garis
            </button>
            <button
              type="button"
              onClick={() => setChartMode('bar')}
              title="Tampilan Batang"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                chartMode === 'bar'
                  ? 'bg-[#144738] text-white shadow-2xs'
                  : 'text-[#55635C] hover:text-[#121D18] dark:text-[#98A8A0]'
              }`}
            >
              <BarChart3 className="h-3 w-3" />
              Batang
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAvgLine((v) => !v)}
            title="Tampilkan/sembunyikan garis rata-rata"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[10px] font-semibold transition ${
              showAvgLine
                ? 'border-[#144738]/30 bg-[#E6EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#DCE4DC] bg-white text-[#55635C] dark:border-[#20322B] dark:bg-[#111B17] dark:text-[#98A8A0]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            Rata-rata
          </button>

          {group.points.length > 8 && (
            <button
              type="button"
              onClick={() => setShowBrush((v) => !v)}
              title="Aktifkan slider zoom rentang waktu"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[10px] font-semibold transition ${
                showBrush
                  ? 'border-[#144738]/30 bg-[#E6EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-[#DCE4DC] bg-white text-[#55635C] dark:border-[#20322B] dark:bg-[#111B17] dark:text-[#98A8A0]'
              }`}
            >
              <ZoomIn className="h-3 w-3" />
              Zoom
            </button>
          )}
        </div>
      </div>

      {/* Interactive Recharts Canvas */}
      <div className="mt-4 w-full" style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'line' ? (
            <LineChart
              data={group.points}
              margin={{ top: 10, right: 14, left: -10, bottom: 0 }}
            >
              {commonAxes}
              <Line
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2.4}
                dot={{ r: 2.5, fill: strokeColor, strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: strokeColor, stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
              />
            </LineChart>
          ) : chartMode === 'bar' ? (
            <BarChart
              data={group.points}
              margin={{ top: 10, right: 14, left: -10, bottom: 0 }}
            >
              {commonAxes}
              <Bar
                dataKey="value"
                radius={[4, 4, 0, 0]}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
              >
                {group.points.map((pt, idx) => {
                  const ptCond = getSensorCondition(group.parameter, pt.value);
                  const fillColor =
                    ptCond.tone === 'red'
                      ? '#DC2626'
                      : ptCond.tone === 'amber'
                        ? '#D97706'
                        : strokeColor;
                  return <Cell key={idx} fill={fillColor} />;
                })}
              </Bar>
            </BarChart>
          ) : (
            <AreaChart
              data={group.points}
              margin={{ top: 10, right: 14, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              {commonAxes}
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2.2}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 5.5, fill: strokeColor, stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
