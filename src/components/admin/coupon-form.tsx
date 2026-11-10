"use client";

import { useActionState } from "react";
import { saveCouponAction } from "@/app/(admin)/yonetim/kuponlar/actions";
import { FormMessage, SelectField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";

export type CouponFormValues = {
  code: string;
  type: "PERCENT" | "FIXED";
  value: string;
  minSubtotal: string;
  usageLimit: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

export function CouponForm({
  couponId,
  initial,
  usedCount,
}: {
  couponId: string | null;
  initial: CouponFormValues;
  usedCount?: number;
}) {
  const [state, action, pending] = useActionState(saveCouponAction, initialFormState);
  const errors = state.errors ?? {};
  const v = (key: keyof CouponFormValues, fallback: string) => state.values?.[key] ?? fallback;
  const type = v("type", initial.type);
  // Başarısız kayıttan sonra alanlar gönderilen değerlerle yeniden kurulsun.
  const formKey = state.values ? JSON.stringify(state.values) : "initial";

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-4">
      <input type="hidden" name="id" value={couponId ?? ""} />
      <div key={formKey} className="grid gap-4">
        <TextField
          label="Kupon kodu"
          name="code"
          required
          defaultValue={v("code", initial.code)}
          maxLength={32}
          autoCapitalize="characters"
          hint="Müşteri bu kodu girer; büyük harfe çevrilir."
          error={errors.code}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="İndirim türü"
            name="type"
            defaultValue={type}
            options={[
              { value: "PERCENT", label: "Yüzde (%)" },
              { value: "FIXED", label: "Sabit tutar (₺)" },
            ]}
            error={errors.type}
          />
          <TextField
            label="Değer (% ya da ₺)"
            hint="Yüzde türünde 1–100; sabit tutarda TL (ör. 100)."
            name="value"
            required
            inputMode="decimal"
            defaultValue={v("value", initial.value)}
            error={errors.value}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Asgari sepet tutarı (₺)"
            name="minSubtotal"
            inputMode="decimal"
            defaultValue={v("minSubtotal", initial.minSubtotal)}
            hint="Boş = sınır yok."
            error={errors.minSubtotal}
          />
          <TextField
            label="Toplam kullanım limiti"
            name="usageLimit"
            inputMode="numeric"
            defaultValue={v("usageLimit", initial.usageLimit)}
            hint={usedCount ? `Şimdiye kadar ${usedCount} kez kullanıldı. Boş = sınırsız.` : "Boş = sınırsız."}
            error={errors.usageLimit}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Başlangıç (Türkiye saati)"
            name="startsAt"
            type="datetime-local"
            defaultValue={v("startsAt", initial.startsAt)}
            error={errors.startsAt}
          />
          <TextField
            label="Bitiş (Türkiye saati)"
            name="endsAt"
            type="datetime-local"
            defaultValue={v("endsAt", initial.endsAt)}
            error={errors.endsAt}
          />
        </div>
        <Checkbox
          tone="dark"
          name="isActive"
          label="Aktif"
          defaultChecked={state.values ? state.values.isActive === "on" : initial.isActive}
          className="min-h-hit"
        />
      </div>
      <FormMessage>{errors._}</FormMessage>
      <div>
        <Button type="submit" variant="admin" loading={pending}>
          {couponId ? "Kaydet" : "Kuponu oluştur"}
        </Button>
      </div>
    </form>
  );
}
