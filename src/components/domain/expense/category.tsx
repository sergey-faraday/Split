/**
 * Icons and colours of the expense categories.
 *
 * @module components/domain/expense/category
 */

import {
  Car,
  House,
  Shapes,
  ShoppingBag,
  Ticket,
  Utensils,
  type LucideIcon,
} from "lucide-react"
import { Disc, DISC_TONES } from "@/components/ui/disc"
import { CATEGORY_IDS, type CategoryId } from "@/contract/categories"

/** Icon of every category. */
export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  food: Utensils,
  transport: Car,
  lodging: House,
  fun: Ticket,
  shopping: ShoppingBag,
  other: Shapes,
}

/** Colour of a category in the chart. The value lands in `--slice`. */
export const categoryColor = (id: CategoryId) => `var(--${id})`

/** Circle with the icon of a category. */
export function CategoryDisc({ id, size }: { id: CategoryId; size?: "sm" }) {
  const Icon = CATEGORY_ICONS[id]
  return (
    <Disc tone={DISC_TONES[CATEGORY_IDS.indexOf(id)]} size={size}>
      <Icon />
    </Disc>
  )
}
