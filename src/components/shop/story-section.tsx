import { siteConfig } from "@/config/site";

/**
 * Marka hikâyesi (PAGES-SPEC H6): ortalı BÜYÜK HARF başlık (24/800) + dar (≈ 500 px) kalın paragraf,
 * satır yüksekliği 30 px. Metin `siteConfig.story`; boşsa bölüm render edilmez.
 */
export function StorySection() {
  const { title, body } = siteConfig.story;
  const paragraphs = body.split(/\n\s*\n/).filter((text) => text.trim() !== "");
  if (!title && paragraphs.length === 0) return null;
  return (
    <section aria-labelledby="hikaye-baslik" className="px-4 pt-26 pb-24 text-center">
      {title ? (
        <h2 id="hikaye-baslik" className="text-2xl font-extrabold uppercase">
          {title}
        </h2>
      ) : null}
      <div className="mx-auto mt-8 flex max-w-story flex-col gap-[30px]">
        {paragraphs.map((text) => (
          <p key={text} className="text-15 leading-[30px] font-semibold whitespace-pre-line">
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}
