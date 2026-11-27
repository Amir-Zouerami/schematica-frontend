import { useEffect, useRef, useState } from 'react';

import { Markdown } from '@/shared/ui/markdown';

/** The first few lines of a description, with the rest behind "Show more". */
export function Description({ text }: { text: string }) {
  const body = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const element = body.current;
    if (element === null || expanded) return undefined;
    const measure = () => setOverflows(element.scrollHeight > element.clientHeight + 2);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  if (text === '') return null;
  return (
    <div className="clamp" data-cut={!expanded && overflows}>
      <div ref={body} className={expanded ? '' : 'clamp-body max-h-[5.1em] overflow-hidden'}>
        <Markdown text={text} />
      </div>
      {overflows ? (
        <button type="button" className="link-button" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  );
}
