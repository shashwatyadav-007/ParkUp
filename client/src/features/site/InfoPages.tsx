import { LinkButton } from '../../components/LinkButton';
import { Notice } from '../../components/Notice';
import { useLanguage } from '../../i18n/language';
import { EnquiryForm } from '../enquiries/EnquiryForm';
import { Cards, PageHeader, Questions, Section, StateBadge, Steps } from './parts';
import { Plans } from './Plans';

const jump =
  'bg-brand text-on-brand focus-visible:outline-brand inline-flex min-h-11 items-center rounded-full px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2';

export function OwnersPage() {
  const { m } = useLanguage();
  const { owners, faq } = m.site;
  return (
    <>
      <PageHeader title={owners.title} text={owners.text}>
        <a href="#form" className={jump}>
          {owners.cta}
        </a>
      </PageHeader>
      <Section heading={owners.benefitsHeading}>
        <Cards items={owners.benefits} />
      </Section>
      <Section heading={owners.stepsHeading}>
        <Steps items={owners.steps} />
      </Section>
      <Section heading={owners.revenueHeading}>
        <p className="max-w-3xl">{owners.revenue}</p>
      </Section>
      <Section heading={faq.heading}>
        <Questions items={owners.faq} />
      </Section>
      <div id="form" className="max-w-3xl">
        <Section heading={owners.formHeading}>
          <EnquiryForm topic="OWNER" heading={owners.formHeading} messageLabel={owners.message} />
        </Section>
      </div>
    </>
  );
}

export function PlatformPage() {
  const { m } = useLanguage();
  const { platform } = m.site;
  return (
    <>
      <PageHeader title={platform.title} text={platform.text}>
        <a href="#form" className={jump}>
          {platform.cta}
        </a>
      </PageHeader>
      <Section heading={platform.featuresHeading}>
        <ul className="border-line bg-panel divide-line divide-y rounded-2xl border px-5">
          {platform.features.map(({ title, isReady }) => (
            <li key={title} className="flex items-center justify-between gap-4 py-3">
              {title} <StateBadge isReady={isReady} />
            </li>
          ))}
        </ul>
      </Section>
      <Plans />
      <div id="form" className="max-w-3xl">
        <Section heading={platform.formHeading}>
          <EnquiryForm
            topic="PLATFORM"
            heading={platform.formHeading}
            messageLabel={platform.message}
          />
        </Section>
      </div>
    </>
  );
}

export function AboutPage() {
  const { m } = useLanguage();
  const { about, nav } = m.site;
  const [first = '', ...others] = about.paragraphs;
  return (
    <>
      <PageHeader title={about.title} text={first} />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-10">
        {others.map((paragraph) => (
          <p key={paragraph} className="max-w-3xl text-lg">
            {paragraph}
          </p>
        ))}
        <LinkButton to="/contact">{nav.contact}</LinkButton>
      </div>
    </>
  );
}

export function ContactPage() {
  const { m } = useLanguage();
  const { contact } = m.site;
  return (
    <>
      <PageHeader title={contact.title} text={contact.text} />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="max-w-2xl">
          <EnquiryForm topic="CONTACT" heading={contact.title} messageLabel={contact.message} />
        </div>
      </div>
    </>
  );
}

export function AppPage() {
  const { m } = useLanguage();
  const { app } = m.site;
  return (
    <>
      <PageHeader title={app.heading} text={app.text} />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-10">
        <p className="max-w-3xl text-lg">{app.how}</p>
        <LinkButton to="/parking">{app.open}</LinkButton>
      </div>
    </>
  );
}

/** Honest until accounts exist: there is no form here that would not work. */
export function AccountPage() {
  const { m } = useLanguage();
  const { account } = m.site;
  return (
    <>
      <PageHeader title={account.title} text={account.text} />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-10">
        <Notice tone="info">{account.warning}</Notice>
        <div className="flex flex-wrap gap-3">
          <LinkButton to="/parking">{m.app.nav.find}</LinkButton>
          <LinkButton to="/bookings" look="secondary">
            {m.app.nav.bookings}
          </LinkButton>
          <LinkButton to="/vehicles" look="secondary">
            {m.app.nav.vehicles}
          </LinkButton>
        </div>
      </div>
    </>
  );
}
