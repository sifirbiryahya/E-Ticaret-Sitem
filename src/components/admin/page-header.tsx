import type { ReactNode } from "react";

/** Yönetim sayfa başlığı (REF-YOK, türetildi): `h1` + sağda eylemler. Her sayfada tek `h1`. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 pb-6">
      <div className="min-w-0">
        <h1 className="text-28 font-extrabold">{title}</h1>
        {description ? <p className="mt-1 text-15 text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}
