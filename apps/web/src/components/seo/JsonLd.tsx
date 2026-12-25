/**
 * Renders JSON-LD script tags. `data` can be one schema.org object or a list;
 * every object gets its own <script>. (A single script holding a JSON array is
 * valid JSON-LD, but some JSON-LD reader extensions iterate scripts assuming
 * one object and crash on `json['@context'].toLowerCase()`.)
 *
 * `<` is escaped so a CMS string cannot close the script tag.
 */
export function JsonLd({
  data,
}: {
  data: Record<string, unknown> | Record<string, unknown>[]
}) {
  const items = Array.isArray(data) ? data : [data]

  return (
    <>
      {items.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, '\\u003c') }}
        />
      ))}
    </>
  )
}
