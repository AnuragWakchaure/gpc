# Gram Panchayat Information Collection Portal

A clean, modern, mobile-first, bilingual (**English & Marathi / मराठी**) web application for collecting structured village details from multiple Gram Panchayats through a single public link. When a Gram Panchayat official completes the 16-step form and clicks **Submit & Save PDF**, the entire form (including embedded photos) is automatically converted into a formatted multi-page A4 PDF document and saved directly on **Cloudinary**—with **no database, no login, and no CAPTCHA required**.

---

## Workflow

1. **Fill the 16-Step Form (`/`)** — Officials enter Gram Panchayat information in English or Marathi and upload supporting images/PDFs directly to Cloudinary. Drafts auto-save locally in the browser while filling.
2. **Convert to PDF & Save on Cloudinary** — On clicking **Submit & Save PDF**, all 16 sections and uploaded image thumbnails are compiled into a clean A4 PDF (`<village>-gram-panchayat-form-<submission-id>.pdf`) and uploaded to Cloudinary with structured metadata (`submission_number`, `gram_panchayat_name`, `village_name`, `district`, `taluka`, `contact_person`, `mobile_number`).
3. **View & Manage PDFs (`/admin`)** — Lists all submitted Gram Panchayat PDFs directly from Cloudinary, supports search/filtering by village/district/taluka/status, inline PDF viewing/downloading, status updates, and Excel summary export (`.xlsx`).

---

## Technology Stack

- **Frontend / Backend**: Next.js 15 (App Router, TypeScript, API Routes)
- **Styling**: Tailwind CSS v4 (Green & White palette)
- **PDF Generation**: Canvas 2D A4 Renderer + `pdf-lib` (supports Marathi Devanagari & English)
- **Storage**: Cloudinary (no database required)
- **Excel Export**: ExcelJS (`.xlsx`)
- **Deployment**: Vercel

---

## Cloudinary Folder Structure

```text
gram-panchayat-portal/
  submissions/
    GP-2026-XXXXXX-XXXX/
      <village>-gram-panchayat-form-gp-2026-xxxxxx-xxxx.pdf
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

---

## Local Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `.env` and fill in your Cloudinary credentials:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_ROOT_FOLDER` (default `gram-panchayat-portal`)
   - `NEXT_PUBLIC_APP_URL`
3. Start development server:
   ```bash
   pnpm dev
   ```
   Open `http://localhost:3000` for the public form and `http://localhost:3000/admin` for the submitted PDFs dashboard.

---

## Deploying to Vercel

1. Push to GitHub and import into Vercel.
2. Add the 5 environment variables from `.env.example` (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_ROOT_FOLDER`, `NEXT_PUBLIC_APP_URL`) in **Vercel Project Settings → Environment Variables**.
3. Deploy — no database setup or migrations required!
4. Check `/api/health` to confirm `{"status":"ok","storage":"cloudinary-configured"}`.
