import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Google_Sans, Great_Vibes } from 'next/font/google'
import Navbar from '@/components/navigation/Navbar'
import BottomNav from '@/components/navigation/BottomNav'
import { I18nProvider } from '@/locale/I18nContext'
import { BackgroundMusicProvider } from '@/components/BackgroundMusic'
import { readHiddenPages } from '@/components/navigation/navItems'
import { readInviteCookie } from '@/libs/inviteCookie'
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
// The Thai pages' font, Latin letters and digits included (globals.css). The opsz axis picks the Google Sans Text
// design at body sizes. Not preloaded: English pages draw their text with Cormorant, so they never fetch it.
const googleSans = Google_Sans({
  weight: 'variable',
  axes: ['opsz'],
  subsets: ['thai', 'latin'],
  display: 'swap',
  preload: false,
  variable: '--font-google-sans',
})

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const hiddenPages = readHiddenPages(process.env)
  // Rendered on the server, so an elder guest never sees the small-text site first (globals.css draws the mode).
  const invite = await readInviteCookie()

  return (
    <html
      lang="en"
      data-elder={invite?.elder ? '' : undefined}
      className={`${cormorant.variable} ${greatVibes.variable} ${googleSans.variable}`}
    >
      <body>
        <I18nProvider>
          <BackgroundMusicProvider>
            <Navbar hiddenPages={hiddenPages} />
            {children}
            <BottomNav hiddenPages={hiddenPages} />
          </BackgroundMusicProvider>
        </I18nProvider>
      </body>
    </html>
  )
}

