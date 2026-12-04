# V0.1 QA record

- Node 22.16.0: `node --check` passed for core and UI; `node build.js` passed.
- 9/9 automated rules tests passed, including three no-ad clears under one deterministic seed and scripted strategy. This is feasibility, not universal difficulty balance.
- Chromium via Playwright at 390×844 mobile emulation: touch merge and deploy, summon, ad cancel and full viewing, one reward per wave, serialized state restoration using storage shim, no horizontal overflow, battle pause/resume, first wave completion and next wave. No JS page errors. An initial duplicate-touch issue was found and fixed.
- Environment blocks browser navigation to file and localhost; offline `set_content` with a storage shim was used. Native file/HTTP persistence and iOS/Android real devices remain unverified. No real advertising or platform build was tested.
- `preview-mobile.png`: actual tested browser screenshot after merge and deployment. No external game art.
