/**
 * Blog içeriği (statik, yer tutucu). Gerçek yazılar kullanıcıdan gelir (CLAUDE.md §4 Marka / IP);
 * burada uydurma haber/iddia YOKTUR. Yeni yazı = diziye bir öğe eklemek. `date` ISO (YYYY-MM-DD).
 */
export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  /** Paragraflar. */
  body: readonly string[];
};

export const blogPosts: readonly BlogPost[] = [
  {
    slug: "ornek-yazi-1",
    title: "Örnek Blog Yazısı 1",
    excerpt: "[METİN GELECEK]",
    date: "2026-01-01",
    body: ["[METİN GELECEK]"],
  },
  {
    slug: "ornek-yazi-2",
    title: "Örnek Blog Yazısı 2",
    excerpt: "[METİN GELECEK]",
    date: "2026-01-02",
    body: ["[METİN GELECEK]"],
  },
  {
    slug: "ornek-yazi-3",
    title: "Örnek Blog Yazısı 3",
    excerpt: "[METİN GELECEK]",
    date: "2026-01-03",
    body: ["[METİN GELECEK]"],
  },
];

/** Yeniden eskiye. */
export function listBlogPosts(): BlogPost[] {
  return [...blogPosts].sort((a, b) => b.date.localeCompare(a.date));
}

export function findBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

export function formatBlogDate(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}
