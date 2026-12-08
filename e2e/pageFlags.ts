import path from 'node:path'
import { loadEnvConfig } from '@next/env'
import { readHiddenPages, visibleNavItems } from '../src/components/navigation/navItems'
import en from '../src/locale/en/translations.json'

// The same env files `next dev` reads, so the tests expect the pages the server actually shows.
loadEnvConfig(path.resolve(__dirname, '..'), true)

export const HIDDEN_PAGES = readHiddenPages(process.env)
export const VISIBLE = visibleNavItems(HIDDEN_PAGES)

export const isHidden = (href: string) => HIDDEN_PAGES.includes(href)
export const hiddenReason = (href: string) => `${href} is turned off by its DISABLE_PAGE_* or ENABLE_PAGE_* flag`

/** The English menu label for a nav item key such as 'nav.home'. */
export const navLabel = (key: string) => en.nav[key.replace('nav.', '') as keyof typeof en.nav]
