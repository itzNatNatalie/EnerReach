'use client';
import Link from 'next/link';
import { useApp } from '@/components/provider';
import { PageHead } from '@/components/common';
export default function More() {
  const { t } = useApp();
  return (
    <>
      <PageHead
        title={t('Explore EnerReach', 'Teroka EnerReach')}
        description={t(
          'Your tools for informed community energy decisions.',
          'Alat anda untuk keputusan tenaga komuniti bermaklumat.',
        )}
      />
      <div className="cards-grid">
        {[
          ['/ranking/', 'Priority ranking', 'Kedudukan keutamaan'],
          ['/assistant/', 'Energy assistant', 'Pembantu tenaga'],
          ['/impact/', 'Impact dashboard', 'Papan pemuka impak'],
          ['/sources/', 'Data & transparency', 'Data & ketelusan'],
        ].map(([href, en, ms]) => (
          <Link className="panel panel-body table-link" key={href} href={href}>
            {t(en, ms)}
          </Link>
        ))}
      </div>
    </>
  );
}
