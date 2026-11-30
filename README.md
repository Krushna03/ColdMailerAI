# ColdMailerAI

Full-stack TypeScript AI cold outreach platform — combining contextual cold email generation (**Google Gemini**), contact & list management, OAuth2/SMTP email account connections, multi-step automated outreach campaigns, AI-classified reply inbox, multi-tenant workspaces, and Razorpay billing.

> **Branch:** `feat/multiple-leads-v2`  
> **Architecture:** Monorepo containing a React + Vite + TypeScript frontend (`Frontend/`) and a Node.js + Express + MongoDB + TypeScript API & background worker (`backend/`).

---

## Table of Contents

- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Frontend Routes](#frontend-routes)
- [Backend API Reference](#backend-api-reference)
- [Plans & Usage Limits](#plans--usage-limits)
- [AI Generation Pipeline](#ai-generation-pipeline)
- [Security & Reliability](#security--reliability)
- [Deployment](#deployment)

---

## Core Features

### AI Email Studio & Contextual Drafting
- **Single Email Generator (`/generate-email`)**: Draft cold outreach emails by prompt, recipient context, tone, email type, and template style, with voice input (`react-speech-recognition`) and optional reference image uploads (PNG/JPEG/WEBP up to 10 MB).
- **7-Pillar Contextual AI (`aiIntelligence.service.ts`)**: Generates single or batch emails tailored to each contact using stored contact data, company info, campaign objective, tone, sender profile, previous conversation history, and active campaign step context.
- **Email History & Direct Sending**: Edit, regenerate within plan revision limits, copy, export CSV, mark as sent, or send directly through a connected mailbox (`POST /api/v1/email/:id/send`).

### Contacts CRM & Smart Lists (`/dashboard/leads`)
- **Contact Management**: Create, update, tag, categorize, and inspect individual contact timelines (`/dashboard/leads/:leadId`) with custom follow-up tracking.
- **CSV Import & Async Import Jobs**: Client-side CSV parsing (`papaparse`) with preview mapping and asynchronous background import processing (`ImportJob`) with crash/restart job recovery.
- **Email Deliverability Verification**: Validate contact email syntax, check against known disposable email domains, and verify DNS/MX records (`POST /api/v1/lead/:leadId/verify-email`).
- **Smart Lists (Segments)**: Build dynamic filter-based segments (`/api/v1/segments`) with live rule preview before saving.
- **Bulk Operations**: Bulk tagging, bulk delete, CSV export, asynchronous contextual batch generation (`BatchJob`), and bulk campaign enrollment.

### Email Accounts / Mailboxes (`/dashboard/mailboxes`)
- **Provider Support**: Connect **Gmail** (Google OAuth2), **Outlook** (Microsoft Graph OAuth2), or **Custom SMTP / IMAP** accounts.
- **Encrypted Credentials & Token Refresh**: OAuth tokens and SMTP/IMAP credentials are stored separately (`MailboxCredential`) encrypted with **AES-256-GCM** and automatically refreshed before expiry.
- **Connection Testing & Quotas**: Verify SMTP/OAuth connectivity, send test emails, and track daily sending limits.

### Automated Campaigns / Sequences (`/dashboard/sequences`)
- **Multi-Step Cadences**: Build ordered sequence steps (`Sequence`, `SequenceStep`, `SequenceEnrollment`) with configurable delays, step history, and status controls (`draft`, `active`, `paused`, etc.).
- **Reply-Aware Execution**: Automatically halts or updates contact enrollment state when an inbound reply is received.
- **Background Sending Engine**: Queues and dispatches emails via `SendJob` and records `EmailEvent` telemetry, powered by an interval poller inside the API server (every 10s) and a standalone worker (`npm run worker`, every 5s), with retry support for failed jobs.

### Inbox & Replies (`/dashboard/inbox`)
- **Multi-Source Inbound Capture**: Ingest replies via public webhooks (`/api/v1/inbound/webhook`), periodic IMAP/Gmail sync (30s poller or on-demand `/sync`), and reply simulation (`/simulate`) for testing.
- **AI Reply Classification**: Categorizes inbound messages into `interested`, `meeting_request`, `objection`, `out_of_office`, `wrong_person`, `not_interested`, `unsubscribe`, `neutral`, or `unknown`, complete with sentiment, confidence score, summary, and suggested next action (with automatic heuristic fallback if LLM quota is reached).

### Workspaces, Notifications, Community & Billing
- **Multi-Tenant Workspaces**: Workspace resolution via `X-Workspace-Id`, workspace switching, and member invitations.
- **In-App Notifications**: Real-time unread count badge and notification feed (`NotificationBell`).
- **Dashboard & Profile Settings (`/dashboard`, `/dashboard/profile`)**: Light-first SaaS dashboard with dark mode toggle (`ThemeProvider`), plus Profile, Preferences, Security, and Plan & Billing tabs.
- **Razorpay Subscriptions**: Integrated order creation, payment signature verification, payment history, failure recording, and raw-body webhook handling.
- **Community Templates (`/community`)**: Curated outreach prompts and templates across multiple outreach categories.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 3, Radix UI, Redux Toolkit, TanStack React Query v5, React Router DOM v7, Axios, React Hook Form, PapaParse, `@react-oauth/google`, React Helmet Async |
| **Backend** | Node.js (ESM), Express 5, TypeScript (`tsx`), MongoDB & Mongoose 8, Zod, Multer, Helmet, `express-rate-limit`, `bcryptjs`, `jsonwebtoken` |
| **AI & Messaging** | Google Generative AI (`@google/generative-ai`), `googleapis`, `google-auth-library`, `imapflow`, `mailparser`, `nodemailer` |
| **Payments** | Razorpay Node SDK (`razorpay`) |
| **Testing** | Vitest, Testing Library (`@testing-library/react`), Supertest, `mongodb-memory-server` |

---

## Project Structure

```text
ColdMailer/
├── AGENTS.md                       # Workspace engineering & UI design rules
├── README.md                       # Root project documentation (this file)
├── Frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── vercel.json
│   └── src/
│       ├── App.tsx                 # Route definitions & protected route guards
│       ├── main.tsx                # Providers (Helmet, Google OAuth, Redux, Query, Tooltip)
│       ├── components/             # UI & feature modules (auth, common, community, dashboard, email, layout, leads, payment, sequences, ui)
│       ├── context/                # Redux store, authSlice, ThemeContext, SidebarContext, UpgradeModalContext
│       ├── data/                   # Landing, FAQ, pricing, testimonials & prompt suggestions
│       ├── helpers/                # Auth/token helpers & tests
│       ├── hooks/                  # React Query hooks (leads, mailboxes, sequences, inbound, segments, email, user, payment, notifications)
│       ├── landing/                # Marketing landing sections
│       ├── lib/                    # QueryClient, email extraction/processing utilities & tests
│       ├── loaders/                # Skeletons & loading states
│       ├── pages/                  # Route pages (Dashboard, Leads, LeadDetail, Mailboxes, Sequences, SequenceDetail, InboxReplies, BatchHistory, GenerateEmail, Profile, Community, etc.)
│       ├── test/                   # Vitest test setup
│       ├── types/                  # Shared TypeScript interfaces
│       └── utils/                  # Axios client, CSV export, clipboard, error & storage helpers
└── backend/
    ├── package.json
    ├── tsconfig.json
    ├── vitest.config.js
    ├── vercel.json
    └── src/
        ├── app.ts                  # Express app, Helmet/CORS/rate-limit/raw webhook middleware & router mounts
        ├── index.ts                # Server entrypoint, DB connection, recovery hooks & polling intervals
        ├── loadEnv.ts              # Loads backend/.env before app initialization
        ├── config/                 # Gemini fallback models, Google OAuth client, Payment plans, Razorpay client
        ├── constants/              # Single & contextual AI prompt templates
        ├── controllers/            # Request handlers for all 13 API modules
        ├── data/                   # Seeded community email templates
        ├── database/               # Mongoose connection pool setup
        ├── middlewares/            # Auth JWT, Workspace resolution, Idempotency, Multer uploads, Webhooks, Logging, Errors
        ├── models/                 # Mongoose schemas (User, Workspace, Lead, LeadCategory, Segment, Email, BatchJob, ImportJob, Mailbox, MailboxCredential, Sequence, SequenceStep, SequenceEnrollment, SendJob, EmailEvent, InboundEmail, FollowUp, Activity, Notification, Contact, IdempotencyKey)
        ├── repositories/           # Data-access repositories
        ├── routes/                 # Express routers
        ├── scripts/                # Operational & diagnostic scripts (setTestPlan, healMailboxes, diagnoseSending, etc.)
        ├── services/               # Business logic (AI, AI intelligence, email verification, OAuth, SMTP/Gmail/Outlook sending, inbound sync, reply classification, sequence execution, queues)
        ├── test/                   # Vitest API & integration tests
        ├── types/                  # Express request augmentation (`express.d.ts`)
        ├── utils/                  # AES-256-GCM encryption, logger, plan limits, segment query builder, SSRF validator, tokens, cookies
        ├── validators/             # Zod & request validation schemas
        └── workers/                # Standalone background worker (`workerRunner.ts`)
```

---

## Prerequisites

- **Node.js** `>= 18.x` and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection URI)
- **Google Gemini API key** (`GEMINIAPIKEY`)
- *(Optional)* **Google Cloud OAuth2 credentials** (for Sign-In with Google and Gmail mailbox connections)
- *(Optional)* **Microsoft Entra / Azure AD App credentials** (for Outlook / Microsoft Graph mailbox connections)
- *(Optional)* **Razorpay account keys** (for checkout orders and webhook verification)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Krushna03/ColdMailer.Ai.git
cd ColdMailer
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` using the [Backend Environment Variables](#backend-backendenv) reference below, then start the development API server:

```bash
npm run dev
```

The API server listens on `http://localhost:5000` (or `process.env.PORT`) and automatically runs startup recovery for interrupted import/send jobs along with background polling for sequence enrollments, send jobs, and active mailbox inbound sync.

*(Optional)* To run the dedicated queue/sequence worker process separately:

```bash
npm run worker
```

### 3. Frontend setup

Open a new terminal from the repository root:

```bash
cd Frontend
npm install
```

Create `Frontend/.env` using the [Frontend Environment Variables](#frontend-frontendenv) reference below, then start Vite:

```bash
npm run dev
```

The frontend runs at `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | API server port (defaults to `5000`) |
| `NODE_ENV` | No | `development`, `production`, or `test` |
| `MONGODB_URI` | Yes | MongoDB base connection string (`/coldmailer` database is appended) |
| `CLIENT_URL` | Yes | Allowed frontend origin (e.g., `http://localhost:5173`) & default OAuth redirect base |
| `ACCESS_TOKEN_SECRET` | Yes | Secret used to sign access JWTs and OAuth state parameters |
| `ACCESS_TOKEN_EXPIRY` | No | Access JWT lifetime (e.g., `1d`) |
| `REFRESH_TOKEN_SECRET` | Yes | Secret used to sign refresh JWTs |
| `REFRESH_TOKEN_EXPIRY` | No | Refresh JWT lifetime (e.g., `7d`) |
| `ENCRYPTION_KEY` | Recommended | 64-char hex key (or passphrase hashed to 256-bit) for AES-256-GCM mailbox credential encryption; falls back to derived `ACCESS_TOKEN_SECRET` in local dev |
| `GEMINIAPIKEY` | Yes | Google Gemini API key used by `@google/generative-ai` |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID for user sign-in (also used as fallback for Gmail mailbox OAuth) |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth Client Secret fallback for Gmail mailbox OAuth |
| `GMAIL_CLIENT_ID` | Optional | Dedicated Gmail mailbox OAuth Client ID (falls back to `GOOGLE_CLIENT_ID`) |
| `GMAIL_CLIENT_SECRET` | Optional | Dedicated Gmail mailbox OAuth Client Secret (falls back to `GOOGLE_CLIENT_SECRET`) |
| `GMAIL_MAILBOX_REDIRECT_URI` | Optional | Gmail OAuth callback URL (falls back to `GMAIL_REDIRECT_URI` or `${CLIENT_URL}/dashboard/mailboxes`) |
| `GMAIL_REDIRECT_URI` | Optional | Alternate Gmail OAuth redirect URI |
| `MICROSOFT_CLIENT_ID` | Optional | Microsoft OAuth Client ID for Outlook mailboxes (alias: `AZURE_CLIENT_ID`) |
| `MICROSOFT_CLIENT_SECRET` | Optional | Microsoft OAuth Client Secret (aliases: `AZURE_CLIENT_SECRET`, `MICROSOFT_SECRET`, `AZURE_SECRET`) |
| `MICROSOFT_REDIRECT_URI` | Optional | Outlook OAuth callback URL (defaults to `${CLIENT_URL}/dashboard/mailboxes`) |
| `RAZORPAY_KEY_ID` | Optional | Razorpay API Key ID |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay API Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Razorpay webhook HMAC verification secret |
| `TEST_ACCOUNT_EMAIL` | Optional | Comma-separated email(s) authorized for the internal `TESTING` plan (alias: `DEVELOPER_EMAIL`) |
| `LOG_LEVEL` | No | Logger level: `debug`, `info`, `warn`, `error` |
| `LOG_FORMAT` | No | Set to `json` for structured JSON logs |

### Frontend (`Frontend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_BASE_URL` | Yes | Backend API base URL (e.g., `http://localhost:5000`) |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID passed to `GoogleOAuthProvider` |

---

## Available Scripts

### Frontend (`Frontend/`)

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `vite` | Start Vite development server |
| `build` | `vite build` | Build production bundle into `Frontend/dist/` |
| `typecheck` | `tsc --noEmit` | Run TypeScript type checking |
| `lint` | `eslint .` | Run ESLint across the frontend |
| `preview` | `vite preview` | Preview the production Vite build |
| `test` | `vitest run` | Run frontend unit/component tests |
| `test:watch` | `vitest` | Run Vitest in watch mode |
| `test:ui` | `vitest --ui` | Open interactive Vitest UI |

### Backend (`backend/`)

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `tsx watch src/index.ts` | Start Express API with live TypeScript watch |
| `dev:nodemon` | `nodemon src/index.ts` | Alternative watch runner using Nodemon |
| `typecheck` | `tsc --noEmit` | Run TypeScript type checking |
| `start` | `tsx src/index.ts` | Start API server once |
| `worker` | `tsx src/workers/workerRunner.ts` | Start standalone background worker (imports, sequences, send queue) |
| `test` | `vitest run` | Run backend integration & unit tests (`mongodb-memory-server` + `supertest`) |
| `test:watch` | `vitest` | Run Vitest in watch mode |
| `set-test-plan` | `tsx src/scripts/setTestPlan.ts` | Utility script to assign developer/test plans |

---

## Frontend Routes

### Public Routes
- `/` — Landing page
- `/sign-in` — User sign-in (email/password & Google OAuth)
- `/sign-up` — User registration
- `/community` — Community email templates showcase

### Protected Routes (Authenticated)
- `/generate-email` — AI Email Generator studio
- `/email/:id` — Generated email editor, revisions & direct send view
- `/email/history/:id` — User email generation history
- `/dashboard` — Overview stats, quick actions & recent activity
- `/dashboard/leads` — Contacts CRM, CSV import, smart lists & bulk actions
- `/dashboard/leads/:leadId` — Contact profile, deliverability status, sequences & timeline
- `/dashboard/mailboxes` — Connected email accounts (Gmail, Outlook, SMTP)
- `/dashboard/sequences` — Campaigns list & builder
- `/dashboard/sequences/:sequenceId` — Campaign steps, enrollments & sending queue monitor
- `/dashboard/inbox` — Inbound replies inbox & AI classification view
- `/dashboard/batches` — Bulk email batch job history
- `/dashboard/profile` — Settings (`profile`, `preferences`, `security`, `billing` tabs)
- *(Legacy redirects)* `/leads` -> `/dashboard/leads`, `/payment` -> `/dashboard/profile?tab=billing`, `/dashboard/pricing` -> `/dashboard/profile?tab=billing`

---

## Backend API Reference

All workspace-scoped mutation routes support `X-Workspace-Id` (for multi-workspace selection) and `Idempotency-Key` / `X-Idempotency-Key` headers to prevent duplicate execution.

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **System** | `/`, `/api/v1/system` | `GET /health`, `GET /metrics` |
| **Auth & Users** | `/api/v1/user` | `POST /register`, `POST /login`, `GET /getCurrentUser`, `POST /logout`, `GET /google/callback`, `GET /get-user-count` |
| **Workspaces** | `/api/v1/workspaces` | `GET /`, `POST /`, `GET /:workspaceId`, `PATCH /:workspaceId/switch`, `POST /:workspaceId/members` |
| **Email & AI** | `/api/v1/email` | `POST /generate-email`, `GET /ai-context/:leadId`, `POST /ai-contextual-generate`, `POST /ai-batch-contextual-generate`, `POST /generate-batch`, `GET/POST /batch-jobs`, `GET/DELETE /batch-jobs/:jobId`, `POST /update-email`, `GET /get-user-email-history`, `PATCH /update-email-history`, `DELETE /delete-email`, `GET /usage`, `PATCH /:id/mark-sent`, `PATCH /:id/unmark-sent`, `POST /:id/send`, `GET /:id` |
| **Contacts / Leads** | `/api/v1/lead` | `POST /create`, `POST /bulk-create`, `POST /import-job`, `GET /import-jobs`, `GET /import-jobs/:jobId`, `GET /get-user-leads`, `DELETE /delete-lead`, `DELETE /bulk-delete`, `GET /tags`, `POST /bulk-tag`, `GET/POST /categories`, `DELETE /categories/:categoryId`, `POST /:leadId/verify-email`, `POST /:leadId/follow-ups`, `PATCH/DELETE /:leadId/follow-ups/:followUpId`, `GET/PATCH /:leadId` |
| **Smart Lists (Segments)** | `/api/v1/segments` | `GET /`, `POST /`, `POST /preview`, `GET/PATCH/DELETE /:segmentId`, `GET /:segmentId/leads` |
| **Email Accounts (Mailboxes)** | `/api/v1/mailboxes` | `GET /`, `POST /smtp`, `GET /oauth/google/url`, `POST /oauth/google/callback`, `GET /oauth/microsoft/url`, `POST /oauth/microsoft/callback`, `GET/PATCH/DELETE /:id`, `POST /:id/test`, `POST /:id/send` |
| **Campaigns (Sequences)** | `/api/v1/sequences` | `GET/POST /`, `GET /send-jobs`, `GET /send-jobs/stats`, `POST /send-jobs/:id/retry`, `GET /email-events`, `POST /process-now`, `GET/PUT/DELETE /:id`, `PATCH /:id/status`, `PUT /:id/steps`, `POST /:id/enroll`, `GET /:id/enrollments`, `PATCH /:id/enrollments/:enrollmentId` |
| **Inbound Inbox** | `/api/v1/inbound` | Public: `POST /webhook`, `POST /webhook/:mailboxId`; Protected: `GET /`, `GET /stats`, `POST /simulate`, `POST /sync`, `POST /sync/:mailboxId`, `GET /:id`, `PATCH /:id/read`, `POST /:id/classify` |
| **Notifications** | `/api/v1/notifications` | `GET /`, `GET /unread-count`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id` |
| **Payments** | `/api/v1/payment` | `POST /webhook` (raw body signature verification), `GET /plans`, `POST /create-order`, `POST /verify-payment`, `GET /history`, `POST /failure` |
| **Community** | `/api/v1/community` | `GET /templates` |
| **Contact** | `/api/v1/contact` | `POST /new-contact` |

---

## Plans & Usage Limits

Plan configurations live in [`backend/src/config/paymentPlans.ts`](backend/src/config/paymentPlans.ts) and are enforced server-side via [`backend/src/utils/planLimits.ts`](backend/src/utils/planLimits.ts):

| Plan ID | Name | Pricing / Duration | Monthly Email Generations | Revisions per Email | Max Batch Size |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `GETSTARTED` | **Starter Plan** | Free (`forever`) | 10 | 1 | 10 |
| `STARTFREETRIAL` | **Professional Plan** | $15.00 USD / 30 days | 100 | 3 | 50 |
| `ENTERPRISE` | **Enterprise Plan** | Custom | Unlimited | Unlimited | Unlimited |
| `TESTING` | **Developer Testing Plan** *(hidden)* | Internal (`TEST_ACCOUNT_EMAIL` / `DEVELOPER_EMAIL`) | Unlimited | Unlimited | Unlimited |

---

## AI Generation Pipeline

Email generation and contextual drafting use `@google/generative-ai` (`backend/src/config/gemini.ts`, `maxOutputTokens: 2048`, `temperature: 0.3`, `timeout: 20000` ms) with automatic model fallback in order:

1. `gemini-2.5-flash` *(thinking disabled via `thinkingBudget: 0` for fast generation)*
2. `gemini-2.5-flash-lite`
3. `gemini-3.1-flash-lite-preview`

Errors (rate limits, auth errors, model deprecation) are sanitized before reaching the client.

---

## Security & Reliability

- **Authentication**: JWT access & refresh tokens with HTTP-only cookie support, `bcryptjs` password hashing, and Google ID token verification.
- **Credential Encryption**: Mailbox OAuth tokens and SMTP/IMAP credentials are encrypted at rest with **AES-256-GCM** (`iv`, `authTag`, `encryptedData`) and CSRF-protected OAuth state JWTs.
- **HTTP Hardening**: `helmet` CSP headers, strict CORS allowlist (`CLIENT_URL` and local dev ports), `express-rate-limit` on global traffic (`500 req / 10 min`), authentication routes (`20 req / 15 min`), and inbound webhooks (`60 req / 1 min`), plus SSRF validation for external URLs (`ssrfValidator.ts`).
- **Idempotency & Request Tracing**: `requestIdMiddleware` + colorized/JSON request logging and `idempotencyMiddleware` on workspace mutations.

---

## Deployment

Both `Frontend/` and `backend/` include `vercel.json` configurations for deployment on Vercel:
- **Frontend (`Frontend/vercel.json`)**: SPA fallback routing (`/(sign-in|sign-up|generate-email)?` and `/.*` -> `/`). Set `VITE_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` in Vercel Project Settings.
- **Backend (`backend/vercel.json`)**: Routes all traffic to `src/index.ts` via `@vercel/node`.
  - *Note on background jobs:* In serverless deployments where background `setInterval` loops do not stay alive between requests, run `npm run worker` on a persistent Node host (e.g., Render, Railway, or a VM) connected to the same `MONGODB_URI`, or trigger queue execution via `POST /api/v1/sequences/process-now`.
