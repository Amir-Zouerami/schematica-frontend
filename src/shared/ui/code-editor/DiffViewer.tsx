import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

import { editorOptions, editorTheme, monaco } from '@/shared/ui/code-editor/monaco';

/** Two versions side by side, with the differences marked. */
export function DiffViewer({ original, modified }: { original: string; modified: string }) {
  const host = useRef<HTMLDivElement>(null);
  const dark = useTheme().resolvedTheme === 'dark';

  useEffect(() => {
    if (host.current === null) return undefined;
    const editor = monaco.editor.createDiffEditor(host.current, {
      ...editorOptions,
      readOnly: true,
    });
    const before = monaco.editor.createModel(original, 'json');
    const after = monaco.editor.createModel(modified, 'json');
    editor.setModel({ original: before, modified: after });
    return () => {
      editor.dispose();
      before.dispose();
      after.dispose();
    };
  }, [original, modified]);

  useEffect(() => monaco.editor.setTheme(editorTheme(dark)), [dark]);

  return <div ref={host} className="code-editor" dir="ltr" />;
}
