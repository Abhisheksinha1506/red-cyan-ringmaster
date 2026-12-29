# Red Cyan Ringmaster

![Concept art: A circus act bursts out in red and cyan depth: juggler, trampolinist, rope-swinging clown and a seal.](docs/concept-art.svg)

Four circus skill acts, juggling, trampoline, rope swing and seal balance, drawn in red and cyan depth.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://red-cyan-ringmaster.vercel.app

![red-cyan-ringmaster Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/CSS)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["tent, crowd, beam, stage"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

  - *Juggling* (`JugglingBeam`) — 3-ball cascade, SPACE to catch & toss
  - *Trampoline* (`TTrampoline`) — charge & release for apex score bands
  - *Rope Swing* (`RopePendulumClown`) — pump the pendulum, release to fly
  - *Seal Balance* (`SealStand`/`SealBall`) — counter pushes on a tilt meter
- **Show structure** — acts run in sequence; total score earns a crowd
  rating (BRONZE / SILVER / GOLD).
- **Skill-based, one-button acts** — SPACE (plus ←/→ for the seal)
  drives everything; each act telegraphs its success window.
- **Risk/reward scoring** — drops cost points, perfect bands pay triple,
  balance quality scales seal points.
- **Bespoke act visuals** — juggling balls, charge bar + target band,
  pendulum + target flag, tilt gauge + seal blob, big-top ring backdrop.
- **Synthesized audio** — tosses, bounces, score stingers via Web Audio;
  M to mute.

## How to Play

Raise the curtain and work the crowd through four acts. Each act shows
its controls on stage — watch for the dashed guide lines, target bands,
and gauges.

### Controls

| Input | Action |
|---|---|
| SPACE | Act input: catch/toss, charge/release, pump/release |
| ← / → (or A/D) | Seal balance counter-torque |
| M | Mute / unmute |

## Getting Started

### Requirements

Any modern browser. No install; `game/index.html` works from `file://`,
though serving over HTTP is recommended.

### Run

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

### Tests

The simulation is DOM-free:

```bash
cd game
node tests/smoke.js
```

The smoke test drives scripted inputs through all four acts, verifies
completion, scoring, attempts, hearts, the full-show flow, and rating
thresholds.

## Project Structure

```
├── game/                  # the playable game (open game/index.html)
│   ├── index.html         # shell: screens, HUD, canvas
│   ├── css/style.css      # presentation
│   └── js/
│       ├── data.js        # acts, tunables (GF_DATA)
│       ├── sim.js         # show + act simulation (GF_SIM)
│       ├── render.js      # canvas renderer (GF_RENDER)
│       └── game.js        # input, screens, audio (GF)
│   └── tests/smoke.js     # headless Node test of the sim
├── wiki/                  # knowledge base (md + self-contained index.html)
├── docs/                  # BUILD_PLAN, PLAYTEST, KNOWN_ISSUES
├── README.md              # this file
├── DESCRIPTION.txt        # one-line repo description
├── TOPICS.txt             # GitHub topics
├── LICENSE                # MIT
└── TODO.md                # future work
```

## Development

Plain JavaScript modules on `globalThis` — no bundler, framework, or
npm dependencies. `node --check` lints; `node tests/smoke.js` is the
smoke gate. Balance lives in `game/js/data.js`.

## Roadmap and Known Issues

See `docs/KNOWN_ISSUES.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
