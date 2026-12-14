import { supabase } from '@/lib/supabase';
import {
  AppNotification,
  ServiceResult,
  SubsystemType,
} from '@/iot/types';

export interface NotificationQueryFilter {
  subsystem?: SubsystemType | 'all';
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export async function fetchNotifications(
  filter: NotificationQueryFilter = {}
): Promise<ServiceResult<AppNotification[]>> {
  let query = supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(filter.limit ?? 150);

  if (filter.subsystem && filter.subsystem !== 'all') {
    query = query.eq('subsystem', filter.subsystem);
  }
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
  return { data: (data as AppNotification[]) || [], error: null };
}

export async function markNotificationAsRead(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);

  return { error: error ? error.message : null };
}

export async function markAllNotificationsAsRead(): Promise<{
  error: string | null;
}> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false);

  return { error: error ? error.message : null };
}

