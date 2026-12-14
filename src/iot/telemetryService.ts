import { supabase } from '@/lib/supabase';
import { SUBSYSTEM_ORDER } from '@/lib/constants';
import {
  SensorReading,
  ServiceResult,
  Subsystem,
  SubsystemType,
} from '@/iot/types';

export function sortSubsystems(list: Subsystem[]): Subsystem[] {
  return [...list].sort((a, b) => {
    const idxA = SUBSYSTEM_ORDER.indexOf(a.type);
    const idxB = SUBSYSTEM_ORDER.indexOf(b.type);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

export async function fetchSubsystems(): Promise<ServiceResult<Subsystem[]>> {
  const { data, error } = await supabase.from('subsystems').select('*');
  if (error) {
    return { data: [], error: error.message };
  }
  return {
    data: sortSubsystems((data as Subsystem[]) || []),
    error: null,
  };
}

export async function fetchRecentSensorReadings(
  limit = 300
): Promise<ServiceResult<SensorReading[]>> {
  const { data, error } = await supabase
    .from('sensor_readings')
    .select('*')
    .order('recorded_at', { ascending: false })
    .limit(limit);

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data as SensorReading[]) || [], error: null };
}

export interface SensorQueryFilter {
  subsystem?: SubsystemType | 'all';
  sinceIso?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export async function fetchFilteredSensorReadings(
  filter: SensorQueryFilter = {}
): Promise<ServiceResult<SensorReading[]>> {
  let query = supabase
    .from('sensor_readings')
    .select('*')
    .order('recorded_at', { ascending: false })
    .limit(filter.limit ?? 1000);

  if (filter.subsystem && filter.subsystem !== 'all') {
    query = query.eq('subsystem', filter.subsystem);
  }
  if (filter.sinceIso) {
    query = query.gte('recorded_at', filter.sinceIso);
  }
  if (filter.dateFrom) {
    query = query.gte('recorded_at', `${filter.dateFrom}T00:00:00`);
  }
  if (filter.dateTo) {
    query = query.lte('recorded_at', `${filter.dateTo}T23:59:59`);
  }

  const { data, error } = await query;
  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data as SensorReading[]) || [], error: null };
}

export async function insertImportBatch(
  targetTable: 'sensor_readings' | 'notifications',
  rows: Record<string, unknown>[],
  batchSize = 100
): Promise<{ inserted: number; error: string | null }> {
  let inserted = 0;

  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await supabase.from(targetTable).insert(chunk);
    if (error) {
      return { inserted, error: error.message };
    }
    inserted += chunk.length;
  }

  return { inserted, error: null };
}

