import type { Metadata } from 'next'
import Link from 'next/link'
import InviteLinkForm from '@/app/admin/InviteLinkForm'

export const metadata: Metadata = {
  title: 'Admin — Invite links',
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink sm:px-6">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="space-y-4 text-center">
          <p className="font-cormorant text-caption uppercase italic tracking-[0.25em] text-muted">Admin</p>
          <h1 className="font-vibes text-display text-ink">Parima &amp; Jinkawin</h1>
          <nav aria-label="Admin">
            <ul className="flex justify-center">
              <li>
                <Link
                  href="/admin"
                  aria-current="page"
                  className="inline-flex min-h-[44px] items-center border-b border-accent font-cormorant text-xs font-semibold uppercase tracking-[0.14em] text-accent"
                >
                  Invite links
                </Link>
              </li>
            </ul>
          </nav>
        </header>

        <InviteLinkForm />
      </div>
    </main>
  )
}
