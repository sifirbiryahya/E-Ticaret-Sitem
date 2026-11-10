"use client";

import { useActionState, useState, useTransition } from "react";
import { transitionOrderAction } from "@/app/(admin)/yonetim/siparisler/actions";
import { FormMessage, TextArea, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";

export type TransitionOption = { value: string; label: string; hint?: string };

/** Sipariş durumu geçişi: izin verilen sonraki durumlar radyo, gereken alanlar seçime göre görünür. */
export function OrderTransitionForm({ number, options }: { number: string; options: TransitionOption[] }) {
  const [state, action, pending] = useActionState(transitionOrderAction, initialFormState);
  const [, startTransition] = useTransition();
  const [to, setTo] = useState(state.values?.to ?? options[0]?.value ?? "");
  const errors = state.errors ?? {};
  const selected = options.find((option) => option.value === to);

  if (options.length === 0) {
    return <p className="text-sm text-fg-muted">Bu sipariş için yapılabilecek bir işlem yok.</p>;
  }

  return (
    // Elle gönderim: React 19 `<form action>` sonrası formu SIFIRLAR; kontrollü radyo düğmeleri boşalıp `to` kaybolurdu.
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-4"
      noValidate
    >
      <input type="hidden" name="number" value={number} />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Yeni durum</legend>
        {options.map((option) => (
          <label key={option.value} className="flex min-h-hit cursor-pointer items-center gap-3 text-15">
            <input
              type="radio"
              name="to"
              value={option.value}
              checked={to === option.value}
              onChange={() => setTo(option.value)}
              className="size-4 accent-fg"
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      {selected?.hint ? <p className="border border-surface-line px-3 py-2 text-13 text-fg-muted">{selected.hint}</p> : null}

      {to === "SHIPPED" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Kargo firması"
            name="carrier"
            required
            defaultValue={state.values?.carrier}
            error={errors.carrier}
            autoComplete="off"
          />
          <TextField
            label="Takip numarası"
            name="tracking"
            required
            defaultValue={state.values?.tracking}
            error={errors.tracking}
            autoComplete="off"
          />
        </div>
      ) : null}

      {to === "CANCELLED" || to === "REFUNDED" ? (
        <TextArea
          label="Gerekçe notu"
          name="note"
          required
          rows={3}
          maxLength={500}
          defaultValue={state.values?.note}
          error={errors.note}
        />
      ) : null}

      <FormMessage ok={state.ok}>{state.ok ? state.message : errors._}</FormMessage>
      <div>
        <Button type="submit" variant="admin" loading={pending}>
          Durumu güncelle
        </Button>
      </div>
    </form>
  );
}
