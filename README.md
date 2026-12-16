# KeyPulse — Adaptive Typing Studio

A typing trainer with the soul of a small print publication. Bone paper, heavy ink, a vermilion
press mark, and a dark instrument panel where the actual work happens. Built for the simple
pleasure of typing well.

KeyPulse keeps the training loop of a serious typing test — live WPM, accuracy, consistency,
adaptive drills, per-key statistics — and gives it a deliberately unusual visual identity instead
of another soft-gradient SaaS dashboard.

## What's inside

- **Five modes** — Adaptive, Words, Time, Quote, and Code.
- **Adaptive engine** — tracks accuracy and speed for every key, weights the next lesson toward
  your weak spots, and unlocks one new key at a time once your current set is clean.
- **Weak-key drills** — a one-click lesson built from the keys that slipped below 85%.
- **Ghost pacing** — a second caret paced to a target WPM, or to your personal best.
- **Seven press inks** — each palette recolours the instrument and the on-screen keyboard, while
  the paper and type stay constant.
- **A switch-tested soundtrack** — Thock, Tactile, Clicky, or silence, synthesised with the Web
  Audio API (no audio files).
- **Keyboard guide** — full, compact, or hidden; optional finger zones; live key confidence and
  target hints.
- **Progress ledger** — sessions, best WPM, all-time accuracy, streak, key unlock progress, a
  pressure-map heatmap, WPM history, and the current weak keys.
- **Local-first** — no accounts, no network calls. All progress and preferences live in this
  browser's `localStorage`.
- **Flow details** — zen focus, caret styles, ghost pacing, hard-shadow controls, split-flap
  departure board, click sparks, paper grain, and an animated score card.

## Run it

```bash
npm install
npm run dev      # Vite dev server
npm run build    # type-check + production build in dist/
npm run preview  # serve the production build
```

Requires Node 18+.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Any printable key | Start the session and begin typing |
| `Esc` | Reset the current test |
| `Tab`, then `Enter` | Reset from inside the practice stage |
| Click the instrument | Re-focus the capture field |

`Tab` is only intercepted while the practice stage owns focus; `Shift+Tab` always remains available
for moving back through the page. The score card traps focus, and `Esc` closes it and starts the
next test.

## Design system

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#EFE9DC` / `#F7F3EA` | Page stock, cards |
| Ink | `#141311` | Type, rules, dark instrument |
| Vermilion | `#EB4419` / `#BE320C` | Press marks, actions, the WPM numeral |
| Acid | `#D9F24B` | Unlock highlight, selection |
| Mint / crimson / amber | — | Correct, error, warning states |

- **Type** — Anton for headlines, Instrument Serif italic for editorial accents, Instrument Sans for
  body copy, JetBrains Mono for data and labels. All fonts are self-hosted in `src/assets/fonts`.
- **Surfaces** — 2px rules, square corners, and hard offset shadows. Only the typing instrument is
  dark and recessed; everything else is printed stock.
- **Motion** — short, physical transitions; entrance blur, split-flap flips, magnetic buttons,
  animated counters, a drawn pace chart. `prefers-reduced-motion` is respected in every animated
  component and in CSS.
- **Responsive** — a true two-column editorial hero on desktop, a single-column issue on smaller
  screens; phones start with the compact three-row key guide, and the heatmap fits down to 320px.

### React Bits components

Several interaction patterns from [React Bits](https://reactbits.dev) were adapted and re-skinned
for the press:

`BlurText`, `ClickSpark`, `Counter`, `GlareHover`, `Magnet`, `Noise`, `ShinyText`.

The split-flap board is a custom component (`src/components/reactbits/SplitFlapText.tsx`) built for
the "departures" idea; `RotatingText` is included as an unused, drop-in extra.

## Project structure

```
src/
├─ Speed.tsx                  # session state, timers, scoring, layout
├─ components/
│  ├─ Masthead.tsx            # press masthead, dateline ticker, navigation
│  ├─ Hero.tsx                # editorial hero + split-flap setup board
│  ├─ ControlBar.tsx          # mode, length, extras, ghost pacing
│  ├─ ConsoleBar.tsx          # ink, switch, caret preferences
│  ├─ KeybrKeyboard.tsx       # live keyboard guide
│  ├─ KeyHeatmap.tsx          # per-key pressure map
│  ├─ ProgressView.tsx        # ledger, heatmap, history, weak keys
│  ├─ ResultCard.tsx          # printed score card
│  ├─ WpmChart.tsx            # hand-rolled SVG pace chart
│  ├─ editorial.tsx           # pills, key hints, press seal
│  └─ reactbits/              # adapted React Bits components
├─ typing/
│  ├─ engine.ts               # adaptive generation, weak keys, unlocks
│  ├─ storage.ts              # versioned localStorage schema + defaults
│  ├─ words.ts                # word bank, quotes, code snippets
│  ├─ themes.ts               # seven instrument inks
│  ├─ sound.ts                # Web Audio switch profiles
│  └─ types.ts
└─ index.css                  # fonts, paper grain, print rules, keyframes
```

## Data and privacy

Progress is stored under `typingPractice_v2`; preferences under `typingPrefs_v1`. Resetting all
progress removes the former. No analytics, accounts, or remote requests are involved.

## Credits

Typefaces: Anton, Instrument Serif, Instrument Sans, and JetBrains Mono (SIL Open Font License).
Interaction patterns adapted from [React Bits](https://reactbits.dev) and built with
[Motion](https://motion.dev). Inspired by the training ideas of keybr and monkeytype.

## License

MIT.
