import { Container } from "@/components/ui/container";

type StatusMessageProps = {
  /** Büyük, dekoratif kod ("404", "500"); ekran okuyucudan gizlenir — anlamı başlık taşır. */
  code: string;
  title: string;
  description: string;
  /** Eylem düğmeleri / bağlantıları. */
  children?: React.ReactNode;
};

/**
 * 404 / hata ekranı gövdesi (REF-YOK, türetildi): koyu zemin, ortalı tek sütun,
 * `--container-legal` okuma genişliği, başlık 28/800 (TAKI sayfa başlığı ölçüsü),
 * eylemler `inverse` (birincil) + `cta-text` (ikincil) buton varyantlarıyla.
 */
export function StatusMessage({ code, title, description, children }: StatusMessageProps) {
  return (
    <Container className="flex min-h-[60vh] items-center justify-center py-20">
      <div className="mx-auto flex max-w-(--container-legal) flex-col items-center text-center">
        <p aria-hidden="true" className="text-fg-muted text-32 font-extrabold tracking-btn">
          {code}
        </p>
        <h1 className="mt-3 text-28 font-extrabold uppercase">{title}</h1>
        <p className="mt-4 text-15 text-fg-muted">{description}</p>
        {children ? (
          <div className="mt-8 flex w-full max-w-(--container-drawer) flex-col items-center gap-4">
            {children}
          </div>
        ) : null}
      </div>
    </Container>
  );
}
