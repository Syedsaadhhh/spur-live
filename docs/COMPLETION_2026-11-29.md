# Spur: requested fixes and verification

Implementation date: November 29, 2026. Baseline: `89f83f7`.

## Prioritized fix plan

P0: correct session/speech lifecycle, observable AI errors, serialized live analysis, and transcript-grounded memo generation. P1: fully designed themes, readable stateful panels, real-stage loading and regression/browser verification. The concrete plan is in [`../FIX_PLAN.md`](../FIX_PLAN.md). Changes are local; no deployment or push has occurred.

## Root causes and code changes

| Issue | Root cause found in source | Implemented change |
| --- | --- | --- |
| 1. Light/dark theme | Hardcoded slate backgrounds/text/borders throughout components; `light:` strings were not a configured Tailwind variant. The existing variables were mostly unused. Body classes and system fonts bypassed the proposed tokens. | Replaced component colors with complete semantic tokens in `src/index.css`; separate ink/steel dark and porcelain/chrome light palettes; metallic blue actions, glass panels, focus rings, shadows, motion and typography. Theme persists, falls back to system preference, and tolerates unavailable storage. Space Grotesk headings, Plus Jakarta Sans body, JetBrains Mono numeric data. Reduced motion disables all movement. |
| 2. Empty battlecards/radar | Live/debt model failures were caught and returned as `null`. There was no distinction between no actionable claim and failed API/parsing. Two independent async calls used stale closure/cursor state, with no cancellation or guaranteed drain when speech arrived mid-request. Source labels compared uppercase literals to the SDK's lowercase values. | A single debounced, serialized Firebase analysis produces cards and debts. Speech arriving mid-request remains pending. State includes waiting/loading/ready/error; retry preserves the cursor. Reset aborts/invalidates old requests. Structured response configuration plus runtime field/enum/exact-quote validation. Permanent visible argument-radar region; honest no-result state; dedupe and bounded history; manual answered controls; SDK source constant. |
| 3. Hesitant/duplicated speech | A mixed final/interim event discarded interim text. Appending final results without reconciling run indices risked repeats. Recognition restarted immediately, media permission promises were unguarded, capture could stay allocated after failure, and autoscroll was absent. | Rebuild each recognition run from its indexed result list, retaining separate final/interim text and preserving intentional repeated phrases. New run captures the settled base. Noise-constrained mono capture, selectable language, continuous/interim mode, paced silence/network restart and explicit permission/network errors. Guard pending permissions, callbacks, streams and timers. Stop awaits final results with bounded timeout; unconfirmed interim speech is never promoted. Stable word spans and bottom-aware scroll with Follow live words. |
| 4. Blank executive memo | Handler logged errors without rendering them; JSON was trusted without field/type validation. Memo session ID differed from the real session; defaults fabricated a score, WPM and duration. An empty transcript triggered a blocking alert. Generation could race the last recognition result. | Open an accessible memo dialog, stop/flush speech, capture one exact final transcript snapshot, calculate actual delivery metrics, await cloud generation, validate all renderable fields and reject malformed output. Use actual session ID and zero values. Never invent a fallback assessment. Failure preserves the captured text, displays the cause and offers retry; empty capture explains why nothing was requested. |
| 5. Generic memo spinner | One boolean and a decorative spinner represented the entire pipeline. | Real capture, preparation, request wait, response validation and completion stages. Contextual wording changes only inside the active stage; no invented percentage or internal chain-of-thought claims. Stages reflect the actual asynchronous boundaries. Styled orb, completed-step checklist and reduced-motion behavior. |
| 6. Clear Stream timer | The button invoked only `clearTranscript`; elapsed state and processed transcript cursors were untouched. Interval counting could drift and old requests could repopulate cleared data. | One coordinated session clear stops/aborts capture, clears animation/restart/flush resources, stops the monotonic clock, sets `00:00`, resets accumulated time/history/cursors/cards/debt/memo/telemetry, aborts model requests and creates a new session ID. New sessions cannot accept prior callbacks. |

Additional truthfulness fixes: removed the fabricated cadence baseline/142 WPM fallback, unverified “App Check Enforced/Attested” badges, no-op fallback simulation control, score floor, and invented filler names. Cloud session sync remains available, configured separately, and never blocks local speech UI.

## Speech approach and trade-off

This pass retains continuous/interim Web Speech to preserve the existing flow without adding paid credentials or a token backend. It handles result/lifecycle problems rather than rewriting recognized words with an LLM. The supplied noise-constrained track is used where supported; older browsers can fall back to their own capture, where those constraints cannot be guaranteed. Browser/provider, microphone, language and accent still affect accuracy and latency. Recognition may use the browser provider's service. Dedicated Deepgram/AssemblyAI/other streaming transcription would require provider credentials, a protected short-lived-token service, pricing/configuration decisions and real-speech comparison tests; no such provider is silently installed.

## Configuration that still needs real service verification

- Set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` to the real Enterprise key registered with the Spur Firebase app and allowed localhost/deployed domains, then rebuild. The former hardcoded key was unverified. No real site key is included in this workspace.
- Verify Firebase AI Logic model access, provider enablement, quota and App Check enforcement against the intended project. This implementation exposes configuration/errors instead of claiming compliance based on initialization.
- `VITE_GEMINI_MODEL` remains configurable. Firebase model documentation, accessed November 29, 2026, lists stable `gemini-3.5-flash-lite` with structured output and no billing requirement, and schedules Developer API requests using `gemini-2.5-flash` to route to it starting December 1, 2026. Spur now selects `gemini-3.5-flash-lite` explicitly by default; live access still needs verification. Configured names and actual SDK inference source are displayed separately. Source: https://firebase.google.com/docs/ai-logic/models .
- Browser SDK tests use synthetic public configuration in an ignored build and intercept every nonlocal request. They exercise real SDK serialization/response parsing and UI behavior; they are not live service attestation or an acoustic accuracy benchmark.
- No credentials, Firebase/Vercel account settings, Firestore rules or deployed site were modified. Existing open demonstration Firestore rules remain outside this repair; cloud persistence can be disabled with `VITE_ENABLE_SESSION_SYNC=false`.

## Automated verification

| Command/check | Final result |
| --- | --- |
| `npm test` as part of `npm run check` | **45 tests across 7 files passed**, 92.23s. Covers response validation, speech reconciliation/cleanup, timer reset, live queue races/retry, memo states and whole-operation deadlines/cancellation. |
| `npm run build` as part of `npm run check` | **Passed** TypeScript and production Vite build, 42.65s. Vite still reports a non-blocking large-chunk warning for the Firebase-inclusive bundle, about 249 KB gzip; no size limit was suppressed. |
| Final-source browser suite | **9 passed**; the combined populated-theme audit passed its AA assertions but hit its former 30s budget at the final Done click. No assertion failure. |
| `npm run test:e2e -- --grep "generated battlecards"` | **Passed**, 31.7s for the test after setting its audit budget to 90s. All **10 unique journeys** are now verified on the final app source. This is a targeted rerun, not a claim that the preceding full command exited successfully. General browser budget is 60s; assertions were not weakened. |
| `node scripts/check-mobile.mjs` | **Passed** in both light/dark scrolled phone viewports, 390 × 844. Document width 390, panel width 362, visible panel bounds approximately y=197 to 763, opacity 1. Both captures were visually inspected. |
| `npm audit` | **0 vulnerabilities** after the scoped `@grpc/grpc-js` 1.14.7 override. No forced downgrade. |
| `git diff --check` | **Passed**; Git emitted its existing Windows LF/CRLF conversion notices. |

The first run found a real theme-transition contrast issue and an oversized chart icon; both were repaired. Final review also removed opacity reduction on answered debt items and bounded the entire model operation, including authorization and on-device startup. After the host restart, fork worker startup failed before tests executed; the standard config now uses the single-thread mode that completed the final 45-test run.

Browser coverage includes synthetic continuous speech events, actual Firebase SDK serialization/parsing with intercepted HTTP, source-linked cards/debt, empty/malformed/failed memo recovery, final-word flushing, quota errors/retry UI, timer clear/restart, both themes at 320/390/768/1440px, reduced motion, native dialog Escape, populated and idle axe WCAG A/AA scans, waiting-stage truthfulness and respectful transcript scrolling. These scans do not constitute a formal WCAG certification or real speech/model evaluation.

Full-page phone capture omitted an offscreen composited region. The separate scrolled viewport captures confirm the actual panel renders correctly: `reports/mobile-radar-light-viewport.png` and `reports/mobile-radar-dark-viewport.png`. Desktop/AI test captures are also under ignored `reports/`; generated AI examples in those images are intercepted test fixtures, not live model proof.

## Code map

- Theme and layout: `src/index.css`, `index.html`, `src/components/Navbar.tsx`, `MetricsBar.tsx`, `AudioWaveform.tsx`, `CadenceChart.tsx`, and themed dialogs/panels.
- Speech stream: `src/hooks/useSpeechRecognition.ts`, `src/components/Teleprompter.tsx`.
- Live battlecards/debt: `src/hooks/useLiveAnalysis.ts`, `src/components/BattlecardsFeed.tsx`.
- Firebase transport/validation: `src/lib/aiLogic.ts`, `src/lib/modelValidation.ts`, `src/lib/requestDeadline.ts`, `src/lib/firebase.ts`, `.env.example`.
- Memo capture/loading/recovery: `src/App.tsx`, `src/components/PitchMemoModal.tsx`, `src/components/Modal.tsx`.
- Clock/session reset: `src/hooks/usePitchTimer.ts` and the coordinated clear handler in `src/App.tsx`.
- Regressions: `tests/`, `e2e/studio.spec.ts`, `vitest.config.ts`, `playwright.config.ts`, and `scripts/`.

## Short manual acceptance checklist

1. **Themes:** switch dark/light and reload; confirm cards, transcript, radar, populated memo, diagnostics, borders, readable text, focus rings and dropdowns all adapt. Check 320px mobile and desktop. Enable reduced motion and verify background/content movement stops.
2. **Live analysis:** speak a customer, business claim, or open question. Observe waiting, request loading, then a source quote/question and debt as applicable. Mark a question answered. Go offline or deny the request to verify visible error and explicit retry. No actionable claim should produce an honest no-result state.
3. **Speech:** select the best supported English locale, allow the mic, speak naturally, pause, resume and repeat a phrase intentionally. Check interim replacement/final settling, numbers/names, silence reconnection, stop/flush and permission-denial recovery. Scroll back while speaking; new words must not pull the reader down until Follow live words is clicked. Actual microphone accuracy requires this human check.
4. **Memo:** click Executive Memo during speech and confirm final words are included. Verify the summary uses this pitch only and actual duration/WPM/fillers. Try empty capture and malformed/failed model output; confirm explicit feedback, retained transcript and retry. Copy should report success only after clipboard write succeeds.
5. **Loading:** with a slow request, confirm the active request stage remains active as waiting language rotates. Response validation/completion follows the real result. Escape closes the dialog and keyboard focus returns to its opener.
6. **Clear/reset:** run for several seconds, clear during recording or pending inference, and wait. Timer stays at `00:00`, mic stops, transcript/cards/debt/history clear and no old result reappears. Start again and verify counting begins at zero.
