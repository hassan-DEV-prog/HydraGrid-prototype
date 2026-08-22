# HydraGrid — Intelligent Urban Water Digital Twin

> Turning cities from water-draining systems into distributed water networks.

A polished, self-contained interactive prototype for a sustainability competition demo. **Conceptual / illustrative simulation — not a hydrological forecast.**

## Run it

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

No API keys, no backend, no external map service — the city is a stylized, deterministically-generated SVG grid.

## 60-second judge demo script

1. Click **EXTREME** (rainfall).
2. Click **START STORM** — watch runoff build up on the **Traditional** map.
3. Watch low-lying zones turn red and **"DRAINAGE OVERLOAD"** appear.
4. Click **HYDRAGRID**, then **RESET**, then **START STORM** again.
5. Watch distributed capture nodes pulse, fill, and pull water off the map via animated flow lines.
6. Point at the **Live Metrics** bar — Flooded Area and Peak Runoff drop; Water Captured and Storage Utilization climb.
7. Click a node to open the **Infrastructure Inspector** (sensors, fill %, recommended action).
8. Click **COMPARE** to show Traditional vs HydraGrid side-by-side under the same storm.
9. Click **RUN OPTIMIZATION** — AI "analyzes" and proposes new node placements on the map.
10. Optionally, click **DEMO MODE** for a fully automatic, cinematic ~60-second run-through ending on the closing statement screen.

## File structure

```
hydragrid/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── src/
    ├── main.tsx                 # React entry point
    ├── App.tsx                  # Top-level layout, state, demo-mode sequencer
    ├── index.css                # Tailwind + custom keyframes (pulse, flow, rain)
    ├── lib/
    │   ├── types.ts             # Shared TypeScript types for the whole sim
    │   ├── city.ts               # Deterministic stylized city layout generator
    │   └── simulation.ts        # Pure, time-based simulation engine
    ├── hooks/
    │   └── useSimClock.ts       # requestAnimationFrame-driven simulation clock
    └── components/
        ├── CityCanvas.tsx        # SVG city map: roads, buildings, flooding, nodes, flow
        ├── RainCanvas.tsx        # <canvas> rainfall particle overlay
        ├── ControlPanel.tsx      # Rainfall / mode / start-pause-reset / timeline
        ├── LayerSelector.tsx     # Data layer toggles
        ├── MetricsBar.tsx        # Animated Traditional vs HydraGrid metric cards
        ├── AIPanel.tsx           # HydraGrid AI recommendation feed
        ├── NodeInspector.tsx     # Per-node infrastructure inspector panel
        ├── CompareView.tsx       # Split-screen simultaneous comparison
        ├── OptimizationOverlay.tsx # "Run Optimization" analysis animation
        └── DemoOverlay.tsx       # Cinematic captions + final closing screen
```

## How the simulation works technically

Rather than iteratively stepping a stateful physics loop (which is easy to get
wrong, hard to reset cleanly, and hard to scrub), the entire simulation is a
**pure function of elapsed time**: `getSnapshot(elapsedSeconds, running, rainfall, mode, cityLayout)`
in `src/lib/simulation.ts` returns a complete snapshot (zone loads, drain
status, node fill levels, metrics, AI recommendations) for any point in the
storm. This means:

- **Reset is instant and always correct** — it's just `elapsed = 0`.
- **The timeline scrubber works for free** — dragging it calls the same
  function at a different `t`.
- **Compare Mode is trivial** — it calls `getSnapshot` twice (once per mode)
  off the *same* shared clock, so both sides are guaranteed to be looking at
  identical rainfall at identical moments.
- **Demo Mode** just drives the clock and app state (`mode`, `rainfall`) on a
  scripted timeline of `setTimeout`s and shows captions.

Each zone's "load" is a saturating curve (`mult * (1 - e^(-t/τ))`) scaled by
whether the zone is flagged low-lying. Traditional mode reads that load
directly; HydraGrid mode applies a "capture relief" factor that ramps in over
the first ~10 seconds (representing nodes activating) and reduces effective
load — enough to visibly hold back flooding without pretending it eliminates
it entirely. HydraGrid nodes fill toward their own illustrative storage
capacity using the same kind of saturating curve, and flip to a
"redistributing" state above 86% fill. None of this is calibrated hydrology —
it's tuned purely so the Traditional vs HydraGrid contrast reads clearly on
stage.

## What was intentionally simplified

Per the priority order in the brief, everything through item 9 (node
inspection) is fully built out. A few things were deliberately kept lighter:

- **AI Infrastructure Placement** shows a scripted "analyzing" sequence and
  drops a fixed, deterministic set of illustrative suggested points onto the
  map — there's no real placement optimization algorithm underneath.
- **Water flow lines** are a small fixed number of animated lines converging
  on each active node (representing "water is moving here"), not a full
  particle-based flow field across every road segment.
- **Data layers** toggle visibility of layer groups (flood risk, drainage
  network, nodes, infiltration zones); there isn't a separate "storage" layer
  distinct from the node layer, since node fill *is* the storage visualization.
- The city map is a **stylized abstract grid**, not a real geocoded map —
  by design, so the prototype never needs a Maps API key.

Everything above was chosen to keep the *core 60-second demo* (map, storm,
mode toggle, flooding, capture, metrics, demo mode) completely polished
rather than spreading effort thin across secondary features.

## Storm audio

`src/audio/StormAudioEngine.ts` is a small, framework-independent Web Audio
graph:

- A single looping rain bed (`public/audio/rain.mp3`) whose **gain** (not
  on/off state) tracks rainfall intensity × whether the storm is running,
  smoothly ramped (`linearRampToValueAtTime`) so there's never a click or pop.
- Randomized one-shot thunder strikes (`public/audio/thunder.mp3`), each with
  a randomized playback rate, stereo pan, and loudness, fired on a randomized
  interval that gets shorter and louder as rainfall intensity rises. Each
  strike briefly ducks the rain bed for a moment of clarity, then recovers.
- **Autoplay-safe by construction**: no `AudioContext` is created and no
  audio file is fetched until the person clicks the "Enable Storm Audio"
  button (`src/components/AudioControl.tsx`) — a required user gesture under
  browser autoplay policy. After that, a floating mute/volume control persists
  in the corner.
- `src/hooks/useStormAudio.ts` is the only bridge to React: it forwards the
  existing `rainfall` and `running` values into the engine on change and
  exposes `unlock` / `muted` / `volume` for the control UI. It reads
  simulation state; it does not add any.
