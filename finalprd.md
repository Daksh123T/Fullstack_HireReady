# Product Requirements Document (PRD): HireReady

> **Tagline:** *"Your future begins with preparation."*
> **Version:** 2.0 (Reflects current full-stack `client/` + `server/` implementation)
> **Date:** December 4, 2026

---

## 1. Executive Summary & Product Vision

**HireReady** is a full-stack campus placement preparation and recruitment simulation platform built with **React 19, Vite 8, Express 5, MongoDB Atlas, and Google Gemini (`@google/genai`)**. It enables students to experience the entire three-stage hiring pipeline—**Aptitude**, **Technical**, and **HR ("Tell Me About Yourself")**—with AI-generated adaptive question banks, verified email and Google OAuth authentication, server-transcribed spoken HR interviews, longitudinal analytics, downloadable PDF readiness reports, and an interactive floating AI study assistant.

### Core Goals
1. **Immersive Editorial Experience:** Pair a verified Three.js Living Green hero (`@designcodeio/threeui` `SylvaLivingWorldScene` + `LiquidMetalButton`) with a distraction-free `#F8F8F2` warm-ivory and `#173D2B` forest-green workspace using `Newsreader` (weight 300) and `Lexend` (weights 300–400).
2. **Realistic Multi-Round Drive Simulation:** Run timed **Aptitude** and **Technical** rounds with countdown auto-submission, question review navigator, and sequential progression into the **HR Interview**.
3. **AI-First Question Bank:** Serve unseen Gemini-generated (`source: "ai"`) questions first per `(round, topic, difficulty)` bucket, automatically refilling in the background when unseen AI pools drop below `8`, with seamless fallback to seeded questions.
4. **Reliable Record-and-Transcribe HR Practice:** Capture microphone audio (`MediaRecorder` + `AnalyserNode`), measure client-side silence pauses (`>3s`), convert to `16 kHz` mono 16-bit WAV on the client, and transcribe via Gemini (`POST /api/speech/transcribe`) for combined content + vocal delivery evaluation.
5. **Actionable Readiness & Coaching:** Compute weighted **Selection Probability (%)**, export formatted A4 PDF reports, track improvement across attempts on `/progress`, and assist candidates via the contextual floating **HireReady Assistant**.

---

## 2. System Architecture & Tech Stack

HireReady uses a two-package architecture (`client/` and `server/`).

```mermaid
flowchart LR
  Browser["Candidate Browser (React 19 + ThreeUI + MediaRecorder/AudioContext)"]
  Client["client/ (Vite 8 + React Router 7 + Tailwind CSS v4 + Recharts)"]
  Axios["Axios API Layer (client/src/services/api.js + JWT Interceptor)"]
  Server["server/ (Node.js + Express 5 + JWT Auth + Multer)"]
  Gemini["Google Gemini (@google/genai, gemini-3.5-flash-lite)"]
  SMTP["Gmail SMTP (Nodemailer)"]
  OAuth["Google OAuth 2.0 (google-auth-library)"]
  DB["MongoDB Atlas (Users, Questions, Drives, Chats)"]

  Browser <--> Client
  Client --> Axios
  Axios <--> Server
  Server <--> DB
  Server <--> Gemini
  Server --> SMTP
  Server <--> OAuth
```

| Layer | Technologies & Packages | Purpose |
| :--- | :--- | :--- |
| **Frontend (`client/`)** | React `19.3.1`, Vite `8.4.0`, React Router `7.18.7`, Tailwind CSS `4.3.5` | Living Green editorial SPA (`#F8F8F2`, `#173D2B`, `#557B45`, `#B9CBAA`, `#20251F`) |
| **3D Hero & Shaders** | `@designcodeio/threeui` (`1.2.0`), `three` (`0.187.0`) | `SylvaLivingWorldScene` (`living-green`) + `LiquidMetalButton` + `SylvaHero` assets |
| **Client Audio / PDF / Charts** | Web Audio (`AudioContext`, `OfflineAudioContext`, `AnalyserNode`), `MediaRecorder`, `html2canvas` `1.4.1`, `jspdf` `4.2.1`, `recharts` `3.11.3`, `lucide-react` | `16 kHz` mono PCM WAV export, mic level meter, A4 PDF reports, readiness charts |
| **Client OAuth & HTTP** | `@react-oauth/google` `0.13.5`, `axios` `1.22.0` | Google ID token sign-in & JWT `Authorization` interceptor (`VITE_USE_MOCK=false`) |
| **Backend (`server/`)** | Node.js (ESM), Express `5.1.0`, Mongoose `8.14.0`, `cors`, `dotenv` | REST API, validation, scoring, rate limiting, and MongoDB persistence |
| **Auth & Email** | `jsonwebtoken` `9.0.2`, `bcryptjs` `3.0.2`, `google-auth-library` `11.3.4`, `nodemailer` `10.6.3` | 1-day JWTs, SHA-256 verification links, Google ID token verification, Gmail alerts |
| **AI & Audio Upload** | `@google/genai` `3.7.0`, `multer` `2.5.0` | Question generation, multimodal `audio/wav` transcription, and chat assistant |
| **Database** | MongoDB Atlas | Stores `User`, `Question` (seed + AI), `Drive`, and `Chat` collections |

---

## 3. End-to-End User Flow

```mermaid
flowchart TD
  Start([Visit App]) --> TokenCheck{"JWT in localStorage?"}
  TokenCheck -- No --> Auth["Landing & Auth (/login: SylvaHero + Email/Google)"]
  Auth -- "Register (Gmail)" --> Mail["Check Your Mail + 60s Resend"]
  Mail -- "Click Link" --> Verify["Verify Email (/verify-email)"]
  Verify --> Auth
  Auth -- "Verified Login / Continue with Google" --> Selection["Dashboard (/selection)"]
  TokenCheck -- Yes --> Selection

  Selection -- "Start Full Drive" --> Apt["Round 1: Aptitude (/round/aptitude)"]
  Selection -- "Skip Order" --> Warn["Recommended Order Modal"]
  Warn -- "Start Round 1" --> Apt
  Warn -- "Open Anyway" --> Tech["Round 2: Technical (/round/technical)"]

  Apt -- "Submit / 00:00 Auto-submit" --> Tech
  Tech -- "Submit / 00:00 Auto-submit" --> HR["Round 3: HR Interview (/round/hr)"]
  HR -- "Record WAV -> Transcribe or Type + Submit" --> Result["Final Result (/result) + PDF Export"]

  Selection --> Progress["Analytics (/progress)"]
  Result -- "Retake Drive" --> Apt
  Result -- "Return to Dashboard" --> Selection
```

---

## 4. Functional Requirements

### 4.1 Landing, Authentication & Email Confirmation (`/login`, `/verify-email`)
- **SylvaHero Living Green Experience (`client/src/components/SylvaHero.jsx`):**
  - Renders `@designcodeio/threeui`'s verified `SylvaLivingWorldScene` (`variant="living-green"`, moss-root environment, pale flowers, ferns, drifting pollen, animated butterfly) alongside `LiquidMetalButton` (`"Start Practicing"`) and `"Explore Placement Journey"` CTA, configured with `Newsreader` (`300`, `63px` ceiling, `-0.006em` letter spacing) and `Lexend` (`300`, `16.5px`).
  - Verified static runtime files reside in `client/public/landing-pages/inner-green-3d.html` and `inner-green-assets/`.
- **Gmail Registration & Verification:**
  - Restricted to valid `@gmail.com` addresses (`/^[a-zA-Z0-9._%+-]+@gmail\.com$/i`).
  - Live 5-rule password checklist: 8+ characters, uppercase, lowercase, number, and special character.
  - `POST /api/auth/register` hashes password with bcrypt, sets `isVerified: false`, generates a `crypto.randomBytes(32)` token storing only its SHA-256 hash + 24-hour expiry, sends a confirmation email asynchronously via Nodemailer (`CLIENT_URL/verify-email?token=<token>`), and returns `"Check your mail to confirm your account"` without issuing a JWT.
  - `/verify-email` (`VerifyEmailPage.jsx`) confirms tokens via `POST /api/auth/verify-email` (sending a Welcome email asynchronously on activation) or allows resending with a **60-second cooldown** (`POST /api/auth/resend-verification`).
  - Unverified login attempts return HTTP `403` (`"Please confirm your email first"`) with an inline resend button; `authMiddleware.js` also rejects unverified users on protected routes.
- **Continue with Google (`@react-oauth/google` + `google-auth-library`):**
  - Wrapped in `<GoogleOAuthProvider>` (`VITE_GOOGLE_CLIENT_ID`, with automatic fallback to `GET /api/auth/google-config`).
  - Shown beneath an `"or"` divider on both Sign In and Create Account views.
  - Sends the Google ID token (`credential`) to `POST /api/auth/google`, verifies `email_verified === true` and `@gmail.com` against `GOOGLE_CLIENT_ID`, creates/logs in the user (`isVerified: true`, `authProvider: 'google'`, no password required, skipping email confirmation), returns a 1-day JWT + `{ name, user }`, and navigates to `/selection`.
  - Google-only users attempting password login receive HTTP `403`: `"This account uses Google sign-in. Please click Continue with Google."`.
- **Login Alert Emails:** Every successful login fires an asynchronous, non-blocking `"New login to your HireReady account"` security email via `server/utils/mailer.js`.

### 4.2 Navigation & Selection Dashboard (`/selection`)
- **Top Navigation (`Navbar.jsx`):** Brand wordmark, `Dashboard`, `Analytics`, interactive `Profile` and `Settings` modals (showing verified Gmail, drive status, active drive reset, `en-IN` locale note), and `Logout` pill.
- **Dashboard (`SelectionPage.jsx`):** Personalized `Welcome back, <Name>.`, completion percentage pill, `ProgressStepper` (`01 Aptitude` – `04 Result`), `Start Full Drive` and `View Results` actions, and three editorial sections:
  1. **01 APTITUDE** — Quantitative Aptitude, Logical Reasoning and Verbal Ability (`15 mins`, Timed MCQs)
  2. **02 TECHNICAL** — DBMS, Operating Systems, DSA and OOP (`15 mins`, MCQs & Short Answer)
  3. **03 HR INTERVIEW** — Tell Me About Yourself, written responses and voice-based interview (`Self-paced`, Written & Voice)
- **Round Order Guard:** Opening Technical or HR before completing earlier rounds prompts a confirmation modal recommending sequential completion.

### 4.3 Aptitude & Technical Workspaces (`/round/aptitude`, `/round/technical`)
- **Shared Workspace (`AssessmentWorkspace.jsx`):**
  - Countdown timer (`MM:SS`) with urgent indicator at `<= 60s` and **auto-submit** at `00:00`.
  - Linear progress indicator, Question Navigator grid (Answered, Marked for Review, Unanswered, Current), Previous/Next buttons, Mark for Review toggle, and Submit confirmation summary modal.
  - Supports MCQs and Technical short-answer inputs.
  - **Source & Difficulty Badges:** Displays topic tag, difficulty pill (`easy` / `medium` / `hard`), and a small **`AI`** badge next to difficulty on questions with `source: "ai"`.

### 4.4 AI Question Generation & Serving (`server/services/questionGenerator.js`, `server/routes/questionRoutes.js`)
- **Provider & Validation:** Uses `@google/genai` with `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.5-flash-lite`), requesting `application/json` output, stripping markdown fences, and validating 4 distinct options, exact option-matching answer, non-empty explanation, and `questionHash` uniqueness before storing with `source: "ai"`.
- **AI-First Serving & Refill:**
  - `GET /api/questions/:round` and `GET /api/questions/next-question` prioritize **unseen `source: "ai"`** questions first for `(round, topic, difficulty)` (excluding `User.seenQuestions`), falling back to seeded questions only when unseen AI questions are unavailable.
  - When unseen AI questions for a bucket drop below **`8`**, generates **10** more in the background without blocking the response, logging full errors cleanly on failure.
- **Pre-Generation & Diagnostics:**
  - `server/scripts/testAI.js`: Verifies single-batch generation (`generateQuestions("aptitude", "Quantitative", "medium", 3)`), printing raw output, validated questions, and explicit errors.
  - `server/scripts/generateBank.js`: Populates 5 questions per call across all 21 `round × topic × difficulty` buckets (`aptitude`: Quantitative, Logical, Verbal; `technical`: DBMS, OS, DSA, OOP × easy, medium, hard) with 2-second pacing, skipping errors cleanly and printing a MongoDB summary table.
  - `GET /api/questions/ai-status` (JWT-protected): Returns `apiKeyPresent` boolean, active `model`, `lastError` (`{ message, at }`), summary totals, and `ai` vs `seed` breakdown across every bucket.

### 4.5 HR Interview Record-and-Transcribe Flow (`/round/hr`)
- **Audio Capture & Metering (`HRPage.jsx`):**
  - Uses `navigator.mediaDevices.getUserMedia` + `MediaRecorder` with **Start Recording** and **Stop** controls, a **2-minute (`02:00`) maximum timer**, and automatic stop at the limit.
  - Live microphone input level bar driven by Web Audio `AnalyserNode`, plus a **5-second `"Test microphone"`** button before recording.
  - Client-side long-pause counter detects continuous silence below threshold (`level < 4%`) lasting `> 3 seconds`.
- **Client WAV Conversion & Upload (`client/src/utils/audioWav.js`):**
  - Decodes recorded chunks with `AudioContext.decodeAudioData`, resamples/mixes down to **16 kHz mono 16-bit PCM WAV** (`audio/wav`) via `OfflineAudioContext` (with linear resampling fallback), and checks peak amplitude (`> 0.005`) and meter peak (`>= 3%`) to detect silent recordings before upload.
  - Uploads multipart `FormData` (`audio` field) with JWT to `POST /api/speech/transcribe` while displaying `"Transcribing..."` with a spinner.
- **Backend Transcription (`server/routes/speechRoutes.js`, `server/services/speechTranscriber.js`):**
  - Protected by `protect` JWT middleware, uses `multer.memoryStorage()` with a **10 MB** limit accepting only `audio/wav` (`audio/wave`, `audio/x-wav`), rate-limited to **10 requests/minute per user**, and calls Gemini with: `"Transcribe this audio exactly, word for word, in English. Keep filler words such as um, uh and like. Return only the transcript text."`
- **Editable Transcript, Retry & Error UX:**
  - Places returned transcript into the editable textarea (targeting `100–200` words with 4-pillar keyword detection cards), computes duration, word count, WPM, filler word count/list (`um`, `uh`, `like`, `basically`, `actually`, `you know`, `so`), and client pause count as `speechStats`, and submits to `POST /api/drive/submit/hr`.
  - Surfaces specific messages for blocked mic (`"Click the lock icon in the address bar and allow the microphone"`), missing mic (`"No microphone found"`), inaudible audio (`"We couldn't hear you. Check your microphone and speak closer"`), and upload/server errors with an inline **Retry** button reusing the prepared WAV blob.
  - Manual typing without recording remains fully supported.

### 4.6 Final Results, PDF Export & Progress Analytics (`/result`, `/progress`)
- **Final Result (`ResultPage.jsx`):** Circular Selection Probability SVG gauge, Verdict badge (`Highly Likely`, `Moderate`, `Needs Improvement`), Recharts Round-Wise bar chart, Topic-Wise breakdown bars, HR Delivery Analysis & Content Rubric feedback, Strengths & Improvement Areas, `Retake Drive`, and `Return to Dashboard`.
- **PDF Export (`PrintableReport.jsx`):** Renders a hidden A4 template using explicit hex/rgb inline colors (for `html2canvas` compatibility) and exports multi-page A4 PDFs via `html2canvas` + `jsPDF`.
- **My Progress (`ProgressPage.jsx`):** Displays Total Attempts, Best Score, Average Score, Improvement delta, Recharts `Selection Probability Trend` & `Round Scores Comparison` line charts, and a Past Attempts table with `View Result` drill-down.

### 4.7 Floating Chat Assistant (`ChatWidget.jsx`, `ChatContext.jsx`, `server/routes/chatRoutes.js`)
- **Post-Login UI:** Fixed bottom-right round blue/indigo launcher button + responsive `360px` (`full-width` mobile) animated panel mounted only inside `AuthenticatedLayout` (hidden on `/login` and `/verify-email`).
- **UX & Persistence:** `"HireReady Assistant"` header, `Clear` and Close controls, 4 empty-state quick-suggestion chips, typing indicator, formatted replies (line breaks, bullets, `**bold**`), 500-char limit, and cross-page conversation persistence via `ChatContext`.
- **Context-Aware Guardrails & Backend:** Sends last 8 messages (`history`), current `page` (`selection`, `aptitude`, `technical`, `hr`, `result`, `progress`), and `roundInProgress` to JWT-protected `POST /api/chat`.
  - Rate-limited to **15 messages/minute per user**, max 500 chars.
  - Enforces a live-round guard when `roundInProgress` is true so test answers are withheld until submission while allowing general concept explanations.
  - Powered by `@google/genai` with placement/scoring system instructions; silently falls back to keyword matching against 16 built-in FAQs in `server/data/faq.js` (or `"I'm having trouble right now. Please try again in a moment."`), and logs chats in MongoDB `Chat` collection.

---

## 5. Scoring Formulas & Rubrics (`server/utils/scoring.js`)

### 5.1 Aptitude & Technical (0–100%)
$$\text{Score} = \text{round}\left(\frac{\text{Correct}}{\text{Total Questions}} \times 100\right)$$
Also computes per-topic `{ correct, total, percentage }`.

### 5.2 HR Content Rubric (10 Points)
| Criterion | Max Points | Evaluation Rule |
| :--- | :---: | :--- |
| **Structure** | 3 | 1 pt each for education, core skills, and projects/experience keywords |
| **Length** | 2 | `2` for 100–200 words; `1` for 70–99 or 201–240 words; `0` otherwise |
| **Keywords** | 2 | `2` for 3+ tech/impact keywords; `1` for 1–2; `0` for 0 |
| **Clarity** | 2 | `2` for 3+ sentences, avg 6–30 words/sentence, first-person tone; `1` for 2+ sentences & 25+ words |
| **Closing** | 1 | `1` for goal / target-role closing statement |

### 5.3 HR Vocal Delivery Rubric (10 Points, Voice Sessions Only)
| Metric | Max Points | Brackets |
| :--- | :---: | :--- |
| **Pace (WPM)** | 4 | `4` at 110–150 WPM; `3` at 95–109 or 151–170; `2` at 75–94 or 171–195; `1` if > 0 |
| **Fillers** | 3 | Fillers per 100 spoken words: `3` at `<= 1` (or 0); `2` at `<= 3`; `1` at `<= 6`; `0` at `> 6` |
| **Long Pauses (>3s)** | 3 | `3` for 0 pauses; `2` for 1 pause; `1` for 2–3 pauses; `0` for `>= 4` pauses |

### 5.4 Combined HR Score & Selection Probability
- **HR Combined Score (out of 10):**
  - Voice used: `0.70 * contentScore + 0.30 * deliveryScore` (rounded to 1 decimal place).
  - Typed only: `contentScore`.
- **Selection Probability:**
  $$\text{Probability} = \text{round}\left(\text{Aptitude\%} \times 0.30 + \text{Technical\%} \times 0.40 + \text{HR\%} \times 0.30\right)$$
- **Verdict Thresholds:**
  - `>= 75%`: **Highly Likely**
  - `50% – 74%`: **Moderate**
  - `< 50%`: **Needs Improvement**

---

## 6. MongoDB Data Models (`server/models/`)

- **`User` (`User.js`):** `name`, `email` (unique, lowercase), `password` (required when `authProvider !== 'google'`), `authProvider` (`'local' | 'google'`), `isVerified` (Boolean), `verifyTokenHash`, `verifyTokenExpires`, `lastVerificationSentAt`, `seenQuestions` (`[ObjectId]`), `timestamps`.
- **`Question` (`Question.js`):** `round` (`'aptitude' | 'technical'`), `topic`, `difficulty` (`'easy' | 'medium' | 'hard'`), `question`, `options` (exact length 4), `answer`, `explanation`, `source` (`'seed' | 'ai'`), `questionHash` (unique sparse SHA-256 index), `timestamps`.
- **`Drive` (`Drive.js`):** `userId`, `aptitude` (`score`, `topicScores`), `technical` (`score`, `topicScores`), `hr` (`text`, `score`, `contentScore`, `feedback[]`, `speech`), `probability`, `verdict`, `weakAreas[]`, `createdAt`.
- **`Chat` (`Chat.js`):** `userId` (indexed), `message` (max 500), `reply`, `page`, `roundInProgress`, `source` (`'ai' | 'fallback' | 'guard'`), `createdAt`.

---

## 7. Backend REST API & CLI Scripts

### 7.1 REST API (`http://localhost:5000/api`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Server health check (`{ status: 'ok', service: 'HireReady API' }`) |
| `POST /api/auth/register` | Public | Registers `@gmail.com` user, saves SHA-256 verify hash, sends confirmation link |
| `POST /api/auth/verify-email` | Public | Activates account (`isVerified: true`), sends Welcome email |
| `POST /api/auth/resend-verification` | Public | Re-issues confirmation email (60s cooldown per email) |
| `POST /api/auth/login` | Public | Validates local credentials & verification status, returns 1-day JWT + sends login alert |
| `GET /api/auth/google-config` | Public | Returns configured `GOOGLE_CLIENT_ID` (public client ID only) |
| `POST /api/auth/google` | Public | Verifies Google ID token (`@gmail.com` + `email_verified`), logs in or creates Google user, returns 1-day JWT |
| `GET /api/questions/ai-status` | JWT | Returns `apiKeyPresent`, `model`, `lastError`, and AI vs seed counts per bucket |
| `GET /api/questions/next-question` | JWT | Serves 1 unseen AI question first (seed fallback) and triggers `< 8` background refill |
| `GET /api/questions/:round` | JWT | Serves up to 30 questions (unseen AI first, then seed) without answers/explanations |
| `POST /api/speech/transcribe` | JWT | Accepts multipart `audio/wav` (`<= 10 MB`, 10 req/min/user), transcribes via Gemini (`{ transcript }`) |
| `POST /api/drive/submit/:round` | JWT | Evaluates `aptitude`, `technical`, or `hr` (with `speechStats`), saves `Drive` |
| `POST /api/drive/transcribe` | JWT | Legacy base64 Gemini transcription endpoint |
| `GET /api/drive/result/:driveId` | JWT | Computes and returns full final report + `weakAreas` |
| `GET /api/drive/history` | JWT | Returns user's past `Drive` records sorted newest first |
| `POST /api/chat` | JWT | AI placement assistant (500 chars, 15 req/min/user, FAQ fallback, MongoDB chat log) |

### 7.2 Utility & Maintenance Scripts (`server/`)
- `node seed.js` — Seeds the base question bank (60+ seeded questions).
- `node verifyExistingUsers.js` — One-time migration marking existing users `isVerified: true`.
- `node scripts/testAI.js` — Runs a 3-question Gemini smoke test printing raw model output, validated items, and errors.
- `node scripts/generateBank.js` — Pre-populates MongoDB with AI questions (`source: "ai"`) across all 21 round/topic/difficulty buckets.

### 7.3 Environment Variables
- **`server/.env.example`:** `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `EMAIL_USER`, `EMAIL_PASS`, `GEMINI_API_KEY`, `GEMINI_MODEL` (`gemini-3.5-flash-lite`), `GOOGLE_CLIENT_ID`.
- **`client/.env.example`:** `VITE_USE_MOCK`, `VITE_GOOGLE_CLIENT_ID`.
