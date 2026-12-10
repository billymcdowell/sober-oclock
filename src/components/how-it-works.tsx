import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
      <span className="grid size-8 place-items-center rounded-full bg-primary/15 font-display text-base font-bold text-primary">
        {n}
      </span>
      <div className="grid gap-1">
        <p className="font-medium text-foreground">{title}</p>
        <div className="text-muted-foreground">{children}</div>
      </div>
    </li>
  )
}

const Formula = ({ children }: { children: React.ReactNode }) => (
  <code className="block rounded-lg bg-background/60 px-3 py-2 font-mono text-base break-words whitespace-normal text-foreground">
    {children}
  </code>
)

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="grid gap-3">
      <h2 id="how-heading" className="font-display text-2xl font-semibold">
        How the maths works
      </h2>
      <Accordion type="single" collapsible className="rounded-xl bg-card px-4 ring-1 ring-foreground/10">
        <AccordionItem value="steps">
          <AccordionTrigger className="text-lg">The six steps</AccordionTrigger>
          <AccordionContent>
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
              </Step>
              <Step n={6} title="Count down to 0.05%">
                The alcohol above 0.05%, burned at 10 mL an hour, rounded up to the next minute.
              </Step>
            </ol>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="source">
          <AccordionTrigger className="text-lg">Where it comes from</AccordionTrigger>
          <AccordionContent className="grid gap-3 text-muted-foreground">
            <p>
              This is a faithful copy of the calculator at{" "}
              <a
                className="text-primary underline underline-offset-4"
                href="https://www.rupissed.com"
                target="_blank"
                rel="noreferrer"
              >
                rupissed.com
              </a>
              , down to its drink menu and rounding. It's tested against 4,000 results taken from that site, and every
              one matches.
            </p>
            <p>
              That includes one quirk: the original adds 2.097 L for women, where the Watson formula it's based on
              subtracts it. Kept as is, so the numbers agree.
            </p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="limits" className="border-b-0">
          <AccordionTrigger className="text-lg">What it can't know</AccordionTrigger>
          <AccordionContent className="grid gap-3 text-muted-foreground">
            <p>
              Food, medication, health, tiredness, how fast you drank and your own liver all change your real BAC. Two
              people with the same numbers can be very different.
            </p>
            <p>
              0.05% is the full-licence limit in Australia, Scotland and much of Europe. Learner, provisional and
              professional drivers often have a limit of zero, and some countries use 0.08% or 0.02%.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  )
}
