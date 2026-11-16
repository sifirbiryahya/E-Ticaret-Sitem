"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

/**
 * Mobil menü (REF-YOK, türetildi: wf-11a M4): hamburger → soldan %82 genişlikte modal çekmece,
 * akordeon alt menüler (tek seferde biri açık), altta giriş + arama. `<dialog>` odak tuzağı/Esc sağlar.
 */
export function MobileMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const baseId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Masaüstü genişliğine geçilirse (döndürme/yeniden boyutlandırma) menü kapanır.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = () => query.matches && setOpen(false);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function close() {
    setOpen(false);
  }

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close();
  }

  return (
    <>
      <IconButton
        aria-label="Menüyü aç"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="lg:hidden"
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" />
      </IconButton>

      <dialog
        ref={dialogRef}
        aria-label="Menü"
        onClose={close}
        onClick={onBackdropClick}
        className={cn(
          "fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-menu max-w-none border-0 bg-header p-0 text-fg",
          "backdrop:animate-fade-in backdrop:bg-scrim open:animate-menu-in",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-header-mobile shrink-0 items-center justify-between border-b border-header-line px-4">
            <Logo className="h-8" />
            <IconButton aria-label="Menüyü kapat" onClick={close}>
              <Icon name="close" />
            </IconButton>
          </div>

          <nav
            aria-label="Mobil menü"
            className="flex-1 [scrollbar-width:thin] overflow-y-auto px-4 [color-scheme:dark]"
          >
            <ul>
              {items.map((item, index) => {
                const hasChildren = Boolean(item.children?.length);
                const isOpen = expanded === index;
                const panelId = `${baseId}-${index}`;
                return (
                  <li key={item.href} className="border-b border-header-line">
                    {hasChildren ? (
                      <>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setExpanded(isOpen ? null : index)}
                          className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-lg font-bold"
                        >
                          {item.label}
                          <Icon
                            name="chevron-down"
                            className={cn(
                              "size-5 transition-transform duration-250",
                              isOpen && "rotate-180",
                            )}
                          />
                        </button>
                        <div
                          id={panelId}
                          inert={!isOpen}
                          className={cn(
                            "grid transition-[grid-template-rows] duration-250 ease-out",
                            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                          )}
                        >
                          <ul className="overflow-hidden pl-5">
                            {item.children!.map((child) => (
                              <li key={child.href}>
                                {child.soon ? (
                                  <p className="py-2 text-base text-fg-muted">
                                    {child.label}
                                    <span className="block text-13 leading-4">Yakında açılacak</span>
                                  </p>
                                ) : (
                                  <Link
                                    href={child.href}
                                    onClick={close}
                                    className="block py-2 text-base text-fg"
                                  >
                                    {child.label}
                                  </Link>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={close}
                        className="block py-3.5 text-lg font-bold"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 flex-col gap-1 px-4 pt-4 pb-8">
            <Link
              href="/giris"
              onClick={close}
              className="flex min-h-hit items-center gap-3 text-base font-semibold"
            >
              <Icon name="user" className="size-5" />
              Giriş Yap / Üye Ol
            </Link>
            <button
              type="button"
              className="flex min-h-hit items-center gap-3 text-base font-semibold"
            >
              <Icon name="search" className="size-5" />
              Ara
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
