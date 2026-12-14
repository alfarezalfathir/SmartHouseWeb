'use client';

import { ChangeEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  Upload,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  ImportTarget,
  ParsedImportRow,
  downloadImportTemplate,
  parseAndValidateImportFile,
} from '@/lib/spreadsheet';

export function ImportPanel() {
  const { addToast, refreshAll } = useSmartHouse();

  const [importTarget, setImportTarget] =
    useState<ImportTarget>('sensor_readings');
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [importing, setImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<{
    inserted: number;
    error: string | null;
  } | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportResult(null);

    try {
      const validated = await parseAndValidateImportFile(file, importTarget);
      setParsedRows(validated);
    } catch {
      addToast({
        title: 'Gagal membaca file',
        description:
          'Pastikan format file adalah .xlsx, .xls, atau .csv yang valid.',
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

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
              Target Tabel Import
            </h2>
            <p className="mt-0.5 text-xs text-[#55635C] dark:text-[#98A8A0]">
              Unduh template terlebih dahulu agar nama kolom sesuai skema
              Supabase.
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
              className="rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3 py-2 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <option value="sensor_readings">
                Data Sensor (sensor_readings)
              </option>
              <option value="notifications">Notifikasi (notifications)</option>
            </select>

            <button
              type="button"
              onClick={() => downloadImportTemplate(importTarget, 'xlsx')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-white px-3 py-2 text-xs font-semibold text-[#121D18] hover:bg-[#F2F3ED] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <Download className="h-3.5 w-3.5" />
              Template .xlsx
            </button>
            <button
              type="button"
              onClick={() => downloadImportTemplate(importTarget, 'csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-white px-3 py-2 text-xs font-semibold text-[#121D18] hover:bg-[#F2F3ED] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9]"
            >
              <Download className="h-3.5 w-3.5" />
              Template .csv
            </button>
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D3D9CE] bg-[#F6F6F2]/70 px-6 py-10 text-center transition hover:border-[#144738] hover:bg-[#E6EFEA]/40 dark:border-[#2D423B] dark:bg-[#192622]/40 dark:hover:border-emerald-500">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6EFEA] text-[#144738] dark:bg-emerald-950/70 dark:text-emerald-300">
            <FileUp className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#121D18] dark:text-white">
            {importFileName
              ? `File terpilih: ${importFileName}`
              : 'Pilih file Excel (.xlsx / .xls) atau CSV (.csv)'}
          </p>
          <p className="mt-1 text-xs text-[#55635C] dark:text-[#98A8A0]">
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

      {parsedRows.length > 0 && (
        <div className="rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
                Hasil Validasi ({validImportPayloads.length} valid dari{' '}
                {parsedRows.length} baris)
              </h3>
              <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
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
                <tr className="border-b border-[#E4E6DE] text-[#55635C] dark:border-[#22332D] dark:text-[#98A8A0]">
                  <th className="py-2 pr-3 font-semibold">Baris</th>
                  <th className="py-2 pr-3 font-semibold">Subsistem</th>
                  <th className="py-2 pr-3 font-semibold">Ringkasan</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6DE]/60 dark:divide-[#22332D]/60">
                {parsedRows.slice(0, 100).map((row) => (
                  <tr key={row.rowNumber}>
                    <td className="py-2 pr-3 font-mono tabular-nums">
                      {row.display.baris}
                    </td>
                    <td className="py-2 pr-3 font-medium">
                      {row.display.subsistem}
                    </td>
                    <td className="py-2 pr-3">{row.display.detail}</td>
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
  );
}

