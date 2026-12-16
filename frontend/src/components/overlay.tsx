import { CircleCheck, CircleX, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/** Bottom sheet / dialog on the native <dialog>: focus trapping and Escape come with it. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="sheet-dialog"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      {open && (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-5">
            <h2>{title}</h2>
            <button type="button" aria-label="Tutup" className="btn-quiet !min-h-11 !w-11 !p-0" onClick={onClose}>
              <X aria-hidden="true" size={22} />
            </button>
          </div>
          <div className="safe-bottom overflow-y-auto px-5 pt-4">{children}</div>
        </>
      )}
    </dialog>
  );
}

export function Confirm({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-muted">{message}</p>
      <div className="mt-5 grid gap-2 pb-3">
        <button
          type="button"
          className={danger ? "btn-danger" : "btn-primary"}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
        <button type="button" className="btn-secondary" onClick={onClose}>
          Batal
        </button>
      </div>
    </Sheet>
  );
}

type Toast = { id: number; message: string; ok: boolean };
const ToastContext = createContext<(message: string, ok?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((message: string, ok = true) => setToast({ id: Date.now(), message, ok }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
        {toast && (
          <p
            key={toast.id}
            className="flex animate-rise items-center gap-2 rounded-control bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg"
          >
            {toast.ok ? (
              <CircleCheck aria-hidden="true" size={18} className="shrink-0 text-[#7ee2ac]" />
            ) : (
              <CircleX aria-hidden="true" size={18} className="shrink-0 text-[#ffb3b0]" />
            )}
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** Copy to clipboard and say what actually happened. */
export function useCopy() {
  const toast = useToast();
  return useCallback(
    async (text: string, success: string) => {
      try {
        await navigator.clipboard.writeText(text);
        toast(success);
      } catch {
        toast("Gagal menyalin. Salin teksnya secara manual.", false);
      }
    },
    [toast],
  );
}
