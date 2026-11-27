import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

import { editorOptions, editorTheme, monaco } from '@/shared/ui/code-editor/monaco';

interface CodeEditorProps {
  label: string;
  value: string;
  readOnly?: boolean;
  onChange: (value: string) => void;
}

/** A JSON editor with highlighting, folding, search and inline problems. */
export function CodeEditor({ label, value, readOnly = false, onChange }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const dark = useTheme().resolvedTheme === 'dark';
  const changed = useRef(onChange);
  const initial = useRef(value);

  useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (host.current === null) return undefined;
    const created = monaco.editor.create(host.current, {
      ...editorOptions,
      value: initial.current,
      language: 'json',
      ariaLabel: label,
    });
    editor.current = created;
    const subscription = created.onDidChangeModelContent(() => changed.current(created.getValue()));
    return () => {
      subscription.dispose();
      created.getModel()?.dispose();
      created.dispose();
      editor.current = null;
    };
  }, [label]);

  useEffect(() => {
    // Typing already updated the editor; only a value from elsewhere is written into it.
    if (editor.current !== null && editor.current.getValue() !== value) {
      editor.current.setValue(value);
    }
  }, [value]);

  useEffect(() => editor.current?.updateOptions({ readOnly }), [readOnly]);
  useEffect(() => monaco.editor.setTheme(editorTheme(dark)), [dark]);

  return <div ref={host} className="code-editor" dir="ltr" />;
}
