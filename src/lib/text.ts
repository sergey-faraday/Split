/**
 * Text typed by people: one-line clean-up and names that look the same.
 *
 * Shared by the schemas of the contract, the forms and the labels of members, so the browser and
 * the server agree on what counts as an empty or a repeated name.
 *
 * @module lib/text
 */

/** Characters that take no part in reading: joiners, direction marks, variation selectors. */
const INVISIBLE = /[\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/gu

/**
 * Small letters and digits whose small or capital form is drawn like a Cyrillic letter: Latin
 * "C" in "Cаша" cannot be told from Russian "С". Every sign of `from` becomes the one below it.
 */
const LOOK_ALIKES = (() => {
  const from = "abcehkmoptxyαβεηικμνορτυχіѕјl103ё"
  const to = "авсенкмортхуавенiкмnортухisjiiозе"
  return new Map([...from].map((sign, i) => [sign, to[i]!]))
})()

/** Letters, digits, punctuation and symbols: anything a person can see. */
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u

/**
 * Turns pasted text into one line. Control characters and direction overrides become spaces:
 * PostgreSQL refuses `\0`, and an override could visually swap "from" and "to".
 */
export function cleanLine(text: string): string {
  return text
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/** Tells whether there is something to read. `\u200b` or a blank Hangul letter is not enough. */
export function hasVisibleText(text: string): boolean {
  return VISIBLE.test(text.replace(INVISIBLE, ""))
}

/**
 * Form in which names that look alike become equal: "Петя", "петя", "Петя\u200b" and "Пeтя" with
 * a Latin "e". It is rather too strict: a needless number is harmless, a mixed-up payer is not.
 */
export function lookOf(name: string): string {
  return name
    .normalize("NFKC")
    .replace(INVISIBLE, "")
    .toLowerCase()
    .replace(/./gu, (sign) => LOOK_ALIKES.get(sign) ?? sign)
    .replace(/\s+/g, " ")
    .trim()
}
