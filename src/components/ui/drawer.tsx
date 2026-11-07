"use client";

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { IconButton } from "./icon-button";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  /** Üst başlık ("Sepetim ( 1 )"); `aria-labelledby` için kullanılır. */
  title: ReactNode;
  /** Kaydırılabilir gövde. */
  children: ReactNode;
  /** Altta sabit alan (ödeme çubuğu, toplam). */
  footer?: ReactNode;
  className?: string;
};

/**
 * Sağdan kayan çekmece (DESIGN-SYSTEM §4/§6): native `<dialog>` + `showModal()`.
 * Tarayıcı odak tuzağını, Esc ile kapatmayı ve odağın tetikleyiciye dönüşünü sağlar;
 * burada ayrıca body scroll kilidi ve örtüye tıklayınca kapatma eklenir.
 * Açık yüzeydir (`data-surface="light"` → koyu odak halkası).
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Body scroll kilidi: yalnızca açıkken; kapanışta/ayrılmada önceki değer geri gelir.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Bileşen açıkken sökülürse dialog kapanır (üst katmanda takılı kalmaz).
  useEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    // İçerik sarmalayıcı tüm alanı kapladığından, doğrudan dialog'a gelen tık örtüdür.
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-surface="light"
      onClose={onClose}
      onClick={onBackdropClick}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-full border-0 bg-drawer-bg p-0 text-drawer-fg sm:max-w-drawer",
        "backdrop:animate-fade-in backdrop:bg-scrim open:animate-drawer-in",
        className,
      )}
    >
      <div className="flex h-full flex-col">
        <header className="mx-4 flex items-center justify-between border-b border-drawer-line pt-4 pb-1">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <IconButton aria-label="Kapat" onClick={onClose}>
            <Icon name="close" className="size-5" />
          </IconButton>
        </header>
        <div className="flex-1 overflow-y-auto px-4">{children}</div>
        {footer ? <footer className="shrink-0">{footer}</footer> : null}
      </div>
    </dialog>
  );
}
