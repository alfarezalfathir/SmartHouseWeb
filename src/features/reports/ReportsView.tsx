'use client';

import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { ExportPanel } from '@/features/reports/ExportPanel';
import { ImportPanel } from '@/features/reports/ImportPanel';

export function ReportsView() {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
          Pilih mode ekspor untuk mengunduh laporan terstruktur atau impor untuk
          mengunggah data baru.
        </p>

        <div className="flex items-center rounded-xl border border-[#E4E6DE] bg-white p-1 text-xs dark:border-[#22332D] dark:bg-[#121C19]">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold transition ${
              activeTab === 'export'
                ? 'bg-[#144738] text-white'
                : 'text-[#55635C] dark:text-[#98A8A0]'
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
                : 'text-[#55635C] dark:text-[#98A8A0]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Import Data
          </button>
        </div>
      </div>

      {activeTab === 'export' ? <ExportPanel /> : <ImportPanel />}
    </div>
  );
}

