import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { json } from '@codemirror/lang-json';
import { bracketMatching, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Range } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  Direction,
  EditorView,
  keymap,
  placeholder,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useImperativeHandle, useRef } from 'react';

import type { CodeFieldProps } from '@/shared/ui/code-field/types';

import { rtlRuns } from '@/shared/ui/code-field/rtlRuns';

const isolate = Decoration.mark({
  attributes: { dir: 'rtl', style: 'unicode-bidi: isolate' },
  bidiIsolate: Direction.RTL,
});

function isolations(view: EditorView): DecorationSet {
  const marks: Range<Decoration>[] = [];
  for (const { from, to } of view.visibleRanges) {
    for (let position = from; position <= to;) {
      const line = view.state.doc.lineAt(position);
      for (const found of rtlRuns(line.text)) {
        marks.push(isolate.range(line.from + found.from, line.from + found.to));
      }
      position = line.to + 1;
    }
  }
  return Decoration.set(marks, true);
}

/** Keeps each right-to-left run to itself, for drawing and for moving the caret through it. */
const bidi = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = isolations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) this.decorations = isolations(update.view);
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
    provide: (plugin) =>
      EditorView.bidiIsolatedRanges.of(
        (view) => view.plugin(plugin)?.decorations ?? Decoration.none,
      ),
  },
);

// Class names, so the colours live in the stylesheet beside the rest of both themes.
const colours = HighlightStyle.define([
  { tag: tags.propertyName, class: 'tok-property' },
  { tag: tags.string, class: 'tok-string' },
  { tag: [tags.number, tags.bool, tags.null], class: 'tok-literal' },
]);

/** Joins whatever is typed or pasted into one line. */
const oneLine = [
  keymap.of([{ key: 'Enter', run: () => true }]),
  EditorState.transactionFilter.of((transaction) => {
    if (!transaction.docChanged || transaction.newDoc.lines === 1) return transaction;
    const text = transaction.newDoc.toString().replace(/\s*\n\s*/gu, '');
    return {
      changes: { from: 0, to: transaction.startState.doc.length, insert: text },
      selection: { anchor: Math.min(transaction.newSelection.main.head, text.length) },
    };
  }),
];

/** The text box for code. Loaded only when a screen has one; see CodeField. */
function CodeMirrorField(props: CodeFieldProps) {
  const { value, rows, ref, readOnly = false, invalid = false, singleLine = false } = props;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  // Read when events happen, so the editor is not rebuilt each time a callback changes.
  const latest = useRef(props);
  const editable = useRef(new Compartment());

  useEffect(() => {
    latest.current = props;
  });

  useImperativeHandle(ref, () => ({ focus: () => view.current?.focus() }), []);

  useEffect(() => {
    if (host.current === null) return undefined;
    const first = latest.current;
    const created = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: first.value,
        extensions: [
          history(),
          first.singleLine === true ? oneLine : EditorView.lineWrapping,
          // Tab is left to move to the next field, as in any form.
          keymap.of([...defaultKeymap, ...historyKeymap]),
          first.language === 'json' ? json() : [],
          bracketMatching(),
          syntaxHighlighting(colours),
          bidi,
          first.placeholder === undefined ? [] : placeholder(first.placeholder),
          editable.current.of([]),
          EditorView.contentAttributes.of({ 'aria-label': first.label, spellcheck: 'false' }),
          EditorView.domEventHandlers({
            blur: () => latest.current.onBlur?.(),
            keydown: (event) => {
              latest.current.onKeyDown?.(event);
              return event.defaultPrevented;
            },
          }),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged) return;
            const text = update.state.doc.toString();
            // A value written from outside is not news to whoever wrote it.
            if (text !== latest.current.value) {
              latest.current.onChange(text, update.state.selection.main.head);
            }
          }),
        ],
      }),
    });
    view.current = created;
    return () => {
      created.destroy();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    const current = view.current;
    if (current === null || current.state.doc.toString() === value) return;
    current.dispatch({ changes: { from: 0, to: current.state.doc.length, insert: value } });
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({
      effects: editable.current.reconfigure([
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
      ]),
    });
  }, [readOnly]);

  return (
    <div
      ref={host}
      className="code-field"
      dir="ltr"
      data-invalid={invalid}
      data-readonly={readOnly}
      data-single={singleLine}
      style={singleLine ? undefined : { minHeight: `${rows * 1.55 + 1.4}em` }}
    />
  );
}

export default CodeMirrorField;
