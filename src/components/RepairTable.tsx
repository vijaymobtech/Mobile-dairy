import { useState } from 'react';
import { Download, Pencil, Search, Trash2 } from 'lucide-react';
import type { PluginFieldDef, RepairRecord, RepairStatus } from '../types';
import { formatMinutes } from '../lib/storage';

type StatusFilter = 'All' | RepairStatus;

interface RepairTableProps {
  records: RepairRecord[];
  activePluginFields: PluginFieldDef[];
  onEdit: (record: RepairRecord) => void;
  onDelete: (id: string) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onFocusNewEntry: () => void;
  compact?: boolean;
}

const STATUS_TEXT_COLOR: Record<RepairStatus, string> = {
  Repaired: 'text-emerald-400',
  'In Progress': 'text-amber-400',
  'Returned / Unfixed': 'text-rose-400',
};

const FILTER_OPTIONS: StatusFilter[] = ['All', 'Repaired', 'In Progress', 'Returned / Unfixed'];

export function RepairTable({
  records,
  activePluginFields,
  onEdit,
  onDelete,
  onExportCsv,
  onExportJson,
  onFocusNewEntry,
  compact = false,
}: RepairTableProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      r.dateIn,
      r.status,
      r.model,
      r.refCode,
      r.faultSource,
      r.tags.join(' '),
      r.chargerReading,
      r.dcReading,
      r.actionTaken,
      ...Object.values(r.extra || {}),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const hasAnyExtraData =
    activePluginFields.length > 0 ||
    records.some((r) => Object.values(r.extra || {}).some((v) => v && v.trim() !== ''));

  function getExtraPairs(record: RepairRecord): Array<{ label: string; value: string }> {
    if (window.MRS) {
      return window.MRS.renderExtraSummary(record.extra || {}, activePluginFields);
    }
    return Object.entries(record.extra || {})
      .filter(([, v]) => v && v.trim() !== '')
      .map(([k, v]) => ({ label: k, value: v }));
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-semibold text-slate-100">Repair Log</h2>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {filtered.length === records.length
                ? `${records.length} ${records.length === 1 ? 'entry' : 'entries'}`
                : `${filtered.length} of ${records.length}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/80 bg-[#0d1424] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              CSV
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/80 bg-[#0d1424] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              JSON
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search model, fault, DC reading, tool..."
              className="w-full rounded-lg border border-slate-700/80 bg-[#0d1424] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by repair status"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0d1424] p-1"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatusFilter(opt)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt === 'Returned / Unfixed' ? 'Returned' : opt}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table / Empty State */}
      {records.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
          <p className="text-sm font-medium text-slate-200">No repair entries logged yet</p>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
            Save your first device fault, DC power supply reading, and bench time. Records stay
            stored offline on this browser and can be exported anytime.
          </p>
          <button
            type="button"
            onClick={onFocusNewEntry}
            className="mt-5 min-h-[40px] whitespace-nowrap rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            Log First Repair
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
          <p className="text-sm font-medium text-slate-200">No matching repairs found</p>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing your search query or switching the status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('All');
            }}
            className="mt-4 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bench-scroll mt-2 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                <th className="py-3 pr-4">Date In &amp; Status</th>
                <th className="py-3 pr-4">Model</th>
                <th className="py-3 pr-4">Exact Fault</th>
                {!compact && <th className="py-3 pr-4">Charger / DC</th>}
                {compact && <th className="py-3 pr-4">Power Readings</th>}
                {!compact && <th className="py-3 pr-4">Action Taken</th>}
                {hasAnyExtraData && <th className="py-3 pr-4">Module Fields</th>}
                <th className="py-3 pr-4 text-right">Time</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.map((r) => {
                const extraPairs = getExtraPairs(r);
                const isConfirmingDelete = confirmDeleteId === r.id;
                const displayDate = r.dateIn ? r.dateIn.replace('T', ' ') : '—';

                return (
                  <tr
                    key={r.id}
                    className="align-top transition-colors duration-100 hover:bg-slate-800/30"
                  >
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <div className="font-mono text-xs tabular-nums text-slate-300">
                        {displayDate}
                      </div>
                      <div className={`mt-1 text-xs font-medium ${STATUS_TEXT_COLOR[r.status]}`}>
                        {r.status}
                      </div>
                    </td>

                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-slate-100">{r.model}</div>
                      {r.refCode && (
                        <div className="mt-0.5 font-mono text-xs text-slate-400">{r.refCode}</div>
                      )}
                    </td>

                    <td className="py-3.5 pr-4">
                      <div className="text-slate-200">{r.faultSource}</div>
                      {r.tags.length > 0 && (
                        <div className="mt-1 text-xs text-sky-400">
                          {r.tags.join(' · ')}
                        </div>
                      )}
                      {compact && r.actionTaken && (
                        <div className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {r.actionTaken}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
                      <div>Chg: {r.chargerReading || '—'}</div>
                      <div className="mt-1 text-slate-400">DC: {r.dcReading || '—'}</div>
                    </td>

                    {!compact && (
                      <td className="max-w-[260px] py-3.5 pr-4 text-xs leading-relaxed text-slate-300">
                        {r.actionTaken || '—'}
                      </td>
                    )}

                    {hasAnyExtraData && (
                      <td className="py-3.5 pr-4 text-xs text-slate-300">
                        {extraPairs.length > 0 ? (
                          <div className="space-y-0.5">
                            {extraPairs.map((pair, idx) => (
                              <div key={`${pair.label}-${idx}`}>
                                <span className="text-slate-500">{pair.label}: </span>
                                <span className="font-mono text-slate-200">{pair.value}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    )}

                    <td className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
                      {formatMinutes(r.workMinutes)}
                    </td>

                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(r)}
                          aria-label={`Edit ${r.model}`}
                          title="Edit entry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-sky-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(r.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-rose-500/20 px-2 py-1 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/30"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.id)}
                            aria-label={`Delete ${r.model}`}
                            title="Delete entry"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
