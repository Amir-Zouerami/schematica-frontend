import { useQuery } from '@tanstack/react-query';

import { highlight, type CodeLanguage } from '@/shared/lib/highlight';

/** Syntax-highlighted code. The plain text shows until the grammar has loaded. */
export function CodeBlock({ code, language }: { code: string; language: CodeLanguage }) {
  const html = useQuery({
    queryKey: ['highlight', language, code],
    queryFn: () => highlight(code, language),
    staleTime: Infinity,
    gcTime: 60_000,
  });

  return html.data === undefined ? (
    <div className="code-block" dir="ltr">
      <pre>{code}</pre>
    </div>
  ) : (
    // Shiki escapes the code; the markup around it is its own.
    <div className="code-block" dir="ltr" dangerouslySetInnerHTML={{ __html: html.data }} />
  );
}
