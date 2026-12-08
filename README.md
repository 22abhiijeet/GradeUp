# E-Learning GradeUp
*Learn Smarter. Prepare Better. Grade Up.*

React (Vite, Tailwind, Framer Motion) + Express + MongoDB Atlas + Cloudinary. Students browse, preview and download Notes and PYQs without an account; contributors upload; admins moderate.

> **Status:** the source was written without network access, so `npm install`, the build, the unit tests and the real Cloudinary/Google/Atlas flows have **not been executed yet**. Server files pass `node --check`. Expect to fix small issues on first run; see "Known limits" at the bottom.

## Architecture
- `client/`: Vite + React 18 (JSX), Tailwind 3, Framer Motion, react-hook-form + zod, react-pdf viewer. In dev, Vite proxies `/api` to the server.
- `server/`: Express 4 (ESM), Mongoose, zod validation, helmet, CORS allow-list, rate limits.
- **Auth:** JWT in an HttpOnly cookie (7 days). Role and status are read from MongoDB on every request, never from the token. CSRF is blocked by requiring an `X-Requested-With: gradeup` header on every non-GET request plus the CORS allow-list. Passwords use bcrypt (`bcryptjs`, cost 12). Google sign-in verifies the ID token server-side (signature, expiry, audience).
- **File privacy:** every file is uploaded to Cloudinary as `type: private`. Nothing is reachable by a public URL. The API streams a file only if the resource is `published` (public route), or the caller is an admin / the owner (admin and contributor routes). Pending and rejected files are therefore never public.
- **Search:** server-side, validated params, case-insensitive escaped-regex match over title, description, tags, semester, year, department name and subject name. Public queries are always restricted to `published` resources in active departments/subjects.
- **Moderation:** approve/reject are atomic (`findOneAndUpdate` on `status: pending`), so two admins can't both win; every action is written to `ModerationLog`.

## Windows 11 setup (PowerShell)
1. Install **Node.js 20 LTS** and **VS Code**. Check: `node -v`.
2. Open the folder: `cd path\to\e-learning-gradeup; code .`
3. Install everything: `npm install; npm run install:all`
4. **MongoDB Atlas:** create a free M0 cluster, a database user, and under *Network Access* allow your IP. Copy the connection string (add a database name, e.g. `.../gradeup?retryWrites=true&w=majority`).
5. **Cloudinary:** create a free account; from the dashboard copy Cloud name, API Key, API Secret. (If PDFs fail to deliver, check *Settings → Security → PDF and ZIP files delivery* on your Cloudinary account.)
6. **Google (optional):** Google Cloud Console → APIs & Services → Credentials → *OAuth client ID* → Web application. Add Authorized JavaScript origins `http://localhost:5173` (and your deployed client URL). Copy the client ID.
7. Create env files:
   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # paste as JWT_SECRET
   ```
   Fill `server\.env` (MONGODB_URI, JWT_SECRET, CLOUDINARY_*, optional GOOGLE_CLIENT_ID, ADMIN_BOOTSTRAP_EMAIL) and, if using Google, `VITE_GOOGLE_CLIENT_ID` in `client\.env`.
8. Seed departments/subjects (safe to re-run): `npm run seed`
9. Start: `npm run dev`, then open http://localhost:5173
10. **First admin:** register on the site with the email you put in `ADMIN_BOOTSTRAP_EMAIL`, then run `npm run make-admin`. It refuses to run once any admin exists. Log out and in again; an **Admin** link appears.

## Environment variables
| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string (required) |
| `JWT_SECRET` | ≥32 random chars, signs login cookies (required) |
| `CLIENT_URL` | Comma-separated allowed browser origins (CORS) |
| `COOKIE_SAMESITE` | `lax` same-site / local; `none` when client and API are on different sites (needs HTTPS) |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | Server-side storage credentials. Never put these in `client/` |
| `GOOGLE_CLIENT_ID` | Server-side audience for Google token verification (optional) |
| `ADMIN_BOOTSTRAP_EMAIL` | Account promoted by `npm run make-admin` |
| `MAX_FILE_SIZE_MB` | Upload limit, default 15 (the dropzone hint in `FileDropzone.jsx` is `MAX_MB`; change both) |
| `VITE_API_URL` | Client API base (`/api` in dev; full URL in production) |
| `VITE_GOOGLE_CLIENT_ID` | Public Google client ID for the button |

## Manual end-to-end test
1. Home → *Explore Resources* → Notes → CSE → Java Programming: empty state at first.
2. Register a student, **Upload Material** with a PDF titled e.g. `IMG_2026_final2.pdf`. Dashboard shows **Pending**; `/search?q=java` does not list it.
3. Log in as admin → *Pending approvals* → **Review**. PDF previews. Change the title to `Java Programming Unit 2 Notes`, **Approve & publish**.
4. Public: the subject page and search for `java` now show it with a **NOTES** badge. Preview and Download work while logged out.
5. Repeat with category PYQ. Reject another upload with a reason; the student sees the reason and the public cannot open it (`/api/resources/<id>` → 404).
6. As a student, `GET /api/admin/dashboard` → 403.

## Tests
`npm test` (Vitest) covers validation, mass-assignment protection, file-signature checks (PDF/PNG accepted, MP4 and extension mismatches rejected), the auth/role middleware (including a forged admin JWT), the CSRF guard and the HTTP surface. Database-backed integration tests (approve/reject/search against Mongo) are **not** included.

## Deployment
Client → Vercel/Netlify (`npm run build` in `client`, set `VITE_API_URL`, add an SPA rewrite to `index.html`). Server → Render (`npm start`), set all env vars, `NODE_ENV=production`, `CLIENT_URL` = your client origin, `COOKIE_SAMESITE=none` if on different sites. Add the deployed client origin in Google Cloud.

## Known limits / not implemented
- No password-reset or email verification, no refresh tokens (single 7-day cookie), no contributor-side editing, bookmarks or download counts.
- Search uses indexed filters plus case-insensitive regex, which is fine for thousands of resources but not a full-text engine.
- No Docker Compose file. Unverified against a live Cloudinary account (private PDF delivery as `image` resource type depends on your account's PDF delivery setting).
