import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'OZQARA — Força que encontra voz.', template: '%s · OZQARA' },
  description:
    'Uma revista digital sobre pessoas, recomeços e histórias que continuam. Leitura gratuita e conexões por assunto.',
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  );
}
