import type { Metadata } from 'next'
import './portfolio.css'

const title = 'Rahul Raghunath Bodanki | Strategy, product and AI'
const description =
  'From a first conversation with a customer to a working product. Explore my work in enterprise AI, voice, satellite analytics and developer tools.'

export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: 'Rahul Raghunath Bodanki' }],
  icons: { icon: '/profile-linkedin.jpg', apple: '/profile-linkedin.jpg' },
  openGraph: { title, description, siteName: 'Rahul Raghunath Bodanki', type: 'website' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
