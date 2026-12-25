import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './portfolio.css'

const title = 'Rahul Raghunath Bodanki | ERP AI automation, consulting and product'
const description =
  'I find the costly step in an ERP process, design the AI that shortens it, and stay until the users trust it. See the work, the results and a tour by my AI guide.'

export const metadata: Metadata = {
  metadataBase: new URL('https://rahulraghunathb.vercel.app'),
  title,
  description,
  authors: [{ name: 'Rahul Raghunath Bodanki' }],
  icons: { icon: '/profile-linkedin.jpg', apple: '/profile-linkedin.jpg' },
  // The preview picture comes from app/opengraph-image.jpg.
  openGraph: { title, description, siteName: 'Rahul Raghunath Bodanki', type: 'website', url: '/' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
