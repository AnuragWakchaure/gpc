# Gram Panchayat Information Collection Portal

A clean, modern, mobile-first, bilingual (**English & Marathi / मराठी**) web application for collecting structured village profiles, elected representative records, infrastructure details, schemes, documents, and media from 100+ Gram Panchayats through a single public link, with a centralized Admin Dashboard for review, approval, corrections, and Excel export.

---

## Key Features

### Public Information Collection Portal (`/`)
- **Single Shareable URL** — No login required for Gram Panchayat officials.
- **16-Step Guided Form** — Covers Basic Info, Representatives & Staff, Village History, Demographics, Infrastructure, Education, Healthcare, Government Schemes, Development Works, Agriculture & Economy, Religious & Tourist Places, Awards, Media & Social Links, Citizen Services, Helplines, and Final Declaration.
- **Bilingual Support** — Instant toggle between **English** and **Marathi (मराठी)** across labels, navigation, and feedback messages.
- **Save Progress & Resume** — Generates a unique Submission ID (`GP-YYYY-XXXXXX-XXXX`) and secure Resume Code (`XXXX-XXXX-XXXX`) so officials can save drafts and resume anytime, or update submissions when corrections are requested.
- **Direct Signed Cloudinary Uploads** — Supports JPG, JPEG, PNG, WEBP (up to 5 MB) and PDF (up to 10 MB) with SHA-256 duplicate prevention, server-side ownership verification, and private/authenticated storage for sensitive documents.
- **Anti-Spam Protection** — Built-in HMAC-signed math/SVG CAPTCHA (plus optional Cloudflare Turnstile), honeypot trap, and IP rate limiting.

### Centralized Admin Dashboard (`/admin`)
- **Admin Login** (`/admin/login`) — `bcryptjs` hashed passwords with HTTP-only JWT session cookies.
- **Dashboard Overview** (`/admin`) — Live stats for Total, Pending, Under Review, Approved, Rejected, and Correction Requested submissions.
- **All Submissions** (`/admin/submissions`) — Search by village, GP name, ID, or contact; filter by District, Taluka, and Status; **Export to Excel (`.xlsx`)** with 3 structured worksheets.
- **Submission Details** (`/admin/submissions/[id]`) — View all 16 sections, preview & download files, update status, request corrections with remarks, and review the full audit history.
- **Uploaded Documents** (`/admin/documents`) — Search, filter, preview, and download uploaded images and PDFs across all Gram Panchayats.
- **Settings** (`/admin/settings`) — Copy the public portal link, change passwords, and manage admin users (`SUPER_ADMIN`).

---

## Technology Stack

- **Frontend / Backend**: Next.js 15 (App Router, TypeScript, API Routes)
- **Styling**: Tailwind CSS v4 (Green & White palette)
- **Database & ORM**: PostgreSQL + Prisma ORM
- **Media Storage**: Cloudinary (signed direct uploads & authorized delivery URLs)
- **Excel Export**: ExcelJS (`.xlsx`)
- **Deployment**: Vercel

---

## Cloudinary Folder Structure

Uploads are organized automatically per submission and section:

```text
gram-panchayat-portal/
  submissions/
    GP-2026-XXXXXX-XXXX/
      village-profile/
      officials/
      infrastructure/
      education/
      healthcare/
      development-works/
      tourism/
      gallery/
      documents/
```

Asset names follow `<village-slug>-<descriptor>-<unique-hex>` (e.g., `shirpur-gram-panchayat-logo-a1b2c3d4`). Sensitive documents (declarations, citizen charters, helpline files) use `authenticated` delivery mode and are served exclusively via `/api/files/[fileId]` after verifying admin session or valid submission resume token.

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 20+ and `pnpm`
- PostgreSQL 14+ (local or cloud such as Neon / Supabase / RDS)
- A Cloudinary account

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` & `DIRECT_URL`: PostgreSQL connection strings
- `AUTH_SECRET` & `CAPTCHA_SECRET`: 32+ character random secrets
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Server-side Cloudinary credentials (never exposed to the client)
- `ADMIN_SEED_NAME`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`: Initial Super Admin credentials

### 4. Create Database Tables & Seed Admin User
```bash
pnpm db:generate
pnpm prisma migrate dev --name init
pnpm db:seed
```

### 5. Run Development Server
```bash
pnpm dev
```
Open `http://localhost:3000` for the public form and `http://localhost:3000/admin/login` for the Admin Dashboard.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add a managed PostgreSQL database (e.g., Neon, Supabase, or Vercel Postgres) and set `DATABASE_URL` and `DIRECT_URL` in Vercel Project Settings → Environment Variables.
3. Add `AUTH_SECRET`, `CAPTCHA_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_ROOT_FOLDER`, and `NEXT_PUBLIC_APP_URL`.
4. Optionally configure `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` for Cloudflare Turnstile.
5. For the initial database migration and admin seed, run locally against your production `DATABASE_URL` / `DIRECT_URL` (or in your CI/CD release step):
   ```bash
   pnpm db:deploy
   pnpm db:seed
   ```
6. **Important**: Immediately log into `/admin/login` and change the default seeded admin password in **Settings**.
