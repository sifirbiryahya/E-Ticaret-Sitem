# STACK-LOCK — Kilitli sürümler

Doğrulama tarihi: 2026-11-06 (npm kayıt defteri + peerDependencies kontrolü).
Bu tablo "birbiriyle uyumlu bilinen set"tir. **Yükseltme yok.** Yeni paket eklenirse
bu tabloya satır eklenir. `.npmrc` içinde `save-exact=true` bulunur.

| Paket | Sürüm | Not |
|---|---|---|
| Node.js | 24 (v24.11.1 ile doğrulandı; 22 LTS ≥ 22.12 de uyumlu) | Prisma 7: `^20.19 \|\| ^22.12 \|\| >=24`; Next 16: `>=20.9`. Karar 2026-11-07: geliştirme Node 24 ile |
| next | 16.4.5 | App Router, Turbopack varsayılan |
| react, react-dom | 19.3.1 | |
| typescript | **5.9.3** | npm `latest` 7.0.2 → KULLANMA (typescript-eslint peer: `<6.1.0`) |
| @types/node | 22.20.5 | Node 22 ile eşleşir (npm `latest` 26.x → KULLANMA) |
| @types/react / @types/react-dom | 19.3.0 / 19.3.0 | |
| tailwindcss + @tailwindcss/postcss | 4.3.5 | CSS-first yapılandırma (`@theme`) |
| eslint | **9.39.5** | npm `latest` 10.x → KULLANMA (eklenti uyumu doğrulanmadı) |
| eslint-config-next | 16.4.5 | peer: eslint ≥ 9 |
| prettier | 3.9.10 | |
| prettier-plugin-tailwindcss | 0.8.1 | Tailwind sınıf sıralaması (peer: prettier ^3.0, Node ≥ 20.19 ✓). Faz 1'de kullanıcı onayıyla eklendi; `.prettierrc` → `tailwindStylesheet`, `tailwindFunctions: [cn, cva]` |
| prisma (CLI) | **7.10.1** | npm `latest` etiketi 8.0.0-rc.33 (RC!) → KULLANMA |
| @prisma/client | 7.10.1 | CLI ile AYNI sürüm olmalı |
| @prisma/adapter-pg + pg | 7.10.1 + 8.23.1 | Prisma 7'de driver adapter gerekir |
| dotenv | 18.0.9 | `prisma.config.ts` / betikler |
| server-only | 0.0.1 | `src/server/*` istemci paketine girerse build kırılır. Faz 4'te kullanıcı onayıyla eklendi (kilit dışıydı) |
| tsx | 4.23.15 | Yalnızca `prisma db seed` (`prisma.config.ts` → `migrations.seed`); `@/` takma adını tsconfig'ten çözer. Faz 4'te kullanıcı onayıyla eklendi (devDependency) |
| better-auth | 1.7.18 | peer: next ^16, prisma ^7 ✓ (Auth.js/NextAuth yeni projede önerilmez). Faz 9'da kuruldu (`--save-exact`). Paket CLI içermez (`auth` ayrı paket, kurulmadı) → şema `prisma/schema.prisma`'ya elle yazıldı |
| zod | 4.6.7 | |
| zustand | 5.1.0 | sepet istemci durumu |
| react-hook-form + @hookform/resolvers | 7.91.0 + 7.0.3 | resolvers peer: zod ^3.25 \|\| ^4 ✓; RHF peer react ^19 ✓. Kuruldu (Faz 10, `--save-exact`, kullanıcı onayıyla); ödeme adres adımı |
| embla-carousel-react | 8.6.0 | hero / yorum / ürün carousel. Faz 5'te kuruldu (`--save-exact`; peer react ^19 ✓). Autoplay eklentisi YOK → hero otomatik oynatma kendi `setInterval`'imizle |
| lucide-react | 1.70.0 | ikonlar (referans ikonlara en yakın set) |
| clsx · tailwind-merge · class-variance-authority | 2.1.1 · 3.7.0 · 0.7.1 | `cn()` + varyantlar |
| iyzipay | 2.0.71 | resmi iyzico Node istemcisi. Faz 10'da kuruldu (`--save-exact`, 2026-11-10; `npm view iyzipay@2.0.71 peerDependencies engines` → ikisi de boş; tek bağımlılık `postman-request@2.88.1-postman.51`, lisans MIT). Pakette TİP YOK ve `@types/iyzipay` (2.0.3) kurulmadı → yerel bildirim `src/types/iyzipay.d.ts`. Kaynak dosyaları `fs.readdirSync` + `require` ile yüklediği için `next.config.ts` → `serverExternalPackages: ["iyzipay"]`; yalnız `src/lib/payments/iyzico.ts` içinde dinamik `import()` ile yüklenir. Sandbox anahtarlarıyla canlı doğrulama HENÜZ yapılmadı (yalnız birim test + sahte sağlayıcı) |
| sharp | 0.35.5 | yönetim panelinde yüklenen görsellerin GERÇEK tür/boyut doğrulaması + blur placeholder (LQIP) üretimi. Faz 11'de kullanıcı onayıyla eklendi (`--save-exact`, 2026-11-10; `npm view sharp@0.35.5 engines peerDependencies` → node >=20.9, peer yok, Apache-2.0). Next 16.4.5'in zaten isteğe bağlı kurduğu AYNI sürüm (lockfile farkı küçük). Yalnız `app/api/yonetim/gorsel/tamamla` içinde dinamik `import()`. AWS SDK EKLENMEDİ: R2 ön imzası `src/lib/admin/s3-sign.ts` içinde `node:crypto` ile (AWS belgesindeki resmî SigV4 test vektörüyle doğrulandı) |
| sanitize-html | 2.18.1 | ürün açıklaması HTML temizleme. Faz 7'de kuruldu (`--save-exact`; peer yok, Node ≥ 22.12 ✓). Yerleşik tip yok |
| @types/sanitize-html | 2.16.2 | sanitize-html tipleri (devDependency; 2.18.x için ayrı sürüm yok, npm'deki en güncel). Faz 7'de kullanıcı onayıyla eklendi |
| vitest | **4.1.12** | 5.x Node ≥ 22.12 ister; 4.x daha geniş uyumlu. Yalnızca node ortamı |
| @playwright/test | 1.65.0 | e2e + ekran görüntüsü |
| @axe-core/playwright | 4.14.0 | erişilebilirlik taraması |
| resend (opsiyonel) | 6.37.0 | işlemsel e-posta; eklenirse sor |
| MCP: @playwright/mcp | 0.0.84 | `npx @playwright/mcp@0.0.84` |
| MCP: @upstash/context7-mcp | 4.5.1 | güncel kütüphane dokümanı |

## Faz 1 doğrulaması (2026-11-07) — `npm ls --depth=0` ile birebir
Kurulu: next 16.4.5 · react/react-dom 19.3.1 · typescript 5.9.3 · @types/node 22.20.5 · @types/react(-dom) 19.3.0 ·
tailwindcss + @tailwindcss/postcss 4.3.5 · eslint 9.39.5 · eslint-config-next 16.4.5 · prettier 3.9.10 ·
vitest 4.1.12 · @playwright/test 1.65.0 · @axe-core/playwright 4.14.0 · lucide-react 1.70.0 · zustand 5.1.0 · zod 4.6.7 ·
clsx 2.1.1 · tailwind-merge 3.7.0 · class-variance-authority 0.7.1. (Tüm paketler `--save-exact`.)
`@emnapi/runtime` / `@img/sharp-wasm32` "extraneous" görünür: Next'in `sharp` isteğe bağlı bağımlılıkları, zararsız.

`create-next-app@16.4.5` şablonunun kilide AYKIRI getirdikleri (uygulanmadı):
`@tailwindcss/turbopack` yükleyicisi (→ `@tailwindcss/postcss` + `postcss.config.mjs`), `cacheComponents: true` +
`partialPrefetching` (→ kapalı, ARCHITECTURE §2), react/react-dom 19.3.0 (→ 19.3.1), `^` aralıkları (→ tam sürüm).
`next.config.ts` içinde `agentRules: false`: `next dev` kökte otomatik `AGENTS.md` üretmesin (talimatlar CLAUDE.md'de).

## Bilinen tuzaklar
1. `npx prisma …` ya da `npm i prisma` sürümsüz çalıştırılırsa RC (8.x) gelebilir → daima 7.10.1 sabit.
2. TypeScript 7 + typescript-eslint uyumsuz → TS 5.9.3'te kal.
3. Next 16: `middleware.ts` → `proxy.ts` (export adı `proxy` ya da default).
   Auth kütüphanelerinin eski "export middleware" örneklerini olduğu gibi kopyalama.
4. Prisma 7: `prisma.config.ts` gerekir, `.env` otomatik yüklenmez, client için adapter verilir,
   `prisma generate` kurulumda otomatik çalışmaz. Kurulumdan önce Context7 ile Prisma 7 dokümanını oku.
5. `next lint` yok → `eslint .`.
6. Vercel ücretsiz (Hobby) plan ticari kullanıma uygun değildir; canlı mağaza için uygun plan/sunucu seç.

## Sürüm doğrulama komutu
```
npm view <paket>@<sürüm> peerDependencies engines
```
