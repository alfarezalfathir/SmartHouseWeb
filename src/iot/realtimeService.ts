import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { RealtimeStatus } from '@/iot/types';

export type TableChangePayload = RealtimePostgresChangesPayload<
  Record<string, unknown>
>;

export interface HouseRealtimeHandlers {
  onSubsystemChange: (payload: TableChangePayload) => void;
  onDeviceChange: (payload: TableChangePayload) => void;
  onDeviceCommandChange: (payload: TableChangePayload) => void;
  onNotificationChange: (payload: TableChangePayload) => void;
  onSensorReadingInsert: (payload: TableChangePayload) => void;
  onControlLogChange: (payload: TableChangePayload) => void;
  onStatusChange: (status: RealtimeStatus) => void;
}

export function subscribeToHouseRealtime(
  userId: string | null | undefined,
  handlers: HouseRealtimeHandlers
): () => void {
  const channel = supabase
    .channel(`smarthouse-realtime-${userId ?? 'anon'}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'subsystems' },
      (payload) => handlers.onSubsystemChange(payload as TableChangePayload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'devices' },
      (payload) => handlers.onDeviceChange(payload as TableChangePayload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'device_commands' },
      (payload) => handlers.onDeviceCommandChange(payload as TableChangePayload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications' },
      (payload) => handlers.onNotificationChange(payload as TableChangePayload)
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'sensor_readings' },
      (payload) => handlers.onSensorReadingInsert(payload as TableChangePayload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'control_logs' },
      (payload) => handlers.onControlLogChange(payload as TableChangePayload)
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        handlers.onStatusChange('connected');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        handlers.onStatusChange('reconnecting');
      } else if (status === 'CLOSED') {
        handlers.onStatusChange('disconnected');
      }
    });

  return () => {
    supabase.removeChannel(channel);
  };
}

