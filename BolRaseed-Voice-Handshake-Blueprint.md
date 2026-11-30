# BolRaseed 2.0 | Voice Handshake
## Build-ready prototype blueprint — v1.0
**Theme:** Livelihoods and small business · India Runs on Voice (Scaler × Wispr Flow)
**Tagline:** Speak. Understand. Agree. Earn.
**Status:** Proposed specification, not a claim that the upgraded app is implemented or tested.

## 1. Mission, evidence and constraints
Build one end-to-end workflow: two participants independently describe a piece-rate work agreement, resolve any mismatched terms, explicitly approve a common version, record delivery and payment, and hear the outstanding balance. The core task must be accomplished through speech; a tap to start listening or switch demo roles is acceptable. The app must start without developer API keys. Submit a public repository, public/unlisted YouTube demo no longer than three minutes, PDF pitch deck covering problem/users/dependencies/launch plan, and optionally a verified live link. Follow the authenticated Round 2 brief supplied by the team; check See all rules, starter-template requirements and deadline before coding. Public landing page: https://hackos.scaler.com/wispr/ . Deadline supplied: 30 Nov 2026, 23:59 IST. Reserve at least 90 minutes for mandatory submission; if less time remains, reduce optional work immediately.

Problem evidence: HomeNet South Asia distributed wage cards to help homeworkers record order, rate and work-provider details [R1]. This establishes a documented need, not proof that the proposed software will improve outcomes. WIEGO's broader home-based-worker figures must not be presented as the exact addressable piece-rate market [R2]. Closed-loop communication and teach-back inspire the independent restatement mechanism [R3–R4]; their healthcare evidence does not establish efficacy in labour agreements. Stitchfloor and voice bookkeeping products cover related functionality; avoid claiming global novelty. Differentiate via independently collected spoken terms, field-level comparison, worker ownership and ledger reconciliation. Never promise fair wages, legal enforceability, or prevention of all disputes.

## 2. Users, jobs and product hypotheses
- Worker: home-based embroidery/stitching worker; may have limited literacy, uses an inexpensive Android phone, speaks Hindi/Hinglish or English, may share a device and may fear challenging a contractor. Job: understand, retain and reconcile earnings without typing.
- Contractor: assigns batches and receives work; wants clear counts, rates and fewer disagreements. Job: state terms and acknowledge changes, delivery and payments.
- Judge: synthetic demo user; needs a keyless, reproducible run and visible evidence of actual speech processing and comparison. Do not use real names, payment data or recordings.
- Hypotheses: independent restatement surfaces mismatched recorded terms that a yes/no check misses; audible receipts improve independent retrieval; reconciliation makes outstanding earnings visible. Matching terms are NOT proof of comprehension, consent, identity or absence of coercion.
- Pilot after hackathon: seek a worker organisation, 100 workers/10 contractors over 90 days; targets 80% independently completing core tasks, 90% new orders documented, 50% lower recording/reconciliation time, 30% relative reduction in discrepancies unresolved after 30 days. Baseline, denominator and consent required; distinguish detected, verified, recovered sums and track adverse effects. No achieved impact or secured partners claimed.

## 3. Scope freeze and priority
| ID | Priority | Requirement |
|---|---|---|
| F01 | P0 | Keyless startup, isolated synthetic two-role workspace, voice permission and language selection |
| F02 | P0 | Real microphone capture and audible prompts/results; explicit transcript test fallback |
| F03 | P0 | Separate proposal and independent restatement, with no displayed original terms during restatement |
| F04 | P0 | Structured field comparison, missing/ambiguous value handling, mismatch resolution and explicit re-confirmation |
| F05 | P0 | Versioned shared receipt only after matching restatements and two approvals |
| F06 | P0 | Delivery and payment reporting/acknowledgment, exact totals and spoken balance |
| F07 | P0 | Persistence, stale/duplicate protection, role isolation, accessible responsive UI, tests and docs |
| F08 | P1 | Existing private worker note mode; keep if regression-free |
| F09 | P1 | Marathi voice + parser + TTS, only after genuine tests; otherwise omit claim |
| F10 | P1 | Printable receipt, replay and language-localised details; optional if core stable |
| F11 | P1 | Verified HTTPS deployment and Docker validation |
| F12 | P2 | Optional Sarvam adapter; optional separate-device invitation/session flow |
P0 release blockers. P1 only after P0 green and sufficient time. P2 post-hackathon unless official rules require it. Out of scope: production KYC, legal e-signatures, voice biometrics, payroll, payments/UPI, general chatbot, OCR, blockchain, multi-order enterprise dashboard, offline speech, full dispute arbitration. No architecture rewrite unless existing baseline cannot satisfy P0.

## 4. Canonical workflow (one order)
All sample speech below is illustrative. Use actual recognition in recording. Each input -> transcript -> extraction -> user verifies what THEY said -> server records their statement, not inferred agreement. Before the worker restates, do not show the contractor's extracted terms or read them back to the worker; instruct contractor to communicate the original proposal naturally in the room or through the ordinary work conversation. Hide comparison until both verified statements arrive. In synthetic same-device role mode this is an interface-level separation, not protection against someone looking at the previous screen.

| Step | Actor and example | Application response and effect |
|---|---|---|
| 1 | New demo; choose role/language; consent to recognition | Introduce synthetic demo and browser dependency; ask contractor to describe batch |
| 2 | Contractor: “100 pieces embroidery, har piece ke 8 rupaye.” | Read back own parsed terms (100, embroidery, ₹8); ask yes/correct/cancel; yes records proposal v1, not confirmed agreement |
| 3 | Worker: “100 pieces embroidery, har piece ke 10 rupaye.” | Ask for own understanding in own words; read back worker's own values only; yes records restatement |
| 4 | System compares | Show both quantities/types/rates, mismatch on rate, contractor potential ₹800 vs worker ₹1,000; speak ₹200 difference; receipt blocked |
| 5 | Participants discuss; contractor and worker each submit corrected full statements (e.g. both ₹8) | New version; preserve previous statements and reasons; do not automatically pick cheaper rate or force worker to agree; new independent restatements and approvals required |
| 6 | Each actor explicitly approves same canonical version using yes/haan after summary readback | Once both approve, create timestamped shared receipt for 100 pieces × ₹8, potential ₹800; distinction from legal contract |
| 7 | Worker: “100 pieces diye, 96 accept hue, 4 reject hue.” | Read back delivered/accepted/rejected; worker confirms; contractor acknowledges exact delivery or declines; only accepted and mutually acknowledged count towards earnings |
| 8 | Worker: “720 rupaye mile.” | Read back payment; worker confirms; contractor acknowledges or declines; count only acknowledged payment |
| 9 | Worker: “Mere kitne paise baaki hain?” | Speak and show ₹768 earned, ₹720 received, ₹48 outstanding from persisted records; report pending claims separately |

Alternative happy path: both originally state ₹8; skip mismatch resolution, never skip both approvals. At mismatch, offer “repeat my statement”, “start corrected agreement”, “decline” and “leave”; no compulsory approval. If decline, stop shared workflow; private notes may be created where available. Do not confuse ₹200 difference in expected maximum with actual loss; ₹48 is illustrative outstanding, not recovered money. Rejection policy: for this narrow synthetic scenario, pay for accepted pieces only, disclosed before final agreement. Delivery deadline/payment due date are not captured in baseline; display explicitly “not recorded” or omit from receipt, do not invent. If time permits, add confirmed optional terms only with parser and tests; no deadline claims otherwise.

## 5. State machine and invariants
States: EMPTY -> PROPOSAL_RECORDED -> RESTATEMENT_RECORDED -> MISMATCH or AWAITING_APPROVALS -> AGREED -> DELIVERY_PENDING -> DELIVERY_CONFIRMED -> PAYMENT_PENDING -> PAYMENT_CONFIRMED. Further payments loop from PAYMENT_CONFIRMED. Decline -> DISPUTED or CANCELLED, no automatic settlement. MISMATCH -> NEW_VERSION -> EMPTY for collection (same order lineage); AWAITING_APPROVALS -> NEW_VERSION also permitted, clearing approvals. Mismatched terms cannot proceed via yes or manual API call. Agreed order terms locked for this prototype; no post-delivery rate edits. For incorrect delivery/payment, decline pending event and re-enter; confirmed event corrections out of scope (state this). Balance query is read-only and works after agreement; before delivery say no confirmed earnings yet. No payment initiation in this app.

Transition checks on server: role and workspace membership; expected state; revision and agreement version; schema validity; preview ownership and expiry; explicit confirmation; idempotency; durable commit before success response. Compare canonical work type, positive integral piece count, exact positive rate in paise and any implemented material optional term. Unknown or ambiguous -> clarify, not equal. Same value in different supported language/script can match. Mismatch delta = abs(qA*rA - qB*rB) for potential totals; identify differing fields even when totals happen to match. Never treat equal totals alone as agreement. Approvals refer to exact immutable version and canonical snapshot. Reject stale previews on changes. Confirmation from one role cannot count twice. Keep prior versions; private notes are not shared claims. Duplicate event retry returns existing result or explicit safe conflict without altering totals.

## 6. Voice design specification
Voice adapter interface: `available()`, `start(locale,onPartial,onFinal,onError)`, `stop()`, `abort()`; TTS `speak(text,locale)`, `cancel()`, `replay()`. Browser Web Speech recognition is keyless for app developers, may send audio to browser vendor and depend on network, and is limited availability [R5]. Require localhost or HTTPS, microphone consent, supported Chrome/Edge verified on target machine. Detect APIs; do not assert browser support from name alone. Browser TTS voice selection by locale, load voices asynchronously, handle missing voice visibly and allow retry; do not promise Hindi voice on every OS. Hindi hi-IN and Indian English en-IN are P0; Hinglish is a targeted pattern set, not a separate guaranteed ASR locale. Marathi mr-IN P1 only with demonstrated actual ASR, parser and TTS. Optional Sarvam STT/TTS behind server-side credentials; no hard dependency [R6].

Conversation states: IDLE -> LISTENING -> PROCESSING -> PREVIEW -> CONFIRMATION -> SAVING -> SUCCESS, or RECOVERY. One active mic; cancel recognition before TTS, wait for playback end/error; discard obsolete callbacks using turn ID. Never auto-commit interim transcripts. Visible live transcript can show partial input but only final goes to extraction. Use explicit push-to-talk, a clear stop control, aria-live status, optional replay, keyboard and touch fallback. Short prompts one question per turn. Support yes/haan, no/nahi, repeat/dobara, cancel, correct, help and balance; exact intent parsing for confirmation, not a substring match. If unsupported speech, explain and suggest supported phrasing. No requirement to imitate an accent. Prompt output locale must match chosen language for tested P0 languages; financial figures localised, not blindly translated strings.

| Condition | Required recovery |
|---|---|
| Noise/no speech | “Awaaz saaf nahi aayi. Dobara sirf rate batayein.” No commit; retry; after two failures show alternate entry or replay; do not claim noise was measured if API only gave no-match. |
| Low confidence or multiple numeric interpretations | Ask one targeted question, e.g. ₹8 or ₹80 only if alternatives actually exist; otherwise ask exact rate; never fabricate alternative values. Treat absent confidence as unknown. |
| Missing field | Preserve other validated draft slots; ask for missing work type, quantity or rate. Allow correction of one slot; reread complete own statement. |
| Accents / code-mix | Normalize tested Hindi/English number words, Devanagari digits, Roman variants and unit synonyms; preserve distinctions such as 8 vs 80, per piece vs total. Rephrase only unresolved slots. |
| Contradictory amounts | Reject conflicting candidate numbers; do not select first regex match. Explicitly distinguish total vs unit rate. |
| No permission / browser unsupported | Explain how to enable mic; clearly labelled transcript test mode, no claim of live voice. |
| Network / ASR unavailable | Keep local non-sensitive draft in memory, show retry; no silent or offline recognition guarantee. Committed records remain; never say saved without server acknowledgment. |
| Overlap / interruption | Sequential turn-taking; stop listening during playback; ask one speaker to repeat if unclear. Do not claim speaker diarization. |
| API timeout after commit | Refresh state/retry same idempotency key; no duplicate charge or receipt. |
| Decline/coercion concern | Stop agreement, allow private exit or note, no forced resolution; no automated allegation. |

Parsing contract: structured fields `kind`, `workType`, `quantity`, `ratePaise`, `missing[]`, `ambiguities[]`, `sourceLanguage`; delivery fields delivered/accepted/rejected; payment amountPaise. Prefer bounded deterministic parser for supported phrases; optional model output is untrusted and passes same schema. Reject negative, zero rate/quantity, non-integer counts, invalid decimal precision and overflow. Existing parser needs targeted tests for mixed words, adjacent numbers, punctuation, Devanagari and rate-versus-total ambiguity; do not silently broaden recognition claims. Use fixed phrase templates for speech responses rather than generative financial responses.

## 7. Interface and design system
Visual identity: warm ivory background #F7F5EF, deep ink #172D27, primary forest #175B47, muted text #465C53, accent amber #9B5A16; verify contrast rather than assuming these combinations pass. Use system fonts plus available Devanagari fallback; no remote font dependency. 16px+ body, 14px minimum supporting labels, 24–32px money, 48px+ interactive targets, large central mic (76–88px), clear focus, reduced motion, status icon + text (never colour only). Target WCAG 2.2 AA relevant criteria, do not claim certification [R7]. Mobile-first 360px, 390px, 768px, desktop 1280px; no horizontal scroll. Prefer a single conversational stage with compact progress over a dense dashboard. Avoid ornamental gradients and stock imagery. App should be understandable on opening.

Screen contract:
- S1 Welcome: brand, one sentence purpose, Start demo, language, consent notice, mic availability, link to test mode/limitations.
- S2 Contractor proposal: role header, step indicator, spoken prompt, mic, transcript, own parsed preview and confirm/correct controls. No misleading shared badge.
- S3 Worker independent restatement: clean separate view, no proposal rate/quantity or transcript in worker-visible UI or normal API state until worker statement recorded. Ask in own words. Demo role switch labelled synthetic.
- S4 Comparison: side-by-side values on desktop, stacked fields on mobile; matched/mismatch badges; potential total and difference; correction/decline buttons and voice prompts.
- S5 Approval: common terms, version, each role's approval status, mic; only two valid approvals unlock receipt. Do not expose private notes or session tokens.
- S6 Receipt: ID, timestamp, quantity, type, unit rate, potential earnings, explicit agreed status; distinguish accepted earnings from potential. Listen again. Next: record delivery.
- S7 Delivery/payment: one action at a time, parsed own preview, other role acknowledgment, pending badge and precise errors.
- S8 Balance: earned, paid, outstanding or overpayment, pending claims, receipt history, replay. Show how figures derived. No claim money moved.
- Shared UI: permission banner, retry, cancel, loading and empty states; optional private notes, reset creates a new workspace (confirm, do not delete unrelated workspaces); transcript test labelled persistently.

## 8. Technical architecture and upgrade plan
Baseline inspected: `engine.mjs` (parser/state), `server.mjs` (HTTP, previews, token scopes, JSON storage), `public/app.js`, `public/index.html`, `public/style.css`, `test/engine.test.mjs`, `test/api.test.mjs`, optional browser test. Existing app uses Node 22+, native HTML/CSS/JS, no npm dependencies. Reuse. The old `ackAgreement` path permits a yes-only approval; replace it with verified independent restatement and separate version-bound approvals. Existing role tokens are both in one browser; explicitly synthetic. Do not claim separate authentication. Existing JSON store is single-process; keep for demo, do not claim production scalability. Existing tests target prior behaviour; preserve valid invariants and update agreement tests to new state machine.

HLD: browser mic/ASR -> final transcript -> API preview -> parser/validator -> participant verifies own preview -> API commit -> state machine/comparator/ledger -> durable store -> role-filtered state -> localised TTS. Speech and parsing adapters separate from domain. State not derived from visual UI alone. No LLM computes financial totals. Pure engine functions testable without browser. Suggested files: `voice.js` adapter or existing app module; `engine.mjs` domain; `server.mjs` HTTP/store; `public/` UI; `test/` unit/API/browser; `docs/` research, QA, demo, launch, decisions. Add routes to static allowlist when adding assets. Use `node:test` and optional Playwright only as dev dependency. Avoid unnecessary build pipeline.

Logical schema (JSON or migration to SQLite only if compelling): workspace(id, createdAt, revision); session(tokenHash or random capability, workspaceId, role); agreement(id, version, status, canonicalTerms, approvals, createdAt); statements(id, agreementId, version, role, terms, verifiedAt); mismatch(fields, potentialDeltaPaise); delivery(id, version, delivered, accepted, rejected, status, reporter, acknowledgedAt); payment(id, amountPaise, status, reporter, acknowledgedAt); event(id, workspaceId, version, actor, kind, timestamp, structuredDetails); privateNote(id, workerScope, payload); processed(idempotencyKey, actor, resultRef). No raw audio by default. Store verified structured terms, not full transcripts unless explicitly necessary and consented. Preview: id, actor, baseRevision, version, candidate, expiry; ephemeral; cap and purge. Schema version and migration strategy: existing synthetic workspaces may reset with explicit note, never silently mark old yes-only agreements as Voice Handshake verified. Keep audit entries append-only within the prototype; not tamper-proof or cryptographically signed.

API contract (extend existing endpoints; names are suggested, semantics mandatory):
| Method/path | Request and response |
|---|---|
| POST /api/workspace | New synthetic workspace, demo role credentials; response identifies demo nature; no secrets required |
| GET /api/state | Authenticated role-filtered state, stage, version, revision, summary and allowed actions; redact proposal values before restatement |
| POST /api/preview | {text,task}; role derived from token; validated candidate + localisable message, previewId, revision; query returns read-only summary |
| POST /api/commit | {id,confirmation}; use stored preview not arbitrary client payload; verify actor/version/revision; commit once; return updated filtered state |
| POST /api/revise (or preview/commit task) | New version only before final agreement; clear approval set, retain history |
| POST /api/decline (or preview/commit task) | Decline current pending step, no confirmed financial change |
| GET /health | Readiness response, no sensitive details |
Responses: 400 malformed, 401 missing/invalid token, 403 forbidden, 409 stale/invalid state, 422 semantic clarification, 500/503 storage/service failure. Return safe actionable errors. Use server-side role/workspace check for every object and private field; never trust role from body. Escape untrusted text via textContent; bound body length/requests/workspaces/previews, no token logging, same-origin requests, appropriate security headers. For single-process store, serialize writes and apply mutations to copy; write temp + atomic rename then publish state; if write fails retain last durable state. Optional persistence volume. Production would need genuine independent identity, encrypted storage/access controls, deletion/retention policies, separate devices and worker safety evaluation.

## 9. Money and domain rules
Integer paise: rate = 800; accepted = 96; earned = 76800; acknowledged paid = 72000; balance = 4800. Potential = agreed qty × rate; earned = confirmed accepted × rate; paid = sum confirmed payments; balance = earned − paid. If negative, label overpayment, not negative amount owed. Delivered <= agreed quantity; accepted + rejected <= delivered; pending = delivered − accepted − rejected; rejection/remaining handling explicitly stated. Positive payments only; overpayment warning and acknowledgement; never silently clamp. Safe integer bounds for products and accumulated sums. Pending or declined events excluded from confirmed totals. No assumption of legal wage rules or overtime. Use INR formatting for UI and clear spoken values. Test decimal rates and different numbers.

## 10. Acceptance and evidence matrix
All planned, not executed. Record actual pass/fail/blocked with date, environment, test method and evidence. Automated transcript tests do not count as spoken audio tests. Given–When–Then inspired by [R8].
| ID | Scenario | Pass condition |
|---|---|---|
| T01 | Fresh repo, no keys | npm test / npm start works per README; health and page return OK |
| T02 | Real mic + TTS | On tested machine, actual spoken input populates transcript and audible response occurs; no text injection |
| T03 | Independent collection | Worker UI/API redacts proposal before verified restatement; yes alone cannot substitute for statement |
| T04 | 100×8 vs 100×10 | Rate mismatch, ₹200 potential difference, no receipt even if yes submitted |
| T05 | Equal total different fields | 100×8 vs 80×10 blocked despite equal total |
| T06 | Matching statements | Two approvals required; one role twice cannot confirm; both yields one receipt |
| T07 | Revise before agreement | Old approval/preview invalidated; historical version retained; both restate/approve new version |
| T08 | Decline | No confirmed agreement/event; private exit accessible |
| T09 | Missing type/rate or ambiguous 8/80 | Ask clarification, preserve verified draft fields, no ledger mutation |
| T10 | Invalid counts/rates/overflow | Reject zero, negative, invalid precision, delivered > agreed and invalid acceptance sums |
| T11 | Real order lifecycle | Acknowledged 96 accepted × ₹8; ₹720 paid; balance ₹48, spoken and shown |
| T12 | Alternate values | 37 accepted × ₹12.50 = ₹462.50; ₹400 paid; due ₹62.50; no hardcoding |
| T13 | Pending delivery/payment | Confirmed totals unchanged until second role acknowledges; declined event excluded |
| T14 | Duplicate and stale requests | Replay same commit once; stale ID/version rejected; totals unchanged |
| T15 | Privacy | Other workspace/role cannot read private notes or commit other's preview; no raw audio storage |
| T16 | Persistence | Refresh and restart retains versions, receipts, confirmed totals; write failure not reported saved |
| T17 | Actual accent/code-mix | Manual live sample: English and Hindi/Hinglish, ≥2 speakers if available; log exact spoken phrase, recognition output, correction, result; Marathi only if tested |
| T18 | Real noise/no input | Try moderate ambient noise and silence; no incorrect auto-commit; recovery available; report observed outcome |
| T19 | Permission denied / unsupported browser | Clear notice, safe test fallback; no fake mic animation |
| T20 | Network failure | Draft/retry or explicit error; no phantom success; committed records not duplicated |
| T21 | Responsive & accessibility | 360px and desktop tested, readable, no overflow, large targets, focus, status announcements, no colour-only semantics |
| T22 | Deployment/Docker | If claimed, clean Docker build/run and HTTPS mic on live URL, restart persistence verified; otherwise mark untested |
| T23 | Judge reproducibility | Another person follows README without keys and sees same flow; if unavailable mark blocked |
| T24 | Submission consistency | Actual demo ≤180s; repository public; deck PDF and claims reflect working scope; dependencies/launch plan included |
P0 release gates T01–T16 + T17–T21 on actual target device before claiming full voice readiness. If blocked, report exact limitation and resolve highest-priority issue; never fake tests. T22 conditional bonus/official rules; T23 desirable, T24 mandatory. Add unit fixtures for normalized scripts and voice intent, integration fixtures for role/version and storage, browser tests for UI. Run existing tests before change and record baseline. For actual recognition, target ≥8/10 supported utterances correct on first pass in small demo sample and 10/10 safe confirmation/clarification (proposed targets, not guaranteed). No accuracy claims for populations from tiny samples. Log latency from end of speech to response; target <3s median when network permits; not a release blocker if clearly usable. Rehearse core flow three times if time permits.

## 11. Delivery work packages and stop rules
WP0 verify official rules and current remaining time; inspect source/README, run baseline; test mic immediately on intended Chrome/Edge machine. WP1 pure engine + new states/comparator/version rules and unit tests; WP2 role-filtered API/storage and integration tests; WP3 actual voice and UI wiring, localised copy and error states; WP4 run end-to-end, actual microphone, privacy, regression and responsive tests; WP5 freeze features, capture real screenshots, final README/architecture/QA, PDF deck and demo script; WP6 publish public repo, verify clean startup; WP7 optional deploy only after mandatory items ready; WP8 record video, upload, verify links, submit. Each package ends with runnable state and evidence. Do not postpone test until final polish. If time short: drop Marathi, optional API, printable receipts and live link; retain P0. Do not remove real mic, independent restatement or validation. If voice blocked by platform, ask user to test locally immediately, provide reproducible instructions; don't present simulated flow as speech. If time insufficient for upgrades, preserve working baseline and honestly submit only verified scope rather than breaking it. Allocate remaining build time proportionally: 10% rules/baseline, 35% domain/API, 25% UX/voice, 20% testing, 10% docs/polish, excluding final 90-minute submission buffer. No estimates represented as completed work.

## 12. Demo, pitch, release deliverables
Demo max 180s, target 165s; record actual speech with permission and synthetic data. 0–15s human problem; 15–30s product intro; 30–70s independent statements and ₹200 mismatch; 70–100s corrected statements and both approvals; 100–135s delivery/payment and actual ₹48 result; 135–150s architecture/dependencies and error recovery; 150–165s impact and close. Timing is proposed; rehearse and trim narration, not evidence. Can use honest edits to remove waiting, disclose edits and retain authentic input/result; no hidden fake voice or pre-filled outcome. If timing too tight, focus on handshake and show reconciliation as a brief verified continuation. Record a backup real run. YouTube title: BolRaseed | Voice Handshake for India's Piece-Rate Workers | India Runs on Voice. Upload public/unlisted; check incognito access and duration. No invented URL.

Deck 7–8 slides, PDF: problem & source, precise users, current pain, Voice Handshake (actual screenshots), reconciliation example, technical stack/dependencies and reproducibility, pilot/impact/launch, risks & closing. Label proposed vs observed. Include source URLs and limitations; no false partnerships, legal claims, invented outcomes or mock screenshots as actual. Launch plan: worker-organisation discovery and safety review, 90-day pilot, evidence-based scaling. Brand consistent with UI. Repo: runnable code, README keyless steps and supported browser, sample phrases, limitations, tests/results, screenshots, Dockerfile if required, .env.example only if needed, licence, ignore runtime data and credentials, clear commits, no private user data, source links. Optional live HTTPS link with demo data only. Publishing/YouTube/dashboard requires account permissions and user verification if unavailable. Wispr Flow: use actual dictation during development and report honestly; do not confuse it with app STT. Check official rules for required proof.

## 13. Review rubric and definition of done
This is a blueprint coverage rubric, not official judging scores. Review 10 categories: rule compliance, problem evidence, scope, signature innovation, complete user flow, voice/error handling, accessibility, domain/architecture, privacy/reliability, QA/release. Each needs explicit requirement, failure handling where relevant, observable acceptance test and owner (builder or user). Coverage can be complete while product remains unverified. Independent critique: judge (demo clarity), user (literacy, power imbalance), engineer (determinism/stale/duplicate), security (role exposure, demo boundaries), designer (states/accessibility), founder (pilot assumptions). Fix critical findings, rerun relevant tests, and update blueprint only if material constraints change. Stop iterating on paperwork when P0 requirements are unambiguous. Definition of done: tested real speech, blocked mismatch, two approvals, persisted receipt, acknowledged delivery and payment, correct spoken balance, keyless reproducibility, no P0 known defects, truthful repo/deck/video and verified submission links. If any gate fails, label not release-ready. No numerical win probability.

## 14. Sources and research-to-decision traceability
R1 HomeNet South Asia wage cards — https://hnsatrust.org/resource/study-wage-analysis-home-based-workers-south-asia (problem)
R2 WIEGO — https://www.wiego.org/informal-economy/occupational-groups/home-based-workers/ (broader context, not TAM)
R3 AHRQ closed-loop communication — https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/loop.html (independent feedback inspiration)
R4 AHRQ teach-back — https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html (own-word restatement inspiration)
R5 MDN SpeechRecognition — https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition (limited availability, capability detection)
R6 Sarvam India language guide — https://docs.sarvam.ai/api/getting-started/building-for-india (optional provider)
R7 W3C WCAG 2.2 — https://www.w3.org/TR/WCAG22/ (accessibility targets)
R8 Agile Alliance Given–When–Then — https://agilealliance.org/glossary/given-when-then/ (acceptance tests)
R9 Google confirmation design — https://developers.google.com/assistant/conversation-design/confirmations (confirm critical terms)
R10 Google voice UX — https://design.google/library/speaking-the-same-language-vui (natural interactions)
R11 Microsoft voice agents — https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/voice-agent-best-practice (recognition recovery)
R12 OWASP BOLA — https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/ (role/workspace isolation)
R13 GOV.UK prototyping — https://www.gov.uk/service-manual/design/making-prototypes (scope and iteration)
R14 Devpost judge advice — https://info.devpost.com/blog/hackathon-judging-tips (demo and rubric alignment)
R15 Devpost judging criteria — https://info.devpost.com/blog/understanding-hackathon-submission-and-judging-criteria (usability and implementation)
R16 Hackathon participant/judge account — https://pranjulrathour.github.io/how-to-win-a-hackathon/ (scope, rehearsal, freeze)
R17 Docker Node guide — https://docs.docker.com/guides/nodejs/develop/ (optional packaging)
Research limitations: Quora blocked direct access; this round's Reddit searches did not return useful independently attributable evidence. No worker interviews, speech tests or competitor private feature audits performed for this blueprint. Authenticated rules unavailable; use supplied dashboard and verify before implementation. Existing code was inspected, not modified or rerun for this blueprint. All new feature requirements and pilot targets are proposed. Builder should preserve evidence and update scope honestly.
