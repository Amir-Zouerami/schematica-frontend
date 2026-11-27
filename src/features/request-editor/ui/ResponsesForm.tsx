import { Plus } from 'lucide-react';

import type { JsonObject } from '@/shared/types/json';

import { emptyResponse } from '@/entities/api-document/draft/readDraft';
import {
  draftId,
  type RequestDraft,
  type ResponseDraft,
} from '@/entities/api-document/draft/types';
import { statusTexts } from '@/entities/api-document/model/labels';
import { OptionalBody } from '@/features/request-editor/ui/BodyEditor';
import { StatusPicker } from '@/features/request-editor/ui/StatusPicker';

interface ResponsesFormProps {
  draft: RequestDraft;
  before: RequestDraft | null;
  document: JsonObject;
  selected: string | null;
  onSelect: (id: string) => void;
  onChange: (draft: RequestDraft) => void;
}

const byStatus = (responses: readonly ResponseDraft[]) =>
  [...new Set(responses.map((response) => response.status))]
    .sort((a, b) => a.localeCompare(b))
    .map((status) => ({
      status,
      group: responses.filter((response) => response.status === status),
    }));

export function ResponsesForm(props: ResponsesFormProps) {
  const { draft, onChange, onSelect } = props;
  const current =
    draft.responses.find((response) => response.id === props.selected) ?? draft.responses[0];

  const add = (response: ResponseDraft) => {
    onChange({ ...draft, responses: [...draft.responses, response] });
    onSelect(response.id);
  };

  return (
    <div className="response-edit">
      <nav aria-label="Responses">
        {byStatus(draft.responses).map(({ status, group }) => (
          <div key={status} className={`code-group code-${status.charAt(0)}`}>
            <div className="code-head">
              <b>{status || '?'}</b>
              {statusTexts[status] ?? ''}
            </div>
            {group.map((response) => (
              <button
                key={response.id}
                type="button"
                className="variant"
                aria-current={response.id === current?.id}
                onClick={() => onSelect(response.id)}
              >
                <bdi>
                  {response.name || response.description || statusTexts[status] || 'Response'}
                </bdi>
              </button>
            ))}
          </div>
        ))}
        <button
          type="button"
          className="button button-small"
          onClick={() => add(emptyResponse(''))}
        >
          <Plus className="size-3.5" />
          Add response
        </button>
      </nav>

      {current === undefined ? (
        <p className="empty">Add a response.</p>
      ) : (
        // Keyed so the body editor starts over for another response.
        <ResponseEditor
          key={current.id}
          {...props}
          response={current}
          onAdd={add}
          onUpdate={(next) =>
            onChange({
              ...draft,
              responses:
                next === null
                  ? draft.responses.filter((response) => response.id !== current.id)
                  : draft.responses.map((response) =>
                      response.id === current.id ? next : response,
                    ),
            })
          }
        />
      )}
    </div>
  );
}

interface ResponseEditorProps extends ResponsesFormProps {
  response: ResponseDraft;
  onAdd: (response: ResponseDraft) => void;
  onUpdate: (response: ResponseDraft | null) => void;
}

function ResponseEditor({ response, before, document, onAdd, onUpdate }: ResponseEditorProps) {
  const set = (changes: Partial<ResponseDraft>) => onUpdate({ ...response, ...changes });
  const earlier = before?.responses.find((candidate) => candidate.id === response.id);

  const duplicate = () =>
    onAdd({
      ...structuredClone(response),
      id: draftId(),
      name: `${response.name || statusTexts[response.status] || 'Response'} copy`,
    });

  return (
    <div>
      <section className="card-porcelain edit-card">
        <header>
          Response
          <span className="row-wrap push-end">
            <button
              type="button"
              className="button button-small"
              onClick={() => onAdd(emptyResponse(response.status))}
            >
              <Plus className="size-3.5" />
              Another {response.status}
            </button>
            <button type="button" className="button button-small" onClick={duplicate}>
              Duplicate
            </button>
            <button
              type="button"
              className="button button-small button-danger"
              onClick={() => onUpdate(null)}
            >
              Remove
            </button>
          </span>
        </header>
        <div className="response-identity">
          <StatusPicker value={response.status} onChange={(status) => set({ status })} />
          <label className="labelled">
            Name
            <input
              className="control"
              dir="auto"
              placeholder="e.g. Missing name"
              value={response.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          </label>
        </div>
        <label className="labelled">
          When does the server answer this?
          <input
            className="control"
            dir="auto"
            value={response.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        </label>
      </section>
      <section className="card-porcelain edit-card">
        <header>Body</header>
        <OptionalBody
          body={response.body}
          before={earlier?.body ?? null}
          document={document}
          empty="This response has no body."
          onChange={(body) => set({ body })}
        />
      </section>
    </div>
  );
}
