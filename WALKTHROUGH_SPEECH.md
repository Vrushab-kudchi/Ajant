# Walkthrough Speech — Ajaia Docs

Keep this open while recording your 3–5 minute video.

## 1. Quick Demo Flow (on screen)
1. **Sign in** as **Vrushab Kudchi** (`kudchivrushab@gmail.com` / `password123`).
2. **Dashboard:** Show **All / Owned by me / Shared with me** tabs, search, and role badges.
3. **Editor:** Open *Product Spec & Walkthrough Notes* → format text (H1/H2, Bold, Italic, Underline, lists), rename inline, show **Saved**, and refresh to prove persistence.
4. **File import:** Click **Import file** → mention `.txt`, `.md`, `.docx` (max 5 MB) → upload one into a new editable doc.
5. **Sharing:** Open **Share** → show Alice (`Editor`) & Carol (`Viewer`). Switch to **Carol** from the top-right menu to show read-only mode (no toolbar, locked banner).
6. **Export:** Show **Export → Markdown (`.md`) / Print-to-PDF**.

## 2. 1-Minute Speech (AI Workflow + Architecture + Decisions)

> "I used AI as a fast pair programmer — not to outsource decisions. I started in **plan mode**, pasted the requirements and timebox, and reviewed the plan before writing any code.
>
> From there, I made the key calls:
> - I approved **Next.js App Router** for one deployable repo, and **TipTap** with **sanitized HTML** so `.txt`, `.md`, and `.docx` imports map cleanly into the editor.
> - Because I'm on Node 26 and deploying to Vercel, I chose **Drizzle + libSQL/Turso** over native SQLite or Docker Postgres — zero setup locally, persistent in production.
> - I kept **auth and role checks (`Owner`, `Editor`, `Viewer`) on the server**, sanitized every write and import against XSS, and added a **single-flight auto-save queue** so slow requests don't overwrite newer edits.
> - I deliberately **skipped CRDTs and comments** to keep this slice reliable inside the timebox.
>
> After scaffolding, I ran `typecheck`, `lint`, **Vitest**, a production build, and live API smoke tests — then added my own seeded account (**Vrushab Kudchi**) and clicked through the whole flow myself."

## 3. Deploy Checklist (GitHub → Vercel + Turso)
1. Push repo to GitHub (`https://github.com/new` → share URL).
2. Create a free DB at [turso.tech](https://turso.tech) → copy `DATABASE_URL` & `DATABASE_AUTH_TOKEN`.
3. Seed Turso once:
   ```bash
   DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npm run setup
   ```
4. Import repo in Vercel → add env vars: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SESSION_SECRET`.
5. Update live URL in `README.md` & `SUBMISSION.md`, and video link in `WALKTHROUGH_URL.txt`.
