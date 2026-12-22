import type { Metadata } from 'next';
import './globals.css';
import { Provider } from '@/components/provider';
import { Shell } from '@/components/shell';
export const metadata: Metadata = {
  title: { default: 'EnerReach | Mapping Needs, Powering Communities', template: '%s | EnerReach' },
  description:
    'An evidence-led rural electrification workspace for Sabah, Malaysia. Explore published RE2 village data and preliminary renewable energy options.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
