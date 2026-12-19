'use client';

import { Lock } from 'lucide-react';
import { useSmartHouse } from '@/state/SmartHouseContext';
import { EmptyOrRlsState } from '@/ui/common/EmptyOrRlsState';
import { HeroShowcaseCard } from '@/ui/views/dashboard/HeroShowcaseCard';
import { EnergySegmentedCard } from '@/ui/views/dashboard/EnergySegmentedCard';
import { SensorBarsCard } from '@/ui/views/dashboard/SensorBarsCard';
import { QuickMetricsGrid } from '@/ui/views/dashboard/QuickMetricsGrid';
import { HistogramTrendCard } from '@/ui/views/dashboard/HistogramTrendCard';
import { GasSteppedCard } from '@/ui/views/dashboard/GasSteppedCard';
import { OperationalStrip } from '@/ui/views/dashboard/OperationalStrip';

export function DashboardView() {
  const {
    user,
    profile,
    subsystems,
    devices,
    notifications,
    sensorReadings,
    errors,
    loading,
    lastUpdatedAt,
    setAuthModalOpen,
  } = useSmartHouse();

  const greetingName =
    profile?.name?.trim() || user?.email?.split('@')[0] || 'Pengguna';

  const totalSubsystems = subsystems.length;
  const onlineSubsystems = subsystems.filter((s) => s.is_online).length;

  const hasCriticalNotification = notifications.some(
    (n) => !n.is_read && n.severity === 'critical'
  );
  const hasAnyAlert =
    subsystems.some((s) => s.has_alert) ||
    notifications.some((n) => !n.is_read && n.severity !== 'info');

  const safetySubsystem = subsystems.find((s) => s.type === 'safety');
  const energySubsystem = subsystems.find((s) => s.type === 'energy');
  const safetyAlarm = devices.find((d) => d.id === 'safety_alarm');

  let securityStatus: 'Aman' | 'Waspada' | 'Bahaya' = 'Aman';
  if (
    safetyAlarm?.is_active ||
    safetySubsystem?.has_alert ||
    hasCriticalNotification
  ) {
    securityStatus = 'Bahaya';
  } else if (hasAnyAlert) {
    securityStatus = 'Waspada';
  }

  const autoModeCount = devices.filter((d) => d.is_auto_mode).length;

  return (
    <div className="space-y-4">
      {!loading && !user && subsystems.length === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-[20px] border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/35">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#144738] text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#121D18] dark:text-emerald-100">
                Masuk untuk Mengakses Data Rumah
              </p>
              <p className="text-xs text-[#43564D] dark:text-emerald-200/80">
                Database Supabase menerapkan Row Level Security (RLS). Silakan
                masuk dengan akun Smart House 1 Anda untuk melihat data
                real-time.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="shrink-0 rounded-full bg-[#144738] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1B5C49]"
          >
            Masuk Akun
          </button>
        </div>
      )}

      {!loading && subsystems.length === 0 && errors.subsystems ? (
        <EmptyOrRlsState
          title="Belum Ada Data Subsistem"
          description="Subsistem Parkiran, Jemuran & Lampu, Keamanan, dan Energi belum tersedia."
          error={errors.subsystems}
        />
      ) : (
        <>
          <section className="animate-enter stagger-1 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <HeroShowcaseCard
                greetingName={greetingName}
                lastUpdatedAt={lastUpdatedAt}
                subsystems={subsystems}
                onlineSubsystems={onlineSubsystems}
                totalSubsystems={totalSubsystems}
                securityStatus={securityStatus}
                autoModeCount={autoModeCount}
                totalDevices={devices.length}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              <EnergySegmentedCard energySubsystem={energySubsystem} />
              <SensorBarsCard sensorReadings={sensorReadings} />
            </div>
          </section>

          <section className="animate-enter stagger-2 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <QuickMetricsGrid subsystems={subsystems} />
            </div>
            <div className="lg:col-span-4">
              <HistogramTrendCard sensorReadings={sensorReadings} />
            </div>
            <div className="lg:col-span-3">
              <GasSteppedCard
                safetySubsystem={safetySubsystem}
                sensorReadings={sensorReadings}
              />
            </div>
          </section>

          <div className="animate-enter stagger-3">
            <OperationalStrip />
          </div>
        </>
      )}
    </div>
  );
}

