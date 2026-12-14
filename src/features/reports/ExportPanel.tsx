'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { SUBSYSTEM_META, SUBSYSTEM_ORDER } from '@/lib/constants';
import { SubsystemType } from '@/types/smarthouse';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import { downloadRowsAsCsv, downloadSheetAsXlsx } from '@/lib/spreadsheet';

type ExportDataset =
  | 'all_bundle'
  | 'sensor_readings'
  | 'subsystems'
  | 'devices'
  | 'device_commands'
  | 'control_logs'
  | 'notifications';

function toSafeCellValue(val: unknown): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

export function ExportPanel() {
  const {
    user,
    subsystems,
    devices,
    deviceCommands,
    controlLogs,
    controlLogsAvailable,
    notifications,
    addToast,
  } = useSmartHouse();

  const [dataset, setDataset] = useState<ExportDataset>('sensor_readings');
  const [subsystemFilter, setSubsystemFilter] = useState<SubsystemType | 'all'>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [exportRows, setExportRows] = useState<Record<string, unknown>[]>([]);
  const [fetchingExport, setFetchingExport] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchDatasetRows = useCallback(async () => {
    setFetchingExport(true);
    setExportError(null);

    try {
      if (dataset === 'subsystems') {
        const filtered =
          subsystemFilter === 'all'
            ? subsystems
            : subsystems.filter((s) => s.type === subsystemFilter);
        setExportRows(
          filtered.map((s) => ({
            Tipe: s.type,
            Nama_Subsistem: getSubsystemTitle(s.type, s.title),
            Online: s.is_online ? 'Online' : 'Offline',
            Peringatan: s.has_alert ? 'Ya' : 'Tidak',
            Pembacaan_JSON: JSON.stringify(s.readings ?? {}),
            Metrik_JSON: JSON.stringify(s.metrics ?? {}),
            Terakhir_Terlihat: formatFullDateTime(s.last_seen_at),
            Diperbarui: formatFullDateTime(s.updated_at),
          }))
        );
        return;
      }

      if (dataset === 'devices') {
        const filtered =
          subsystemFilter === 'all'
            ? devices
            : devices.filter((d) => d.subsystem === subsystemFilter);
        setExportRows(
          filtered.map((d) => ({
            ID: d.id,
            Subsistem: getSubsystemTitle(d.subsystem),
            Nama_Perangkat: d.name,
            Mode: d.is_auto_mode ? 'Otomatis' : 'Manual',
            Aturan_Otomatisasi: d.automation_rule || '-',
            Status_Aktif: d.is_active ? d.active_label : d.inactive_label,
            Diperbarui: formatFullDateTime(d.updated_at),
          }))
        );
        return;
      }

      if (dataset === 'device_commands') {
        let query = supabase
          .from('device_commands')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(2000);
        if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00`);
        if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);

        const { data, error } = await query;
        if (error) {
          setExportError(error.message);
          setExportRows([]);
          return;
        }
        const rows = (data ?? deviceCommands).map((c) => ({
          ID: c.id,
          Perangkat: c.device_id,
          Perintah: c.command_label,
          Target_Aktif:
            c.target_active === null ? '-' : c.target_active ? 'Aktif' : 'Nonaktif',
          Target_Otomatis:
            c.target_auto_mode === null
              ? '-'
              : c.target_auto_mode
                ? 'Otomatis'
                : 'Manual',
          Status: c.status,
          Aktor: c.actor || '-',
          Error: c.error || '-',
          Dibuat: formatFullDateTime(c.created_at),
          Selesai: formatFullDateTime(c.completed_at),
        }));
        setExportRows(rows);
        return;
      }

      if (dataset === 'control_logs') {
        let query = supabase
          .from('control_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(2000);
        if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00`);
        if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);

        const { data, error } = await query;
        if (error) {
          setExportError(error.message);
          setExportRows([]);
          return;
        }
        const rows = (data ?? controlLogs).map((l) => ({
          ID: l.id,
          Perangkat: l.device_name,
          Perintah: l.command_label,
          Status: l.status,
          Waktu: formatFullDateTime(l.created_at),
        }));
        setExportRows(rows);
        return;
      }

      if (dataset === 'notifications') {
        let query = supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(2000);
        if (subsystemFilter !== 'all') {
          query = query.eq('subsystem', subsystemFilter);
        }
        if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00`);
        if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);

        const { data, error } = await query;
        if (error) {
          setExportError(error.message);
          setExportRows([]);
          return;
        }
        const rows = (data ?? notifications).map((n) => ({
          ID: n.id,
          Subsistem: getSubsystemTitle(n.subsystem),
          Tingkat: n.severity,
          Judul: n.title,
          Pesan: n.message,
          Sudah_Dibaca: n.is_read ? 'Ya' : 'Belum',
          Waktu: formatFullDateTime(n.created_at),
        }));
        setExportRows(rows);
        return;
      }

      let sensorQuery = supabase
        .from('sensor_readings')
        .select('*')
        .order('recorded_at', { ascending: false })
        .limit(5000);
      if (subsystemFilter !== 'all') {
        sensorQuery = sensorQuery.eq('subsystem', subsystemFilter);
      }
      if (dateFrom) {
        sensorQuery = sensorQuery.gte('recorded_at', `${dateFrom}T00:00:00`);
      }
      if (dateTo) {
        sensorQuery = sensorQuery.lte('recorded_at', `${dateTo}T23:59:59`);
      }

      const { data, error } = await sensorQuery;
      if (error) {
        setExportError(error.message);
        setExportRows([]);
        return;
      }

      setExportRows(
        (data ?? []).map((r) => ({
          ID: r.id,
          Subsistem: getSubsystemTitle(r.subsystem),
          Kode_Subsistem: r.subsystem,
          Parameter: r.parameter_name,
          Nilai: r.value,
          Satuan: r.unit || '',
          Waktu_Rekam: formatFullDateTime(r.recorded_at),
        }))
      );
    } finally {
      setFetchingExport(false);
    }
  }, [
    dataset,
    subsystemFilter,
    dateFrom,
    dateTo,
    subsystems,
    devices,
    deviceCommands,
    controlLogs,
    notifications,
  ]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void fetchDatasetRows();
      }
    });
    return () => {
      active = false;
    };
  }, [fetchDatasetRows, user?.id]);

  const handleDownloadXlsx = () => {
    const stamp = new Date().toISOString().slice(0, 10);

    if (dataset === 'all_bundle') {
      downloadSheetAsXlsx(
        [
          {
            name: 'Subsistem',
            rows: subsystems.map((s) => ({
              Tipe: s.type,
              Subsistem: getSubsystemTitle(s.type, s.title),
              Online: s.is_online ? 'Online' : 'Offline',
              Peringatan: s.has_alert ? 'Ya' : 'Tidak',
              Pembacaan: JSON.stringify(s.readings ?? {}),
              Terakhir_Terlihat: formatFullDateTime(s.last_seen_at),
            })),
          },
          {
            name: 'Perangkat',
            rows: devices.map((d) => ({
              ID: d.id,
              Subsistem: getSubsystemTitle(d.subsystem),
              Perangkat: d.name,
              Mode: d.is_auto_mode ? 'Otomatis' : 'Manual',
              Status: d.is_active ? d.active_label : d.inactive_label,
            })),
          },
          { name: 'Data_Sensor', rows: exportRows },
          {
            name: 'Riwayat_Perintah',
            rows: deviceCommands.map((c) => ({
              ID: c.id,
              Perangkat: c.device_id,
              Perintah: c.command_label,
              Status: c.status,
              Aktor: c.actor || '-',
              Waktu: formatFullDateTime(c.created_at),
            })),
          },
          {
            name: 'Notifikasi',
            rows: notifications.map((n) => ({
              ID: n.id,
              Subsistem: getSubsystemTitle(n.subsystem),
              Tingkat: n.severity,
              Judul: n.title,
              Pesan: n.message,
              Dibaca: n.is_read ? 'Ya' : 'Belum',
              Waktu: formatFullDateTime(n.created_at),
            })),
          },
        ],
        `SmartHouse1-Laporan-Lengkap-${stamp}.xlsx`
      );
      addToast({
        title: 'Laporan Excel Lengkap Diunduh',
        description: 'Berisi 5 sheet: Subsistem, Perangkat, Sensor, Perintah, Notifikasi.',
        variant: 'success',
      });
      return;
    }

    if (exportRows.length === 0) {
      addToast({ title: 'Tidak ada data untuk diunduh', variant: 'warning' });
      return;
    }

    downloadSheetAsXlsx(
      [{ name: 'Data', rows: exportRows }],
      `SmartHouse1-${dataset}-${stamp}.xlsx`
    );
    addToast({
      title: 'Berhasil mengunduh Excel (.xlsx)',
      description: `${exportRows.length} baris berhasil diekspor.`,
      variant: 'success',
    });
  };

  const handleDownloadCsv = () => {
    if (exportRows.length === 0) {
      addToast({ title: 'Tidak ada data untuk diunduh', variant: 'warning' });
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadRowsAsCsv(exportRows, `SmartHouse1-${dataset}-${stamp}.csv`);
    addToast({
      title: 'Berhasil mengunduh CSV (.csv)',
      description: `${exportRows.length} baris berhasil diekspor.`,
      variant: 'success',
    });
  };

  const previewColumns = useMemo(() => {
    if (exportRows.length === 0) return [];
    return Object.keys(exportRows[0]);
  }, [exportRows]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Dataset Laporan
            </label>
            <select
              value={dataset}
              onChange={(e) => setDataset(e.target.value as ExportDataset)}
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-2 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <option value="all_bundle">
                Laporan Lengkap (Semua Sheet .xlsx)
              </option>
              <option value="sensor_readings">
                Data Sensor (sensor_readings)
              </option>
              <option value="subsystems">
                Ringkasan Subsistem (subsystems)
              </option>
              <option value="devices">Status Perangkat (devices)</option>
              <option value="device_commands">
                Riwayat Perintah (device_commands)
              </option>
              {controlLogsAvailable && (
                <option value="control_logs">Log Kontrol (control_logs)</option>
              )}
              <option value="notifications">Notifikasi (notifications)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Filter Subsistem
            </label>
            <select
              value={subsystemFilter}
              onChange={(e) =>
                setSubsystemFilter(e.target.value as SubsystemType | 'all')
              }
              disabled={
                dataset === 'device_commands' || dataset === 'control_logs'
              }
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-2 text-xs font-semibold text-[#121D18] outline-none disabled:opacity-50 dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <option value="all">Semua Subsistem</option>
              {SUBSYSTEM_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBSYSTEM_META[s].title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-2 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-2 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E6DE] pt-4 dark:border-[#22332D]">
          <div className="flex items-center gap-2 text-xs text-[#55635C] dark:text-[#98A8A0]">
            <FileSpreadsheet className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
            <span className="tabular-nums">
              {fetchingExport
                ? 'Mengambil data...'
                : `${exportRows.length} baris siap diekspor`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchDatasetRows}
              disabled={fetchingExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3.5 py-2 text-xs font-semibold text-[#121D18] transition hover:bg-[#ECEEE6] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${fetchingExport ? 'animate-spin' : ''}`}
              />
              Muat Ulang Pratinjau
            </button>

            {dataset !== 'all_bundle' && (
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={exportRows.length === 0 || fetchingExport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#144738]/30 bg-white px-4 py-2 text-xs font-semibold text-[#144738] transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-700 dark:bg-[#121C19] dark:text-emerald-300"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh CSV (.csv)
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadXlsx}
              disabled={
                (dataset !== 'all_bundle' && exportRows.length === 0) ||
                fetchingExport
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#144738] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>

      {/* Preview Table */}
      <div className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
        <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
          Pratinjau Data ({Math.min(exportRows.length, 25)} baris pertama)
        </h2>

        {exportError ? (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            Gagal memuat data pratinjau: {exportError}
          </div>
        ) : exportRows.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[#F2F3ED] p-6 text-center text-xs text-[#55635C] dark:bg-[#192622] dark:text-[#98A8A0]">
            Tidak ada data pada filter yang dipilih. Pastikan Anda sudah masuk
            akun jika tabel dilindungi RLS.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E6DE] text-[#55635C] dark:border-[#22332D] dark:text-[#98A8A0]">
                  {previewColumns.map((col) => (
                    <th
                      key={col}
                      className="py-2.5 pr-4 font-semibold whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6DE]/60 dark:divide-[#22332D]/60">
                {exportRows.slice(0, 25).map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-[#F6F6F2]/70 dark:hover:bg-[#192622]/40"
                  >
                    {previewColumns.map((col) => (
                      <td
                        key={col}
                        className="max-w-xs truncate py-2.5 pr-4 tabular-nums text-[#121D18] dark:text-[#E7EEE9]"
                      >
                        {toSafeCellValue(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

