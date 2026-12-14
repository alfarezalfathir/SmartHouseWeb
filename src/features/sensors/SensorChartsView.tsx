'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Activity, Download, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { SUBSYSTEM_META, SUBSYSTEM_ORDER } from '@/lib/constants';
import { SensorReading, SubsystemType } from '@/types/smarthouse';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import { downloadRowsAsCsv } from '@/lib/spreadsheet';
import { EmptyOrRlsState } from '@/components/ui/EmptyOrRlsState';
import {
  ChartParameterGroup,
  ParameterChartCard,
  formatSensorValue,
} from '@/features/sensors/ParameterChartCard';

type TimeRangeKey = '1h' | '6h' | '24h' | '7d' | 'all';

const TIME_RANGES: { key: TimeRangeKey; label: string; ms: number | null }[] = [
  { key: '1h', label: '1 Jam', ms: 60 * 60 * 1000 },
  { key: '6h', label: '6 Jam', ms: 6 * 60 * 60 * 1000 },
  { key: '24h', label: '24 Jam', ms: 24 * 60 * 60 * 1000 },
  { key: '7d', label: '7 Hari', ms: 7 * 24 * 60 * 60 * 1000 },
  { key: 'all', label: 'Semua', ms: null },
];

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

export function SensorChartsView() {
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

  const parameterGroups = useMemo<ChartParameterGroup[]>(() => {
    const groups = new Map<string, ChartParameterGroup>();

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
    downloadRowsAsCsv(rows, `grafik-sensor-${selectedSubsystem}-${Date.now()}.csv`);
    addToast({
      title: 'Berhasil mengekspor CSV',
      description: `${rows.length} baris data sensor diunduh.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="space-y-4 rounded-2xl border border-[#E4E6DE] bg-white p-4 sm:p-5 dark:border-[#22332D] dark:bg-[#121C19]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectSubsystem('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedSubsystem === 'all'
                  ? 'bg-[#144738] text-white'
                  : 'bg-[#F2F3ED] text-[#55635C] hover:text-[#121D18] dark:bg-[#192622] dark:text-[#98A8A0]'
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
                    : 'bg-[#F2F3ED] text-[#55635C] hover:text-[#121D18] dark:bg-[#192622] dark:text-[#98A8A0]'
                }`}
              >
                {SUBSYSTEM_META[subKey].title}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickExportCsv}
              disabled={filteredReadings.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-1.5 text-xs font-semibold text-[#121D18] transition hover:bg-[#ECEEE6] disabled:opacity-50 dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={fetchReadings}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#144738] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Terapkan
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E6DE] pt-3.5 dark:border-[#22332D]">
          <div className="flex items-center gap-2">
            <label
              htmlFor="parameter-select"
              className="text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]"
            >
              Parameter:
            </label>
            <select
              id="parameter-select"
              value={selectedParameter}
              onChange={(e) => setSelectedParameter(e.target.value)}
              className="rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-1.5 text-xs font-semibold text-[#121D18] outline-none focus:border-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <option value="all">Semua Parameter</option>
              {availableParameters.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {TIME_RANGES.map((tr) => (
              <button
                key={tr.key}
                type="button"
                onClick={() => setTimeRange(tr.key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  timeRange === tr.key
                    ? 'bg-[#E6EFEA] text-[#144738] dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'text-[#55635C] hover:bg-[#F2F3ED] dark:text-[#98A8A0] dark:hover:bg-[#192622]'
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
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#E4E6DE] bg-white dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#55635C] dark:text-[#98A8A0]">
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
          <div
            className={`grid grid-cols-1 gap-4 ${
              parameterGroups.length > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {parameterGroups.map((group, index) => (
              <ParameterChartCard
                key={group.parameter}
                group={group}
                colorIndex={index}
                expanded={parameterGroups.length === 1}
              />
            ))}
          </div>

          {/* Recent Readings Table */}
          <section className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
            <div className="flex items-center gap-2 border-b border-[#E4E6DE] pb-3.5 dark:border-[#22332D]">
              <Activity className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
                Rekaman Sensor Terbaru ({Math.min(filteredReadings.length, 30)} dari{' '}
                {filteredReadings.length})
              </h2>
            </div>

            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E6DE] text-[#55635C] dark:border-[#22332D] dark:text-[#98A8A0]">
                    <th className="py-2.5 pr-4 font-semibold">Waktu</th>
                    <th className="py-2.5 pr-4 font-semibold">Subsistem</th>
                    <th className="py-2.5 pr-4 font-semibold">Parameter</th>
                    <th className="py-2.5 font-semibold text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6DE]/60 dark:divide-[#22332D]/60">
                  {filteredReadings.slice(0, 30).map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#F6F6F2]/70 dark:hover:bg-[#192622]/40"
                    >
                      <td className="py-2.5 pr-4 font-mono text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                        {formatFullDateTime(row.recorded_at)}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[#121D18] dark:text-white">
                        {getSubsystemTitle(row.subsystem)}
                      </td>
                      <td className="py-2.5 pr-4 text-[#121D18] dark:text-[#E7EEE9]">
                        {row.parameter_name}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums text-[#144738] dark:text-emerald-300">
                        {formatSensorValue(row.value, row.unit)}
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

