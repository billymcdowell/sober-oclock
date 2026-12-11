import { useRef, useState } from "react"
import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { BEER_STYLES, BRAND_PREFIX, UK_BEERS, UK_BEERS_CHECKED, type Beer } from "@/lib/beers"
import type { Strength } from "@/lib/drinks"

/**
 * Picks a beer: a generic strength from the original calculator, or a UK brand.
 * A searchable sheet, since a select with 60 beers is a long scroll on a phone.
 */
export function BeerPicker({
  id,
  value,
  strengths,
  onChange,
}: {
  id: string
  /** A generic strength id, or a brand id with BRAND_PREFIX. */
  value: string
  strengths: Strength[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  const brand = value.startsWith(BRAND_PREFIX) ? UK_BEERS.find((b) => BRAND_PREFIX + b.id === value) : undefined
  const strength = strengths.find((s) => s.id === value)
  const current = brand
    ? { name: brand.name, detail: brand.serve, abv: brand.abv }
    : { name: strength?.name ?? strengths[0].name, detail: undefined, abv: strength?.abv ?? strengths[0].abv }

  const pick = (next: string) => {
    onChange(next)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="h-12 w-full justify-between gap-2 bg-input/30 px-3 font-normal dark:bg-input/30"
        >
          <span className="min-w-0 truncate text-left">
            {current.name}
            {current.detail ? <span className="text-muted-foreground">, {current.detail}</span> : null}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <span className="tabular">{current.abv}%</span>
            <ChevronDown className="icon-regular" aria-hidden="true" />
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent
        ref={contentRef}
        className="inset-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-3 rounded-none px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(42rem,85dvh)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:pb-0"
        onOpenAutoFocus={(event) => {
          // On a phone, focusing the search box would raise the keyboard over half the list.
          // Focus the sheet instead; tapping the search box still opens the keyboard.
          if (window.matchMedia("(pointer: coarse)").matches) {
            event.preventDefault()
            contentRef.current?.focus()
          }
          requestAnimationFrame(() => {
            contentRef.current?.querySelector("[data-checked=true]")?.scrollIntoView({ block: "center" })
          })
        }}
      >
        <DialogHeader className="pr-12">
          <DialogTitle>Which beer?</DialogTitle>
          <DialogDescription>
            UK strengths, checked {UK_BEERS_CHECKED}. If yours differs, trust the can or pump clip and use Pour your
            own.
          </DialogDescription>
        </DialogHeader>
        <Command className="min-h-0 flex-1 rounded-none! bg-transparent p-0" defaultValue={value} filter={matchBeer}>
          <CommandInput placeholder="Search beers" aria-label="Search beers" />
          <CommandList className="max-h-none min-h-0 flex-1 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <CommandEmpty>No beer by that name. Pick a strength, or use Pour your own.</CommandEmpty>
            <CommandGroup heading="Any beer">
              {strengths.map((s) => (
                <BeerItem
                  key={s.id}
                  value={s.id}
                  name={s.name}
                  abv={s.abv}
                  checked={value === s.id}
                  keywords={["any", "generic", s.name]}
                  onSelect={pick}
                />
              ))}
            </CommandGroup>
            {BEER_STYLES.map((style) => (
              <CommandGroup key={style.id} heading={style.name}>
                {UK_BEERS.filter((beer) => beer.style === style.id).map((beer) => (
                  <BeerItem
                    key={beer.id}
                    value={BRAND_PREFIX + beer.id}
                    name={beer.name}
                    detail={beer.serve}
                    abv={beer.abv}
                    checked={value === BRAND_PREFIX + beer.id}
                    keywords={keywordsFor(beer, style.name)}
                    onSelect={pick}
                  />
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

/** Lowercase, without accents or punctuation, so "madri" finds Madrí and "fosters" finds Foster's. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.% ]+/g, "")

/**
 * Match the start of a word in the beer's name, other names or serve, so "stel"
 * finds Stella and not every beer with those letters in order. Ranks a match at
 * the very start first.
 */
function matchBeer(_value: string, search: string, keywords: string[] = []) {
  const query = fold(search).trim()
  if (!query) return 1
  const text = ` ${fold(keywords.join(" "))}`
  if (text.startsWith(` ${query}`)) return 1
  return text.includes(` ${query}`) ? 0.5 : 0
}

function keywordsFor(beer: Beer, styleName: string) {
  return [beer.name, beer.serve ?? "", styleName, ...(beer.aka ?? [])]
}

function BeerItem({
  value,
  name,
  detail,
  abv,
  checked,
  keywords,
  onSelect,
}: {
  value: string
  name: string
  detail?: string
  abv: number
  checked: boolean
  keywords: string[]
  onSelect: (value: string) => void
}) {
  return (
    <CommandItem value={value} keywords={keywords} data-checked={checked} onSelect={() => onSelect(value)}>
      <span className="min-w-0 flex-1">
        <span className="block">{name}</span>
        {detail ? <span className="block text-muted-foreground">{detail}</span> : null}
      </span>
      <span className="tabular text-muted-foreground">{abv}%</span>
    </CommandItem>
  )
}
