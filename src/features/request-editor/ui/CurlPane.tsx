import { draftFromCurl } from '@/entities/api-document/draft/fromCurl';
import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { Verb } from '@/shared/ui/porcelain/Verb';

const samples = {
  english:
    "curl -X POST 'https://api.example.com/planets/1/moons?notify=true' \\\n  -H 'Authorization: Bearer abc123' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"name\":\"Phobos\",\"radius\":11.2}'",
  persian:
    'curl --location \'https://api.example.ir/فروشگاه‌ها/12/محصولات?دسته=لوازم خانگی\' \\\n  --header \'X-Branch: شعبه مرکزی\' \\\n  --data-raw \'{ "نام": "چای ساز", "قیمت": 2450000 }\'',
};

function Preview({ command }: { command: string }) {
  if (command.trim() === '') return <p className="hint-text">What we understood appears here.</p>;
  let draft;
  try {
    draft = draftFromCurl(command);
  } catch (error) {
    return <p className="error-text">{error instanceof Error ? error.message : 'Unreadable.'}</p>;
  }
  const body = draft.body?.examples[0]?.text;
  return (
    <>
      <p className="flex items-center gap-3">
        <Verb method={draft.method} />
        <code className="min-w-0 break-all text-[var(--strong)]" dir="ltr">
          <PathText path={draft.path} />
        </code>
      </p>
      {draft.secured ? <p>Needs authentication</p> : null}
      {draft.parameters.length > 0 ? (
        <ul>
          {draft.parameters.map((parameter) => (
            <li key={parameter.id}>
              <span className="tag">{parameter.location}</span>{' '}
              <code dir="auto">{parameter.name}</code>{' '}
              <bdi className="hint-text">{parameter.example}</bdi>
            </li>
          ))}
        </ul>
      ) : null}
      {body === undefined ? (
        <p className="hint-text">No payload.</p>
      ) : (
        <div className="code-box">
          <CodeBlock code={body} language="json" />
        </div>
      )}
      <p className="hint-text">Types are guesses. Choose “Adjust in the form” to change them.</p>
    </>
  );
}

export function CurlPane(props: { command: string; onChange: (command: string) => void }) {
  return (
    <div className="edit-columns">
      <div>
        <textarea
          className="control control-code"
          aria-label="cURL command"
          rows={18}
          dir="ltr"
          spellCheck={false}
          placeholder={`curl -X POST 'https://api.example.com/moons' -H 'Content-Type: application/json' -d '{"name":"Io"}'`}
          value={props.command}
          onChange={(event) => props.onChange(event.target.value)}
        />
        <div className="row-wrap">
          <button
            type="button"
            className="button button-small"
            onClick={() => props.onChange(samples.english)}
          >
            Try a sample
          </button>
          <button
            type="button"
            className="button button-small"
            onClick={() => props.onChange(samples.persian)}
          >
            Try a Persian one
          </button>
        </div>
      </div>
      <div>
        <Preview command={props.command} />
      </div>
    </div>
  );
}
