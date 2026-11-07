# DATA-MODEL — Prisma şema taslağı

Bu bir **taslaktır**: Prisma 7 ayarları (generator çıktısı, `prisma.config.ts`, adapter) Faz 4'te
Context7 ile resmi dokümandan doğrulanarak yazılır. Better Auth tabloları (User, Session, Account, Verification)
Better Auth CLI ile üretilir; aşağıda yalnızca bizim eklediğimiz alanlar gösterilir.
Tutarlar **kuruş (Int)**; `1249.00 TL = 124900`.

```prisma
enum ProductStatus { DRAFT ACTIVE ARCHIVED }
enum OrderStatus   { PENDING_PAYMENT PAID PREPARING SHIPPED DELIVERED CANCELLED REFUNDED }
enum ReviewStatus  { PENDING APPROVED REJECTED }
enum CategoryLayout { SIDEBAR WIDE }
enum CategoryImageAspect { SQUARE PORTRAIT }   // Faz 6: SQUARE = ≈1:1 kutu + contain (Giyim), PORTRAIT = 2:3 + cover
enum DiscountType  { PERCENT FIXED }

model User {                       // Better Auth ana tablosu + eklentiler
  id        String   @id
  email     String   @unique
  name      String
  role      String   @default("CUSTOMER")   // CUSTOMER | ADMIN
  phone     String?
  addresses Address[]
  orders    Order[]
  reviews   Review[]
  // ... Better Auth alanları
}

model Address {
  id         String  @id @default(cuid())
  userId     String
  user       User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  title      String                       // "Ev", "İş"
  firstName  String
  lastName   String
  line1      String
  line2      String?                      // apartman, daire
  postalCode String
  city       String                       // il
  district   String                       // ilçe
  phone      String                       // +90…
  isDefault  Boolean @default(false)
}

model Category {                   // Giyim > Tshirt, Kozmetik & Sağlık > Sakal Yağı …
  id        String  @id @default(cuid())
  slug      String  @unique
  name      String
  parentId  String?
  parent    Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children  Category[] @relation("CategoryTree")
  layout    CategoryLayout @default(SIDEBAR)
  imageAspect CategoryImageAspect @default(PORTRAIT)   // liste kartı görsel kutusu (REFERENCE-NOTES B2)
  sortOrder Int @default(0)
  products  Product[]
}

model Collection {                 // The Spartan, The Kheshig … (ana sayfa karoları + footer)
  id          String  @id @default(cuid())
  slug        String  @unique
  name        String
  tileImage   String                       // arka plan görseli
  wordmark    String?                      // ortadaki isim görseli
  accentHex   String  @default("#842215")
  parentId    String?                      // alt koleksiyon (Dead Series ›)
  parent      Collection?  @relation("CollectionTree", fields: [parentId], references: [id])
  children    Collection[] @relation("CollectionTree")
  sortOrder   Int @default(0)
  isActive    Boolean @default(true)
  products    Product[]
}

model Product {
  id               String  @id @default(cuid())
  slug             String  @unique
  name             String
  descriptionHtml  String?                 // sanitize edilmiş
  features         String[]                // "Kumaş: …" maddeleri
  sizeNote         String?                 // kırmızı italik beden uyarısı
  categoryId       String
  category         Category   @relation(fields: [categoryId], references: [id])
  collectionId     String?
  collection       Collection? @relation(fields: [collectionId], references: [id])
  groupKey         String?                 // renk kardeşleri aynı anahtarı paylaşır
  colorName        String?                 // "Siyah"
  colorHex         String?
  accentHex        String?                 // PDP buton teması (yoksa koleksiyon/varsayılan)
  listPriceMinor   Int                     // üstü çizili fiyat (indirimsizse = price)
  priceMinor       Int                     // satış fiyatı
  status           ProductStatus @default(DRAFT)
  isFeatured       Boolean @default(false)
  upsellProductId  String?                 // çapraz satış ("Çorapta %30 indirim")
  upsellDiscountPct Int?
  ratingAvg        Decimal? @db.Decimal(3,2)
  ratingCount      Int     @default(0)
  images           ProductImage[]
  variants         Variant[]
  reviews          Review[]
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  @@index([categoryId, status])
  @@index([collectionId, status])
  @@index([groupKey])
}

model ProductImage {
  id        String  @id @default(cuid())
  productId String
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  url       String
  alt       String
  width     Int
  height    Int
  blurData  String?                         // LQIP (base64)
  sortOrder Int @default(0)
}

model Variant {                    // beden satırı (renk ürün düzeyinde)
  id        String  @id @default(cuid())
  productId String
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  sizeLabel String                         // XS S M L XL 4XL / "40-46" / "Std"
  sku       String  @unique
  stock     Int     @default(0)
  sortOrder Int     @default(0)
  @@unique([productId, sizeLabel])
}

model Review {
  id          String  @id @default(cuid())
  productId   String
  product     Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  userId      String?
  user        User?   @relation(fields: [userId], references: [id])
  authorName  String                       // "Enes A."
  rating      Int                          // 1–5
  title       String?
  body        String
  imageUrl    String?
  isVerifiedPurchase Boolean @default(false)
  status      ReviewStatus @default(PENDING)
  createdAt   DateTime @default(now())
  @@index([productId, status])
}

model DiscountCode {
  id          String  @id @default(cuid())
  code        String  @unique
  type        DiscountType
  value       Int                          // PERCENT: 1–100 · FIXED: kuruş
  minSubtotalMinor Int @default(0)
  usageLimit  Int?
  usedCount   Int @default(0)
  startsAt    DateTime?
  endsAt      DateTime?
  isActive    Boolean @default(true)
}

model Order {
  id            String  @id @default(cuid())
  number        String  @unique            // "TR-100001"
  userId        String?
  user          User?   @relation(fields: [userId], references: [id])
  email         String
  phone         String
  status        OrderStatus @default(PENDING_PAYMENT)
  subtotalMinor Int
  discountMinor Int @default(0)
  shippingMinor Int @default(0)
  totalMinor    Int
  currency      String @default("TRY")
  discountCode  String?
  shippingAddress Json
  billingAddress  Json
  shippingCarrier String?
  trackingNumber  String?
  items         OrderItem[]
  payment       Payment?
  createdAt     DateTime @default(now())
  paidAt        DateTime?
  @@index([userId, createdAt])
}

model OrderItem {                  // SNAPSHOT: ürün sonradan değişse de sipariş değişmez
  id            String  @id @default(cuid())
  orderId       String
  order         Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId     String
  variantId     String
  nameSnapshot  String
  colorSnapshot String?
  sizeSnapshot  String
  imageSnapshot String?
  unitPriceMinor Int
  qty           Int
}

model Payment {
  id             String  @id @default(cuid())
  orderId        String  @unique
  order          Order   @relation(fields: [orderId], references: [id])
  provider       String  @default("iyzico")
  conversationId String  @unique
  token          String? @unique
  status         String                    // INIT | SUCCESS | FAILURE
  paidPriceMinor Int?
  raw            Json?                     // iyzico yanıtı (kart verisi içermez)
  createdAt      DateTime @default(now())
}

model AuditLog {
  id        String  @id @default(cuid())
  actorId   String
  action    String                          // "product.update", "order.ship"
  entity    String
  entityId  String
  diff      Json?
  createdAt DateTime @default(now())
}
```

## İlişki notları
- **Renk kardeşleri:** listede her renk ayrı `Product`; PDP'de aynı `groupKey`'e sahip ürünler "Renk" seçeneği olarak gösterilir.
- **Stok:** sipariş ödemesi onaylanınca düşer (`UPDATE … SET stock = stock - $qty WHERE stock >= $qty`). Rezervasyon MVP'de yok; ödeme anında stok yoksa otomatik iade akışı.
- **Facet sayıları:** `Variant` üzerinden `stock > 0` bedenler için `GROUP BY sizeLabel`.
- **Arama:** PostgreSQL `unaccent` + `pg_trgm` uzantıları (migrasyonda `CREATE EXTENSION`).
- **Sipariş numarası:** veritabanı sequence'ından üretilir (tahmin edilemez ek önek istenirse hash).
