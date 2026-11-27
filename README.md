# CampusConnect AI

> **One Platform. One Campus. Smarter Problem Solving.**

CampusConnect AI is a full-stack Smart Campus SaaS platform that enables university students to report campus problems, analyze issues with Google Gemini AI (with deterministic rule-based fallback), track resolution progress, ask an AI campus assistant grounded in university records, report via location QR codes, and manage Lost & Found listings with university administration.

---

## Key Features

- **Role-Based Authentication & Security:** Student-only registration, JWT authentication, bcrypt password hashing, role-protected routes (`student` / `admin`), and non-hardcoded admin seeding (`seed:admin`).
- **Gemini AI Complaint Analysis (Text & Vision):** Server-side `@google/genai` integration extracting complaint title, short summary, category, priority (`Low`, `Medium`, `High`, `Critical`), suggested department, recommended action, confidence score, and reasoning—plus automatic rule-based fallback on quota/API errors.
- **Complaint Lifecycle & Tracking:** Optional image upload (PNG/JPG/WEBP with MIME + magic-byte validation), unique tracking IDs (`CC-YYYY-XXXXXX`), chronological `ComplaintUpdate` timelines, and admin department/status/comment management.
- **AI Campus Assistant:** Retrieval-grounded chatbot querying MongoDB `CampusInfo` records across 8 campus service categories, with prompt-injection boundaries, 500-character limits, sliding-window rate limiting, and fallback support.
- **Admin Dashboard & Recharts Analytics:** Live MongoDB aggregations for 6 status/priority summary KPIs, 4 timestamp-based performance metrics, 5 Recharts visualizations, and server-side search/filter/sort/pagination.
- **QR-Based Complaint Reporting (Modular Extension):** HMAC-SHA256 signed location QR codes (`VIB 502`, `Computer Lab`, `Library`, `Main Building`, `Washroom`, `Cafeteria`, etc.) that verify and pre-fill locations on scan.
- **Lost & Found (Modular Extension):** Lost/Found reporting with image upload, privacy-safe `Request to Connect` (no email exposure), moderation flagging, admin removal, and optional AI smart matching (strictly marked unconfirmed).

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, MongoDB Atlas (Mongoose), JWT (`jsonwebtoken`), `bcrypt`, `multer`, `qrcode`, `helmet`, `cors`, `morgan`
- **AI:** Google Gemini API via official `@google/genai` SDK (server-side only, free-tier configurable via `GEMINI_MODEL`) + deterministic rule-based fallback
- **Storage:** Pluggable `storageService` abstraction with `LocalStorageProvider` for development

---

## Architecture

```text
project/
├── client/                         # React + Vite + Tailwind CSS frontend (Vercel ready)
│   ├── vercel.json                 # SPA rewrite rule for Vercel
│   ├── .env.example
│   └── src/
│       ├── components/             # Reusable UI primitives, auth guards, Recharts suite
│       ├── context/                # AuthContext (JWT session & role state)
│       ├── layouts/                # PublicLayout, StudentLayout, AdminLayout
│       ├── pages/                  # Lazy-loaded Student, Admin, Auth & QR pages
│       ├── services/               # Axios API clients
│       └── utils/                  # Canonical options & formatters
├── server/                         # Express + Mongoose backend (Render ready)
│   ├── .env.example
│   └── src/
│       ├── config/                 # env.js (multi-origin CORS, AI/DB config), db.js
│       ├── constants/              # Canonical categories, priorities, QR locations
│       ├── controllers/            # Auth, Complaints, AI, Admin, CampusInfo, LostFound
│       ├── middleware/             # JWT auth, RBAC, Multer magic-byte upload, rate limiters
│       ├── models/                 # User, Complaint, ComplaintUpdate, CampusInfo, LostFound
│       ├── modules/                # Isolated optional modules (qr/, lostFound/)
│       ├── routes/                 # Express routers
│       ├── scripts/                # seedAdmin.js, seedCampusInfo.js
│       ├── services/               # ai/ (Gemini + fallback + retriever) & storage/
│       └── utils/                  # AppError, validators, apiResponse
├── render.yaml                     # Render free-tier web service blueprint
├── package.json                    # Root convenience scripts
└── README.md
```

---

## Installation

1. **Prerequisites:** Node.js 20+ (tested on Node v24.21.0), npm, and a free MongoDB Atlas M0 cluster + Google AI Studio free-tier API key.
2. **Install Dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

---

## Environment Variables

Copy the example templates (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### `server/.env`

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Strong random signing key for JWTs | *(32+ char secret)* |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `GEMINI_API_KEY` | Google AI Studio key (backend only) | *(your free-tier key)* |
| `GEMINI_MODEL` | Free-tier Gemini model name | `gemini-2.5-flash` |
| `STORAGE_PROVIDER` | Active storage provider | `local` |
| `UPLOAD_DIR` | Local upload directory | `uploads` |
| `MAX_FILE_SIZE_MB` | Max image upload size in MB | `5` |
| `ADMIN_NAME` | Seeded admin display name (seed script only) | *(set locally to seed)* |
| `ADMIN_EMAIL` | Seeded admin email (seed script only) | *(set locally to seed)* |
| `ADMIN_PASSWORD` | Seeded admin password, min 10 chars | *(set locally to seed)* |

### `client/.env`

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend `/api` URL for production/custom host | `http://localhost:5000/api` |

---

## Database Setup (MongoDB Atlas M0 Free Tier)

1. Create a free **M0** cluster in MongoDB Atlas.
2. Create a database user and allow your development IP (or `0.0.0.0/0` for Render cloud hosting).
3. Paste the connection string into `server/.env` as `MONGODB_URI`.
4. Seed the administrator account and sample campus knowledge base:
   ```bash
   npm --prefix server run seed:admin
   npm --prefix server run seed:campus-info
   ```

---

## Gemini API Setup (Free Tier)

1. Create an API key in Google AI Studio (free tier; no paid billing required).
2. Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-2.5-flash` (or any free-tier model supported by your account) to `server/.env`.
3. **Never** add `GEMINI_API_KEY` to `client/.env` or frontend code.
4. If the key is omitted, invalid, or free-tier quota is exhausted, CampusConnect AI automatically switches to deterministic rule-based fallback and labels the result accordingly.

---

## Local Development & Testing

```bash
# Terminal 1 - Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 - Frontend App (http://localhost:5173)
npm run dev:client
```

Run automated checks:

```bash
# Backend unit, security, AI fallback, and workflow tests
npm run test:server

# Frontend production bundle check
npm run build:client
```

---

## Deployment Guide (Free Tier)

### 1. Backend on Render (`render.yaml`)

1. Push your repository to GitHub (verify `.env` and `server/uploads/` are excluded by `.gitignore`).
2. Create a new **Web Service** (or Blueprint via [`render.yaml`](file:///c:/Users/abhit/Desktop/project/render.yaml)) on Render's free plan with `Root Directory: server`, `Build Command: npm install`, and `Start Command: npm start`.
3. Add environment variables in the Render dashboard (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CLIENT_ORIGIN=https://your-app.vercel.app`).
4. Verify `GET https://<your-render-service>.onrender.com/api/health`.

### 2. Frontend on Vercel (`client/vercel.json`)

1. Import the repository on Vercel with **Root Directory** set to `client`.
2. Framework preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
3. Set environment variable `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`.
4. Deploy. [`client/vercel.json`](file:///c:/Users/abhit/Desktop/project/client/vercel.json) handles client-side SPA routing rewrites.

> **Important Cloud Storage Limitation:** Local disk uploads (`STORAGE_PROVIDER=local` writing to `server/uploads/`) are ephemeral on Render and other free-tier cloud containers—uploaded files are cleared whenever the server restarts or redeploys. For persistent production media hosting, implement a cloud provider inside `server/src/services/storage/` later.

---

## Demo Instructions (Hackathon Walkthrough)

1. Open `http://localhost:5173` and click **Create Student Account** (`/register`) to register a student.
2. Open **Report Issue** (`/student/report`), describe a campus problem (e.g., *"Classroom projector in VIB 502 shows no signal"*), optionally attach an image, and click **Analyze with Gemini AI**.
3. Review/edit the extracted suggestions and click **Confirm & Submit** to receive a tracking ID (`CC-YYYY-XXXXXX`).
4. Sign out and sign in at `/login` with your seeded administrator credentials.
5. Inspect the live KPIs and Recharts graphs on `/admin/dashboard`, filter/sort complaints on `/admin/complaints`, open the ticket, assign a department, update status (`Assigned` → `In Progress` → `Resolved`), and add an official comment.
6. Sign back in as the student to view the updated status timeline and remarks in `/student/complaints`, test the **AI Campus Assistant** (`/student/assistant`), scan/open a signed QR URL from `/admin/qr-codes`, and test **Lost & Found** (`/student/lost-found`).

---

## Known Limitations

- **Ephemeral Cloud Uploads:** Local disk storage is suitable for development and hackathon demos; files in `server/uploads/` do not persist across cloud container restarts.
- **Free-Tier Quotas & Cold Starts:** Google AI Studio free-tier quotas apply per minute/day (rule-based fallback handles exhaustion gracefully), and Render's free tier spins down after inactivity.
- **In-Memory Rate Limiter:** Rate limiting uses process memory (per server instance) rather than Redis.
- **Environment Verification Scope:** Automated backend tests validate Express routes, JWT, bcrypt, Multer, rate limiters, CORS, QR tokens, and AI fallbacks using in-memory Mongoose stubs and mocked `@google/genai` responses when `.env` credentials are absent.
