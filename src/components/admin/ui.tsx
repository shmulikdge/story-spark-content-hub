import { X, Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

export function AdminHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-forest-800">{title}</h1>
        {subtitle && <p className="text-sm text-forest-500 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn-primary text-sm">
      <Plus className="w-4 h-4" />
      {label}
    </button>
  );
}

export function RowActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={onEdit}
        aria-label="עריכה"
        className="p-2 rounded-lg text-forest-600 hover:bg-forest-50 transition-colors"
      >
        <Pencil className="w-4 h-4" />
      </button>
      <button
        onClick={onDelete}
        aria-label="מחיקה"
        className="p-2 rounded-lg text-error-600 hover:bg-error-50 transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export function AdminCard({ children }: { children: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-cream-200 shadow-sm overflow-hidden">
      {children}
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="p-10 text-center text-sm text-forest-400">{text}</div>;
}

export function LoadingState() {
  return (
    <div className="p-10 flex items-center justify-center text-forest-500">
      <Loader2 className="w-5 h-5 animate-spin" />
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-forest-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-forest-400 mt-1">{hint}</span>}
    </label>
  );
}

export function AdminModal({
  title,
  onClose,
  onSubmit,
  saving,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  saving?: boolean;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-forest-950/50 p-4 backdrop-blur-sm">
      <div
        dir="rtl"
        className={`my-8 w-full ${wide ? "max-w-4xl" : "max-w-2xl"} rounded-3xl bg-white shadow-2xl animate-scale-in`}
      >
        <div className="flex items-center justify-between border-b border-cream-200 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-forest-800">{title}</h2>
          <button
            onClick={onClose}
            aria-label="סגירה"
            className="p-2 rounded-lg text-forest-500 hover:bg-cream-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="px-6 py-5 space-y-4">{children}</div>
          <div className="flex justify-start gap-2 border-t border-cream-200 px-6 py-4">
            <button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-60">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              שמירה
            </button>
            <button type="button" onClick={onClose} className="btn-outline text-sm">
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  text,
  onCancel,
  onConfirm,
  confirmLabel = "מחיקה",
}: {
  text: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/50 p-4 backdrop-blur-sm">
      <div dir="rtl" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl animate-scale-in">
        <p className="text-forest-800 font-semibold">{text}</p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-error-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-error-700"
          >
            {confirmLabel}
          </button>
          <button onClick={onCancel} className="btn-outline text-sm">
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const published = status === "published";
  return (
    <span
      className={`tag-pill ${published ? "bg-success-100 text-success-700" : "bg-warning-100 text-warning-700"}`}
    >
      {published ? "מפורסם" : "טיוטה"}
    </span>
  );
}
