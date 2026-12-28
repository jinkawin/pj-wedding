import Image from 'next/image'
import { useTranslation } from '@/locale/I18nContext'

type Person = 'bride' | 'groom'

const PORTRAITS: Record<Person, { src: string; alt: string }> = {
  bride: { src: '/bride.jpg', alt: 'Parima - Bride' },
  groom: { src: '/groom.jpg', alt: 'Jinkawin - Groom' },
}

const FACTS = ['family', 'born', 'education', 'work', 'hobbies'] as const

const headingClass = 'mb-1 text-sm font-semibold uppercase tracking-wider text-accent'

export default function ProfileCard({ person }: { person: Person }) {
  const { t } = useTranslation()
  const portrait = PORTRAITS[person]

  return (
    <div className="relative flex flex-col justify-between rounded-2xl border border-line bg-[#FAF4EB] p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8">
      <div className="space-y-6">
        <div className="relative mx-auto h-36 w-36 overflow-hidden rounded-full border-4 border-paper shadow-md sm:h-44 sm:w-44">
          <Image
            src={portrait.src}
            alt={portrait.alt}
            fill
            sizes="(max-width: 640px) 144px, 176px"
            className="object-cover"
            priority
          />
        </div>

        <div className="space-y-1 text-center">
          <span className="font-cormorant text-sm uppercase italic tracking-widest text-accent">
            {t(`about.${person}.role`)}
          </span>
          <h2 className="font-vibes text-3xl text-ink sm:text-4xl">{t(`about.${person}.name`)}</h2>
          <p className="font-cormorant text-xs uppercase tracking-wider text-muted">
            {t(`about.${person}.traits`)}
          </p>
        </div>

        <div className="mx-auto h-[1px] w-12 bg-line" />

        <div className="space-y-4 font-cormorant text-base leading-relaxed text-ink-soft">
          {FACTS.map((fact) => (
            <div key={fact}>
              <h3 className={headingClass}>{t(`about.profile.${fact}Title`)}</h3>
              <ul className="list-disc space-y-1 pl-5 marker:text-accent">
                {t(`about.${person}.${fact}`)
                  .split('\n')
                  .map((line) => (
                    <li key={line}>{line}</li>
                  ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className={headingClass}>{t('about.profile.mottoTitle')}</h3>
            <p className="rounded-lg border-l-2 border-accent bg-[#F5EDD6]/60 p-3 italic">
              {t(`about.${person}.motto`)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
