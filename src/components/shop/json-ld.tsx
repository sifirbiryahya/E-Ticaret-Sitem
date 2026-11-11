/** JSON-LD betiği. `JSON.stringify` çıktısında "<" kaçırılır → `</script>` enjeksiyonu olmaz. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
