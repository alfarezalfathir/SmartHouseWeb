'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { Device } from '@/types/smarthouse';
import { EmptyOrRlsState } from '@/components/ui/EmptyOrRlsState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DeviceControlCard } from '@/features/control/DeviceControlCard';
import { ControlHistoryList } from '@/features/control/ControlHistoryList';

export function DeviceControlView() {
  const {
    devices,
    deviceCommands,
    controlLogs,
    controlLogsAvailable,
    errors,
    loading,
    sendingDeviceIds,
    sendDeviceAction,
    toggleDeviceAutoMode,
  } = useSmartHouse();

  const [pendingAction, setPendingAction] = useState<{
    device: Device;
    targetActive: boolean;
  } | null>(null);

  const handleActionClick = async (device: Device, targetActive: boolean) => {
    if (device.requires_confirmation) {
      setPendingAction({ device, targetActive });
      return;
    }
    await sendDeviceAction(device, targetActive);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { device, targetActive } = pendingAction;
    setPendingAction(null);
    await sendDeviceAction(device, targetActive);
  };

  return (
    <div className="space-y-6">
      {/* Subtle rule notice */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E4E6DE] bg-white px-4 py-3 text-xs text-[#55635C] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#98A8A0]">
        <Info className="h-4 w-4 shrink-0 text-[#144738] dark:text-emerald-300" />
        <span>
          Menekan tombol aksi manual akan menonaktifkan Mode Otomatis perangkat
          tersebut hingga diaktifkan kembali.
        </span>
      </div>

      {/* Section: Pengendalian Perangkat */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
          Pengendalian Perangkat
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]"
              />
            ))}
          </div>
        ) : devices.length === 0 ? (
          <EmptyOrRlsState
            title="Belum Ada Perangkat Terdaftar"
            description="Perangkat Palang Parkir, Jemuran Pakaian, Lampu LED Rumah, dan Alarm Darurat belum terbaca."
            error={errors.devices}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {devices.map((device) => {
              const latestCmd = deviceCommands.find(
                (c) => c.device_id === device.id
              );
              const isSending =
                Boolean(sendingDeviceIds[device.id]) ||
                latestCmd?.status === 'sending';

              return (
                <DeviceControlCard
                  key={device.id}
                  device={device}
                  isSending={isSending}
                  onAction={handleActionClick}
                  onToggleAuto={toggleDeviceAutoMode}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Section: Riwayat Controlling */}
      <ControlHistoryList
        devices={devices}
        deviceCommands={deviceCommands}
        controlLogs={controlLogs}
        controlLogsAvailable={controlLogsAvailable}
        error={errors.deviceCommands}
      />

      {/* Confirmation Dialog for sensitive devices */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={`Konfirmasi Aksi: ${pendingAction?.device.name ?? ''}`}
        description={`Apakah Anda yakin ingin menjalankan perintah "${
          pendingAction?.targetActive
            ? pendingAction.device.action_on_label
            : pendingAction?.device.action_off_label
        }" pada ${pendingAction?.device.name}? Mode Otomatis perangkat akan dinonaktifkan sementara.`}
        confirmLabel={
          pendingAction?.targetActive
            ? pendingAction.device.action_on_label
            : pendingAction?.device.action_off_label
        }
        danger={Boolean(pendingAction?.targetActive)}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

