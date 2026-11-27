import { ChevronDown, ChevronRight, Lock } from 'lucide-react';
import { useState } from 'react';

import type { TagGroup } from '@/entities/api-document/model/readDocument';
import type { ApiRequest } from '@/entities/api-document/model/types';

import { statusLabels } from '@/entities/api-document/model/labels';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { Verb } from '@/shared/ui/porcelain/Verb';

interface RequestListProps {
  groups: readonly TagGroup[];
  selected: string | null;
  inset: number;
  /** Collapsed groups open while searching, so a match is never hidden. */
  searching: boolean;
  onSelect: (key: string) => void;
  /** Who is editing which request. */
  locks: ReadonlyMap<string, string>;
}

export function RequestList({
  groups,
  selected,
  inset,
  searching,
  onSelect,
  locks,
}: RequestListProps) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());

  const toggle = (tag: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(tag)) next.add(tag);
      return next;
    });

  return (
    <div className="listing" style={{ right: `${inset}vw` }}>
      <div className="groups">
        {groups.map(({ tag, requests }) => {
          const open = searching || !closed.has(tag);
          return (
            <section key={tag} className="group">
              <button
                type="button"
                className="group-head"
                aria-expanded={open}
                onClick={() => toggle(tag)}
              >
                {open ? <ChevronDown /> : <ChevronRight />}
                <bdi>{tag}</bdi>
                <span className="count">{requests.length}</span>
              </button>
              {open ? (
                <div className="rows">
                  {requests.map((request) => (
                    <RequestRow
                      key={request.key}
                      request={request}
                      selected={request.key === selected}
                      onSelect={onSelect}
                      editor={locks.get(request.key)}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function RequestRow({
  request,
  selected,
  onSelect,
  editor,
}: {
  request: ApiRequest;
  selected: boolean;
  onSelect: (key: string) => void;
  editor: string | undefined;
}) {
  const statuses = [...new Set(request.responses.map((response) => response.status))];
  return (
    <button
      type="button"
      className={`row method-${request.method} ${request.status === 'deprecated' ? 'deprecated' : ''}`}
      aria-current={selected}
      onClick={() => onSelect(request.key)}
    >
      <Verb method={request.method} />
      <span className="node-text">
        <bdi className="node-title">{request.summary}</bdi>
        <span className="node-path" dir="ltr">
          <PathText path={request.path} />
        </span>
      </span>
      {editor === undefined ? null : (
        <span className="locked" title={`${editor} is editing`}>
          <Lock />
          Editing
        </span>
      )}
      {request.status === 'published' ? null : (
        <span className={`status-mark status-${request.status}`}>
          {statusLabels[request.status]}
        </span>
      )}
      <span className="row-codes">
        {statuses.map((status) => (
          <span key={status} className={`code-${status.charAt(0)}`}>
            {status}
          </span>
        ))}
      </span>
    </button>
  );
}
