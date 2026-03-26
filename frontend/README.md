# CPSC 471 Project

**Project ID:** 14112

This repository is a monorepo containing both the frontend and backend for the CPSC 471 project.

## Repository Overview

- **Created on:** January 27, 2026
- **Project structure:** Monorepo
- **Main application folders:**
	- `frontend/` — React + Vite client
	- `backend/` — Spring Boot + Maven API

## Directory Structure

```text
cpsc-471-project/
├── backend/
├── frontend/
├── .gitattributes
├── .gitignore
└── README.md
```

## Frontend Stack

- React
- Vite
- TypeScript

## Backend Stack

- Java
- Spring Boot
- Maven
- JDBC
- PostgreSQL
- Spring Web

## Getting Started

### 1) Run Backend

From the repository root:

```bash
cd backend
mvn spring-boot:run
```

Backend is expected on `http://localhost:8080` unless changed in backend config.

### 2) Run Frontend

From the repository root:

```bash
cd frontend/verichain-client
npm install
npm run dev
```

Frontend is expected on `http://localhost:5173`.

## Frontend Environment

Create `frontend/verichain-client/.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
```

Use in code:

```js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
```

## Development Notes

- Start backend before testing frontend API calls.
- Enable CORS in backend for the Vite dev origin (`http://localhost:5173`).
- Keep API endpoints centralized to avoid hard-coded URLs.

## Current Repository Snapshot

- `backend/` — backend directory structure reformatted recently
- `frontend/` — Vite frontend directory scaffolded recently
- `.gitattributes` — added with Spring Initializr setup
- `.gitignore` — added with Spring Initializr setup
- Root `README.md` — initial commit

## Team Checklist

- [ ] Clone repository
- [ ] Start backend (`backend`)
- [ ] Start frontend (`frontend/verichain-client`)
- [ ] Verify frontend can reach backend APIs
