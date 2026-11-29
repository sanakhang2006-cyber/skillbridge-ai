<h1 align="center">SkillBridge AI</h1>
<p align="center"><b>Know your skill gap. Get your roadmap.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Gemini-API-4285F4?logo=google&logoColor=white" />
  <img src="https://img.shields.io/badge/Built%20with-Google%20Antigravity-6B46C1" />
</p>

## Problem
Students learn many technologies but often don't know which skills a job really needs, which ones they are missing, or what to learn next.

## Solution
SkillBridge AI compares a student's skills with a real job or internship description. Gemini extracts the required skills, shows what the student already has and what is missing, and builds a personalized learning roadmap.

## Screenshots
| Home | Results |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Results](docs/screenshots/results.png) |

## Features
- 🧑‍💻 Enter your skills and paste a job description
- 📊 Skill match score from the job's required skills
- ✅ Matched and ❌ missing skills with priority colors (high, medium, low)
- 🗺️ Learning roadmap with a small project for each step
- ⚡ Try a sample job, copy report, download report and clear buttons
- ⏳ Loading state and clear error messages

## How it works
Student skills + job description → Gemini analysis → match score, matched and missing skills, roadmap

## Tech stack
| Part | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| AI | Gemini API (called only from the backend) |
| Tools | Google Antigravity, Git, GitHub |

## Project structure
```
skillbridge-ai/
├── client/   React + Vite frontend
├── server/   Express backend and Gemini service
├── docs/     screenshots
└── .env.example
```

## How to run
1. Create a `.env` file (see `.env.example`):
```
GEMINI_API_KEY=your_key_here
```
2. Backend:
```
cd server
npm install
npm start
```
3. Frontend (second terminal):
```
cd client
npm install
npm run dev
```
4. Open http://localhost:5173

## Security
The Gemini API key lives only in `.env`, which is excluded by `.gitignore`. It is used on the backend and never reaches the browser.

## Built with Google Antigravity
The agent wrote an implementation plan first, then built the backend and frontend in small steps, tested the app in its browser, and committed to GitHub after each feature.

## Future work
- Resume upload
- Course and resource links for each missing skill
- Saved progress for each student