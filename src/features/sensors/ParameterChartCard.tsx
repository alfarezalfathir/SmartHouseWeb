'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SubsystemType } from '@/types/smarthouse';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import { SubsystemIcon } from '@/components/ui/SubsystemIcon';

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
  const strokeColor = CHART_PALETTE[colorIndex % CHART_PALETTE.length];
  const gradientId = `grad-${colorIndex}-${group.parameter.replace(/\W+/g, '')}`;

  return (
    <div className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SubsystemIcon type={group.subsystem} size="sm" />
          <div>
            <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
              {group.parameter}
            </h2>
            <p className="text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
              {getSubsystemTitle(group.subsystem)} • {group.points.length} sampel
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-lg font-bold tabular-nums text-[#144738] dark:text-emerald-300">
            {formatSensorValue(group.latest, group.unit)}
          </p>
          <p className="text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
            Rata-rata: {formatSensorValue(group.avg, group.unit)}
          </p>
        </div>
      </div>

      {/* Min / Avg / Max Strip */}
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-3 py-1.5 dark:border-[#22332D]/70 dark:bg-[#192622]">
          <p className="text-[10px] font-medium text-[#55635C] dark:text-[#98A8A0]">
            Minimum
          </p>
          <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
            {formatSensorValue(group.min, group.unit)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-3 py-1.5 dark:border-[#22332D]/70 dark:bg-[#192622]">
          <p className="text-[10px] font-medium text-[#55635C] dark:text-[#98A8A0]">
            Rata-rata
          </p>
          <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
            {formatSensorValue(group.avg, group.unit)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-3 py-1.5 dark:border-[#22332D]/70 dark:bg-[#192622]">
          <p className="text-[10px] font-medium text-[#55635C] dark:text-[#98A8A0]">
            Maksimum
          </p>
          <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
            {formatSensorValue(group.max, group.unit)}
          </p>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="mt-4 w-full" style={{ height: expanded ? 320 : 230 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={group.points}
            margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.24} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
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
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickLine={false}
              axisLine={false}
              width={46}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #E4E6DE',
                fontSize: '12px',
              }}
              formatter={(val) => [
                formatSensorValue(val, group.unit),
                group.parameter,
              ]}
              labelFormatter={(_label, payload) => {
                const first = payload?.[0]?.payload as
                  | { recorded_at?: string }
                  | undefined;
                return first?.recorded_at
                  ? formatFullDateTime(first.recorded_at)
                  : '';
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={strokeColor}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

