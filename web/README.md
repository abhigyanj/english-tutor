# Frontend (React + Tailwind)

This folder contains the new frontend for the tutor platform.

## Stack
- React 19
- Vite
- Tailwind CSS (via `@tailwindcss/vite`)
- React Router

## Development
1. Start Flask backend from project root:
	- `python app.py`
2. Start frontend dev server:
	- `cd web`
	- `npm run dev`

Vite proxies `/api/*` requests to `http://127.0.0.1:5000`.

## Current status
- Route skeleton created for all existing pages.
- Tailwind styling is active.
- Tutors page reads from backend API (`/api/tutors`).

## Next implementation targets
1. Build `POST` APIs for create tutor, redeem, complete, and checkout flows.
2. Replace each placeholder route with production forms/UI.
3. Add frontend form validation and API error handling.
4. Add tests and production build integration with Flask.
