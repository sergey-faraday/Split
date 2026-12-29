/**
 * Activity indicator.
 *
 * @module components/ui/spinner
 */

import { LoaderCircle } from "lucide-react"

/** Spins next to the text of a button. Decorative: the state is announced by the text. */
export function Spinner() {
  return <LoaderCircle aria-hidden className="animate-spin" />
}
