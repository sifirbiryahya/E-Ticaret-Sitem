"use client";

import { useActionState } from "react";
import { saveCollectionAction } from "@/app/(admin)/yonetim/koleksiyonlar/actions";
import { FormMessage, SelectField, TextField } from "@/components/admin/fields";
import { SingleImageField } from "@/components/admin/single-image-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";

export type CollectionFormValues = {
  name: string;
  slug: string;
  accentHex: string;
  parentId: string;
  sortOrder: string;
  isActive: boolean;
  tileImage: string;
  wordmark: string;
};

export function CollectionForm({
  collectionId,
  initial,
  parentOptions,
}: {
  collectionId: string | null;
  initial: CollectionFormValues;
  parentOptions: { value: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(saveCollectionAction, initialFormState);
  const errors = state.errors ?? {};
  const v = (key: keyof CollectionFormValues, fallback: string) => state.values?.[key] ?? fallback;
  const formKey = state.values ? JSON.stringify(state.values) : "initial";

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-4">
      <input type="hidden" name="id" value={collectionId ?? ""} />
      <div key={formKey} className="grid gap-4">
        <TextField label="Koleksiyon adı" name="name" required defaultValue={v("name", initial.name)} maxLength={80} error={errors.name} />
        <TextField
          label="Adres (slug)"
          name="slug"
          required
          defaultValue={v("slug", initial.slug)}
          maxLength={80}
          hint="/koleksiyon/<slug>. Değiştirmek eski bağlantıları bozar."
          error={errors.slug}
        />
        <SelectField
          label="Üst koleksiyon"
          name="parentId"
          placeholder="Yok (ana koleksiyon)"
          defaultValue={v("parentId", initial.parentId)}
          options={parentOptions}
          error={errors.parentId}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Vurgu rengi"
            name="accentHex"
            required
            placeholder="#842215"
            defaultValue={v("accentHex", initial.accentHex)}
            hint="#RRGGBB. Ürün sayfası butonları için varsayılan."
            error={errors.accentHex}
          />
          <TextField
            label="Sıra"
            name="sortOrder"
            type="number"
            min={0}
            inputMode="numeric"
            defaultValue={v("sortOrder", initial.sortOrder)}
            error={errors.sortOrder}
          />
        </div>
        <SingleImageField
          name="tileImage"
          label="Karo görseli"
          required
          initialUrl={v("tileImage", initial.tileImage)}
          error={errors.tileImage}
          hint="Ana sayfadaki koleksiyon karosunun arka planı."
        />
        <SingleImageField
          name="wordmark"
          label="İsim görseli (wordmark)"
          initialUrl={v("wordmark", initial.wordmark)}
          error={errors.wordmark}
          hint="İsteğe bağlı: karonun ortasındaki yazı görseli."
        />
        <Checkbox
          tone="dark"
          name="isActive"
          label="Aktif (vitrinde göster)"
          defaultChecked={state.values ? state.values.isActive === "on" : initial.isActive}
          className="min-h-hit"
        />
      </div>
      <FormMessage>{errors._}</FormMessage>
      <div>
        <Button type="submit" variant="admin" loading={pending}>
          {collectionId ? "Kaydet" : "Koleksiyonu oluştur"}
        </Button>
      </div>
    </form>
  );
}
