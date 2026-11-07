import { redirect } from "next/navigation";

/** Koleksiyon indeksi ayrı bir sayfa değil: ana sayfadaki koleksiyon karolarına gider (PAGES-SPEC H7). */
export default function CollectionIndexPage() {
  redirect("/#koleksiyonlar");
}
