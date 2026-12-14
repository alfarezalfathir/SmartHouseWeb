import * as XLSX from 'xlsx';
import { SUBSYSTEM_ORDER } from '@/lib/constants';
import { NotificationSeverity } from '@/types/smarthouse';

export type ImportTarget = 'sensor_readings' | 'notifications';

export interface ParsedImportRow {
  rowNumber: number;
  valid: boolean;
  error?: string;
  payload?: Record<string, unknown>;
  display: {
    baris: string;
    subsistem: string;
    detail: string;
  };
}

const VALID_SUBSYSTEMS = new Set<string>(SUBSYSTEM_ORDER);
const VALID_SEVERITIES = new Set<string>(['critical', 'warning', 'info']);

export function downloadSheetAsXlsx(
  sheets: { name: string; rows: Record<string, unknown>[] }[],
  filename: string
): void {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const safeRows = sheet.rows.length > 0 ? sheet.rows : [{ Info: 'Kosong' }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  }
  XLSX.writeFile(wb, filename);
}

export function downloadRowsAsCsv(
  rows: Record<string, unknown>[],
  filename: string
): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadImportTemplate(
  target: ImportTarget,
  format: 'xlsx' | 'csv'
): void {
  const sampleRows =
    target === 'sensor_readings'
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

  if (format === 'xlsx') {
    downloadSheetAsXlsx(
      [{ name: 'Template', rows: sampleRows }],
      `template-import-${target}.xlsx`
    );
  } else {
    downloadRowsAsCsv(sampleRows, `template-import-${target}.csv`);
  }
}

export async function parseAndValidateImportFile(
  file: File,
  target: ImportTarget
): Promise<ParsedImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];

  const rawList = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[firstSheet],
    { defval: '' }
  );

  return rawList.map((row, idx) => {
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
          baris: String(rowNum),
          subsistem: subsystem || '-',
          detail: 'Subsistem tidak dikenal',
        },
      };
    }

    if (target === 'sensor_readings') {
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
            baris: String(rowNum),
            subsistem: subsystem,
            detail: 'Parameter kosong',
          },
        };
      }
      if (Number.isNaN(numVal)) {
        return {
          rowNumber: rowNum,
          valid: false,
          error: 'value harus berupa angka',
          display: {
            baris: String(rowNum),
            subsistem: subsystem,
            detail: `${param}: nilai bukan angka`,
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
          baris: String(rowNum),
          subsistem: subsystem,
          detail: `${param} = ${numVal} ${unit}`.trim(),
        },
      };
    }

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
          baris: String(rowNum),
          subsistem: subsystem,
          detail: 'Judul/Pesan kosong',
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
        baris: String(rowNum),
        subsistem: subsystem,
        detail: `[${severity}] ${title}`,
      },
    };
  });
}

