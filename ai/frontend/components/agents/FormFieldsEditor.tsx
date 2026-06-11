"use client";

export type FormFieldDef = {
  id: string;
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
};

interface Props {
  fields: FormFieldDef[];
  onChange: (fields: FormFieldDef[]) => void;
}

export default function FormFieldsEditor({ fields, onChange }: Props) {
  const update = (idx: number, patch: Partial<FormFieldDef>) => {
    const next = [...fields];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const add = () => {
    onChange([
      ...fields,
      { id: `field_${fields.length + 1}`, label: "New Field", type: "text", required: false },
    ]);
  };

  const remove = (idx: number) => onChange(fields.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/70">Form fields</span>
        <button type="button" onClick={add} className="text-[10px] text-teal-300 hover:text-teal-200">
          + Add field
        </button>
      </div>
      {fields.map((f, idx) => (
        <div key={idx} className="p-2 bg-black/25 border border-white/10 rounded-lg space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              className="px-2 py-1 bg-black/30 border border-white/10 rounded text-xs"
              placeholder="Field ID"
              value={f.id}
              onChange={(e) => update(idx, { id: e.target.value })}
            />
            <input
              className="px-2 py-1 bg-black/30 border border-white/10 rounded text-xs"
              placeholder="Label"
              value={f.label}
              onChange={(e) => update(idx, { label: e.target.value })}
            />
          </div>
          <div className="flex gap-2 items-center">
            <select
              className="flex-1 px-2 py-1 bg-black/30 border border-white/10 rounded text-xs"
              value={f.type}
              onChange={(e) => update(idx, { type: e.target.value })}
            >
              <option value="text">Text</option>
              <option value="textarea">Long text</option>
              <option value="select">Dropdown</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
            </select>
            <label className="flex items-center gap-1 text-[10px] text-white/60">
              <input
                type="checkbox"
                checked={Boolean(f.required)}
                onChange={(e) => update(idx, { required: e.target.checked })}
              />
              Required
            </label>
            <button type="button" onClick={() => remove(idx)} className="text-red-400 text-xs">
              ×
            </button>
          </div>
          {f.type === "select" && (
            <input
              className="w-full px-2 py-1 bg-black/30 border border-white/10 rounded text-xs"
              placeholder="Options: A, B, C"
              value={(f.options || []).join(", ")}
              onChange={(e) =>
                update(idx, {
                  options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                })
              }
            />
          )}
        </div>
      ))}
      {fields.length === 0 && (
        <p className="text-xs text-white/40 text-center py-2">No fields — click Add field.</p>
      )}
    </div>
  );
}
