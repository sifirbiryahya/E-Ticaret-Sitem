"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Icon } from "@/components/icons";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

/** Hover yalnızca fare için; dokunmatik/kalem tık ile açar. */
const isMouse = (event: PointerEvent) => event.pointerType === "mouse";

/** Fare çıkışında paneli kapatmadan önceki bekleme (PAGES-SPEC G3). */
const CLOSE_DELAY_MS = 150;

/** Açık alt panelden başka satıra geçişin gecikmesi: fare çapraz giderken araya giren satırlar paneli değiştirmesin. */
const SUB_SWITCH_DELAY_MS = 180;

type MegaMenuProps = {
  items: NavItem[];
  /** `wide` header'da bu indeksten itibaren öğeler sağ gruba geçer (logo ortada). */
  splitAt: number;
  className?: string;
};

type Role = "top" | "item" | "sub";

const rowClass =
  "flex w-full items-center justify-between gap-6 px-4 py-1 text-left text-15 leading-5 font-medium hover:underline";

/**
 * Masaüstü mega menü — "disclosure" deseni: üst öğe = `button[aria-expanded]`,
 * paneller = bağlantı listeleri (her zaman DOM'da, kapalıyken `hidden`).
 * Fare: hover-intent (150 ms gecikmeli kapanış). Klavye: Enter/Space aç · Esc kapat (odak tetikleyiciye döner) ·
 * ↑↓ gezin · → alt panel · ← geri · Tab ile dışarı çıkınca kapanır.
 */
export function MegaMenu({ items, splitAt, className }: MegaMenuProps) {
  const baseId = useId();
  const [openTop, setOpenTop] = useState<number | null>(null);
  const [openSub, setOpenSub] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);

  function clearTimer() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function clearSwitchTimer() {
    if (switchTimer.current) clearTimeout(switchTimer.current);
    switchTimer.current = null;
  }

  useEffect(
    () => () => {
      clearTimer();
      clearSwitchTimer();
    },
    [],
  );

  /** Fare başka bir satıra girdi: açık alt panel varsa geçiş kısa gecikmeyle, yoksa hemen. */
  function hoverRow(top: number, sub: number | null) {
    clearTimer();
    clearSwitchTimer();
    if (openTop !== top || openSub === null || openSub === sub) {
      open(top, sub);
      return;
    }
    switchTimer.current = setTimeout(() => open(top, sub), SUB_SWITCH_DELAY_MS);
  }

  function scheduleClose() {
    clearSwitchTimer();
    clearTimer();
    closeTimer.current = setTimeout(() => {
      setOpenTop(null);
      setOpenSub(null);
    }, CLOSE_DELAY_MS);
  }

  function open(top: number, sub: number | null = null) {
    clearTimer();
    clearSwitchTimer();
    setOpenTop(top);
    setOpenSub(sub);
  }

  function focusAfterRender(
    update: () => void,
    target: () => HTMLElement | null | undefined,
  ) {
    flushSync(update);
    target()?.focus();
  }

  function roleOf(element: EventTarget): Role | null {
    const role = (element as HTMLElement).dataset?.nav as Role | undefined;
    return role ?? null;
  }

  function siblings(element: HTMLElement): HTMLElement[] {
    const list = element.closest("ul");
    if (!list) return [];
    return Array.from(
      list.querySelectorAll<HTMLElement>(":scope > li > [data-nav]"),
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    const role = roleOf(target);
    if (!role) return;
    const topIndex = Number(
      target.closest<HTMLElement>("[data-top]")?.dataset.top,
    );
    const key = event.key;

    if (key === "Escape") {
      if (openTop === null) return;
      event.preventDefault();
      if (role === "sub" && openSub !== null) {
        const parent = navRef.current?.querySelector<HTMLElement>(
          `[data-top="${topIndex}"] [data-sub-trigger="${openSub}"]`,
        );
        focusAfterRender(
          () => setOpenSub(null),
          () => parent,
        );
        return;
      }
      const trigger = navRef.current?.querySelector<HTMLElement>(
        `[data-top="${topIndex}"] > [data-nav="top"]`,
      );
      focusAfterRender(
        () => {
          setOpenTop(null);
          setOpenSub(null);
        },
        () => trigger,
      );
      return;
    }

    if (role === "top") {
      const triggers = Array.from(
        navRef.current?.querySelectorAll<HTMLElement>(
          ":scope > ul > li > [data-nav]",
        ) ?? [],
      );
      const at = triggers.indexOf(target);
      if (key === "ArrowRight" || key === "ArrowLeft") {
        event.preventDefault();
        const next =
          triggers[
            (at + (key === "ArrowRight" ? 1 : -1) + triggers.length) %
              triggers.length
          ];
        next?.focus();
      } else if (key === "ArrowDown" && items[topIndex]?.children) {
        event.preventDefault();
        focusAfterRender(
          () => open(topIndex),
          () =>
            navRef.current?.querySelector<HTMLElement>(
              `[data-top="${topIndex}"] [data-panel] > li > [data-nav]`,
            ),
        );
      }
      return;
    }

    // Panel içi: item (1. seviye) ve sub (2. seviye).
    const list = siblings(target);
    const at = list.indexOf(target);
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const delta = key === "ArrowDown" ? 1 : -1;
      list[(at + delta + list.length) % list.length]?.focus();
    } else if (
      key === "ArrowRight" &&
      role === "item" &&
      target.dataset.subTrigger
    ) {
      event.preventDefault();
      const subIndex = Number(target.dataset.subTrigger);
      focusAfterRender(
        () => open(topIndex, subIndex),
        () =>
          navRef.current?.querySelector<HTMLElement>(
            `[data-top="${topIndex}"] [data-sub="${subIndex}"] > li > [data-nav]`,
          ),
      );
    } else if (key === "ArrowLeft" && role === "sub") {
      event.preventDefault();
      const parent = navRef.current?.querySelector<HTMLElement>(
        `[data-top="${topIndex}"] [data-sub-trigger="${openSub}"]`,
      );
      focusAfterRender(
        () => setOpenSub(null),
        () => parent,
      );
    }
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    // Odak menünün dışına çıktıysa (Tab) kapat.
    if (!event.currentTarget.contains(event.relatedTarget)) {
      clearTimer();
      setOpenTop(null);
      setOpenSub(null);
    }
  }

  return (
    <nav
      ref={navRef}
      aria-label="Ana menü"
      className={cn("h-full", className)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <ul className="-ml-2.5 flex h-full items-center wide:-ml-4">
        {items.map((item, index) => {
          const hasChildren = Boolean(item.children?.length);
          const isOpen = openTop === index;
          const panelId = `${baseId}-panel-${index}`;
          const label = (
            <span
              className={cn(
                "text-left leading-tight",
                item.label.includes(" ") && "lg:max-w-20 wide:max-w-none",
              )}
            >
              {item.label}
            </span>
          );
          const triggerClass =
            "flex items-center gap-1 px-2.5 py-2 text-16 font-semibold wide:px-4 wide:text-17";

          return (
            <li
              key={item.href}
              data-top={index}
              className={cn(
                "relative flex h-full items-center",
                index === splitAt && "wide:ml-auto",
              )}
              onPointerEnter={(event) => {
                if (!isMouse(event)) return;
                if (hasChildren) open(index);
                else scheduleClose();
              }}
              onPointerLeave={(event) => {
                if (isMouse(event)) scheduleClose();
              }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  data-nav="top"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className={triggerClass}
                  onClick={() =>
                    isOpen ? (setOpenTop(null), setOpenSub(null)) : open(index)
                  }
                >
                  {label}
                  <Icon name="chevron-down" className="size-4" />
                </button>
              ) : (
                <Link href={item.href} data-nav="top" className={triggerClass}>
                  {label}
                </Link>
              )}

              {hasChildren ? (
                <ul
                  id={panelId}
                  data-panel
                  hidden={!isOpen}
                  className="absolute top-full left-0 z-(--z-mega) w-max max-w-64 min-w-mega border border-header-line bg-header py-2"
                >
                  {item.children!.map((child, childIndex) => {
                    const childHasSub = Boolean(child.children?.length);
                    return (
                      <li
                        key={child.href}
                        // Alt panel kendi satırının hizasında açılır (relative): fare düz sağa gidince panele varır,
                        // araya başka satırlar girip paneli kapatmaz.
                        className="relative"
                        onPointerEnter={(event) => {
                          if (isMouse(event))
                            hoverRow(index, childHasSub ? childIndex : null);
                        }}
                      >
                        {childHasSub ? (
                          <button
                            type="button"
                            data-nav="item"
                            data-sub-trigger={childIndex}
                            aria-expanded={isOpen && openSub === childIndex}
                            aria-haspopup="true"
                            className={rowClass}
                            onClick={() =>
                              open(
                                index,
                                openSub === childIndex ? null : childIndex,
                              )
                            }
                          >
                            {child.label}
                            <Icon name="chevron-right" className="size-4" />
                          </button>
                        ) : child.soon ? (
                          // Henüz açılmadı: tıklanamaz ama klavyeyle okunur/gezilir (aria-disabled), "Yakında açılacak" etiketi.
                          <button
                            type="button"
                            data-nav="item"
                            aria-disabled="true"
                            className="flex w-full cursor-default flex-col items-start px-4 py-1 text-left text-15 leading-5 font-medium text-fg-muted"
                          >
                            {child.label}
                            <span className="text-13 leading-4 font-normal">Yakında açılacak</span>
                          </button>
                        ) : (
                          <Link
                            href={child.href}
                            data-nav="item"
                            className={rowClass}
                          >
                            {child.label}
                          </Link>
                        )}
                        {childHasSub ? (
                          <ul
                            data-sub={childIndex}
                            onPointerEnter={(event) => {
                              // Fare alt panele ulaştı: bekleyen satır geçişini iptal et.
                              if (isMouse(event)) clearSwitchTimer();
                            }}
                            hidden={!(isOpen && openSub === childIndex)}
                            className="absolute -top-2 left-full -mt-px -ml-px w-max max-w-64 min-w-mega border border-header-line bg-header py-2"
                          >
                            {child.children!.map((leaf) => (
                              <li key={leaf.href}>
                                <Link
                                  href={leaf.href}
                                  data-nav="sub"
                                  className={rowClass}
                                >
                                  {leaf.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
