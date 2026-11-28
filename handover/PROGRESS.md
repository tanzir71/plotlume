# Progress

Append-only ledger. The executor appends one report per card (template in each card). The run
loop appends one status line per card. The planner curates "Codebase Patterns".

## Codebase Patterns

Facts every later card should know. Planner-curated; executors may propose additions in the
"Learnings" line of their report.

- (none yet)

## Deviations

Choices an executor made that its card did not dictate. The planner reviews these at every
checkpoint.

- (none yet)

## Log

### C0: Baseline checkpoint: the planner baseline is green
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `pnpm --filter @plotlume/contracts build` -> exit 0 (prerequisite: tools typecheck resolves `@plotlume/contracts` from `dist`); `powershell ... verify.ps1 -Card C0` with `NODE_ENV=test` -> `GATE PASS C0`
- Deviations: none to source files. The host shell exports `NODE_ENV=production`, so the gate must run with `NODE_ENV=test`; otherwise React loads its production build and `React.act` is missing in web tests.
- Learnings: Build `@plotlume/contracts` before typechecking; run gates with `NODE_ENV=test` on this machine.

### T001: Render the Multi-line chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/multi-line.ts`, `packages/render/src/charts/time/multi-line.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T001` (with `NODE_ENV=test`, `NO_COLOR=1`) -> `GATE PASS T001`
- Deviations: none
- Learnings: Gate string checks need `NO_COLOR=1`, otherwise Vitest ANSI codes break literal matches like `Tests  2 passed (2)`.

### T002: Render the Area chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/area.ts`, `packages/render/src/charts/time/area.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T002` -> `GATE PASS T002`
- Deviations: none
- Learnings: none

### T003: Render the Stacked area chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/stacked-area.ts`, `packages/render/src/charts/time/stacked-area.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T003` -> `GATE PASS T003`
- Deviations: none
- Learnings: none

### T004: Render the Step line chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/step-line.ts`, `packages/render/src/charts/time/step-line.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T004` -> `GATE PASS T004`
- Deviations: none
- Learnings: none

### T005: Render the Slope chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/slope.ts`, `packages/render/src/charts/time/slope.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T005` -> `GATE PASS T005`
- Deviations: none
- Learnings: none

### T006: Render the Bump chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/bump.ts`, `packages/render/src/charts/time/bump.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T006` -> `GATE PASS T006`
- Deviations: none
- Learnings: none

### T007: Render the Small multiples chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/small-multiples.ts`, `packages/render/src/charts/time/small-multiples.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `pnpm exec prettier --write ...` -> unchanged; `verify.ps1 -Card T007` -> `GATE PASS T007`
- Deviations: none
- Learnings: none

### T008: Render the Column + line chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/time/column-line.ts`, `packages/render/src/charts/time/column-line.test.ts`, `packages/render/src/charts/time/index.ts`
- Commands run: `verify.ps1 -Card T008` -> `GATE PASS T008`; prettier check passed as part of the gate
- Deviations: removed one duplicate import that a local helper inserted while validating it
- Learnings: none

### T009: Render the Bar chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/bar.ts`, `packages/render/src/charts/compare/bar.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T009` -> `GATE PASS T009`
- Deviations: none
- Learnings: none

### T010: Render the Grouped column chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/grouped-column.ts`, `packages/render/src/charts/compare/grouped-column.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T010` -> `GATE PASS T010`
- Deviations: none
- Learnings: none

### T011: Render the Stacked column chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/stacked-column.ts`, `packages/render/src/charts/compare/stacked-column.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T011` -> `GATE PASS T011`
- Deviations: none
- Learnings: none

### T012: Render the 100% stacked bar chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/stacked-bar-100.ts`, `packages/render/src/charts/compare/stacked-bar-100.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T012` -> `GATE PASS T012`
- Deviations: none
- Learnings: none

### T013: Render the Diverging bar chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/diverging-bar.ts`, `packages/render/src/charts/compare/diverging-bar.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T013` -> `GATE PASS T013`
- Deviations: none
- Learnings: none

### T014: Render the Dot plot chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/dot-plot.ts`, `packages/render/src/charts/compare/dot-plot.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T014` -> `GATE PASS T014`
- Deviations: none
- Learnings: none

### T015: Render the Lollipop chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/lollipop.ts`, `packages/render/src/charts/compare/lollipop.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T015` -> `GATE PASS T015`
- Deviations: none
- Learnings: none

### T016: Render the Dumbbell chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/compare/dumbbell.ts`, `packages/render/src/charts/compare/dumbbell.test.ts`, `packages/render/src/charts/compare/index.ts`
- Commands run: `verify.ps1 -Card T016` -> `GATE PASS T016`
- Deviations: none
- Learnings: none

### C1: Phase 1 checkpoint: time and compare charts render and conform
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C1` -> `GATE PASS C1` (render tests, render typecheck, `pnpm lint`)
- Deviations: none
- Learnings: none

### T017: Render the Donut chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/part/donut.ts`, `packages/render/src/charts/part/donut.test.ts`, `packages/render/src/charts/part/index.ts`
- Commands run: `verify.ps1 -Card T017` -> `GATE PASS T017`
- Deviations: none
- Learnings: none

### T018: Render the Treemap chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/part/treemap.ts`, `packages/render/src/charts/part/treemap.test.ts`, `packages/render/src/charts/part/index.ts`
- Commands run: `verify.ps1 -Card T018` -> `GATE PASS T018`
- Deviations: none
- Learnings: none

### T019: Render the Waffle chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/part/waffle.ts`, `packages/render/src/charts/part/waffle.test.ts`, `packages/render/src/charts/part/index.ts`
- Commands run: `verify.ps1 -Card T019` -> `GATE PASS T019`
- Deviations: none
- Learnings: none

### T020: Render the Sunburst chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/part/sunburst.ts`, `packages/render/src/charts/part/sunburst.test.ts`, `packages/render/src/charts/part/index.ts`
- Commands run: `verify.ps1 -Card T020` -> `GATE PASS T020`
- Deviations: none
- Learnings: none

### T021: Render the Box plot chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/distribution/box-plot.ts`, `packages/render/src/charts/distribution/box-plot.test.ts`, `packages/render/src/charts/distribution/index.ts`
- Commands run: `verify.ps1 -Card T021` -> `GATE PASS T021`
- Deviations: none
- Learnings: none

### T022: Render the Beeswarm chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/distribution/beeswarm.ts`, `packages/render/src/charts/distribution/beeswarm.test.ts`, `packages/render/src/charts/distribution/index.ts`
- Commands run: `verify.ps1 -Card T022` -> `GATE PASS T022`
- Deviations: none
- Learnings: none

### T023: Render the Ridgeline chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/distribution/ridgeline.ts`, `packages/render/src/charts/distribution/ridgeline.test.ts`, `packages/render/src/charts/distribution/index.ts`
- Commands run: `verify.ps1 -Card T023` -> `GATE PASS T023`
- Deviations: none
- Learnings: none

### T024: Render the Violin chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/distribution/violin.ts`, `packages/render/src/charts/distribution/violin.test.ts`, `packages/render/src/charts/distribution/index.ts`
- Commands run: `verify.ps1 -Card T024` -> `GATE PASS T024`
- Deviations: none
- Learnings: none

### C2: Phase 2 checkpoint: part-to-whole and distribution charts render and conform
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C2` -> `GATE PASS C2`
- Deviations: none
- Learnings: none

### T025: Render the Bubble chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/relationship/bubble.ts`, `packages/render/src/charts/relationship/bubble.test.ts`, `packages/render/src/charts/relationship/index.ts`
- Commands run: `verify.ps1 -Card T025` -> `GATE PASS T025`
- Deviations: none
- Learnings: none

### T026: Render the Connected scatter chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/relationship/connected-scatter.ts`, `packages/render/src/charts/relationship/connected-scatter.test.ts`, `packages/render/src/charts/relationship/index.ts`
- Commands run: `verify.ps1 -Card T026` -> `GATE PASS T026`
- Deviations: none
- Learnings: none

### T027: Render the Heatmap chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/relationship/heatmap.ts`, `packages/render/src/charts/relationship/heatmap.test.ts`, `packages/render/src/charts/relationship/index.ts`
- Commands run: `verify.ps1 -Card T027` -> `GATE PASS T027`
- Deviations: none
- Learnings: none

### T028: Render the Scatter + trend chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/relationship/scatter-trend.ts`, `packages/render/src/charts/relationship/scatter-trend.test.ts`, `packages/render/src/charts/relationship/index.ts`
- Commands run: `verify.ps1 -Card T028` -> `GATE PASS T028`
- Deviations: none
- Learnings: none

### T029: Render the Sankey chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/flow/sankey.ts`, `packages/render/src/charts/flow/sankey.test.ts`, `packages/render/src/charts/flow/index.ts`
- Commands run: `verify.ps1 -Card T029` -> `GATE PASS T029`
- Deviations: none
- Learnings: none

### T030: Render the Funnel chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/flow/funnel.ts`, `packages/render/src/charts/flow/funnel.test.ts`, `packages/render/src/charts/flow/index.ts`
- Commands run: `verify.ps1 -Card T030` -> `GATE PASS T030`
- Deviations: none
- Learnings: none

### T031: Render the Gantt chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/flow/gantt.ts`, `packages/render/src/charts/flow/gantt.test.ts`, `packages/render/src/charts/flow/index.ts`
- Commands run: `verify.ps1 -Card T031` -> `GATE PASS T031`
- Deviations: none
- Learnings: none

### C3: Phase 3 checkpoint: relationship and flow charts render and conform
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C3` -> `GATE PASS C3`
- Deviations: none
- Learnings: none

### T032: Render the Symbol map chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/maps/symbol-map.ts`, `packages/render/src/charts/maps/symbol-map.test.ts`, `packages/render/src/charts/maps/index.ts`
- Commands run: `verify.ps1 -Card T032` -> `GATE PASS T032`
- Deviations: none
- Learnings: none

### T033: Render the Tile grid map chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/maps/tile-grid-map.ts`, `packages/render/src/charts/maps/tile-grid-map.test.ts`, `packages/render/src/charts/maps/index.ts`
- Commands run: `verify.ps1 -Card T033` -> `GATE PASS T033`
- Deviations: none
- Learnings: none

### T034: Render the Hex map chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/maps/hex-map.ts`, `packages/render/src/charts/maps/hex-map.test.ts`, `packages/render/src/charts/maps/index.ts`
- Commands run: `verify.ps1 -Card T034` -> `GATE PASS T034`
- Deviations: none
- Learnings: none

### T035: Render the KPI + sparkline chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/numbers/kpi-sparkline.ts`, `packages/render/src/charts/numbers/kpi-sparkline.test.ts`, `packages/render/src/charts/numbers/index.ts`
- Commands run: `verify.ps1 -Card T035` -> `GATE PASS T035`
- Deviations: none
- Learnings: none

### T036: Render the Bullet chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/numbers/bullet.ts`, `packages/render/src/charts/numbers/bullet.test.ts`, `packages/render/src/charts/numbers/index.ts`
- Commands run: `verify.ps1 -Card T036` -> `GATE PASS T036`
- Deviations: none
- Learnings: none

### T037: Render the Table chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/numbers/table.ts`, `packages/render/src/charts/numbers/table.test.ts`, `packages/render/src/charts/numbers/index.ts`
- Commands run: `verify.ps1 -Card T037` -> `GATE PASS T037`
- Deviations: none
- Learnings: none

### T038: Render the Calendar heatmap chart
- Result: GATE PASS
- Files changed: `packages/render/src/charts/numbers/calendar-heatmap.ts`, `packages/render/src/charts/numbers/calendar-heatmap.test.ts`, `packages/render/src/charts/numbers/index.ts`
- Commands run: `verify.ps1 -Card T038` -> `GATE PASS T038`
- Deviations: none
- Learnings: none

### C4: Phase 4 checkpoint: maps and number charts render and conform
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C4` -> `GATE PASS C4`
- Deviations: none
- Learnings: none

### T039: Export a chart as a standalone HTML page
- Result: GATE PASS
- Files changed: `packages/render/src/exports/html.ts`, `packages/render/src/exports/html.test.ts`
- Commands run: `verify.ps1 -Card T039` -> `GATE PASS T039`
- Deviations: none
- Learnings: none

### T040: Export a chart as Mermaid source
- Result: GATE PASS
- Files changed: `packages/render/src/exports/mermaid.ts`, `packages/render/src/exports/mermaid.test.ts`
- Commands run: `verify.ps1 -Card T040` -> `GATE PASS T040`
- Deviations: none
- Learnings: none

### T041: Export a chart as canonical JSON
- Result: GATE PASS
- Files changed: `packages/render/src/exports/json.ts`, `packages/render/src/exports/json.test.ts`
- Commands run: `verify.ps1 -Card T041` -> `GATE PASS T041`
- Deviations: none
- Learnings: none

### T042: Export a chart as an embed snippet for static pages
- Result: GATE PASS
- Files changed: `packages/render/src/exports/embed-snippet.ts`, `packages/render/src/exports/embed-snippet.test.ts`
- Commands run: `verify.ps1 -Card T042` -> `GATE PASS T042`
- Deviations: none
- Learnings: none

### T043: Upgrade stored v1 specs to chart spec v2
- Result: GATE PASS
- Files changed: `packages/render/src/upgrade.ts`, `packages/render/src/upgrade.test.ts`
- Commands run: `verify.ps1 -Card T043` -> `GATE PASS T043`
- Deviations: none
- Learnings: none

### T044: Recommend chart types for a dataset
- Result: GATE PASS
- Files changed: `packages/render/src/recommend.ts`, `packages/render/src/recommend.test.ts`
- Commands run: `verify.ps1 -Card T044` -> `GATE PASS T044`
- Deviations: none
- Learnings: none

### T045: Build the static chart gallery
- Result: GATE PASS
- Files changed: `packages/render/scripts/build-gallery.ts`
- Commands run: `verify.ps1 -Card T045` -> `GATE PASS T045`
- Deviations: none
- Learnings: none

### S001: Re-export the render exports and adapters from @plotlume/render
- Result: GATE PASS
- Files changed: `packages/render/src/index.ts`, `packages/render/src/public-api.test.ts`
- Commands run: `verify.ps1 -Card S001` -> `GATE PASS S001`
- Deviations: none
- Learnings: none

### C5: Phase 5 checkpoint: exports, adapters and gallery work together
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C5` -> `GATE PASS C5`
- Deviations: none
- Learnings: none

### T046: Build the plotlume-chart custom element
- Result: GATE PASS
- Files changed: `packages/embed/src/element.ts`, `packages/embed/src/element.test.ts`
- Commands run: `verify.ps1 -Card T046` -> `GATE PASS T046`
- Deviations: none
- Learnings: none

### T047: Bundle the embed as one script for static sites
- Result: GATE PASS
- Files changed: `packages/embed/scripts/bundle.ts`
- Commands run: `verify.ps1 -Card T047` -> `GATE PASS T047`
- Deviations: none
- Learnings: none

### T048: Add the GitHub Pages demo page
- Result: GATE PASS
- Files changed: `packages/embed/demo/index.html`, `packages/embed/demo/revenue-by-channel.json`, `packages/embed/src/demo.test.ts`
- Commands run: `verify.ps1 -Card T048` -> `GATE PASS T048`
- Deviations: none
- Learnings: none

### S002: Register plotlume-chart with the real renderer in the embed entry
- Result: GATE PASS
- Files changed: `packages/embed/src/index.ts`, `packages/embed/src/index.test.ts`
- Commands run: `verify.ps1 -Card S002` -> `GATE PASS S002`
- Deviations: none
- Learnings: none

### C6: Phase 6 checkpoint: the embed element renders real charts and bundles
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C6` -> `GATE PASS C6`
- Deviations: none
- Learnings: none

### T049: Build the v2 public spec and SVG routes
- Result: GATE PASS
- Files changed: `apps/api/src/v2-public.ts`, `apps/api/src/v2-public.test.ts`
- Commands run: `verify.ps1 -Card T049` -> `GATE PASS T049`
- Deviations: none
- Learnings: none

### S003: Mount the v2 public routes in the API app
- Result: GATE PASS
- Files changed: `apps/api/src/app.ts`, `apps/api/src/v2-public.integration.test.ts`
- Commands run: `verify.ps1 -Card S003` -> `GATE PASS S003`
- Deviations: none
- Learnings: none

### C7: Phase 7 checkpoint: the API serves v2 specs and SVG
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C7` -> `GATE PASS C7`
- Deviations: none
- Learnings: none

### T050: Add the PortableChart React component
- Result: GATE PASS
- Files changed: `apps/web/src/components/PortableChart.tsx`, `apps/web/src/components/PortableChart.test.tsx`
- Commands run: `verify.ps1 -Card T050` -> `GATE PASS T050`
- Deviations: none
- Learnings: none

### T051: Build the chart gallery page
- Result: GATE PASS
- Files changed: `apps/web/src/pages/GalleryPage.tsx`, `apps/web/src/pages/GalleryPage.test.tsx`, `apps/web/src/styles.css`
- Commands run: `verify.ps1 -Card T051` -> `GATE PASS T051`
- Deviations: none
- Learnings: none

### T052: Document the render and embed packages
- Result: GATE PASS
- Files changed: `packages/render/README.md`, `packages/embed/README.md`, `packages/render/src/readme.test.ts`, `packages/embed/src/readme.test.ts`
- Commands run: `verify.ps1 -Card T052` -> `GATE PASS T052`
- Deviations: none
- Learnings: none

### S004: Route /gallery to the chart gallery page
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/gallery-route.test.tsx`
- Commands run: `verify.ps1 -Card S004` -> `GATE PASS S004`
- Deviations: none
- Learnings: heavy web render tests need `VITEST_MAX_WORKERS=2`; with the default worker count the full web suite hits 5 s timeouts from CPU contention.

### C8: Final checkpoint: the whole repository is green and builds
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C8` -> `GATE PASS C8`
- Deviations: none
- Learnings: none

### T053: Redesign the public header and footer
- Result: GATE PASS
- Files changed: `apps/web/src/components/public-shell.css`, `apps/web/src/components/PublicShell.test.tsx`, `apps/web/src/components/PublicShell.tsx`, `apps/web/src/auth/AuthRuntime.test.tsx`
- Commands run: `verify.ps1 -Card T053` -> `GATE PASS T053`
- Deviations: none
- Learnings: none

### T054: Build the landing hero
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Hero.tsx`, `apps/web/src/landing/hero.css`, `apps/web/src/landing/Hero.test.tsx`
- Commands run: `verify.ps1 -Card T054` -> `GATE PASS T054`
- Deviations: none
- Learnings: none

### T055: Build the chart types section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/families.ts`, `apps/web/src/landing/ChartTypes.tsx`, `apps/web/src/landing/chart-types.css`, `apps/web/src/landing/ChartTypes.test.tsx`
- Commands run: `verify.ps1 -Card T055` -> `GATE PASS T055`
- Deviations: none
- Learnings: none

### T056: Build the destinations section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Destinations.tsx`, `apps/web/src/landing/destinations.css`, `apps/web/src/landing/Destinations.test.tsx`
- Commands run: `verify.ps1 -Card T056` -> `GATE PASS T056`
- Deviations: none
- Learnings: none

### T057: Build the receipts section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Receipts.tsx`, `apps/web/src/landing/receipts.css`, `apps/web/src/landing/Receipts.test.tsx`
- Commands run: `verify.ps1 -Card T057` -> `GATE PASS T057`
- Deviations: none
- Learnings: none

### T058: Build the GitHub Action section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/ActionSection.tsx`, `apps/web/src/landing/action-section.css`, `apps/web/src/landing/ActionSection.test.tsx`
- Commands run: `verify.ps1 -Card T058` -> `GATE PASS T058`
- Deviations: none
- Learnings: none

### T059: Build the agents section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/AgentsSection.tsx`, `apps/web/src/landing/agents-section.css`, `apps/web/src/landing/AgentsSection.test.tsx`
- Commands run: `verify.ps1 -Card T059` -> `GATE PASS T059`
- Deviations: none
- Learnings: none

### T060: Build the open spec section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/OpenSpec.tsx`, `apps/web/src/landing/open-spec.css`, `apps/web/src/landing/OpenSpec.test.tsx`
- Commands run: `verify.ps1 -Card T060` -> `GATE PASS T060`
- Deviations: none
- Learnings: none

### T061: Build the comparison section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Comparison.tsx`, `apps/web/src/landing/comparison.css`, `apps/web/src/landing/Comparison.test.tsx`
- Commands run: `verify.ps1 -Card T061` -> `GATE PASS T061`
- Deviations: none
- Learnings: none

### T062: Build the pricing section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Pricing.tsx`, `apps/web/src/landing/pricing.css`, `apps/web/src/landing/Pricing.test.tsx`
- Commands run: `verify.ps1 -Card T062` -> `GATE PASS T062`
- Deviations: none
- Learnings: none

### T063: Build the questions section
- Result: GATE PASS
- Files changed: `apps/web/src/landing/Questions.tsx`, `apps/web/src/landing/questions.css`, `apps/web/src/landing/Questions.test.tsx`
- Commands run: `verify.ps1 -Card T063` -> `GATE PASS T063`
- Deviations: none
- Learnings: none

### T064: Build the closing call to action
- Result: GATE PASS
- Files changed: `apps/web/src/landing/FinalCta.tsx`, `apps/web/src/landing/final-cta.css`, `apps/web/src/landing/FinalCta.test.tsx`
- Commands run: `verify.ps1 -Card T064` -> `GATE PASS T064`
- Deviations: none
- Learnings: none

### T065: Assemble the landing page
- Result: GATE PASS
- Files changed: `apps/web/src/landing/LandingPage.tsx`, `apps/web/src/landing/LandingPage.test.tsx`, `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`
- Commands run: `verify.ps1 -Card T065` -> `GATE PASS T065`
- Deviations: none
- Learnings: none

### T066: Rebuild the pricing page from the landing sections
- Result: GATE PASS
- Files changed: `apps/web/src/pages/PricingPage.test.tsx`, `apps/web/src/pages/PricingPage.tsx`, `apps/web/src/seo/routes.ts`, `scripts/prerender.test.ts`, `apps/web/src/App.test.tsx`
- Commands run: `verify.ps1 -Card T066` -> `GATE PASS T066`
- Deviations: none
- Learnings: none

### S005: Route the home page to the landing page
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`, `apps/web/src/live-hydration.test.tsx`
- Commands run: `verify.ps1 -Card S005` -> `GATE PASS S005`
- Deviations: none
- Learnings: none

### C9: Phase 9 checkpoint: the public site is redesigned
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C9` -> `GATE PASS C9`
- Deviations: none
- Learnings: none

### T067: Write the chart type page content
- Result: GATE PASS
- Files changed: `apps/web/src/charts/content.ts`, `apps/web/src/charts/content.test.ts`
- Commands run: `verify.ps1 -Card T067` -> `GATE PASS T067`
- Deviations: none
- Learnings: none

### T068: Prerender one SEO page per chart type
- Result: GATE PASS
- Files changed: `apps/web/src/seo/routes.ts`, `scripts/prerender.ts`, `scripts/prerender.test.ts`
- Commands run: `verify.ps1 -Card T068` -> `GATE PASS T068`
- Deviations: none
- Learnings: none

### T069: Build the chart type page
- Result: GATE PASS
- Files changed: `apps/web/src/charts/ChartTypePage.tsx`, `apps/web/src/charts/chart-type-page.css`, `apps/web/src/charts/ChartTypePage.test.tsx`
- Commands run: `verify.ps1 -Card T069` -> `GATE PASS T069`
- Deviations: none
- Learnings: none

### S006: Route chart type pages
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`
- Commands run: `verify.ps1 -Card S006` -> `GATE PASS S006`
- Deviations: none
- Learnings: none

### C10: Phase 10 checkpoint: chart type pages are live and prerendered
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C10` -> `GATE PASS C10`
- Deviations: none
- Learnings: none

### T070: Match chart types to a dataset
- Result: GATE PASS
- Files changed: `apps/web/src/studio/fit.ts`, `apps/web/src/studio/fit.test.ts`
- Commands run: `verify.ps1 -Card T070` -> `GATE PASS T070`
- Deviations: none
- Learnings: none

### T071: Write the studio state model
- Result: GATE PASS
- Files changed: `apps/web/src/studio/model.ts`, `apps/web/src/studio/model.test.ts`
- Commands run: `verify.ps1 -Card T071` -> `GATE PASS T071`
- Deviations: none
- Learnings: none

### T072: Build the studio top bar
- Result: GATE PASS
- Files changed: `apps/web/src/studio/StudioTopBar.tsx`, `apps/web/src/studio/studio-top-bar.css`, `apps/web/src/studio/StudioTopBar.test.tsx`
- Commands run: `verify.ps1 -Card T072` -> `GATE PASS T072`
- Deviations: none
- Learnings: none

### T073: Build the studio data panel
- Result: GATE PASS
- Files changed: `apps/web/src/studio/DataPanel.tsx`, `apps/web/src/studio/data-panel.css`, `apps/web/src/studio/DataPanel.test.tsx`
- Commands run: `verify.ps1 -Card T073` -> `GATE PASS T073`
- Deviations: none
- Learnings: none

### T074: Build the studio chart canvas
- Result: GATE PASS
- Files changed: `apps/web/src/studio/ChartCanvas.tsx`, `apps/web/src/studio/chart-canvas.css`, `apps/web/src/studio/ChartCanvas.test.tsx`
- Commands run: `verify.ps1 -Card T074` -> `GATE PASS T074`
- Deviations: none
- Learnings: none

### T075: Build the studio inspector
- Result: GATE PASS
- Files changed: `apps/web/src/studio/Inspector.tsx`, `apps/web/src/studio/inspector.css`, `apps/web/src/studio/Inspector.test.tsx`
- Commands run: `verify.ps1 -Card T075` -> `GATE PASS T075`
- Deviations: none
- Learnings: none

### T076: Build the studio prompt bar
- Result: GATE PASS
- Files changed: `apps/web/src/studio/PromptBar.tsx`, `apps/web/src/studio/prompt-bar.css`, `apps/web/src/studio/PromptBar.test.tsx`
- Commands run: `verify.ps1 -Card T076` -> `GATE PASS T076`
- Deviations: none
- Learnings: none

### T077: Build the chart type browser
- Result: GATE PASS
- Files changed: `apps/web/src/studio/TypeBrowser.tsx`, `apps/web/src/studio/type-browser.css`, `apps/web/src/studio/TypeBrowser.test.tsx`
- Commands run: `verify.ps1 -Card T077` -> `GATE PASS T077`
- Deviations: none
- Learnings: none

### T078: Build the studio state screens
- Result: GATE PASS
- Files changed: `apps/web/src/studio/StudioStates.tsx`, `apps/web/src/studio/studio-states.css`, `apps/web/src/studio/StudioStates.test.tsx`
- Commands run: `verify.ps1 -Card T078` -> `GATE PASS T078`
- Deviations: none
- Learnings: none

### T079: Assemble the studio page
- Result: GATE PASS
- Files changed: `apps/web/src/studio/StudioPage.tsx`, `apps/web/src/studio/studio-page.css`, `apps/web/src/studio/StudioPage.test.tsx`
- Commands run: `verify.ps1 -Card T079` -> `GATE PASS T079`
- Deviations: none
- Learnings: none

### S007: Route the studio
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`
- Commands run: `verify.ps1 -Card S007` -> `GATE PASS S007`
- Deviations: none
- Learnings: none

### C11: Phase 11 checkpoint: the studio works end to end
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C11` -> `GATE PASS C11`
- Deviations: none
- Learnings: none

### T080: Build the publish exports
- Result: GATE PASS
- Files changed: `apps/web/src/publish/exports.ts`, `apps/web/src/publish/exports.test.ts`
- Commands run: `verify.ps1 -Card T080` -> `GATE PASS T080`
- Deviations: none
- Learnings: none

### T081: Build the publish dialog
- Result: GATE PASS
- Files changed: `apps/web/src/publish/PublishDialog.tsx`, `apps/web/src/publish/publish-dialog.css`, `apps/web/src/publish/PublishDialog.test.tsx`
- Commands run: `verify.ps1 -Card T081` -> `GATE PASS T081`
- Deviations: none
- Learnings: none

### S008: Open the publish dialog from the studio
- Result: GATE PASS
- Files changed: `apps/web/src/studio/StudioPage.tsx`, `apps/web/src/studio/StudioPage.test.tsx`
- Commands run: `verify.ps1 -Card S008` -> `GATE PASS S008`
- Deviations: none
- Learnings: none

### T082: Redesign the dashboard navigation
- Result: GATE PASS
- Files changed: `apps/web/src/app/dashboard-shell.css`, `apps/web/src/app/DashboardShell.tsx`, `apps/web/src/app/DashboardShell.test.tsx`
- Commands run: `verify.ps1 -Card T082` -> `GATE PASS T082`
- Deviations: none
- Learnings: none

### T083: Build the charts library page
- Result: GATE PASS
- Files changed: `apps/web/src/library/LibraryPage.tsx`, `apps/web/src/library/library.css`, `apps/web/src/library/LibraryPage.test.tsx`
- Commands run: `verify.ps1 -Card T083` -> `GATE PASS T083`
- Deviations: none
- Learnings: none

### S009: Route the charts library
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`
- Commands run: `verify.ps1 -Card S009` -> `GATE PASS S009`
- Deviations: none
- Learnings: none

### C12: Phase 12 checkpoint: publishing and the library work
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C12` -> `GATE PASS C12`
- Deviations: none
- Learnings: none

### T084: Build the Action runs page
- Result: GATE PASS
- Files changed: `apps/web/src/distribution/ActionRunsPage.tsx`, `apps/web/src/distribution/action-runs.css`, `apps/web/src/distribution/ActionRunsPage.test.tsx`
- Commands run: `verify.ps1 -Card T084` -> `GATE PASS T084`
- Deviations: none
- Learnings: none

### T085: Build the agents page
- Result: GATE PASS
- Files changed: `apps/web/src/distribution/AgentsPage.tsx`, `apps/web/src/distribution/agents-page.css`, `apps/web/src/distribution/AgentsPage.test.tsx`
- Commands run: `verify.ps1 -Card T085` -> `GATE PASS T085`
- Deviations: none
- Learnings: none

### T086: Build the data sources page
- Result: GATE PASS
- Files changed: `apps/web/src/distribution/DataSourcesPage.tsx`, `apps/web/src/distribution/data-sources.css`, `apps/web/src/distribution/DataSourcesPage.test.tsx`
- Commands run: `verify.ps1 -Card T086` -> `GATE PASS T086`
- Deviations: none
- Learnings: none

### T087: Redesign the hosted embed
- Result: GATE PASS
- Files changed: `apps/web/src/embed/embed-page.css`, `apps/web/src/embed/EmbedPage.tsx`, `apps/web/src/embed/EmbedPage.test.tsx`
- Commands run: `verify.ps1 -Card T087` -> `GATE PASS T087`
- Deviations: none
- Learnings: none

### S010: Route the distribution pages
- Result: GATE PASS
- Files changed: `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`
- Commands run: `verify.ps1 -Card S010` -> `GATE PASS S010`
- Deviations: none
- Learnings: none

### C13: Phase 13 checkpoint: distribution pages and the embed are redesigned
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C13` -> `GATE PASS C13`
- Deviations: none
- Learnings: none

### T088: Rewrite the end-to-end fixture tests
- Result: GATE PASS
- Files changed: `e2e/fixture-preview.spec.ts`
- Commands run: `verify.ps1 -Card T088` -> `GATE PASS T088`
- Deviations: none
- Learnings: none

### C14: Final checkpoint: the redesigned app is green and builds
- Result: GATE PASS
- Files changed: none (`handover/PROGRESS.md` only)
- Commands run: `verify.ps1 -Card C14` -> `GATE PASS C14`
- Deviations: none
- Learnings: none
