import { Copy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { statusLabels } from '@/entities/api-document/model/labels';
import { curlSnippet, outgoing } from '@/entities/api-document/model/snippets';
import type { ApiRequest } from '@/entities/api-document/model/types';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { copyText } from '@/shared/ui/porcelain/toast';
import { Description } from '@/widgets/request-panel/Description';
import { RequestTab, type CopyFormat } from '@/widgets/request-panel/RequestTab';
import { ResponseTab } from '@/widgets/request-panel/ResponseTab';

const tabs = [
  { key: 'request', label: 'Request' },
  { key: 'response', label: 'Response' },
] as const;
type Tab = (typeof tabs)[number]['key'];

interface RequestPanelProps {
  request: ApiRequest;
  server: string;
  width: number;
  /** Buttons for people allowed to change the request. */
  actions?: ReactNode;
  /** Set apart at the far end, for destructive buttons. */
  endActions?: ReactNode;
  onClose: () => void;
}

export function RequestPanel(props: RequestPanelProps) {
  const { request, server, width, actions, endActions, onClose } = props;
  const [tab, setTab] = useState<Tab>('request');
  const [format, setFormat] = useState<CopyFormat>('JSON');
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
          <span className={`status-mark status-${request.status}`}>
            {statusLabels[request.status]}
          </span>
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
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={`panel-body ${tab === 'request' ? 'panel-body-sunk' : ''}`} role="tabpanel">
        {tab === 'request' ? (
          <RequestTab request={request} server={server} format={format} onFormat={setFormat} />
        ) : (
          <ResponseTab responses={request.responses} />
        )}
      </div>
    </section>
  );
}
