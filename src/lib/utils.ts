import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * `globals.css` içindeki özel yazı boyutu token'ları (`--text-11` …) `text-11` gibi sınıflar üretir.
 * Bildirilmezse tailwind-merge bunları "metin rengi" sanıp sonraki `text-<renk>` ile siler.
 * Yeni `--text-N` token'ı eklenirse buraya da eklenir.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["11", "13", "15", "16", "17", "26", "28", "32"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
