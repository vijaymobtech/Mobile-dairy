export type RepairStatus = 'Repaired' | 'In Progress' | 'Returned / Unfixed';

export interface RepairRecord {
  id: string;
  schemaVersion: 2;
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

export interface PluginFieldDef {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'date';
  moduleId: string;
}

export interface BuiltInModule {
  id: string;
  name: string;
  description: string;
  columnLabel: string;
  fields: Omit<PluginFieldDef, 'moduleId'>[];
}

export interface CustomFieldDef {
  id: string;
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'date';
}

export interface ExternalPlugin {
  id?: string;
  name?: string;
  headerLabel?: string;
  fields?: Array<{
    key: string;
    label: string;
    placeholder?: string;
    type?: 'text' | 'number' | 'date';
  }>;
  readForm?: () => Record<string, string>;
  fillForm?: (extra: Record<string, string>) => void;
  renderCell?: (extra: Record<string, string>) => string;
}

export type ActiveTab = 'diary' | 'logbook' | 'modules' | 'backup';

export interface BackupPayload {
  schemaVersion: 2;
  exportedAt: string;
  records: RepairRecord[];
  tags?: string[];
  enabledModules?: string[];
  customFields?: CustomFieldDef[];
}

export interface NoticeState {
  tone: 'ok' | 'warn' | 'error' | 'info';
  message: string;
}
