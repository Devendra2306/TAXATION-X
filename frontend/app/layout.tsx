import './globals.css'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { BRAND_NAME } from '@/lib/brand';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
})

export const metadata = {
  title: `${BRAND_NAME} — Tax & Compliance Services`,
  applicationName: BRAND_NAME,
  description: 'Prepare your income tax return, compare tax regimes, and explore GST and compliance services with TAXVA.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${plusJakarta.className} gradient-mesh antialiased`}>{children}</body>
    </html>
  )
}
