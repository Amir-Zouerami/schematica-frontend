import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';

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

/** Figma-like canvas: drag to move, scroll to pan, Ctrl or pinch to zoom around the pointer. */
export function usePanZoom(
  content: { width: number; height: number },
  /** The point, in content coordinates, to keep on screen when the stage changes size. */
  focus: { x: number; y: number } | null,
) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const drag = useRef<{ x: number; y: number; from: View; moved: boolean } | null>(null);
  const { width, height } = content;
  const focusRef = useRef(focus);
  useEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  const fit = useCallback(() => {
    if (stage === null) return;
    const zoom = clampZoom(
      Math.min(1, (stage.clientWidth - 40) / width, (stage.clientHeight - 200) / height),
    );
    // Small text is worse than scrolling, so tall maps start at the top instead of shrinking.
    const readable = Math.max(zoom, 0.6);
    setView({
      zoom: readable,
      x: Math.max(16, (stage.clientWidth - width * readable) / 2),
      y: Math.max(170, (stage.clientHeight - height * readable) / 2),
    });
  }, [stage, width, height]);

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

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag.current = { x: event.clientX, y: event.clientY, from: view, moved: false };
    },
    onPointerMove: (event: PointerEvent) => {
      const state = drag.current;
      if (state === null) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.moved && Math.hypot(dx, dy) < dragThreshold) return;
      if (!state.moved) event.currentTarget.setPointerCapture(event.pointerId);
      state.moved = true;
      setView({ ...state.from, x: state.from.x + dx, y: state.from.y + dy });
    },
    onPointerUp: () => {
      if (drag.current?.moved !== true) drag.current = null;
    },
    /** A drag that ends on a node must not also open it. */
    onClickCapture: (event: { stopPropagation: () => void }) => {
      if (drag.current?.moved === true) event.stopPropagation();
      drag.current = null;
    },
  };

  return { ref: setStage, view, handlers, fit, zoomBy };
}
