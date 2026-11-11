"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  CONSENT_ALL,
  CONSENT_NONE,
  buildConsentCookie,
  isCategoryAllowed,
  parseConsent,
  readConsentCookieValue,
  type ConsentCategory,
  type ConsentChoice,
} from "@/lib/consent";

/**
 * Çerez onay bandı (REF-YOK, türetildi). Karar yokken görünür; "Tümünü Kabul Et" ve "Reddet" EŞİT
 * görünürlükte. Analitik/pazarlama varsayılan KAPALI. Karar çerezi `consent` (180 gün, bkz. `lib/consent.ts`).
 * Sunucuda hiçbir şey çizilmez (anlık görüntü `null`) → hidrasyon uyuşmazlığı yok.
 */

const listeners = new Set<() => void>();
let settingsOpen = false;
/** "Çerez Ayarları" ile açıldıysa odağın döneceği öğe. */
let returnFocusTo: HTMLElement | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** `"<açık mı 0|1>|<ham çerez değeri>"`; sunucuda `null` (henüz bilinmiyor). */
function getSnapshot(): string {
  return `${settingsOpen ? "1" : "0"}|${readConsentCookieValue(document.cookie)}`;
}

function getServerSnapshot(): null {
  return null;
}

function useConsentSnapshot() {
  const snapshot = useSyncExternalStore<string | null>(subscribe, getSnapshot, getServerSnapshot);
  if (snapshot === null) return { ready: false as const };
  const sep = snapshot.indexOf("|");
  return {
    ready: true as const,
    open: snapshot.slice(0, sep) === "1",
    raw: snapshot.slice(sep + 1),
  };
}

/** Bant kapanınca odak kaybolmasın: tetikleyiciye, yoksa ana içeriğe (`main#icerik`, tabindex=-1) döner. */
function restoreFocus() {
  const target = returnFocusTo && returnFocusTo.isConnected ? returnFocusTo : document.getElementById("icerik");
  returnFocusTo = null;
  requestAnimationFrame(() => target?.focus());
}

function closeSettings() {
  settingsOpen = false;
  emit();
  restoreFocus();
}

function saveChoice(choice: ConsentChoice) {
  document.cookie = buildConsentCookie(choice, Date.now(), window.location.protocol === "https:");
  closeSettings();
}

/** Footer / çerez politikası bağlantısı bunu çağırır. */
export function openCookieSettings() {
  returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  settingsOpen = true;
  emit();
}

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className ?? "text-sm underline hover:no-underline"}>
      Çerez Ayarları
    </button>
  );
}

/** Üçüncü taraf betik/izleme bileşenlerini onaya bağlar: karar yoksa ya da kategori kapalıysa HİÇBİR ŞEY çizilmez. */
export function ConsentGate({ category, children }: { category: ConsentCategory; children: ReactNode }) {
  const state = useConsentSnapshot();
  if (!state.ready || !isCategoryAllowed(state.raw, category)) return null;
  return <>{children}</>;
}

export function CookieConsent() {
  const state = useConsentSnapshot();
  if (!state.ready) return null;
  const current = parseConsent(state.raw);
  const decided = current !== null;
  if (decided && !state.open) return null;
  const reopened = decided && state.open;
  // `key`: ayarlar yeniden açılınca panel mevcut kararla taze başlar (efektte setState gerekmez).
  return (
    <ConsentPanel
      key={reopened ? "reopened" : "first"}
      reopened={reopened}
      decided={decided}
      initial={{ analytics: current?.analytics ?? false, marketing: current?.marketing ?? false }}
    />
  );
}

function ConsentPanel({
  reopened,
  decided,
  initial,
}: {
  reopened: boolean;
  decided: boolean;
  initial: ConsentChoice;
}) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [showDetails, setShowDetails] = useState(reopened);
  const [draft, setDraft] = useState<ConsentChoice>(initial);

  // Ayarlar bağlantısından açıldıysa odak banda taşınır (ilk ziyarette sayfa akışı bölünmez).
  useEffect(() => {
    if (reopened) dialogRef.current?.focus();
  }, [reopened]);

  const expanded = showDetails;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={headingId}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape" && decided) closeSettings();
      }}
      className="fixed inset-x-0 bottom-0 z-(--z-toast) max-h-[70dvh] overflow-y-auto border-t border-surface-line bg-surface-2 outline-none"
    >
      <div className="mx-auto flex max-w-content flex-col gap-3 px-4 py-3 md:gap-4 md:px-6 md:py-5">
        <div>
          <h2 id={headingId} className="text-base font-bold">
            Çerez tercihleri
          </h2>
          <p className="mt-1 text-13 text-review-text md:text-sm">
            Siteyi çalıştırmak için zorunlu çerezler kullanırız. Analitik ve pazarlama çerezleri yalnızca onayınla
            etkinleşir. Ayrıntılar için{" "}
            <Link href="/cerez-politikasi" className="underline hover:no-underline">
              Çerez Politikası
            </Link>{" "}
            ve{" "}
            <Link href="/kvkk-aydinlatma" className="underline hover:no-underline">
              KVKK Aydınlatma Metni
            </Link>
            .
          </p>
        </div>

        {expanded ? (
          <fieldset className="flex flex-col gap-3 text-sm">
            <legend className="sr-only">Çerez kategorileri</legend>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked disabled className="mt-1 size-4 accent-white" />
              <span>
                <span className="font-semibold">Zorunlu</span>
                <span className="block text-review-text">Oturum, sepet ve sipariş güvenliği için gerekli; kapatılamaz.</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={draft.analytics}
                onChange={(event) => setDraft((value) => ({ ...value, analytics: event.target.checked }))}
                className="mt-1 size-4 accent-white"
              />
              <span>
                <span className="font-semibold">Analitik</span>
                <span className="block text-review-text">Sitenin nasıl kullanıldığını anonim ölçmemize yardım eder.</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={draft.marketing}
                onChange={(event) => setDraft((value) => ({ ...value, marketing: event.target.checked }))}
                className="mt-1 size-4 accent-white"
              />
              <span>
                <span className="font-semibold">Pazarlama</span>
                <span className="block text-review-text">Sana uygun reklam ve kampanyaları göstermek için kullanılır.</span>
              </span>
            </label>
          </fieldset>
        ) : null}

        <div className="flex flex-wrap gap-2 md:gap-3">
          <Button variant="admin" onClick={() => saveChoice(CONSENT_ALL)}>
            Tümünü Kabul Et
          </Button>
          <Button variant="admin" onClick={() => saveChoice(CONSENT_NONE)}>
            Reddet
          </Button>
          {/* Düğme DOM'da kalır (odak kaybolmaz); ayrıntıları açar/kapar. */}
          <Button variant="admin-outline" aria-expanded={expanded} onClick={() => setShowDetails((value) => !value)}>
            Tercihleri Yönet
          </Button>
          {expanded ? (
            <Button variant="admin-outline" onClick={() => saveChoice(draft)}>
              Seçimimi Kaydet
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
