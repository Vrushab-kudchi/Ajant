# AI-Native Workflow Note

> *Edit this note with your personal reflections before submitting so it accurately reflects every tool and decision you made during the build.*

## Tools Used

- **Antigravity (Gemini)** — architecture planning, scaffolding Next.js + Drizzle + TipTap boilerplate, generating initial API route handlers, UI components, and Vitest unit tests, and drafting documentation templates.

## Where AI Materially Speeded Up Work

1. **Cohesive vertical-slice planning:** Quickly translating the open-ended brief into a timeboxed plan covering schema, API surface, security boundaries, and deliverables.
2. **Boilerplate & UI assembly:** Accelerating creation of repetitive CRUD routes (`/api/documents/*`, `/api/documents/[id]/shares/*`), Zod schemas, and clean Tailwind UI components (dashboard, share modal, import modal, TipTap toolbar).
3. **Edge-case test coverage:** Rapidly drafting targeted Vitest suites for permission resolution, file parsing limits, XSS sanitization, session token tampering, and Markdown export.

## What I Changed, Refined, or Rejected

- **Database driver selection:** Rejected native SQLite bindings (`better-sqlite3`) after noticing Node v26 locally and Vercel's ephemeral serverless filesystem; chose **libSQL (`@libsql/client`)** with Drizzle so local setup requires zero Docker while production stays persistent on Turso.
- **Security & authorization boundaries:** Ensured `Editor` vs `Viewer` vs `Owner` checks are enforced server-side in every API handler (not only in UI visibility), added strict `sanitize-html` allowlisting on *both* file imports and editor writes, and forced `rel="noopener noreferrer"` on links while blocking `javascript:` schemes.
- **Cookie `Secure` flag handling:** Adjusted cookie creation to derive `secure` from request protocol (`https` / `x-forwarded-proto`) rather than `NODE_ENV === "production"`, avoiding silent broken logins when running `next start` locally over plain HTTP.
- **TipTap SSR hydration:** Added `immediatelyRender: false` on `useEditor` to prevent Next.js App Router hydration mismatches.
- **Single-flight auto-save:** Added an in-flight save queue (`savingRef` / `pendingSaveRef`) rather than naive fire-and-forget debounced `PATCH` requests so slower networks cannot overwrite newer edits with stale responses.

## How I Verified Correctness, UX Quality, and Reliability

1. **Static verification:** Ran `npm run typecheck`, `npm run lint`, and `npm run build` — all passed with zero TypeScript, ESLint, or bundling errors.
2. **Automated unit tests:** Ran `npm run test` (Vitest) — 16/16 tests passed across role/permission matrix, file import validation (`.txt`, `.md`, invalid extension, oversize, corrupt `.docx`), XSS sanitization, password hashing/session token tampering, Zod schemas, and Markdown export.
3. **End-to-end HTTP & SSR verification:** Ran smoke tests against the live `next start` production server verifying:
   - Unauthenticated `401` on `/api/documents` and `307` redirect to `/login`
   - Login cookie flow across seeded accounts
   - Create, XSS stripping, share (`VIEWER`), `403` enforcement for Viewer edits, upgrade to `EDITOR`, Editor content edit allowed while rename/delete remain `403`, revoke (`403` immediately after)
   - `.md` multipart import (`201`) and unsupported `.pdf` rejection (`400`)
   - SSR rendering of `/login`, `/` (with `Owned by me` / `Shared with me` tabs), `/docs/doc-q1-roadmap` (Owner), and read-only `view-only` banner (Carol as Viewer)
