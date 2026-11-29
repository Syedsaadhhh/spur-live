# Spur completion plan, November 29, 2026

Working baseline: `89f83f7`. Existing video assets are user work and remain untouched. Changes stay local until release is authorized.

1. **P0, session correctness:** distinguish interim/final speech by recognition-run result index; flush final results before memo generation; guard pending microphone permissions and old callbacks; stop/reset the monotonic timer and invalidate in-flight analysis when clearing.
2. **P0, observable AI pipeline:** replace swallowed errors with actionable UI; combine battlecard/debt analysis into a serialized, debounced queue; retain speech received during requests; constrain and validate JSON and exact source quotes; expose App Check configuration problems.
3. **P0, memo integrity:** capture the final transcript snapshot, use actual metrics/session ID, await generation, validate every renderable field, expose empty/error/retry states and retain the captured transcript on failures.
4. **P1, loading feedback:** connect capture, preparation, model wait, validation, and completion to real async boundaries. Rotate contextual wording only within the current stage; do not invent percentage progress or internal model reasoning.
5. **P1, visual system:** implement complete designed light/dark metallic blue tokens, glass surfaces, focus states, readable typography, responsive panels, reduced-motion support, restrained background/content transitions, and respectful transcript auto-scroll.
6. **P1, verification:** add regression tests for speech events, timer reset, queue races, malformed/failed model responses, memo capture, themes, mobile layout, and accessibility. Production build and browser checks must pass. Document real-service/microphone limits separately.

See `docs/COMPLETION_2026-11-29.md` for final root causes, commands/results, and reproduction checklist.

## Completion status

All six code changes are implemented and locally verified. Final evidence: 45 unit/component tests passed; production TypeScript/Vite build passed; all 10 browser journeys verified (the combined audit passed its targeted rerun after increasing its test budget); real scrolled 390px phone captures inspected in both themes; npm audit reports 0 vulnerabilities. No source release, commit or deployment occurred. A registered production App Check Enterprise key and real microphone/model checks remain prerequisites for claiming live readiness.
