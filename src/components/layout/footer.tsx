import Link from "next/link";
import {
  InstagramIcon,
  MaestroIcon,
  MastercardIcon,
  VisaIcon,
} from "@/components/icons";
import { Container } from "@/components/ui/container";
import { footerColumns } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { CookieSettingsButton } from "./cookie-consent";
import { Logo } from "./logo";

/** PAGES-SPEC G4: 4 link sütunu + sağda büyük logo; altta sosyal, ödeme işaretleri, telif. */
export function Footer() {
  const year = new Date().getFullYear();
  const instagram = siteConfig.social.instagram;

  return (
    <footer className="mt-16 pt-12 pb-6" aria-label="Alt bilgi">
      <Container variant="wide" className="wide:px-header-gutter">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-[repeat(5,var(--container-footer-col))] lg:gap-x-0 wide:grid-cols-[repeat(5,var(--container-footer-col-wide))]">
          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-3.5 text-lg font-semibold">{column.title}</h2>
              <ul className="flex flex-col gap-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 flex items-start md:col-span-3 lg:col-span-1">
            <Logo asLink={false} className="h-24" />
          </div>
        </div>

        <div className="mt-14 flex items-center justify-between gap-4">
          {instagram ? (
            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex"
            >
              <InstagramIcon />
            </a>
          ) : (
            <span aria-hidden="true" />
          )}
          <ul
            className="flex items-center gap-2"
            aria-label="Kabul edilen ödeme yöntemleri"
          >
            <li>
              <VisaIcon title="Visa" />
            </li>
            <li>
              <MaestroIcon title="Maestro" />
            </li>
            <li>
              <MastercardIcon title="Mastercard" />
            </li>
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="text-xs">©{year} Tüm Hakları Saklıdır</p>
          <CookieSettingsButton className="text-xs underline hover:no-underline" />
        </div>
      </Container>
    </footer>
  );
}
