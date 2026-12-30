import { FolderOpen, X } from 'lucide-react';
import { useState } from 'react';

import type { Namespace } from '@/entities/namespace/namespaceGateway';

const dotPalette = [
  '#4f46e5',
  '#0f7d52',
  '#c45f08',
  '#2b65d9',
  '#7c48d6',
  '#ad2e86',
  '#0c7f8d',
  '#c92f49',
];

function dotColor(index: number): string {
  return dotPalette[index % dotPalette.length] ?? '#4f46e5';
}

/**
 * Floating left namespace filter rail for the Universe canvas.
 * Caps its height so large instances scroll inside the list instead of covering the screen,
 * and stops wheel/pointer events so scrolling never pans or zooms the canvas behind it.
 */
export function NamespaceRail({
  namespaces,
  counts,
  totalProjects,
  selectedId,
  onSelect,
}: {
  namespaces: readonly Namespace[];
  counts: ReadonlyMap<string, number>;
  totalProjects: number;
  selectedId: string | null;
  onSelect: (namespaceId: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  if (namespaces.length === 0) return null;

  const needle = search.trim().toLocaleLowerCase();
  const entries = namespaces.map((namespace, index) => ({
    namespace,
    color: dotColor(index),
  }));
  const visible =
    needle === ''
      ? entries
      : entries.filter(({ namespace }) => namespace.name.toLocaleLowerCase().includes(needle));
  const selectedName =
    selectedId === null ? null : (namespaces.find((ns) => ns.id === selectedId)?.name ?? null);

  const pick = (namespaceId: string | null) => {
    onSelect(namespaceId);
    setMobileOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="floating ns-rail-toggle"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((open) => !open)}
      >
        <FolderOpen className="size-4" />
        <span className="truncate max-w-36">{selectedName ?? 'Namespaces'}</span>
      </button>

      <aside
        className={`ns-rail${mobileOpen ? ' is-open' : ''}`}
        aria-label="Filter by namespace"
        onWheel={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="ns-rail-head">
          <span>Namespaces</span>
          <span className="flex items-center gap-1.5">
            <span className="ns-rail-count">
              {needle === '' ? namespaces.length : `${visible.length} / ${namespaces.length}`}
            </span>
            <button
              type="button"
              className="ns-rail-close"
              aria-label="Close namespaces"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-3.5" />
            </button>
          </span>
        </div>
        {namespaces.length > 6 ? (
          <input
            className="ns-rail-search"
            type="search"
            placeholder="Filter…"
            aria-label="Filter namespaces"
            dir="auto"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        ) : null}
        <div className="ns-rail-pinned">
          <button
            type="button"
            className="ns-item"
            aria-pressed={selectedId === null}
            onClick={() => pick(null)}
          >
            <span className="ns-dot" style={{ background: 'var(--strong)' }} />
            <span className="ns-name">All namespaces</span>
            <span className="ns-num">{totalProjects}</span>
          </button>
        </div>
        <div className="ns-rail-list">
          {visible.length === 0 ? (
            <p className="ns-empty">No matching namespaces</p>
          ) : (
            visible.map(({ namespace, color }) => (
              <button
                key={namespace.id}
                type="button"
                className="ns-item"
                aria-pressed={selectedId === namespace.id}
                onClick={() => pick(namespace.id)}
              >
                <span className="ns-dot" style={{ background: color }} />
                <span className="ns-name" title={namespace.name}>
                  <bdi>{namespace.name}</bdi>
                </span>
                <span className="ns-num">{counts.get(namespace.id) ?? 0}</span>
              </button>
            ))
          )}
        </div>
      </aside>
    </>
  );
}
