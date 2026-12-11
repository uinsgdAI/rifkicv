# Rifki Aria Nugraha — Portfolio & Ventures

Personal portfolio website for **Rifki Aria Nugraha** (Bandung, Indonesia), showcasing **Fourseasons**, **Pascal Journey**, **Pascal Academy**, **Numerion**, and interactive mathematics tools.

Built with React, TypeScript (strict), Tailwind CSS, GSAP + ScrollTrigger + Draggable, Lenis, Hono, Cloudflare Workers with Static Assets, Cloudflare D1, Cloudflare R2, and Cloudflare Access.

---

## Two Kinds of Updates

1. **Content updates (no GitHub needed, live in seconds):**
   Open `/admin` to edit trips, gear prices, tutoring packages, testimonials, photos (uploaded directly to R2 as WebP), ventures, and contact settings. Changes save straight to Cloudflare D1 and purge the edge cache automatically.
2. **Design or feature updates (via GitHub):**
   Edit code locally, commit, and `git push` to `main`. Cloudflare Workers Builds compiles (`npm run build`) and redeploys automatically in ~1–2 minutes.

---

## 1. Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (for Node/Express local preview) and `.dev.vars.example` to `.dev.vars` (if testing via `wrangler dev`).
3. Start the local full-stack dev server on port 3000:
   ```bash
   npm run dev
   ```
   This starts Express + the Hono API + local SQLite (`node:sqlite` mirroring D1) + local media storage in `.data/`.
4. Open `http://localhost:3000`.
5. Open `http://localhost:3000/admin` to claim your local admin passcode (first-run setup) and manage content.
6. Run tests & checks:
   ```bash
   npm run lint
   npm test
   npm run test:node
   ```

---

## 2. Creating the GitHub Repo & First Push

1. Create a new repository on GitHub (e.g. `rifki-portfolio`).
2. Initialize git locally and push `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio, ventures, D1 schema, and admin dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/rifki-portfolio.git
   git push -u origin main
   ```
3. To preview changes safely before going live, push to another branch (e.g. `git checkout -b preview-tweaks && git push -u origin preview-tweaks`) — Cloudflare Workers Builds generates a preview URL for non-`main` branches.

---

## 3. Creating the D1 Database, R2 Bucket & Cloudflare Access

1. Log in to Wrangler:
   ```bash
   npx wrangler login
   ```
2. Create the remote D1 database:
   ```bash
   npx wrangler d1 create rifki-portfolio-db
   ```
   Copy the returned `database_id` into `wrangler.jsonc` (`d1_databases[0].database_id`).
3. Apply the schema migration to remote D1 (note: do **not** run `0002_seed_dev.sql` in production unless you want placeholder sample records):
   ```bash
   npx wrangler d1 execute rifki-portfolio-db --remote --file=./migrations/0001_init.sql
   ```
   *(For local Wrangler testing, run `npm run db:migrate:local`.)*
4. Create the R2 bucket for images:
   ```bash
   npx wrangler r2 bucket create rifki-portfolio-media
   ```
5. Set up **Cloudflare Access** (Zero Trust dashboard):
   - Go to **Zero Trust → Access → Applications → Add an application → Self-hosted**.
   - Add two paths (or two apps) for your domain: `/admin*` and `/api/admin*`.
   - Create an **Allow** policy restricted to your email allow-list (e.g. `rfkaryan@gmail.com`).
   - Copy your **Team Domain** (e.g. `https://your-team.cloudflareaccess.com`) and **Application Audience (AUD) Tag**.
   - Store them as Worker secrets/vars:
     ```bash
     npx wrangler secret put TEAM_DOMAIN
     npx wrangler secret put POLICY_AUD
     ```
   - Never put secrets in `wrangler.jsonc` or git.

---

## 4. Connecting the Repo to Cloudflare & First Deploy

In the **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**:
1. Select your GitHub repository (`rifki-portfolio`).
2. Configure **Workers Builds** settings:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
   - **Non-production branch builds**: Enabled (generates preview URLs automatically for feature branches).
3. Click **Save and Deploy**. Every push to `main` now builds and deploys your SPA + Hono Worker automatically.

---

## 5. Attaching a Custom Domain

1. In Cloudflare Dashboard → **Workers & Pages → rifki-portfolio → Settings → Domains & Routes → Add → Custom Domain**.
2. Enter your domain (e.g. `rifkiaria.com`) once your DNS zone is active on Cloudflare.
3. Cloudflare automatically provisions the SSL certificate and DNS records.

---

## 6. How to Add Yourself as Admin

1. Update `ADMIN_EMAILS` in `wrangler.jsonc` (comma-separated emails, e.g. `"rfkaryan@gmail.com,other@example.com"`).
2. Add the same email(s) to your Cloudflare Access **Allow** policy in Zero Trust.
3. Both Cloudflare Access and the Worker's `Cf-Access-Jwt-Assertion` validator enforce this allow-list.

---

## 7. Rolling Back a Bad Deploy

- **Via Cloudflare Dashboard**: Open **Workers & Pages → rifki-portfolio → Deployments**, pick the last healthy version, and click **Rollback to this deployment**.
- **Via Git**: Run `git revert HEAD && git push origin main` so Cloudflare rebuilds the previous commit cleanly.

---

## 8. Restoring a Revision or a D1 Backup

- **Single record mistake (trips, gear, ventures, packages, etc.)**:
  Open `/admin → Revisions`. The last 10 snapshots per record are stored automatically. Click **Restore** on any snapshot to revert immediately.
- **Full D1 database backup & restore**:
  Export a snapshot anytime with:
  ```bash
  npx wrangler d1 export rifki-portfolio-db --remote --output=backup.sql
  ```
  Restore from backup with:
  ```bash
  npx wrangler d1 execute rifki-portfolio-db --remote --file=backup.sql
  ```
