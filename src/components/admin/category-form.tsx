"use client";

import { useActionState } from "react";
import { saveCategoryAction } from "@/app/(admin)/yonetim/kategoriler/actions";
import { FormMessage, SelectField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";

export type CategoryFormValues = {
  name: string;
  slug: string;
  parentId: string;
  layout: "SIDEBAR" | "WIDE";
  imageAspect: "SQUARE" | "PORTRAIT";
  sortOrder: string;
};

export function CategoryForm({
  categoryId,
  initial,
  parentOptions,
}: {
  categoryId: string | null;
  initial: CategoryFormValues;
  parentOptions: { value: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(saveCategoryAction, initialFormState);
  const errors = state.errors ?? {};
  const v = (key: keyof CategoryFormValues, fallback: string) => state.values?.[key] ?? fallback;
  const formKey = state.values ? JSON.stringify(state.values) : "initial";

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-4">
      <input type="hidden" name="id" value={categoryId ?? ""} />
      <div key={formKey} className="grid gap-4">
        <TextField label="Kategori adı" name="name" required defaultValue={v("name", initial.name)} maxLength={80} error={errors.name} />
        <TextField
          label="Adres (slug)"
          name="slug"
          required
          defaultValue={v("slug", initial.slug)}
          maxLength={80}
          hint="/kategori/<slug>. Değiştirmek eski bağlantıları bozar."
          error={errors.slug}
        />
        <SelectField
          label="Üst kategori"
          name="parentId"
          placeholder="Yok (ana kategori)"
          defaultValue={v("parentId", initial.parentId)}
          options={parentOptions}
          error={errors.parentId}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Liste düzeni"
            name="layout"
            defaultValue={v("layout", initial.layout)}
            options={[
              { value: "SIDEBAR", label: "Yan filtre (sidebar)" },
              { value: "WIDE", label: "Geniş ızgara" },
            ]}
            error={errors.layout}
          />
          <SelectField
            label="Ürün görseli oranı"
            name="imageAspect"
            defaultValue={v("imageAspect", initial.imageAspect)}
            options={[
              { value: "SQUARE", label: "Kare (poster, sığdır)" },
              { value: "PORTRAIT", label: "Dikey 2:3 (kapla)" },
            ]}
            error={errors.imageAspect}
          />
        </div>
        <TextField
          label="Sıra"
          name="sortOrder"
          type="number"
          min={0}
          inputMode="numeric"
          defaultValue={v("sortOrder", initial.sortOrder)}
          hint="Küçük sayı önce listelenir."
          error={errors.sortOrder}
        />
      </div>
      <FormMessage>{errors._}</FormMessage>
      <div>
        <Button type="submit" variant="admin" loading={pending}>
          {categoryId ? "Kaydet" : "Kategoriyi oluştur"}
        </Button>
      </div>
    </form>
  );
}
