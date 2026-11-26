# Heritage of Bangladesh — Unified Digital Heritage, Tourism & Local Commerce Platform

**Course:** CSE346.6 — ISD LAB | **Group:** NAYSHE | **Author:** Md. Nayem Sheikh (ID: 2024100000146)

## Project Structure

- `frontend/` — React.js + Vite application (Part 01 UI + Part 02 API client connection)
- `backend/` — Node.js + Express.js REST API server (Part 02 initialization)
- `docs/` — Project documentation and `PROJECT_STATE.md`

## Running the Project

### 1. Start Backend (`http://localhost:5000`)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Verify health endpoint: `GET http://localhost:5000/api/v1/health`

### 2. Run Backend Tests
```bash
cd backend
npm test
```

### 3. Start Frontend (`http://localhost:5173`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
