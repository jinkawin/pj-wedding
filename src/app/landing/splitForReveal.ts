import type { Locale } from '@/locale/locales'

/** A word that stays on one line, in the pieces that appear one by one. */
export type RevealWord = { pieces: string[]; hasSpaceAfter: boolean }

/** Scripts whose characters stand alone. Others join letters or stack marks on them, so cutting a word breaks it. */
const STANDALONE_LETTERS = /^[\p{Script=Latin}\p{Script=Han}\p{Script=Common}]*$/u

const WORD_JOINER = '⁠'

/** Thai and Lao write without spaces, so the browser finds their words; one that cannot gets the whole phrase. */
const wordsWithin = (phrase: string, locale: Locale) => {
  if (typeof Intl.Segmenter === 'undefined') return [phrase]

  return Array.from(new Intl.Segmenter(locale, { granularity: 'word' }).segment(phrase)).reduce<string[]>(
    (words, { segment, isWordLike }) => {
      const previous = words.at(-1)
      const belongsToPrevious = previous !== undefined && (!isWordLike || previous.endsWith(WORD_JOINER))

      return belongsToPrevious ? [...words.slice(0, -1), previous + segment] : [...words, segment]
    },
    [],
  )
}

/** Cuts a line for the opening's blur-in: letter by letter where the script allows it, word by word where not. */
export const splitForReveal = (text: string, locale: Locale): RevealWord[] => {
  const phrases = text.split(/\s+/).filter(Boolean)
  const isByLetter = STANDALONE_LETTERS.test(text)

  return phrases.flatMap((phrase, phraseIndex) => {
    const words = isByLetter ? [Array.from(phrase)] : wordsWithin(phrase, locale).map((word) => [word])

    return words.map((pieces, index) => ({
      pieces,
      hasSpaceAfter: index === words.length - 1 && phraseIndex < phrases.length - 1,
    }))
  })
}
