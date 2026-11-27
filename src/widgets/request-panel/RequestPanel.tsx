import { Copy, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import type { ApiRequest } from '@/entities/api-document/model/types';

import { curlSnippet, outgoing } from '@/entities/api-document/model/snippets';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { copyText } from '@/shared/ui/porcelain/toast';
import { Description } from '@/widgets/request-panel/Description';
import { type CopyFormat, RequestTab } from '@/widgets/request-panel/RequestTab';
import { ResponseTab } from '@/widgets/request-panel/ResponseTab';

type Tab = 'request' | 'response' | 'notes' | 'history';

interface RequestPanelProps {
  request: ApiRequest;
  server: string;
  width: number;
  /** Buttons for people allowed to change the request. */
  actions?: ReactNode;
  /** Set apart at the far end, for destructive buttons. */
  endActions?: ReactNode;
  /** Status, lock and anything else that describes the request's state. */
  state: ReactNode;
  notes: ReactNode;
  noteCount: number | null;
  history: ReactNode;
  onClose: () => void;
}

export function RequestPanel(props: RequestPanelProps) {
  const { request, server, width, actions, endActions, onClose } = props;
  const [tab, setTab] = useState<Tab>('request');
  const [format, setFormat] = useState<CopyFormat>('JSON');
  const tabs: readonly { key: Tab; label: string; count?: number | null }[] = [
    { key: 'request', label: 'Request' },
    { key: 'response', label: 'Response' },
    { key: 'notes', label: 'Notes', count: props.noteCount },
    { key: 'history', label: 'History' },
  ];
  const url = `${server.replace(/\/$/, '')}${request.path}`;
  const content = request.body?.contents[0] ?? null;
  const call = outgoing(request, server, content, content?.examples[0]?.value ?? null);

  return (
    <section className="sheet" style={{ width: `${width}vw` }} aria-label={request.summary}>
      <div className="sheet-top" />
      <header className="panel-head">
        <div className={`address method-${request.method}`}>
          <span className="address-method">{request.method}</span>
          <div className="address-url" dir="ltr">
            <span className="address-host">{server.replace(/\/$/, '')}</span>
            <PathText path={request.path} />
          </div>
          <span className="address-actions">
            <button
              type="button"
              className="icon-button"
              aria-label="Copy URL"
              title="Copy URL"
              onClick={() => void copyText(url)}
            >
              <Copy />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Close"
              title="Close"
              onClick={onClose}
            >
              <X />
            </button>
          </span>
        </div>
        <div className="title-row">
          <h1 dir="auto">{request.summary}</h1>
          <div className="state">{props.state}</div>
        </div>
        <div className="panel-actions">
          {actions}
          <button type="button" className="button" onClick={() => void copyText(curlSnippet(call))}>
            Copy cURL
          </button>
          <button
            type="button"
            className="button"
            onClick={() => void copyText(window.location.href, 'Link copied')}
          >
            Share link
          </button>
          {endActions}
        </div>
        <Description text={request.description} />
      </header>
      <div className="panel-tabs" role="tablist">
        {tabs.map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
            {count === undefined || count === null ? null : (
              <span className="ms-1.5 font-mono text-[11px] font-medium">{count}</span>
            )}
          </button>
        ))}
      </div>
      <div className={`panel-body ${tab === 'request' ? 'panel-body-sunk' : ''}`} role="tabpanel">
        {tab === 'request' ? (
          <RequestTab request={request} server={server} format={format} onFormat={setFormat} />
        ) : tab === 'response' ? (
          <ResponseTab responses={request.responses} />
        ) : tab === 'notes' ? (
          props.notes
        ) : (
          props.history
        )}
      </div>
    </section>
  );
}
