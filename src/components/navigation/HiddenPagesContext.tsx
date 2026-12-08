'use client'

import { createContext, useContext } from 'react'

const HiddenPagesContext = createContext<readonly string[]>([])

/** Hands the server's hidden pages to client components that link to or use another page. */
export function HiddenPagesProvider({ hiddenPages, children }: { hiddenPages: readonly string[]; children: React.ReactNode }) {
  return <HiddenPagesContext.Provider value={hiddenPages}>{children}</HiddenPagesContext.Provider>
}

export const usePageShown = (href: string) => !useContext(HiddenPagesContext).includes(href)
