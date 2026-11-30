import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface View {
  x: number;
  y: number;
  zoom: number;
}

const clampZoom = (zoom: number) => Math.min(2, Math.max(0.2, zoom));
/** Movement below this is a click, not a drag. */
const dragThreshold = 5;

/** Pans just far enough to bring the point inside the stage. */
function reveal(view: View, stage: HTMLElement, point: { x: number; y: number } | null): View {
  if (point === null) return view;
  const margin = 40;
  const shift = (position: number, size: number) =>
    Math.min(size - margin, Math.max(margin, position)) - position;
  const dx = shift(point.x * view.zoom + view.x, stage.clientWidth);
  const dy = shift(point.y * view.zoom + view.y, stage.clientHeight);
  return dx === 0 && dy === 0 ? view : { ...view, x: view.x + dx, y: view.y + dy };
}

/** Figma-like canvas: drag to move, scroll to pan, Ctrl+scroll or two fingers to zoom. */
export function usePanZoom(
  content: { width: number; height: number },
  /** The point, in content coordinates, to keep on screen when the stage changes size. */
  focus: { x: number; y: number } | null,
  /** Fitting stops shrinking here, and the rest is reached by dragging. */
  smallestFit = 0.6,
) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const drag = useRef<{ x: number; y: number; from: View; moved: boolean } | null>(null);
  /** Pointers held down; two of them are a pinch. */
  const held = useRef(new Map<number, { x: number; y: number }>());
  const { width, height } = content;
  const focusRef = useRef(focus);
  // Recorded before the browser measures: Firefox reports the new size before passive effects run.
  useLayoutEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  const fit = useCallback(() => {
    if (stage === null) return;
    // Room for the controls above the map, which on a short screen cannot all be given.
    const top = Math.min(170, stage.clientHeight * 0.25);
    const zoom = clampZoom(
      Math.min(1, (stage.clientWidth - 40) / width, (stage.clientHeight - top - 30) / height),
    );
    // Small text is worse than dragging, so tall content starts at the top instead of shrinking.
    const readable = Math.max(zoom, smallestFit);
    setView({
      zoom: readable,
      x: Math.max(16, (stage.clientWidth - width * readable) / 2),
      y: Math.max(top, (stage.clientHeight - height * readable) / 2),
    });
  }, [stage, width, height, smallestFit]);

  const zoomAt = useCallback((factor: number, atX: number, atY: number) => {
    setView((current) => {
      const zoom = clampZoom(current.zoom * factor);
      const ratio = zoom / current.zoom;
      return { zoom, x: atX - (atX - current.x) * ratio, y: atY - (atY - current.y) * ratio };
    });
  }, []);

  const zoomBy = useCallback(
    (factor: number) => {
      if (stage !== null) zoomAt(factor, stage.clientWidth / 2, stage.clientHeight / 2);
    },
    [stage, zoomAt],
  );

  // Observers report once on attaching: the content one fits the map, now and whenever it changes.
  useEffect(() => {
    const world = stage?.firstElementChild;
    if (!world) return undefined;
    const observer = new ResizeObserver(fit);
    observer.observe(world);
    return () => observer.disconnect();
  }, [stage, fit]);

  useEffect(() => {
    if (stage === null) return undefined;
    const observer = new ResizeObserver(() =>
      setView((current) => reveal(current, stage, focusRef.current)),
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stage]);

  // A passive listener could not stop the page itself from zooming.
  useEffect(() => {
    if (stage === null) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const box = stage.getBoundingClientRect();
        zoomAt(Math.exp(-event.deltaY * 0.0025), event.clientX - box.left, event.clientY - box.top);
      } else {
        setView((current) => ({
          ...current,
          x: current.x - event.deltaX,
          y: current.y - event.deltaY,
        }));
      }
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [stage, zoomAt]);

  const lift = (event: PointerEvent) => {
    held.current.delete(event.pointerId);
    if (drag.current?.moved !== true) drag.current = null;
  };

  /** Zooms by how far two fingers moved apart, and follows the point between them. */
  const pinch = (event: PointerEvent) => {
    const [first, second] = [...held.current.values()];
    held.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const [nextFirst, nextSecond] = [...held.current.values()];
    if (!first || !second || !nextFirst || !nextSecond) return;
    const box = event.currentTarget.getBoundingClientRect();
    const spread = (a: typeof first, b: typeof first) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a: typeof first, b: typeof first) => ({
      x: (a.x + b.x) / 2 - box.left,
      y: (a.y + b.y) / 2 - box.top,
    });
    const from = middle(first, second);
    const to = middle(nextFirst, nextSecond);
    setView((current) => ({
      ...current,
      x: current.x + to.x - from.x,
      y: current.y + to.y - from.y,
    }));
    if (spread(first, second) > 0) {
      zoomAt(spread(nextFirst, nextSecond) / spread(first, second), to.x, to.y);
    }
  };

  /** Pans just enough to show a point, for something reached with the keyboard. */
  const show = useCallback(
    (point: { x: number; y: number }) => {
      if (stage !== null) setView((current) => reveal(current, stage, point));
    },
    [stage],
  );

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      // Menus opened from the canvas are drawn elsewhere on the page, though their events still
      // pass through here; dragging in one must not move the canvas.
      if (event.button !== 0 || !event.currentTarget.contains(event.target as Node)) return;
      // The first finger of a gesture: forget any whose release was never reported.
      if (event.isPrimary) held.current.clear();
      held.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (held.current.size === 1) {
        drag.current = { x: event.clientX, y: event.clientY, from: view, moved: false };
        return;
      }
      // A second finger turns the drag into a pinch, which must not open anything.
      drag.current = { x: event.clientX, y: event.clientY, from: view, moved: true };
      for (const id of held.current.keys()) event.currentTarget.setPointerCapture(id);
    },
    onPointerMove: (event: PointerEvent) => {
      // Whatever opened over the canvas may have swallowed the release; a menu does.
      if (event.buttons === 0) {
        lift(event);
        return;
      }
      if (held.current.size > 1) {
        if (held.current.has(event.pointerId)) pinch(event);
        return;
      }
      const state = drag.current;
      if (state === null || !held.current.has(event.pointerId)) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.moved && Math.hypot(dx, dy) < dragThreshold) return;
      if (!state.moved) event.currentTarget.setPointerCapture(event.pointerId);
      state.moved = true;
      setView({ ...state.from, x: state.from.x + dx, y: state.from.y + dy });
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    /** A drag that ends on a node must not also open it, whether it is a button or a link. */
    onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => {
      if (drag.current?.moved === true) {
        event.preventDefault();
        event.stopPropagation();
      }
      drag.current = null;
    },
  };

  return { ref: setStage, view, handlers, fit, zoomBy, show };
}
