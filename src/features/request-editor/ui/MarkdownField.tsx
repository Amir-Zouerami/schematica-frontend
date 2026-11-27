import { useState } from 'react';

import { Markdown } from '@/shared/ui/markdown';
import { Segmented } from '@/shared/ui/porcelain/Segmented';

interface MarkdownFieldProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export function MarkdownField({ label, value, placeholder, onChange }: MarkdownFieldProps) {
  const [view, setView] = useState<'write' | 'preview'>('write');
  return (
    <div className="labelled">
      <div className="row-wrap">
        <span>{label}</span>
        <span className="push-end">
          <Segmented
            label={`${label} view`}
            value={view}
            options={[
              { value: 'write', label: 'Write' },
              { value: 'preview', label: 'Preview' },
            ]}
            onChange={setView}
          />
        </span>
      </div>
      {view === 'write' ? (
        <textarea
          className="control"
          aria-label={label}
          rows={5}
          dir="auto"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <div className="min-h-28 rounded-lg border border-dashed p-3 font-normal">
          {value.trim() === '' ? (
            <p className="hint-text">Nothing to preview</p>
          ) : (
            <Markdown text={value} />
          )}
        </div>
      )}
      <small className="hint-text font-normal">Markdown supported</small>
    </div>
  );
}
