# Product Requirements Document (PRD): HireReady

> **Tagline:** *"Practice the full placement drive before the real one"*  
> **Version:** 1.0 (Reflects current `client/` + `server/` implementation)  
> **Date:** December 3, 2026

---

## 1. Executive Summary & Product Vision

**HireReady** is a full-stack placement drive simulator built to help college students and job seekers practice the complete three-stage campus hiring process—**Aptitude**, **Technical**, and **HR ("Tell me about yourself")**—in one unified, timed workflow before appearing for real company drives.

### Problem Statement
Students preparing for campus placements typically practice fragmented question banks across separate websites without experiencing:
- End-to-end multi-round progression under time pressure.
- Combined evaluation across quantitative/logical aptitude, core CS fundamentals, and spoken HR communication.
- Objective feedback on *how* they speak (pace, filler words, long pauses) alongside *what* they say.

### Product Goals
1. **Realistic Simulation:** Mirror a three-round placement drive with strict countdown timers, auto-submission, and ordered round progression.
2. **Actionable Readiness Score:** Compute a unified **Selection Probability (%)** and verdict badge (**Highly Likely**, **Moderate**, **Needs Improvement**) paired with topic-level and delivery-level improvement suggestions.
3. **Voice-Enabled HR Practice:** Support live browser speech-to-text (`en-IN`) and vocal delivery scoring so candidates can rehearse spoken self-introductions or type responses seamlessly.

---

## 2. System Architecture & Tech Stack

HireReady is organized as a two-folder project (`client/` and `server/`).

```mermaid
flowchart LR
  User["Candidate Browser (React + Web Speech API)"]
  Client["client/ (Vite + React Router + Tailwind + Recharts)"]
  API["Axios Client (http://localhost:5000/api)"]
  Server["server/ (Node.js + Express + JWT Middleware)"]
  DB["MongoDB Atlas (Users, Questions, Drives)"]

  User <--> Client
  Client --> API
  API <--> Server
  Server <--> DB
```

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend (`client/`)** | React 19, Vite 8, React Router, Tailwind CSS v4 | Responsive SPA with blue/indigo design system & smooth transitions |
| **Charts & Icons** | Recharts, Lucide React | Round-by-round bar chart, SVG circular gauge, UI iconography |
| **HTTP Client** | Axios (`client/src/services/api.js`) | Centralized API layer with JWT `Authorization` interceptor & mock mode toggle |
| **Voice Input** | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) | Continuous `en-IN` live transcription & pause/filler/WPM analytics |
| **Backend (`server/`)** | Node.js, Express 5, Mongoose 8, `cors`, `dotenv` | REST API, server-side round evaluation, and persistence |
| **Auth & Security** | `jsonwebtoken`, `bcryptjs` | Gmail-restricted registration/login, bcrypt hashing, 1-day JWT protection |
| **Database** | MongoDB Atlas | Stores `User`, `Question` (60 seeded), and `Drive` evaluation records |

---

## 3. End-to-End User Flow

```mermaid
flowchart TD
  Start([Visit App]) --> TokenCheck{"JWT in localStorage?"}
  TokenCheck -- No --> Auth["Login / Register Page (/login)"]
  Auth -- "Sign In / Sign Up" --> Selection["Selection Page (/selection)"]
  TokenCheck -- Yes --> Selection

  Selection -- "Start Full Drive (Recommended)" --> Apt["Round 1: Aptitude (/round/aptitude)"]
  Selection -- "Open Round 2/3 early" --> Warn["Gentle Warning Modal"]
  Warn -- "Start Round 1 Instead" --> Apt
  Warn -- "Open Anyway" --> Tech["Round 2: Technical (/round/technical)"]

  Apt -- "Submit / Auto-submit" --> Tech
  Tech -- "Submit / Auto-submit" --> HR["Round 3: HR Interview (/round/hr)"]
  HR -- "Speak (Web Speech API) or Type + Submit" --> Result["Final Result Page (/result)"]

  Result -- "Retake Drive" --> Apt
  Result -- "Go to Selection Page" --> Selection
```

---

## 4. Functional Requirements

### 4.1 Authentication & Route Protection
- **Scope:** Public `/login` route (`LoginRegisterPage.jsx`); all other routes (`/selection`, `/round/aptitude`, `/round/technical`, `/round/hr`, `/result`) are wrapped in `ProtectedRoute.jsx` requiring a JWT in `localStorage` (`hireready_token`).
- **Gmail Restriction:**
  - Email must match `/^[a-zA-Z0-9._%+-]+@gmail\.com$/`.
  - Invalid addresses display `"Only a valid @gmail.com ID is allowed"`.
- **Password Policy & Live Checklist:**
  - 5 live rules: **8+ characters**, **uppercase**, **lowercase**, **number**, **special character**.
  - Each rule highlights green when met; submit button remains disabled until email and all password rules are satisfied (plus name in Register mode).
- **Mode Toggle & Error Handling:**
  - `"Not registered? Sign up"` toggles between Login (`email`, `password`) and Register (`name`, `email`, `password`).
  - Surface server/mock errors both inline and via error toast (`"This Gmail ID is not registered"`, `"Incorrect password"`, `"This Gmail ID is already registered"`).
- **Explicit Exclusions:** No OTP, email verification, password reset, or third-party OAuth sign-in.

### 4.2 Drive Selection Page (`/selection`)
- **Personalized Greeting:** Greets the signed-in user by name (`Welcome, <Name>!`) and displays completion count (`X/3 Rounds Completed`).
- **Recommended Order Banner:** Displays `"Recommended: start from Round 1 and go in order."`
- **Primary CTA:** `"Start Full Drive (Recommended)"` enables sequential full-drive flow starting at Aptitude.
- **3 Ordered Round Cards:**
  1. **Aptitude Round** — Quantitative, Logical & Verbal (`15 mins`)
  2. **Technical Round** — DBMS, OS, DSA & OOP (`15 mins`)
  3. **HR Round** — `"Tell me about yourself"` (`Self-paced`)
- **Completed Ticks & Out-of-Order Warning:**
  - Completed cards show a green completed badge with score (`Completed (XX%)`).
  - Clicking Round 2 or Round 3 before finishing Round 1 triggers a modal: `"We recommend finishing Round 1 first"`, allowing the user to jump to Round 1 or proceed anyway.

### 4.3 Round 1: Aptitude Assessment (`/round/aptitude`)
- **Timed MCQ Workspace (`AssessmentWorkspace.jsx`):**
  - Countdown timer (`MM:SS`) with amber warning at `<= 3 min` and pulsing red alert at `<= 1 min`.
  - **Auto-submit** triggers automatically when the countdown reaches `00:00`.
  - **Question Navigator Grid:** Visualizes Current, Answered (green), Marked for Review (amber badge), and Unanswered states.
  - **Controls:** Previous, Next, Mark for Review toggle, and Submit with confirmation summary modal.
- **Content Coverage:** Quantitative, Logical, and Verbal categories (12 questions in frontend mock; 30 seeded questions in backend).

### 4.4 Round 2: Technical Assessment (`/round/technical`)
- **Shared Layout:** Reuses `AssessmentWorkspace.jsx` (countdown timer, auto-submit, question navigator, Mark for Review, Next/Previous).
- **Topic Tags:** Displays `DBMS`, `OS`, `DSA`, and `OOP` topic badges.
- **Question Types:** Supports MCQs plus short-answer textarea inputs (`tech-9`, `tech-10` in frontend mock; 30 seeded MCQs in backend).

### 4.5 Round 3: HR Interview (`/round/hr`) & Voice Input
- **Prompt:** `"Tell me about yourself"` with a large editable textarea and a live word counter targeting **100–200 words** (color-coded progress bar and status badge).
- **4-Pillar Side Tips:** Live keyword detection cards for **Education**, **Core Skills**, **Key Projects / Experience**, and **Career Goal**.
- **Voice Input (Web Speech API):**
  - **Speak / Stop** button panel adjacent to the textarea using `SpeechRecognition || webkitSpeechRecognition` (`lang: 'en-IN'`, `continuous: true`, `interimResults: true`).
  - While recording: displays a pulsing red indicator, live `MM:SS` timer, and streams interim + final transcript directly into the textarea (editable once stopped).
  - **Fallbacks & Errors:** If unsupported by the browser, hides the mic button and shows `"Voice input works best in Google Chrome"`. Displays clear alerts if mic permission is denied (`not-allowed`) or no mic is found (`audio-capture`).
- **Post-Recording Speech Analytics Cards:** Shown immediately upon clicking **Stop**:
  - **Duration** (`MM:SS`)
  - **Words Spoken**
  - **Pace (WPM)** (highlights `110–150 WPM` ideal target)
  - **Filler Words** (count + list of detected fillers from `um`, `uh`, `like`, `basically`, `actually`, `you know`, `so`)
  - **Long Pauses (>3s)** (gaps > 3,000 ms between speech events)

### 4.6 Final Result & Delivery Analysis (`/result`)
- **Circular Gauge:** Animated SVG progress ring displaying `"Selection Probability: XX%"` and a verdict badge (`Highly Likely`, `Moderate`, `Needs Improvement`).
- **Round-by-Round Bar Chart:** Recharts `BarChart` comparing Aptitude, Technical, and HR scores (`0–100%`).
- **Delivery Analysis Card (HR Section):**
  - **Voice Used:** Displays Duration, Pace (WPM + `/4` score), Filler Words (count + list + `/3` score), Long Pauses (`>3s` + `/3` score), overall **Delivery Score (`X/10`)**, Content vs. Delivery weighting (`70% Content + 30% Delivery`), and one improvement tip for each weak metric.
  - **Typed Only:** Displays `"Delivery not measured"` and explains HR scoring was content-only.
- **Strengths & Areas to Improve:** Actionable lists with a specific suggestion per item.
- **Actions:** `"Retake Drive"` (resets drive state and starts Round 1) and `"Go to Selection Page"`.

---

## 5. Scoring Formulas & Rubrics

### 5.1 Aptitude & Technical Rounds (0–100)
- Calculated server-side (`server/utils/scoring.js`) by comparing submitted answers against stored `Question.answer` values (supports option string or 0-based index):
  $$\text{Score} = \text{round}\left(\frac{\text{Correct}}{\text{Total Questions}} \times 100\right)$$
- Generates `topicScores` (`{ correct, total, percentage }`) per topic.

### 5.2 HR Content Rubric (10 Points)
| Criterion | Max Points | Evaluation Logic |
| :--- | :---: | :--- |
| **Structure** | 3 | 1 pt each for mentioning education, core skills, and projects/experience |
| **Length** | 2 | `2` for 100–200 words; `1` for 70–99 or 201–240 words; `0` otherwise |
| **Keywords** | 2 | `2` for 3+ technical/impact keywords; `1` for 1–2; `0` for none |
| **Clarity** | 2 | `2` for 3+ sentences, avg 6–30 words/sentence, first-person tone; `1` for basic multi-sentence |
| **Closing** | 1 | `1` for forward-looking career goal / role alignment statement |

### 5.3 HR Delivery Rubric (10 Points, Voice Sessions Only)
| Metric | Max Points | Scoring Brackets |
| :--- | :---: | :--- |
| **Pace (WPM)** | 4 | `4` at 110–150 WPM; `3` at 95–109 or 151–170; `2` at 75–94 or 171–195; `1` outside (>0 WPM) |
| **Fillers** | 3 | Based on fillers per 100 spoken words: `3` at $\le 1$ (or 0 fillers); `2` at $\le 3$; `1` at $\le 6$; `0` at $> 6$ |
| **Long Pauses (>3s)** | 3 | `3` for 0 pauses; `2` for 1 pause; `1` for 2–3 pauses; `0` for $\ge 4$ pauses |

### 5.4 Combined HR Score & Final Selection Probability
- **HR Combined Score (out of 10):**
  - Voice used: $\text{HR Score} = 0.70 \times \text{Content Score} + 0.30 \times \text{Delivery Score}$ (rounded to 1 decimal).
  - Typed only: $\text{HR Score} = \text{Content Score}$.
- **Selection Probability (Backend `server/utils/scoring.js`):**
  $$\text{Probability} = \text{round}\left(\text{Aptitude\%} \times 0.30 + \text{Technical\%} \times 0.40 + \text{HR\%} \times 0.30\right)$$
- **Verdict Thresholds:**
  - `75–100%`: **Highly Likely**
  - `50–74%`: **Moderate**
  - `< 50%`: **Needs Improvement**

---

## 6. MongoDB Data Models (`server/models/`)

- **`User`**: `name` (String), `email` (String, unique, lowercase), `password` (String, bcrypt hash), `timestamps`.
- **`Question`**: `round` (`'aptitude' | 'technical'`), `topic` (String), `question` (String), `options` (`[String]`), `answer` (String), `explanation` (String).
- **`Drive`**:
  - `userId` (`ObjectId` -> `User`)
  - `aptitude`: `{ score: Number, topicScores: Mixed }`
  - `technical`: `{ score: Number, topicScores: Mixed }`
  - `hr`: `{ text: String, score: Number, contentScore: Number, feedback: [{ criterion, score, maxScore, comment }], speech: { durationSec, wpm, fillerCount, fillerWords[], pauseCount, usedVoice, deliveryScore, breakdown: { pace, fillers, pauses }, tips[] } }`
  - `probability` (Number), `verdict` (String), `weakAreas` (`[{ area, score, suggestion }]`), `createdAt` (Date).

---

## 7. Backend REST API Specification (`http://localhost:5000/api`)

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Health check (`{ status: 'ok', service: 'HireReady API' }`) |
| `POST /api/auth/register` | Public | Registers Gmail user, hashes password, returns 1-day JWT + user name |
| `POST /api/auth/login` | Public | Authenticates Gmail user, returns 1-day JWT + user name |
| `GET /api/questions/:round` | JWT | Returns `aptitude` or `technical` questions **without** `answer` or `explanation` |
| `POST /api/drive/submit/:round` | JWT | Scores `aptitude`, `technical`, or `hr` (with `speechStats`), updates/creates `Drive` |
| `GET /api/drive/result/:driveId` | JWT | Computes/returns `probability`, `verdict`, `weakAreas`, and round details (incl. `hr.speech`) |
| `GET /api/drive/history` | JWT | Returns user's past `Drive` documents sorted newest first |

**Seed Script (`server/seed.js`):** Seeds **60 questions** (30 Aptitude: 10 Quantitative, 10 Logical, 10 Verbal; 30 Technical: 8 DBMS, 8 OS, 7 DSA, 7 OOP).

---

## 8. Known Alignment Items & Next Steps

> [!IMPORTANT]
> The frontend and backend are both functional independently, with three minor integration items to align before switching `VITE_USE_MOCK=false` in production:

1. **Frontend API Route Paths (`client/src/services/api.js`):**
   - `submitHRRound` already targets `/drive/submit/hr`, whereas `fetchAptitudeQuestions`, `submitAptitudeRound`, `fetchTechnicalQuestions`, `submitTechnicalRound`, and `fetchFinalResult` still point to `/rounds/*` and `/results/evaluate` in their `!USE_MOCK_API` branches instead of `/questions/:round`, `/drive/submit/:round`, and `/drive/result/:driveId`.
2. **Probability Weight Parity:**
   - The backend uses `0.30 Aptitude / 0.40 Technical / 0.30 HR`, while the frontend mock `fetchFinalResult` uses `0.35 / 0.40 / 0.25`. Aligning the mock fallback to `0.30 / 0.40 / 0.30` will make mock and live results identical.
3. **Technical Short-Answer Support & Drive History UI:**
   - `client/src/data/mockData.js` includes 2 short-answer Technical questions (`tech-9`, `tech-10`), while `server/seed.js` currently seeds 30 Technical MCQs.
   - `GET /api/drive/history` is live on the backend and ready for a Past Drives view on the Selection page.
