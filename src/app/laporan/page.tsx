'use client';

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/supabase';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  SUBSYSTEM_META,
  SUBSYSTEM_ORDER,
  NotificationSeverity,
  SubsystemType,
} from '@/types/smarthouse';
import { formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';

type ExportDataset =
  | 'all_bundle'
  | 'sensor_readings'
  | 'subsystems'
  | 'devices'
  | 'device_commands'
  | 'control_logs'
  | 'notifications';

type ImportTarget = 'sensor_readings' | 'notifications';

interface ParsedImportRow {
  rowNumber: number;
  valid: boolean;
  error?: string;
  payload?: Record<string, unknown>;
  display: Record<string, string>;
}

const VALID_SUBSYSTEMS = new Set<string>(SUBSYSTEM_ORDER);
const VALID_SEVERITIES = new Set<string>(['critical', 'warning', 'info']);

function toSafeCellValue(val: unknown): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

export default function LaporanPage() {
  const {
    user,
    subsystems,
    devices,
    deviceCommands,
    controlLogs,
    controlLogsAvailable,
    notifications,
    addToast,
    refreshAll,
  } = useSmartHouse();

  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');

  // Export states
  const [dataset, setDataset] = useState<ExportDataset>('sensor_readings');
  const [subsystemFilter, setSubsystemFilter] = useState<SubsystemType | 'all'>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [exportRows, setExportRows] = useState<Record<string, unknown>[]>([]);
  const [fetchingExport, setFetchingExport] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Import states
  const [importTarget, setImportTarget] = useState<ImportTarget>('sensor_readings');
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [importing, setImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<{
    inserted: number;
    error: string | null;
  } | null>(null);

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

      // Default: sensor_readings or all_bundle preview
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

      const mapped = (data ?? []).map((r) => ({
        ID: r.id,
        Subsistem: getSubsystemTitle(r.subsystem),
        Kode_Subsistem: r.subsystem,
        Parameter: r.parameter_name,
        Nilai: r.value,
        Satuan: r.unit || '',
        Waktu_Rekam: formatFullDateTime(r.recorded_at),
      }));
      setExportRows(mapped);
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

  const handleDownloadXlsx = async () => {
    const stamp = new Date().toISOString().slice(0, 10);

    if (dataset === 'all_bundle') {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          subsystems.map((s) => ({
            Tipe: s.type,
            Subsistem: getSubsystemTitle(s.type, s.title),
            Online: s.is_online ? 'Online' : 'Offline',
            Peringatan: s.has_alert ? 'Ya' : 'Tidak',
            Pembacaan: JSON.stringify(s.readings ?? {}),
            Terakhir_Terlihat: formatFullDateTime(s.last_seen_at),
          }))
        ),
        'Subsistem'
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          devices.map((d) => ({
            ID: d.id,
            Subsistem: getSubsystemTitle(d.subsystem),
            Perangkat: d.name,
            Mode: d.is_auto_mode ? 'Otomatis' : 'Manual',
            Status: d.is_active ? d.active_label : d.inactive_label,
          }))
        ),
        'Perangkat'
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(exportRows.length > 0 ? exportRows : [{ Info: 'Kosong' }]),
        'Data_Sensor'
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          deviceCommands.map((c) => ({
            ID: c.id,
            Perangkat: c.device_id,
            Perintah: c.command_label,
            Status: c.status,
            Aktor: c.actor || '-',
            Waktu: formatFullDateTime(c.created_at),
          }))
        ),
        'Riwayat_Perintah'
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          notifications.map((n) => ({
            ID: n.id,
            Subsistem: getSubsystemTitle(n.subsystem),
            Tingkat: n.severity,
            Judul: n.title,
            Pesan: n.message,
            Dibaca: n.is_read ? 'Ya' : 'Belum',
            Waktu: formatFullDateTime(n.created_at),
          }))
        ),
        'Notifikasi'
      );

      XLSX.writeFile(wb, `SmartHouse1-Laporan-Lengkap-${stamp}.xlsx`);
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

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    XLSX.writeFile(wb, `SmartHouse1-${dataset}-${stamp}.xlsx`);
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
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartHouse1-${dataset}-${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      title: 'Berhasil mengunduh CSV (.csv)',
      description: `${exportRows.length} baris berhasil diekspor.`,
      variant: 'success',
    });
  };

  const handleDownloadTemplate = (format: 'xlsx' | 'csv') => {
    const sampleRows =
      importTarget === 'sensor_readings'
        ? [
            {
              subsystem: 'laundry_light',
              parameter_name: 'Suhu',
              unit: '°C',
              value: 29.5,
              recorded_at: new Date().toISOString(),
            },
            {
              subsystem: 'safety',
              parameter_name: 'Kadar Gas',
              unit: 'ppm',
              value: 145,
              recorded_at: new Date().toISOString(),
            },
          ]
        : [
            {
              subsystem: 'energy',
              severity: 'warning',
              title: 'Kapasitas Baterai Menurun',
              message: 'Baterai berada di 65%. Periksa panel surya.',
              alert_key: 'battery_low_manual',
              is_read: false,
            },
          ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    if (format === 'xlsx') {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Template');
      XLSX.writeFile(wb, `template-import-${importTarget}.xlsx`);
    } else {
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `template-import-${importTarget}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportResult(null);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        setParsedRows([]);
        return;
      }

      const rawList = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[firstSheet],
        { defval: '' }
      );

      const validated: ParsedImportRow[] = rawList.map((row, idx) => {
        const rowNum = idx + 2;
        const normalized: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) {
          normalized[k.trim().toLowerCase()] = v;
        }

        const subsystem = String(
          normalized.subsystem || normalized.kode_subsistem || ''
        )
          .trim()
          .toLowerCase();

        if (!VALID_SUBSYSTEMS.has(subsystem)) {
          return {
            rowNumber: rowNum,
            valid: false,
            error: `Subsistem "${subsystem || '-'}" tidak valid (harus parking, laundry_light, safety, atau energy)`,
            display: {
              Baris: String(rowNum),
              Subsistem: subsystem || '-',
              Detail: 'Subsistem tidak dikenal',
            },
          };
        }

        if (importTarget === 'sensor_readings') {
          const param = String(
            normalized.parameter_name || normalized.parameter || ''
          ).trim();
          const numVal = Number(normalized.value ?? normalized.nilai);
          const unit = String(normalized.unit || normalized.satuan || '').trim();
          const rawTime = String(
            normalized.recorded_at || normalized.waktu_rekam || ''
          ).trim();
          const recordedAt =
            rawTime && !Number.isNaN(new Date(rawTime).getTime())
              ? new Date(rawTime).toISOString()
              : new Date().toISOString();

          if (!param) {
            return {
              rowNumber: rowNum,
              valid: false,
              error: 'parameter_name wajib diisi',
              display: {
                Baris: String(rowNum),
                Subsistem: subsystem,
                Detail: 'Parameter kosong',
              },
            };
          }
          if (Number.isNaN(numVal)) {
            return {
              rowNumber: rowNum,
              valid: false,
              error: 'value harus berupa angka',
              display: {
                Baris: String(rowNum),
                Subsistem: subsystem,
                Detail: `${param}: nilai bukan angka`,
              },
            };
          }

          return {
            rowNumber: rowNum,
            valid: true,
            payload: {
              subsystem,
              parameter_name: param,
              unit: unit || null,
              value: numVal,
              recorded_at: recordedAt,
            },
            display: {
              Baris: String(rowNum),
              Subsistem: subsystem,
              Detail: `${param} = ${numVal} ${unit}`.trim(),
            },
          };
        }

        // importTarget === 'notifications'
        const title = String(normalized.title || normalized.judul || '').trim();
        const message = String(normalized.message || normalized.pesan || '').trim();
        const severityRaw = String(
          normalized.severity || normalized.tingkat || 'info'
        )
          .trim()
          .toLowerCase();
        const severity: NotificationSeverity = VALID_SEVERITIES.has(severityRaw)
          ? (severityRaw as NotificationSeverity)
          : 'info';

        if (!title || !message) {
          return {
            rowNumber: rowNum,
            valid: false,
            error: 'title dan message wajib diisi',
            display: {
              Baris: String(rowNum),
              Subsistem: subsystem,
              Detail: 'Judul/Pesan kosong',
            },
          };
        }

        return {
          rowNumber: rowNum,
          valid: true,
          payload: {
            subsystem,
            severity,
            title,
            message,
            alert_key: String(normalized.alert_key || '').trim() || null,
            is_read:
              String(normalized.is_read || '').toLowerCase() === 'true' ||
              String(normalized.is_read || '').toLowerCase() === 'ya',
          },
          display: {
            Baris: String(rowNum),
            Subsistem: subsystem,
            Detail: `[${severity}] ${title}`,
          },
        };
      });

      setParsedRows(validated);
    } catch {
      addToast({
        title: 'Gagal membaca file',
        description: 'Pastikan format file adalah .xlsx, .xls, atau .csv yang valid.',
        variant: 'error',
      });
      setParsedRows([]);
    } finally {
      e.target.value = '';
    }
  };

  const validImportPayloads = useMemo(
    () =>
      parsedRows
        .filter((r) => r.valid && r.payload)
        .map((r) => r.payload as Record<string, unknown>),
    [parsedRows]
  );

  const handleExecuteImport = async () => {
    if (validImportPayloads.length === 0) return;
    setImporting(true);
    setImportResult(null);

    let insertedTotal = 0;
    const batchSize = 100;

    try {
      for (let i = 0; i < validImportPayloads.length; i += batchSize) {
        const chunk = validImportPayloads.slice(i, i + batchSize);
        const { error } = await supabase.from(importTarget).insert(chunk);
        if (error) {
          setImportResult({
            inserted: insertedTotal,
            error: error.message,
          });
          addToast({
            title: 'Impor terhenti',
            description: error.message,
            variant: 'error',
          });
          return;
        }
        insertedTotal += chunk.length;
      }

      setImportResult({ inserted: insertedTotal, error: null });
      addToast({
        title: 'Impor Berhasil',
        description: `${insertedTotal} baris ditambahkan ke tabel ${importTarget}.`,
        variant: 'success',
      });
      await refreshAll();
    } finally {
      setImporting(false);
    }
  };

  const previewColumns = useMemo(() => {
    if (exportRows.length === 0) return [];
    return Object.keys(exportRows[0]);
  }, [exportRows]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
            Laporan &amp; Data
          </h1>
          <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
            Export laporan ke Excel / CSV dan impor data sensor atau notifikasi ke
            Supabase
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center rounded-xl border border-[#E5E7DF] bg-white p-1 text-xs dark:border-[#253630] dark:bg-[#131D1A]">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold transition ${
              activeTab === 'export'
                ? 'bg-[#144738] text-white'
                : 'text-[#5C6B63] dark:text-[#98A8A0]'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            Export Laporan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold transition ${
              activeTab === 'import'
                ? 'bg-[#144738] text-white'
                : 'text-[#5C6B63] dark:text-[#98A8A0]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Import Data
          </button>
        </div>
      </div>

      {activeTab === 'export' ? (
        <div className="space-y-5">
          {/* Export Configuration Card */}
          <div className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5C6B63] dark:text-[#98A8A0]">
                  Dataset Laporan
                </label>
                <select
                  value={dataset}
                  onChange={(e) => setDataset(e.target.value as ExportDataset)}
                  className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-2 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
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
                    <option value="control_logs">
                      Log Kontrol (control_logs)
                    </option>
                  )}
                  <option value="notifications">
                    Notifikasi (notifications)
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5C6B63] dark:text-[#98A8A0]">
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
                  className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-2 text-xs font-semibold text-[#14201B] outline-none disabled:opacity-50 dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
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
                <label className="mb-1.5 block text-xs font-semibold text-[#5C6B63] dark:text-[#98A8A0]">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-2 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5C6B63] dark:text-[#98A8A0]">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-2 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7DF] pt-4 dark:border-[#253630]">
              <div className="flex items-center gap-2 text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                <FileSpreadsheet className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
                <span>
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3.5 py-2 text-xs font-semibold text-[#14201B] transition hover:bg-[#ECEEE6] dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#144738]/30 bg-white px-4 py-2 text-xs font-semibold text-[#144738] transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-700 dark:bg-[#131D1A] dark:text-emerald-300"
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
          <div className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
            <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
              Pratinjau Data ({Math.min(exportRows.length, 25)} baris pertama)
            </h2>

            {exportError ? (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                Gagal memuat data pratinjau: {exportError}
              </div>
            ) : exportRows.length === 0 ? (
              <p className="mt-3 rounded-xl bg-[#F3F4EE] p-6 text-center text-xs text-[#5C6B63] dark:bg-[#1B2925] dark:text-[#98A8A0]">
                Tidak ada data pada filter yang dipilih. Pastikan Anda sudah masuk akun
                jika tabel dilindungi RLS.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7DF] text-[#5C6B63] dark:border-[#253630] dark:text-[#98A8A0]">
                      {previewColumns.map((col) => (
                        <th key={col} className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7DF]/60 dark:divide-[#253630]/60">
                    {exportRows.slice(0, 25).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F7F7F3]/70 dark:hover:bg-[#1B2925]/40">
                        {previewColumns.map((col) => (
                          <td
                            key={col}
                            className="max-w-xs truncate py-2.5 pr-4 text-[#14201B] dark:text-[#E8EFEA]"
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
      ) : (
        /* Import Tab */
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
                  Target Tabel Import
                </h2>
                <p className="mt-0.5 text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  Unduh template terlebih dahulu agar nama kolom sesuai skema Supabase.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Pilih tabel target impor"
                  value={importTarget}
                  onChange={(e) => {
                    setImportTarget(e.target.value as ImportTarget);
                    setParsedRows([]);
                    setImportFileName(null);
                    setImportResult(null);
                  }}
                  className="rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3 py-2 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
                >
                  <option value="sensor_readings">
                    Data Sensor (sensor_readings)
                  </option>
                  <option value="notifications">Notifikasi (notifications)</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-white px-3 py-2 text-xs font-semibold text-[#14201B] hover:bg-[#F3F4EE] dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('csv')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-white px-3 py-2 text-xs font-semibold text-[#14201B] hover:bg-[#F3F4EE] dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template .csv
                </button>
              </div>
            </div>

            {/* File Upload Area */}
            <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D3D9CE] bg-[#F7F7F3]/70 px-6 py-10 text-center transition hover:border-[#144738] hover:bg-[#E5EFEA]/40 dark:border-[#2D423B] dark:bg-[#1B2925]/40 dark:hover:border-emerald-500">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5EFEA] text-[#144738] dark:bg-emerald-950/70 dark:text-emerald-300">
                <FileUp className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#14201B] dark:text-white">
                {importFileName
                  ? `File terpilih: ${importFileName}`
                  : 'Pilih file Excel (.xlsx / .xls) atau CSV (.csv)'}
              </p>
              <p className="mt-1 text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                Data akan divalidasi terlebih dahulu sebelum dikirim ke Supabase.
              </p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          {/* Import Result Banner */}
          {importResult && (
            <div
              className={`rounded-2xl border p-4 text-xs font-medium ${
                importResult.error
                  ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
              }`}
            >
              {importResult.error
                ? `Berhasil mengimpor ${importResult.inserted} baris sebelum terjadi error: ${importResult.error}`
                : `Selesai! ${importResult.inserted} baris berhasil diimpor ke tabel ${importTarget}.`}
            </div>
          )}

          {/* Validation Preview */}
          {parsedRows.length > 0 && (
            <div className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#14201B] dark:text-white">
                    Hasil Validasi ({validImportPayloads.length} valid dari{' '}
                    {parsedRows.length} baris)
                  </h3>
                  <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                    Hanya baris yang valid yang akan dimasukkan ke database.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={validImportPayloads.length === 0 || importing}
                  onClick={handleExecuteImport}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#144738] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-50"
                >
                  {importing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Impor {validImportPayloads.length} Baris Valid ke Supabase
                </button>
              </div>

              <div className="mt-4 max-h-80 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7DF] text-[#5C6B63] dark:border-[#253630] dark:text-[#98A8A0]">
                      <th className="py-2 pr-3 font-semibold">Baris</th>
                      <th className="py-2 pr-3 font-semibold">Subsistem</th>
                      <th className="py-2 pr-3 font-semibold">Ringkasan</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7DF]/60 dark:divide-[#253630]/60">
                    {parsedRows.slice(0, 100).map((row) => (
                      <tr key={row.rowNumber}>
                        <td className="py-2 pr-3 font-mono">{row.display.Baris}</td>
                        <td className="py-2 pr-3 font-medium">
                          {row.display.Subsistem}
                        </td>
                        <td className="py-2 pr-3">{row.display.Detail}</td>
                        <td className="py-2">
                          {row.valid ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                              <AlertCircle className="h-3.5 w-3.5" />
                              {row.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
