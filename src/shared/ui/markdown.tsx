import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

import { cn } from '@/shared/lib/cn';

const components: Components = {
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
};

/**
 * Renders the Markdown found in OpenAPI descriptions. That text comes from imported files, so the
 * HTML in it is parsed and then sanitized: `details` and tables survive, scripts do not.
 */
export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('markdown', className)} dir="auto">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
