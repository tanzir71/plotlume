# Billing operations

## Credit lifecycle

Every account begins with 50 trial credits. Paid one-time packs add 1,000, 4,000, or 12,000 credits. Before generation, the Worker places a D1 credit reservation for the worst-case plan, card, and repair path. A reservation expires after 10 minutes; an expired hold is released atomically when the account next attempts a reservation.

The reservation estimates one input token per three request bytes, adds each call's fixed input/context allowance, and budgets up to three provider calls. This is a hold, not the final charge. Successful completion settles actual successful-call usage and releases the unused portion. A failed generation releases the entire hold and records a failed usage event with zero credits charged. If a repair call is needed and the complete generation succeeds, its successful token usage is included in the final charge.

Actual weighted usage is `input tokens + (2 × output tokens)`. Credits are rounded up in 8,192 weighted-token blocks, then multiplied by mode:

- Flash: 1× per block.
- Pro: 4× per block.

The chart insert, balance debit, reservation settlement, `credit_ledger` entry, and successful usage event are one authorized D1 batch. If completion cannot prove every step, the request fails and the reservation-release path runs.

## Webhooks, refunds, and chargebacks

Lemon Squeezy webhooks are accepted only after constant-time HMAC-SHA-256 signature verification of the raw body. Event IDs and payload hashes make order creation, cumulative refunds, chargebacks, and reversals idempotent. Purchases and reversals write both `orders` and `credit_ledger`; `webhook_events` is the replay audit trail.

A partial refund removes the proportional cumulative number of pack credits. A full refund, chargeback, or reversal removes the full pack. Credits already spent can therefore produce a negative balance. While an account has a negative balance, generation is blocked even if there is no active reservation.

Recovery is additive: a later verified pack purchase can bring the balance back to zero or above. Operators should compare `webhook_events`, `orders`, and `credit_ledger` against the provider before recovery. Replay the provider event when possible; otherwise use a reviewed corrective migration that adds a uniquely referenced compensating ledger entry and matching balance change. Never edit only the account balance, delete audit rows, or replay an already processed event under a new ID.

## Incident checks

For a disputed request, trace its request ID through `credit_reservations`, `usage_events`, and `credit_ledger`. For a disputed purchase or reversal, trace the external order ID through `webhook_events`, `orders`, and ledger references. Confirm reservation status and expiry before changing anything, and preserve all audit records.
