"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { TurkeyFlagIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckoutInput, Select } from "@/components/ui/field";
import {
  addressFieldFor,
  createAddressFormSchema,
  nationalPhoneDigits,
  nationalPhoneFromStored,
  type AddressFormInput,
  type AddressFormOutput,
  type AddressStepResult,
} from "@/lib/checkout-form";
import { districtsOf, isValidLocation, provinceNames } from "@/lib/locations";
import { cn } from "@/lib/utils";
import type { AddressDto } from "@/server/addresses";
import { RadioCard } from "./radio-card";

type AddressStepProps = {
  /** Giriş yapmış kullanıcı (e-posta oturumdan alınır); misafirde `null`. */
  user: { email: string } | null;
  savedAddresses: readonly AddressDto[];
  /** Adım yeniden açılırken önceki değerler. */
  initial: AddressStepResult | null;
  /** Sunucu doğrulaması (`address.city` → mesaj); alan hatası olarak gösterilir. */
  serverErrors: Record<string, string> | null;
  onComplete: (result: AddressStepResult) => void;
};

const NEW_ADDRESS = "new";

const provinceOptions = provinceNames().map((name) => ({ value: name, label: name }));

function toResult(address: AddressDto): AddressStepResult {
  return {
    address: {
      firstName: address.firstName,
      lastName: address.lastName,
      line1: address.line1,
      line2: address.line2 ?? "",
      postalCode: address.postalCode,
      city: address.city,
      district: address.district,
      phone: nationalPhoneFromStored(address.phone),
    },
    email: null,
    saveAddress: false,
    addressTitle: "",
  };
}

/**
 * Adım 1 — Adres (PAGES-SPEC K2, ref 11). `react-hook-form` + zod (aynı şemanın istemci sürümü; sunucu yine doğrular).
 * Girişsizde e-posta en üstte; girişli kullanıcıda kayıtlı adresler radyo kartı + "Yeni Adres".
 * Kart içi: Ad/Soyad · Adres · Apartman/Posta Kodu · İl▾/İlçe▾ · Telefon (+90) · adres kaydet · Adres Başlığı.
 */
export function AddressStep({ user, savedAddresses, initial, serverErrors, onComplete }: AddressStepProps) {
  const usable = useMemo(
    () => savedAddresses.filter((address) => isValidLocation(address.city, address.district)),
    [savedAddresses],
  );
  const [choice, setChoice] = useState<string>(initial ? NEW_ADDRESS : (usable[0]?.id ?? NEW_ADDRESS));
  const schema = useMemo(() => createAddressFormSchema({ requireEmail: !user }), [user]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormInput, unknown, AddressFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: initial?.address.firstName ?? "",
      lastName: initial?.address.lastName ?? "",
      line1: initial?.address.line1 ?? "",
      line2: initial?.address.line2 ?? "",
      postalCode: initial?.address.postalCode ?? "",
      city: initial?.address.city ?? "",
      district: initial?.address.district ?? "",
      phone: initial?.address.phone ?? "",
      email: initial?.email ?? "",
      saveAddress: initial ? initial.saveAddress : true,
      addressTitle: initial?.addressTitle ?? "",
    },
  });

  const city = useWatch({ control, name: "city" });
  const saveAddress = useWatch({ control, name: "saveAddress" });
  const districtOptions = useMemo(() => districtsOf(city).map((name) => ({ value: name, label: name })), [city]);

  // Sunucu alan hataları (INVALID_INPUT): adres alanına eşle, ilkine odaklan.
  useEffect(() => {
    if (!serverErrors) return;
    let first: keyof AddressFormInput | null = null;
    for (const [path, message] of Object.entries(serverErrors)) {
      const field = addressFieldFor(path);
      if (!field) continue;
      setError(field, { type: "server", message });
      first ??= field;
    }
    if (first) {
      const target = first;
      setChoice(NEW_ADDRESS);
      window.setTimeout(() => setFocus(target), 0);
    }
  }, [serverErrors, setError, setFocus]);

  const submitNew = handleSubmit((values) => {
    onComplete({
      address: {
        firstName: values.firstName,
        lastName: values.lastName,
        line1: values.line1,
        line2: values.line2 ?? "",
        postalCode: values.postalCode,
        city: values.city,
        district: values.district,
        phone: nationalPhoneFromStored(values.phone),
      },
      email: user ? null : values.email,
      saveAddress: user ? values.saveAddress : false,
      addressTitle: user && values.saveAddress ? values.addressTitle : "",
    });
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const saved = usable.find((address) => address.id === choice);
    if (saved) {
      event.preventDefault();
      onComplete(toResult(saved));
      return;
    }
    void submitNew(event);
  }

  const err = (name: keyof AddressFormInput) => errors[name]?.message as string | undefined;
  const stale = savedAddresses.length - usable.length;

  // E-posta, formda ilk görünen alandır: `register` sırası = odak/hata sırası (RHF ilk hatalı alana odaklanır).
  const emailRegistration = user ? null : register("email");

  const newAddressFields = (
    <div className="grid grid-cols-2 gap-4">
      <CheckoutInput label="Ad" autoComplete="given-name" error={err("firstName")} {...register("firstName")} />
      <CheckoutInput label="Soyad" autoComplete="family-name" error={err("lastName")} {...register("lastName")} />
      <CheckoutInput
        label="Adres"
        autoComplete="address-line1"
        className="col-span-2"
        error={err("line1")}
        {...register("line1")}
      />
      <CheckoutInput
        label="Apartman, daire"
        autoComplete="address-line2"
        error={err("line2")}
        {...register("line2")}
      />
      <CheckoutInput
        label="Posta Kodu"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        error={err("postalCode")}
        {...register("postalCode")}
      />
      <Select
        label="İl"
        placeholder="İl"
        required
        options={provinceOptions}
        error={err("city")}
        {...register("city", { onChange: () => setValue("district", "", { shouldValidate: false }) })}
      />
      <Select
        label="İlçe"
        placeholder="İlçe"
        required
        disabled={!city}
        options={districtOptions}
        error={err("district")}
        {...register("district")}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <div className="col-span-2">
            <div
              className={cn(
                "flex h-field-co flex-col justify-center rounded-co border bg-co-bg px-4",
                errors.phone ? "border-danger" : "border-line focus-within:border-co-primary",
              )}
            >
              <label htmlFor="co-phone" className="block text-11 leading-none text-co-subtle">
                Telefon
              </label>
              <div className="mt-1 flex h-7 items-center gap-3">
                <TurkeyFlagIcon title="Türkiye" />
                <span className="text-15">+90</span>
                <input
                  id="co-phone"
                  ref={field.ref}
                  name={field.name}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="5xx xxx xx xx"
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? "co-phone-error" : undefined}
                  value={field.value ?? ""}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(nationalPhoneDigits(event.target.value))}
                  className="h-full min-w-0 flex-1 bg-transparent text-15 text-co-primary placeholder:text-13 placeholder:text-co-muted"
                />
              </div>
            </div>
            {errors.phone ? (
              <p id="co-phone-error" role="alert" className="mt-1 text-13 text-co-danger">
                {errors.phone.message}
              </p>
            ) : null}
          </div>
        )}
      />
      {user ? (
        <>
          <Checkbox
            label="Bir sonraki işlem için bu adresi kaydet"
            className="col-span-2 mt-5 text-15 text-co-subtle"
            {...register("saveAddress")}
          />
          {saveAddress ? (
            <CheckoutInput
              label="Adres Başlığı"
              className="col-span-2"
              error={err("addressTitle")}
              {...register("addressTitle")}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {!user ? (
        <div>
          <CheckoutInput
            label="E-posta"
            type="email"
            autoComplete="email"
            inputMode="email"
            error={err("email")}
            {...emailRegistration}
          />
          <p className="mt-2 text-13 text-co-subtle">
            Sipariş onayı bu adrese gönderilir. Hesabınız var mı?{" "}
            <Link href="/giris?next=%2Fodeme" className="font-medium text-co-primary underline underline-offset-2">
              Giriş yapın
            </Link>
          </p>
        </div>
      ) : null}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-light">Teslimat Adresi</legend>
        {usable.map((address) => (
          <RadioCard
            key={address.id}
            name="adres-secimi"
            value={address.id}
            checked={choice === address.id}
            onChange={() => setChoice(address.id)}
            selected={choice === address.id}
            title={
              <>
                <span className="font-semibold">{address.title}</span>
                <span className="mt-0.5 block text-13 text-co-subtle">
                  {address.firstName} {address.lastName} · {address.line1}
                  {address.line2 ? `, ${address.line2}` : ""} · {address.district} / {address.city}
                </span>
              </>
            }
          />
        ))}
        <RadioCard
          name="adres-secimi"
          value={NEW_ADDRESS}
          checked={choice === NEW_ADDRESS}
          onChange={() => setChoice(NEW_ADDRESS)}
          selected={choice === NEW_ADDRESS}
          title="Yeni Adres"
        >
          {newAddressFields}
        </RadioCard>
        {stale > 0 ? (
          <p role="status" className="text-13 text-co-subtle">
            {stale} kayıtlı adresin il/ilçe bilgisi güncel listeyle eşleşmediği için seçilemiyor. Hesabınızdan
            düzenleyebilir ya da yeni adres girebilirsiniz.
          </p>
        ) : null}
      </fieldset>

      <Button type="submit" variant="checkout" loading={isSubmitting}>
        Kargo ile Devam Et
      </Button>
    </form>
  );
}
