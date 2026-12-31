# Architecture Note — Ajaia Docs

> **Live Demo URL:** https://ajaia-docs-vrushab.vercel.app/login

## 1. Product Priorities

Within a 4–6 hour timebox, I optimized for **one coherent, trustworthy vertical slice** across all five core pillars rather than shallow versions of extra Google Docs features:

1. **Coherent rich-text editing** — TipTap (ProseMirror) with the exact formatting controls asked for (Bold, Italic, Underline, Headings H1–H3, bullet/numbered lists, undo/redo), inline rename, debounced auto-save with clear status states, and strict read-only viewer rendering.
2. **Real, safe file import** — Converting `.txt`, `.md`, and `.docx` uploads directly into editable documents gives users an immediate product workflow while testing multipart handling, parsing, error states, and XSS defense.
3. **Trustworthy sharing & authorization** — Clear `Owner` / `Editor` / `Viewer` model enforced on **every API route**, not just hidden in the UI, paired with instant account switching so reviewers can validate access boundaries in seconds.
4. **Frictionless persistence & local setup** — Drizzle ORM + libSQL/SQLite runs locally as a single file with zero Docker setup and deploys persistently to Vercel + Turso with the exact same code.
5. **Engineering signal** — Zod validation, centralized permission helpers, HTML allowlist sanitization, and Vitest tests covering the highest-risk logic.

## 2. System Overview

```text
Browser (React 19 + TipTap + Tailwind CSS)
   │
   ├── Server Components (/ , /login , /docs/[id])
   │      └── Shared query layer (src/lib/documents-service.ts)
   │
   └── Route Handlers (/api/*)
          ├── Auth cookie verification (src/lib/auth.ts — scrypt + HMAC-SHA256)
          ├── Zod input validation (src/lib/validation.ts)
          ├── Role & permission checks (src/lib/permissions.ts)
          ├── File import & parsing (src/lib/importer.ts — marked, mammoth)
          ├── HTML allowlist sanitization (src/lib/sanitize.ts)
          └── Drizzle ORM → libSQL (local SQLite file OR Turso cloud DB)
```

## 3. Key Technical Decisions & Tradeoffs

### TipTap + Sanitized HTML Persistence
- **Why TipTap?** Built on ProseMirror, widely trusted, handles keyboard shortcuts, heading hierarchy, lists, and read-only mode reliably without fragile `contentEditable` hacks.
- **Why sanitized HTML instead of raw ProseMirror JSON?** Storing allowlist-sanitized HTML makes `.md` (`marked`) and `.docx` (`mammoth`) imports trivial, keeps DB rows human-readable for debugging, and directly supports Markdown export. Sanitization runs on **every write and every import** via `sanitize-html`.
- **Tradeoff:** Slight risk of losing exotic Word styling during `.docx` import (tables/custom colors intentionally dropped for clean, consistent editor typography).

### Drizzle ORM + libSQL (`@libsql/client`)
- **Why not local-only SQLite with `better-sqlite3`?** Native C++ addons can break on newer Node versions (this machine runs Node 26) and local files are ephemeral on Vercel serverless functions.
- **Why not require Docker Postgres locally?** Reviewers should be able to evaluate locally in under two minutes with `npm install && npm run setup && npm run dev`.
- **Best of both worlds:** libSQL reads a local `file:./data/ajaia.db` file with zero external dependencies and switches to a free persistent **Turso** DB in production via two env vars (`DATABASE_URL` and `DATABASE_AUTH_TOKEN`).

### Authentication & Authorization Model
- Passwords hashed with Node `crypto.scryptSync` + per-user random salt, compared with `crypto.timingSafeEqual`.
- Sessions stored in HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies. `Secure` flag is derived dynamically from request protocol (`https` / `x-forwarded-proto`) so cookies work identically over HTTPS in production and `http://localhost` during local `next start` testing.
- **Permission Matrix** (enforced in `src/lib/permissions.ts` and tested in `tests/permissions.test.ts`):

| Action | Owner | Editor | Viewer | Non-collaborator |
| --- | :---: | :---: | :---: | :---: |
| View document | ✓ | ✓ | ✓ | 403 |
| Edit content | ✓ | ✓ | 403 | 403 |
| Rename document | ✓ | 403 | 403 | 403 |
| Share / change roles / revoke | ✓ | 403 | 403 | 403 |
| Delete document | ✓ | 403 | 403 | 403 |

### Concurrency Strategy
- Auto-save debounces updates by 800ms, prevents overlapping in-flight `PATCH` calls with a single-flight queue (`savingRef` + `pendingSaveRef`), and warns before unloading with unsaved edits.
- **Tradeoff:** Uses last-write-wins rather than CRDT/OT real-time merging.

## 4. What I Intentionally Deprioritized

- **Real-time collaborative cursors (Yjs/WebSockets):** Would consume most of the timebox on connection lifecycle and hosting complexity.
- **Document comments, suggestion mode, and version history:** Valuable next features, not essential to validate core authoring/import/sharing.
- **Arbitrary binary attachments:** Turning uploaded `.txt`/`.md`/`.docx` files directly into editable documents creates a tighter, more demonstrably useful workflow.
- **Self-serve registration / email invites:** Seeded accounts + clear reviewer UX keep testing fast and deterministic.

## 5. What I Would Build Next (With 2–4 More Hours)

1. **Optimistic concurrency control** (`version` / `updatedAt` check on `PATCH`) so simultaneous edits by two collaborators trigger a merge/reload prompt instead of silent overwrite.
2. **Playwright E2E test suite** covering sign-in → create → format → reload persistence → `.md`/`.docx` import → share with Viewer → verify read-only enforcement.
3. **Document version snapshots** (append-only `document_revisions` table saved on manual save or periodic interval) with one-click restore.
4. **In-editor comments / anchored notes** and real-time presence indicators using lightweight polling or Server-Sent Events before jumping to full CRDTs.
5. **Rate limiting & CSRF origin verification** on mutation routes for hardened production posture.
