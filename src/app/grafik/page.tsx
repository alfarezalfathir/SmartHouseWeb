'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  Download,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/supabase';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  SUBSYSTEM_META,
  SUBSYSTEM_ORDER,
  SensorReading,
  SubsystemType,
} from '@/types/smarthouse';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import { EmptyOrRlsState } from '@/components/EmptyOrRlsState';
import { SubsystemIcon } from '@/components/SubsystemIcon';

type TimeRangeKey = '1h' | '6h' | '24h' | '7d' | 'all';

const TIME_RANGES: { key: TimeRangeKey; label: string; ms: number | null }[] = [
  { key: '1h', label: '1 Jam', ms: 60 * 60 * 1000 },
  { key: '6h', label: '6 Jam', ms: 6 * 60 * 60 * 1000 },
  { key: '24h', label: '24 Jam', ms: 24 * 60 * 60 * 1000 },
  { key: '7d', label: '7 Hari', ms: 7 * 24 * 60 * 60 * 1000 },
  { key: 'all', label: 'Semua', ms: null },
];

const CHART_PALETTE = ['#144738', '#0EA5E9', '#D97706', '#6366F1', '#E11D48'];

function formatAxisTime(iso: string, range: TimeRangeKey): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (range === '7d' || range === 'all') {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month} ${hh}:${mm}`;
  }
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatTooltipValue(val: unknown, unit: string | null): string {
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

function SensorChartInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSubParam = searchParams.get('subsystem');
  const isValidSub = (v: string | null): v is SubsystemType =>
    v === 'parking' || v === 'laundry_light' || v === 'safety' || v === 'energy';

  const selectedSubsystem: SubsystemType | 'all' = isValidSub(urlSubParam)
    ? urlSubParam
    : 'all';

  const { user, sensorReadings: realtimeReadings, addToast } = useSmartHouse();

  const [selectedParameter, setSelectedParameter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('24h');
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectSubsystem = (nextSub: SubsystemType | 'all') => {
    setSelectedParameter('all');
    if (nextSub === 'all') {
      router.replace('/grafik');
    } else {
      router.replace(`/grafik?subsystem=${nextSub}`);
    }
  };

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    let query = supabase
      .from('sensor_readings')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(1000);

    if (selectedSubsystem !== 'all') {
      query = query.eq('subsystem', selectedSubsystem);
    }

    const rangeDef = TIME_RANGES.find((r) => r.key === timeRange);
    if (rangeDef?.ms) {
      const sinceIso = new Date(Date.now() - rangeDef.ms).toISOString();
      query = query.gte('recorded_at', sinceIso);
    }

    const { data, error } = await query;
    if (error) {
      setErrorMsg(error.message);
      setReadings([]);
    } else {
      setReadings((data as SensorReading[]) || []);
    }
    setLoading(false);
  }, [selectedSubsystem, timeRange]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void fetchReadings();
      }
    });
    return () => {
      active = false;
    };
  }, [fetchReadings, user?.id]);

  // Merge newly arrived realtime readings into the active dataset
  const mergedReadings = useMemo(() => {
    const map = new Map<string, SensorReading>();
    for (const r of readings) {
      map.set(r.id, r);
    }
    for (const r of realtimeReadings) {
      if (selectedSubsystem !== 'all' && r.subsystem !== selectedSubsystem) continue;
      map.set(r.id, r);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
  }, [readings, realtimeReadings, selectedSubsystem]);

  const availableParameters = useMemo(() => {
    const set = new Set<string>();
    for (const r of mergedReadings) {
      if (r.parameter_name) set.add(r.parameter_name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [mergedReadings]);

  const filteredReadings = useMemo(() => {
    if (selectedParameter === 'all') return mergedReadings;
    return mergedReadings.filter((r) => r.parameter_name === selectedParameter);
  }, [mergedReadings, selectedParameter]);

  // Group readings by parameter_name for multi-chart rendering
  const parameterGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        parameter: string;
        unit: string | null;
        subsystem: SubsystemType;
        points: { timeLabel: string; recorded_at: string; value: number }[];
        latest: number;
        avg: number;
        min: number;
        max: number;
      }
    >();

    // Chronological order for charting
    const chronological = [...filteredReadings].sort(
      (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
    );

    for (const row of chronological) {
      const key = row.parameter_name || 'Parameter';
      const numericVal = Number(row.value);
      if (Number.isNaN(numericVal)) continue;

      let group = groups.get(key);
      if (!group) {
        group = {
          parameter: key,
          unit: row.unit,
          subsystem: row.subsystem,
          points: [],
          latest: numericVal,
          avg: 0,
          min: numericVal,
          max: numericVal,
        };
        groups.set(key, group);
      }

      group.points.push({
        timeLabel: formatAxisTime(row.recorded_at, timeRange),
        recorded_at: row.recorded_at,
        value: numericVal,
      });
      group.latest = numericVal;
      if (numericVal < group.min) group.min = numericVal;
      if (numericVal > group.max) group.max = numericVal;
      if (!group.unit && row.unit) group.unit = row.unit;
    }

    for (const group of groups.values()) {
      const sum = group.points.reduce((acc, p) => acc + p.value, 0);
      group.avg = group.points.length > 0 ? sum / group.points.length : 0;
    }

    return Array.from(groups.values());
  }, [filteredReadings, timeRange]);

  const handleQuickExportCsv = () => {
    if (filteredReadings.length === 0) {
      addToast({
        title: 'Tidak ada data untuk diekspor',
        variant: 'warning',
      });
      return;
    }
    const rows = filteredReadings.map((r) => ({
      ID: r.id,
      Subsistem: getSubsystemTitle(r.subsystem),
      Parameter: r.parameter_name,
      Nilai: r.value,
      Satuan: r.unit || '',
      Waktu: formatFullDateTime(r.recorded_at),
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(sheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grafik-sensor-${selectedSubsystem}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'Berhasil mengekspor CSV',
      description: `${rows.length} baris data sensor diunduh.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
            Grafik Sensor
          </h1>
          <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
            Riwayat pembacaan sensor tiap subsistem secara real-time
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleQuickExportCsv}
            disabled={filteredReadings.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#14201B] transition hover:bg-[#F3F4EE] disabled:opacity-50 dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={fetchReadings}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#144738] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Perbarui
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="space-y-4 rounded-2xl border border-[#E5E7DF] bg-white p-4 shadow-2xs sm:p-5 dark:border-[#253630] dark:bg-[#131D1A]">
        {/* Subsystem Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectSubsystem('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedSubsystem === 'all'
                ? 'bg-[#144738] text-white'
                : 'bg-[#F3F4EE] text-[#5C6B63] hover:text-[#14201B] dark:bg-[#1B2925] dark:text-[#98A8A0]'
            }`}
          >
            Semua Subsistem
          </button>
          {SUBSYSTEM_ORDER.map((subKey) => (
            <button
              key={subKey}
              type="button"
              onClick={() => handleSelectSubsystem(subKey)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedSubsystem === subKey
                  ? 'bg-[#144738] text-white'
                  : 'bg-[#F3F4EE] text-[#5C6B63] hover:text-[#14201B] dark:bg-[#1B2925] dark:text-[#98A8A0]'
              }`}
            >
              {SUBSYSTEM_META[subKey].title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7DF] pt-3.5 dark:border-[#253630]">
          {/* Parameter Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="parameter-select"
              className="text-xs font-semibold text-[#5C6B63] dark:text-[#98A8A0]"
            >
              Parameter:
            </label>
            <select
              id="parameter-select"
              value={selectedParameter}
              onChange={(e) => setSelectedParameter(e.target.value)}
              className="rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-1.5 text-xs font-semibold text-[#14201B] outline-none focus:border-[#144738] dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
            >
              <option value="all">Semua Parameter</option>
              {availableParameters.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TIME_RANGES.map((tr) => (
              <button
                key={tr.key}
                type="button"
                onClick={() => setTimeRange(tr.key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  timeRange === tr.key
                    ? 'bg-[#E5EFEA] text-[#144738] dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'text-[#5C6B63] hover:bg-[#F3F4EE] dark:text-[#98A8A0] dark:hover:bg-[#1B2925]'
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#E5E7DF] bg-white dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#5C6B63] dark:text-[#98A8A0]">
            <Loader2 className="h-5 w-5 animate-spin text-[#144738]" />
            Memuat data grafik sensor...
          </div>
        </div>
      ) : errorMsg || parameterGroups.length === 0 ? (
        <EmptyOrRlsState
          title="Belum Ada Data Pembacaan Sensor"
          description="Belum ada rekaman pada rentang waktu dan filter subsistem yang dipilih."
          error={errorMsg}
          onRetry={fetchReadings}
        />
      ) : (
        <>
          {/* Charts Grid */}
          <div
            className={`grid grid-cols-1 gap-4 ${
              parameterGroups.length > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {parameterGroups.map((group, index) => {
              const strokeColor = CHART_PALETTE[index % CHART_PALETTE.length];
              const gradientId = `grad-${index}-${group.parameter.replace(/\W+/g, '')}`;

              return (
                <div
                  key={group.parameter}
                  className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <SubsystemIcon type={group.subsystem} size="sm" />
                      <div>
                        <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
                          {group.parameter}
                        </h2>
                        <p className="text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                          {getSubsystemTitle(group.subsystem)} • {group.points.length} sampel
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-bold text-[#144738] dark:text-emerald-300">
                        {formatTooltipValue(group.latest, group.unit)}
                      </p>
                      <p className="text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                        Rata-rata: {formatTooltipValue(group.avg, group.unit)}
                      </p>
                    </div>
                  </div>

                  {/* Mini KPI Row */}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#F3F4EE] px-3 py-1.5 dark:bg-[#1B2925]">
                      <p className="text-[10px] text-[#5C6B63] dark:text-[#98A8A0]">
                        Minimum
                      </p>
                      <p className="text-xs font-bold text-[#14201B] dark:text-white">
                        {formatTooltipValue(group.min, group.unit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F3F4EE] px-3 py-1.5 dark:bg-[#1B2925]">
                      <p className="text-[10px] text-[#5C6B63] dark:text-[#98A8A0]">
                        Rata-rata
                      </p>
                      <p className="text-xs font-bold text-[#14201B] dark:text-white">
                        {formatTooltipValue(group.avg, group.unit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F3F4EE] px-3 py-1.5 dark:bg-[#1B2925]">
                      <p className="text-[10px] text-[#5C6B63] dark:text-[#98A8A0]">
                        Maksimum
                      </p>
                      <p className="text-xs font-bold text-[#14201B] dark:text-white">
                        {formatTooltipValue(group.max, group.unit)}
                      </p>
                    </div>
                  </div>

                  {/* Recharts Area Chart */}
                  <div className="mt-4 w-full" style={{ height: parameterGroups.length === 1 ? 320 : 230 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={group.points}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                            <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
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
                            border: '1px solid #E5E7DF',
                            fontSize: '12px',
                          }}
                          formatter={(val) => [
                            formatTooltipValue(val, group.unit),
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
                          strokeWidth={2.2}
                          fill={`url(#${gradientId})`}
                          activeDot={{ r: 5 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Readings Table */}
          <section className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
                <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
                  Rekaman Sensor Terbaru ({Math.min(filteredReadings.length, 30)} dari{' '}
                  {filteredReadings.length})
                </h2>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7DF] text-[#5C6B63] dark:border-[#253630] dark:text-[#98A8A0]">
                    <th className="py-2.5 pr-4 font-semibold">Waktu</th>
                    <th className="py-2.5 pr-4 font-semibold">Subsistem</th>
                    <th className="py-2.5 pr-4 font-semibold">Parameter</th>
                    <th className="py-2.5 font-semibold text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7DF]/60 dark:divide-[#253630]/60">
                  {filteredReadings.slice(0, 30).map((row) => (
                    <tr key={row.id} className="hover:bg-[#F7F7F3]/70 dark:hover:bg-[#1B2925]/40">
                      <td className="py-2.5 pr-4 font-mono text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                        {formatFullDateTime(row.recorded_at)}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[#14201B] dark:text-white">
                        {getSubsystemTitle(row.subsystem)}
                      </td>
                      <td className="py-2.5 pr-4 text-[#14201B] dark:text-[#E8EFEA]">
                        {row.parameter_name}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#144738] dark:text-emerald-300">
                        {formatTooltipValue(row.value, row.unit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function GrafikPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#E5E7DF] bg-white dark:border-[#253630] dark:bg-[#131D1A]">
          <Loader2 className="h-5 w-5 animate-spin text-[#144738]" />
        </div>
      }
    >
      <SensorChartInner />
    </Suspense>
  );
}
