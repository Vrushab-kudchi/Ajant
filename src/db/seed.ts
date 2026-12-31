import { db, ensureForeignKeys } from "./index";
import { users, documents, documentShares } from "./schema";
import { hashPassword } from "../lib/auth";
import { DEMO_ACCOUNTS } from "../lib/demo-accounts";

const SEED_IDS = {
  vrushab: "user-vrushab",
  alice: "user-alice",
  bob: "user-bob",
  carol: "user-carol",
  docVrushabNotes: "doc-vrushab-walkthrough",
  docRoadmap: "doc-q1-roadmap",
  docOnboarding: "doc-engineering-onboarding",
  docDesignNotes: "doc-design-critique",
  docBobDraft: "doc-api-migration-plan",
};

async function seed() {
  await ensureForeignKeys();
  const now = Date.now();
  const hour = 3600 * 1000;

  const seedUsers = [
    { id: SEED_IDS.vrushab, ...DEMO_ACCOUNTS[0], createdAt: now - 15 * 24 * hour },
    { id: SEED_IDS.alice, ...DEMO_ACCOUNTS[1], createdAt: now - 14 * 24 * hour },
    { id: SEED_IDS.bob, ...DEMO_ACCOUNTS[2], createdAt: now - 12 * 24 * hour },
    { id: SEED_IDS.carol, ...DEMO_ACCOUNTS[3], createdAt: now - 10 * 24 * hour },
  ];

  for (const u of seedUsers) {
    await db
      .insert(users)
      .values({
        id: u.id,
        name: u.name,
        email: u.email,
        passwordHash: hashPassword(u.password),
        avatarColor: u.avatarColor,
        createdAt: u.createdAt,
      })
      .onConflictDoNothing({ target: users.email });
  }

  const seedDocs = [
    {
      id: SEED_IDS.docVrushabNotes,
      title: "Product Spec & Walkthrough Notes",
      ownerId: SEED_IDS.vrushab,
      sourceType: "blank" as const,
      sourceFilename: null,
      createdAt: now - 1 * 24 * hour,
      updatedAt: now - 15 * 60 * 1000,
      contentHtml: `
<h1>Product Spec &amp; Walkthrough Notes</h1>
<p>Welcome! This sample document is owned by <strong>Vrushab Kudchi</strong> and ready for live editing, formatting, and sharing demos.</p>
<h2>Core Capabilities</h2>
<ul>
  <li><strong>Rich-text formatting:</strong> Bold, <em>italic</em>, <u>underline</u>, headings (H1–H3), and bullet or numbered lists.</li>
  <li><strong>File import:</strong> Upload <em>.txt</em>, <em>.md</em>, or <em>.docx</em> files (up to 5 MB) directly into editable documents.</li>
  <li><strong>Role-based sharing:</strong> Clear Owner, Editor, and Viewer boundaries enforced on the API layer.</li>
</ul>
<h2>Quick Demo Flow</h2>
<ol>
  <li>Edit and rename this document, then refresh to confirm persistence.</li>
  <li>Share it with Alice (Editor) and Carol (Viewer) using the Share modal.</li>
  <li>Switch accounts from the top-right avatar menu to verify permissions.</li>
</ol>
`.trim(),
    },
    {
      id: SEED_IDS.docRoadmap,
      title: "Q1 Product Roadmap",
      ownerId: SEED_IDS.alice,
      sourceType: "blank" as const,
      sourceFilename: null,
      createdAt: now - 5 * 24 * hour,
      updatedAt: now - 2 * hour,
      contentHtml: `
<h1>Q1 Product Roadmap</h1>
<p>Our goal for Q1 is to ship a calm, reliable workspace for drafting and sharing internal documents without unnecessary overhead.</p>
<h2>Priorities</h2>
<ul>
  <li><strong>Reliable editing:</strong> Fast formatting toolbar, inline renaming, and clear autosave states.</li>
  <li><strong>Simple imports:</strong> Convert existing <em>.txt</em>, <em>.md</em>, and <em>.docx</em> files directly into editable docs.</li>
  <li><strong>Clear sharing:</strong> Distinct <u>Owned by me</u> vs <u>Shared with me</u> views with Viewer and Editor roles.</li>
</ul>
<h2>Milestones</h2>
<ol>
  <li>Week 1: Core CRUD, schema, and auth boundaries</li>
  <li>Week 2: Editor experience and file import pipeline</li>
  <li>Week 3: Deployment, automated tests, and team rollout</li>
</ol>
<p><em>Note:</em> Bob has Editor access to refine milestones. Carol has View-only access for design alignment.</p>
`.trim(),
    },
    {
      id: SEED_IDS.docOnboarding,
      title: "Team Onboarding Checklist",
      ownerId: SEED_IDS.alice,
      sourceType: "md" as const,
      sourceFilename: "team-onboarding-checklist.md",
      createdAt: now - 3 * 24 * hour,
      updatedAt: now - 18 * hour,
      contentHtml: `
<h1>Welcome to Ajaia</h1>
<p>Use this checklist during your first week to get set up quickly.</p>
<h2>Day 1</h2>
<ul>
  <li>Review the product handbook and current Q1 priorities</li>
  <li>Clone the workspace repo and run <strong>npm run setup</strong></li>
  <li>Confirm you can sign in and access shared team documents</li>
</ul>
<h2>First Pull Request</h2>
<ol>
  <li>Pick a small scoped starter ticket</li>
  <li>Add at least one meaningful automated test</li>
  <li>Share your summary and tradeoffs in the PR description</li>
</ol>
`.trim(),
    },
    {
      id: SEED_IDS.docDesignNotes,
      title: "Design Review Notes",
      ownerId: SEED_IDS.carol,
      sourceType: "txt" as const,
      sourceFilename: "design-review-notes.txt",
      createdAt: now - 2 * 24 * hour,
      updatedAt: now - 6 * hour,
      contentHtml: `
<h2>Editor Visual Hierarchy</h2>
<p>Keep the writing canvas focused and quiet: a subtle gray workspace behind a crisp white paper sheet, generous line height, and a sticky formatting toolbar that never crowds the content.</p>
<ul>
  <li><strong>Typography:</strong> Clear jump between H1, H2, H3, and body text.</li>
  <li><strong>Read-only clarity:</strong> Hide editing controls for Viewers and show a subtle <em>View only</em> badge.</li>
  <li><strong>Feedback:</strong> Always communicate save status directly in the header.</li>
</ul>
`.trim(),
    },
    {
      id: SEED_IDS.docBobDraft,
      title: "API Migration Plan",
      ownerId: SEED_IDS.bob,
      sourceType: "blank" as const,
      sourceFilename: null,
      createdAt: now - 1 * 24 * hour,
      updatedAt: now - 45 * 60 * 1000,
      contentHtml: `
<h1>API Migration Plan</h1>
<p>Short plan for migrating internal notes endpoints to strict Zod validation and server-side HTML sanitization.</p>
<h2>Key Changes</h2>
<ul>
  <li>Validate every request payload before touching the database.</li>
  <li>Enforce owner, editor, and viewer permissions on the API layer (not just the UI).</li>
  <li>Sanitize imported and edited HTML through an explicit allowlist.</li>
</ul>
<p><strong>Status:</strong> <u>Ready for review</u> — shared with Alice for feedback.</p>
`.trim(),
    },
  ];

  for (const d of seedDocs) {
    await db
      .insert(documents)
      .values(d)
      .onConflictDoNothing({ target: documents.id });
  }

  const seedShares = [
    {
      id: "share-vrushab-alice",
      documentId: SEED_IDS.docVrushabNotes,
      userId: SEED_IDS.alice,
      role: "EDITOR" as const,
      createdAt: now - 10 * hour,
    },
    {
      id: "share-vrushab-carol",
      documentId: SEED_IDS.docVrushabNotes,
      userId: SEED_IDS.carol,
      role: "VIEWER" as const,
      createdAt: now - 10 * hour,
    },
    {
      id: "share-roadmap-vrushab",
      documentId: SEED_IDS.docRoadmap,
      userId: SEED_IDS.vrushab,
      role: "EDITOR" as const,
      createdAt: now - 3 * 24 * hour,
    },
    {
      id: "share-roadmap-bob",
      documentId: SEED_IDS.docRoadmap,
      userId: SEED_IDS.bob,
      role: "EDITOR" as const,
      createdAt: now - 4 * 24 * hour,
    },
    {
      id: "share-roadmap-carol",
      documentId: SEED_IDS.docRoadmap,
      userId: SEED_IDS.carol,
      role: "VIEWER" as const,
      createdAt: now - 4 * 24 * hour,
    },
    {
      id: "share-design-alice",
      documentId: SEED_IDS.docDesignNotes,
      userId: SEED_IDS.alice,
      role: "EDITOR" as const,
      createdAt: now - 1 * 24 * hour,
    },
    {
      id: "share-bob-draft-alice",
      documentId: SEED_IDS.docBobDraft,
      userId: SEED_IDS.alice,
      role: "VIEWER" as const,
      createdAt: now - 12 * hour,
    },
  ];

  for (const s of seedShares) {
    await db
      .insert(documentShares)
      .values(s)
      .onConflictDoNothing({ target: documentShares.id });
  }

  console.log("Seed complete! Demo accounts (password: password123):");
  for (const account of DEMO_ACCOUNTS) {
    console.log(`  - ${account.name} <${account.email}> (${account.roleHint})`);
  }
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
