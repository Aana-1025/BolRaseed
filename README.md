# BolRaseed 2.0 · The Voice Handshake

**Speak. Understand. Agree. Earn.**

BolRaseed helps piece-rate workers and contractors agree on a job and track what is owed. Each person describes the work, the number of pieces and the rate in their own words. The app keeps the contractor’s values hidden from the worker until the worker confirms their own statement. It then shows exactly where the two accounts differ and how that changes expected earnings.

Built by **Team Pink Pasta** for the **India Runs on Voice** hackathon, in the livelihoods and small business track. [Scaler × Wispr Flow event](https://hackos.scaler.com/wispr/)

## Quick start

Install Node.js 22 or later, then run in PowerShell, Command Prompt, or a Unix shell.

```sh
git clone https://github.com/Aana-1025/BolRaseed.git
cd BolRaseed
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Runtime has zero npm dependencies and requires zero secret keys. In PowerShell, use `npm.cmd start` if your execution policy blocks `npm.ps1`.

Choose a spoken language, select **Start demo**, and tap the microphone. Use a supported browser on localhost or HTTPS. Desktop Chrome is the browser used for the automated checks. The app detects whether microphone recognition is exposed and prompts for permission before capture. Browser recognition can require an internet connection. An English or Hindi browser voice is needed for audible playback. **Enter a transcript instead** opens the clearly labelled fallback.

## Try the voice handshake

1. As **Contractor**, say “100 pieces embroidery karne hain, har piece ke 8 rupaye.” Check the readback and say “yes” or “haan.”
2. Pass the device and switch to **Worker**. Say “100 pieces embroidery karne hain, har piece ke 10 rupaye.” Confirm your own readback. The app shows **₹800** and **₹1,000** in potential earnings, a **₹200 difference**, and blocks the receipt.
3. Discuss the rate, then say “revise” and confirm, or select **Start corrected agreement** and confirm. Both participants restate the agreed ₹8 rate in version 2. For each participant, say “yes” to request the version readback, then say “yes” again to approve it.
4. As worker, say “100 pieces diye, 96 accept hue aur 4 reject hue.” Confirm, switch to contractor, and acknowledge the delivery. The same confirmation flow applies to “720 rupaye mile.”
5. As worker, ask “Mere kitne paise baaki hain?” The app calculates **₹768 earned**, **₹720 paid**, and **₹48 outstanding**.

For an uncertainty example, say “100 pieces embroidery, rate 8 or 80 rupees.” When prompted for the exact rate, say “eight rupees.” The work type and count remain in the draft. [Full demo and microphone checklist](docs/demo.md)

## Screens from the running app

| ₹200 difference blocks the receipt | ₹48 outstanding after acknowledgment |
| --- | --- |
| ![Desktop comparison showing ₹8 and ₹10 per piece, with a ₹200 potential earnings difference](docs/screenshots/mismatch-desktop.png) | ![Desktop balance showing ₹48 outstanding and confirmed earnings and payments](docs/screenshots/balance-desktop.png) |

[Welcome](docs/screenshots/welcome-desktop.png) · [Mobile worker restatement](docs/screenshots/restatement-mobile.png) · [Confirmed receipt](docs/screenshots/receipt-desktop.png) · [Mobile comparison](docs/screenshots/mismatch-mobile.png) · [Mobile balance](docs/screenshots/balance-mobile.png)

## What is implemented

- Independent contractor and worker statements, field-by-field comparison and a new version for corrections.
- Separate approvals for the same version and a persistent, timestamped receipt.
- Worker reports and contractor acknowledgments for deliveries and payments. Pending, declined and withdrawn entries stay out of confirmed totals.
- Readback and replay, supported Hindi and Indian English speech locales, and a constrained Hinglish parser. Supported work types are embroidery, stitching, packing, assembly and beading.
- Responsive dual-role demo and keyless storage with stale-preview and duplicate-confirmation protection.

## Tests and Docker

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

Playwright is a development dependency. To use already installed Chrome on Windows, set `$env:BOLRASEED_BROWSER = 'chrome'` before the browser test. Unit, API and browser suites use separate temporary data. [Test report](docs/test-report.md)

```sh
docker compose up --build --detach --wait
curl http://127.0.0.1:3000/health
docker compose down
```

The hackathon’s `docker-compose.yml` publishes port 3000 and stores data in the `bolraseed-data` volume. Open the same local URL. Both startup methods work without a `.env` file. Stop the direct Node server first or set `BOLRASEED_HOST_PORT` to another port. The normal Node server defaults to `127.0.0.1:3000` and `.data/workspaces.json`. [Optional settings](.env.example) · [Troubleshooting](docs/troubleshooting.md)

## Architecture and privacy

Browser speech recognition sends a final transcript to a small native Node HTTP API. A deterministic parser validates the transcript. The state machine checks version, role and revision before storing a structured confirmation. The ledger calculates in integer paise. The browser speaks fixed, localised responses using speech synthesis. [Architecture, API and data model](docs/architecture.md) · [Voice interaction](docs/voice.md)

Use fictional details. The browser provider may process audio externally. BolRaseed does not store audio or full transcripts. Demo roles share a browser tab and use separate API capabilities. Real identity, consent verification and legal enforceability are outside the prototype’s scope. BolRaseed records reported payments and cannot transfer money. [Security and privacy](docs/privacy.md)
