import { type FormEvent, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BUILT_IN_MODULES, slugifyFieldKey } from '../lib/plugins';
import type { CustomFieldDef, ExternalPlugin } from '../types';

interface ModulesPanelProps {
  enabledModules: string[];
  onToggleModule: (moduleId: string) => void;
  customFields: CustomFieldDef[];
  onAddCustomField: (field: CustomFieldDef) => void;
  onRemoveCustomField: (id: string) => void;
  externalPlugins: ExternalPlugin[];
}

export function ModulesPanel({
  enabledModules,
  onToggleModule,
  customFields,
  onAddCustomField,
  onRemoveCustomField,
  externalPlugins,
}: ModulesPanelProps) {
  const [label, setLabel] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const [type, setType] = useState<'text' | 'number' | 'date'>('text');

  function handleAddField(e: FormEvent) {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) return;
    const baseKey = slugifyFieldKey(trimmed);
    const existingKeys = new Set([
      ...customFields.map((f) => f.key),
      ...BUILT_IN_MODULES.flatMap((m) => m.fields.map((f) => f.key)),
    ]);
    let uniqueKey = baseKey;
    let suffix = 2;
    while (existingKeys.has(uniqueKey)) {
      uniqueKey = `${baseKey}${suffix}`;
      suffix += 1;
    }

    onAddCustomField({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      key: uniqueKey,
      label: trimmed,
      placeholder: placeholder.trim(),
      type,
    });
    setLabel('');
    setPlaceholder('');
    setType('text');
  }

  const inputClass =
    'w-full rounded-lg border border-slate-700/80 bg-[#0d1424] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400/40';

  return (
    <div className="space-y-6">
      {/* Built-in Optional Field Modules */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-semibold text-slate-100">Optional Field Modules</h2>
          <p className="mt-1 text-xs text-slate-400">
            Enable extra fields on the repair form as your workflow grows. Values are saved
            inside each record and included in JSON and CSV backups.
          </p>
        </div>

        <div className="divide-y divide-slate-800">
          {BUILT_IN_MODULES.map((mod) => {
            const enabled = enabledModules.includes(mod.id);
            return (
              <div
                key={mod.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-sm font-semibold text-slate-100">{mod.name}</h3>
                    <span className="text-xs text-slate-400">
                      {mod.fields.map((f) => f.label).join(' · ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onToggleModule(mod.id)}
                  className={`min-h-[38px] w-fit shrink-0 whitespace-nowrap rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    enabled
                      ? 'border-sky-400 bg-sky-400 text-slate-950 hover:bg-sky-300'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  {enabled ? 'Enabled' : 'Enable Module'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Fields Builder */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-semibold text-slate-100">Custom Entry Fields</h2>
          <p className="mt-1 text-xs text-slate-400">
            Add your own bench measurements or notes without changing code.
          </p>
        </div>

        <form onSubmit={handleAddField} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label htmlFor="cf-label" className="mb-1.5 block text-xs font-medium text-slate-300">
              Field Label
            </label>
            <input
              id="cf-label"
              type="text"
              required
              placeholder="e.g. Board Revision"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="cf-placeholder"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Placeholder Example
            </label>
            <input
              id="cf-placeholder"
              type="text"
              placeholder="e.g. REV 1.2 / India"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cf-type" className="mb-1.5 block text-xs font-medium text-slate-300">
              Input Type
            </label>
            <select
              id="cf-type"
              value={type}
              onChange={(e) => setType(e.target.value as 'text' | 'number' | 'date')}
              className={inputClass}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
            </select>
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Field
            </button>
          </div>
        </form>

        {customFields.length > 0 ? (
          <div className="mt-5 divide-y divide-slate-800 border-t border-slate-800">
            {customFields.map((field) => (
              <div key={field.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex flex-wrap items-baseline gap-2.5 text-sm">
                  <span className="font-medium text-slate-100">{field.label}</span>
                  <span className="font-mono text-xs text-slate-400">{field.key}</span>
                  <span className="text-xs text-slate-500">{field.type}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCustomField(field.id)}
                  aria-label={`Remove custom field ${field.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500">
            No custom fields added yet. Use the form above to extend the repair entry schema.
          </p>
        )}
      </section>

      {/* External Plugin Registry Compatibility */}
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-base font-semibold text-slate-100">Plugin API</h2>
          <p className="mt-1 text-xs text-slate-400">
            Compatible with runtime scripts via{' '}
            <code className="font-mono text-slate-200">window.MRS.registerPlugin()</code>.
          </p>
        </div>

        <pre className="bench-scroll mt-4 overflow-x-auto rounded-lg bg-[#0d1424] p-4 font-mono text-xs leading-relaxed text-slate-300">
{`window.MRS.registerPlugin({
  id: 'thermal_notes',
  name: 'Thermal Notes',
  fields: [
    { key: 'hotspotTemp', label: 'Hotspot (°C)', placeholder: 'e.g. 64', type: 'number' }
  ]
});`}
        </pre>

        <p className="mt-3 text-xs text-slate-400">
          External plugins registered in this session:{' '}
          <span className="font-mono tabular-nums text-slate-200">{externalPlugins.length}</span>
        </p>
      </section>
    </div>
  );
}
