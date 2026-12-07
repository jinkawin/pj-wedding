import Image from 'next/image'
import { useTranslation } from '@/locale/I18nContext'

type Person = 'bride' | 'groom'

const PORTRAITS: Record<Person, { src: string; alt: string }> = {
  bride: { src: '/bride.jpg', alt: 'Parima - Bride' },
  groom: { src: '/groom.jpg', alt: 'Jinkawin - Groom' },
}

const FACTS = ['family', 'born', 'education', 'work', 'hobbies'] as const

const headingClass = 'font-semibold text-[#C4714A] text-sm uppercase tracking-wider mb-1'

export default function ProfileCard({ person }: { person: Person }) {
  const { t } = useTranslation()
  const portrait = PORTRAITS[person]

  return (
    <div className="bg-[#FAF4EB] border border-[#E8DFC8] rounded-md p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow relative">
      <div className="space-y-6">
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 mx-auto rounded-full overflow-hidden border-4 border-[#FAF7F1] shadow-md">
          <Image src={portrait.src} alt={portrait.alt} fill className="object-cover" priority />
        </div>

        <div className="text-center space-y-1">
          <span className="font-cormorant italic text-[#C4714A] text-sm uppercase tracking-widest">
            {t(`about.${person}.role`)}
          </span>
          <h2 className="font-vibes text-3xl sm:text-4xl text-[#3B2A22]">{t(`about.${person}.name`)}</h2>
          <p className="font-cormorant text-xs text-[#A89070] uppercase tracking-wider">
            {t(`about.${person}.traits`)}
          </p>
        </div>

        <div className="w-12 h-[1px] bg-[#E0D8C8] mx-auto" />

        <div className="space-y-4 font-cormorant text-base text-[#5C4033] leading-relaxed">
          {FACTS.map((fact) => (
            <div key={fact}>
              <h3 className={headingClass}>{t(`about.profile.${fact}Title`)}</h3>
              <ul className="list-disc pl-5 space-y-1 marker:text-[#C4714A]">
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
            <p className="italic bg-[#F5EDD6]/60 p-3 rounded-sm border-l-2 border-[#C4714A]">
              {t(`about.${person}.motto`)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
