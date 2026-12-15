'use client';
import { Shell, Empty } from '@/components/Shell';
import { useLanguage } from '@/components/SiteLanguage';
import { publicCopy } from '@/lib/public-copy';
export default function NotFound() {
  const { locale, href } = useLanguage();
  const c = publicCopy[locale].common;
  return (
    <Shell>
      <section className="section container">
        <Empty title={c.notFoundTitle}>{c.notFoundText}</Empty>
        <p>
          <a href={href('/')}>{c.home}</a>
        </p>
      </section>
    </Shell>
  );
}
