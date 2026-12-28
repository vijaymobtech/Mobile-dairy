import { useEffect, useMemo, useRef, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { type FormDraft, RepairForm, recordToDraft } from './components/RepairForm';
import { RepairTable } from './components/RepairTable';
import { ModulesPanel } from './components/ModulesPanel';
import { BackupPanel } from './components/BackupPanel';
import { OfflineBanner } from './components/OfflineBanner';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  DEFAULT_TAGS,
  exportCsvFile,
  exportJsonFile,
  formatMinutes,
  getLocalDateTimeValue,
  loadCustomFields,
  loadEnabledModules,
  loadRecords,
  loadTags,
  parseAndMergeBackup,
  saveCustomFields,
  saveEnabledModules,
  saveRecords,
  saveTags,
} from './lib/storage';
import { installMRSWindowApi, resolveActiveFields } from './lib/plugins';
import type {
  ActiveTab,
  CustomFieldDef,
  ExternalPlugin,
  NoticeState,
  RepairRecord,
} from './types';

function createEmptyDraft(): FormDraft {
  return {
    id: null,
    dateIn: getLocalDateTimeValue(),
    model: '',
    refCode: '',
    status: 'Repaired',
    tags: [],
    faultSource: '',
    chargerReading: '',
    dcReading: '',
    workMinutes: 0,
    actionTaken: '',
    extra: {},
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('diary');
  const [records, setRecords] = useState<RepairRecord[]>([]);
  const [migratedCount, setMigratedCount] = useState(0);
  const [tags, setTags] = useState<string[]>(DEFAULT_TAGS);
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [customFields, setCustomFields] = useState<CustomFieldDef[]>([]);
  const [externalPlugins, setExternalPlugins] = useState<ExternalPlugin[]>([]);
  const [draft, setDraft] = useState<FormDraft>(() => createEmptyDraft());
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Hydrate offline storage & migrate legacy v1 records on boot
  useEffect(() => {
    const loaded = loadRecords();
    setRecords(loaded.records);
    setMigratedCount(loaded.migratedFromV1Count);
    setTags(loadTags());
    setEnabledModules(loadEnabledModules());
    setCustomFields(loadCustomFields());

    if (loaded.migratedFromV1Count > 0) {
      setNotice({
        tone: 'info',
        message: `Migrated ${loaded.migratedFromV1Count} legacy v1 ${
          loaded.migratedFromV1Count === 1 ? 'record' : 'records'
        } to schema v2.`,
      });
    }

    const api = installMRSWindowApi((plugin) => {
      setExternalPlugins((prev) => [...prev, plugin]);
    });
    if (api.plugins.length > 0) {
      setExternalPlugins([...api.plugins]);
    }
  }, []);

  // Auto-dismiss non-error notices after 4.5s
  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const id = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [notice]);

  const activePluginFields = useMemo(
    () => resolveActiveFields(enabledModules, customFields, externalPlugins),
    [enabledModules, customFields, externalPlugins]
  );

  const summary = useMemo(() => {
    const total = records.length;
    const repaired = records.filter((r) => r.status === 'Repaired').length;
    const inProgress = records.filter((r) => r.status === 'In Progress').length;
    const totalMinutes = records.reduce((acc, r) => acc + (Number(r.workMinutes) || 0), 0);
    return { total, repaired, inProgress, totalMinutes };
  }, [records]);

  function focusNewEntry() {
    setActiveTab('diary');
    if (draft.id) {
      setDraft(createEmptyDraft());
    }
    window.setTimeout(() => {
      modelInputRef.current?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  }

  function handleSaveEntry(formDraft: FormDraft) {
    const collectedExtra = window.MRS
      ? window.MRS.collectExtra(formDraft.extra)
      : { ...formDraft.extra };

    const entry: RepairRecord = {
      id: formDraft.id || String(Date.now()),
      schemaVersion: 2,
      dateIn: formDraft.dateIn || getLocalDateTimeValue(),
      model: formDraft.model.trim(),
      refCode: formDraft.refCode.trim(),
      status: formDraft.status,
      tags: [...formDraft.tags],
      faultSource: formDraft.faultSource.trim(),
      chargerReading: formDraft.chargerReading.trim(),
      dcReading: formDraft.dcReading.trim(),
      workMinutes: Math.max(0, Number(formDraft.workMinutes || 0)),
      actionTaken: formDraft.actionTaken.trim(),
      extra: collectedExtra,
    };

    const existingIndex = records.findIndex((r) => r.id === entry.id);
    const updated =
      existingIndex >= 0
        ? records.map((r, i) => (i === existingIndex ? entry : r))
        : [entry, ...records];

    setRecords(updated);
    saveRecords(updated);
    setDraft(createEmptyDraft());
    setNotice({
      tone: 'ok',
      message:
        existingIndex >= 0
          ? `Updated repair entry for ${entry.model}.`
          : `Saved repair entry for ${entry.model}.`,
    });
  }

  function handleEditRecord(record: RepairRecord) {
    setDraft(recordToDraft(record));
    setActiveTab('diary');
    window.setTimeout(() => {
      modelInputRef.current?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  }

  function handleDeleteRecord(id: string) {
    const target = records.find((r) => r.id === id);
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    saveRecords(updated);
    if (draft.id === id) {
      setDraft(createEmptyDraft());
    }
    setNotice({
      tone: 'info',
      message: target ? `Deleted entry for ${target.model}.` : 'Deleted repair entry.',
    });
  }

  function handleAddTag(newTag: string) {
    if (tags.includes(newTag)) return;
    const updated = [...tags, newTag];
    setTags(updated);
    saveTags(updated);
  }

  function handleRemoveTag(tagToRemove: string) {
    const updated = tags.filter((t) => t !== tagToRemove);
    setTags(updated);
    saveTags(updated);
    if (draft.tags.includes(tagToRemove)) {
      setDraft({ ...draft, tags: draft.tags.filter((t) => t !== tagToRemove) });
    }
  }

  function handleResetTags() {
    setTags([...DEFAULT_TAGS]);
    saveTags([...DEFAULT_TAGS]);
    setNotice({ tone: 'info', message: 'Restored default fault tags.' });
  }

  function handleToggleModule(moduleId: string) {
    const updated = enabledModules.includes(moduleId)
      ? enabledModules.filter((id) => id !== moduleId)
      : [...enabledModules, moduleId];
    setEnabledModules(updated);
    saveEnabledModules(updated);
  }

  function handleAddCustomField(field: CustomFieldDef) {
    const updated = [...customFields, field];
    setCustomFields(updated);
    saveCustomFields(updated);
    setNotice({ tone: 'ok', message: `Added custom field "${field.label}".` });
  }

  function handleRemoveCustomField(id: string) {
    const updated = customFields.filter((f) => f.id !== id);
    setCustomFields(updated);
    saveCustomFields(updated);
  }

  function handleExportJson() {
    exportJsonFile(records, tags, enabledModules, customFields);
    setNotice({ tone: 'ok', message: 'Exported JSON backup file.' });
  }

  function handleExportCsv() {
    exportCsvFile(
      records,
      activePluginFields.map((f) => f.key)
    );
    setNotice({ tone: 'ok', message: 'Exported CSV spreadsheet.' });
  }

  async function handleImportFile(file: File) {
    try {
      const text = await file.text();
      const summaryResult = parseAndMergeBackup(text, records);
      setRecords(summaryResult.records);
      saveRecords(summaryResult.records);

      if (summaryResult.importedTags.length > 0) {
        const mergedTags = Array.from(new Set([...tags, ...summaryResult.importedTags]));
        setTags(mergedTags);
        saveTags(mergedTags);
      }
      if (summaryResult.importedModules.length > 0) {
        const mergedModules = Array.from(
          new Set([...enabledModules, ...summaryResult.importedModules])
        );
        setEnabledModules(mergedModules);
        saveEnabledModules(mergedModules);
      }
      if (summaryResult.importedCustomFields.length > 0) {
        const byKey = new Map(customFields.map((f) => [f.key, f]));
        summaryResult.importedCustomFields.forEach((f) => {
          if (!byKey.has(f.key)) byKey.set(f.key, f);
        });
        const mergedFields = [...byKey.values()];
        setCustomFields(mergedFields);
        saveCustomFields(mergedFields);
      }

      setNotice({
        tone: 'ok',
        message: `Imported ${summaryResult.addedCount} new and updated ${summaryResult.updatedCount} existing ${
          summaryResult.addedCount + summaryResult.updatedCount === 1 ? 'entry' : 'entries'
        }.`,
      });
    } catch {
      setNotice({
        tone: 'error',
        message: 'Could not import backup: please select a valid JSON backup file.',
      });
    }
  }

  function handleClearAllRecords() {
    setRecords([]);
    saveRecords([]);
    setDraft(createEmptyDraft());
    setNotice({ tone: 'warn', message: 'Cleared all local repair records.' });
  }

  const noticeClasses: Record<NoticeState['tone'], string> = {
    ok: 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200',
    warn: 'border-amber-500/40 bg-amber-950/50 text-amber-200',
    error: 'border-rose-500/40 bg-rose-950/50 text-rose-200',
    info: 'border-sky-500/40 bg-sky-950/50 text-sky-200',
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewEntry={focusNewEntry}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Heading + quiet tabular summary strip */}
        <div className="mb-6 flex flex-col gap-5 border-b border-slate-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 [text-wrap:balance] sm:text-3xl">
              {activeTab === 'diary' && 'Fault Diary'}
              {activeTab === 'logbook' && 'Repair Logbook'}
              {activeTab === 'modules' && 'Modular Fields'}
              {activeTab === 'backup' && 'Backup & Storage'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {activeTab === 'diary' &&
                'Log device faults, power readings, and bench time with offline local storage.'}
              {activeTab === 'logbook' &&
                'Search across every recorded fault, DC reading, tool note, and module field.'}
              {activeTab === 'modules' &&
                'Extend your repair form with optional built-in modules or custom bench fields.'}
              {activeTab === 'backup' &&
                'Export portable JSON/CSV files, merge backups, and inspect local schema storage.'}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4 lg:shrink-0">
            <div>
              <dt className="text-xs text-slate-400">Total repairs</dt>
              <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-100">
                {summary.total}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Repaired</dt>
              <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-emerald-400">
                {summary.repaired}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">In progress</dt>
              <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-amber-400">
                {summary.inProgress}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Bench time</dt>
              <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-100">
                {formatMinutes(summary.totalMinutes)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Inline feedback notice (replaces browser alert/confirm) */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${noticeClasses[notice.tone]}`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="shrink-0 rounded p-1 opacity-75 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Active View */}
        {activeTab === 'diary' && (
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <RepairForm
                draft={draft}
                onChangeDraft={setDraft}
                availableTags={tags}
                onAddTag={handleAddTag}
                onRemoveTag={handleRemoveTag}
                activePluginFields={activePluginFields}
                onSubmit={handleSaveEntry}
                onReset={() => setDraft(createEmptyDraft())}
                modelInputRef={modelInputRef}
              />
            </div>

            <div className="xl:col-span-7">
              <RepairTable
                records={records}
                activePluginFields={activePluginFields}
                onEdit={handleEditRecord}
                onDelete={handleDeleteRecord}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onFocusNewEntry={focusNewEntry}
                compact
              />
            </div>
          </div>
        )}

        {activeTab === 'logbook' && (
          <RepairTable
            records={records}
            activePluginFields={activePluginFields}
            onEdit={handleEditRecord}
            onDelete={handleDeleteRecord}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
            onFocusNewEntry={focusNewEntry}
          />
        )}

        {activeTab === 'modules' && (
          <ModulesPanel
            enabledModules={enabledModules}
            onToggleModule={handleToggleModule}
            customFields={customFields}
            onAddCustomField={handleAddCustomField}
            onRemoveCustomField={handleRemoveCustomField}
            externalPlugins={externalPlugins}
          />
        )}

        {activeTab === 'backup' && (
          <BackupPanel
            recordCount={records.length}
            tagCount={tags.length}
            customFieldCount={customFields.length}
            migratedCount={migratedCount}
            onExportJson={handleExportJson}
            onExportCsv={handleExportCsv}
            onImportFile={handleImportFile}
            onResetTags={handleResetTags}
            onClearAllRecords={handleClearAllRecords}
          />
        )}
      </main>

      {isInstallable && !isInstalled && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-3 rounded-lg border border-sky-400/40 bg-[#111827] px-4 py-2.5 shadow-lg">
          <span className="text-xs font-medium text-slate-200">Install Fault Diary</span>
          <button
            type="button"
            onClick={install}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Install
          </button>
        </div>
      )}

      <OfflineBanner />
    </div>
  );
}
