import type { ContactFormBlockDTO, Locale } from '@repo/types'

import { ContactDialog } from '@/components/contact/ContactDialog'
import { getSiteSettings } from '@/lib/api'

export async function ContactFormBlock({
  block,
  locale,
}: {
  block: ContactFormBlockDTO
  locale: Locale
}) {
  const settings = await getSiteSettings()

  return (
    <section className="mx-auto max-w-3xl px-6 py-12 text-center">
      <h2 className="font-heading text-3xl font-bold text-heading">{block.heading}</h2>
      {block.description ? (
        <p className="mt-4 text-muted">{block.description}</p>
      ) : null}
      <div className="mt-8">
        <ContactDialog
          label={block.buttonLabel}
          heading={block.heading}
          locale={locale}
          email={settings.email}
          phone={settings.phone}
        />
      </div>
    </section>
  )
}
