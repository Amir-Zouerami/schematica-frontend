/** The themes every piece of code is coloured with, whichever component draws it. */
export const codeThemes = { light: 'github-light-default', dark: 'github-dark-default' } as const;

export const loadCodeThemes = () => [
  import('shiki/themes/github-light-default.mjs'),
  import('shiki/themes/github-dark-default.mjs'),
];
