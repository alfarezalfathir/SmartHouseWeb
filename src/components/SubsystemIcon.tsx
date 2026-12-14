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
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-5 w-5';

  if (type === 'parking') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300`}
      >
        <Warehouse className={iconSize} />
      </div>
    );
  }

  if (type === 'laundry_light') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300`}
      >
        <Sun className={iconSize} />
      </div>
    );
  }

  if (type === 'safety') {
    return (
      <div
        className={`${boxSize} flex shrink-0 items-center justify-center ${
          hasAlert
            ? 'bg-red-100 text-red-600 dark:bg-red-950/70 dark:text-red-300'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        <ShieldAlert className={iconSize} />
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} flex shrink-0 items-center justify-center bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300`}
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
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
        <CarFront className="h-5 w-5" />
      </div>
    );
  }

  if (deviceId === 'clothesline') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
        <Shirt className="h-5 w-5" />
      </div>
    );
  }

  if (deviceId === 'house_lamp') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
        <Lightbulb className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
        isActive
          ? 'bg-red-100 text-red-600 dark:bg-red-950/70 dark:text-red-300'
          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      <ShieldAlert className="h-5 w-5" />
    </div>
  );
}

