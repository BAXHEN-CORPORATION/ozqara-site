import type { Metadata } from 'next';
import './globals.css';
import { SiteLanguage } from '@/components/SiteLanguage';
export const metadata: Metadata = {
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteLanguage>{children}</SiteLanguage>
      </body>
    </html>
  );
}
