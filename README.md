# setu\# Setu: messy input in, verified actions out

**Setu** (Sanskrit/Tamil/Hindi for "bridge") is a Gemini-powered web app that turns unstructured real-world input (voice, photos, forwarded news, weather alerts, traffic reports, piles of medical history) into a **prioritised action plan with an evidence check**, in **English, Tamil and Hindi**.

## What makes it different
1. **Evidence ledger.** Every fact is tagged *Stated*, *Inferred* or *Verify first*. Rumours never become instructions.
2. **Handoff packet.** A 10-second message written for the responder (ambulance, hospital, ward office), ready to copy.
3. **Urgency-first plan.** Ordered steps with who and when. Critical and high cases always carry 112 / 108 one-tap call links, even if the model forgets them.
4. **Live guide bot.** A Gemini chat grounded in your current plan, answering in your language.
5. **Time-aware.** A live clock in your language, and the server tells Gemini the exact current date and time in your timezone so "tonight" and "within the hour" mean something.
6. **Field tools.** Tick-off progress on actions, one-tap location sharing, WhatsApp handoff, print/PDF, last 5 plans kept on the device only (clearable), and a one-click live demo.
7. **3D bridge scene.** Chaotic particles snap into an arch bridge when the plan is ready, the app's idea in motion.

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
npm start                 # local server at http://localhost:3000
```

## Deploy on Vercel
1. Push this folder to GitHub, then **Import Project** in Vercel (framework: Other).
2. Add env vars `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-3.5-flash`; copy the exact model ID from Google AI Studio).
3. Deploy.

## How it maps to the judging parameters
| Parameter | What was done |
|---|---|
| Code quality | Small modules (`lib`, `api`, `public/*.js`), no dependencies, no globals except `I18N`/`Scene`, JSDoc-free clear naming |
| Security | Key server-side only; strict CSP; input length, MIME and base64 checks; rate limit; prompt-injection rule (input is data); output re-validated; DOM built with `textContent` (no `innerHTML`) |
| Efficiency | Zero npm deps; photos downscaled to 1280px in-browser; one model call per plan; 25s timeout; capped tokens for chat |
| Testing | `node --test` covers validation, clamping, emergency fallback, enum safety and rate limiting |
| Accessibility | Skip link, labelled controls, `aria-live` results, focus management, visible focus, Esc closes bot, `prefers-reduced-motion` (static scene), contrast-checked palette, Tamil and Hindi fonts |
| Problem alignment | Voice, photo and text in; structured, verified, prioritised actions out |

## Limits
Setu is decision support. It does not diagnose and is not a substitute for emergency services. Voice input needs a Chromium or Safari browser.
