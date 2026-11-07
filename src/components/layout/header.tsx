import { NAV_LEFT_COUNT, navigation } from "@/config/navigation";
import { HeaderActions } from "./header-actions";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { MobileMenu } from "./mobile-menu";

/**
 * Sticky header (PAGES-SPEC G2). Tek DOM, üç yerleşim:
 * ≥ wide (1440): logo ORTADA, nav ikiye bölünür, ikonlar en sağda ·
 * lg–wide (1024–1439): logo solda, nav tek sıra ·
 * < lg: hamburger + ortalı logo + ikonlar, yükseklik 64 px (REF-YOK, türetildi: wf-11).
 */
export function Header() {
  return (
    <header className="sticky top-0 z-(--z-header) h-header-mobile border-b border-header-line bg-header lg:h-header">
      <div className="relative flex h-full items-center overflow-x-clip px-2 lg:px-4 lg:pr-2 wide:px-header-gutter">
        <MobileMenu items={navigation} />
        <Logo
          priority
          className="absolute left-1/2 h-8 -translate-x-1/2 lg:static lg:mr-4 lg:h-10 lg:translate-x-0 wide:absolute wide:left-1/2 wide:mr-0 wide:-translate-x-1/2"
        />
        <MegaMenu
          items={navigation}
          splitAt={NAV_LEFT_COUNT}
          className="hidden flex-1 lg:block wide:mr-nav-gap"
        />
        <HeaderActions />
      </div>
    </header>
  );
}
