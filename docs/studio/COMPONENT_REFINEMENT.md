# Studio component refinement

The Library, output editor and template wizard share the editorial controls. The existing development showcase includes a Studio component sheet at `/?studio-design-system=editorial`.

| Reference | Studio decision |
| --- | --- |
| Epoch and Ataraxis | Georgia titles and captions, warm paper and artwork-led color. Rethink Sans keeps labels, values and actions readable at working sizes. |
| Rose and 418 | Compact control groups for preview tools, segmented views, Color and Image. Shared spacing and alignment keep options easy to scan. |
| Shopping overlay | Solid ink for the next action in each workspace. Secondary actions use stone and overflow menus stay quiet until focused or opened. |
| First Star Ventures | Rust rules and clay surfaces identify the current step, active field configuration and keyboard focus. Feedback colors carry visible labels or icons. |

The Library caption places the overflow button beside the template name. A single named action covers the artwork and caption. Draft status determines its action, and the card menu retains the separate Start fresh confirmation.

The editor uses a serif template title, compact save feedback next to Export PNG, and one preview toolbar. Content stays in authored order with Reset beside each value. Add template and saved Settings share a serif step title, compact navigation, simpler preview surround and a persistent footer. Field configuration still applies locally before Review saves it.

The palette measures 14.70:1 for ink on paper and 6.37:1 for muted metadata on paper. Rust measures 5.80:1 on paper and 5.21:1 on the clay selection. The control outline measures at least 3.13:1 on the four Studio surfaces. These values are calculated sRGB color-pair ratios.

## Reproduce the browser review

Use `scripts/studio-product/editorial-verify.mjs` with the output directory, the supplied 0.6.1 and RC.2 landscape ZIPs, and Cover. Keep Now Hiring beside Cover or provide `STUDIO_EDITORIAL_HIRING_ZIP`. Pass the retained Studio source directory as the final argument for the baseline run. Run the baseline into `before` and the current Studio into its sibling `after` so the harness can compare input identities and decoded PNG hashes. Both runs use the same SDK, bundled font and isolated profile. They use reduced motion and record the Chromium version.

## Verified on 29 November 2026

The desktop and tablet comparison sheets and raw captures are under `release-verification-artifacts/studio-refinement-20261129`. The captures include the Library with real artwork, Add template, expanded Choices, a recoverable draft, an open ellipsis menu, blocked export, long names and validation messages above the footer.

- Chromium 149.0.7827.55 passed the layout checks at 1440 × 900, 1024 × 768 and 768 × 1024. Settings and preview fit side by side at 1024 px. The output canvas instance survives tablet view switches. Browser zoom at 200% reflows the Library and retains pending edits when returning from the small-screen orientation view.
- Library menu Home and End navigation moved to the first and last actions. Escape returned focus to the menu trigger. Presets opened and closed by keyboard. The reduced-motion context reported an effectively instantaneous transition for the menu trigger.
- Pending and failed recovery lookups retained an open action, cross-tab activation rechecked draft status, and browsing created zero output sessions. Small-screen recovery and menu focus restoration passed.
- Both supplied ZIPs and a mixed-version Family passed edit, Reset, save/reopen and latest-value PNG export. The comparison verified one mounted canvas and a stable camera while typing. All three 1920 × 1080 decoded PNGs matched their respective baseline pixel hashes.
- The portable suite, Studio production build and typecheck, 20 setup checks, single and Family recovery suites, and 88 Choices checkpoints passed. Current-run logs accompany the captures.

| Output workflow | Decoded PNG SHA-256 before and after |
| --- | --- |
| 0.6.1 single | `f68ff8d7a696ec5d96f99486da0a9cd3c9df10c2bad28545931f618f404526e4` |
| RC.2 single | `43cf46ad68dc4931618841207a1eb66ddb79cd766785f76c7c9143d39d1149d6` |
| Mixed Family, RC.2 selected | `43cf46ad68dc4931618841207a1eb66ddb79cd766785f76c7c9143d39d1149d6` |

The screenshot review used stored captures from the automated browser run. Manual screen-reader coverage remains unverified. This Studio comparison is separate from the historical exporter qualification.
