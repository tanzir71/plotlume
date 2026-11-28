# S008: Open the publish dialog from the studio

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | S008 (seam), phase 12 |
| Depends on | T081 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Seam | S008: web-publish -> web-studio (wire-call): PublishDialog |
| Requirements | R17 |

**Create:** none

**Modify:** `apps/web/src/studio/StudioPage.tsx`, `apps/web/src/studio/StudioPage.test.tsx`

**Read only:** `apps/web/src/publish/PublishDialog.tsx`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S008`):

1. `pnpm --filter @plotlume/web test src/studio/StudioPage.test.tsx` -> exit 0, output contains `Tests  8 passed (8)`
2. `pnpm --filter @plotlume/web test --maxWorkers=2` -> exit 0, output does not contain ` failed`
3. `pnpm --filter @plotlume/web typecheck` -> exit 0
4. `pnpm exec prettier --check apps/web/src/studio/StudioPage.tsx apps/web/src/studio/StudioPage.test.tsx` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

Clicking Publish in the studio opens the publish dialog for the current chart; closing it returns to the studio.

## Context

Seam web-publish → web-studio (wire-call). T081 built `PublishDialog`; T079 left the two anchors in `StudioPage.tsx`.

## Contracts (do not modify)

```ts
// apps/web/src/publish/PublishDialog.tsx
export interface PublishDialogProps {
  spec: ChartSpecV2;
  title: string;
  version: number;
  findings: readonly { text: string; status: string }[];
  /** Hosted chart id; null until the chart has a plotlume.com link. */
  chartId: string | null;
  onClose: () => void;
}

/** Publish chart: snippets for websites and READMEs, hosted links and every export file. */
export function PublishDialog({
  spec,
  title,
  version,
  findings,
  chartId,
  onClose,
}: PublishDialogProps);
```

## Touch list

- `apps/web/src/studio/StudioPage.tsx`: import above `// @seam:studio-publish-import`, dialog above `{/* @seam:studio-publish */}`.
- `apps/web/src/studio/StudioPage.test.tsx`: new test at the end of the describe block.

## Steps

1. In `apps/web/src/studio/StudioPage.tsx`, insert this block directly above the line `// @seam:studio-publish-import` (keep the anchor line):

```tsx
import { PublishDialog } from '../publish/PublishDialog';
```

2. In `apps/web/src/studio/StudioPage.tsx`, insert this block directly above the line `{/* @seam:studio-publish */}` (keep the anchor line):

```tsx
      {publishing && ready ? (
        <PublishDialog
          spec={ready.spec}
          title={state.title}
          version={state.version}
          findings={state.findings}
          chartId={null}
          onClose={() => setPublishing(false)}
        />
      ) : null}
```

3. In `apps/web/src/studio/StudioPage.test.tsx`, replace this block (it occurs exactly once):

```tsx
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
  });
});
```

   with this block:

```tsx
    expect(container.querySelector('.st-canvas svg')).toBeTruthy();
  });

  it('opens the publish dialog from the top bar', () => {
    renderPage(<StudioPage stepMs={0} />, '/app/studio?sample=signups');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(screen.getByRole('dialog').textContent).toContain('Publish chart');
  });
});
```

4. Run `pnpm exec prettier --write apps/web/src/studio/StudioPage.tsx apps/web/src/studio/StudioPage.test.tsx`.

## Acceptance criteria

- WHEN the behaviour in "opens the publish dialog from the top bar" is exercised THE SYSTEM SHALL do what that test asserts. (test: "opens the publish dialog from the top bar")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card S008`.
The last line must be `GATE PASS S008`. On `GATE FAIL S008 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.

## Done when

- `verify.ps1 -Card S008` prints `GATE PASS S008`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### S008: Open the publish dialog from the studio
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
