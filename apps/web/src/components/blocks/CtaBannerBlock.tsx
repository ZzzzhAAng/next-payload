import type { CtaBannerBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { ContactDialog } from '@/components/contact/ContactDialog'
import { localePath } from '@/lib/i18n'

export function CtaBannerBlock({ block, locale }: { block: CtaBannerBlockDTO; locale: Locale }) {
  const accent = block.heading.match(/空间智能$|spatial intelligence$/i)?.[0]
  const email = block.buttonHref.match(/^mailto:([^?]+)$/i)?.[1]
  const buttonClass = 'primary-button mt-9 font-semibold'
  return (
    <section className="bg-white px-5 pt-10 md:px-[4.5%] md:pt-[4.5vw]">
      <div className="relative isolate flex min-h-[440px] items-center justify-center overflow-hidden rounded-t-hero bg-indigo-50 px-9 py-10 text-center md:min-h-[75vh]">
        {block.backgroundImage && (
          <Image
            src={block.backgroundImage.url}
            alt={block.backgroundImage.alt}
            fill
            sizes="91vw"
            className="-z-10 object-cover object-bottom"
          />
        )}
        <div className="max-w-[522px]">
          <h2 className="font-heading text-[clamp(32px,10.8vw,42px)] leading-[1.15] font-bold tracking-[-0.02em] wrap-anywhere md:text-[64px]">
            {accent ? (
              <>
                {block.heading.slice(0, -accent.length)}
                <span className="block bg-linear-to-r from-[#a855f7] to-[#4f46e5] bg-clip-text text-transparent">
                  {accent}
                </span>
              </>
            ) : (
              block.heading
            )}
          </h2>
          {block.subheading && (
            <p className="mt-5 text-base leading-[1.6] text-soft md:text-lg">{block.subheading}</p>
          )}
          {email ? (
            <ContactDialog
              label={block.buttonLabel}
              heading={block.buttonLabel}
              locale={locale}
              email={email}
              phone={null}
              className={buttonClass}
            />
          ) : (
            <Link href={localePath(locale, block.buttonHref)} className={buttonClass}>
              {block.buttonLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
