"use client"
/**
 * Button that opens the transfer dialog of the page.
 *
 * @module components/domain/transfer/transfer-button
 */

import type { ReactNode } from "react"
import { Button, TextButton } from "@/components/ui/button"
import type { TransferPreset } from "./transfer-context"
import { loadTransferDialog, useOpenTransfer } from "./transfer-host"

/**
 * Opens the form of a transfer. Needs `TransferHost` above.
 *
 * @param props.preset - Plan row to mark. Without it the person chooses the sides themselves.
 */
export function TransferButton({
  preset,
  look = "button",
  children,
  ...props
}: {
  preset?: TransferPreset
  look?: "button" | "link"
  children: ReactNode
} & Pick<Parameters<typeof Button>[0], "variant" | "size" | "className">) {
  const open = useOpenTransfer()
  const events = {
    onPointerEnter: () => void loadTransferDialog(),
    onClick: () => open(preset),
  }
  if (look === "link") return <TextButton {...events}>{children}</TextButton>
  return (
    <Button {...events} {...props}>
      {children}
    </Button>
  )
}
