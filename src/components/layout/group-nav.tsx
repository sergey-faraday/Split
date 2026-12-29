"use client"
/**
 * Navigation inside a group: a capsule in the header from 768 px. On a phone the overview itself
 * leads to every section, and an arrow leads back.
 *
 * @module components/layout/group-nav
 */

import { cn } from "cn"
import { useLinkStatus } from "next/link"
import { useEffect, useState, type CSSProperties } from "react"
import { Link } from "@/components/ui/link"
import { paths } from "@/lib/paths"

/** Sections of a group. */
export type GroupTab = "summary" | "balances" | "expenses" | "members"

const TABS: { id: GroupTab; label: string; href: (id: string) => string }[] = [
  { id: "summary", label: "Обзор", href: paths.group },
  { id: "balances", label: "Балансы", href: paths.balances },
  { id: "expenses", label: "История", href: paths.expenses },
  { id: "members", label: "Участники", href: paths.members },
]

/** Section shown before this one. Every page renders its own header, so the thumb needs it. */
let previous = -1

/** Dot under a tapped section while its page takes noticeable time. */
function PendingDot() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <span
      aria-hidden
      className="absolute bottom-1 left-1/2 size-1 pending-hint rounded-full bg-foreground"
    />
  )
}

/** The capsule. Its white thumb slides from the section the person came from. */
export function GroupNav({ groupId, current }: { groupId: string; current?: GroupTab }) {
  const index = TABS.findIndex((tab) => tab.id === current)
  const [from] = useState(previous < 0 ? index : previous)
  useEffect(() => {
    previous = index
  }, [index])
  return (
    <nav
      aria-label="Разделы группы"
      className="relative isolate hidden w-94 shrink-0 grid-cols-4 rounded-full bg-muted p-1 md:grid lg:w-112"
    >
      {index >= 0 && (
        <span
          aria-hidden
          style={
            { "--from": `${from * 100}%`, "--to": `${index * 100}%` } as CSSProperties
          }
          className="absolute inset-y-1 left-1 -z-1 w-[calc(25%-2px)] translate-x-(--to) rounded-full bg-background shadow-soft transition-transform duration-(--duration-base) ease-in-out starting:translate-x-(--from)"
        />
      )}
      {TABS.map(({ id, label, href }) => (
        <Link
          key={id}
          href={href(groupId)}
          aria-current={id === current ? "page" : undefined}
          className={cn(
            "relative flex min-h-10 pressable items-center justify-center rounded-full text-sm font-semibold lg:text-[0.9375rem]",
            id !== current && "hover:bg-border"
          )}
        >
          {label}
          <PendingDot />
        </Link>
      ))}
    </nav>
  )
}
