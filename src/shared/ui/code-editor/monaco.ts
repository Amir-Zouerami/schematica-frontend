import 'monaco-editor/features/register.all';
import { shikiToMonaco } from '@shikijs/monaco';
import * as monaco from 'monaco-editor/editor/editor.api';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import JsonWorker from 'monaco-editor/language/json/json.worker?worker';
import { jsonDefaults } from 'monaco-editor/languages/features/json/register';

import { codeThemes } from '@/shared/lib/codeThemes';
import { loadHighlighter } from '@/shared/lib/highlight';

// The workers are bundled with the app, so nothing is fetched from another host.
self.MonacoEnvironment = {
  getWorker: (_, label) => (label === 'json' ? new JsonWorker() : new EditorWorker()),
};

// GitHub's colouring, from the grammar and themes the code blocks use, so both read alike. Monaco's
// own JSON colouring is switched off so it does not take over again; its checking stays on.
jsonDefaults.setModeConfiguration({ ...jsonDefaults.modeConfiguration, tokens: false });
// Awaited here, so an editor is never drawn in the wrong colours first.
shikiToMonaco(await loadHighlighter(), monaco);

export { monaco };

export const editorOptions: monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  fontSize: 13,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  tabSize: 2,
  fixedOverflowWidgets: true,
};

export const editorTheme = (dark: boolean) => (dark ? codeThemes.dark : codeThemes.light);
