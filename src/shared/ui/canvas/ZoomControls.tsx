import { Minus, Plus } from 'lucide-react';

interface ZoomControlsProps {
  zoom: number;
  zoomBy: (factor: number) => void;
  fit: () => void;
}

export function ZoomControls({ zoom, zoomBy, fit }: ZoomControlsProps) {
  return (
    <div className="floating zoom">
      <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)}>
        <Minus className="size-4" />
      </button>
      <span>{Math.round(zoom * 100)}%</span>
      <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.2)}>
        <Plus className="size-4" />
      </button>
      <button type="button" onClick={fit}>
        Fit
      </button>
    </div>
  );
}
