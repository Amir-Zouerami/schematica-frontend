import * as Popover from '@radix-ui/react-popover';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { statusTexts } from '@/entities/api-document/model/labels';

const groups: readonly [string, readonly string[]][] = [
  ['Success', ['200', '201', '202', '204']],
  ['Redirect', ['301', '302', '304']],
  ['Client error', ['400', '401', '403', '404', '405', '409', '410', '415', '422', '429']],
  ['Server error', ['500', '502', '503', '504']],
];

const labelOf = (status: string) =>
  statusTexts[status] ?? (status === '' ? 'Choose' : 'Custom code');

/** Common status codes to pick from, and a field for any other. */
export function StatusPicker(props: { value: string; onChange: (status: string) => void }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const valid = /^[1-5]\d\d$/.test(custom);

  const pick = (status: string) => {
    props.onChange(status);
    setOpen(false);
    setCustom('');
  };

  const option = (status: string) => (
    <button
      key={status}
      type="button"
      className={`picker-option code-${status.charAt(0)}`}
      aria-current={status === props.value}
      onClick={() => pick(status)}
    >
      <b>{status}</b>
      <span>{statusTexts[status]}</span>
    </button>
  );

  return (
    <div className="labelled">
      Status code
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button type="button" className={`control picker code-${props.value.charAt(0)}`}>
            <b>{props.value || '—'}</b>
            <span>{labelOf(props.value)}</span>
            <ChevronDown className="size-4" />
          </button>
        </Popover.Trigger>
        {/* Not portalled: inside a dialog, a portalled list could not be scrolled or focused. */}
        <Popover.Content className="picker-menu" align="start" sideOffset={6}>
          {groups.map(([title, statuses]) => (
            <div key={title}>
              <h3 className="section-title">{title}</h3>
              {statuses.map(option)}
            </div>
          ))}
          <h3 className="section-title">Custom</h3>
          <form
            className="flex gap-2 px-1.5 pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (valid) pick(custom);
            }}
          >
            <input
              className="control control-small control-code"
              aria-label="Custom status code"
              inputMode="numeric"
              maxLength={3}
              placeholder="e.g. 418"
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
            <button type="submit" className="button button-small" disabled={!valid}>
              Use
            </button>
          </form>
          {option('default')}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}
