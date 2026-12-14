export type SubsystemType = 'parking' | 'laundry_light' | 'safety' | 'energy';

export type DeviceId =
  | 'parking_gate'
  | 'clothesline'
  | 'house_lamp'
  | 'safety_alarm';

export type CommandStatus = 'sending' | 'success' | 'failed';

export type NotificationSeverity = 'critical' | 'warning' | 'info';

export type RealtimeStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface Profile {
  id: string;
  name: string | null;
  role: string | null;
  created_at: string;
}

export interface Subsystem {
  type: SubsystemType;
  title: string;
  is_online: boolean;
  has_alert: boolean;
  readings: unknown;
  metrics: unknown;
  last_seen_at: string | null;
  updated_at: string | null;
}

export interface Device {
  id: DeviceId;
  subsystem: SubsystemType;
  name: string;
  is_auto_mode: boolean;
  automation_rule: string | null;
  is_active: boolean;
  active_label: string;
  inactive_label: string;
  action_on_label: string;
  action_off_label: string;
  requires_confirmation: boolean;
  updated_at: string | null;
}

export interface DeviceCommand {
  id: string;
  device_id: DeviceId;
  target_active: boolean | null;
  target_auto_mode: boolean | null;
  command_label: string;
  status: CommandStatus;
  actor: string | null;
  requested_by: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface SensorReading {
  id: string;
  subsystem: SubsystemType;
  parameter_name: string;
  unit: string | null;
  value: number;
  recorded_at: string;
}

export interface AppNotification {
  id: string;
  alert_key: string | null;
  title: string;
  message: string;
  subsystem: SubsystemType;
  severity: NotificationSeverity;
  is_read: boolean;
  created_at: string;
}

export interface HouseMember {
  user_id: string;
  added_at: string;
}

export interface ControlLog {
  id: string;
  device_name: string;
  command_label: string;
  created_at: string;
  status: string;
  actor?: string | null;
  device_id?: string | null;
  source?: string | null;
  error?: string | null;
}

export interface NormalizedReadingItem {
  key: string;
  label: string;
  value: string;
  unit?: string;
}

export interface ServiceResult<T> {
  data: T;
  error: string | null;
}

