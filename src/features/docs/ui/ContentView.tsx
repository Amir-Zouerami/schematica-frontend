import { useQuery } from '@tanstack/react-query';

import { docsKeys, getComponent } from '@/features/docs/api/docsApi';
import {
  formatValue,
  parseComponentRef,
  parseContent,
  parseSchema,
  type ComponentRef,
} from '@/features/docs/model/schema';
import { SchemaView } from '@/features/docs/ui/SchemaView';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';

/**
 * The media types of a request body or response, as written in the operation. A `$ref` to a reusable
 * request body or response is followed.
 */
export function ContentView({ projectId, holder }: { projectId: string; holder: unknown }) {
  const reference = parseSchema(holder).$ref;
  const componentRef = reference === undefined ? null : parseComponentRef(reference);
  return componentRef === null ? (
    <MediaList projectId={projectId} holder={holder} />
  ) : (
    <ReferencedContent projectId={projectId} componentRef={componentRef} />
  );
}

function ReferencedContent({
  projectId,
  componentRef,
}: {
  projectId: string;
  componentRef: ComponentRef;
}) {
  const component = useQuery({
    queryKey: docsKeys.component(projectId, componentRef),
    queryFn: ({ signal }) => getComponent(projectId, componentRef, signal),
  });

  if (component.isError) return <Alert tone="danger">{describeError(component.error)}</Alert>;
  if (component.isPending) return <Skeleton className="h-16 rounded-xl" />;
  return <MediaList projectId={projectId} holder={component.data} />;
}

function MediaList({ projectId, holder }: { projectId: string; holder: unknown }) {
  return (
    <>
      {parseContent(holder).map(({ mediaType, schema, examples }) => (
        <div key={mediaType} className="space-y-2">
          <Badge variant="outline" className="font-mono">
            {mediaType}
          </Badge>
          {schema === null ? null : <SchemaView projectId={projectId} schema={schema} />}
          {examples.map((example) => (
            <details key={example.name} className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">
                Example: <bdi>{example.name}</bdi>
              </summary>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-muted p-3" dir="ltr">
                {formatValue(example.value)}
              </pre>
            </details>
          ))}
        </div>
      ))}
    </>
  );
}
