import { Fragment, use } from "react"
import { ChevronRight } from "lucide-react"

import { GroupHeading } from "@/components/group-heading"
import { cn } from "@/lib/utils"

/** A group's title, with an optional control beside it. */
function GroupTitle({ title, action }: { title?: React.ReactNode; action?: React.ReactNode }) {
  const level = use(GroupHeading)
  if (!title && !action) return null
  const style = "pb-0.5 font-semibold text-muted-foreground"
  return (
    <div className="flex min-h-11 items-end justify-between gap-3 px-1">
      {!title ? <span /> : level === "h3" ? <h3 className={style}>{title}</h3> : <h2 className={style}>{title}</h2>}
      {action}
    </div>
  )
}

/** A titled card holding anything, such as a form, lined up with the list groups beside it. */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("grid grid-cols-[minmax(0,1fr)] content-start gap-2", className)}>
      <GroupTitle title={title} action={action} />
      <div className="min-w-0 rounded-2xl bg-card px-5 py-5">{children}</div>
    </section>
  )
}

/** A titled group of rows on one rounded card, like a settings list. */
export function ListGroup({
  title,
  action,
  well = false,
  children,
  className,
}: {
  title?: React.ReactNode
  /** A small control beside the title, such as "Clear all". */
  action?: React.ReactNode
  /** Sunk into the surface, for a group inside a sheet. */
  well?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("grid grid-cols-[minmax(0,1fr)] content-start gap-2", className)}>
      <GroupTitle title={title} action={action} />
      <ul className={cn("grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl", well ? "bg-well" : "bg-card")}>
        {children}
      </ul>
    </section>
  )
}

/**
 * One row: an optional icon, a title and detail, and a value. With onClick it's
 * a button with a chevron, for rows that open a sheet or another screen.
 */
export function ListRow({
  icon,
  title,
  detail,
  value,
  onClick,
  label,
  tone,
}: {
  icon?: React.ReactNode
  title: React.ReactNode
  detail?: React.ReactNode
  value?: React.ReactNode
  onClick?: () => void
  /** The accessible name, when the visible text alone would be unclear. */
  label?: string
  /** "action" draws the title in ale, for a row that adds something. */
  tone?: "action"
}) {
  const body = (
    <>
      {icon ? (
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl bg-well text-lg font-extrabold tabular [&_svg]:size-5.5",
            tone === "action" && "bg-primary text-primary-foreground",
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className={cn("block font-semibold text-pretty", tone === "action" && "font-bold text-primary")}>
          {title}
        </span>
        {detail ? <span className="block text-muted-foreground text-pretty tabular">{detail}</span> : null}
      </span>
      {value ? (
        <span className="shrink-0 text-right text-lg font-extrabold tracking-tight whitespace-nowrap tabular">{value}</span>
      ) : null}
      {onClick ? <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
    </>
  )
  const row = "flex w-full min-h-16 items-center gap-3.5 px-4 py-3 text-left"
  return (
    <li className="not-first:border-t not-first:border-border">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className={cn(
            row,
            "touch-manipulation transition-colors outline-none select-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted",
          )}
        >
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  )
}

/**
 * Parts of a line joined with commas. Each part stays on one line unless it
 * alone is wider than the line, and keeps its comma when the line breaks.
 */
export function Parts({ parts }: { parts: string[] }) {
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? " " : ""}
      <span className="inline-block">
        {part}
        {i < parts.length - 1 ? "," : ""}
      </span>
    </Fragment>
  ))
}
