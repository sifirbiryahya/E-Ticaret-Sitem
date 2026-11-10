import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * Yönetim form alanları (REF-YOK, türetildi): koyu yüzey, görünür etiket, 1 px çerçeve,
 * 44 px dokunma yüksekliği. `ui/field.tsx` ailesinden ayrı: onlar referans sayfalarına özgü.
 */

const control =
  "w-full border bg-surface-2 px-3 text-15 text-fg placeholder:text-fg-muted disabled:opacity-40 aria-[invalid=true]:border-danger";
const controlBorder = "border-field-line focus:border-fg";

function Wrap({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 flex gap-1 text-sm font-semibold">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-13 text-fg-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-13 text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: string) {
  const ids = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

type Common = { label: string; hint?: ReactNode; error?: string };

export function TextField({
  label,
  hint,
  error,
  className,
  id,
  ...rest
}: Common & Omit<ComponentPropsWithRef<"input">, "children">) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <Wrap id={inputId} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        className={cn(control, controlBorder, "h-admin-field")}
        {...rest}
      />
    </Wrap>
  );
}

export function TextArea({
  label,
  hint,
  error,
  className,
  id,
  rows = 5,
  ...rest
}: Common & Omit<ComponentPropsWithRef<"textarea">, "children">) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <Wrap id={inputId} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <textarea
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        className={cn(control, controlBorder, "py-2 leading-normal")}
        {...rest}
      />
    </Wrap>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  placeholder,
  className,
  id,
  ...rest
}: Common &
  Omit<ComponentPropsWithRef<"select">, "children"> & {
    options: readonly { value: string; label: string; disabled?: boolean }[];
    placeholder?: string;
  }) {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <Wrap id={selectId} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, hint, error)}
          className={cn(control, controlBorder, "h-admin-field appearance-none pr-10")}
          {...rest}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled} className="bg-header text-fg">
              {option.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevron-down"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-muted"
        />
      </div>
    </Wrap>
  );
}

/** Form düzeyi sonuç mesajı (başarı / genel hata). */
export function FormMessage({ ok, children }: { ok?: boolean; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={cn("border px-3 py-2 text-sm", ok ? "border-surface-line text-fg" : "border-danger text-danger")}
    >
      {children}
    </p>
  );
}
