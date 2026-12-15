import type { Metadata } from 'next';
import './globals.css';
import { SiteLanguage } from '@/components/SiteLanguage';
export const metadata: Metadata = {
  title: { default: 'OZQARA — Strength that finds its voice.', template: '%s · OZQARA' },
  description:
    'A digital magazine about people, new beginnings and stories that endure. Free reading and connections through shared interests.',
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
