# Architecture, API and data model

BolRaseed runs as one Node.js process. The browser serves as the two demo participants’ interface and connects directly to the same-origin JSON API. Speech recognition and synthesis run through browser APIs. No LLM or external service computes the terms or ledger.

| File | Responsibility |
| --- | --- |
| `public/app.js`, `public/view.js` | Turn-taking, role handoff, draft UI, transcript fallback and accessible rendering |
| `public/voice.js`, `public/language.js` | Recognition and playback, English and Hindi prompts, currency rendering and spoken amounts |
| `public/commands.js`, `parser.mjs` | Exact command grammar and constrained Hindi, English and Hinglish extraction |
| `engine.mjs` | Material field comparison, version invariants, role permissions and reconciliation |
| `server.mjs`, `store.mjs` | API validation, redacted state, draft ownership, durable writes and safe retries |

## Agreement and transaction lifecycle

The contractor verifies their own statement. The worker session then sees the restatement prompt with an empty statement list and no comparison. Only after the worker verifies their own statement are both versions exposed to both participants for review.

The comparison evaluates canonical work type, whole-piece quantity and integer-paise unit rate independently. It calculates each potential total and the absolute difference. Equal totals can still contain different terms. A mismatch exposes correction and decline, and the API refuses approval. Revision appends a fresh version and preserves the old verified statements and earlier approvals in storage. Only two different participants can approve the current matching version, creating one immutable receipt.

After agreement, the worker records a delivery or a payment. The contractor acknowledges or declines it. The worker may withdraw a pending report and re-enter it. Each workspace can carry one pending report. Accepted and rejected counts may sum to less than delivered. The remainder is displayed as awaiting inspection and earns nothing. Reclassifying a confirmed delivery or reopening an agreed version is outside this prototype.

```text
Potential earnings = agreed quantity × unit rate
Confirmed earnings = sum of accepted pieces on confirmed deliveries × unit rate
Outstanding = max(0, confirmed earnings − confirmed payments)
Overpayment = max(0, confirmed payments − confirmed earnings)
```

Money is stored in integer paise, sums and products are bounded to safe integers, and input supports at most two decimals. Positive overpayments are flagged in both readbacks before confirmation.

## API

Requests with a body use `Content-Type: application/json`. Other than workspace creation and health, calls require the workspace’s `Authorization: Bearer <capability>` header. Capabilities are issued for the two **synthetic** participant roles in each workspace.

| Method | Path | Behaviour |
| --- | --- | --- |
| GET | `/health` | Returns `{"status":"ok"}` after the service opens the local store |
| POST | `/api/workspace` | Takes `{}` and returns `201` with role capabilities and initial contractor state |
| GET | `/api/state` | Returns role-filtered state with stage, revision, version and available actions |
| POST | `/api/preview` | Takes `{task, text?, expectedRevision?, previousId?, slot?, alternatives?}` and returns an owned, expiring preview or a read-only balance |
| POST | `/api/commit` | Takes `{previewId, confirmation}`. Applies validated server-held fields, then returns updated state and `replayed` |

Preview tasks are `statement`, `delivery`, `payment`, `balance`, `approve`, `revise`, `acknowledge`, `decline` and `withdraw`. Data tasks accept up to 500 characters and two optional recognition alternatives. A 422 clarification can include an owned preview ID, validated fields and one issue. Send that ID, the requested slot and a fresh transcript to retain the other fields. Commit rejects an incomplete preview. A replacement preview invalidates the replaced ID.

Errors return `{error: {code, message, field?}}`. Expect 400 for malformed input, 401 for missing capability, 403 for forbidden access, 409 for stale steps, 413 for an oversized body, 415 for unsupported content type, 422 for semantic issues, 429 for workspace creation throttling, and 503 when durable storage cannot complete.

## Local store

The JSON store has schema version 1 and uses a single-process write queue. Each write validates against the latest durable revision, clones the data, writes and flushes a sibling temporary file, atomically renames it over the store, and only then publishes the new in-process snapshot. Unknown schemas stop startup. Keep a backup before moving data between builds.

| Entity | Persisted fields |
| --- | --- |
| Workspace | ID, creation time, revision, versions, receipt, transactions, audit history and processed-preview index |
| Session | SHA-256 capability hash, workspace ID and role |
| Agreement version | Version number, lifecycle status, verified structured statements, comparison, approvals and revision reason |
| Receipt | ID, time, exact approved terms and version, potential amount, accepted-pieces policy and both approvals |
| Delivery or payment | ID, reporter, version, structured values, report timestamp, status and resolution metadata |
| Audit and retry | Actor, step, version, timestamp and transaction reference. Processed preview IDs prevent duplicate writes, including after restart |

Drafts live in memory with a ten-minute expiry and are scoped to role, workspace, revision and version. Restarting the process clears uncommitted drafts. A retry of an already committed preview returns the latest role-filtered state without changing totals.
