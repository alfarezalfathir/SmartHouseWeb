'use client';

import {
  BatteryCharging,
  CarFront,
  Droplets,
  Flame,
  Lightbulb,
  ShieldCheck,
  Shirt,
  Thermometer,
  Wind,
} from 'lucide-react';
import { Subsystem } from '@/types/smarthouse';
import { extractSubsystemVisualData } from '@/lib/formatters';

interface SubsystemVisualProps {
  subsystem: Subsystem;
}

export function SubsystemVisual({ subsystem }: SubsystemVisualProps) {
  const visual = extractSubsystemVisualData(
    subsystem.type,
    subsystem.readings,
    subsystem.metrics
  );

  if (visual.type === 'parking') {
    const bays = Array.from({ length: visual.slotsTotal }, (_, i) => i < visual.slotsUsed);

    return (
      <div className="mt-4 rounded-xl border border-[#E4E6DE]/80 bg-[#F7F7F4] p-3.5 dark:border-[#22332D] dark:bg-[#17231F]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold text-[#55635C] dark:text-[#98A8A0]">
            Denah Slot Parkir ({visual.slotsUsed}/{visual.slotsTotal} terisi)
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              visual.gateOpen
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <span
              className={`inline-block h-1.5 w-3.5 rounded-full transition-transform ${
                visual.gateOpen
                  ? '-rotate-25 bg-emerald-600 dark:bg-emerald-400'
                  : 'bg-slate-500 dark:bg-slate-400'
              }`}
            />
            Palang {visual.gateLabel}
          </span>
        </div>

        <div
          className="mt-2.5 grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${Math.min(visual.slotsTotal, 4)}, minmax(0, 1fr))`,
          }}
        >
          {bays.map((occupied, idx) => (
            <div
              key={idx}
              className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition ${
                occupied
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-dashed border-[#CFD5C9] bg-white/70 text-[#8A968F] dark:border-[#2C3F38] dark:bg-[#121C19]/50 dark:text-[#6E8076]'
              }`}
            >
              <CarFront className="h-4 w-4 shrink-0" />
              <span className="tabular-nums">
                S{idx + 1} {occupied ? 'Terisi' : 'Kosong'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visual.type === 'laundry_light') {
    const tempPct =
      visual.tempC !== null
        ? Math.max(0, Math.min(100, (visual.tempC / 50) * 100))
        : 0;
    const humPct =
      visual.humidityPct !== null
        ? Math.max(0, Math.min(100, visual.humidityPct))
        : 0;
    const humHigh = (visual.humidityPct ?? 0) > 75;

    return (
      <div className="mt-4 space-y-3 rounded-xl border border-[#E4E6DE]/80 bg-[#F7F7F4] p-3.5 dark:border-[#22332D] dark:bg-[#17231F]">
        <div className="grid grid-cols-2 gap-3">
          {/* Temperature bar */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#55635C] dark:text-[#98A8A0]">
                <Thermometer className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Suhu
              </span>
              <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
                {visual.tempC !== null ? `${visual.tempC}°C` : '-'}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E4E6DE] dark:bg-[#22332D]">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${tempPct}%` }}
              />
            </div>
          </div>

          {/* Humidity bar with 75% threshold tick */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#55635C] dark:text-[#98A8A0]">
                <Droplets className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                Kelembapan
              </span>
              <span
                className={`font-bold tabular-nums ${
                  humHigh
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-[#121D18] dark:text-white'
                }`}
              >
                {visual.humidityPct !== null ? `${visual.humidityPct}%` : '-'}
              </span>
            </div>
            <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E4E6DE] dark:bg-[#22332D]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  humHigh ? 'bg-amber-500' : 'bg-sky-500'
                }`}
                style={{ width: `${humPct}%` }}
              />
              <span
                className="absolute inset-y-0 w-0.5 bg-[#121D18]/40 dark:bg-white/50"
                style={{ left: '75%' }}
                title="Batas otomatis jemuran masuk: 75%"
              />
            </div>
          </div>
        </div>

        {/* Visual state chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E4E6DE]/70 pt-2.5 dark:border-[#22332D]">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              visual.clotheslineOut
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-slate-200/75 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Shirt className="h-3.5 w-3.5" />
            Jemuran: {visual.clotheslineLabel}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              visual.lampOn
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                : 'bg-slate-200/75 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Lampu: {visual.lampLabel}
          </span>
        </div>
      </div>
    );
  }

  if (visual.type === 'safety') {
    const gasVal = visual.gasPpm ?? 0;
    const gasPct = Math.max(0, Math.min(100, (gasVal / 400) * 100));
    const dangerTickPct = (230 / 400) * 100; // 57.5%
    const gasTone =
      gasVal > 230
        ? 'bg-red-500'
        : gasVal >= 180
          ? 'bg-amber-500'
          : 'bg-emerald-500';
    const gasTextColor =
      gasVal > 230
        ? 'text-red-600 dark:text-red-400'
        : gasVal >= 180
          ? 'text-amber-700 dark:text-amber-300'
          : 'text-[#121D18] dark:text-white';

    return (
      <div className="mt-4 space-y-3 rounded-xl border border-[#E4E6DE]/80 bg-[#F7F7F4] p-3.5 dark:border-[#22332D] dark:bg-[#17231F]">
        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#55635C] dark:text-[#98A8A0]">
              <Wind className="h-3.5 w-3.5" />
              Kadar Gas (Batas aman 230 ppm)
            </span>
            <span className={`font-bold tabular-nums ${gasTextColor}`}>
              {visual.gasPpm !== null ? `${visual.gasPpm} ppm` : '-'}
            </span>
          </div>

          <div className="relative mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E4E6DE] dark:bg-[#22332D]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${gasTone}`}
              style={{ width: `${gasPct}%` }}
            />
            <span
              className="absolute inset-y-0 w-0.5 bg-red-700/70 dark:bg-red-300/80"
              style={{ left: `${dangerTickPct}%` }}
              title="Ambang bahaya gas: 230 ppm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#E4E6DE]/70 pt-2.5 dark:border-[#22332D]">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              visual.flameDetected
                ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {visual.flameDetected ? (
              <Flame className="h-3.5 w-3.5 animate-pulse" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            Api: {visual.flameLabel}
          </span>
        </div>
      </div>
    );
  }

  // Energy visual: Battery cell bar + solar charging chip
  const batPct =
    visual.batteryPct !== null
      ? Math.max(0, Math.min(100, visual.batteryPct))
      : 0;
  const batColor =
    batPct < 30
      ? 'bg-red-500'
      : batPct < 60
        ? 'bg-amber-500'
        : 'bg-emerald-600 dark:bg-emerald-500';

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-[#E4E6DE]/80 bg-[#F7F7F4] p-3.5 dark:border-[#22332D] dark:bg-[#17231F]">
      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#55635C] dark:text-[#98A8A0]">
            <BatteryCharging className="h-3.5 w-3.5 text-[#144738] dark:text-emerald-300" />
            Kapasitas Baterai
          </span>
          <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
            {visual.batteryPct !== null ? `${visual.batteryPct}%` : '-'}
          </span>
        </div>

        {/* Visual Battery Cell */}
        <div className="mt-1.5 flex items-center gap-1">
          <div className="h-3.5 flex-1 overflow-hidden rounded-md border border-[#CFD5C9] bg-white p-0.5 dark:border-[#2C3F38] dark:bg-[#121C19]">
            <div
              className={`h-full rounded-xs transition-all duration-300 ${batColor}`}
              style={{ width: `${batPct}%` }}
            />
          </div>
          <div className="h-2 w-1 rounded-r-xs bg-[#B9C1B3] dark:bg-[#3A5248]" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[#E4E6DE]/70 pt-2.5 dark:border-[#22332D]">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
            visual.charging
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-slate-200/75 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              visual.charging ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
            }`}
          />
          Pengisian: {visual.chargingLabel}
        </span>
      </div>
    </div>
  );
}

