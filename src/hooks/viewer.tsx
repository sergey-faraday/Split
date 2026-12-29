"use client"
/**
 * Who the page was shown to. Cookies are common to all tabs: while a form is open in one of them,
 * another person may sign in from the next one. Every call of an action therefore carries the
 * mark of the reader, and the server refuses when somebody else is signed in by now.
 *
 * @module hooks/viewer
 */
import { createContext, useContext, type ReactNode } from "react"

const Viewer = createContext<string | null>(null)

/**
 * Tells the forms below who is looking at them. Another reader gets fresh forms: what one person
 * has typed is not offered to the next.
 *
 * @param props.mark - From `getUser`, `null` for an anonymous visitor.
 */
export function ViewerProvider({
  mark,
  children,
}: {
  mark: string | null
  children: ReactNode
}) {
  return (
    <Viewer key={mark} value={mark}>
      {children}
    </Viewer>
  )
}

/** Returns the mark of the reader. */
export const useViewer = () => useContext(Viewer)
