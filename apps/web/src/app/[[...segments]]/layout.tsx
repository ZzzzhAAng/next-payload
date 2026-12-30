import { Geist, Geist_Mono } from 'next/font/google'
import { SiteHeader, SiteFooter } from '@/components/SiteLayout'

import { getSiteSettings } from '@/lib/api'
import { isLanguage } from '@repo/types/page'
import '../globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export default async function RootLayout({ children, params }: LayoutProps<'/[[...segments]]'>) {
  const prefix = (await params).segments?.[0]
  const lang = isLanguage(prefix) ? prefix : 'zh'
  const settings = await getSiteSettings(lang)

  return (
    <html
      lang={lang === 'en' ? 'en' : process.env.SITE_LANGUAGE || 'zh-CN'}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader settings={settings} lang={lang} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} lang={lang} />
      </body>
    </html>
  )
}
