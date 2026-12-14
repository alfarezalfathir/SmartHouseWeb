import {
  BatteryCharging,
  CarFront,
  Lightbulb,
  ShieldAlert,
  Shirt,
  Sun,
  Warehouse,
} from 'lucide-react';
import { DeviceId, SubsystemType } from '@/types/smarthouse';

interface SubsystemIconProps {
  type: SubsystemType | string;
  hasAlert?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function SubsystemIcon({
  type,
  hasAlert = false,
  size = 'md',
}: SubsystemIconProps) {
  const boxSize =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (type === 'parking') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center border border-indigo-200/60 bg-indigo-50/80 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300`}
      >
        <Warehouse className={iconSize} />
      </div>
    );
  }

  if (type === 'laundry_light') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center border border-amber-200/70 bg-amber-50/80 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300`}
      >
        <Sun className={iconSize} />
      </div>
    );
  }

  if (type === 'safety') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center border ${
          hasAlert
            ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/70 dark:bg-red-950/70 dark:text-red-300'
            : 'border-[#E4E6DE] bg-[#F2F3ED] text-[#45544D] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#98A8A0]'
        }`}
      >
        <ShieldAlert className={iconSize} />
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} flex shrink-0 items-center justify-center border border-emerald-200/70 bg-emerald-50/80 text-[#144738] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300`}
    >
      <BatteryCharging className={iconSize} />
    </div>
  );
}

interface DeviceIconProps {
  deviceId: DeviceId | string;
  isActive?: boolean;
}

export function DeviceIcon({ deviceId, isActive = false }: DeviceIconProps) {
  if (deviceId === 'parking_gate') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/60 bg-indigo-50/80 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300">
        <CarFront className="h-5 w-5" />
      </div>
    );
  }

  if (deviceId === 'clothesline') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50/80 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
        <Shirt className="h-5 w-5" />
      </div>
    );
  }

  if (deviceId === 'house_lamp') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-200/70 bg-orange-50/80 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
        <Lightbulb className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
        isActive
          ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/70 dark:bg-red-950/70 dark:text-red-300'
          : 'border-[#E4E6DE] bg-[#F2F3ED] text-[#45544D] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#98A8A0]'
      }`}
    >
      <ShieldAlert className="h-5 w-5" />
    </div>
  );
}

