# Test report

**30 November 2026** · Windows · Node.js 22.22.2 · npm 11.4.1 · Playwright driving installed Chrome.

| Suite | Result | Evidence |
| --- | --- | --- |
| Node unit and API | 11 passed, zero failed or skipped | `npm test` covered deterministic extraction, rate and quantity differences, decimal amounts, stale or duplicate approvals, separate role acknowledgments, authorization, restart and deliberate write failure |
| Chrome browser | 5 passed, zero failed or skipped | `npm run test:browser` covered the transcript workflow, 360/390/768/1280 px viewports, keyboard focus, Hindi rendering, simulated permission denial, mocked recognition and playback, and retry after losing a successful save response |
| Main demonstration | Passed with transcript input | Independent ₹8 and ₹10 rates produced ₹800 and ₹1,000 expectations, a ₹200 difference and no receipt. After revision and two approvals, 96 accepted pieces and ₹720 paid produced ₹48 due |
| Alternate inputs | Passed | 37 accepted at ₹12.50 and ₹400 paid produced ₹62.50 due. Equal potential earnings with different quantities and rates still blocked receipt creation |
| Speech adapter | Passed with mocked browser events | Interim recognition did not create a draft. Conflicting recognised rates triggered clarification. Mock validation checked that recognition stopped before synthesis and that the synthesis call received the stored ₹768, ₹720 and ₹48 amounts |
| Real microphone and audible playback | Manual target-device verification pending | The automated tests use text or mock events. Follow the microphone checklist in [the demo guide](demo.md) |
| Manual accessibility review | Desktop and mobile captures inspected | Visible focus, labelled controls, explicit discrepancy indicators and no horizontal overflow checked. Full screen-reader and conformance testing remain open |
| Docker Compose | Build, startup and restart passed | Docker Desktop 29.7.2 served the main app and health endpoint. A decimal-rate statement survived container restart through the volume. No `.env` file or credentials were supplied |
| Clean checkout | Passed | The documented `npm start` command served the main page and health endpoint with no dependencies, `.env`, or keys. All 11 Node tests also passed in that checkout |
| GitHub Actions | Configured for pushes and pull requests | [Actions](https://github.com/Aana-1025/BolRaseed/actions) shows the current run |

## Blueprint coverage

- **T03–T16:** covered by labelled API and parser tests. The store-failure test intentionally replaces its fixture’s data path with an unwritable target and expects a 503 with no state advance.
- **T01, T19 and T21:** server health and browser startup verified, plus keyboard focus, unavailable microphone and mocked permission denial.
- **T20:** a browser test drops a successful response after the server commits, then confirms that retrying the original draft returns the same revision. Browser speech-service interruptions still require a target-device check.
- **T02 and T17–T18:** real microphone, multiple speakers and acoustic noise require target-device checks.
- **T22:** Compose was built and started locally. Public HTTPS deployment is outside this release.
- **T23–T24:** independent judge reproduction, recording, deck and final submission are separate manual steps.

[Application screenshots](screenshots/) show synthetic data from the actual browser workflow. They document application state. Recognition accuracy and acoustic behavior require a physical microphone test.
