"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { nextEnabledIndex, type ChipNavKey } from "./chip-nav";
import { SizeChip } from "./size-chip";

export type ChipOption = {
  value: string;
  label: string;
  soldOut?: boolean;
  disabled?: boolean;
};

type ChipGroupProps = {
  options: readonly ChipOption[];
  /** Kontrollü kullanım. */
  value?: string | null;
  /** Kontrolsüz başlangıç değeri (tek mevcut beden için otomatik seçimi çağıran verir). */
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** Form gönderimi için gizli alan adı. */
  name?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
};

const KEY_MAP: Record<string, ChipNavKey> = {
  ArrowRight: "next",
  ArrowDown: "next",
  ArrowLeft: "prev",
  ArrowUp: "prev",
  Home: "first",
  End: "last",
};

/**
 * `radiogroup`: roving tabindex (Tab gruba tek durak) + ← → ↑ ↓ Home End.
 * Tükenmiş/devre dışı çipler atlanır. Ok tuşu odağı taşır ve seçer (radio davranışı).
 */
export function ChipGroup({
  options,
  value,
  defaultValue = null,
  onValueChange,
  name,
  className,
  ...aria
}: ChipGroupProps) {
  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : inner;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const enabled = options.map((o) => !o.soldOut && !o.disabled);
  const selectedIndex = options.findIndex((o) => o.value === selected && !o.soldOut && !o.disabled);
  // Seçili yoksa Tab ilk etkin çipe iner.
  const tabStop = selectedIndex >= 0 ? selectedIndex : enabled.findIndex(Boolean);

  function choose(index: number) {
    const option = options[index];
    if (!option || !enabled[index]) return;
    setInner(option.value);
    onValueChange?.(option.value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const key = KEY_MAP[event.key];
    if (!key) return;
    event.preventDefault();
    const current = refs.current.findIndex((el) => el === document.activeElement);
    const target = nextEnabledIndex(enabled, current, key);
    if (target === current && current >= 0) return;
    refs.current[target]?.focus();
    choose(target);
  }

  return (
    <div
      role="radiogroup"
      onKeyDown={onKeyDown}
      className={cn("flex flex-wrap gap-2", className)}
      {...aria}
    >
      {options.map((option, i) => (
        <SizeChip
          key={option.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          label={option.label}
          soldOut={option.soldOut}
          disabled={option.disabled}
          selected={i === selectedIndex}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => choose(i)}
        />
      ))}
      {name ? <input type="hidden" name={name} value={selectedIndex >= 0 ? (selected ?? "") : ""} /> : null}
    </div>
  );
}
