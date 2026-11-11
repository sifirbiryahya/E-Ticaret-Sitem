export type NavItem = {
  label: string;
  href: string;
  children?: NavItem[];
};

/** Yer tutucu alt panel öğeleri (gerçek kategori ağacı Faz 4+ ile gelir). */
function sub(href: string, label: string): NavItem[] {
  return [
    { label: `Tüm ${label}`, href },
    { label: "Yeni gelenler", href: `${href}?sirala=yeni` },
    { label: "Çok satanlar", href: `${href}?sirala=cok-satan` },
  ];
}

function leaf(label: string, href: string): NavItem {
  return { label, href };
}

function branch(label: string, href: string): NavItem {
  return { label, href, children: sub(href, label) };
}

/**
 * Header mega menüsü ve mobil menü buradan beslenir (PAGES-SPEC G3).
 * Etiketler yer tutucudur; kendi kategorilerinle değiştirilir.
 */
export const navigation: NavItem[] = [
  leaf("Anasayfa", "/"),
  {
    label: "Koleksiyonlar",
    href: "/koleksiyon",
    children: [
      leaf("Koleksiyon 1", "/koleksiyon/koleksiyon-1"),
      leaf("Koleksiyon 2", "/koleksiyon/koleksiyon-2"),
      leaf("Koleksiyon 3", "/koleksiyon/koleksiyon-3"),
      leaf("Koleksiyon 4", "/koleksiyon/koleksiyon-4"),
      leaf("Koleksiyon 5", "/koleksiyon/koleksiyon-5"),
      leaf("Koleksiyon 6", "/koleksiyon/koleksiyon-6"),
      leaf("Koleksiyon 7", "/koleksiyon/koleksiyon-7"),
      leaf("Koleksiyon 8", "/koleksiyon/koleksiyon-8"),
      branch("Seri 1", "/koleksiyon/seri-1"),
      branch("Seri 2", "/koleksiyon/seri-2"),
      branch("Seri 3", "/koleksiyon/seri-3"),
    ],
  },
  {
    label: "Takı",
    href: "/kategori/taki",
    children: [
      branch("Kolye", "/kategori/kolye"),
      branch("Bileklik", "/kategori/bileklik"),
      branch("Yüzük", "/kategori/yuzuk"),
    ],
  },
  {
    label: "Giyim",
    href: "/kategori/giyim",
    children: [
      branch("Tshirt", "/kategori/tshirt"),
      branch("Çorap", "/kategori/corap"),
      branch("Sweatshirt", "/kategori/sweatshirt"),
      branch("Forma / Jersey", "/kategori/forma"),
      branch("Boxer", "/kategori/boxer"),
      branch("Şort", "/kategori/sort"),
      branch("Ceket", "/kategori/ceket"),
      branch("Eşofman", "/kategori/esofman"),
      branch("Zip Hoodie", "/kategori/zip-hoodie"),
    ],
  },
  {
    label: "Kozmetik & Sağlık",
    href: "/kategori/kozmetik",
    children: [
      branch("Sakal Yağı", "/kategori/sakal-yagi"),
      branch("Parfüm", "/kategori/parfum"),
      branch("Bakım Barı / Sabun", "/kategori/sabun"),
      branch("Kolonya", "/kategori/kolonya"),
    ],
  },
  {
    label: "Aksesuar & Misc.",
    href: "/kategori/aksesuar",
    children: [
      branch("Cüzdan", "/kategori/cuzdan"),
      branch("Face & Neckwear", "/kategori/face-neckwear"),
    ],
  },
];

/** `wide` header'da logo ortada: ilk 4 öğe solda, kalanı sağda. */
export const NAV_LEFT_COUNT = 4;

export type FooterColumn = { title: string; links: NavItem[] };

/** Footer sütunları (PAGES-SPEC G4). Koleksiyonlar sütunu `navigation`'dan türetilir. */
export const footerColumns: FooterColumn[] = [
  {
    title: "Koleksiyonlar",
    links: (
      navigation.find((item) => item.label === "Koleksiyonlar")?.children ?? []
    ).filter((item) => !item.children),
  },
  {
    title: "Hesabım",
    links: [leaf("Giriş Yap", "/giris"), leaf("Kayıt Ol", "/uye-ol")],
  },
  {
    title: "Hakkımızda",
    links: [
      leaf("İletişim", "/iletisim"),
      leaf("S.S.S", "/sss"),
      leaf("Blog", "/blog"),
    ],
  },
  {
    title: "Destek",
    links: [
      leaf("Kargo ve İade", "/kargo-ve-iade"),
      leaf("Gizlilik Sözleşmesi", "/gizlilik"),
      leaf("Kullanıcı Sözleşmesi", "/kullanici-sozlesmesi"),
      leaf("Mesafeli Satış Sözleşmesi", "/mesafeli-satis-sozlesmesi"),
      leaf("Ön Bilgilendirme Formu", "/on-bilgilendirme-formu"),
      leaf("KVKK Aydınlatma Metni", "/kvkk-aydinlatma"),
      leaf("Çerez Politikası", "/cerez-politikasi"),
    ],
  },
];
