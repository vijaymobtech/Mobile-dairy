import { type FormEvent, type RefObject, useEffect, useState } from 'react';
import { Play, Plus, RotateCcw, Square, X } from 'lucide-react';
import type { PluginFieldDef, RepairRecord, RepairStatus } from '../types';

export interface FormDraft {
  id: string | null;
  dateIn: string;
  model: string;
  refCode: string;
  status: RepairStatus;
  tags: string[];
  faultSource: string;
  chargerReading: string;
  dcReading: string;
  workMinutes: number;
  actionTaken: string;
  extra: Record<string, string>;
}

interface RepairFormProps {
  draft: FormDraft;
  onChangeDraft: (next: FormDraft) => void;
  availableTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  activePluginFields: PluginFieldDef[];
  onSubmit: (recordDraft: FormDraft) => void;
  onReset: () => void;
  modelInputRef: RefObject<HTMLInputElement | null>;
}

export function RepairForm({
  draft,
  onChangeDraft,
  availableTags,
  onAddTag,
  onRemoveTag,
  activePluginFields,
  onSubmit,
  onReset,
  modelInputRef,
}: RepairFormProps) {
  const [newTagText, setNewTagText] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const formattedTimer = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
    elapsedSec % 60
  ).padStart(2, '0')}`;

  function handleTimerToggle() {
    if (isRunning) {
      setIsRunning(false);
      const addedMinutes = Math.max(1, Math.round(elapsedSec / 60));
      onChangeDraft({
        ...draft,
        workMinutes: Math.max(0, Number(draft.workMinutes || 0) + addedMinutes),
      });
    } else {
      setIsRunning(true);
    }
  }

  function handleTimerReset() {
    setIsRunning(false);
    setElapsedSec(0);
  }

  function handleToggleTag(tag: string) {
    const exists = draft.tags.includes(tag);
    onChangeDraft({
      ...draft,
      tags: exists ? draft.tags.filter((t) => t !== tag) : [...draft.tags, tag],
    });
  }

  function handleAddCustomTag() {
    const trimmed = newTagText.trim();
    if (!trimmed) return;
    onAddTag(trimmed);
    if (!draft.tags.includes(trimmed)) {
      onChangeDraft({ ...draft, tags: [...draft.tags, trimmed] });
    }
    setNewTagText('');
  }

  function handleExtraChange(key: string, value: string) {
    onChangeDraft({
      ...draft,
      extra: {
        ...draft.extra,
        [key]: value,
      },
    });
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft.model.trim() || !draft.faultSource.trim()) return;
    setIsRunning(false);
    setElapsedSec(0);
    onSubmit(draft);
  }

  function handleClear() {
    setIsRunning(false);
    setElapsedSec(0);
    onReset();
  }

  const inputClass =
    'w-full rounded-lg border border-slate-700/80 bg-[#0d1424] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400/40';
  const labelClass = 'mb-1.5 block text-xs font-medium text-slate-300';

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6"
    >
      <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {draft.id ? 'Edit Repair Entry' : 'Log Repair Entry'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Record fault source, bench power readings, and service time.
          </p>
        </div>
        {draft.id && (
          <button
            type="button"
            onClick={handleClear}
            className="whitespace-nowrap shrink-0 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {/* Primary details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dateIn" className={labelClass}>
            Date &amp; Time In
          </label>
          <input
            id="dateIn"
            type="datetime-local"
            required
            value={draft.dateIn}
            onChange={(e) => onChangeDraft({ ...draft, dateIn: e.target.value })}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select
            id="status"
            value={draft.status}
            onChange={(e) =>
              onChangeDraft({ ...draft, status: e.target.value as RepairStatus })
            }
            className={inputClass}
          >
            <option value="Repaired">Repaired</option>
            <option value="In Progress">In Progress</option>
            <option value="Returned / Unfixed">Returned / Unfixed</option>
          </select>
        </div>

        <div>
          <label htmlFor="model" className={labelClass}>
            Brand &amp; Model
          </label>
          <input
            ref={modelInputRef}
            id="model"
            type="text"
            required
            placeholder="e.g. Samsung A326, Redmi Note 10 Pro"
            value={draft.model}
            onChange={(e) => onChangeDraft({ ...draft, model: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="refCode" className={labelClass}>
            IMEI / Ticket Ref
          </label>
          <input
            id="refCode"
            type="text"
            placeholder="Optional"
            value={draft.refCode}
            onChange={(e) => onChangeDraft({ ...draft, refCode: e.target.value })}
            className={`${inputClass} font-mono`}
          />
        </div>
      </div>

      {/* 1-Tap Fault Tags */}
      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-slate-300">1-Tap Fault Tags</span>
          {draft.tags.length > 0 && (
            <span className="font-mono text-xs tabular-nums text-sky-400">
              {draft.tags.length} selected
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const active = draft.tags.includes(tag);
            return (
              <div key={tag} className="group inline-flex items-center">
                <button
                  type="button"
                  onClick={() => handleToggleTag(tag)}
                  aria-pressed={active}
                  className={`min-h-[36px] whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                      : 'border-slate-700/80 bg-[#0d1424] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  {tag}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  title={`Remove tag ${tag}`}
                  className="ml-0.5 hidden h-6 w-6 items-center justify-center rounded text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400 group-hover:inline-flex"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newTagText}
            onChange={(e) => setNewTagText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomTag();
              }
            }}
            placeholder="Add custom tag (e.g. PM6225 Swap, 19.2MHz Clock)"
            className={`${inputClass} flex-1`}
          />
          <button
            type="button"
            onClick={handleAddCustomTag}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Tag
          </button>
        </div>
      </div>

      {/* Diagnostic readings */}
      <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="faultSource" className={labelClass}>
            Exact Fault Source
          </label>
          <input
            id="faultSource"
            type="text"
            required
            placeholder="IC / Rail / Line (e.g. VPH_PWR cap C4012 shorted)"
            value={draft.faultSource}
            onChange={(e) => onChangeDraft({ ...draft, faultSource: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="chargerReading" className={labelClass}>
            Charger Reading (V / A)
          </label>
          <input
            id="chargerReading"
            type="text"
            placeholder="e.g. 5.1V / 1.45A"
            value={draft.chargerReading}
            onChange={(e) => onChangeDraft({ ...draft, chargerReading: e.target.value })}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="dcReading" className={labelClass}>
            DC PSU Reading (mA)
          </label>
          <input
            id="dcReading"
            type="text"
            placeholder="e.g. 80mA -> 240mA stuck"
            value={draft.dcReading}
            onChange={(e) => onChangeDraft({ ...draft, dcReading: e.target.value })}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="workMinutes" className={labelClass}>
            Working Time (min)
          </label>
          <input
            id="workMinutes"
            type="number"
            min={0}
            value={draft.workMinutes}
            onChange={(e) =>
              onChangeDraft({
                ...draft,
                workMinutes: Math.max(0, Number(e.target.value || 0)),
              })
            }
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        {/* Bench Timer instrument */}
        <div>
          <span className={labelClass}>Bench Timer</span>
          <div className="flex min-h-[42px] items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#0d1424] px-3 py-1.5">
            <span
              aria-live="polite"
              className={`font-mono text-base font-semibold tabular-nums tracking-wider ${
                isRunning ? 'text-sky-300' : 'text-slate-200'
              }`}
            >
              {formattedTimer}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTimerToggle}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  isRunning
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {isRunning ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    Stop &amp; Add
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />
                    Start
                  </>
                )}
              </button>
              {elapsedSec > 0 && !isRunning && (
                <button
                  type="button"
                  onClick={handleTimerReset}
                  aria-label="Reset timer"
                  title="Reset timer"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modular Plugin Fields */}
      {activePluginFields.length > 0 && (
        <div className="mt-5 border-t border-slate-800 pt-4">
          <span className="mb-3 block text-xs font-medium text-slate-300">
            Active Module Fields
          </span>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activePluginFields.map((field) => (
              <div key={field.key}>
                <label htmlFor={`plugin-${field.key}`} className={labelClass}>
                  {field.label}
                </label>
                <input
                  id={`plugin-${field.key}`}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={draft.extra[field.key] ?? ''}
                  onChange={(e) => handleExtraChange(field.key, e.target.value)}
                  className={`${inputClass} ${field.type === 'number' || field.type === 'date' ? 'font-mono tabular-nums' : ''}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Taken */}
      <div className="mt-5 border-t border-slate-800 pt-4">
        <label htmlFor="actionTaken" className={labelClass}>
          Action Taken / Tools
        </label>
        <textarea
          id="actionTaken"
          rows={3}
          placeholder="GR, clocks, CPU reball, UFS LUN, UnlockTool / F64 Box"
          value={draft.actionTaken}
          onChange={(e) => onChangeDraft({ ...draft, actionTaken: e.target.value })}
          className={`${inputClass} resize-y`}
        />
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="min-h-[42px] flex-1 whitespace-nowrap rounded-lg bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:flex-none"
        >
          {draft.id ? 'Update Repair Entry' : 'Save Repair Entry'}
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="min-h-[42px] whitespace-nowrap rounded-lg border border-slate-700 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors duration-150 hover:bg-slate-800 hover:text-slate-100"
        >
          Clear
        </button>
      </div>
    </form>
  );
}

export function recordToDraft(record: RepairRecord): FormDraft {
  return {
    id: record.id,
    dateIn: record.dateIn,
    model: record.model,
    refCode: record.refCode,
    status: record.status,
    tags: [...record.tags],
    faultSource: record.faultSource,
    chargerReading: record.chargerReading,
    dcReading: record.dcReading,
    workMinutes: record.workMinutes,
    actionTaken: record.actionTaken,
    extra: { ...(record.extra || {}) },
  };
}
