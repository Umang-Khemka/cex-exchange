import type { KeyboardEvent, PointerEvent } from "react";

/** Drag, or focus and use the arrow keys. Double-click restores the default size. */
export function ResizeHandle({ axis, value, min, max, initial, label, onChange }: {
  axis: "x" | "y";
  value: number;
  min: number;
  max: number;
  initial: number;
  label: string;
  onChange: (value: number) => void;
}) {
  const clamp = (v: number) => Math.round(Math.max(min, Math.min(max, v)));

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    const handle = e.currentTarget;
    const from = axis === "x" ? e.clientX : e.clientY;
    handle.setPointerCapture(e.pointerId);
    // Both panels sit after their handle, so dragging back makes them larger.
    const move = (ev: globalThis.PointerEvent) =>
      onChange(clamp(value + from - (axis === "x" ? ev.clientX : ev.clientY)));
    handle.addEventListener("pointermove", move);
    handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
  };

  const nudge = (e: KeyboardEvent) => {
    const step = { ArrowLeft: 16, ArrowUp: 16, ArrowRight: -16, ArrowDown: -16 }[e.key];
    if (!step) return;
    e.preventDefault();
    onChange(clamp(value + step));
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      onPointerDown={startDrag}
      onDoubleClick={() => onChange(initial)}
      onKeyDown={nudge}
      className={`shrink-0 touch-none rounded-sm transition-colors hover:bg-accent active:bg-accent max-lg:hidden ${
        axis === "x" ? "mx-px w-1 cursor-col-resize" : "my-px h-1 cursor-row-resize"
      }`}
    />
  );
}
