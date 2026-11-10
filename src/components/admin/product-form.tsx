"use client";

import Image from "next/image";
import { useActionState, useRef, useState, useTransition, type CSSProperties } from "react";
import { saveProductAction } from "@/app/(admin)/yonetim/urunler/actions";
import { FormMessage, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { uploadImage } from "@/components/admin/upload-image";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { ALT_MAX, MAX_FEATURES, MAX_IMAGES, MAX_VARIANTS, type ProductFormInput } from "@/lib/admin/product-schema";
import { initialFormState } from "@/lib/form-state";
import { slugify } from "@/lib/slug";
import type { ProductFormOptions } from "@/server/admin/products";

type ImageRow = ProductFormInput["images"][number];
type VariantRow = ProductFormInput["variants"][number];

const HEX = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_ACCENT = "#842215";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Taslak (vitrinde görünmez)" },
  { value: "ACTIVE", label: "Yayında" },
  { value: "ARCHIVED", label: "Arşiv (vitrinde görünmez)" },
];

function Section({ title, children, description }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="border border-surface-line bg-bg p-4 sm:p-6">
      <h2 className="text-xl font-bold">{title}</h2>
      {description ? <p className="mt-1 mb-4 text-13 text-fg-muted">{description}</p> : <div className="mb-4" />}
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

/** Seçili metni etiketlerle sarar (basit zengin metin; sunucu kayıtta yine temizler). */
function wrapSelection(
  area: HTMLTextAreaElement,
  open: string,
  close: string,
  apply: (value: string) => void,
) {
  const { selectionStart: start, selectionEnd: end, value } = area;
  const selected = value.slice(start, end) || "metin";
  apply(`${value.slice(0, start)}${open}${selected}${close}${value.slice(end)}`);
  requestAnimationFrame(() => {
    area.focus();
    area.setSelectionRange(start + open.length, start + open.length + selected.length);
  });
}

export function ProductForm({
  productId,
  initial,
  options,
  saved,
}: {
  productId: string | null;
  initial: ProductFormInput;
  options: ProductFormOptions;
  saved?: boolean;
}) {
  const [state, action, pending] = useActionState(saveProductAction, initialFormState);
  const [, startTransition] = useTransition();
  const [form, setForm] = useState<ProductFormInput>(initial);
  const [slugTouched, setSlugTouched] = useState(productId !== null);
  const [uploading, setUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const errors = state.errors ?? {};
  const errorCount = Object.keys(errors).length;

  function patch(next: Partial<ProductFormInput>) {
    setForm((current) => ({ ...current, ...next }));
  }
  function patchVariant(index: number, next: Partial<VariantRow>) {
    patch({ variants: form.variants.map((row, i) => (i === index ? { ...row, ...next } : row)) });
  }
  function patchImage(index: number, next: Partial<ImageRow>) {
    patch({ images: form.images.map((row, i) => (i === index ? { ...row, ...next } : row)) });
  }
  function moveImage(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.images.length) return;
    const images = [...form.images];
    [images[index], images[target]] = [images[target], images[index]];
    patch({ images });
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadErrors([]);
    const failures: string[] = [];
    const added: ImageRow[] = [];
    for (const file of Array.from(files)) {
      if (form.images.length + added.length >= MAX_IMAGES) {
        failures.push(`En fazla ${MAX_IMAGES} görsel eklenebilir.`);
        break;
      }
      try {
        const uploaded = await uploadImage(file, "products");
        added.push({ ...uploaded, alt: "" });
      } catch (error) {
        failures.push(`${file.name}: ${error instanceof Error ? error.message : "yüklenemedi"}`);
      }
    }
    setForm((current) => ({ ...current, images: [...current.images, ...added] }));
    setUploadErrors(failures);
    setUploading(false);
  }

  const accent = form.accentHex && HEX.test(form.accentHex) ? form.accentHex : DEFAULT_ACCENT;
  const previewStyle = {
    "--accent": accent,
    // `--accent-dark` :root'ta var() ile türetildiği için inline `--accent` ezilince yeniden hesaplanmaz.
    "--accent-dark": `color-mix(in srgb, ${accent} 57%, black)`,
  } as CSSProperties;

  return (
    // Elle gönderim: `<form action>` sonrası React 19 formu sıfırlar (kontrollü onay kutuları görsel olarak boşalır).
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-6"
      noValidate
    >
      <input type="hidden" name="id" value={productId ?? ""} />
      <input type="hidden" name="payload" value={JSON.stringify(form)} />

      {saved ? <FormMessage ok>Ürün kaydedildi.</FormMessage> : null}
      {errorCount > 0 ? (
        <div role="alert" className="border border-danger px-3 py-2 text-sm text-danger">
          {errors._ ?? `Formda ${errorCount} hata var; işaretli alanları düzeltin.`}
        </div>
      ) : null}

      <Section title="Temel bilgiler">
        <TextField
          label="Ürün adı"
          required
          value={form.name}
          maxLength={120}
          error={errors.name}
          onChange={(event) => {
            const name = event.target.value;
            patch(slugTouched ? { name } : { name, slug: slugify(name) });
          }}
        />
        <TextField
          label="Adres (slug)"
          required
          value={form.slug}
          maxLength={120}
          hint="Ürün adresi: /urun/<slug>. Yayındaki üründe değiştirmek eski bağlantıları bozar."
          error={errors.slug}
          onChange={(event) => {
            setSlugTouched(true);
            patch({ slug: event.target.value });
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Kategori"
            required
            placeholder="Seçin"
            value={form.categoryId}
            error={errors.categoryId}
            options={options.categories.map((c) => ({ value: c.id, label: c.label }))}
            onChange={(event) => patch({ categoryId: event.target.value })}
          />
          <SelectField
            label="Koleksiyon"
            placeholder="Yok"
            value={form.collectionId ?? ""}
            error={errors.collectionId}
            options={options.collections.map((c) => ({ value: c.id, label: c.label }))}
            onChange={(event) => patch({ collectionId: event.target.value })}
          />
        </div>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <SelectField
            label="Durum"
            value={form.status}
            error={errors.status}
            options={STATUS_OPTIONS}
            onChange={(event) => patch({ status: event.target.value as ProductFormInput["status"] })}
          />
          <Checkbox
            tone="dark"
            label="Ana sayfada öne çıkar"
            checked={form.isFeatured}
            onChange={(event) => patch({ isFeatured: event.target.checked })}
            className="min-h-hit"
          />
        </div>
      </Section>

      <Section title="Fiyat" description="TL olarak girin (ör. 1249,90). Kuruşa çevrilerek saklanır.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Satış fiyatı (₺)"
            required
            inputMode="decimal"
            value={form.price}
            error={errors.price}
            onChange={(event) => patch({ price: event.target.value })}
          />
          <TextField
            label="Liste fiyatı (₺)"
            inputMode="decimal"
            value={form.listPrice}
            hint="İndirim varsa üstü çizili eski fiyat. İndirim yoksa boş bırakın."
            error={errors.listPrice}
            onChange={(event) => patch({ listPrice: event.target.value })}
          />
        </div>
      </Section>

      <Section
        title="Renk ve vurgu"
        description="Aynı ürünün renk kardeşleri aynı grup anahtarını paylaşır. Vurgu rengi ürün sayfasındaki butonları boyar."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="Grup anahtarı"
            value={form.groupKey ?? ""}
            error={errors.groupKey}
            onChange={(event) => patch({ groupKey: event.target.value })}
          />
          <TextField
            label="Renk adı"
            value={form.colorName ?? ""}
            error={errors.colorName}
            onChange={(event) => patch({ colorName: event.target.value })}
          />
          <TextField
            label="Renk kodu"
            placeholder="#000000"
            value={form.colorHex ?? ""}
            error={errors.colorHex}
            onChange={(event) => patch({ colorHex: event.target.value })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
          <div>
            <label htmlFor="accent-picker" className="mb-1 block text-sm font-semibold">
              Vurgu rengi
            </label>
            <div className="flex items-center gap-3">
              <input
                id="accent-picker"
                type="color"
                value={accent}
                onChange={(event) => patch({ accentHex: event.target.value })}
                className="size-11 cursor-pointer border border-field-line bg-transparent p-1"
              />
              <input
                aria-label="Vurgu rengi kodu"
                value={form.accentHex ?? ""}
                placeholder={DEFAULT_ACCENT}
                onChange={(event) => patch({ accentHex: event.target.value })}
                aria-invalid={errors.accentHex ? true : undefined}
                className="h-admin-field w-32 border border-field-line bg-surface-2 px-3 text-15 text-fg focus:border-fg aria-[invalid=true]:border-danger"
              />
            </div>
            {errors.accentHex ? (
              <p role="alert" className="mt-1 text-13 text-danger">
                {errors.accentHex}
              </p>
            ) : null}
          </div>
          <div aria-label="Buton önizlemesi" role="group" style={previewStyle} className="grid max-w-xs gap-2">
            <span className="flex h-btn-pdp items-center justify-center bg-accent text-base font-extrabold tracking-btn text-fg uppercase">
              Hemen al
            </span>
            <span className="flex h-btn-pdp items-center justify-center bg-accent-dark text-base font-extrabold tracking-btn text-fg uppercase">
              Sepete ekle
            </span>
          </div>
        </div>
      </Section>

      <Section title="Açıklama" description="İzinli: kalın, italik, liste, başlık, bağlantı. Kaydederken sunucu geri kalanını temizler.">
        <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Biçimlendirme">
          {[
            ["Kalın", "<strong>", "</strong>"],
            ["İtalik", "<em>", "</em>"],
            ["Vurgu", '<span class="accent">', "</span>"],
            ["Uyarı", '<span class="warn">', "</span>"],
            ["Başlık", "<h3>", "</h3>"],
            ["Liste", "<ul><li>", "</li></ul>"],
          ].map(([label, open, close]) => (
            <Button
              key={label}
              variant="admin-outline"
              onClick={() =>
                descriptionRef.current &&
                wrapSelection(descriptionRef.current, open, close, (value) => patch({ descriptionHtml: value }))
              }
            >
              {label}
            </Button>
          ))}
        </div>
        <TextArea
          ref={descriptionRef}
          label="Açıklama (HTML)"
          rows={10}
          value={form.descriptionHtml}
          error={errors.descriptionHtml}
          onChange={(event) => patch({ descriptionHtml: event.target.value })}
        />
        <TextField
          label="Beden notu"
          value={form.sizeNote ?? ""}
          maxLength={300}
          error={errors.sizeNote}
          onChange={(event) => patch({ sizeNote: event.target.value })}
        />
      </Section>

      <Section title="Özellikler" description={`"Kumaş: %100 pamuk" biçiminde maddeler (en fazla ${MAX_FEATURES}).`}>
        {form.features.map((feature, index) => (
          <div key={index} className="flex items-start gap-2">
            <TextField
              className="min-w-0 flex-1"
              label={`Madde ${index + 1}`}
              value={feature}
              maxLength={200}
              error={errors[`features.${index}`]}
              onChange={(event) =>
                patch({ features: form.features.map((f, i) => (i === index ? event.target.value : f)) })
              }
            />
            <Button
              variant="admin-outline"
              className="mt-7"
              aria-label={`Madde ${index + 1} sil`}
              onClick={() => patch({ features: form.features.filter((_, i) => i !== index) })}
            >
              Sil
            </Button>
          </div>
        ))}
        {errors.features ? (
          <p role="alert" className="text-13 text-danger">
            {errors.features}
          </p>
        ) : null}
        <div>
          <Button
            variant="admin-outline"
            disabled={form.features.length >= MAX_FEATURES}
            onClick={() => patch({ features: [...form.features, ""] })}
          >
            Madde ekle
          </Button>
        </div>
      </Section>

      <Section title="Bedenler ve stok" description="Her satır bir beden. SKU tüm mağazada benzersiz olmalı.">
        {errors.variants ? (
          <p role="alert" className="text-sm text-danger">
            {errors.variants}
          </p>
        ) : null}
        {form.variants.map((variant, index) => (
          <div key={variant.id ?? `new-${index}`} className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[1fr_1.5fr_1fr_auto]">
            <TextField
              label="Beden"
              value={variant.sizeLabel}
              maxLength={20}
              error={errors[`variants.${index}.sizeLabel`]}
              onChange={(event) => patchVariant(index, { sizeLabel: event.target.value })}
            />
            <TextField
              label="SKU"
              value={variant.sku}
              maxLength={40}
              error={errors[`variants.${index}.sku`]}
              onChange={(event) => patchVariant(index, { sku: event.target.value })}
            />
            <TextField
              label="Stok"
              type="number"
              min={0}
              inputMode="numeric"
              value={Number.isNaN(variant.stock) ? "" : variant.stock}
              error={errors[`variants.${index}.stock`]}
              onChange={(event) =>
                patchVariant(index, { stock: event.target.value === "" ? Number.NaN : Number(event.target.value) })
              }
            />
            <Button
              variant="admin-outline"
              className="mt-7"
              disabled={form.variants.length <= 1}
              aria-label={`${variant.sizeLabel || "Yeni"} bedenini sil`}
              onClick={() => patch({ variants: form.variants.filter((_, i) => i !== index) })}
            >
              Sil
            </Button>
          </div>
        ))}
        <div>
          <Button
            variant="admin-outline"
            disabled={form.variants.length >= MAX_VARIANTS}
            onClick={() => patch({ variants: [...form.variants, { sizeLabel: "", sku: "", stock: 0 }] })}
          >
            Beden ekle
          </Button>
        </div>
      </Section>

      <Section
        title="Çapraz satış"
        description="Bu ürünle birlikte indirimli önerilecek ürün (ürün sayfasındaki kutu). Yalnız yayındaki ürünler seçilebilir."
      >
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <SelectField
            label="Ürün"
            placeholder="Yok"
            value={form.upsellProductId ?? ""}
            error={errors.upsellProductId}
            options={options.upsellCandidates.map((c) => ({ value: c.id, label: c.label }))}
            onChange={(event) => patch({ upsellProductId: event.target.value })}
          />
          <TextField
            label="İndirim (%)"
            type="number"
            min={1}
            max={90}
            inputMode="numeric"
            value={form.upsellDiscountPct ?? ""}
            error={errors.upsellDiscountPct}
            onChange={(event) =>
              patch({ upsellDiscountPct: event.target.value === "" ? null : Number(event.target.value) })
            }
          />
        </div>
      </Section>

      <Section
        title="Görseller"
        description={`JPEG, PNG, WebP veya AVIF · en fazla 5 MB · en fazla ${MAX_IMAGES} görsel. İlk görsel kapak olur. Her görsel için alt metin zorunlu.`}
      >
        {errors.images ? (
          <p role="alert" className="text-sm text-danger">
            {errors.images}
          </p>
        ) : null}
        {form.images.map((image, index) => (
          <div key={`${image.url}-${index}`} className="grid gap-3 border border-surface-line p-3 sm:grid-cols-[6rem_1fr_auto]">
            <Image
              src={image.url}
              alt={image.alt || "Önizleme"}
              width={96}
              height={Math.max(1, Math.round((96 * image.height) / image.width))}
              unoptimized
              className="h-auto w-24 border border-surface-line object-contain"
            />
            <TextField
              label={`Alt metin ${index === 0 ? "(kapak)" : index + 1}`}
              required
              value={image.alt}
              maxLength={ALT_MAX}
              hint="Görseli görmeyen biri için kısa açıklama."
              error={errors[`images.${index}.alt`] ?? errors[`images.${index}.url`]}
              onChange={(event) => patchImage(index, { alt: event.target.value })}
            />
            <div className="flex gap-2 sm:flex-col">
              <Button variant="admin-outline" disabled={index === 0} onClick={() => moveImage(index, -1)} aria-label={`Görsel ${index + 1} yukarı taşı`}>
                ↑
              </Button>
              <Button variant="admin-outline" disabled={index === form.images.length - 1} onClick={() => moveImage(index, 1)} aria-label={`Görsel ${index + 1} aşağı taşı`}>
                ↓
              </Button>
              <Button variant="admin-outline" onClick={() => patch({ images: form.images.filter((_, i) => i !== index) })} aria-label={`Görsel ${index + 1} sil`}>
                Sil
              </Button>
            </div>
          </div>
        ))}
        <div>
          <label htmlFor="image-files" className="mb-1 block text-sm font-semibold">
            Görsel yükle
          </label>
          <input
            id="image-files"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading || form.images.length >= MAX_IMAGES}
            onChange={(event) => {
              void onFiles(event.target.files);
              event.target.value = "";
            }}
            className="block w-full max-w-md text-sm file:mr-3 file:h-10 file:border file:border-surface-line file:bg-surface-2 file:px-4 file:text-sm file:font-semibold file:text-fg"
          />
          <p role="status" className="mt-1 text-13 text-fg-muted">
            {uploading ? "Yükleniyor…" : ""}
          </p>
          {uploadErrors.length > 0 ? (
            <ul role="alert" className="mt-1 grid gap-1 text-13 text-danger">
              {uploadErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </Section>

      <div className="sticky bottom-0 z-(--z-header) -mx-4 flex flex-wrap items-center gap-4 border-t border-header-line bg-bg px-4 py-3 lg:-mx-8 lg:px-8">
        <Button type="submit" variant="admin" loading={pending} disabled={uploading}>
          {productId ? "Değişiklikleri kaydet" : "Ürünü oluştur"}
        </Button>
        {errorCount > 0 ? (
          <p className="text-sm text-danger" aria-live="polite">
            {errors._ ?? `${errorCount} hata`}
          </p>
        ) : null}
      </div>
    </form>
  );
}
