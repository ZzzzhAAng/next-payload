/**
 * Renders a JSON-LD script tag. `data` is schema.org structured data built by
 * the page (stage 4); `<` is escaped so a CMS string cannot close the script.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
