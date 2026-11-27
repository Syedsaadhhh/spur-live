# Spur ⚡
### Real-Time Hybrid AI Pitch & Presentation Co-Pilot
*Built with Firebase AI Logic (Hybrid On-Device & Cloud Gemini), Firestore, and Chrome APIs*

---

## 🎯 Executive Overview
**Spur** is an intelligent, real-time live presentation cockpit designed for founders, hackathon competitors, and keynote speakers. 

Presenting is high-stakes cognitive multitasking: speakers must manage pacing, suppress verbal crutches, monitor time constraints, track core narrative checkpoints, and prepare for adversarial judge inquiries simultaneously.

Spur solves this with a **true Hybrid AI architecture**:
1. **Edge Engine (Sub-100ms Pacing & Telemetry):** Local client heuristics and Chrome Prompt API (`InferenceMode.PREFER_ON_DEVICE`) continuously analyze speech pace (WPM), track filler word frequencies ("um", "uh", "literally", "like"), monitor delivery variance, and assess slide completion without server latency or personal privacy loss.
2. **Cloud Reasoning Engine (Firebase AI Logic & Gemini 2.5 Flash):** Evaluates the live presentation argument dynamically to generate **real-time judge objection battlecards, defensibility counters, and an instant Executive Post-Pitch Memo**.
3. **Hybrid Telemetry HUD:** Transparently exposes inference routing (`ON_DEVICE` vs `IN_CLOUD`), fallback latencies, and system health in real-time.

---

## 🏗️ Architecture & Stack
- **AI Core:** Firebase AI Logic (`firebase/ai`), Chrome Prompt API (`LanguageModel`), Google Gemini 2.5 Flash
- **Cloud Backend:** Firebase App Check, Cloud Firestore (Real-time Session State & Battlecard Ledger), Firebase Auth (Anonymous & Authenticated), Firebase Hosting
- **Frontend / Client:** React 19 + TypeScript + Vite, Tailwind CSS, Lucide Icons, Web Speech API & Web Audio API Analyzers
- **Safety & Fallback:** Deterministic Fallback Pipeline (`PREFER_ON_DEVICE` -> `IN_CLOUD` auto-routing with fallback simulation telemetry)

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

# Start local development server
npm run dev
```

---

## 📄 License
MIT License. Open-source contribution for the #BuildHybridAI 2026 Challenge.
