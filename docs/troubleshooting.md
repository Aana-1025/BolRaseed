# Troubleshooting

| Symptom | Try this |
| --- | --- |
| PowerShell blocks npm.ps1 | Run `npm.cmd start`, `npm.cmd ci` or `npm.cmd test`. |
| Port 3000 is in use | Stop the old server. To choose another port in PowerShell, run `$env:PORT = '3001'` then `npm.cmd start`. Open `http://127.0.0.1:3001`. |
| Microphone is unavailable | Use Chrome on localhost or an HTTPS origin. Confirm the browser detects a microphone and allow it under site settings. Select the correct Windows audio input. |
| Recognition stops or returns a network error | Check your internet connection and the browser’s speech service. Keep one speaker per turn. Transcript entry remains available. |
| Readback is silent | Check Chrome’s site sound settings and Windows audio output. Install an English or Hindi speech voice in Windows if needed, restart the browser, then try **Listen again**. The readback remains visible when no matching voice is available. |
| Draft asks for one detail | Say only the requested field. For rate, say the amount for one piece. Use **Say it all again** to restart the draft from the full statement. |
| A save timed out | Retry the same **Confirm** action. The server deduplicates the original preview ID even across restarts. Review the current state if the draft is stale. |
| Docker reports no engine | Start Docker Desktop with Linux containers enabled. Run `docker compose up --build --detach --wait`. Verify `curl.exe -fsS http://127.0.0.1:3000/health` on Windows. |
| Chrome shows ERR_ADDRESS_INVALID for 0.0.0.0 | Leave Docker running and open [http://localhost:3000](http://localhost:3000). If you set a custom Compose host port, use that port in the browser. |
| Node and Compose both need a local port | Set `$env:BOLRASEED_HOST_PORT = '3001'` before running Compose. Open `http://127.0.0.1:3001`. |
| Store cannot open or write | Check the data directory’s permissions and disk space. Defaults are `.data/workspaces.json` locally and `/data/workspaces.json` in Docker. You can set `BOLRASEED_DATA_FILE` to an alternate writable file. Back up a store before recovery. |

## Dependencies

Node.js 22+ and a browser are sufficient to start. Core runtime has no npm dependencies, external assets or development API credentials. Playwright is only for automated browser tests. Docker Compose is an alternative launch method. Browser speech capabilities and language voices depend on the browser and operating system.
