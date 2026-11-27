import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Markdown } from '@/shared/ui/markdown';

const render = (text: string) => renderToStaticMarkup(<Markdown text={text} />);

describe('Markdown', () => {
  it('renders headings, emphasis, tables and code', () => {
    const html = render('## Title\n\n**bold** `code`\n\n| a |\n| - |\n| 1 |');

    expect(html).toContain('<h2>Title</h2>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<table>');
  });

  it('keeps the collapsible sections that specs write as HTML', () => {
    expect(render('<details><summary>More</summary>\n\nhidden\n\n</details>')).toContain(
      '<summary>More</summary>',
    );
  });

  it('removes scripts, event handlers and script links from imported text', () => {
    const html = render(
      '<script>alert(1)</script><img src="x" onerror="alert(1)">\n\n[go](javascript:alert(1))\n\n<iframe src="https://example.com"></iframe>',
    );

    expect(html).not.toMatch(/<script|onerror|javascript:|<iframe/);
  });

  it('opens links in a new tab without giving the target access to this one', () => {
    expect(render('[docs](https://example.com)')).toContain(
      '<a href="https://example.com" target="_blank" rel="noreferrer noopener">docs</a>',
    );
  });

  it('lets each block pick its own text direction', () => {
    expect(render('سلام دنیا')).toContain('dir="auto"');
  });
});
