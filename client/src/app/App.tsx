import { lazy, type ReactNode, Suspense } from 'react';

import { FacilityPage } from '../features/facilities/FacilityPage';
import { FindParking } from '../features/facilities/FindParking';
import { MyBookings } from '../features/reservations/MyBookings';
import { HomePage } from '../features/site/HomePage';
import {
  AboutPage,
  AccountPage,
  AppPage,
  ContactPage,
  OwnersPage,
  PlatformPage,
} from '../features/site/InfoPages';
import { PrivacyPage, TermsPage } from '../features/site/LegalPages';
import { SystemStatus } from '../features/status/SystemStatus';
import { MyVehicles } from '../features/vehicles/MyVehicles';
import { useLanguage } from '../i18n/language';
import { Layout } from './Layout';
import { Link, usePath } from './router';

// Few visitors are administrators, so the others do not download this.
const AdminPage = lazy(async () => ({
  default: (await import('../features/admin/AdminPage')).AdminPage,
}));

const sitePages: Record<string, ReactNode> = {
  '/': <HomePage />,
  '/platform': <PlatformPage />,
  '/owners': <OwnersPage />,
  '/about': <AboutPage />,
  '/contact': <ContactPage />,
  '/app': <AppPage />,
  '/login': <AccountPage />,
  '/privacy': <PrivacyPage />,
  '/terms': <TermsPage />,
};
const toolPages: Record<string, ReactNode> = {
  '/parking': <FindParking />,
  '/bookings': <MyBookings />,
  '/vehicles': <MyVehicles />,
  '/admin': <AdminPage />,
  '/status': <SystemStatus />,
};
const FACILITY = /^\/parking\/([0-9a-f]+)$/;

function NotFound() {
  const { m } = useLanguage();
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-3xl font-bold">{m.app.notFound}</h1>
      <Link to="/" className="text-brand-ink font-semibold underline">
        {m.site.nav.home}
      </Link>
    </div>
  );
}

export function App() {
  // With or without a slash at the end, it is the same page.
  const path = usePath().replace(/(.)\/$/, '$1');
  const facilityId = FACILITY.exec(path)?.[1];
  const tool = facilityId ? <FacilityPage key={facilityId} id={facilityId} /> : toolPages[path];
  return (
    <Layout>
      {sitePages[path] ?? (
        <div className="mx-auto max-w-6xl px-4 py-8">
          <Suspense fallback={<p role="status">…</p>}>{tool ?? <NotFound />}</Suspense>
        </div>
      )}
    </Layout>
  );
}
