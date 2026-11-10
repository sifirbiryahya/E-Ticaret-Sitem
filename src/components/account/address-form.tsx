"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveAddressAction } from "@/app/(shop)/hesabim/actions";
import { FormMessage, submitClass } from "@/components/auth/auth-shell";
import { Checkbox, Select, UnderlineInput } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { districtsOf, isValidLocation, isValidProvince, provinceNames } from "@/lib/locations";
import type { AddressDto } from "@/server/addresses";

/** Adres ekle / düzenle (REF-YOK, türetildi). Alanlar sunucu hatasında geri doldurulur. */
export function AddressForm({ address }: { address?: AddressDto }) {
  const [state, action, pending] = useActionState(saveAddressAction, initialFormState);
  const v = (key: string, fallback: string | null | undefined) => state.values?.[key] ?? fallback ?? "";
  const e = state.errors ?? {};
  const defaultChecked = state.values ? state.values.isDefault === "on" : (address?.isDefault ?? false);

  // İl/ilçe yerleşik listeden seçilir. Eski serbest metin kayıt listede yoksa alan boş gelir ve yeniden seçtirilir.
  const savedCity = v("city", address?.city);
  const savedDistrict = v("district", address?.district);
  const [city, setCity] = useState(isValidProvince(savedCity) ? savedCity : "");
  const [district, setDistrict] = useState(isValidLocation(savedCity, savedDistrict) ? savedDistrict : "");
  const needsReselect = Boolean(savedCity || savedDistrict) && !isValidLocation(savedCity, savedDistrict);
  const provinceOptions = provinceNames().map((name) => ({ value: name, label: name }));
  const districtOptions = districtsOf(city).map((name) => ({ value: name, label: name }));

  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-3">
      {address ? <input type="hidden" name="id" value={address.id} /> : null}
      <UnderlineInput
        label="Adres Başlığı"
        name="title"
        placeholder="Ev, İş…"
        defaultValue={v("title", address?.title)}
        required
        error={e.title}
      />
      <div className="grid grid-cols-2 gap-4">
        <UnderlineInput
          label="Ad"
          name="firstName"
          autoComplete="given-name"
          defaultValue={v("firstName", address?.firstName)}
          required
          error={e.firstName}
        />
        <UnderlineInput
          label="Soyad"
          name="lastName"
          autoComplete="family-name"
          defaultValue={v("lastName", address?.lastName)}
          required
          error={e.lastName}
        />
      </div>
      <UnderlineInput
        label="Adres"
        name="line1"
        autoComplete="address-line1"
        defaultValue={v("line1", address?.line1)}
        required
        error={e.line1}
      />
      <UnderlineInput
        label="Apartman, daire"
        name="line2"
        autoComplete="address-line2"
        defaultValue={v("line2", address?.line2)}
        error={e.line2}
      />
      <div className="grid grid-cols-2 gap-4">
        <Select
          variant="underline"
          label="İl"
          name="city"
          autoComplete="address-level1"
          required
          placeholder="İl seçin"
          options={provinceOptions}
          value={city}
          onChange={(event) => {
            setCity(event.target.value);
            setDistrict("");
          }}
          error={e.city}
        />
        <Select
          variant="underline"
          label="İlçe"
          name="district"
          autoComplete="address-level2"
          required
          placeholder={city ? "İlçe seçin" : "Önce il seçin"}
          options={districtOptions}
          disabled={!city}
          value={district}
          onChange={(event) => setDistrict(event.target.value)}
          error={e.district}
        />
      </div>
      {needsReselect ? (
        <p role="status" className="text-13 text-fg-muted">
          Kayıtlı il/ilçe bilgisi güncel listeyle eşleşmiyor; lütfen yeniden seçin.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-4">
        <UnderlineInput
          label="Posta Kodu"
          name="postalCode"
          inputMode="numeric"
          autoComplete="postal-code"
          defaultValue={v("postalCode", address?.postalCode)}
          required
          error={e.postalCode}
        />
        <UnderlineInput
          label="Telefon"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="05xx xxx xx xx"
          defaultValue={v("phone", address?.phone)}
          required
          error={e.phone}
        />
      </div>
      <Checkbox
        tone="dark"
        name="isDefault"
        defaultChecked={defaultChecked}
        label="Varsayılan adres olarak ayarla"
        className="mt-2"
      />
      {e._ ? <FormMessage tone="error">{e._}</FormMessage> : null}
      <div className="mt-6 flex items-center gap-8">
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${submitClass} w-auto`}>
          Kaydet
        </button>
        <Link href="/hesabim/adreslerim" className="inline-flex min-h-hit items-center text-15">
          Vazgeç
        </Link>
      </div>
    </form>
  );
}
