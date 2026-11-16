export type NavItem = {
  label: string;
  href: string;
  children?: NavItem[];
  /** true: henüz açılmadı → bağlantı yerine "Yakında açılacak" etiketi gösterilir. */
  soon?: boolean;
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

/** Henüz açılmamış bölüm: menüde "Yakında açılacak" etiketiyle, tıklanamaz görünür. */
function soon(label: string, href: string): NavItem {
  return { label, href, soon: true };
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
      // Slug'lar `prisma/seed-data/catalog.ts` koleksiyonlarıyla eşleşir.
      {
        label: "Barış Özbay Koleksiyonu",
        href: "/koleksiyon/baris-ozbay",
        children: [
          leaf("Tüm Barış Özbay Koleksiyonu", "/koleksiyon/baris-ozbay"),
          leaf(
            "Ev Gençleri Lideri Kıyafeti",
            "/urun/baris-ozbay-ev-gencleri-lideri-kiyafeti",
          ),
          leaf("Testo Taylan Ziyaret Kıyafeti", "/urun/testo-taylan-ziyaret-kiyafeti"),
          leaf("İha Röportaj Koleksiyonu", "/urun/baris-ozbay-iha-roportaj-koleksiyonu"),
          leaf("Berbere Götürülme Koleksiyonu", "/urun/baris-ozbay-berbere-goturulme-koleksiyonu"),
        ],
      },
      {
        label: "YakupTv Koleksiyonu",
        href: "/koleksiyon/yakuptv",
        children: [
          leaf("Tüm YakupTv Koleksiyonu", "/koleksiyon/yakuptv"),
          leaf("Bakkale Gitme Koleksiyonu", "/urun/yakuptv-bakkale-gitme-koleksiyonu"),
          leaf("Scooterle Yakalanma Koleksiyonu", "/urun/yakuptv-scooterle-yakalanma-koleksiyonu"),
          leaf("Beni Çok Zorladı Koleksiyonu", "/urun/yakuptv-beni-cok-zorladi-koleksiyonu"),
          leaf("Baron Koleksiyonu", "/urun/yakuptv-baron-koleksiyonu"),
        ],
      },
      {
        label: "Orhan Yenen Koleksiyonu",
        href: "/koleksiyon/orhan-yenen",
        children: [
          leaf("Tüm Orhan Yenen Koleksiyonu", "/koleksiyon/orhan-yenen"),
          leaf("Outdoor Olan Orhan", "/urun/orhan-yenen-outdoor-olan-orhan-koleksiyonu"),
          leaf("Homeboy Orhan Koleksiyonu", "/urun/orhan-yenen-homeboy-orhan-koleksiyonu"),
        ],
      },
      {
        label: "Bilge Adam Reis Koleksiyonu",
        href: "/koleksiyon/bilge-adam-reis",
        children: [
          leaf("Tüm Bilge Adam Reis Koleksiyonu", "/koleksiyon/bilge-adam-reis"),
          leaf("BuGençKim Koleksiyonu", "/urun/bilge-adam-reis-bugenckim-koleksiyonu"),
          leaf("Special Moments Koleksiyonu", "/urun/bilge-adam-reis-special-moments-koleksiyonu"),
        ],
      },
      {
        label: "DerbederBerk Koleksiyonu",
        href: "/koleksiyon/derbederberk",
        children: [
          leaf("Tüm DerbederBerk Koleksiyonu", "/koleksiyon/derbederberk"),
          leaf("Perişane Koleksiyonu", "/urun/derbederberk-perisane-koleksiyonu"),
        ],
      },
      {
        label: "Ev Gençleri Special Koleksiyonu",
        href: "/koleksiyon/ev-gencleri-special",
        children: [
          leaf("Tüm Ev Gençleri Special Koleksiyonu", "/koleksiyon/ev-gencleri-special"),
          leaf("İzmirli Yasin Koleksiyonu", "/urun/ev-gencleri-special-izmirli-yasin-koleksiyonu"),
        ],
      },
      leaf("Streaming Koleksiyonu", "/koleksiyon/streaming"),
      // Gaming Seti ve Ev Genci 101 Seti şimdilik kapalı (menüde yok, koleksiyonları pasif).
    ],
  },
  {
    label: "Takı",
    href: "/kategori/taki",
    children: [
      branch("Kolye", "/kategori/kolye"),
      branch("Bileklik", "/kategori/bileklik"),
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
    label: "İhtiyaçlar",
    href: "/kategori/ihtiyaclar",
    children: [
      // Henüz ürün yok: bağlantı değil, "Yakında açılacak" olarak görünür. Ürün gelince `soon(...)` → `branch(...)`.
      soon("Yeme & İçme", "/kategori/yeme-icme"),
      soon("Teknoloji", "/kategori/teknoloji"),
      soon("Market", "/kategori/market"),
      soon("Kargo", "/kategori/kargo"),
    ],
  },
  leaf("Motivasyon", "/kategori/motivasyon"),
];

/** `wide` header'da logo ortada: ilk 4 öğe solda, kalanı sağda. */
export const NAV_LEFT_COUNT = 4;

export type FooterColumn = { title: string; links: NavItem[] };

/** Footer sütunları (PAGES-SPEC G4). Koleksiyonlar sütunu `navigation`'dan türetilir. */
export const footerColumns: FooterColumn[] = [
  {
    title: "Koleksiyonlar",
    // Alt menüsü olan koleksiyonlar da listelenir (yalnız kendi bağlantısıyla, alt öğeler olmadan).
    links: (
      navigation.find((item) => item.label === "Koleksiyonlar")?.children ?? []
    ).map(({ label, href }) => leaf(label, href)),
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
