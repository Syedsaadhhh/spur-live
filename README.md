# Spur ⚡
### Real-Time Hybrid AI Pitch & Presentation Co-Pilot
*Built with Firebase AI Logic (Hybrid On-Device & Cloud Gemini), Firestore, and Chrome APIs*

---

## 🎯 Executive Overview
**Spur** is an intelligent, real-time live presentation cockpit designed for founders, hackathon competitors, and keynote speakers. 

Presenting is high-stakes cognitive multitasking: speakers must manage pacing, suppress verbal crutches, monitor time constraints, track core narrative checkpoints, and prepare for adversarial judge inquiries simultaneously.

Spur solves this with a **true Hybrid AI architecture**:
1. **Local delivery metrics:** Client heuristics calculate WPM, tracked filler counts, and a delivery-clarity estimate. These calculations are not Gemini Nano inference.
2. **Firebase AI Logic:** Live battlecards and argument debt use `PREFER_ON_DEVICE` with cloud fallback. Executive memos use cloud Gemini. Every rendered response is validated; live source quotes must appear in the supplied excerpt. Inference requires a configured App Check Enterprise site key and working Firebase AI Logic project.
3. **Measured telemetry:** Completed responses report SDK routing and elapsed request time. Device capability is not evidence that inference ran on device. Browser speech recognition may use its provider's service independently of AI Logic.

---

## 🏗️ Architecture & Stack
- **AI Core:** Firebase AI Logic (`firebase/ai`) with the stable Gemini 3.5 Flash-Lite model by default; `LanguageModel` availability is probed separately and does not imply that on-device inference ran.
- **Cloud Backend:** Firebase App Check Enterprise, existing Firestore session/card/memo persistence, anonymous Firebase Auth. Session persistence can be disabled with `VITE_ENABLE_SESSION_SYNC=false` and does not block speech or local metrics.
- **Frontend / Client:** React 19 + TypeScript + Vite, Tailwind CSS, Lucide Icons, Web Speech API & Web Audio API Analyzers
- **Routing and recovery:** SDK hybrid routing, explicit error/empty/retry states, request cancellation and session-generation guards. No canned AI responses or simulated production telemetry.

---

## 🎨 Design Philosophy & Mobbin References
Spur's high-contrast presentation cockpit was modeled directly after flagship production telemetry and analytics tools curated on Mobbin Pro:
- **[Vercel Analytics](https://mobbin.com/screens/900542f7-c157-4445-8f88-d79dca719c7a)**: Minimalist card architecture and dark-mode high-legibility telemetry meters.
- **[Mintlify](https://mobbin.com/screens/03b084b9-d5ed-41be-a9ca-43445af854f2)**: Categorized severity pills and structured technical hierarchy.
- **[Posh Metrics](https://mobbin.com/screens/a5dfb295-302e-4298-83e0-d78a646e2c15)**: WPM cadence color grading and visual alerts.
- **[Vapi Realtime Boards](https://mobbin.com/screens/37b72241-caf3-45a1-817c-40945bfa1214)**: Side-by-side teleprompter stream paired with real-time streaming battlecards.

---

## 🛡️ Verification & Review Cycles
- Backend Review: documented in [`REVIEW_BACKEND.md`](./REVIEW_BACKEND.md)
- Frontend UI/UX Audit: documented in [`REVIEW_FRONTEND.md`](./REVIEW_FRONTEND.md)

---

## 🚀 Quickstart
```bash
# Clone the repository
git clone https://github.com/Syedsaadhhh/spur-live.git
cd spur-live

# Install dependencies
npm install

# Copy .env.example to .env.local and supply the Enterprise site key registered
# with Firebase App Check for localhost and the intended deployed domains.
# No real site key is included. Do not use test keys for production.

# Start local development server
npm run dev

# Unit/component regressions, production build, and intercepted browser journeys
npm run check
```

The browser suite uses installed Chrome, synthetic speech events and intercepted Firebase HTTP responses. It does not demonstrate recognition accuracy, live Nano execution, quota, or real App Check enforcement. Missing App Check configuration is intentionally visible and prevents AI requests. Existing Firestore rules are open demonstration rules; this change does not modify or deploy them.

Current implementation plan, root causes, verification and manual checks: [`FIX_PLAN.md`](./FIX_PLAN.md), [`docs/COMPLETION_2026-11-29.md`](./docs/COMPLETION_2026-11-29.md). The UI uses complete light/dark semantic tokens, metallic blue glass surfaces, native modal dialogs, real cadence history, and reduced-motion support.

---

## 📄 License
MIT License. Open-source contribution for the #BuildHybridAI 2026 Challenge.
