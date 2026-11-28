# Plotlume: portable charts core (handover overview)

## What this builds

Plotlume today renders 9 chart types with Recharts inside the React app. This handover adds a
**portable charts core**: one declarative chart spec (v2) covering **46 chart types in 8
families**, a framework-free SVG renderer that runs anywhere (browser, Node, Cloudflare
Workers), a `<plotlume-chart>` web component with a script-tag bundle for GitHub Pages and any
static site, exports (SVG, HTML, Mermaid, canonical JSON, embed snippet), versioned public API
endpoints for the spec and the SVG, and a gallery page in the web app.

The visual language is the Figma "flat premium" palette: chart/1..6, chart/muted, chart/seq/1..5,
no gradients, no shadows, no transparency in fills.

## Requirements (EARS)

| ID | Requirement |
|---|---|
| R1 | WHEN `renderChart` receives a valid v2 spec of any of the 46 catalog types THE SYSTEM SHALL return an SVG string that passes `checkChart` for that type's fixture. |
| R2 | WHEN a render option sets `theme`, `width`, `height`, `chrome` or `idPrefix` THE SYSTEM SHALL apply it, and the same input SHALL always produce byte-identical output. |
| R3 | IF the spec or the options are invalid THEN THE SYSTEM SHALL throw `RenderError` with the code `invalid_spec`, `invalid_options` or `unsupported_type`. |
| R4 | WHEN a caller asks for an export THE SYSTEM SHALL produce a standalone HTML page, Mermaid source (line, multi-line, column, bar, pie, donut; null otherwise), canonical JSON, or an embed snippet for static pages. |
| R5 | WHEN a stored v1 spec is upgraded THE SYSTEM SHALL return the closest valid v2 spec. |
| R6 | WHEN a dataset is given THE SYSTEM SHALL return ranked chart suggestions that each form a valid v2 spec. |
| R7 | WHEN the gallery script runs THE SYSTEM SHALL write an HTML gallery of all 46 types in light and dark plus one SVG per type, and fail if any type has no renderer. |
| R8 | WHEN a page contains `<plotlume-chart>` with a `spec` attribute, a child JSON script or a `src` URL THE SYSTEM SHALL render the chart in its shadow root and fire `plotlume:render`, and IF loading or rendering fails THEN it SHALL show a message and fire `plotlume:error`. |
| R9 | WHEN the bundle script runs THE SYSTEM SHALL write one self-contained ES module that registers the element, and the demo page SHALL show three charts from static files only. |
| R10 | WHEN a client requests `/v2/public/charts/:opaqueId/spec` or `/svg` THE SYSTEM SHALL return the upgraded v2 spec or the rendered SVG with private, no-store headers, 404 for unknown charts and 400 for malformed options. |
| R11 | WHEN a visitor opens `/gallery` in the web app THE SYSTEM SHALL show all 46 charts, filter them by family and copy an embed snippet per chart. |
| R12 | THE SYSTEM SHALL document the render and embed packages, including the GitHub Pages recipe. |
| R13 | WHILE cards run, the existing test suites, typecheck and formatting SHALL stay green. |
| R14 | WHEN a visitor opens `/` or `/pricing` THE SYSTEM SHALL show the Figma landing page (hero, chart types, destinations, receipts, Action, agents, open spec, comparison, pricing, questions, closing call to action) inside the redesigned header and footer, with today's prepaid credit packs and no monthly plan. |
| R15 | WHEN a visitor opens `/charts/<type>` for any of the 46 types THE SYSTEM SHALL show that type's page with a live chart, guidance and data shape, and the build SHALL prerender all 46 pages; IF the type is unknown THEN it SHALL show the 404 page. |
| R16 | WHEN a user opens `/app/studio` THE SYSTEM SHALL offer the first run, sample sessions with generation steps, CSV/JSON upload, the inspector, the 46-type browser, prompt edits and the flagged, too-large and out-of-credits states. |
| R17 | WHEN a user publishes from the studio THE SYSTEM SHALL show the Website, README, Image URL, Files and Agents outputs and download every export file. |
| R18 | WHEN a user opens the dashboard THE SYSTEM SHALL show the new navigation with the credits card, and `/app/charts` SHALL list the chart library in fixture mode. |
| R19 | WHEN a user opens `/app/action`, `/app/agents` or `/app/data` THE SYSTEM SHALL show the GitHub Action setup and runs, the MCP connector setup with tool switches, and the data sources, each marked as preview data. |
| R20 | WHEN a reader opens a hosted embed `/e/:id` THE SYSTEM SHALL show the redesigned chart card with findings, data table, SVG download, theme switch and link copy, a loading skeleton and the not-found and error states. |
| R21 | WHEN the Playwright fixture suite runs THE SYSTEM SHALL pass the redesigned landing, chart type, studio, library, distribution, pricing and mobile checks. |

## Non-goals (later phases, not in this handover)

- AI generation of v2 specs (the generation pipeline keeps producing v1; v2 is reached through
  `upgradeSpecV1`), and `POST /v2/charts`.
- Replacing the Recharts renderer in the account pages (API keys, usage, billing, playground).
- Backends for the redesigned screens: studio generation of v2 specs, publishing v2 charts to
  plotlume.com, the chart library API, the GitHub Action and the MCP server. Phases 9-14 build
  these screens on fixture data and say so on screen.
- PNG/PDF export, animation, interactive tooltips beyond SVG `<title>`, editing UI, theming UI.
- Bundle diet: lazy-loading the world map (83 KB) and a zod-free validator for the browser
  bundle. The bundle is about 340 KB minified, 115 KB gzip, today.
- More geographies than US states and world countries.

## Assumptions

- The executor is DeepSeek through the Command Code CLI (`cmdc`, signed in, no API key), driven
  by `handover/run-loop.ps1` on Windows PowerShell. A manual mode serves any IDE with DeepSeek.
- Node 24 and pnpm 10.33.2 as pinned by the repo. `pnpm install --frozen-lockfile` has run.
- Public chart ids stay private-by-link: v2 endpoints keep `Cache-Control: no-store` and
  `X-Robots-Tag: noindex` like the v1 public route.
- Every card carries verified reference code: the planner implemented and tested every card in
  a copy of the repo before writing it, so each card is a local, mechanical edit.

- Phases 9-14 (Figma design handover): every Figma screen is built. Screens without a backend run
  on the fixture data in `apps/web/src/design/samples.ts` and carry a "Preview" tag or a note.
- Pricing stays accurate to what is sold today: 50 free trial credits and the Starter, Growth and
  Scale prepaid packs. The Figma "Pro $15/month" column is not built.
- The Open spec section lists the real packages (`@plotlume/contracts`, `@plotlume/render`,
  `@plotlume/embed`, `@plotlume/sdk`) instead of the Figma placeholders.
- `HomePage.tsx` stays in the repo unrouted after S005; delete it in a later cleanup if wanted.

## Stack (pinned)

TypeScript 6.0.3 strict (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), zod 4.4.3,
vitest 4.1.10, prettier 3.9.6, Hono 4.13.0 on Cloudflare Workers with D1
(`@cloudflare/vitest-pool-workers` 0.20.1), React 19 + Vite 8.2 for the web app, jsdom 28.0.0,
esbuild 0.28.1. The renderer has no runtime dependency besides `@plotlume/contracts`.

## Planner work already in the repo (baseline for card C0)

Phases 9-14 also rely on the design foundation the planner committed with this extension (do not
edit it in cards): `apps/web/src/design/tokens.css` (Figma colour, type and radius tokens for
light and dark, plus a remap of the legacy variables), `ui.tsx` and `ui.css` (Button, ButtonLink,
Tag, CopyButton, CodeBlock, Segmented, Tabs, CheckItem, FindingItem, Stat, Toggle, ToggleField,
Dialog, Container, SectionHeading), `samples.ts` (fixture datasets and copy), `thumbs.tsx`
(`ChartThumb`), `test-utils.tsx` (`renderPage`) and `ui.test.tsx`; `apps/web/src/main.tsx` imports
the two stylesheets.

- `packages/contracts/src`: `chart-catalog.ts`, `spec-v2.ts`, `palette.ts`, `render-api.ts`
  (contract files, frozen) plus `fixtures-v2.ts` and `render-conformance.ts` (planner-owned test
  support) with tests; new package subpath exports.
- `packages/render` (`@plotlume/render`): manifest, configs, the **kernel**
  (`src/kernel/*`: SVG building, scales, formatting, colors, frame and legend, two-axis frame,
  layouts, geography), geography data (`src/geo/*`), `registry.ts`, `render.ts`, the scaffold
  `index.ts`, eight family barrels under `src/charts/<family>/index.ts`, and one **worked
  example renderer per family** with its test: `time/line`, `compare/column`, `part/pie`,
  `distribution/histogram`, `relationship/scatter`, `flow/waterfall`, `maps/choropleth`,
  `numbers/kpi`. `src/conformance.test.ts` renders every registered type in every mode.
- `packages/embed` (`@plotlume/embed`): manifest, configs, scaffold `src/index.ts`.
- Seam anchors: `apps/api/src/app.ts` (`@seam:api-imports`, `@seam:api-routes`),
  `apps/web/src/App.tsx` (`@seam:web-imports`, `@seam:web-routes`).
- Repo config: workspace references, lockfile, dist cleaner, public-exports check, root/app
  `pretest` builds of contracts and render, and a pinned Worker compatibility date in
  `apps/api/vitest.config.ts` (the test runtime rejected the default date).

Executors never edit these files; the scope gate rejects any change outside a card's list.

## Module map

| Module | Paths | Provides |
|---|---|---|
| render-time … render-numbers (8) | `packages/render/src/charts/<family>/*` | renderer maps per family |
| render-exports | `packages/render/src/exports/*`, `upgrade.ts`, `recommend.ts` | exports, upgrade, recommend |
| render-entry | `packages/render/src/index.ts` | public API of `@plotlume/render` |
| render-gallery | `packages/render/scripts/build-gallery.ts` | `dist/gallery` |
| embed-element | `packages/embed/src/element.ts` | `definePlotlumeChart`, `createPlotlumeChartElement` |
| embed-entry | `packages/embed/src/index.ts` | registers `<plotlume-chart>` |
| embed-bundle, embed-demo | `packages/embed/scripts/bundle.ts`, `packages/embed/demo/*` | script bundle, Pages demo |
| api-v2 | `apps/api/src/v2-public.ts` | `createV2PublicRoutes` |
| api-app | `apps/api/src/app.ts` | mounts the v2 routes |
| web-gallery | `apps/web/src/components/PortableChart.tsx`, `apps/web/src/pages/GalleryPage.tsx`, `apps/web/src/styles.css` | `PortableChart`, `GalleryPage` |
| web-app | `apps/web/src/App.tsx` | `/gallery` route |
| docs | `packages/render/README.md`, `packages/embed/README.md` | package docs |
| web-shell | `apps/web/src/components/PublicShell.tsx`, `public-shell.css` | public header and footer |
| web-landing | `apps/web/src/landing/*` | landing sections, `LandingPage` |
| web-pricing | `apps/web/src/pages/PricingPage.tsx` | `/pricing` |
| web-seo | `apps/web/src/seo/routes.ts`, `scripts/prerender.ts` | 46 chart type routes, prerender list |
| web-charts | `apps/web/src/charts/*` | type page content, `ChartTypePage` |
| web-studio | `apps/web/src/studio/*` | studio model, panels, `StudioPage` |
| web-publish | `apps/web/src/publish/*` | exports, `PublishDialog` |
| web-dashboard | `apps/web/src/app/DashboardShell.tsx`, `dashboard-shell.css` | dashboard navigation |
| web-library | `apps/web/src/library/*` | `LibraryPage` |
| web-distribution | `apps/web/src/distribution/*` | `ActionRunsPage`, `AgentsPage`, `DataSourcesPage` |
| web-embed | `apps/web/src/embed/*` | hosted embed card |
| e2e | `e2e/fixture-preview.spec.ts` | Playwright fixture suite |

## Data flow

```
ChartSpecV2 (JSON) ──► renderChart ──► chartSpecV2Schema ──► createContext ──► registry
                                                                    │
                                          family barrel ◄───────────┘
                                                │
                                   chart renderer (kernel helpers) ──► SVG string
SVG string ──► <plotlume-chart> shadow root | API /v2/.../svg | web PortableChart | exports
stored v1 spec ──► upgradeSpecV1 ──► ChartSpecV2
```

## Seams

| Seam | Producer → consumer | Type | Anchor |
|---|---|---|---|
| S001 | render-exports → render-entry | register | `// @seam:public-exports` |
| S002 | embed-element → embed-entry | wire-call | `// @seam:embed-entry` |
| S003 | api-v2 → api-app | wire-call | `// @seam:api-imports`, `// @seam:api-routes` |
| S004 | web-gallery → web-app | register | `// @seam:web-imports`, `{/* @seam:web-routes */}` |
| S005 | web-landing → web-app | register | `// @seam:web-imports` and the `/` route |
| S006 | web-charts → web-app | register | `// @seam:web-imports`, `{/* @seam:web-routes */}` |
| S007 | web-studio → web-app | register | `// @seam:web-imports`, `{/* @seam:web-routes */}` |
| S008 | web-publish → web-studio | wire-call | `// @seam:studio-publish-import`, `{/* @seam:studio-publish */}` |
| S009 | web-library → web-app | register | `// @seam:web-imports` and the `/app`, `/app/charts` routes |
| S010 | web-distribution → web-app | register | `// @seam:web-imports`, `{/* @seam:web-routes */}` |

Chart cards also add one import and one map entry to their own family barrel at
`// @seam:<family>-imports` and `// @seam:<family>-renderers`; the barrels are already merged by
`registry.ts`, so a new chart type is live as soon as its card passes.

## Phases

| Phase | Cards | Delivers |
|---|---|---|
| 0 Baseline | C0 | Proof the planner baseline is green on this machine |
| 1 Time and compare | T001–T016, C1 | 16 chart types |
| 2 Part and distribution | T017–T024, C2 | 8 chart types |
| 3 Relationship and flow | T025–T031, C3 | 7 chart types |
| 4 Maps and numbers | T032–T038, C4 | 7 chart types; all 46 registered |
| 5 Exports and adapters | T039–T045, S001, C5 | HTML, Mermaid, JSON, embed snippet, v1 upgrade, recommendations, gallery |
| 6 Embed | T046–T048, S002, C6 | `<plotlume-chart>`, bundle, GitHub Pages demo |
| 7 API | T049, S003, C7 | `/v2/public/charts/:id/spec` and `/svg` |
| 8 Web and docs | T050–T052, S004, C8 | `/gallery` route, READMEs, full release gate |
| 9 Public site and landing | T053–T066, S005, C9 | header, footer, 11 landing sections, `/`, `/pricing` |
| 10 Chart type pages | T067–T069, S006, C10 | 46 prerendered `/charts/<type>` pages |
| 11 Studio | T070–T079, S007, C11 | `/app/studio` with every studio state |
| 12 Publish, dashboard, library | T080–T083, S008, S009, C12 | publish dialog, dashboard navigation, `/app/charts` |
| 13 Distribution and embed | T084–T087, S010, C13 | `/app/action`, `/app/agents`, `/app/data`, hosted embed |
| 14 End to end | T088, C14 | Playwright suite, full release gate |

## Glossary

- **Spec v2**: `ChartSpecV2` in `packages/contracts/src/spec-v2.ts`.
- **Catalog**: `CHART_CATALOG` in `chart-catalog.ts`: family, required channels, numeric
  channels and mark kinds per type.
- **Mark**: an SVG element carrying `data-pl-mark="<kind>"`; conformance counts them.
- **Fixture**: the reference spec per type in `fixtures-v2.ts`, with exact mark counts.
- **Kernel**: planner-owned helpers in `packages/render/src/kernel`.
- **Chrome**: title, description and source drawn inside the SVG (`chrome: 'full'`).
