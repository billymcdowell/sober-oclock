import { createContext } from "react"

/**
 * The level of list group titles. On a phone each screen's title is the h1, so
 * they are h2. On the desktop layout they sit under a section's h2, so they are h3.
 */
export const GroupHeading = createContext<"h2" | "h3">("h2")
