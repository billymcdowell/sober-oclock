export type InfoTopic = "steps" | "limits"

/** The background, one sheet per topic: its title, and a line for the row that opens it. */
export const INFO: Record<InfoTopic, { title: string; detail: string }> = {
  steps: { title: "How the maths works", detail: "Six steps from drinks to a drive time" },
  limits: { title: "What it can't know", detail: "Food, tiredness, your liver and the law where you live" },
}
