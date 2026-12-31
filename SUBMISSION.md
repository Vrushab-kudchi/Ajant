# Submission Manifest — Ajaia Docs

**Candidate:** Vrushab Kudchi (`kudchivrushab@gmail.com`)  
**Assignment:** Ajaia LLC — AI-Native Full Stack Developer Assignment

## Quick Links

- **Live Deployment URL:** https://ajaia-docs-vrushab.vercel.app/login
- **Walkthrough Video URL:** See [`WALKTHROUGH_URL.txt`](./WALKTHROUGH_URL.txt)
- **Local Setup Instructions:** See [`README.md`](./README.md)

## Included Files & Deliverables

- Source code (`src/`, `tests/`, `package.json`, config files, `.env.example`)
  *(Excludes `node_modules/`, `.next/`, `.env`, and local SQLite `.db` files)*
- [`README.md`](./README.md) — local setup, env vars, seeded credentials, supported file types, deployment guide, scripts
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — priorities, stack tradeoffs, schema/API/auth design, next steps
- [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — AI tools used, speedups, overrides/rejections, verification process
- [`SUBMISSION.md`](./SUBMISSION.md) — this manifest
- [`WALKTHROUGH_URL.txt`](./WALKTHROUGH_URL.txt) — unlisted Loom/YouTube link to the 3–5 min walkthrough video

## Reviewer Test Accounts (Password: `password123`)

| Name | Email | Quick Test Flow |
| --- | --- | --- |
| Vrushab Kudchi | `kudchivrushab@gmail.com` | Owns *Product Spec & Walkthrough Notes* (shared with Alice as Editor & Carol as Viewer); Editor on *Q1 Product Roadmap* |
| Alice Chen | `alice@ajaia.dev` | Owns *Q1 Product Roadmap* (shared with Vrushab, Bob & Carol) and *Team Onboarding Checklist* |
| Bob Patel | `bob@ajaia.dev` | Can edit *Q1 Product Roadmap* (cannot rename/share/delete); owns *API Migration Plan* |
| Carol Rivera | `carol@ajaia.dev` | Has read-only **Viewer** access on *Q1 Product Roadmap* & *Product Spec & Walkthrough Notes*; owns *Design Review Notes* |

Use the **Switch demo account** menu in the top-right avatar dropdown to jump between users without manually logging out.

## Status Summary

### What Is Working End to End
- Seeded authentication with scrypt password hashing + signed `HttpOnly` session cookies + instant demo account switcher
- Dashboard with **All**, **Owned by me**, and **Shared with me** tabs, title search, role badges, and owner-only rename/delete actions
- Rich-text editor (TipTap): Bold, Italic, Underline, Headings (Normal/H1/H2/H3), bulleted & numbered lists, Undo/Redo, inline rename, debounced auto-save + manual Save (`Cmd/Ctrl+S`) + retry on error
- Persistence across page refreshes and server restarts (SQLite locally via libSQL; Turso in production)
- File upload/import of `.txt`, `.md`, and `.docx` (max 5 MB) into new editable documents, with validation and HTML allowlist sanitization
- Sharing workflow: grant/update/revoke `Editor` and `Viewer` access, copy document link, strict server-side `401`/`403` enforcement
- Optional stretch: Export to **Markdown (`.md`)** and **Print / Save as PDF**
- Automated Vitest test suite covering permissions, file importer, XSS sanitization, auth/session tokens, Zod schemas, and Markdown export

### What Is Intentionally Incomplete / Out of Scope
- Real-time multi-cursor CRDT/WebSocket syncing (uses debounced auto-save)
- Commenting, suggestion mode, and document version history
- Self-serve user signup, OAuth, and email invite delivery
- Binary attachment gallery (imports convert directly into editable documents)
- Optimistic concurrency conflict detection

### What I Would Build Next (2–4 Hours)
1. Optimistic concurrency control (`updatedAt` / version check on `PATCH`) with conflict warning UI
2. Playwright E2E tests automating the full cross-user sharing and refresh persistence flow
3. Version snapshots with diff preview and one-click restore
4. Inline comments / review notes

## 3–5 Minute Walkthrough Video Outline

1. **Main user flow (1m):** Sign in as Alice → Dashboard tabs (`All` / `Owned` / `Shared`) → create doc → format with H1/H2, Bold/Italic/Underline, lists → rename inline → refresh to prove persistence.
2. **File import (45s):** Click *Import file* → show `.txt`, `.md`, `.docx` & 5 MB guidance → import a `.md` or `.docx` file → edit & show sanitized HTML rendering; mention invalid file rejection.
3. **Sharing & access boundaries (1m):** Open *Q1 Product Roadmap* Share modal → show Bob (Editor) & Carol (Viewer) → switch account to Bob (can edit, cannot rename/share/delete) → switch to Carol (read-only banner, no toolbar).
4. **Export & tests (30s):** Show Export `.md` / Print-to-PDF and briefly highlight the Vitest test suite.
5. **Architecture, deprioritization & AI workflow (1m):** Explain libSQL/Turso choice, server-side auth + XSS sanitization, intentional cuts (no CRDT/comments), and how AI accelerated scaffolding while you owned security, runtime constraints, and verification.
