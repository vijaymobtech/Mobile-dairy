import { type ChangeEvent, useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DB_KEY, LEGACY_KEY, TAGS_KEY, hasLegacyV1Data } from '../lib/storage';
import { InstallAppCard } from './InstallAppCard';

interface BackupPanelProps {
  recordCount: number;
  tagCount: number;
  customFieldCount: number;
  migratedCount: number;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportFile: (file: File) => void;
  onResetTags: () => void;
  onClearAllRecords: () => void;
}

export function BackupPanel({
  recordCount,
  tagCount,
  customFieldCount,
  migratedCount,
  onExportJson,
  onExportCsv,
  onImportFile,
  onResetTags,
  onClearAllRecords,
}: BackupPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const legacyV1Count = hasLegacyV1Data();

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportFile(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Export / Import */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6 lg:col-span-7">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-semibold text-slate-100">Offline Backup &amp; Restore</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            All repair entries live locally in this browser. Export regular JSON backups to keep
            your fault history portable across devices, or CSV files for spreadsheets.
          </p>
        </div>

        <div className="divide-y divide-slate-800">
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-medium text-slate-100">Export Full Backup (JSON)</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Includes schema v2 records, custom tags, enabled modules, and custom fields.
              </p>
            </div>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex min-h-[40px] w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              <Download className="h-3.5 w-3.5" />
              Download JSON
            </button>
          </div>

          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-medium text-slate-100">Export Spreadsheet (CSV)</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Includes all core columns and any active plugin extra fields.
              </p>
            </div>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex min-h-[40px] w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0d1424] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Download CSV
            </button>
          </div>

          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-medium text-slate-100">Import &amp; Merge Backup (JSON)</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Supports v1 arrays and v2 backup files. Existing entries with the same ID are
                updated; new entries are added.
              </p>
            </div>
            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Local Storage Summary & Maintenance */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6 lg:col-span-5">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-semibold text-slate-100">Storage &amp; Migration</h2>
          <p className="mt-1 text-xs text-slate-400">
            Local schema details for this browser.
          </p>
        </div>

        <dl className="divide-y divide-slate-800 text-sm">
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Schema version</dt>
            <dd className="font-mono text-xs tabular-nums text-slate-100">v2</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Stored repairs</dt>
            <dd className="font-mono text-xs tabular-nums text-slate-100">{recordCount}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Saved fault tags</dt>
            <dd className="font-mono text-xs tabular-nums text-slate-100">{tagCount}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Custom fields</dt>
            <dd className="font-mono text-xs tabular-nums text-slate-100">{customFieldCount}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Primary storage key</dt>
            <dd className="font-mono text-xs text-slate-300">{DB_KEY}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Tags storage key</dt>
            <dd className="font-mono text-xs text-slate-300">{TAGS_KEY}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-xs text-slate-400">Legacy v1 key ({LEGACY_KEY})</dt>
            <dd className="font-mono text-xs tabular-nums text-slate-300">
              {legacyV1Count > 0 ? `${legacyV1Count} found` : 'None'}
              {migratedCount > 0 ? ` (${migratedCount} migrated)` : ''}
            </dd>
          </div>
        </dl>

        <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onResetTags}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0d1424] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
            Restore Default Fault Tags
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllRecords();
                  setConfirmClear(false);
                }}
                className="min-h-[38px] flex-1 rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-400"
              >
                Confirm Erase All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={recordCount === 0}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950/60 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Erase All Local Repairs
            </button>
          )}
        </div>
      </section>
      </div>

      <InstallAppCard />
    </div>
  );
}
