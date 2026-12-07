import './globals.css'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { BRAND_NAME } from '@/lib/brand';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
})

export const metadata = {
  title: `${BRAND_NAME} — Smart Tax Filing Platform`,
  applicationName: BRAND_NAME,
  description: 'India\'s most trusted platform for ITR filing, tax optimization, and maximum refunds.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${plusJakarta.className} gradient-mesh antialiased`}>{children}</body>
    </html>
  )
}
