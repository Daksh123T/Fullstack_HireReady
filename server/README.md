# HireReady Backend (`server/`)

Simple Express + MongoDB Atlas backend for the **HireReady** placement drive simulator.

## Tech Stack
- Node.js & Express
- Mongoose (MongoDB Atlas)
- JSON Web Tokens (`jsonwebtoken`)
- `bcryptjs`
- `cors` & `dotenv`

## Setup & Run Steps

1. **Install dependencies**
   ```bash
   cd server
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your MongoDB Atlas URI and JWT secret:
   ```bash
   cp .env.example .env
   ```
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/hireready?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_jwt_key
   ```

3. **Seed questions (30 Aptitude + 30 Technical)**
   ```bash
   npm run seed
   ```
   *(Clears existing questions and inserts 60 questions across Quantitative, Logical, Verbal, DBMS, OS, DSA, and OOP.)*

4. **Start the server**
   ```bash
   # Production
   npm start

   # Development (auto-reload)
   npm run dev
   ```
   On successful connection, the console logs `MongoDB Atlas connected` and listens on `http://localhost:5000`.

---

## API Endpoints

### Auth (Public)
- `POST /api/auth/register` — `{ name, email, password }`
  - Enforces valid `@gmail.com` email and strong password (8+ chars, uppercase, lowercase, number, special char).
  - Returns `{ token, name, user }` (JWT valid for 1 day).
- `POST /api/auth/login` — `{ email, password }`
  - Validates Gmail format, checks registration and password, returns `{ token, name, user }`.

### Protected Routes (Require `Authorization: Bearer <token>`)
- `GET /api/questions/:round` (`aptitude` or `technical`)
  - Returns questions without `answer` or `explanation`.
- `POST /api/drive/submit/:round` (`aptitude`, `technical`, or `hr`)
  - Body for Aptitude/Technical: `{ driveId?, answers }` (`answers` as `{ [questionId]: selectedOptionOrIndex }` or `[{ questionId, answer }]`). Scores out of 100 with `topicScores`.
  - Body for HR: `{ driveId?, text }`. Scores out of 10 (`structure`: 3, `length`: 2, `keywords`: 2, `clarity`: 2, `closing`: 1) with per-criterion feedback.
  - Returns `{ driveId, round, result }`.
- `GET /api/drive/result/:driveId`
  - Computes `probability = Aptitude% * 0.30 + Technical% * 0.40 + HR% * 0.30`, `verdict` (`Highly Likely` 75+, `Moderate` 50–74, `Needs Improvement` <50), and `weakAreas` with suggestions.
- `GET /api/drive/history`
  - Returns all past drives for the authenticated user, newest first.
