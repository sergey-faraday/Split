"use client"
/**
 * Owner of the transfer dialog on a page. Every button of the plan opens the same dialog.
 *
 * The host stands above the blocks that appear and disappear with the plan. A mark whose answer
 * was lost therefore survives a refresh of the page: the next press of any button returns to it,
 * and its key keeps the second attempt from becoming a second record.
 *
 * @module components/domain/transfer/transfer-host
 */

import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useAction } from "@/hooks/use-action"
import { announce } from "@/lib/announce"
import { markTransfer } from "@/server/actions/ledger"
import type { TransferContext, TransferPreset } from "./transfer-context"

/** Loads the dialog ahead of the click: most visits to a page never need it. */
export const loadTransferDialog = () =>
  import("./transfer-dialog").then((module) => module.TransferDialog)
const TransferDialog = dynamic(loadTransferDialog, { ssr: false })

/** One filling of the form, from opening to saving. */
interface Form {
  /** Counts openings: each one starts with fresh fields and a fresh key. */
  opening: number
  preset?: TransferPreset
  /** Newest transfer the person could see when the form opened. */
  lastSeen: string | null
}

const OpenTransfer = createContext<((preset?: TransferPreset) => void) | null>(null)

/** Returns the function that opens the dialog, with a plan row or empty. */
export function useOpenTransfer(): (preset?: TransferPreset) => void {
  const open = useContext(OpenTransfer)
  if (!open) throw new Error("TransferButton needs TransferHost above it")
  return open
}

/** Keeps the dialog and the state of its request. */
export function TransferHost({
  context,
  children,
}: {
  context: TransferContext
  children: ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Form | null>(null)
  const save = useAction(markTransfer, () => {
    setOpen(false)
    announce("Перевод отмечен, балансы пересчитаны")
  })

  // A refusal means that the page is out of date. The form goes on with the current plan.
  const { error } = save
  useEffect(() => {
    if (error) router.refresh()
  }, [error, router])

  const start = (preset?: TransferPreset) => {
    if (!save.pending && !save.lost) {
      save.reset()
      setForm((last) => ({
        opening: (last?.opening ?? 0) + 1,
        preset,
        lastSeen: context.lastSeen,
      }))
    }
    setOpen(true)
  }

  const close = () => {
    // The native dialog reports a close that this function itself has started.
    if (!open) return
    setOpen(false)
    // The record may have been saved: then the page behind the dialog is out of date.
    if (save.lost) router.refresh()
  }

  return (
    <OpenTransfer value={start}>
      {children}
      {form && (
        <TransferDialog
          key={form.opening}
          open={open}
          onClose={close}
          context={context}
          preset={form.preset}
          lastSeen={form.lastSeen}
          save={save}
        />
      )}
    </OpenTransfer>
  )
}
