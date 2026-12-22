import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({ title, onClose, children, width = 380 }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal(); // native focus trap, Escape and inert background
    dialog.querySelector<HTMLElement>("input, select")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{ width }}
      className="m-auto mt-[12vh] max-w-[calc(100vw-24px)] rounded-xl border border-line bg-panel p-0 text-ink"
    >
      <div className="flex items-center justify-between pt-5 pr-4 pl-6">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="btn btn-ghost w-8 px-0 text-dim">
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
