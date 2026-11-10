import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

export type StepStatus = "upcoming" | "active" | "done";

type StepSectionProps = {
  index: 1 | 2 | 3;
  title: string;
  status: StepStatus;
  /** `done` iken başlığın altında görünen özet satırları. */
  summary?: ReactNode;
  /** `done` iken "Düzenle" düğmesi. */
  onEdit?: () => void;
  children?: ReactNode;
};

/**
 * Adım göstergesi + içerik (wf-09: `1 Adres → 2 Kargo → 3 Ödeme`). Aktif: koyu daire + koyu başlık;
 * tamamlanan: ✓ daire + özet + "Düzenle"; gelecek: soluk daire/başlık, içerik yok. `aria-current="step"`.
 */
export function StepSection({ index, title, status, summary, onEdit, children }: StepSectionProps) {
  const id = `adim-${index}`;
  return (
    <section
      aria-labelledby={id}
      aria-current={status === "active" ? "step" : undefined}
      className={cn("border-b border-line py-6 first:pt-0", status === "active" && "pb-8")}
    >
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-pill text-15 font-semibold",
            status === "upcoming" ? "bg-line text-co-bg" : "bg-co-primary text-fg",
          )}
        >
          {status === "done" ? <Icon name="check" className="size-4" /> : index}
        </span>
        <h2
          id={id}
          tabIndex={-1}
          className={cn("flex-1 text-xl font-medium", status === "upcoming" && "text-co-subtle")}
        >
          {title}
          {status === "done" ? <span className="sr-only"> (tamamlandı)</span> : null}
        </h2>
        {status === "done" && onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Düzenle: ${title}`}
            className="min-h-hit px-1 text-15 font-medium underline underline-offset-4"
          >
            Düzenle
          </button>
        ) : null}
      </div>
      {status === "done" && summary ? <div className="mt-2 pl-12 text-15 text-co-subtle">{summary}</div> : null}
      {status === "active" ? <div className="mt-6 sm:pl-12">{children}</div> : null}
    </section>
  );
}
