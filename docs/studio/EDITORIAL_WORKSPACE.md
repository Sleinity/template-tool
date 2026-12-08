# Studio Library and editing workspaces

## What changed

The Library uses one paper-colored surface. Each template has an aspect-preserving artwork stage, a serif title, design metadata and a named primary action. An unfinished output opens with **Continue draft**. The card menu offers **Start fresh…**, followed by a recovery decision. A fresh template offers **Create output**. During a lookup, **Open template** checks the current recovery slot on activation. A failed lookup leaves the action available and offers Retry on that card.

Visible cards share a queue of up to three recovery reads per mounted list. The list retains a status and, for a saved draft, its timestamp. The SDK repository owns the recovery payload. Opening an output rechecks the slot and acquires the editing session. Browsing the catalogue needs no editor or preview renderer.

Saved Settings identifies the template above a five-step wizard. The desktop stepper becomes a native current-step selector below 1024 CSS pixels. Fields places the count and type filter next to its heading. An expanded row uses a warm inset marker. Apply accepts a field draft, and Save changes in Review persists the configuration. Checks groups warnings by cause and links each actionable finding to its correction step.

The output editor keeps its continuous field panel, 40% initial zoom and header export action. Suggested presets open beneath the ordinary value. Escape closes the disclosure and returns focus to Presets. Options-only fields expose their selector directly. Image fields use a thumbnail beside Replace. Fit design, Fit field and zoom controls sit together above the stage. The tablet Content and Preview tabs share a renderer.

## Development and review

Run `pnpm --filter @sleinity/template-studio dev` to review Studio at the local URL printed by Vite. The private after/before browser driver accepts an output directory, a 0.6.1 ZIP, an RC.2 ZIP and a portrait ZIP. Its optional last argument supplies the retained pre-change Studio source directory. Run the baseline first in a sibling directory named `before`, then run the redesigned build in `after`.

The driver imports the supplied landscape 0.6.1 ZIP as Carrousel, adds suggested Color presets to the disposable record, and links the bundled Rethink Sans font. Now Hiring and Cover supply two portrait designs. The standalone RC.2 template and mixed Family use the supplied landscape ZIPs. Each run uses an isolated browser profile and storage. Supply Now Hiring beside Cover or set `STUDIO_EDITORIAL_HIRING_ZIP` to its path.

## Verification on 29 November 2026

Chromium 149.0.7827.55 exercised both retained and redesigned Studio sources against the same SDK and inputs. The reports and screenshots are under `release-verification-artifacts/studio-editorial-20261128`.

- Captured Library, expanded Fields, output and blocked export at 1440 × 900, 1024 × 768 and 768 × 1024. The desktop and portrait-tablet comparison sheets show the first three screens side by side. Additional captures cover long names and an invalid field at both narrower widths.
- In the redesigned Library, pending and failed recovery reads retained an open action, Retry recovered, and browsing opened zero output sessions. A draft created in another tab was detected when activating the original card. Starting fresh required confirmation. Escape returned keyboard focus to the originating menu button.
- Real 200% browser zoom reduced the available layout width from 1440 to 720 CSS pixels. Returning to the Library from the narrow editing view preserved the pending edit. The small-screen recovery flow also passed at 390 CSS pixels.
- The setup checks, single and Family recovery suites, and 88 Choices checkpoints passed. Injected blocked-storage failures retained entered work for Retry. A cleanup-only retry produced one download in total for each session type. The portable suite, Studio typecheck and production build passed.
- The supplied 0.6.1 and RC.2 ZIPs each passed editing, Reset, save/reopen and latest-value PNG export. The mixed Family also passed design switching. All three runs observed one preview canvas and a stable camera while typing. Each 1920 × 1080 export had the same decoded RGBA hash as its corresponding pre-redesign export.

| Workflow | Median input, before → after | Median preview, before → after | Before and after PNG pixel SHA-256 |
| --- | --- | --- | --- |
| 0.6.1 single | 8.6 → 7.3 ms | 198.6 → 199.9 ms | `f68ff8d7a696ec5d96f99486da0a9cd3c9df10c2bad28545931f618f404526e4` |
| RC.2 single | 7.0 → 4.9 ms | 245.1 → 238.7 ms | `43cf46ad68dc4931618841207a1eb66ddb79cd766785f76c7c9143d39d1149d6` |
| Mixed Family, RC.2 selected | 3.6 → 5.8 ms | 266.5 → 265.5 ms | `43cf46ad68dc4931618841207a1eb66ddb79cd766785f76c7c9143d39d1149d6` |

Each median covers five sequential keystrokes in one local browser run. Timing starts at keydown and ends at the next animation frame after the expected input value or preview text appears. Preview catch-up includes the existing draft scheduling delay. These small samples describe the observed interaction and do not establish a speed improvement. Both `report.json` files retain the individual observations and source ZIP/font hashes.

## Scope of the evidence

The open Studio Library was inspected with the user's saved Carrousel, Now-Hiring and Cover records. Their card actions identified all three recoverable drafts. Opening Carrousel Settings showed the template context, five-step navigation, field count and type filter. The Library was restored after inspection. The isolated workflow screenshots use the supplied Car landscape ZIPs. The historical Carrousel fidelity fixture has a separate identity and release gate.

The historical Studio workflow-acceptance driver reaches the Designs step and stops while adding its registered banner-crop ZIP. The ZIP declares producer 0.6.0. The current SDK producer policy admits 0.6.1, the two 0.6.2 release candidates and 0.6.2. That historical test remains an open qualification item. A mixed-version Family from the supplied packages covers the redesign's Family path. Screen-reader testing with assistive technology and the exporter release gate were outside this browser run.

The Studio palette gives a 14.70:1 contrast ratio for ink on paper, 6.37:1 for gallery metadata on paper, 16.17:1 for white on primary actions, and 5.80:1 for the warm focus marker on paper. These are computed sRGB color-pair ratios. The screenshot checks use reduced motion.
