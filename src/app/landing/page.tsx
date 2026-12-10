import { redirect } from 'next/navigation'

/** The envelope opens on the home address; this older address leads there. */
export default function LandingPage() {
  redirect('/')
}
