import type { BuiltInModule, CustomFieldDef, ExternalPlugin, PluginFieldDef } from '../types';

export const BUILT_IN_MODULES: BuiltInModule[] = [
  {
    id: 'customer_billing',
    name: 'Customer & Billing',
    description: 'Track customer contact, quoted repair charge, and payment status inside each repair entry.',
    columnLabel: 'Customer / Quote',
    fields: [
      { key: 'customerName', label: 'Customer Name / Phone', placeholder: 'e.g. Rajesh — 98xxxx', type: 'text' },
      { key: 'repairCharge', label: 'Repair Quote / Charge', placeholder: 'e.g. 1800', type: 'number' },
    ],
  },
  {
    id: 'ic_inventory',
    name: 'IC & Donor Board Ref',
    description: 'Log replacement IC part codes, stencil notes, or donor motherboard source references.',
    columnLabel: 'IC / Donor',
    fields: [
      { key: 'icPart', label: 'IC Part / Markings', placeholder: 'e.g. PM6225, MT6359VKP', type: 'text' },
      { key: 'donorBoard', label: 'Donor / Stencil Note', placeholder: 'e.g. A326 dead board #4', type: 'text' },
    ],
  },
  {
    id: 'warranty_tracking',
    name: 'Warranty & Follow-Up',
    description: 'Record warranty expiry date and return-check remarks for board-level repairs.',
    columnLabel: 'Warranty',
    fields: [
      { key: 'warrantyUntil', label: 'Warranty Until', placeholder: '', type: 'date' },
      { key: 'warrantyNote', label: 'Warranty Term / Note', placeholder: 'e.g. 30 days IC only', type: 'text' },
    ],
  },
];

export function resolveActiveFields(
  enabledModuleIds: string[],
  customFields: CustomFieldDef[],
  externalPlugins: ExternalPlugin[]
): PluginFieldDef[] {
  const fields: PluginFieldDef[] = [];

  for (const mod of BUILT_IN_MODULES) {
    if (enabledModuleIds.includes(mod.id)) {
      for (const f of mod.fields) {
        fields.push({ ...f, moduleId: mod.id });
      }
    }
  }

  for (const cf of customFields) {
    fields.push({
      key: cf.key,
      label: cf.label,
      placeholder: cf.placeholder,
      type: cf.type,
      moduleId: 'custom',
    });
  }

  for (let i = 0; i < externalPlugins.length; i += 1) {
    const p = externalPlugins[i];
    if (Array.isArray(p.fields)) {
      for (const f of p.fields) {
        if (f.key && f.label) {
          fields.push({
            key: f.key,
            label: f.label,
            placeholder: f.placeholder || '',
            type: f.type === 'number' || f.type === 'date' ? f.type : 'text',
            moduleId: p.id || `external-${i}`,
          });
        }
      }
    }
  }

  return fields;
}

export function slugifyFieldKey(label: string): string {
  const cleaned = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  return cleaned || `field${Date.now().toString(36)}`;
}

export interface MRSWindowApi {
  plugins: ExternalPlugin[];
  registerPlugin: (plugin: ExternalPlugin) => void;
  collectExtra: (baseExtra: Record<string, string>) => Record<string, string>;
  renderExtraSummary: (extra: Record<string, string>, activeFields: PluginFieldDef[]) => Array<{ label: string; value: string }>;
}

declare global {
  interface Window {
    MRS?: MRSWindowApi;
  }
}

export function installMRSWindowApi(
  onPluginRegistered: (plugin: ExternalPlugin) => void
): MRSWindowApi {
  const existingPlugins = window.MRS?.plugins ? [...window.MRS.plugins] : [];

  const api: MRSWindowApi = {
    plugins: existingPlugins,
    registerPlugin(plugin: ExternalPlugin) {
      if (!plugin || typeof plugin !== 'object') return;
      api.plugins.push(plugin);
      onPluginRegistered(plugin);
    },
    collectExtra(baseExtra: Record<string, string>) {
      const merged = { ...baseExtra };
      api.plugins.forEach((p) => {
        if (typeof p.readForm === 'function') {
          const result = p.readForm();
          if (result && typeof result === 'object') {
            for (const [k, v] of Object.entries(result)) {
              if (v !== undefined && v !== null) merged[k] = String(v);
            }
          }
        }
      });
      return merged;
    },
    renderExtraSummary(extra: Record<string, string>, activeFields: PluginFieldDef[]) {
      const items: Array<{ label: string; value: string }> = [];
      const seenKeys = new Set<string>();

      for (const f of activeFields) {
        const val = extra?.[f.key];
        if (val && val.trim() !== '') {
          items.push({ label: f.label, value: val });
          seenKeys.add(f.key);
        }
      }

      for (const [k, v] of Object.entries(extra || {})) {
        if (!seenKeys.has(k) && v && String(v).trim() !== '') {
          items.push({ label: k, value: String(v) });
        }
      }

      api.plugins.forEach((p) => {
        if (typeof p.renderCell === 'function') {
          const text = p.renderCell(extra || {});
          if (text && String(text).trim()) {
            items.push({ label: p.headerLabel || p.name || 'Plugin', value: String(text) });
          }
        }
      });

      return items;
    },
  };

  window.MRS = api;
  return api;
}
