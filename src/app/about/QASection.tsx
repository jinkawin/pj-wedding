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
    <div className="bg-[#FAF4EB] border border-[#E8DFC8] rounded-md p-6 sm:p-10 space-y-8 shadow-sm">
      <div className="text-center space-y-2">
        <span className="font-cormorant italic text-[#C4714A] text-sm uppercase tracking-widest">
          {t('about.story.category')}
        </span>
        <h2 className="font-vibes text-4xl text-[#3B2A22]">{t('about.story.title')}</h2>
        <div className="w-12 h-[1px] bg-[#E0D8C8] mx-auto" />
      </div>

      <ol className="space-y-4 font-cormorant">
        {QUESTIONS.map((question, index) => (
          <li key={question} className="bg-[#FAF7F1] p-4 sm:p-5 rounded border border-[#E8DFC8]/80 space-y-3">
            <h3 className="font-semibold text-[#3B2A22] text-lg leading-snug">
              <span className="text-[#C4714A] mr-2">{index + 1}.</span>
              {t(`about.story.qa.${question}.question`)}
            </h3>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-base text-[#5C4033] leading-relaxed">
              {PEOPLE.map((person) => (
                <div key={person} className="border-l-2 border-[#C4714A]/60 pl-3">
                  <dt className="text-sm font-semibold uppercase tracking-wider text-[#C4714A]">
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
