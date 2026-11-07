import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  CartBagIcon,
  GoogleGIcon,
  Icon,
  InstagramIcon,
  MaestroIcon,
  MastercardIcon,
  VisaIcon,
  iconMap,
  type IconName,
} from "@/components/icons";
import { Accordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { Container } from "@/components/ui/container";
import { Checkbox, CheckoutInput, Select, Switch, UnderlineInput } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Marquee } from "@/components/ui/marquee";
import { PasswordInput } from "@/components/ui/password-input";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Loading, Spinner } from "@/components/ui/spinner";
import { Tabs } from "@/components/ui/tabs";
import { tl } from "@/lib/money";
import { cn } from "@/lib/utils";
import { DrawerDemo } from "./styleguide-demos";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

/* ── Sayfa iskeleti ─────────────────────────────────────────────── */

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-surface-line pt-8">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {note ? <p className="mt-1 text-13 text-fg-muted">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Aynı içerik iki yüzeyde: koyu (site teması) ve açık (çekmece / ödeme / kart). */
function Surface({ tone, children }: { tone: "dark" | "light"; children: ReactNode }) {
  return (
    <div
      data-surface={tone === "light" ? "light" : undefined}
      className={cn(
        "min-w-0 border p-4",
        tone === "dark"
          ? "border-surface-line bg-bg text-fg"
          : "border-drawer-line bg-drawer-bg text-drawer-fg",
      )}
    >
      <p
        className={cn(
          "mb-3 text-11 tracking-btn uppercase",
          tone === "dark" ? "text-fg-muted" : "text-co-muted",
        )}
      >
        {tone === "dark" ? "Koyu yüzey" : "Açık yüzey"}
      </p>
      {children}
    </div>
  );
}

/** `darkOnly`: koyu temaya özgü bileşenler (beyaz rozet, beyaz overlay buton…) açık yüzeyde anlamsız. */
function BothSurfaces({ children, darkOnly = false }: { children: ReactNode; darkOnly?: boolean }) {
  return (
    <div className={cn("grid gap-4", !darkOnly && "lg:grid-cols-2")}>
      <Surface tone="dark">{children}</Surface>
      {darkOnly ? null : <Surface tone="light">{children}</Surface>}
    </div>
  );
}

const buttonSamples = [
  ["accent", "Hemen al"],
  ["accent-dark", "Sepete ekle"],
  ["drawer", "Ödeme adımına git"],
  ["overlay", "Sepete ekle"],
  ["checkout", "Kargo ile devam et"],
] as const;

type ButtonSampleVariant = (typeof buttonSamples)[number][0];

/** Her varyant için normal · disabled · loading. */
function ButtonMatrix({ only }: { only?: readonly ButtonSampleVariant[] }) {
  return (
    <>
      {buttonSamples
        .filter(([variant]) => !only || only.includes(variant))
        .map(([variant, label]) => (
          <Row key={variant} label={variant}>
            <div className="grid w-full max-w-xs gap-2">
              <Button variant={variant}>{label}</Button>
              <Button variant={variant} disabled>
                {label}
              </Button>
              <Button variant={variant} loading>
                {label}
              </Button>
            </div>
          </Row>
        ))}
    </>
  );
}

function Row({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="mb-4 last:mb-0">
      {label ? <p className="mb-2 text-11 opacity-70">{label}</p> : null}
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

function CtaText() {
  return (
    <Row label="cta-text">
      <Button variant="cta-text">Alışverişi tamamla</Button>
      <Button variant="cta-text" disabled>
        Alışverişi tamamla
      </Button>
    </Row>
  );
}

/** Google butonu koyu temadaki (giriş sayfası) bileşendir. */
function OutlinePill() {
  return (
    <>
      <Row label="outline-pill">
        <Button variant="outline-pill" leading={<GoogleGIcon />}>
          Google ile giriş yap
        </Button>
        <Button variant="outline-pill" leading={<GoogleGIcon />} disabled>
          Google ile giriş yap
        </Button>
        <ButtonLink variant="outline-pill" href="/styleguide">
          Bağlantı olarak
        </ButtonLink>
      </Row>
    </>
  );
}

/* ── Veri ───────────────────────────────────────────────────────── */

const darkSwatches = [
  ["bg", "bg-bg"],
  ["header", "bg-header"],
  ["fg", "bg-fg"],
  ["fg-muted", "bg-fg-muted"],
  ["line", "bg-line"],
  ["line-strong", "bg-line-strong"],
  ["field-line", "bg-field-line"],
  ["star", "bg-star"],
  ["danger", "bg-danger"],
  ["header-line", "bg-header-line"],
  ["surface-2", "bg-surface-2"],
  ["surface-line", "bg-surface-line"],
  ["pill", "bg-pill"],
  ["dot-off", "bg-dot-off"],
  ["review-text", "bg-review-text"],
  ["btn-dark", "bg-btn-dark"],
  ["tile-btn", "bg-tile-btn"],
  ["soldout-wash", "bg-soldout-wash"],
] as const;

const lightSwatches = [
  ["drawer-bg", "bg-drawer-bg"],
  ["drawer-fg", "bg-drawer-fg"],
  ["drawer-bar", "bg-drawer-bar"],
  ["drawer-line", "bg-drawer-line"],
  ["drawer-icon", "bg-drawer-icon"],
  ["card", "bg-card"],
  ["card-border", "bg-card-border"],
  ["chip-soldout", "bg-chip-soldout"],
  ["toggle-off", "bg-toggle-off"],
  ["co-panel", "bg-co-panel"],
  ["co-primary", "bg-co-primary"],
  ["co-muted", "bg-co-muted"],
  ["accent", "bg-accent"],
  ["accent-dark", "bg-accent-dark"],
] as const;

const sizeOptions = [
  { value: "xs", label: "XS" },
  { value: "s", label: "S" },
  { value: "m", label: "M" },
  { value: "l", label: "L", soldOut: true },
  { value: "xl", label: "XL" },
  { value: "4xl", label: "4XL" },
  { value: "5xl", label: "5XL", soldOut: true },
] as const;

const marqueeItems = ["Ücretsiz kargo", "1500 TL üzeri", "Özel koleksiyon"];

/* ── Sayfa ──────────────────────────────────────────────────────── */

export default function StyleguidePage() {
  // Yalnızca geliştirmede erişilebilir; production'da 404.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="min-h-screen pb-24">
      <Container className="flex flex-col gap-10 py-10">
        <header>
          <h1 className="text-32 font-medium">Styleguide</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Faz 2 bileşen vitrini · yalnızca development · referans: wf-10-tokens-components
          </p>
        </header>

        <Section title="1 · Renkler" note="Hepsi @theme token'ı; bileşenlerde ham hex yok.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {darkSwatches.map(([name, cls]) => (
              <div key={name} className="min-w-0">
                <div className={cn("h-12 border border-surface-line", cls)} />
                <p className="mt-1 truncate text-11 text-fg-muted">{name}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {lightSwatches.map(([name, cls]) => (
              <div key={name} className="min-w-0">
                <div className={cn("h-12 border border-surface-line", cls)} />
                <p className="mt-1 truncate text-11 text-fg-muted">{name}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="2 · Tipografi" note="Poppins · latin + latin-ext: ş ğ İ ı Ş Ğ">
          <div className="flex flex-col gap-3">
            <p className="text-32 font-medium">Giyim — 32 / 500</p>
            <p className="text-28 font-extrabold uppercase">Takı — 28 / 800</p>
            <p className="text-2xl font-bold">Sepetim ( 1 ) — 24 / 700</p>
            <p className="text-xl font-bold">Savaşçıların Tercihi — 20 / 700</p>
            <p className="text-15">Ürün adı Oversize Tshirt — 15 / 400</p>
            <p className="text-17 font-bold">₺ 1,249.00 — 17 / 700</p>
            <p className="text-sm font-bold tracking-btn uppercase">Sepete ekle — 14 / 700</p>
            <p className="text-lg font-semibold">Koleksiyonlar — 18 / 600</p>
            <p className="text-sm">Kargo ve iade — 14 / 400</p>
            <p className="text-xs">©2026 Tüm Hakları Saklıdır — 12 / 400</p>
          </div>
        </Section>

        <Section title="3 · Butonlar" note="Durumlar: normal · disabled · loading. Her varyant kendi yüzeyinde: overlay + outline-pill koyuda, drawer + checkout açıkta.">
          <div className="grid gap-4 lg:grid-cols-2">
            <Surface tone="dark">
              <ButtonMatrix only={["accent", "accent-dark", "overlay"]} />
              <CtaText />
              <OutlinePill />
            </Surface>
            <Surface tone="light">
              <ButtonMatrix only={["accent", "accent-dark", "drawer", "checkout"]} />
              <CtaText />
            </Surface>
          </div>
          <div
            style={
              {
                "--accent": "#46afa1",
                "--accent-dark": "color-mix(in srgb, var(--accent) 57%, black)",
              } as React.CSSProperties
            }
            className="grid max-w-sm gap-2 border border-surface-line p-4"
          >
            <p className="text-11 text-fg-muted">Ürün vurgusu: inline --accent ezilmesi (Kheshig)</p>
            <Button variant="accent-dark">Sepete ekle</Button>
            <Button variant="accent">Hemen al</Button>
          </div>
        </Section>

        <Section title="4 · Rozetler" note="Koyu temaya özgü (beyaz/siyah kutular).">
          <BothSurfaces darkOnly>
            <Row>
              <Badge variant="discount">%25</Badge>
              <Badge variant="discount-pdp">%25</Badge>
              <Badge variant="discount-danger">%10</Badge>
              <Badge variant="soldout">Tükendi</Badge>
              <Badge variant="accent">%30</Badge>
              <Badge variant="discount">{null}</Badge>
              <span className="text-11 opacity-70">← boş içerik: rozet çizilmez</span>
            </Row>
          </BothSurfaces>
        </Section>

        <Section
          title="5 · Beden çipi + ChipGroup"
          note="Tab gruba tek durak · ← → ↑ ↓ Home End · tükenmişler atlanır."
        >
          <BothSurfaces>
            <Row label="Seçili yok (Spartan)">
              <ChipGroup aria-label="Beden (örnek 1)" options={sizeOptions} />
            </Row>
            <Row label="Seçili: M">
              <ChipGroup aria-label="Beden (örnek 2)" options={sizeOptions} defaultValue="m" />
            </Row>
            <Row label="Tek mevcut beden otomatik seçili (Kheshig)">
              <ChipGroup
                aria-label="Beden (örnek 3)"
                defaultValue="xs"
                options={[
                  { value: "xs", label: "XS" },
                  { value: "s", label: "S", soldOut: true },
                  { value: "m", label: "M", soldOut: true },
                ]}
              />
            </Row>
            <Row label="Devre dışı">
              <ChipGroup
                aria-label="Beden (örnek 4)"
                options={[
                  { value: "s", label: "S", disabled: true },
                  { value: "m", label: "M", disabled: true },
                ]}
              />
            </Row>
          </BothSurfaces>
        </Section>

        <Section title="6 · Rating + Price" note="Koyu temaya özgü (beyaz rozet, açık metin).">
          <BothSurfaces darkOnly>
            <Row label="Rating: sarı (liste/ana sayfa) · beyaz (PDP yorumlar) · kesirli">
              <Rating value={4.9} count={128} />
              <Rating value={5} count={121} tone="review" size="lg" parenthesized={false} />
              <Rating value={3.5} size="md" />
            </Row>
            <Row label="Price: list · card · pdp · indirimsiz">
              <Price minor={tl(1249)} compareAtMinor={tl(1665)} size="list" />
              <Price minor={tl(1249)} compareAtMinor={tl(1665)} size="card" />
              <Price minor={tl(1249)} compareAtMinor={tl(1665)} size="pdp" />
              <Price minor={tl(1249)} />
            </Row>
          </BothSurfaces>
        </Section>

        <Section title="7 · Alanlar" note="Underline: koyu yüzey · Checkout/Select/Checkbox/Switch: açık yüzey (radius-co).">
          <div className="grid gap-4 lg:grid-cols-2">
            <Surface tone="dark">
              <div className="flex max-w-sm flex-col gap-6">
                <UnderlineInput label="Email" type="email" required placeholder="ornek@mail.com" />
                <PasswordInput label="Şifre" required defaultValue="gizli-sifre" />
                <UnderlineInput label="Email" required error="Geçerli bir e-posta gir." defaultValue="yanlis" />
                <Checkbox tone="dark" label="Beni hatırla" />
                <Checkbox tone="dark" label="İşaretli" defaultChecked />
              </div>
            </Surface>
            <Surface tone="light">
              <div className="flex max-w-sm flex-col gap-4">
                <CheckoutInput label="Ad" />
                <CheckoutInput label="Posta Kodu" error="Posta kodu 5 haneli olmalı." defaultValue="12" />
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="İl"
                    placeholder="İl"
                    options={[
                      { value: "ist", label: "İstanbul" },
                      { value: "ank", label: "Ankara" },
                    ]}
                  />
                  <Select label="İlçe" placeholder="İlçe" options={[]} disabled />
                </div>
                <Select
                  label="Çorap Beden"
                  variant="compact"
                  defaultValue="40-46"
                  options={[
                    { value: "36-39", label: "36-39" },
                    { value: "40-46", label: "40-46" },
                  ]}
                />
                <Checkbox label="Bir sonraki işlem için bu adresi kaydet" defaultChecked />
                <Checkbox label="İşaretsiz" />
                <div className="flex items-center gap-4">
                  <Switch label="Kapalı anahtar" />
                  <Switch label="Açık anahtar" defaultChecked />
                  <Switch label="Devre dışı anahtar" disabled />
                </div>
              </div>
            </Surface>
          </div>
        </Section>

        <Section title="8 · Accordion + Tabs">
          <Surface tone="dark">
            <div className="grid gap-8 lg:grid-cols-2">
              <Accordion
                defaultOpen={["a"]}
                items={[
                  { id: "a", title: "Ürün Açıklaması", content: <p>Açık başlangıç. Enter/Space ile aç-kapa.</p> },
                  { id: "b", title: "Kargo ve İade", content: <p>Kapalı başlangıç; içerik inert.</p> },
                  { id: "c", title: "Beden Tablosu", content: <p>Üçüncü öğe.</p> },
                ]}
              />
              <Tabs
                aria-label="Üyelik"
                tabs={[
                  {
                    id: "login",
                    label: "Üye Girişi",
                    panel: (
                      <div className="flex max-w-sm flex-col gap-6">
                        <UnderlineInput label="Email" type="email" required />
                        <PasswordInput label="Şifre" required />
                        <Button variant="outline-pill" leading={<GoogleGIcon />}>
                          Google ile giriş yap
                        </Button>
                      </div>
                    ),
                  },
                  { id: "signup", label: "Üye Ol", panel: <p>Üye ol formu burada olacak.</p> },
                ]}
              />
            </div>
          </Surface>
        </Section>

        <Section title="9 · Drawer" note="Native <dialog>: odak tuzağı, Esc, örtüye tık, body scroll kilidi.">
          <Surface tone="dark">
            <DrawerDemo />
          </Surface>
        </Section>

        <Section title="10 · Marquee" note="Hover'da durur · prefers-reduced-motion'da animasyon yok.">
          <Marquee items={marqueeItems} />
        </Section>

        <Section title="11 · Spinner · Skeleton · IconButton">
          <BothSurfaces>
            <Row label="Spinner / Yükleniyor">
              <Spinner />
              <Loading />
            </Row>
            <Row label="Skeleton">
              <Skeleton className="h-16 w-24" tone="dark" />
              <Skeleton className="h-16 w-24" tone="light" />
            </Row>
            <Row label="IconButton: plain · gallery · hero · round">
              <IconButton aria-label="Ara">
                <Icon name="search" />
              </IconButton>
              <IconButton variant="gallery" aria-label="Önceki">
                <Icon name="chevron-left" className="size-5" />
              </IconButton>
              <IconButton variant="hero" aria-label="Önceki slayt">
                <Icon name="chevron-left" className="size-5" />
              </IconButton>
              <IconButton variant="round" aria-label="Sonraki yorum">
                <Icon name="chevron-right" className="size-5" />
              </IconButton>
            </Row>
          </BothSurfaces>
        </Section>

        <Section title="12 · İkonlar" note="lucide eşlemesi + özel SVG (src/components/icons.tsx).">
          <BothSurfaces>
            <div className="grid grid-cols-4 gap-4 sm:grid-cols-6">
              {(Object.keys(iconMap) as IconName[]).map((name) => (
                <div key={name} className="flex min-w-0 flex-col items-center gap-1">
                  <Icon name={name} />
                  <span className="truncate text-11 opacity-70">{name}</span>
                </div>
              ))}
            </div>
            <Row label="Özel: sepet çantası (rozetli) · Instagram · Google G">
              <CartBagIcon count={2} className="mr-3" />
              <InstagramIcon />
              <GoogleGIcon className="size-6" />
            </Row>
            <Row label="Ödeme işaretleri (tek renkli)">
              <VisaIcon title="Visa" />
              <MaestroIcon title="Maestro" />
              <MastercardIcon title="Mastercard" />
            </Row>
          </BothSurfaces>
        </Section>
      </Container>
    </main>
  );
}
