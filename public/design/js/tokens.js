/**
 * Design tokens as data: the pages show their names and values.
 *
 * @module tokens
 */

/** Groups of tokens from `tokens.json`. The same values for CSS are in `css/tokens.css`. */
export const tokens = await (await fetch("tokens.json")).json()
