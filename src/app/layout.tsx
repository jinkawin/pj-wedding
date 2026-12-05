import type { Metadata, Viewport } from 'next'
import Navbar from '@/components/navigation/Navbar'
import BottomNav from '@/components/navigation/BottomNav'
import { I18nProvider } from '@/locale/I18nContext'
import { palette } from '@/configs/palette'
import './globals.css'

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
  return (
    <html lang="en">
      <body>
        <I18nProvider>
          <Navbar />
          {children}
          <BottomNav />
        </I18nProvider>
      </body>
    </html>
  )
}

