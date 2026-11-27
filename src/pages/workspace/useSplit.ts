import { type PointerEvent, useState } from 'react';

const initial = 36;

/** The draggable boundary between the explorer and the open request, as a percentage from the left. */
export function useSplit() {
  const [split, setSplit] = useState(initial);
  const divider = {
    onPointerDown: (event: PointerEvent) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      setSplit(Math.min(60, Math.max(24, (event.clientX / window.innerWidth) * 100)));
    },
    onDoubleClick: () => setSplit(initial),
  };
  return { split, divider };
}
