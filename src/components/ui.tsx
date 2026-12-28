"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { errorMessage } from "@/lib/api";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string, hintId: string | undefined) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children(id, hintId)}
      {hint && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function NumberField({
  label,
  hint,
  value,
  onChange,
  min,
  max,
  optional,
}: {
  label: string;
  hint?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  optional?: boolean;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id, hintId) => (
        <input
          id={id}
          aria-describedby={hintId}
          className="input tabular-nums"
          type="number"
          inputMode="numeric"
          step={1}
          min={min}
          max={max}
          required={!optional}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
      )}
    </Field>
  );
}

export function Check({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 has-disabled:text-muted">
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-brand"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

const TONES = {
  error: "bg-danger-soft text-danger",
  success: "bg-brand-soft text-brand-deep",
  warning: "bg-doubt-soft text-ink",
};

export function Notice({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-control px-4 py-3 text-[0.9375rem] ${TONES[tone]}`}
    >
      {children}
    </div>
  );
}

export function LoadState({
  error,
  retry,
  what,
}: {
  error?: unknown;
  retry?: () => void;
  what: string;
}) {
  if (!error) {
    return (
      <p role="status" className="py-16 text-center text-muted">
        Memuat {what}…
      </p>
    );
  }
  return (
    <div className="py-16 text-center">
      <p role="alert" className="mb-4">
        {errorMessage(error)}
      </p>
      {retry && (
        <button type="button" className="btn btn-plain" onClick={retry}>
          Muat ulang
        </button>
      )}
    </div>
  );
}

export function Dialog({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Memilih file juga memicu "cancel" yang menggelembung ke sini saat dibatalkan.
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-y-auto overscroll-contain rounded-sheet bg-sheet text-ink max-sm:mb-3 ${wide ? "max-w-3xl" : "max-w-md"}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-sheet py-2 pr-2 pl-5">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button type="button" className="btn px-3 text-muted hover:text-ink" onClick={onClose}>
          Tutup
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Confirm({
  title,
  children,
  confirmLabel,
  danger,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-4">
        {children}
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <button type="button" className="btn btn-plain" onClick={onClose}>
            Batal
          </button>
          <button
            type="button"
            className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
