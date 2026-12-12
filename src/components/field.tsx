import * as React from "react"
import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

/** A labelled number input with its unit inside the box, and its error under it. */
export function NumberField({
  id,
  label,
  unit,
  value,
  onChange,
  placeholder,
  invalid,
  error,
  className,
  inputClassName,
  ...props
}: {
  id: string
  label?: React.ReactNode
  unit?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  invalid?: boolean
  /** Said under the field while it's invalid, so red isn't the only sign. */
  error?: string
  className?: string
  inputClassName?: string
} & Omit<React.ComponentProps<"input">, "onChange" | "value" | "id">) {
  return (
    <div className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2", className)}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid && error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "h-12 tabular [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            unit && "pr-14",
            inputClassName,
          )}
          {...props}
        />
        {unit ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </div>
      {invalid && error ? (
        <p id={`${id}-error`} className="text-destructive text-pretty">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** − 2 + with 48px buttons. */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex h-12 shrink-0 items-center rounded-lg border border-input bg-well"
    >
      <Button
        type="button"
        variant="ghost"
        className="h-full w-12 rounded-[calc(var(--radius-lg)-1px)] rounded-r-none px-0"
        aria-label={`Fewer (${label})`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus />
      </Button>
      <output aria-live="polite" className="w-9 text-center text-xl font-extrabold tabular">
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        className="h-full w-12 rounded-[calc(var(--radius-lg)-1px)] rounded-l-none px-0"
        aria-label={`More (${label})`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus />
      </Button>
    </div>
  )
}
