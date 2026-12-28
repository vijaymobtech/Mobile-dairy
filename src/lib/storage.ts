import type { BackupPayload, CustomFieldDef, RepairRecord, RepairStatus } from '../types';

export const DB_KEY = 'mrs_fault_diary_v2';
export const LEGACY_KEY = 'mrs_fault_diary_v1';
export const TAGS_KEY = 'mrs_fault_tags_v2';
export const MODULES_KEY = 'mrs_fault_modules_v2';
export const CUSTOM_FIELDS_KEY = 'mrs_fault_custom_fields_v2';

export const DEFAULT_TAGS: string[] = [
  'Dead / No Power',
  'VPH / VBAT Short',
  'No Baseband / IMEI',
  'Charging Loop',
  'CPU Reball',
  'UFS / LUN Error',
  'UnlockTool / F64 Flash',
  'Display / Graphics',
];

const VALID_STATUSES: RepairStatus[] = ['Repaired', 'In Progress', 'Returned / Unfixed'];

export function getLocalDateTimeValue(date: Date = new Date()): string {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
}

export function migrateRecord(raw: unknown): RepairRecord {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const statusCandidate = String(r.status || 'Repaired');
  const status: RepairStatus = VALID_STATUSES.includes(statusCandidate as RepairStatus)
    ? (statusCandidate as RepairStatus)
    : 'Repaired';

  const rawExtra = r.extra && typeof r.extra === 'object' ? (r.extra as Record<string, unknown>) : {};
  const extra: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawExtra)) {
    if (v !== null && v !== undefined) {
      extra[k] = String(v);
    }
  }

  return {
    id: r.id ? String(r.id) : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    schemaVersion: 2,
    dateIn: typeof r.dateIn === 'string' ? r.dateIn : '',
    model: typeof r.model === 'string' ? r.model : '',
    refCode: typeof r.refCode === 'string' ? r.refCode : '',
    status,
    tags: Array.isArray(r.tags) ? r.tags.map((t) => String(t)).filter(Boolean) : [],
    faultSource: typeof r.faultSource === 'string' ? r.faultSource : '',
    chargerReading: typeof r.chargerReading === 'string' ? r.chargerReading : '',
    dcReading: typeof r.dcReading === 'string' ? r.dcReading : '',
    workMinutes: Number.isFinite(Number(r.workMinutes)) ? Math.max(0, Number(r.workMinutes)) : 0,
    actionTaken: typeof r.actionTaken === 'string' ? r.actionTaken : '',
    extra,
  };
}

export interface LoadResult {
  records: RepairRecord[];
  migratedFromV1Count: number;
}

export function loadRecords(): LoadResult {
  try {
    const rawV2Text = localStorage.getItem(DB_KEY);
    if (rawV2Text !== null) {
      const parsed = JSON.parse(rawV2Text);
      if (Array.isArray(parsed)) {
        return { records: parsed.map(migrateRecord), migratedFromV1Count: 0 };
      }
    }
    const rawV1Text = localStorage.getItem(LEGACY_KEY);
    if (rawV1Text !== null) {
      const parsedV1 = JSON.parse(rawV1Text);
      if (Array.isArray(parsedV1)) {
        const migrated = parsedV1.map(migrateRecord);
        if (migrated.length > 0) {
          saveRecords(migrated);
        }
        return { records: migrated, migratedFromV1Count: migrated.length };
      }
    }
  } catch {
    return { records: [], migratedFromV1Count: 0 };
  }
  return { records: [], migratedFromV1Count: 0 };
}

export function hasLegacyV1Data(): number {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function saveRecords(records: RepairRecord[]): void {
  localStorage.setItem(DB_KEY, JSON.stringify(records.map(migrateRecord)));
}

export function loadTags(): string[] {
  try {
    const raw = localStorage.getItem(TAGS_KEY);
    if (!raw) return [...DEFAULT_TAGS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((t) => String(t)).filter(Boolean);
    }
  } catch {
    return [...DEFAULT_TAGS];
  }
  return [...DEFAULT_TAGS];
}

export function saveTags(tags: string[]): void {
  localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
}

export function loadEnabledModules(): string[] {
  try {
    const raw = localStorage.getItem(MODULES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function saveEnabledModules(ids: string[]): void {
  localStorage.setItem(MODULES_KEY, JSON.stringify(ids));
}

export function loadCustomFields(): CustomFieldDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FIELDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((f) => f && typeof f.key === 'string' && typeof f.label === 'string')
      .map((f) => ({
        id: String(f.id || f.key),
        key: String(f.key),
        label: String(f.label),
        placeholder: String(f.placeholder || ''),
        type: f.type === 'number' || f.type === 'date' ? f.type : 'text',
      }));
  } catch {
    return [];
  }
}

export function saveCustomFields(fields: CustomFieldDef[]): void {
  localStorage.setItem(CUSTOM_FIELDS_KEY, JSON.stringify(fields));
}

export function exportJsonFile(
  records: RepairRecord[],
  tags: string[],
  enabledModules: string[],
  customFields: CustomFieldDef[]
): void {
  const payload: BackupPayload = {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    records,
    tags,
    enabledModules,
    customFields,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `mrs-log-v2-${new Date().toISOString().slice(0, 10)}.json`);
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function exportCsvFile(records: RepairRecord[], extraKeys: string[] = []): void {
  const baseCols: Array<keyof RepairRecord> = [
    'dateIn',
    'status',
    'model',
    'refCode',
    'tags',
    'faultSource',
    'chargerReading',
    'dcReading',
    'workMinutes',
    'actionTaken',
  ];

  const discoveredExtra = new Set<string>(extraKeys);
  records.forEach((r) => {
    Object.keys(r.extra || {}).forEach((k) => discoveredExtra.add(k));
  });
  const extraCols = [...discoveredExtra];

  const header = [...baseCols, ...extraCols.map((k) => `extra.${k}`)].join(',');
  const rows = records.map((r) => {
    const baseValues = baseCols.map((col) => {
      const val = r[col];
      if (Array.isArray(val)) return escapeCsvCell(val.join('; '));
      return escapeCsvCell(String(val ?? ''));
    });
    const extraValues = extraCols.map((k) => escapeCsvCell(String(r.extra?.[k] ?? '')));
    return [...baseValues, ...extraValues].join(',');
  });

  const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `mrs-log-v2-${new Date().toISOString().slice(0, 10)}.csv`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ImportSummary {
  records: RepairRecord[];
  addedCount: number;
  updatedCount: number;
  importedTags: string[];
  importedModules: string[];
  importedCustomFields: CustomFieldDef[];
}

export function parseAndMergeBackup(
  rawText: string,
  existing: RepairRecord[]
): ImportSummary {
  const parsed = JSON.parse(rawText);
  const incomingRaw = Array.isArray(parsed) ? parsed : parsed?.records;
  if (!Array.isArray(incomingRaw)) {
    throw new Error('Backup file must be a JSON array or an object containing a records array.');
  }

  const map = new Map<string, RepairRecord>(existing.map((r) => [r.id, r]));
  let addedCount = 0;
  let updatedCount = 0;

  for (const item of incomingRaw) {
    if (!item || typeof item !== 'object') continue;
    const migrated = migrateRecord(item);
    if (map.has(migrated.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
    }
    map.set(migrated.id, migrated);
  }

  const merged = [...map.values()].sort((a, b) => (b.dateIn || '').localeCompare(a.dateIn || ''));

  const importedTags =
    !Array.isArray(parsed) && Array.isArray(parsed?.tags)
      ? parsed.tags.map(String).filter(Boolean)
      : [];

  const importedModules =
    !Array.isArray(parsed) && Array.isArray(parsed?.enabledModules)
      ? parsed.enabledModules.map(String).filter(Boolean)
      : [];

  const importedCustomFields =
    !Array.isArray(parsed) && Array.isArray(parsed?.customFields)
      ? (parsed.customFields as CustomFieldDef[]).filter(
          (f) => f && typeof f.key === 'string' && typeof f.label === 'string'
        )
      : [];

  return {
    records: merged,
    addedCount,
    updatedCount,
    importedTags,
    importedModules,
    importedCustomFields,
  };
}

export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
