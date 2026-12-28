import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Inter, Space_Grotesk } from 'next/font/google'
import { notFound } from 'next/navigation'

import { Footer } from '@/components/nav/Footer'
import { Header } from '@/components/nav/Header'
import { getNavigation, getSiteSettings } from '@/lib/api'
import { hreflang, isLocale, locales } from '@/lib/i18n'
import { OPEN_GRAPH_LOCALES } from '@/lib/seo/metadata'
import { siteURL } from '@/lib/site-url'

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

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const settings = await getSiteSettings()
  const siteName = settings.siteName[locale] || 'SpatialVerse'

  return {
    metadataBase: new URL(siteURL()),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description: settings.siteDescription[locale] ?? undefined,
    applicationName: siteName,
    openGraph: {
      siteName,
      locale: OPEN_GRAPH_LOCALES[locale],
      type: 'website',
    },
  }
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
        <Footer locale={locale} settings={settings} navigation={navigation} />
      </body>
    </html>
  )
}
