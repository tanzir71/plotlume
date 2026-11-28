# T060: Build the open spec section

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T060 (build), phase 9 |
| Depends on | T059 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R14 |

**Create:** `apps/web/src/landing/OpenSpec.tsx`, `apps/web/src/landing/open-spec.css`, `apps/web/src/landing/OpenSpec.test.tsx`

**Modify:** none

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T060`):

1. `pnpm --filter @plotlume/web test src/landing/OpenSpec.test.tsx` -> exit 0, output contains `Tests  2 passed (2)`
2. `pnpm --filter @plotlume/web typecheck` -> exit 0
3. `pnpm exec prettier --check apps/web/src/landing/OpenSpec.tsx apps/web/src/landing/open-spec.css apps/web/src/landing/OpenSpec.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The "Open spec. Nothing to escape from." section shows a real v2 spec excerpt next to the four MIT packages.

## Context

Module web-landing. Section class names start with `lp-`. Copy and data come from the design foundation (`samples.ts`) and the constants in this file.

## Contracts (do not modify)

```ts
// apps/web/src/design/ui.tsx
/** Code window: header with file name and copy button, then highlighted, non-wrapping code. */
export function CodeBlock({
  filename,
  code,
  language,
  icon,
  meta,
  copy = true,
  className,
}: CodeBlockProps);

/** Page-width wrapper used by every marketing section. */
export function Container({ children, className }: { children: ReactNode; className?: string });

export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode });
```

## Current state

- `apps/web/src/landing/OpenSpec.tsx` does not exist yet.
- `apps/web/src/landing/open-spec.css` does not exist yet.
- `apps/web/src/landing/OpenSpec.test.tsx` does not exist yet.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Create `apps/web/src/landing/OpenSpec.tsx` with exactly this content:

```tsx
import { CodeBlock, Container, Tag } from '../design/ui';
import './open-spec.css';

export const SPEC_EXCERPT = `{
  "version": "2",
  "type": "area",
  "title": "Weekly signups crossed 1,100 after the v2 launch",
  "description": "Jan 5 – Jun 29, 2026 · 26 rows from data/signups.csv",
  "encoding": { "x": "week_of", "series": [{ "key": "signups", "label": "Signups" }] },
  "axis": { "y": { "min": 0 } },
  "annotations": [{ "x": "2026-04-06", "label": "v2 launch · 1,084" }],
  "references": [{ "axis": "y", "value": 1200, "label": "Goal 1,200" }],
  "data": [{ "week_of": "2026-01-05", "signups": 412 }, …]
}`;

export const PACKAGES = [
  { name: '@plotlume/contracts', text: 'Zod schemas, JSON Schema and the 46-type catalog' },
  { name: '@plotlume/render', text: 'Spec to SVG, HTML, Mermaid and canonical JSON' },
  { name: '@plotlume/embed', text: '<plotlume-chart> web component for any page' },
  { name: '@plotlume/sdk', text: 'Typed client to create, edit and export charts' },
] as const;

/** "Open spec. Nothing to escape from.": a real spec file next to the MIT packages that render it. */
export function OpenSpec() {
  return (
    <section className="lp-open-spec" aria-labelledby="open-spec-title">
      <Container>
        <h2 id="open-spec-title" className="pl-display-m lp-open-spec-title">
          Open spec.
          <br />
          Nothing to escape from.
        </h2>
        <div className="lp-open-spec-grid">
          <CodeBlock filename="charts/signups.plot.json" language="json" code={SPEC_EXCERPT} />
          <div>
            <ul className="lp-open-spec-packages">
              {PACKAGES.map((pkg) => (
                <li key={pkg.name}>
                  <span className="pl-mono-s">{pkg.name}</span>
                  <Tag>MIT</Tag>
                  <span className="pl-body-s pl-muted">{pkg.text}</span>
                </li>
              ))}
            </ul>
            <p className="pl-body-m pl-muted lp-open-spec-note">
              If Plotlume shut down tomorrow, every chart you exported would keep rendering. The AI
              is what you pay for. The charts are yours.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
```

2. Create `apps/web/src/landing/open-spec.css` with exactly this content:

```css
.lp-open-spec {
  padding: 112px 0;
  border-top: 1px solid var(--pl-border);
  background: var(--pl-surface);
}
.lp-open-spec-title {
  margin: 0 0 48px;
}
.lp-open-spec-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 48px;
  align-items: start;
}
.lp-open-spec-packages {
  margin: 0;
  padding: 0;
  list-style: none;
}
.lp-open-spec-packages li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px 12px;
  padding: 14px 0;
  border-bottom: 1px solid var(--pl-border);
}
.lp-open-spec-packages li .pl-body-s {
  grid-column: 1 / -1;
}
.lp-open-spec-note {
  margin: 20px 0 0;
}

@media (max-width: 960px) {
  .lp-open-spec {
    padding: 56px 0;
  }
  .lp-open-spec-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
```

3. Create `apps/web/src/landing/OpenSpec.test.tsx` with exactly this content:

```tsx
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderPage } from '../design/test-utils';
import { OpenSpec, PACKAGES, SPEC_EXCERPT } from './OpenSpec';

describe('OpenSpec', () => {
  it('shows the spec file and the four MIT packages', () => {
    renderPage(<OpenSpec />);
    expect(
      screen.getByRole('heading', { name: /Open spec\.\s*Nothing to escape from\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy charts/signups.plot.json' })).toBeTruthy();
    for (const pkg of PACKAGES) expect(screen.getByText(pkg.name)).toBeTruthy();
    expect(screen.getAllByText('MIT')).toHaveLength(4);
  });

  it('shows an excerpt that is a valid spec once the data is complete', () => {
    const spec = JSON.parse(SPEC_EXCERPT.replace(', …]', ']')) as unknown;
    expect(chartSpecV2Schema.safeParse(spec).success).toBe(true);
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/landing/OpenSpec.tsx apps/web/src/landing/open-spec.css apps/web/src/landing/OpenSpec.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "shows the spec file and the four MIT packages" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows the spec file and the four MIT packages")
- WHEN the behaviour in "shows an excerpt that is a valid spec once the data is complete" is exercised THE SYSTEM SHALL do what that test asserts. (test: "shows an excerpt that is a valid spec once the data is complete")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T060`.
The last line must be `GATE PASS T060`. On `GATE FAIL T060 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card T060` prints `GATE PASS T060`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T060: Build the open spec section
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
