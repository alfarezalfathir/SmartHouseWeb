import { supabase } from '@/lib/supabase';
import { DEVICE_ORDER } from '@/lib/constants';
import {
  ControlLog,
  Device,
  DeviceCommand,
  ServiceResult,
} from '@/iot/types';

export function sortDevices(list: Device[]): Device[] {
  return [...list].sort((a, b) => {
    const idxA = DEVICE_ORDER.indexOf(a.id);
    const idxB = DEVICE_ORDER.indexOf(b.id);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

export async function fetchDevices(): Promise<ServiceResult<Device[]>> {
  const { data, error } = await supabase.from('devices').select('*');
  if (error) {
    return { data: [], error: error.message };
  }
  return {
    data: sortDevices((data as Device[]) || []),
    error: null,
  };
}

export interface HistoryQueryFilter {
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export async function fetchDeviceCommands(
  filter: HistoryQueryFilter = {}
): Promise<ServiceResult<DeviceCommand[]>> {
  let query = supabase
    .from('device_commands')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(filter.limit ?? 100);

  if (filter.dateFrom) {
    query = query.gte('created_at', `${filter.dateFrom}T00:00:00`);
  }
  if (filter.dateTo) {
    query = query.lte('created_at', `${filter.dateTo}T23:59:59`);
  }

  const { data, error } = await query;
  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data as DeviceCommand[]) || [], error: null };
}

export async function fetchControlLogs(
  filter: HistoryQueryFilter = {}
): Promise<{
  available: boolean;
  data: ControlLog[];
  error: string | null;
}> {
  let query = supabase
    .from('control_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(filter.limit ?? 150);

  if (filter.dateFrom) {
    query = query.gte('created_at', `${filter.dateFrom}T00:00:00`);
  }
  if (filter.dateTo) {
    query = query.lte('created_at', `${filter.dateTo}T23:59:59`);
  }

  const { data, error } = await query;
  if (error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes('does not exist') ||
      msg.includes('schema cache') ||
      error.code === '42P01'
    ) {
      return { available: false, data: [], error: null };
    }
    return { available: true, data: [], error: error.message };
  }

  return {
    available: true,
    data: (data as ControlLog[]) || [],
    error: null,
  };
}

export async function sendDeviceActionCommand(params: {
  device: Device;
  targetActive: boolean;
  actor: string;
  requestedBy: string | null;
}): Promise<ServiceResult<DeviceCommand | null>> {
  const { device, targetActive, actor, requestedBy } = params;
  const commandLabel = targetActive
    ? device.action_on_label
    : device.action_off_label;

  const { data, error } = await supabase
    .from('device_commands')
    .insert({
      device_id: device.id,
      target_active: targetActive,
      target_auto_mode: false,
      command_label: commandLabel,
      status: 'sending',
      actor,
      requested_by: requestedBy,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data: (data as DeviceCommand) ?? null, error: null };
}

export async function sendAutoModeCommand(params: {
  device: Device;
  nextAutoMode: boolean;
  actor: string;
  requestedBy: string | null;
}): Promise<ServiceResult<DeviceCommand | null>> {
  const { device, nextAutoMode, actor, requestedBy } = params;
  const commandLabel = nextAutoMode
    ? 'Ubah ke Mode Otomatis'
    : 'Ubah ke Mode Manual';

  let result = await supabase
    .from('device_commands')
    .insert({
      device_id: device.id,
      target_active: null,
      target_auto_mode: nextAutoMode,
      command_label: commandLabel,
      status: 'sending',
      actor,
      requested_by: requestedBy,
    })
    .select()
    .single();

  // Fallback if schema enforces NOT NULL on target_active
  if (result.error && result.error.code === '23502') {
    result = await supabase
      .from('device_commands')
      .insert({
        device_id: device.id,
        target_active: device.is_active,
        target_auto_mode: nextAutoMode,
        command_label: commandLabel,
        status: 'sending',
        actor,
        requested_by: requestedBy,
      })
      .select()
      .single();
  }

  if (result.error) {
    return { data: null, error: result.error.message };
  }
  return { data: (result.data as DeviceCommand) ?? null, error: null };
}

