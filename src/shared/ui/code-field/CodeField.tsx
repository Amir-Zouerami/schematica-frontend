import { lazy, Suspense } from 'react';

import type { CodeFieldProps } from '@/shared/ui/code-field/types';

const CodeMirrorField = lazy(() => import('@/shared/ui/code-field/CodeMirrorField'));

/**
 * A text box for code that may hold Persian or other right-to-left text. A plain textarea takes each
 * line's direction from its first letter, which throws indented code to the other side.
 */
export function CodeField(props: CodeFieldProps) {
  return (
    <Suspense
      // The same box while the editor arrives, so nothing jumps.
      fallback={
        <div
          className="code-field"
          data-readonly="true"
          data-single={props.singleLine === true}
          style={
            props.singleLine === true ? undefined : { minHeight: `${props.rows * 1.55 + 1.4}em` }
          }
        />
      }
    >
      <CodeMirrorField {...props} />
    </Suspense>
  );
}
