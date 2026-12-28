import { useTranslation } from '@/locale/I18nContext'

const QUESTIONS = [
  'firstMet',
  'gotCloser',
  'animal',
  'theOne',
  'future',
  'fear',
  'island',
  'otherJob',
  'tools',
  'outfit',
  'message',
] as const

const PEOPLE = ['bride', 'groom'] as const

export default function QASection() {
  const { t } = useTranslation()

  return (
    <div className="space-y-8 rounded-2xl border border-line bg-[#FAF4EB] p-6 shadow-sm sm:p-10">
      <div className="space-y-2 text-center">
        <span className="font-cormorant text-sm uppercase italic tracking-widest text-accent">
          {t('about.story.category')}
        </span>
        <h2 className="font-vibes text-4xl text-ink">{t('about.story.title')}</h2>
        <div className="mx-auto h-[1px] w-12 bg-line" />
      </div>

      <ol className="space-y-4 font-cormorant">
        {QUESTIONS.map((question, index) => (
          <li key={question} className="space-y-3 rounded-xl border border-line/80 bg-paper p-4 sm:p-5">
            <h3 className="text-lg font-semibold leading-snug text-ink">
              <span className="mr-2 text-accent">{index + 1}.</span>
              {t(`about.story.qa.${question}.question`)}
            </h3>
            <dl className="grid grid-cols-1 gap-3 text-base leading-relaxed text-ink-soft md:grid-cols-2">
              {PEOPLE.map((person) => (
                <div key={person} className="border-l-2 border-accent/60 pl-3">
                  <dt className="text-sm font-semibold uppercase tracking-wider text-accent">
                    {t(`about.story.${person}Label`)}
                  </dt>
                  <dd>{t(`about.story.qa.${question}.${person}`)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </div>
  )
}
