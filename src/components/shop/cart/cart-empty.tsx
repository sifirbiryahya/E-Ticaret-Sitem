import { CartFilledIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CartEmptyProps = {
  /** `drawer` açık yüzey, `page` koyu yüzey (sepet sayfası; REF-YOK, türetildi). */
  variant: "drawer" | "page";
  onNavigate?: () => void;
};

/** Boş durum (ref 09): gri sepet ikonu + "Sepetiniz boş" + ALIŞVERİŞE BAŞLA. */
export function CartEmpty({ variant, onNavigate }: CartEmptyProps) {
  const light = variant === "drawer";
  return (
    <div className={cn("flex flex-col items-center", light ? "pt-7" : "py-16")}>
      <CartFilledIcon className="h-[134px] w-[150px] text-drawer-icon" />
      <p className={cn("mt-4 text-center text-15 font-semibold", light && "sr-only")}>Sepetiniz boş</p>
      <div
        className={cn(
          "w-full",
          light ? "mt-7 border-t border-drawer-line pt-6" : "mt-6 max-w-sm",
        )}
      >
        <ButtonLink variant={light ? "drawer" : "inverse"} href="/" onClick={onNavigate}>
          Alışverişe başla
        </ButtonLink>
      </div>
    </div>
  );
}
