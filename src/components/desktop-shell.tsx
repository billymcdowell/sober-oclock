import { ScreenHeader } from "@/components/app-shell"
import { GroupHeading } from "@/components/group-heading"

/**
 * The frame on a wide screen. The answer stays in view on the left, and the
 * drinks, the night and your details sit beside it in one column that scrolls.
 * There's no tab bar and nothing to swipe: everything is one look away.
 */
export function DesktopShell({ answer, children }: { answer: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="fixed inset-0 flex pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <section
        aria-labelledby="now-title"
        className="w-[clamp(22rem,30vw,28rem)] shrink-0 overflow-y-auto overscroll-contain border-r border-border"
      >
        <div className="px-8 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]">{answer}</div>
      </section>
      <div className="min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-16 px-10 pt-8 pb-[max(3rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </main>
  )
}

/** One part of the scrolling column, titled like a phone screen. Its groups go side by side when there's room. */
export function DesktopSection({
  id,
  title,
  subtitle,
  action,
  children,
}: {
  id: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="grid grid-cols-[minmax(0,1fr)]">
      <ScreenHeader level={2} id={`${id}-title`} title={title} subtitle={subtitle} action={action} />
      <GroupHeading value="h3">
        <div className="@container">{children}</div>
      </GroupHeading>
    </section>
  )
}

/** Two columns once the section is wide enough for both, else one above the other. */
export function Columns({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:grid-cols-2 @3xl:gap-6">{children}</div>
}
