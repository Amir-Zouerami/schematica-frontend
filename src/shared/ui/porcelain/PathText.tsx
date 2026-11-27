import { Fragment } from 'react';

/**
 * A URL path with its parameters marked. Each segment is isolated, otherwise right-to-left segments
 * swap places around the slashes.
 */
export function PathText({ path }: { path: string }) {
  return (
    <>
      {path.split('/').map((segment, index) => (
        // Segments are positional, so the index is their identity.
        <Fragment key={index}>
          {index > 0 ? '/' : null}
          {segment === '' ? null : (
            <bdi>
              {segment
                .split(/(\{[^}]*\})/)
                .map((part, at) => (part.startsWith('{') ? <em key={at}>{part}</em> : part))}
            </bdi>
          )}
        </Fragment>
      ))}
    </>
  );
}
