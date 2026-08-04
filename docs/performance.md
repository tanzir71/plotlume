# Performance limits and CPU gate

## Enforced request limits

- Dataset payload: 128 KiB; maximum 1,000 rows and 50 columns (counted distinctly across all rows).
- Prompt: maximum 1,000 characters.
- Generation rate: 5 generations per minute for trial-only accounts and 30 generations per minute after a paid pack.
- Provider timeout: 45 seconds for Flash and 120 seconds for Pro, on every plan/card/repair call.

The Worker also rejects a generation prompt plus normalized-row context over its separate 450,000-byte safe model-context limit. Credit reservation uses the measured expanded generation input, not the smaller raw dataset size. These checks occur before provider work.

## Deterministic CPU budget

Both benchmark modes build contracts, structurally validate deterministic exact-size JSON fixtures, and run the same source-internal JSON normalization core as the public path with an explicit profile limit. They warm the implementation, measure 31 samples in batches of ten using a monotonic high-resolution timer, calculate nearest-rank p95, and apply an 8 ms p95 CPU-path budget. Batched elapsed time is a conservative local proxy because it includes scheduler delay as well as the synchronous CPU path.

`pnpm benchmark:worker-cpu:compare` measures both the legacy 256 KiB/2,000-row profile and the fallback 128 KiB and 1,000 rows profile, even though the legacy size exceeds the public limit. It emits both measurements and the resulting selected/blocked decision. This comparison is for an explicit limit decision, not the recurring CI gate.

`pnpm test:worker-cpu` measures only the profile matching the exported public/runtime limits and fails if that enforced profile exceeds 8 ms p95. CI runs this command, so a comparison cannot silently weaken or raise the current limit.

Recorded comparison decision on 2026-08-04: legacy full profile 17.728 ms p95; fallback profile 6.921 ms p95; fallback selected. Recorded enforced gate from the following isolated run: fallback profile 5.393 ms p95. The values differ because these are independent timing runs; the comparison records why the fallback is selected, while the enforced gate proves the current limit in its own run. Never copy a faster result from another machine into this runbook.
