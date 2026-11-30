# Blueprint and submission readiness

Reviewed 30 November 2026 against the [Voice Handshake blueprint](../BolRaseed-Voice-Handshake-Blueprint.md). The code and Docker entry point are available for review. The speech verification and submission materials have their own checks below.

| Blueprint requirement | What is present | Evidence or open check |
| --- | --- | --- |
| F01 · Keyless workspace | Two synthetic roles, separate in-app microphone consent, per-role language, Docker and dependency-free Node startup | GitHub Actions and a user-run Windows Docker clone reached the main screen |
| F02 · Speech and fallback | Push-to-talk, visible transcription, audible readback, replay, permission and service recovery, labelled transcript mode | The tester reported that the first live phrase produced a transcript and audible readback in desktop Chrome. A complete physical voice run, additional speakers and the noise checks are open |
| F03 · Independent statements | The handoff closes the current transcript. The worker sees a fresh prompt with no contractor terms before verifying their own account | API and browser workflow tests |
| F04 · Comparison and resolution | Side-by-side terms, exact potential difference, targeted clarification, replay of one's own statement, correction, decline and private exit | ₹200 mismatch, equal-total mismatch, ambiguous-rate tests and browser captures |
| F05 · Versioned receipt | Two approvals of the same version unlock a timestamped shared receipt. A review screen leads to delivery reporting | API and browser workflow tests |
| F06 · Reconciliation | Worker reports and contractor acknowledges. Pending counters stay outside confirmed totals. The ledger shows its accepted-pieces calculation | ₹48 and ₹62.50 fixture results. Mocked synthesis received the stored amounts. Full target-device verification is open |
| F07 · Reliability and UI | Role-filtered state, durable store, protected retries and a responsive workspace. An interrupted typed request preserves the entry | Node and browser tests, keyboard focus, 360/390/768/1280 px layout checks and inspected screenshots. A full screen-reader audit remains open |
| F08 · Private notes | Deferred | The available starting workspace contained the blueprint. The shared flow includes a private exit |
| F09 · Marathi | Deferred | Needs its own recognition, parser and synthesis validation |
| F10 · Receipt options | Localised receipt and playback | Print-specific formatting is deferred |
| F11 · Docker and HTTPS | Docker build, startup, volume and restart checks completed | A public HTTPS demo is optional and has no deployment evidence |
| F12 · Provider and separate devices | Deferred | This prototype uses browser speech and two synthetic roles on one device |

## Before submitting

1. Run the complete spoken demonstration on the target Chrome setup. Check the ₹200 spoken comparison and the ₹48 spoken balance, recovery after silence, and recognition for another speaker if available. [Demo and microphone checklist](demo.md)
2. Record the actual run in a video no longer than three minutes and check the public or unlisted YouTube link.
3. Review the separate PDF pitch deck for problem and solution, users and size, speech dependencies and fallback, and launch plan.
4. Use the one-time submission form after checking the [public code](https://github.com/Aana-1025/BolRaseed), video link and PDF. A live link is optional.
