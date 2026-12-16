import { Notice } from '../../components/Notice';
import { useLanguage } from '../../i18n/language';

interface LegalText {
  title: string;
  parts: { heading: string; text: string }[];
}

// Facts about what the software does. They are in English only, and not legal advice.
const privacy: LegalText = {
  title: 'Privacy',
  parts: [
    {
      heading: 'What is stored',
      text: 'Your saved vehicles (registration number, type and model), your bookings, and the name, email, mobile number and message that you send through a form. A booking shows where you plan to be, so we treat it as personal.',
    },
    {
      heading: 'Cookies and browser storage',
      text: 'One cookie, parkup_guest, links this browser to your bookings for 30 days. Your choice of language is kept in this browser. There is no advertising or tracking.',
    },
    {
      heading: 'Your location',
      text: 'Your browser asks before sharing it. It is sent to the server only to sort the search results by distance, and is neither saved nor written to the log.',
    },
    {
      heading: 'Who can see it',
      text: 'You, in this browser, and ParkUp administrators. The links to OpenStreetMap open another website, which has its own rules.',
    },
    {
      heading: 'Not decided yet',
      text: 'How long old bookings and messages are kept, and how to ask for their removal. Until then, use the contact form.',
    },
  ],
};
const terms: LegalText = {
  title: 'Terms',
  parts: [
    {
      heading: 'A demonstration',
      text: 'ParkUp is in development. The parking places shown do not exist, and a booking gives you no right to park anywhere.',
    },
    {
      heading: 'No payment',
      text: 'Amounts are estimates. ParkUp charges nothing and asks for no card or bank details.',
    },
    {
      heading: 'Bookings',
      text: 'A held slot is released after five minutes unless you confirm it. You can cancel until the booking starts.',
    },
  ],
};

function LegalPage({ title, parts }: LegalText) {
  const { language } = useLanguage();
  return (
    <article lang="en" className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-10">
      <h1 className="text-4xl font-bold">{title}</h1>
      <Notice tone="info">
        Draft. It describes what the software does today and has not been checked by a lawyer.
        {language === 'kn' && <span lang="kn"> ಈ ಪುಟ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತ್ರ ಇದೆ.</span>}
      </Notice>
      {parts.map(({ heading, text }) => (
        <section key={heading}>
          <h2 className="text-xl font-bold">{heading}</h2>
          <p className="mt-1">{text}</p>
        </section>
      ))}
    </article>
  );
}

export const PrivacyPage = () => <LegalPage {...privacy} />;
export const TermsPage = () => <LegalPage {...terms} />;
