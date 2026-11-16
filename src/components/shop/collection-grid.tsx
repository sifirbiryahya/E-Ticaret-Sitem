import Image from "next/image";
import Link from "next/link";
import type { CollectionDTO } from "@/server/dto";

/** Üst koleksiyonlar ve alt koleksiyonları tek düz liste (referansta 15 karo bir arada). */
function flatten(collections: readonly CollectionDTO[]): CollectionDTO[] {
  return collections.flatMap((collection) => [collection, ...collection.children]);
}

/**
 * Koleksiyon ızgarası (PAGES-SPEC H7, wf-02b): 3 sütun, boşluk 10 px, kenar 5 px, karo 3:4,
 * ortada wordmark (yoksa koleksiyon adı), altta alt-ortada yapışık koyu "SATIN AL" çubuğu (195×38).
 */
export function CollectionGrid({ collections }: { collections: readonly CollectionDTO[] }) {
  const tiles = flatten(collections);
  if (tiles.length === 0) return null;
  return (
    <section id="koleksiyonlar" aria-label="Koleksiyonlar" className="scroll-mt-header px-1.25">
      <ul className="grid grid-cols-1 gap-x-2.5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((collection, index) => (
          <li key={collection.id}>
            <Link
              href={`/koleksiyon/${collection.slug}`}
              className="group relative block aspect-4/5 overflow-hidden bg-surface-2"
            >
              <Image
                src={collection.tileImage}
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                loading={index < 3 ? "eager" : "lazy"}
                className="object-cover"
              />
              {/* Fotoğraf üstünde ad okunsun: alttan karartma (yer tutucu karoda da zararsız). */}
              <span aria-hidden className="absolute inset-0 bg-linear-to-t from-header/85 via-header/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-16 flex justify-center px-6">
                {collection.wordmark ? (
                  <Image
                    src={collection.wordmark}
                    alt=""
                    width={240}
                    height={80}
                    className="h-auto max-w-[70%]"
                  />
                ) : (
                  <span className="text-center text-2xl font-extrabold tracking-wide text-fg uppercase">
                    {collection.name}
                  </span>
                )}
              </span>
              <span className="absolute bottom-0 left-1/2 flex h-tile-btn w-(--container-tile-btn) -translate-x-1/2 items-center justify-center bg-tile-btn text-sm whitespace-nowrap font-bold tracking-btn text-fg uppercase transition-[filter] group-hover:brightness-125">
                <span className="sr-only">{collection.name} – </span>
                SATIN AL
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
