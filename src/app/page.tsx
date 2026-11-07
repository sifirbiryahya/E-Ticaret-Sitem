// Geçici Faz 1 sayfası: kurulum doğrulaması. Faz 5'te ana sayfa ile değiştirilir.
const swatches = [
  { name: "bg", className: "bg-bg border border-fg" },
  { name: "header", className: "bg-header border border-fg" },
  { name: "fg", className: "bg-fg" },
  { name: "fg-muted", className: "bg-fg-muted" },
  { name: "star", className: "bg-star" },
  { name: "danger", className: "bg-danger" },
  { name: "surface-2", className: "bg-surface-2 border border-surface-line" },
  { name: "pill", className: "bg-pill" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-dark", className: "bg-accent-dark" },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-[1483px] flex-col gap-8 px-4 py-16">
      <h1 className="text-[32px] font-medium">Kurulum tamam</h1>
      <p className="text-fg-muted">
        Poppins · ş ğ İ ı Ş Ğ ı İ · çöğüşİ · ₺ 1,249.00
      </p>
      <ul className="flex flex-wrap gap-4">
        {swatches.map(({ name, className }) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <span className={`block size-16 ${className}`} aria-hidden="true" />
            <span className="text-xs text-fg-muted">{name}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
