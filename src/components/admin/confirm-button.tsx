"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Geri alınması zor işlemler için onay penceresi (native `<dialog>` modal: odak tuzağı + Esc yerleşik).
 * `children` = gizli girdiler (`<input type="hidden" …>`); `action` = sunucu action'ı (`formData`).
 */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  action,
  tone = "danger",
  children,
}: {
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  tone?: "danger" | "default";
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <Button variant="admin-outline" onClick={() => ref.current?.showModal()}>
        {label}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        data-surface="dark"
        className="m-auto w-[min(92vw,26rem)] border border-surface-line bg-bg p-6 text-fg backdrop:bg-scrim"
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close();
        }}
      >
        <form action={action} onSubmit={() => ref.current?.close()}>
          {children}
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <div className="mt-2 text-15 text-fg-muted">{description}</div>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="admin-ghost" onClick={() => ref.current?.close()}>
              Vazgeç
            </Button>
            <Button type="submit" variant={tone === "danger" ? "admin-danger" : "admin"}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
