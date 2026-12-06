# Setu: messy input in, verified actions out

**Setu** (Sanskrit/Tamil/Hindi for "bridge") is a Gemini-powered web app that turns unstructured real-world input (voice, photos, forwarded news, weather alerts, traffic reports, piles of medical history) into a **prioritised action plan with an evidence check**, in **English, Tamil and Hindi**.

## What makes it different
1. **Evidence ledger.** Every fact is tagged *Stated*, *Inferred* or *Verify first*. Rumours never become instructions.
2. **Handoff packet.** A 10-second message written for the responder (ambulance, hospital, ward office), ready to copy.
3. **Urgency-first plan.** Ordered steps with who and when. Critical and high cases always carry 112 / 108 one-tap call links, even if the model forgets them.
4. **Live guide bot.** A Gemini chat grounded in your current plan, answering in your language.
5. **3D bridge scene.** Chaotic particles snap into an arch bridge when the plan is ready, the app's idea in motion.

## Architecture
```
Browser (static: HTML/CSS/vanilla JS, three.js)  ->  /api/analyze (Vercel serverless)  ->  Gemini API
                                                       |- lib/schema.js: validate, sanitise, rate-limit, normalise
```
The API key never reaches the browser. Gemini returns JSON constrained by a `responseSchema`; the server re-validates and clamps every field before sending it on.

## Run locally
```bash
cp .env.example .env      # add GEMINI_API_KEY
npm test                  # 8 unit tests, zero dependencies
npx vercel dev
```

## Deploy on Vercel
1. Push this folder to GitHub, then **Import Project** in Vercel (framework: Other).
2. Add env vars `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-3.5-flash`; copy the exact model ID from Google AI Studio).
3. Deploy.

## How it maps to the judging parameters
| Parameter | What was done |
|---|---|
| Code quality | Single-purpose modules on both sides: server (`lib/schema`, `prompt`, `gemini`, `cache`, `api/analyze`) and browser ES modules (`public/js/`: `config`, `state`, `api`, `render`, `history`, `media`, `chat`, `lang`, `clock`, `main`), constants centralised in `config.js`, injectable dependencies, JSDoc on shared helpers, ESLint + Prettier + EditorConfig, GitHub Actions CI, zero runtime dependencies |
| Security | Key server-side only; strict CSP with no inline script/style; HSTS, COOP, nosniff; input length, MIME and base64 checks; per-IP rate limit (uses the platform IP header); prompt-injection rule (input is data); output re-validated and clamped; DOM built with `textContent` only; stored history shape-checked before render |
| Efficiency | Particle morph runs on the GPU (no per-frame CPU loop); render loop pauses when the tab is hidden or the hero is off screen; three.js loads lazily, self-hosted first; Tamil/Hindi fonts load only when chosen; photos downscaled in-browser; 60 s LRU response cache avoids duplicate model calls; cached static assets; clock formatter reused and paused in background tabs |
| Testing | 31 unit tests with ~93% coverage (`npm run coverage`) plus an 11-check browser end-to-end suite in real Chromium with a fake Gemini (`npm run e2e`): validation, clamping, handler (405/400/429/500/502, cache, chat, image, prompt-injection framing, time injection), i18n key parity across 3 languages, HTML accessibility and CSP checks, pure helpers |
| Accessibility | Skip link, labelled controls, `aria-live` results, focus management, visible focus, Esc closes bot, `prefers-reduced-motion` (static scene), checklist with real checkboxes, print stylesheet, Tamil and Hindi fonts |
| Problem alignment | Voice, photo, location and text in; structured, verified, prioritised actions out, with handoff message and one-tap emergency calls |

## Project layout
```
api/analyze.js      serverless entry (createHandler, injectable fetch)
lib/                schema, prompt, gemini client, cache
public/js/          browser ES modules (one responsibility each)
public/scene.js     GPU particle scene, lazy-loaded three.js
tests/              node:test unit tests (handler, schema, i18n, static a11y/CSP, utils)
e2e/                Playwright smoke test + stub server
```

## Limits
Setu is decision support. It does not diagnose and is not a substitute for emergency services. Voice input needs a Chromium or Safari browser.
