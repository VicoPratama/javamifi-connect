import { Minus, Plus, RotateCcw } from "lucide-react";

interface Props { onZoomIn: () => void; onZoomOut: () => void; onReset: () => void; canZoomIn: boolean; canZoomOut: boolean }
const style = "grid size-10 place-items-center text-fg transition-colors hover:bg-surface-2 disabled:text-fg-3 disabled:opacity-50";

export function MapControls({ onZoomIn, onZoomOut, onReset, canZoomIn, canZoomOut }: Props) {
  return (
    <div role="group" aria-label="Map controls" className="absolute bottom-3 left-3 flex divide-x divide-line sm:bottom-auto sm:left-auto sm:right-3 sm:top-3 sm:flex-col sm:divide-x-0 sm:divide-y overflow-hidden rounded-md border bg-surface shadow-card">
      <button type="button" className={style} onClick={onZoomIn} disabled={!canZoomIn} aria-label="Zoom in"><Plus className="size-4.5" /></button>
      <button type="button" className={style} onClick={onZoomOut} disabled={!canZoomOut} aria-label="Zoom out"><Minus className="size-4.5" /></button>
      <button type="button" className={style} onClick={onReset} aria-label="Reset view"><RotateCcw className="size-4" /></button>
    </div>
  );
}
