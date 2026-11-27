import { type FormEvent, useState } from 'react';

import type { Variable } from '@/entities/environment/environmentGateway';

export interface VariableDraft {
  key: string;
  /** Empty keeps the stored value of an existing secret. */
  value: string;
  description: string;
  secret: boolean;
  enabled: boolean;
}

interface VariableFormProps {
  /** Null adds a new variable. */
  variable: Variable | null;
  pending: boolean;
  onSave: (draft: VariableDraft) => void;
  onCancel: () => void;
}

export function VariableForm({ variable, pending, onSave, onCancel }: VariableFormProps) {
  const [draft, setDraft] = useState<VariableDraft>({
    key: variable?.key ?? '',
    value: variable?.value ?? '',
    description: variable?.description ?? '',
    secret: variable?.secret ?? true,
    enabled: variable?.enabled ?? true,
  });
  const set = (changes: Partial<VariableDraft>) => setDraft({ ...draft, ...changes });
  const keepsSecret = variable !== null && variable.value === null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...draft, key: draft.key.trim() });
  };

  return (
    <form className="inline-form" onSubmit={submit}>
      <div className="form-grid">
        <label className="labelled">
          Key
          <input
            className="control control-code"
            dir="ltr"
            required
            placeholder="e.g. API_BASE_URL"
            value={draft.key}
            onChange={(event) => set({ key: event.target.value })}
          />
        </label>
        <label className="labelled">
          Value
          <input
            className="control control-code"
            dir="ltr"
            required={!keepsSecret && draft.secret}
            placeholder={keepsSecret ? 'Leave empty to keep it' : 'Value…'}
            value={draft.value}
            onChange={(event) => set({ value: event.target.value })}
          />
        </label>
        <label className="labelled">
          Description (optional)
          <input
            className="control"
            dir="auto"
            placeholder="What is this used for?"
            value={draft.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        </label>
      </div>
      <div className="row-wrap">
        <label className="check">
          <input
            type="checkbox"
            checked={draft.secret}
            onChange={() => set({ secret: !draft.secret })}
          />
          Secret
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={() => set({ enabled: !draft.enabled })}
          />
          Enabled
        </label>
        <button type="button" className="button button-small push-end" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-small button-main" disabled={pending}>
          Save variable
        </button>
      </div>
    </form>
  );
}
