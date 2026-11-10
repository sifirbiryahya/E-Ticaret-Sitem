"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { uploadImage } from "@/components/admin/upload-image";
import { Button } from "@/components/ui/button";

/** Tek görselli alan (koleksiyon karosu / wordmark). Gizli girdi `name` adıyla sunucuya URL taşır. */
export function SingleImageField({
  name,
  label,
  initialUrl,
  required,
  error,
  hint,
  folder = "collections",
}: {
  name: string;
  label: string;
  initialUrl: string;
  required?: boolean;
  error?: string;
  hint?: string;
  folder?: "products" | "collections";
}) {
  const inputId = useId();
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      const uploaded = await uploadImage(file, folder);
      setUrl(uploaded.url);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Yüklenemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input type="hidden" name={name} value={url} />
      <label htmlFor={inputId} className="mb-1 flex gap-1 text-sm font-semibold">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        ) : null}
      </label>
      <div className="flex flex-wrap items-start gap-4">
        {url ? (
          <Image
            src={url}
            alt={`${label} önizleme`}
            width={120}
            height={120}
            unoptimized
            className="h-auto w-30 border border-surface-line object-contain"
          />
        ) : (
          <span className="flex h-24 w-30 items-center justify-center border border-dashed border-surface-line text-13 text-fg-muted">
            Görsel yok
          </span>
        )}
        <div className="grid gap-2">
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={busy}
            onChange={(event) => {
              void onFile(event.target.files?.[0]);
              event.target.value = "";
            }}
            className="block max-w-full text-sm file:mr-3 file:h-10 file:border file:border-surface-line file:bg-surface-2 file:px-4 file:text-sm file:font-semibold file:text-fg"
          />
          {url && !required ? (
            <div>
              <Button variant="admin-outline" onClick={() => setUrl("")}>
                Görseli kaldır
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      {hint ? <p className="mt-1 text-13 text-fg-muted">{hint}</p> : null}
      <p role="status" className="mt-1 text-13 text-fg-muted">
        {busy ? "Yükleniyor…" : ""}
      </p>
      {message || error ? (
        <p role="alert" className="mt-1 text-13 text-danger">
          {message || error}
        </p>
      ) : null}
    </div>
  );
}
