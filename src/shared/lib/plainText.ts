/** Markdown reduced to its words, for the one or two lines of a preview. */
export function plainText(markdown: string): string {
  return (
    markdown
      .replace(/^\s{0,3}(#{1,6}|>|[-*+])\s+/gmu, '')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, '$1')
      .replace(/`+([^`]*)`+/gu, '$1')
      .replace(/(\*\*|__)(.+?)\1/gu, '$2')
      // Only a pair around whole words: `created_at_time` keeps its underscores.
      .replace(/(?<![\p{L}\p{N}])([*_])(?=\S)(.+?)(?<=\S)\1(?![\p{L}\p{N}])/gu, '$2')
      .replace(/\s+/gu, ' ')
      .trim()
  );
}
