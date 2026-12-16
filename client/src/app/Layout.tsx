import { type ReactNode, useState } from 'react';

import { Logo } from '../components/Logo';
import type { Messages } from '../i18n/en';
import { type Language, useLanguage } from '../i18n/language';
import { Link, usePath } from './router';

type Name = keyof Messages['site']['nav'];
const pages: { name: Name; to: string }[] = [
  { name: 'home', to: '/' },
  { name: 'marketplace', to: '/parking' },
  { name: 'platform', to: '/platform' },
  { name: 'owners', to: '/owners' },
  { name: 'about', to: '/about' },
  { name: 'contact', to: '/contact' },
  { name: 'app', to: '/app' },
];
const languages: { language: Language; label: string }[] = [
  { language: 'en', label: 'English' },
  { language: 'kn', label: 'ಕನ್ನಡ' },
];
const focus = 'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2';

function LanguageChoice() {
  const { m, language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label={m.app.language} className="flex">
      {languages.map((each) => (
        <button
          key={each.language}
          type="button"
          lang={each.language}
          aria-pressed={each.language === language}
          onClick={() => {
            setLanguage(each.language);
          }}
          className={`aria-pressed:text-brand text-on-dark-muted min-h-11 cursor-pointer px-2 font-semibold ${focus}`}
        >
          {each.label}
        </button>
      ))}
    </div>
  );
}

function Header() {
  const { m } = useLanguage();
  const { nav } = m.site;
  const path = usePath();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => {
    setIsOpen(false);
  };
  const isCurrent = (to: string) => (to === '/' ? path === '/' : path.startsWith(to));
  const link = (to: string, text: string) => (
    <Link
      key={to}
      to={to}
      onClick={close}
      aria-current={isCurrent(to) ? 'page' : undefined}
      className={`aria-[current=page]:text-brand flex min-h-11 items-center font-semibold ${focus}`}
    >
      {text}
    </Link>
  );
  const mine = (
    <>
      {link('/bookings', m.app.nav.bookings)}
      {link('/vehicles', m.app.nav.vehicles)}
      {link('/login', nav.account)}
    </>
  );

  return (
    <header className="bg-dark text-on-dark">
      <a
        href="#content"
        className="bg-brand text-on-brand absolute -top-20 left-4 z-10 rounded-b-md p-3 font-semibold focus:top-0"
      >
        {nav.skip}
      </a>
      <div className="mx-auto flex max-w-6xl flex-col px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" onClick={close} aria-label="ParkUp" className={focus}>
            <Logo />
          </Link>
          <div className="hidden items-center gap-5 lg:flex">{mine}</div>
          <div className="flex items-center gap-2">
            <LanguageChoice />
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls="site-menu"
              onClick={() => {
                setIsOpen(!isOpen);
              }}
              className={`border-on-dark-muted min-h-11 cursor-pointer rounded-md border px-3 font-semibold lg:hidden ${focus}`}
            >
              {nav.menu}
            </button>
          </div>
        </div>
        <nav
          id="site-menu"
          aria-label={m.app.mainNav}
          className={`${isOpen ? 'flex' : 'hidden'} flex-col gap-x-6 pt-2 lg:flex lg:flex-row lg:flex-wrap lg:pt-0`}
        >
          {pages.map(({ name, to }) => link(to, nav[name]))}
          <div className="border-on-dark-muted mt-2 flex flex-col border-t pt-2 lg:hidden">
            {mine}
          </div>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  const { m } = useLanguage();
  const { nav, footer } = m.site;
  const columns = [
    {
      heading: footer.product,
      links: [
        ['/parking', nav.marketplace],
        ['/platform', nav.platform],
        ['/app', nav.app],
        ['/status', footer.status],
      ],
    },
    {
      heading: footer.company,
      links: [
        ['/about', nav.about],
        ['/owners', nav.owners],
        ['/contact', nav.contact],
        ['/admin', footer.admin],
      ],
    },
    {
      heading: footer.legal,
      links: [
        ['/privacy', footer.privacy],
        ['/terms', footer.terms],
      ],
    },
  ] as const;
  return (
    <footer className="bg-dark text-on-dark mt-12">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="text-on-dark-muted mt-3">{m.app.tagline}</p>
          <p className="text-on-dark-muted mt-1">{footer.made}</p>
        </div>
        {columns.map(({ heading, links }) => (
          <nav key={heading} aria-label={heading}>
            <p className="font-semibold">{heading}</p>
            <ul>
              {links.map(([to, text]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className={`text-on-dark-muted inline-flex min-h-11 items-center hover:underline ${focus}`}
                  >
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="border-ink-muted text-on-dark-muted border-t px-4 py-4 text-center text-sm">
        {m.site.demo}
      </p>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
