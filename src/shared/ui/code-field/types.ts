import type { Ref } from 'react';

export interface CodeFieldHandle {
  focus(): void;
}

export interface CodeFieldProps {
  label: string;
  value: string;
  /** The least height, in lines. */
  rows: number;
  /** One line, as an input: for addresses and the like. */
  singleLine?: boolean;
  /** What to colour it as; anything else is plain. */
  language?: 'json' | 'text';
  placeholder?: string;
  readOnly?: boolean;
  invalid?: boolean;
  /** Also told where the caret is after the change. */
  onChange: (value: string, caret: number) => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  ref?: Ref<CodeFieldHandle>;
}
