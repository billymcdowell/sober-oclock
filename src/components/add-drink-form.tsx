import { useState } from "react"
import { Beer, CupSoda, FlaskConical, Martini, Plus, Wine } from "lucide-react"

import { BeerPicker } from "@/components/beer-picker"
import { NumberField, Stepper } from "@/components/field"
import { SegmentedTabsList } from "@/components/segmented-tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { usePersistentState } from "@/hooks/use-persistent-state"
import type { DrinkAmount } from "@/lib/bac"
import { beerLabel, BRAND_PREFIX, UK_BEERS } from "@/lib/beers"
import {
  DRINK_TYPES,
  drinkType,
  formatNumber,
  standardDrinks,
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

/** The menu and the pour-your-own form, in two tabs. */
export function AddDrinkForm({
  onAdd,
  forecast,
}: {
  onAdd: (drink: NewDrink) => void
  /** What adding this drink would do to the countdown, in a few words. */
  forecast: (drink: DrinkAmount) => string | null
}) {
  const [tab, setTab] = useState("menu")
  // Laid out by its own width: it sits in a sheet on a phone and in a column on the desktop layout.
  return (
    <Tabs value={tab} onValueChange={setTab} className="@container min-w-0 gap-5">
      <SegmentedTabsList
        value={tab}
        items={[
          { value: "menu", label: "Standard" },
          { value: "custom", label: "Pour your own" },
        ]}
      />
      <TabsContent value="menu">
        <MenuForm onAdd={onAdd} forecast={forecast} />
      </TabsContent>
      <TabsContent value="custom">
        <CustomForm onAdd={onAdd} forecast={forecast} />
      </TabsContent>
    </Tabs>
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
        className="grid w-full grid-cols-2 @xs:grid-cols-4"
      >
        {DRINK_TYPES.map((t) => (
          <ToggleGroupItem
            key={t.id}
            value={t.id}
            className="h-auto! min-h-18 flex-col gap-1.5 px-1 py-2.5 leading-tight whitespace-normal active:scale-[0.97] [&_svg]:size-6!"
          >
            <DrinkIcon typeId={t.id} />
            {t.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @md:gap-3">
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
        if (!abvOk || !volOk) {
          document.getElementById(abvOk ? "custom-volume" : "custom-abv")?.focus()
          return
        }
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
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @md:gap-3">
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
        {std > 0 ? `${formatNumber(std)} standard ${std === 1 ? "drink" : "drinks"}.` : "Fill in the strength and size."}
        {note ? (
          <>
            {" "}
            <span className="inline-block">{note}.</span>
          </>
        ) : null}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Stepper value={qty} onChange={onQty} label="How many" />
        <Button
          type="submit"
          size="lg"
          className="h-12 min-w-40 flex-1 text-lg font-bold"
        >
          <Plus aria-hidden="true" />
          Add {qty > 1 ? `${qty} drinks` : "drink"}
        </Button>
      </div>
    </div>
  )
}
