import { useState } from 'react';

import { initials } from '@/shared/lib/initials';
import { Markdown } from '@/shared/ui/markdown';
import { Segmented } from '@/shared/ui/porcelain/Segmented';

const mention = /(^|\s)@([\p{L}\p{N}_]{2,})$/u;

interface NoteInputProps {
  value: string;
  /** Names that can be mentioned. */
  people: readonly string[];
  onChange: (value: string) => void;
}

/** Markdown with a preview, and a list of people while an @name is being typed. */
export function NoteInput({ value, people, onChange }: NoteInputProps) {
  const [view, setView] = useState<'write' | 'preview'>('write');
  const typed = mention.exec(value)?.[2]?.toLocaleLowerCase();
  const matches =
    typed === undefined
      ? []
      : people.filter((name) => name.toLocaleLowerCase().includes(typed)).slice(0, 6);

  return (
    <div className="flex flex-col gap-2">
      <Segmented
        label="Note view"
        value={view}
        options={[
          { value: 'write', label: 'Write' },
          { value: 'preview', label: 'Preview' },
        ]}
        onChange={setView}
      />
      {view === 'write' ? (
        <textarea
          className="control"
          aria-label="Note"
          rows={3}
          dir="auto"
          placeholder="Write a note… (type @ to mention)"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <div className="min-h-20 rounded-lg border border-dashed p-3">
          {value.trim() === '' ? (
            <p className="hint-text">Nothing to preview</p>
          ) : (
            <Markdown text={value} />
          )}
        </div>
      )}
      {typed === undefined || view !== 'write' ? null : (
        <div className="mentions" role="listbox" aria-label="People">
          {matches.length === 0 ? <p className="hint-text">No one by that name.</p> : null}
          {matches.map((name) => (
            <button
              key={name}
              type="button"
              role="option"
              aria-selected="false"
              className="picker-option items-center"
              onClick={() =>
                onChange(value.replace(mention, `$1@${name.split(/\s+/)[0] ?? name} `))
              }
            >
              <span className="avatar">{initials(name)}</span>
              <bdi>{name}</bdi>
            </button>
          ))}
        </div>
      )}
      <small className="hint-text">Markdown supported</small>
    </div>
  );
}
