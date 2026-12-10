import { useState } from "react"
import { Beer, CupSoda, FlaskConical, Martini, Plus, Wine, X } from "lucide-react"

import { NumberField, Stepper } from "@/components/field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { calcIngestedMl, STANDARD_DRINK_ML } from "@/lib/bac"
import {
  DRINK_TYPES,
  drinkType,
  formatNumber,
  VOLUME_UNITS,
  type DrinkTypeId,
  type LoggedDrink,
  type VolumeUnitId,
} from "@/lib/drinks"
import { cn } from "@/lib/utils"

export type NewDrink = Omit<LoggedDrink, "id" | "addedAt">

const ICONS = { beer: Beer, wine: Wine, spirits: Martini, premix: CupSoda, custom: FlaskConical }

export function DrinkIcon({ typeId, className }: { typeId: LoggedDrink["typeId"]; className?: string }) {
  const Icon = ICONS[typeId]
  return <Icon className={className} aria-hidden="true" />
}

function standardDrinks(qty: number, volumeMl: number, abv: number) {
  return Math.round((calcIngestedMl(qty, volumeMl, abv) / STANDARD_DRINK_ML) * 100 + Number.EPSILON) / 100
}

export function DrinksCard({
  drinks,
  onAdd,
  onRemove,
  onBump,
  onClear,
}: {
  drinks: LoggedDrink[]
  onAdd: (drink: NewDrink) => void
  onRemove: (id: string) => void
  onBump: (id: string) => void
  onClear: () => void
}) {
  const [tab, setTab] = useState("menu")
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <Beer className="size-5 text-primary" aria-hidden="true" />
          What you've had
        </CardTitle>
        <CardDescription>Pick from the menu, or pour your own if it's not there.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Tabs value={tab} onValueChange={setTab} className="min-w-0">
          <TabsList className="h-10! w-full">
            <TabsTrigger value="menu">Standard drinks</TabsTrigger>
            <TabsTrigger value="custom">Pour your own</TabsTrigger>
          </TabsList>
          <TabsContent value="menu" className="mt-3">
            <MenuForm onAdd={onAdd} />
          </TabsContent>
          <TabsContent value="custom" className="mt-3">
            <CustomForm onAdd={onAdd} />
          </TabsContent>
        </Tabs>
        <DrinkList drinks={drinks} onRemove={onRemove} onBump={onBump} onClear={onClear} />
      </CardContent>
    </Card>
  )
}

function MenuForm({ onAdd }: { onAdd: (drink: NewDrink) => void }) {
  const [typeId, setTypeId] = useState<DrinkTypeId>("beer")
  const type = drinkType(typeId)
  const [strengthId, setStrengthId] = useState(type.strengths[0].id)
  const [vesselId, setVesselId] = useState(type.vessels[0].id)
  const [qty, setQty] = useState(1)

  const strength = type.strengths.find((s) => s.id === strengthId) ?? type.strengths[0]
  const vessel = type.vessels.find((v) => v.id === vesselId) ?? type.vessels[0]
  const std = standardDrinks(qty, vessel.volumeMl, strength.abv)

  const chooseType = (id: DrinkTypeId) => {
    const next = drinkType(id)
    setTypeId(id)
    setStrengthId(next.strengths[0].id)
    setVesselId(next.vessels[0].id)
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        onAdd({
          typeId,
          name: `${strength.name} (${strength.abv}%)`,
          vessel: vessel.name,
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
        className="grid w-full grid-cols-4"
      >
        {DRINK_TYPES.map((t) => (
          <ToggleGroupItem
            key={t.id}
            value={t.id}
            className="h-auto! flex-col gap-1.5 rounded-xl! py-3 text-xs transition-all data-[state=on]:border-primary/60 data-[state=on]:bg-primary/12 data-[state=on]:text-primary [&_svg]:size-6!"
          >
            <DrinkIcon typeId={t.id} />
            {t.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <div className="grid gap-2">
          <Label htmlFor="strength">Strength</Label>
          <Select value={strength.id} onValueChange={setStrengthId}>
            <SelectTrigger id="strength" className="h-11! w-full text-base">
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
        </div>
        <div className="grid gap-2">
          <Label htmlFor="vessel">Drank from</Label>
          <Select value={vessel.id} onValueChange={setVesselId}>
            <SelectTrigger id="vessel" className="h-11! w-full text-base">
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

      <AddRow qty={qty} onQty={setQty} std={std} />
    </form>
  )
}

function CustomForm({ onAdd }: { onAdd: (drink: NewDrink) => void }) {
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
      className="grid gap-4"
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
      <div className="grid gap-2">
        <Label htmlFor="custom-name">What is it?</Label>
        <Input
          id="custom-name"
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nan's sherry, jungle juice…"
          className="h-11 text-base"
        />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4">
        <div className="grid min-w-0 content-start gap-2">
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
            <p id="custom-abv-error" className="text-xs text-destructive">
              Enter a strength from 0 to 100%.
            </p>
          ) : null}
        </div>
        <div className="grid min-w-0 content-start gap-2">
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
              <SelectTrigger aria-label="Volume unit" className="h-11! w-[5.5rem] shrink-0">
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
            <p id="custom-volume-error" className="text-xs text-destructive">
              Enter how much was in one drink.
            </p>
          ) : unit !== "ml" && volOk ? (
            <p className="text-xs text-muted-foreground tabular">= {formatNumber(volumeMl)} mL</p>
          ) : null}
        </div>
      </div>
      <AddRow qty={qty} onQty={setQty} std={std} />
    </form>
  )
}

function AddRow({ qty, onQty, std }: { qty: number; onQty: (qty: number) => void; std: number }) {
  return (
    <div className="flex items-center gap-3">
      <Stepper value={qty} onChange={onQty} label="How many" />
      <Button type="submit" size="lg" className="h-11 flex-1 text-base font-semibold shadow-[0_0_24px_-6px_var(--primary)]">
        <Plus className="size-5" aria-hidden="true" />
        Add {qty > 1 ? `${qty} drinks` : "drink"}
        {std > 0 ? (
          <span className="font-normal opacity-75 tabular">· {formatNumber(std)} std</span>
        ) : null}
      </Button>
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
        <p className="text-sm text-muted-foreground">Your liver is bored. Add a drink above.</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-medium">
          The tab <span className="text-muted-foreground tabular">· {totalQty} {totalQty === 1 ? "drink" : "drinks"}</span>
        </h3>
        <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground">
          Clear all
        </Button>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {drinks.map((drink) => (
          <li
            key={drink.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-background/40 py-2 pr-2 pl-3 animate-in fade-in slide-in-from-top-1"
          >
            <DrinkIcon typeId={drink.typeId} className="size-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                <span className="tabular">{drink.qty} ×</span>{" "}
                {drink.typeId === "custom" ? drink.name : drink.vessel}
              </p>
              <p className="truncate text-xs text-muted-foreground tabular">
                {formatNumber(drink.volumeMl)} mL
                {drink.typeId === "custom" ? "" : ` · ${drink.name}`}
              </p>
            </div>
            <Badge variant="secondary" className={cn("shrink-0 tabular")}>
              {formatNumber(standardDrinks(drink.qty, drink.volumeMl, drink.abv))} std
            </Badge>
            <Button variant="ghost" size="icon" onClick={() => onBump(drink.id)} aria-label={`One more ${drink.typeId === "custom" ? drink.name : drink.vessel}`}>
              <Plus />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onRemove(drink.id)} aria-label={`Remove ${drink.qty} × ${drink.typeId === "custom" ? drink.name : drink.vessel}`}>
              <X />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
