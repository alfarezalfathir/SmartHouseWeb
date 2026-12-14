'use client';

import { Loader2 } from 'lucide-react';
import { Device } from '@/iot/types';
import { getSubsystemTitle } from '@/lib/formatters';
import { DeviceIcon } from '@/ui/common/SubsystemIcon';
import { StatusBadge } from '@/ui/common/StatusBadge';
import { Switch } from '@/ui/common/Switch';

interface DeviceControlCardProps {
  device: Device;
  isSending: boolean;
  hasQueuedCommand?: boolean;
  onAction: (device: Device, targetActive: boolean) => void;
  onToggleAuto: (device: Device, nextAutoMode: boolean) => void;
}

export function DeviceControlCard({
  device,
  isSending,
  hasQueuedCommand = false,
  onAction,
  onToggleAuto,
}: DeviceControlCardProps) {
  const statusText = device.is_active
    ? device.active_label
    : device.inactive_label;

  const onDisabled = isSending || device.is_active;
  const offDisabled = isSending || !device.is_active;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <DeviceIcon deviceId={device.id} isActive={device.is_active} />
            <div>
              <h3 className="text-base font-bold text-[#121D18] dark:text-white">
                {device.name}
              </h3>
              <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                {getSubsystemTitle(device.subsystem)}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge
              label={statusText}
              tone={device.is_active ? 'emerald' : 'neutral'}
            />
            {hasQueuedCommand && !isSending && (
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                Menunggu perangkat
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-4 py-3 dark:border-[#22332D]/70 dark:bg-[#192622]">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#121D18] dark:text-white">
              {device.is_auto_mode ? 'Mode Otomatis' : 'Mode Manual'}
            </p>
            <p className="mt-0.5 text-xs text-[#55635C] dark:text-[#98A8A0]">
              {device.automation_rule ||
                'Diatur berdasarkan pembacaan sensor subsistem'}
            </p>
          </div>

          <Switch
            checked={device.is_auto_mode}
            disabled={isSending}
            ariaLabel={`Ubah mode otomatis untuk ${device.name}`}
            onChange={() => onToggleAuto(device, !device.is_auto_mode)}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={onDisabled}
          onClick={() => onAction(device, true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            onDisabled
              ? 'cursor-not-allowed bg-[#E4E6DE]/80 text-[#9AA39E] dark:bg-[#1C2824] dark:text-[#5F6F67]'
              : 'bg-[#144738] text-white hover:bg-[#1B5C49]'
          }`}
        >
          {isSending && !device.is_active && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          {device.action_on_label}
        </button>

        <button
          type="button"
          disabled={offDisabled}
          onClick={() => onAction(device, false)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
            offDisabled
              ? 'cursor-not-allowed border-[#E4E6DE] bg-white text-[#A6AFA9] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#5F6F67]'
              : 'border-[#144738]/35 bg-white text-[#144738] hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#121C19] dark:text-emerald-300 dark:hover:bg-emerald-950/40'
          }`}
        >
          {isSending && device.is_active && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          {device.action_off_label}
        </button>
      </div>
    </div>
  );
}

