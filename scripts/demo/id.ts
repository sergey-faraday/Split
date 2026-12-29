/**
 * Ids of the demo groups. Only the demo script creates such ids, so it can always tell its own
 * group from the groups that people have created by hand with a demo account.
 *
 * The last block is the number of the group: every reset creates the next one before it
 * deletes the previous one, so an old link answers 404 instead of showing something else.
 *
 * @module scripts/demo/id
 */

const PREFIX = "00000000-0000-4000-8000-"

/** The lowest and the highest id of a demo group. */
export const DEMO_IDS = [
  `${PREFIX}${"0".repeat(12)}`,
  `${PREFIX}${"f".repeat(12)}`,
] as const

/**
 * Id of the next demo group.
 *
 * @param last - The highest id in the database, if there is any.
 */
export function nextDemoId(last: string = DEMO_IDS[0]): string {
  const number = parseInt(last.slice(PREFIX.length), 16) + 1
  return PREFIX + number.toString(16).padStart(12, "0")
}
