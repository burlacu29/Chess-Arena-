import './style.css';
import './mobile-pwa.css';
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: 'Chess Arena România',
  description: '3D chess, local matches and AI opponents',
  applicationName: 'Cesarena',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/pwa/icon-192.png',
    apple: '/pwa/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Cesarena', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#20150d',
};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="ro"><body suppressHydrationWarning>{children}</body></html>;
}
