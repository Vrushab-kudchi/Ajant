# Ajaia Docs

A lightweight collaborative document editor inspired by Google Docs, built for the **Ajaia LLC — AI-Native Full Stack Developer Assignment**.

> **Live Demo URL:** _Add your deployed Vercel URL here before submitting_

## Features

- **Document Creation & Rich-Text Editing**
  - Create, rename (inline in the editor or from the dashboard), edit, save, reopen, and delete documents.
  - Built on **TipTap (ProseMirror)** with **Bold**, **Italic**, **Underline**, **Headings** (Normal text, H1, H2, H3), **Bulleted & Numbered lists**, Undo/Redo, and keyboard shortcuts.
  - Debounced auto-save (800ms) + manual **Save** button (`Cmd/Ctrl+S`) + live save status (`Saved`, `Saving…`, `Unsaved changes…`, `Save failed — Retry`).
  - Unsaved-changes guard on tab close.
- **File Upload / Import**
  - Import **`.txt`**, **`.md`**, or **`.docx`** files (up to **5 MB**) directly into new editable documents.
  - Clear UI copy and server-side validation for unsupported extensions, empty files, oversized uploads, and corrupt `.docx` archives.
  - All imported and edited HTML is sanitized server-side via an explicit `sanitize-html` allowlist to prevent XSS.
- **Sharing & Access Control**
  - Clear distinction between **All documents**, **Owned by me**, and **Shared with me** tabs with owner attribution and role pills (`Owner`, `Editor`, `Viewer`).
  - Owners can share documents by email (or one-click quick-add chips), change collaborator roles (`Editor` / `Viewer`), revoke access, and copy document links.
  - **Server-side authorization** enforces permissions on every endpoint (`401` unauthenticated, `403` forbidden, `404` not found). `Viewers` see a strict read-only editor.
- **Export (Optional Stretch)**
  - Export any accessible document as **Markdown (`.md`)** or **Print / Save as PDF** (clean print stylesheet).
- **Reviewer-Friendly Demo Auth**
  - Pre-seeded accounts with scrypt-hashed passwords and HMAC-SHA256 signed `HttpOnly` session cookies.
  - One-click login cards on `/login` plus an in-app **Switch demo account** menu in the top-right avatar dropdown.

## Seeded Test Accounts

All seeded accounts use the password **`password123`**:

| Name | Email | Role Hint | Seeded Access Highlights |
| --- | --- | --- | --- |
| Vrushab Kudchi | `kudchivrushab@gmail.com` | Lead / Demo Owner | Owns *Product Spec & Walkthrough Notes* (shared with Alice & Carol); Editor on *Q1 Product Roadmap* |
| Alice Chen | `alice@ajaia.dev` | Product Lead | Owns *Q1 Product Roadmap* (shared with Vrushab, Bob & Carol) & *Team Onboarding Checklist*; Editor on *Design Review Notes*; Viewer on *API Migration Plan* |
| Bob Patel | `bob@ajaia.dev` | Engineering | Owns *API Migration Plan*; Editor on *Q1 Product Roadmap* |
| Carol Rivera | `carol@ajaia.dev` | Design | Owns *Design Review Notes*; Viewer (read-only) on *Q1 Product Roadmap* and *Product Spec & Walkthrough Notes* |

## Supported File Types for Upload

| Extension | Max Size | Conversion Behavior |
| --- | --- | --- |
| `.txt` | 5 MB | Escaped plain text split into paragraphs and line breaks |
| `.md` | 5 MB | Parsed with `marked` (GFM enabled) and sanitized to safe HTML |
| `.docx` | 5 MB | Converted with `mammoth` and sanitized to safe HTML |

> Unsupported formats (e.g., `.pdf`, `.png`, `.xlsx`) and files exceeding 5 MB are rejected cleanly on both client and server with actionable error messages.

## Local Setup & Run Instructions

### Prerequisites
- Node.js **18+** (tested on Node 26) and `npm`
- **No Docker or external database required** — defaults to a local SQLite file via libSQL (`./data/ajaia.db`).

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (optional — defaults work out of the box locally)
cp .env.example .env

# 3. Push schema & seed demo users, documents, and shares
npm run setup

# 4. Start the development server
npm run dev
```

Open **http://localhost:3000** and click any demo account to sign in.

### Useful Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run test` | Run Vitest automated test suite |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push Drizzle schema to SQLite/Turso |
| `npm run db:seed` | Idempotently seed demo users, docs, and shares |
| `npm run setup` | Run `db:push` followed by `db:seed` |

## Deployment (Vercel + Turso Free Tier)

Because serverless platforms do not persist local SQLite files across invocations, production uses **Turso** (hosted libSQL) with zero code changes:

1. Create a free database at [turso.tech](https://turso.tech) and generate an auth token:
   ```bash
   turso db create ajaia-docs
   turso db show ajaia-docs --url
   turso db tokens create ajaia-docs
   ```
2. Push schema and seed production once:
   ```bash
   DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npm run setup
   ```
3. Deploy the repo to **Vercel** and set these environment variables:
   - `DATABASE_URL` = your `libsql://...` URL
   - `DATABASE_AUTH_TOKEN` = your Turso auth token
   - `SESSION_SECRET` = a random 32+ character string (`openssl rand -hex 32`)
4. Verify `/api/health` returns `{"status":"ok"}`.

## Intentional Limitations & Scope Cuts

- No real-time CRDT / WebSocket multi-cursor sync (last-write-wins debounced auto-save instead).
- No commenting, suggestion mode, version history, or folder hierarchy.
- No self-serve signup, OAuth, or email invitation dispatch (seeded accounts keep reviewer setup instant).
- Only document owners can rename, manage sharing, or delete a document; Editors can modify content; Viewers are read-only.
- File upload creates a **new** editable document rather than attaching arbitrary binaries to an existing doc.

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [AI_WORKFLOW.md](./AI_WORKFLOW.md) for detailed tradeoffs and process notes.
