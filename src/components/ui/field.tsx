import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

/* ── Ortak parçalar ─────────────────────────────────────────────── */

function FieldError({ id, children, light = false }: { id: string; children?: ReactNode; light?: boolean }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={cn("mt-1 text-13", light ? "text-co-danger" : "text-danger")}>
      {children}
    </p>
  );
}

type BaseFieldProps = {
  label: string;
  error?: string;
};

/* ── UnderlineInput (giriş/kayıt; koyu yüzey) ────────────────────── */

type UnderlineInputProps = Omit<ComponentPropsWithRef<"input">, "children"> &
  BaseFieldProps & {
    /** Sağ uca yerleşen öğe (parola göz düğmesi vb.). */
    endAdornment?: ReactNode;
  };

/**
 * Etiket üstte (+ kırmızı `*`), altında 1 px `field-line` çizgisi; odakta beyaz.
 * (DESIGN-SYSTEM §4 "Girdi (underline)").
 */
export function UnderlineInput({
  label,
  error,
  required,
  endAdornment,
  className,
  id,
  ...rest
}: UnderlineInputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const errorId = `${inputId}-error`;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="flex gap-1 text-sm font-semibold">
        {required ? (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        ) : null}
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-8 w-full border-0 border-b bg-transparent pr-8 text-15 text-fg placeholder:text-fg-muted",
            error ? "border-danger" : "border-field-line focus:border-fg",
          )}
          {...rest}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-0 flex items-center">{endAdornment}</div>
        ) : null}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

/* ── CheckoutInput (ödeme; açık yüzey, radius-co) ───────────────── */

type CheckoutInputProps = Omit<ComponentPropsWithRef<"input">, "children"> & BaseFieldProps;

/** Beyaz zemin, 1 px açık gri çerçeve, 56 px. Etiket placeholder olarak görünür, ekran okuyucuya `label`. */
export function CheckoutInput({ label, error, className, id, ...rest }: CheckoutInputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const errorId = `${inputId}-error`;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        data-surface="light"
        placeholder={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "h-field-co w-full rounded-co border bg-co-bg px-4 text-sm text-co-primary placeholder:text-co-muted",
          error ? "border-danger" : "border-line focus:border-co-primary",
        )}
        {...rest}
      />
      <FieldError id={errorId} light>{error}</FieldError>
    </div>
  );
}

/* ── Select ──────────────────────────────────────────────────────── */

type SelectProps = Omit<ComponentPropsWithRef<"select">, "children"> &
  BaseFieldProps & {
    options: readonly { value: string; label: string; disabled?: boolean }[];
    /**
     * `checkout`: 56 px, radius-co · `compact`: 40 px (PDP çapraz satış "Çorap Beden") ·
     * `underline`: koyu yüzey, görünür etiket + alt çizgi (hesap adres formu; REF-YOK).
     */
    variant?: "checkout" | "compact" | "underline";
    /** Boş değerli ilk seçenek (ör. "İl"). */
    placeholder?: string;
  };

export function Select({
  label,
  error,
  options,
  variant = "checkout",
  placeholder,
  className,
  id,
  ...rest
}: SelectProps) {
  const auto = useId();
  const selectId = id ?? auto;
  const errorId = `${selectId}-error`;
  const underline = variant === "underline";
  return (
    <div className={className}>
      {underline ? (
        <label htmlFor={selectId} className="flex gap-1 text-sm font-semibold">
          {rest.required ? (
            <span aria-hidden="true" className="text-danger">
              *
            </span>
          ) : null}
          {label}
        </label>
      ) : (
        <label htmlFor={selectId} className="sr-only">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          data-surface={underline ? undefined : "light"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "w-full appearance-none pr-10 text-sm",
            underline
              ? "h-8 border-0 border-b bg-transparent pr-8 text-15 text-fg disabled:opacity-40"
              : cn(
                  "bg-co-bg text-co-primary [&:has(option[value='']:checked)]:text-co-subtle",
                  variant === "checkout" ? "h-field-co rounded-co border px-4" : "h-10 rounded-box border pl-3",
                ),
            error
              ? "border-danger"
              : underline
                ? "border-field-line focus:border-fg"
                : variant === "checkout"
                  ? "border-line"
                  : "border-card-border",
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled={rest.required}>
              {placeholder}
            </option>
          ) : null}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled} className={underline ? "bg-header text-fg" : undefined}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevron-down"
          className={cn(
            "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2",
            underline ? "right-0 text-fg" : "right-3 text-co-muted",
          )}
        />
      </div>
      <FieldError id={errorId} light={!underline}>{error}</FieldError>
    </div>
  );
}

/* ── Checkbox (native; JS gerekmez) ─────────────────────────────── */

type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type" | "children"> & {
  label: ReactNode;
  /** `light`: ödeme (koyu dolgu, radius-box) · `dark`: koyu yüzey (beyaz dolgu, köşe 0). */
  tone?: "light" | "dark";
};

export function Checkbox({ label, tone = "light", className, ...rest }: CheckboxProps) {
  const light = tone === "light";
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-3 text-sm", className)}>
      <span className="relative inline-flex size-5 shrink-0">
        <input
          type="checkbox"
          data-surface={light ? "light" : undefined}
          className={cn(
            "peer size-5 cursor-pointer appearance-none border",
            light
              ? "rounded-box border-co-primary bg-co-bg checked:bg-co-primary"
              : "border-fg bg-transparent checked:bg-fg",
          )}
          {...rest}
        />
        <Icon
          name="check"
          className={cn(
            "pointer-events-none absolute inset-0 m-auto size-3.5 opacity-0 peer-checked:opacity-100",
            light ? "text-fg" : "text-header",
          )}
        />
      </span>
      {label}
    </label>
  );
}

/* ── Switch (native checkbox + role="switch") ───────────────────── */

type SwitchProps = Omit<ComponentPropsWithRef<"input">, "type" | "role" | "children"> & {
  /** Görünmez ama ekran okuyucuya okunan ad (ör. "Çorabı ekle"). */
  label: string;
};

/** Anahtar: kapalı iz `toggle-off`, açık iz koyu. Açık yüzey için tasarlanmıştır (çapraz satış kartı). */
export function Switch({ label, className, ...rest }: SwitchProps) {
  return (
    <label className={cn("relative inline-flex cursor-pointer", className)}>
      <input type="checkbox" role="switch" className="peer sr-only" {...rest} />
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className="h-6 w-11 rounded-pill bg-toggle-off transition-colors peer-checked:bg-drawer-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-drawer-fg peer-disabled:opacity-40"
      />
      <span
        aria-hidden="true"
        className="absolute top-0.5 left-0.5 size-5 rounded-pill bg-co-bg shadow-none transition-transform peer-checked:translate-x-5"
      />
    </label>
  );
}
