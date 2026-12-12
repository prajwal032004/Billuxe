<div align="center">
  <a href="https://billuxe-website.vercel.app/">
    <img src=".github/banner.png" alt="Billuxe — A beautiful way to get paid" width="100%" />
  </a>

  <br /><br />

  <h1>Billuxe</h1>
  <p>
    <strong>A beautiful way to get paid.</strong><br />
    Local-first invoice studio with 60 editable templates, live GST arithmetic, 153 currencies, and print-ready PDFs — all in your browser.
  </p>

  <p>
    <a href="https://billuxe-website.vercel.app/">Live Website</a>
    &nbsp;·&nbsp;
    <a href="https://billuxe-website.vercel.app/templates">Browse 60 Templates</a>
    &nbsp;·&nbsp;
    <a href="https://billuxe-website.vercel.app/app/dashboard">Open Studio</a>
  </p>
</div>

---

## Overview

**Billuxe** is a browser-native billing and document studio built with Next.js, React, and TypeScript. Every invoice, quotation, client record, template customization, and custom font stays on your device in IndexedDB — no account, no cloud lock-in, and offline-ready as an installable PWA.

## Features

### 7 Documents, One Trail
Create and convert documents without re-typing a single line:
- **Proposals** → Pitch scope, timeline, and price
- **Estimates** → Share rough project costs
- **Quotations** → Fix pricing with validity dates
- **Purchase Orders** → Order materials and track vendors
- **Invoices** → Bill clients with UPI QR codes and payment details
- **Receipts** → Confirm recorded payments automatically
- **Credit Notes** → Adjust or credit issued invoices

### 60 Editable Templates & Visual Studio
- **10 design categories**: `Minimalist`, `Corporate`, `Luxury`, `Creative`, `Modern`, `Agency`, `Freelancer`, `Elegant`, `Monochrome`, and `GST`.
- **Visual Template Studio** (`/app/templates/[id]`): Reorder and toggle sections via drag-and-drop (`@dnd-kit`), customize accent/ink/paper palettes, margins, spacing, table columns, cover pages, headers/footers, and watermarks.
- **Self-hosted typography**: Curated `@fontsource` fonts bundled locally in `public/fonts/`, plus a custom dot-matrix display font (**Billuxe Dot**, source in `design/billcraft-dot.fontstudio.json`), and browser upload for custom `.ttf`, `.otf`, `.woff`, and `.woff2` fonts.

### Live GST & 153 Currencies
- **Automatic GST split**: Computes **CGST + SGST** for intra-state supply and **IGST** for inter-state supply based on business GSTIN, client GSTIN, and place of supply.
- **GSTIN validation**: Built-in GSTIN checksum verification and HSN/SAC tax summary tables.
- **Flexible pricing**: Per-line discounts, tax-inclusive or tax-exclusive rates, automatic round-off, and amount-in-words formatting.
- **153 ISO 4217 currencies**: INR by default (with Indian numbering & paise), plus zero-decimal and three-decimal currencies formatted via `Intl`.

### Complete Business Workspace
- **Dashboard & Reports** (`/app/dashboard`, `/app/reports`): Revenue, expenses, profit & loss, GST summaries, receivables aging, and CSV export.
- **Clients, Products & Projects** (`/app/clients`, `/app/products`, `/app/projects`): Client ledgers & statements, HSN-tagged product catalog, and project milestone/budget tracking.
- **Payments & Expenses** (`/app/payments`, `/app/expenses`): Record partial or full payments, issue receipts, and log categorized expenses with input GST.
- **Business Calendar & Numbering** (`/app/calendar`, `/app/settings`): Due dates, renewals, reminders, and custom document prefixes supporting `{YYYY}`, `{YY}`, `{MM}`, and `{FY}` tokens.

### Print-Ready PDFs & Local Backups
- **Exact WYSIWYG PDFs**: Renders the exact preview DOM into vector A4 PDFs (and PNG/JPEG/WebP exports) via headless Chromium (`/api/pdf`), with an automatic client-side `html-to-image` + `jsPDF` fallback when offline or on static hosts.
- **Backup & Restore**: Daily local restore points in IndexedDB plus one-click `.json` full-workspace export and import.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, GSAP (`ScrollTrigger`), Lucide icons |
| **State & Storage** | Zustand, IndexedDB (`src/lib/idb.ts`), Service Worker (`public/sw.js`) |
| **Template Engine** | Custom layout, pagination & tint engine (`src/engine/`), `@dnd-kit` |
| **Export & Media** | `puppeteer-core`, `jspdf`, `html-to-image`, `qrcode`, `fflate`, `sharp` |

---

## Project Structure

```text
├── .github/                  # Repository banner
├── design/                   # Billuxe Dot font source & font files
├── public/
│   ├── fonts/                # Self-hosted @fontsource woff2 fonts + fonts.css
│   ├── icons/                # Generated PWA icons (192, 512, maskable)
│   ├── more/                 # Companion tool previews & favicons
│   └── sw.js                 # Offline service worker
├── scripts/
│   ├── dotfont.mjs           # Generates Billuxe Dot Font Studio project
│   ├── fonts.mjs             # Copies curated @fontsource fonts to public/fonts/
│   ├── icons.mjs             # Renders PNG app/PWA icons from src/app/icon.svg
│   └── og.mjs                # Generates Open Graph images & README banner
├── src/
│   ├── app/                  # App Router pages, /api/pdf, manifest, icons & OG images
│   ├── components/           # Landing story, workspace shell, editor, studio & UI
│   ├── engine/               # Template resolver, DocView, pagination & color tinting
│   ├── lib/                  # GST calc, currencies, docs ledger, PDF export & store
│   └── templates/            # 60 built-in invoice & document template definitions
└── tests/                    # Unit tests for GST calculation, currencies & pagination
```

---

## Getting Started

### Prerequisites
- **Node.js 22+** (required for `--experimental-strip-types` when running unit tests)
- **Chrome / Chromium** (optional, for server-side vector PDF export via `/api/pdf` and regenerating OG images)

### Installation & Development

```bash
git clone https://github.com/prajwal032004/Billuxe.git
cd Billuxe
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run unit tests (`tests/*.test.ts`) |
| `npm run fonts` | Rebuild `public/fonts/` from `@fontsource` packages |
| `node scripts/icons.mjs` | Regenerate PWA and Apple touch icons from `src/app/icon.svg` |
| `node scripts/og.mjs` | Regenerate route Open Graph images and `.github/banner.png` |

---

## Deployment

When deploying (e.g., on Vercel):
- Set `NEXT_PUBLIC_SITE_URL` if using a custom domain so Open Graph metadata resolves to your canonical URL (defaults to `VERCEL_PROJECT_PRODUCTION_URL`, then `https://billuxe-website.vercel.app`).
- For server-side `/api/pdf` rendering on Linux hosts, set `CHROME_PATH` to your Chromium binary (and `CHROME_NO_SANDBOX=1` if required by the container). Otherwise, Billuxe automatically falls back to client-side PDF generation in the browser.

---

## More Free Tools

| | Tool | What it does |
| :---: | --- | --- |
| <img src="public/more/fontstudio.svg" width="24" height="24" alt="" /> | [**Font Studio**](https://fontstudio-website.vercel.app/) | Turn your handwriting into a real font |
| <img src="public/more/postcraft.svg" width="24" height="24" alt="" /> | [**Postcraft**](https://postcraft-plum.vercel.app/) | Compose and send polished HTML email |
| <img src="public/more/utilio.svg" width="24" height="24" alt="" /> | [**Utlio**](https://utilio-six.vercel.app/) | 1,500+ private tools for PDFs, images and text |
| <img src="public/more/crawlora.svg" width="24" height="24" alt="" /> | [**Crawlora**](https://crawlora-website.vercel.app/) | Audit a website for SEO, speed and accessibility |
| <img src="public/more/compress.svg" width="24" height="24" alt="" /> | [**Compress Studio**](https://compress-studio-pi.vercel.app/about) | Compress images and videos in your browser |

---

<p align="center">
  Made by <strong>Prajwal</strong> · <a href="https://billuxe-website.vercel.app/">billuxe-website.vercel.app</a>
</p>
