import { Link } from '../../app/router';
import { LinkButton } from '../../components/LinkButton';
import { Notice } from '../../components/Notice';
import { useLanguage } from '../../i18n/language';
import { localityName, PLACES } from '../facilities/localities';
import { CarParkPicture } from './CarParkPicture';
import { HeroSearch } from './HeroSearch';
import { Cards, Questions, Section, Steps } from './parts';
import { Plans } from './Plans';

export function HomePage() {
  const { m, language } = useLanguage();
  const { hero, benefits, how, app, owners, platform, testimonials, faq, demo } = m.site;
  return (
    <>
      <div className="bg-dark text-on-dark">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-2 lg:py-16">
          <div className="flex flex-col gap-6">
            <h1 className="text-4xl leading-tight font-bold lg:text-5xl">{hero.title}</h1>
            <p className="text-on-dark-muted text-lg">{hero.text}</p>
            <HeroSearch />
            <div>
              <p className="mb-2 font-semibold">{hero.popular}</p>
              <ul className="flex flex-wrap gap-x-5">
                {PLACES.slice(0, 6).map(({ name }) => (
                  <li key={name}>
                    <Link
                      to={`/parking?locality=${encodeURIComponent(name)}`}
                      className="text-brand focus-visible:outline-brand inline-flex min-h-11 items-center font-semibold underline focus-visible:outline-2"
                    >
                      {localityName(name, language)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <CarParkPicture label={hero.picture} />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <Notice tone="info">{demo}</Notice>
      </div>
      <Section heading={benefits.heading}>
        <Cards items={benefits.items} />
      </Section>
      <Section heading={how.heading}>
        <Steps items={how.steps} />
      </Section>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 md:grid-cols-2">
        {[
          { to: '/owners', title: owners.title, text: owners.text, link: m.site.nav.owners },
          {
            to: '/platform',
            title: platform.title,
            text: platform.text,
            link: m.site.nav.platform,
          },
        ].map(({ to, title, text, link }) => (
          <section
            key={to}
            className="bg-dark text-on-dark flex flex-col items-start gap-4 rounded-2xl p-8"
          >
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="text-on-dark-muted">{text}</p>
            <div className="mt-auto">
              <LinkButton to={to}>{link}</LinkButton>
            </div>
          </section>
        ))}
      </div>
      <Plans />
      <Section heading={app.heading}>
        <p className="text-ink-muted max-w-3xl">{app.text}</p>
        <div>
          <LinkButton to="/app" look="secondary">
            {app.link}
          </LinkButton>
        </div>
      </Section>
      <Section heading={testimonials.heading}>
        <Notice tone="info">{testimonials.note}</Notice>
        <ul className="grid gap-4 sm:grid-cols-3">
          {testimonials.items.map(({ text, who }) => (
            <li key={text}>
              <figure className="border-line bg-panel h-full rounded-2xl border border-dashed p-6">
                <blockquote className="font-display text-lg">“{text}”</blockquote>
                <figcaption className="text-ink-muted mt-3 text-sm">{who}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Section>
      <Section heading={faq.heading}>
        <Questions items={faq.items} />
      </Section>
    </>
  );
}
