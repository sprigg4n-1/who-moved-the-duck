import { Button } from '../components/Button'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'

const GITHUB_URL = 'https://github.com/sprigg4n-1/who-moved-the-duck/issues'

/** Що гра знає про гравця і як це видалити. Звичайний текст на аркуші. */
export function PrivacyScreen() {
  const goHome = useRoute((state) => state.goHome)
  const t = texts.privacy
  return (
    <main className="flex min-h-dvh justify-center px-4 py-8">
      <article className="paper h-fit w-full max-w-2xl rounded-sm px-5 py-6 text-ink sm:px-8">
        <h1 className="font-display text-3xl font-extrabold">{t.title}</h1>
        <p className="mt-1 text-sm opacity-70">{t.updated}</p>
        {t.sections.map((section) => (
          <section key={section.heading} className="mt-5">
            <h2 className="text-xl font-bold">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-2 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <p className="mt-6">
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="font-bold text-stamp underline">
            {t.contact}
          </a>
        </p>
        <Button onClick={goHome} className="mt-6">
          {t.back}
        </Button>
      </article>
    </main>
  )
}
