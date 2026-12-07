import { notFound } from 'next/navigation'
import { readHiddenPages } from '@/components/navigation/navItems'

/** A layout that shows the not-found page when the page's DISABLE_PAGE_* flag is "true". */
export function pageGate(href: string) {
  return function PageGate({ children }: { children: React.ReactNode }) {
    if (readHiddenPages(process.env).includes(href)) notFound()

    return children
  }
}
