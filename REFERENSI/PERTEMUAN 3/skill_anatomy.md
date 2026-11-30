---
name: anatomy
description: "Build crafted, highly detailed, interactive isometric SVG figures that explain a technical idea as a real physical object (a test rig, a dial gauge, a cabinet of drawers, a plotter, a lock), with many small precise solid parts, four-tone shading, correct painter's order, a framed card with title, hint and live readout, and calm eased motion. Use this whenever someone wants an isometric illustration, an explanatory diagram or figure for docs, a blog post, a landing page or an article, a 'Linear-style' or 'premium' technical drawing, an interactive explainer, or an SVG that shows how a system, algorithm or component works, even if they never say 'isometric'. Works framework-free (TypeScript/JS that writes SVG and HTML) and in React/Next.js, and can add realistic WebGL shaders (fire, exhaust, water, caustics, lamp light) in isometric perspective."
license: MIT
compatibility: "Written for Claude Code; also runs in Antigravity, OpenCode, Codex, and MiniMax Code. Requires Node.js 20.10+, and Chrome/Chromium for headless verification checks."
metadata:
  opencode/slash: "true"
  category: "Design & Technical Visualization"
  tags:
    - isometric
    - svg
    - interactive
    - webgl
    - technical-diagram
    - linear-style
---

# Anatomy

This skill builds technical figures styled like precision mechanical instruments on a workbench: a heavy base on rubber feet, rails with tick rulers, a carriage on sintered bushings, knurled knobs, coil springs, a dial gauge with moving needle, and corner fasteners modeled down to minute dots. 

The reader understands the abstract concept because they recognize the physical machine. Every reading and motion is driven directly by a single underlying domain model.

---

## 1. The Core Philosophy

> **The object is the explanation.**  
> Never draw floating boxes, generic arrows, or abstract labels. Invent a real, precision-engineered physical machine whose mechanical operation maps 1:1 to the technical concept.

### Conceptual Mapping Examples

| Abstract Concept | Physical Metaphor Machine |
| :--- | :--- |
| **Shared GPU context serving multiple canvases** | Gantry plotter: a single print head traversing between 16 reagent wells |
| **Cache key invalidation / skip work** | Pin-tumbler lock: plug rotates only when every pin profile matches |
| **Memory allocation / byte-depth render targets** | Chest of seven drawers, each dimensioned to its byte depth |
| **Separable 2D convolution filter** | Bed-of-nails stamp positioned beside dual perpendicular rail combs |
| **Spring damper / rate limiter** | Calibrated test rig with leaf springs, counterweights, and dial indicator |
| **Elevation / height contour map** | Spring-loaded profile gauge pressed against a physical workpiece |
| **Facing-ratio / normal lighting** | Miniature optical darkroom turntable with positioned key and fill luminaires |

### Antipatterns to Avoid
- **Too Abstract:** Floating layered slabs, isolated cards, or labelled cubes.
- **Too Flat:** Monolithic shapes without seams, fasteners, cutaways, or internal mechanisms.
- **Floating Labels:** Leader lines with text callouts floating in air. Text belongs on physical dial faces, stamped plates, or within framed card containers.

---

## 2. Tier Sizing & Scope

| Tier | Complexity & Scope | Target Time | Criteria |
| :--- | :--- | :--- | :--- |
| **Figure** | 1 mechanism, 40–80 discrete parts, SVG with $\le 1$ WebGL canvas | $< 1$ hour | Default unit of work. Build immediately without asking. |
| **Hero** | 80–150 parts, multiple WebGL passes or full 3D assembly | 2–4 hours | Announce time budget, then proceed unless user specifies quick. |
| **Epic** | Multi-system industrial vehicle, plant, $> 150$ parts | $\ge 6$ hours | Propose Hero scope first; build only with explicit confirmation. |

---

## 3. Step-by-Step Workflow

1. **Establish the Mathematical Truth:**
   - Define sizes, stroke lengths, gear ratios, spring constants, and readouts before drawing.
   - Write a standalone pure model module (e.g., `model.ts` / `rig.ts`).

2. **Establish the Visual Hierarchy (Parts List):**
   - Inventory at least 40 parts into standard tiers:
     - **Base:** Baseplate, leveling feet, oil grooves, corner fasteners, asset tags, engraved rules.
     - **Structure:** Upright posts, guide rails, bracket blocks, mechanical limit stops.
     - **Mechanism:** Sliding carriage, bronze bushings, tension/compression springs, plungers, needle indicators.
     - **Controls:** Knurled thumbwheels, locking crowns, toggle switches, counter dials.
     - **Subject:** The primary focused component, highlighted with high-contrast tone.

3. **Establish World Coordinates & Projection:**
   - Units: 1 unit $\approx$ 1 mm of the physical apparatus ($x, y$ along ground plane, $z$ pointing up).
   - Camera: Isometric projection ($30^\circ$ elevation, default $45^\circ$ azimuth; use $35^\circ$–$60^\circ$ to reveal elongated features; $44^\circ$ for top-down vat/tank viewing).
   - Fit bounding box via `fitProjection(points, width, height, { pad, azimuth })`.

4. **Precompute Geometry & Shading:**
   - Static parts: Generate once using `slabOf`, `cylinder`, `extrude`, `planOutline`, `topTicks`, `knurl`, `coil`.
   - Lathe/Rotational components: Axis-agnostic turned profiles via `kit/lathe.mjs` (`lathe`, `solidOf`, `bandsOf`).
   - Piping & Wiring: Spline-routed segments via `kit/tube.mjs` (`tubePieces`, `crossingsOf`).
   - Tone Hierarchy:
     - **Base & Feet:** Low contrast / dark grounding tone.
     - **Structural Elements:** Neutral mid-tones.
     - **Subject / Focus:** High-contrast crisp tone.
     - **Single Lit Accent:** Exactly one pure accent state (pure white in dark mode; pure deep black in light mode).

5. **Enforce Painter's Sorting Order:**
   - Sort polygons strictly back-to-front, bottom-to-top using `depthOf`.
   - Bisect enveloping components: Split springs, clamping brackets, and outer sleeves into distinct rear and front geometry.
   - Pipe and line crossings must be mathematically registered using `A.settle(R, P)` and verified via `A.auditOrExit(R, P)`.

6. **Assemble the Card Frame:**
   - Enclose the SVG figure inside a standard engineering plate:
     - Top-left: Figure index (`Fig 01`).
     - Top-right: Machine title / spec designation.
     - Bottom-left: Interaction hint (`DRAG PLUNGER`, `CLICK TO CYCLE`).
     - Bottom-right: Monospace live telemetry readout driven by domain state.
     - Exterior: Technical caption and component key list below the card.

7. **Interactive Kinetics & Transitions:**
   - Use physical damping (critically damped springs or exponential decay follow).
   - Include ambient idle cycle when inactive; bind mouse/touch scrub interactions.
   - Respect `prefers-reduced-motion` media queries (snap immediately to representative resting frame).
   - Keep per-frame overhead minimal by mutating element attributes directly via DOM references.

---

## 4. Verification & QA Checks

Every figure must satisfy the following test suite prior to delivery:

- [ ] **4× Zoom Inspection:** Examine all mechanical junctions (flanges, elbows, collars, fasteners). No floating lines or open polygon seams.
- [ ] **Dual-Theme Fidelity:** Render both dark theme and light theme (`--light`).
- [ ] **Audit Zero (`node build.mjs --audit`):**
  - Clearance between non-contacting solids $\ge 1.5$ tube radii.
  - Zero intersections, self-overlaps, or loose disconnected terminals.
  - No synthetic geometric workarounds or hand-tuned depth offsets.
- [ ] **Line Termination Check (`node scripts/lines.mjs page.html`):**
  - Confirms every tick, seam, contour line, and pointer terminates on a valid edge, dot, or boundary stroke. Zero dangling lines.
- [ ] **Shader Monotonicity & Alpha Blend:**
  - Shader layers must crossfade without step-function pops.
  - Light mode uses premultiplied ink absorption curves rather than additive screen blends.

---

## 5. Directory & Asset Layout

```
kit/
├── iso-kit.ts          # Core geometry, projection, solid builders, and CSS
├── iso-kit.mjs         # Pure ESM build of the core kit for Node execution
├── lathe.mjs           # Rotational solids, smooth shading profiles, and glands
├── tube.mjs            # 3D pipe routing, depth slicing, and braided textures
├── audit.mjs           # Depth ordering solver, raycaster, and interference audit
├── gl.mjs              # WebGL isometric shader integration layer
├── turn.mjs            # Dynamic 3D rotation runtime (beta)
└── react/
    ├── draw.tsx        # Server-safe React SVG primitives
    └── live.tsx        # Client hooks (useReadout, useLoop, useSpring)
scripts/
├── capture.mjs         # Headless browser screenshot capture
├── drive.mjs           # Scripted automated browser interactions
├── lines.mjs           # Line-end continuity checker
└── print.mjs           # Vector A4/Letter PDF print generator
```