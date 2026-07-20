# AI PDF Chat — Frontend

This folder contains a standalone Vite + React frontend for the AI PDF Chat project. It's intentionally separate from the backend so it can be developed and deployed independently.

What it does
- Provides a modern, responsive UI to upload PDFs and start a conversation.
- Uploads PDFs to the backend (POST /upload) — backend extracts, indexes, and exposes chat endpoints.
- Contains clear CTAs and feature blocks to guide users.

Quick start (development)
1. cd frontend
2. npm install
3. npm run dev

Build for production
1. npm run build
2. Publish the generated `dist/` with your static host (Netlify, Vercel, S3, etc.)

Notes
- The upload endpoint used by the sample App is `/upload`. Adjust if your backend uses a different route (e.g., `/api/upload`).
- For local end-to-end testing run the backend on the same origin or configure a proxy in Vite if the backend runs on a different port.

Deploy suggestions
- Vercel or Netlify work great: connect the repo, set build command `npm run build` and publish directory `dist`.
- If the backend is separate, set env vars and CORS accordingly.

Enjoy — this frontend is intentionally minimal and focused on good UX. Customize the styles and copy to match your brand.