import type { InfoTopic } from "@/lib/info"

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
      <span className="text-xl leading-6 font-extrabold text-primary tabular">{n}</span>
      <div className="grid gap-1">
        <p className="font-bold text-foreground">{title}</p>
        <div className="text-muted-foreground">{children}</div>
      </div>
    </li>
  )
}

const Formula = ({ children }: { children: React.ReactNode }) => (
  <code className="block rounded-lg bg-well px-3 py-2 font-sans text-base break-words whitespace-normal text-foreground tabular">
    {children}
  </code>
)

/** The background on one topic, for its sheet. */
export function InfoBody({ topic }: { topic: InfoTopic }) {
  switch (topic) {
    case "steps":
      return (
        <ol className="grid gap-5">
          <Step n={1} title="Add up the pure alcohol">
            <Formula>alcohol mL = number × glass mL × strength % ÷ 100</Formula>
          </Step>
          <Step n={2} title="Turn it into standard drinks">
            A standard drink is 10 g of alcohol, and alcohol weighs 0.79 g per mL, so one is 12.66 mL.
          </Step>
          <Step n={3} title="Estimate your body water">
            <Formula>men: 2.447 − 0.09516 × age + 0.1074 × cm + 0.3362 × kg</Formula>
            <Formula>women: 2.097 + 0.1069 × cm + 0.2466 × kg</Formula>
            <span className="mt-1.5 block">In litres. Age, height and weight count in whole numbers.</span>
          </Step>
          <Step n={4} title="Take off what you've burned">
            Everyone clears 7.9 g, or 10 mL, of alcohol an hour, counted from your first drink.
          </Step>
          <Step n={5} title="Work out your BAC">
            <Formula>BAC % = 100 × (alcohol left × 0.79) ÷ (body water ÷ 0.8157)</Formula>
            Blood is 81.57% water. The result is rounded to three decimals.
            <span className="mt-1.5 block">
              Set to breath, it's shown in µg per 100 mL of breath, at the 2,300 to 1 ratio UK law uses, so 0.08% is
              35 µg.
            </span>
          </Step>
          <Step n={6} title="Count down to 0.08%">
            The alcohol above 0.08%, burned at 10 mL an hour, rounded up to the next minute.
          </Step>
        </ol>
      )
    case "limits":
      return (
        <div className="grid gap-3 text-lg text-muted-foreground">
          <p>
            Food, medication, health, tiredness, how fast you drank and your own liver all change your real BAC. Two
            people with the same numbers can be very different.
          </p>
          <p>
            This counts down to the limit in England, Wales and Northern Ireland: 80 mg per 100 mL of blood (0.08%),
            or 35 µg per 100 mL of breath. Scotland's is lower, at 50 mg or 22 µg, so don't use this there.
          </p>
        </div>
      )
  }
}
