import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Great_Vibes, Lato } from 'next/font/google'
import Navbar from '@/components/navigation/Navbar'
import BottomNav from '@/components/navigation/BottomNav'
import { I18nProvider } from '@/locale/I18nContext'
import { readHiddenPages } from '@/components/navigation/navItems'
import { palette } from '@/configs/palette'
import './globals.css'

// Loaded through next/font so dev (Turbopack) and production serve the same fonts; a CSS @import of Google Fonts is dropped in dev.
const cormorant = Cormorant_Garamond({
  weight: ['300', '400', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-cormorant',
})
const greatVibes = Great_Vibes({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-vibes' })
const lato = Lato({ weight: ['300', '400'], subsets: ['latin'], display: 'swap', variable: '--font-lato' })

export const metadata: Metadata = {
  title: 'Parima & Jinkawin  — Wedding Invitation',
  description: 'You are cordially invited to celebrate the wedding of Parima S and Jinkawin P',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: palette.paper,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const hiddenPages = readHiddenPages(process.env)

  return (
    <html lang="en" className={`${cormorant.variable} ${greatVibes.variable} ${lato.variable}`}>
      <body>
        <I18nProvider>
          <Navbar hiddenPages={hiddenPages} />
          {children}
          <BottomNav hiddenPages={hiddenPages} />
        </I18nProvider>
      </body>
    </html>
  )
}

