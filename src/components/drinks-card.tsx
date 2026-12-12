import { useState } from "react"
import { Beer, CupSoda, FlaskConical, Martini, Plus, Wine, X } from "lucide-react"

import { BeerPicker } from "@/components/beer-picker"
import { NumberField, Stepper } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { calcIngestedMl, STANDARD_DRINK_ML, type DrinkAmount } from "@/lib/bac"
import { beerLabel, BRAND_PREFIX, UK_BEERS } from "@/lib/beers"
import {
  DRINK_TYPES,
  drinkTitle,
  drinkType,
  formatNumber,
  VOLUME_UNITS,
  type DrinkTypeId,
  type LoggedDrink,
  type Strength,
  type VolumeUnitId,
} from "@/lib/drinks"

/** The strength for a select value: a generic strength, or a UK beer brand. */
function strengthFor(strengths: Strength[], id: string): Strength {
  if (id.startsWith(BRAND_PREFIX)) {
    const beer = UK_BEERS.find((b) => BRAND_PREFIX + b.id === id)
    if (beer) return { id, name: beerLabel(beer), abv: beer.abv }
  }
  return strengths.find((s) => s.id === id) ?? strengths[0]
}

export type NewDrink = Omit<LoggedDrink, "id" | "addedAt">

const ICONS = { beer: Beer, wine: Wine, spirits: Martini, premix: CupSoda, custom: FlaskConical }

export function DrinkIcon({ typeId, className }: { typeId: LoggedDrink["typeId"]; className?: string }) {
  const Icon = ICONS[typeId]
  return <Icon className={className} aria-hidden="true" />
}

function standardDrinks(qty: number, volumeMl: number, abv: number) {
  return Math.round((calcIngestedMl(qty, volumeMl, abv) / STANDARD_DRINK_ML) * 100 + Number.EPSILON) / 100
}

const drinkLabel = drinkTitle

export function DrinksCard({
  drinks,
  onAdd,
  forecast,
  onRemove,
  onBump,
  onClear,
}: {
  drinks: LoggedDrink[]
  onAdd: (drink: NewDrink) => void
  /** What adding this drink would do to the countdown, in a few words. */
  forecast: (drink: DrinkAmount) => string | null
  onRemove: (id: string) => void
  onBump: (id: string) => void
  onClear: () => void
}) {
  const [tab, setTab] = useState("menu")
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <Beer className="size-5 text-primary" aria-hidden="true" />
          What you've had
        </CardTitle>
        <CardDescription>Pick from the menu, or pour your own if it's not there.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
          <TabsList className="w-full">
            <TabsTrigger value="menu">Standard</TabsTrigger>
            <TabsTrigger value="custom">Pour your own</TabsTrigger>
          </TabsList>
          <TabsContent value="menu">
            <MenuForm onAdd={onAdd} forecast={forecast} />
          </TabsContent>
          <TabsContent value="custom">
            <CustomForm onAdd={onAdd} forecast={forecast} />
          </TabsContent>
        </Tabs>
        <DrinkList drinks={drinks} onRemove={onRemove} onBump={onBump} onClear={onClear} />
      </CardContent>
    </Card>
  )
}

/** The last pick on the menu, saved so the usual pint is ready next time. */
interface MenuPick {
  typeId: DrinkTypeId
  strengthId: string
  vesselId: string
}

const firstPick = (id: DrinkTypeId): MenuPick => {
  const type = drinkType(id)
  return { typeId: type.id, strengthId: type.strengths[0].id, vesselId: type.vessels[0].id }
}

type FormProps = { onAdd: (drink: NewDrink) => void; forecast: (drink: DrinkAmount) => string | null }

function MenuForm({ onAdd, forecast }: FormProps) {
  const [saved, setPick] = usePersistentState<MenuPick>("sober-oclock:menu", () => firstPick("beer"))
  const pick = typeof saved?.strengthId === "string" ? saved : firstPick("beer")
  const type = drinkType(pick.typeId)
  const typeId = type.id
  const [qty, setQty] = useState(1)

  const strength = strengthFor(type.strengths, pick.strengthId)
  const vessel = type.vessels.find((v) => v.id === pick.vesselId) ?? type.vessels[0]
  const std = standardDrinks(qty, vessel.volumeMl, strength.abv)

  const chooseType = (id: DrinkTypeId) => setPick(firstPick(id))
  const setStrengthId = (strengthId: string) => setPick((p) => ({ ...p, strengthId }))
  const setVesselId = (vesselId: string) => setPick((p) => ({ ...p, vesselId }))

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        onAdd({
          typeId,
          name: `${strength.name} (${strength.abv}%)`,
          vessel: vessel.name,
          ...(strength.id.startsWith(BRAND_PREFIX) ? { brand: strength.name } : {}),
          qty,
          volumeMl: vessel.volumeMl,
          abv: strength.abv,
        })
        setQty(1)
      }}
    >
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={2}
        value={typeId}
        onValueChange={(id) => id && chooseType(id as DrinkTypeId)}
        aria-label="Drink type"
        className="grid w-full grid-cols-2 min-[360px]:grid-cols-4"
      >
        {DRINK_TYPES.map((t) => (
          <ToggleGroupItem
            key={t.id}
            value={t.id}
            className="h-auto! min-h-18 flex-col gap-1.5 rounded-xl! px-1 py-2.5 transition-all data-[state=on]:border-primary/60 data-[state=on]:bg-primary/12 data-[state=on]:text-primary [&_svg]:size-6!"
          >
            <DrinkIcon typeId={t.id} />
            {t.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
          <Label htmlFor="strength">{typeId === "beer" ? "Which beer?" : "Strength"}</Label>
          {typeId === "beer" ? (
            <BeerPicker id="strength" value={strength.id} strengths={type.strengths} onChange={setStrengthId} />
          ) : (
            <Select value={strength.id} onValueChange={setStrengthId}>
              <SelectTrigger id="strength" className="h-12! w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {type.strengths.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} <span className="text-muted-foreground">{s.abv}%</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
          <Label htmlFor="vessel">Drank from</Label>
          <Select value={vessel.id} onValueChange={setVesselId}>
            <SelectTrigger id="vessel" className="h-12! w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {type.vessels.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.name} <span className="text-muted-foreground">{v.volumeMl} mL</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <AddRow qty={qty} onQty={setQty} std={std} note={forecast({ qty, volumeMl: vessel.volumeMl, abv: strength.abv })} />
    </form>
  )
}

function CustomForm({ onAdd, forecast }: FormProps) {
  const [name, setName] = useState("")
  const [abv, setAbv] = useState("")
  const [volume, setVolume] = useState("")
  const [unit, setUnit] = useState<VolumeUnitId>("ml")
  const [qty, setQty] = useState(1)
  const [tried, setTried] = useState(false)

  const factor = VOLUME_UNITS.find((u) => u.id === unit)!.ml
  const abvNum = abv.trim() === "" ? NaN : Number(abv)
  const volNum = volume.trim() === "" ? NaN : Number(volume)
  const abvOk = abvNum >= 0 && abvNum <= 100
  const volOk = volNum > 0
  const volumeMl = !volOk ? 0 : unit === "ml" ? volNum : Math.round(volNum * factor * 100) / 100
  const std = abvOk && volOk ? standardDrinks(qty, volumeMl, abvNum) : 0

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!abvOk || !volOk) return
        const label = name.trim() || "Mystery concoction"
        onAdd({ typeId: "custom", name: `${label} (${abvNum}%)`, vessel: "pour", qty, volumeMl, abv: abvNum })
        setName("")
        setAbv("")
        setVolume("")
        setQty(1)
        setTried(false)
      }}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
        <Label htmlFor="custom-name">What is it?</Label>
        <Input
          id="custom-name"
          value={name}
          maxLength={40}
          enterKeyHint="next"
          onChange={(event) => setName(event.target.value)}
          placeholder="Nan's sherry, jungle juice…"
          className="h-12"
        />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-3">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2">
          <NumberField
            id="custom-abv"
            label="Alcohol"
            unit="%"
            min={0}
            max={100}
            step="any"
            value={abv}
            onChange={setAbv}
            placeholder="12"
            invalid={tried && !abvOk}
            aria-describedby={tried && !abvOk ? "custom-abv-error" : undefined}
          />
          {tried && !abvOk ? (
            <p id="custom-abv-error" className="text-destructive">
              Enter a strength from 0 to 100%.
            </p>
          ) : null}
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2">
          <Label htmlFor="custom-volume">Size of one</Label>
          <div className="flex gap-2">
            <NumberField
              id="custom-volume"
              className="min-w-0 flex-1"
              min={0}
              step="any"
              value={volume}
              onChange={setVolume}
              placeholder="250"
              invalid={tried && !volOk}
              aria-describedby={tried && !volOk ? "custom-volume-error" : undefined}
            />
            <Select value={unit} onValueChange={(u) => setUnit(u as VolumeUnitId)}>
              <SelectTrigger aria-label="Volume unit" className="h-12! w-32 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VOLUME_UNITS.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {tried && !volOk ? (
            <p id="custom-volume-error" className="text-destructive">
              Enter how much was in one drink.
            </p>
          ) : unit !== "ml" && volOk ? (
            <p className="text-muted-foreground tabular">= {formatNumber(volumeMl)} mL</p>
          ) : null}
        </div>
      </div>
      <AddRow qty={qty} onQty={setQty} std={std} note={std > 0 ? forecast({ qty, volumeMl, abv: abvNum }) : null} />
    </form>
  )
}

function AddRow({
  qty,
  onQty,
  std,
  note,
}: {
  qty: number
  onQty: (qty: number) => void
  std: number
  note: string | null
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <p className="text-muted-foreground tabular text-pretty" aria-live="polite">
        {std > 0 ? `${formatNumber(std)} standard ${std === 1 ? "drink" : "drinks"}` : "Fill in the strength and size"}
        {note ? (
          <>
            {" · "}
            <span className="whitespace-nowrap">{note}</span>
          </>
        ) : null}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Stepper value={qty} onChange={onQty} label="How many" />
        <Button
          type="submit"
          size="lg"
          className="h-12 min-w-40 flex-1 text-lg font-semibold shadow-[0_0_24px_-6px_var(--primary)]"
        >
          <Plus aria-hidden="true" />
          Add {qty > 1 ? `${qty} drinks` : "drink"}
        </Button>
      </div>
    </div>
  )
}

function DrinkList({
  drinks,
  onRemove,
  onBump,
  onClear,
}: {
  drinks: LoggedDrink[]
  onRemove: (id: string) => void
  onBump: (id: string) => void
  onClear: () => void
}) {
  const totalQty = drinks.reduce((sum, d) => sum + d.qty, 0)
  if (drinks.length === 0) {
    return (
      <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-border px-4 py-7 text-center">
        <span className="text-3xl" aria-hidden="true">
          🫗
        </span>
        <p className="font-medium">Nothing on the tab yet</p>
        <p className="text-muted-foreground">Your liver is bored. Add a drink above.</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium">
          The tab{" "}
          <span className="text-muted-foreground tabular">
            · {totalQty} {totalQty === 1 ? "drink" : "drinks"}
          </span>
        </h3>
        <Button variant="ghost" size="sm" onClick={onClear} className="-mr-3 text-muted-foreground">
          Clear all
        </Button>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {drinks.map((drink) => (
          <li
            key={drink.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-background/40 py-2 pr-1 pl-3.5 animate-in fade-in slide-in-from-top-1"
          >
            <DrinkIcon typeId={drink.typeId} className="hidden size-6 shrink-0 text-primary min-[360px]:block" />
            <div className="min-w-0 flex-1 py-1">
              <p className="font-medium text-pretty">
                <span className="tabular">{drink.qty} ×</span> {drinkLabel(drink)}
              </p>
              <p className="text-muted-foreground tabular text-pretty">
                {/* A no-break space before each dot, so a wrapped line never starts with one. */}
                {[
                  `${formatNumber(drink.volumeMl)} mL`,
                  // A brand is the title already, so say what it came in and its strength.
                  ...(drink.brand ? [drink.vessel, `${drink.abv}%`] : drink.typeId === "custom" ? [] : [drink.name]),
                  `${formatNumber(standardDrinks(drink.qty, drink.volumeMl, drink.abv))} std`,
                ].join(" · ")}
              </p>
            </div>
            <div className="flex shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onBump(drink.id)}
                aria-label={`One more ${drinkLabel(drink)}`}
              >
                <Plus />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemove(drink.id)}
                aria-label={`Remove ${drink.qty} × ${drinkLabel(drink)}`}
              >
                <X />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
