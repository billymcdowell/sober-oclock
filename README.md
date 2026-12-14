# Sober O'Clock

A blood alcohol calculator that tells you how long until you're under the UK
drink-drive limit (0.08%, or 35 µg in breath) and good to drive. Built with React, Vite, Tailwind CSS and shadcn/ui.

**Live:** https://billymcdowell.github.io/sober-oclock/

![Sober O'Clock on a phone: the Now, Drinks, Add a drink, Night and You screens](docs/screenshot.png)

[Watch the one-minute demo](docs/demo.mp4)

![Sober O'Clock on a desktop: the answer in a side panel, with the add form, the tab and the night beside it](docs/desktop.png)

- Your age, sex, height and weight are saved in the browser, so you enter them
  once. Tonight's drinks and start time are saved too, so a refresh loses
  nothing.
- Add drinks from the standard menu (beer, wine, spirits and pre-mix, in the
  usual glasses), or pour your own with any strength and size, in mL, fl oz or
  pints.
- Pick from about 60 major UK beers at their UK strengths, with cask and can
  listed separately where they differ. The list in `src/lib/beers.ts` was
  checked in December 2026. Brewers keep cutting strengths to 3.4%, so it needs
  rechecking now and then.
- Track by the clock, with "time now" following the real time, or type the
  hours and minutes.
- See your BAC, a countdown to 0.08% with the clock time you get there, when
  you're back to zero, and a chart of the night.
- Show it all in breath instead of blood, under Settings on the You screen.
  Breath is in µg per 100 mL, at the 2,300 to 1 ratio UK law uses, so the
  0.08% limit reads as 35 µg (`src/lib/measure.ts`).
- The limit is the one for England, Wales and Northern Ireland. Scotland's is
  lower (0.05%, 22 µg), and the app says so.
- Install it to your home screen and it works like an app: four screens you
  swipe between or pick from the tab bar, and sheets that slide up when you
  tap a drink, the time or your details. The back button closes a sheet.
- On a laptop or desktop it lays out for the bigger screen instead. The answer
  stays in a panel on the left, and your drinks, the night and your details
  sit beside it in one column, with the add form right on the page. There's no
  tab bar, and sheets open as dialogs. A window at least 896 px wide and
  512 px tall gets this layout, so a phone turned sideways keeps the phone one.
- Built for phones first: every control is at least 44 px and no text is under
  16 px, down to a 320 px screen.

Estimates only. If you've been drinking and you're not sure, don't drive.

## The calculation

`src/lib/bac.ts` is a line-for-line port of the calculator at
[rupissed.com](https://www.rupissed.com) (`blow.js?v=180116`): the same
constants, the same drink menu, the same rounding and the same order of
floating-point operations.

1. Alcohol (mL) = number × glass (mL) × ABV% ÷ 100. A standard drink is
   10 g ÷ 0.79 g/mL = 12.66 mL.
2. Body water (L), from the Watson formula:
   men `2.447 − 0.09516 × age + 0.1074 × cm + 0.3362 × kg`,
   women `2.097 + 0.1069 × cm + 0.2466 × kg`.
3. Alcohol left = alcohol − 10 mL (7.9 g) × hours since the first drink, never
   below zero.
4. BAC % = 100 × (alcohol left × 0.79) ÷ (body water ÷ 0.8157), rounded to
   three decimals.
5. Time to the limit = the alcohol above it, at 10 mL an hour, rounded up to the
   minute.

Quirks kept so the results match the original:

- Age, height, weight and the elapsed hours and minutes go through `parseInt`,
  so 80.9 kg counts as 80 kg.
- Women get +2.097 L. Watson's published formula subtracts it.
- The countdown uses the BAC after it's rounded.
- The model counts every drink as drunk at the first drink, so BAC only falls.

The status lines use the original's nine BAC bands with new words. The original
counts down to 0.05%; this app uses the UK's 0.08% and moves the three bands
around the limit up with it.

## Checking it against the original

`src/lib/bac.parity.test.ts` runs the engine against 4,000 cases captured from
the live site and checks every displayed value: alcohol drunk, standard drinks,
alcohol left, BAC, status band and time to 0.05%, with the engine set to the
original's 0.05% limit. To capture a fresh set:

```bash
CHROMIUM_PATH=/path/to/chrome npm run capture-reference
```

The script opens rupissed.com in headless Chromium, fills its form for each
generated case, calls the page's own `rupCalculate()` and saves what it shows
to `src/lib/__fixtures__/rupissed-reference.json`.

## Develop

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # unit and parity tests
npm run build   # static site in dist/
```

Pushing to `main` runs the tests and deploys `dist/` to GitHub Pages
(`.github/workflows/deploy.yml`).
