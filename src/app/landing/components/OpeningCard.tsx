import { OPENING_TIMELINE } from '@/app/landing/openingTimeline'
import { useWeddingDateText } from '@/hooks/useWeddingDateText'
import { useTranslation } from '@/locale/I18nContext'
import RevealText from './RevealText'
import styles from './openingCard.module.css'

type OpeningCardProps = {
  guestName: string | null
  /** The envelope is open, so the card may start telling its story. */
  isTelling: boolean
}

/** The welcome marks its large words with asterisks: "You're *cordially* invited". */
const splitWelcome = (welcome: string) => {
  const [lead, large, rest] = welcome.split('*').map((part) => part.trim())

  return { lead, large, rest }
}

function Story({ guestName }: { guestName: string | null }) {
  const { t } = useTranslation()
  const { dateText, timeText } = useWeddingDateText()
  const { lead, large, rest } = splitWelcome(t('invitation.welcome'))
  const { welcomeAt, namesAt, dateAt } = OPENING_TIMELINE

  return (
    <>
      <div className={`${styles.words} ${styles.welcome} font-cormorant`}>
        {guestName && (
          <RevealText text={t('invitation.dear', { name: guestName })} className={styles.greeting} atMs={welcomeAt} />
        )}
        {lead && <RevealText text={lead} className={styles.small} atMs={welcomeAt} />}
        <RevealText text={large} className={styles.large} atMs={welcomeAt} />
        {rest && <RevealText text={rest} className={styles.small} atMs={welcomeAt} />}
      </div>

      <div className={`${styles.words} font-cormorant`}>
        <RevealText text={t('invitation.gettingMarried')} className={styles.small} atMs={namesAt} />
        <div className={`${styles.names} font-vibes`}>
          <RevealText text={t('invitation.bride')} className={styles.bride} atMs={namesAt} />
          <RevealText text={t('invitation.and')} className={styles.and} atMs={namesAt} />
          <RevealText text={t('invitation.groom')} className={styles.groom} atMs={namesAt} />
        </div>
        <RevealText text={dateText} className={styles.date} atMs={dateAt} />
        <RevealText text={timeText} className={styles.date} atMs={dateAt} />
      </div>
    </>
  )
}

/**
 * The card inside the envelope: it invites the guest, then shows the couple's names as a wreath grows around them.
 * Screen readers skip it, since the overview page that follows says the same.
 */
export default function OpeningCard({ guestName, isTelling }: OpeningCardProps) {
  return (
    <div aria-hidden="true" className={styles.card} data-telling={isTelling ? '' : undefined} data-testid="opening-card">
      <div className={styles.wreath}>
        <div className={styles.wreathWindow}>
          <div className={styles.wreathArt} />
        </div>
      </div>
      {isTelling && <Story guestName={guestName} />}
    </div>
  )
}
