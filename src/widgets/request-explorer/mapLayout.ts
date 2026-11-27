import type { TagGroup } from '@/entities/api-document/model/readDocument';
import type { ApiRequest } from '@/entities/api-document/model/types';

const rowHeight = 66;
const nodeHeight = 54;
const groupGap = 30;
export const columns = {
  root: { x: 10, width: 130 },
  tag: { x: 180, width: 170 },
  request: { x: 400, width: 340 },
} as const;
export const mapWidth = 760;

export interface Link {
  id: string;
  path: string;
  requestKey: string | null;
}

export interface MapLayout {
  height: number;
  rootTop: number;
  tags: { tag: string; top: number }[];
  requests: { id: string; request: ApiRequest; top: number }[];
  links: Link[];
}

const curve = (fromX: number, fromY: number, toX: number, toY: number) => {
  const middle = (fromX + toX) / 2;
  return `M${fromX} ${fromY} C${middle} ${fromY},${middle} ${toY},${toX} ${toY}`;
};

/** A tree: the project, then its tags, then each tag's requests. */
export function layoutMap(groups: readonly TagGroup[]): MapLayout {
  const layout: MapLayout = { height: 0, rootTop: 0, tags: [], requests: [], links: [] };
  const half = nodeHeight / 2;
  let y = 20;
  for (const { tag, requests } of groups) {
    const tagTop = y + ((requests.length - 1) * rowHeight) / 2;
    layout.tags.push({ tag, top: tagTop });
    requests.forEach((request, index) => {
      const top = y + index * rowHeight;
      const id = `${tag}\n${request.key}`;
      layout.requests.push({ id, request, top });
      layout.links.push({
        id,
        requestKey: request.key,
        path: curve(
          columns.tag.x + columns.tag.width,
          tagTop + half,
          columns.request.x,
          top + half,
        ),
      });
    });
    y += requests.length * rowHeight + groupGap;
  }
  layout.height = y;
  const first = layout.tags[0]?.top ?? 20;
  const last = layout.tags.at(-1)?.top ?? 20;
  layout.rootTop = (first + last) / 2;
  for (const { tag, top } of layout.tags) {
    layout.links.push({
      id: `root\n${tag}`,
      requestKey: null,
      path: curve(
        columns.root.x + columns.root.width,
        layout.rootTop + half,
        columns.tag.x,
        top + half,
      ),
    });
  }
  return layout;
}
