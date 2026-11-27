import { Minus, Plus } from 'lucide-react';
import { useMemo } from 'react';

import type { TagGroup } from '@/entities/api-document/model/readDocument';

import { PathText } from '@/shared/ui/porcelain/PathText';
import { Verb } from '@/shared/ui/porcelain/Verb';
import { columns, layoutMap, mapWidth } from '@/widgets/request-explorer/mapLayout';
import { usePanZoom } from '@/widgets/request-explorer/usePanZoom';

interface RequestMapProps {
  title: string;
  groups: readonly TagGroup[];
  selected: string | null;
  /** Space taken by the open request, as a percentage of the window. */
  inset: number;
  onSelect: (key: string) => void;
}

export function RequestMap({ title, groups, selected, inset, onSelect }: RequestMapProps) {
  const layout = useMemo(() => layoutMap(groups), [groups]);
  const node = layout.requests.find((entry) => entry.request.key === selected);
  const { ref, view, handlers, fit, zoomBy } = usePanZoom(
    { width: mapWidth, height: layout.height },
    node === undefined
      ? null
      : { x: columns.request.x + columns.request.width / 2, y: node.top + 27 },
  );

  return (
    <>
      <div
        ref={ref}
        className="stage"
        style={{ right: `${inset}vw`, backgroundPosition: `${view.x}px ${view.y}px` }}
        {...handlers}
      >
        <div
          className="world"
          style={{
            width: mapWidth,
            height: layout.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
          }}
        >
          <svg width={mapWidth} height={layout.height} aria-hidden="true">
            {layout.links.map((link) => (
              <path key={link.id} d={link.path} data-active={link.requestKey === selected} />
            ))}
          </svg>
          {layout.tags.length > 0 ? (
            <div
              className="node node-root"
              style={{ left: columns.root.x, top: layout.rootTop, width: columns.root.width }}
            >
              <bdi className="line-clamp-2">{title}</bdi>
            </div>
          ) : null}
          {layout.tags.map(({ tag, top }) => (
            <div
              key={tag}
              className="node node-tag"
              style={{ left: columns.tag.x, top, width: columns.tag.width }}
            >
              <bdi className="truncate">{tag}</bdi>
            </div>
          ))}
          {layout.requests.map(({ id, request, top }) => (
            <button
              key={id}
              type="button"
              className={`node method-${request.method} ${request.status === 'deprecated' ? 'deprecated' : ''}`}
              style={{ left: columns.request.x, top, width: columns.request.width }}
              aria-current={request.key === selected}
              onClick={() => onSelect(request.key)}
            >
              <Verb method={request.method} />
              <span className="node-text">
                <bdi className="node-title">{request.summary}</bdi>
                <span className="node-path" dir="ltr">
                  <PathText path={request.path} />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="floating zoom">
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)}>
          <Minus className="size-4" />
        </button>
        <span>{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.2)}>
          <Plus className="size-4" />
        </button>
        <button type="button" onClick={fit}>
          Fit
        </button>
      </div>
    </>
  );
}
