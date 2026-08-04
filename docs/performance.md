# Performance limits and CPU gate

## Enforced request limits

- Dataset payload: 128 KiB; maximum 1,000 rows and 50 columns (counted distinctly across all rows).
- Prompt: maximum 1,000 characters.
- Generation rate: 5 generations per minute for trial-only accounts and 30 generations per minute after a paid pack.
- Provider timeout: 45 seconds for Flash and 120 seconds for Pro, on every plan/card/repair call.

The Worker also rejects a generation prompt plus normalized-row context over its separate 450,000-byte safe model-context limit. Credit reservation uses the measured expanded generation input, not the smaller raw dataset size. These checks occur before provider work.

## Deterministic CPU budget

`pnpm test:worker-cpu` builds contracts and measures `normalizeDataset` with deterministic, exact-size JSON fixtures. It warms the implementation, measures 31 samples in batches of ten using a monotonic high-resolution timer, calculates nearest-rank p95, and enforces an 8 ms p95 CPU-path budget. Batched elapsed time is a conservative local proxy because it includes scheduler delay as well as the synchronous CPU path.

The original full fixture was 256 KiB and 2,000 rows. It measured 8.954 ms p95 on 2026-08-04, so the public/runtime/OpenAPI limits were reduced to the required 128 KiB and 1,000 rows fallback. The release gate now measures that enforced maximum directly and fails if it exceeds the budget.

Current development-machine fallback release measurement on 2026-08-04: 3.291 ms p95. The selected release profile must agree with the exported contract constants; never copy a faster result from another machine into this runbook.
