import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { describe, expect, it } from 'vitest';

import { codeThemes, loadCodeThemes } from '@/shared/lib/codeThemes';

const colours = async (theme: string) => {
  const shiki = await createHighlighterCore({
    themes: loadCodeThemes(),
    langs: [import('shiki/langs/json.mjs')],
    engine: createJavaScriptRegexEngine(),
  });
  const { bg, tokens } = shiki.codeToTokens('{"a": "b", "c": 1}', { lang: 'json', theme });
  const of = (text: string) => tokens[0]?.find((token) => token.content === text)?.color;
  return { bg, key: of('"a"'), string: of('"b"'), number: of('1') };
};

describe('the code themes', () => {
  // The colours github.com itself shows. Its older themes, with a grey #24292e, are not these.
  it('are the ones GitHub uses today', async () => {
    expect(await colours(codeThemes.dark)).toEqual({
      bg: '#0d1117',
      key: '#7EE787',
      string: '#A5D6FF',
      number: '#79C0FF',
    });
    expect(await colours(codeThemes.light)).toEqual({
      bg: '#ffffff',
      key: '#116329',
      string: '#0A3069',
      number: '#0550AE',
    });
  });
});
