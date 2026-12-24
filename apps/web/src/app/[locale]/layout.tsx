import type { ReactNode } from 'react'
import { Inter, Space_Grotesk } from 'next/font/google'
import { notFound } from 'next/navigation'

import { Footer } from '@/components/nav/Footer'
import { Header } from '@/components/nav/Header'
import { getNavigation, getSiteSettings } from '@/lib/api'
import { hreflang, isLocale, locales } from '@/lib/i18n'

import '../globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<'/[locale]'> & { children: ReactNode }) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const [navigation, settings] = await Promise.all([getNavigation(), getSiteSettings()])

  return (
    <html
      lang={hreflang[locale]}
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Header locale={locale} navigation={navigation} settings={settings} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} settings={settings} />
      </body>
    </html>
  )
}
