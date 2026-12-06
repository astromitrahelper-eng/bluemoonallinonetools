# BLUEMOON CK ENTERPRISES – Multi-Tools Platform

Official Website: https://blumoonckenterprise.org  
Tagline: Your Digital World, All in One Place  
Contact: blumoonckenterprise@gmail.com | Hojai, Assam, India (PIN: 782428)

## Project Structure (Upload all of these to the root of your GitHub repository)

- `index.html` — Entry HTML & SEO metadata
- `package.json` & `bun.lock` — Dependencies & scripts
- `vite.config.ts` & `tsconfig.json` — Vite & TypeScript config
- `server.ts` & `server/` — Express backend, auth, admin & Gemini AI proxy
- `src/` — React frontend, all 100 tools, pages & assets
- `public/` — Static routing rules (`_redirects`) for Cloudflare Pages
- `render.yaml` — One-click Render.com Web Service configuration

## Deploy Option 1: Render.com + Cloudflare (Full Stack — Free Tier)

1. Push all root files and folders above directly to the **root** of your GitHub repository (not inside a subfolder).
2. On **Render.com**, choose **New + → Blueprint** (or **Web Service**) and connect your GitHub repository.
3. Build command: `npm install --include=dev && npm run build`  
   Start command: `npm start`
4. Add environment variables: `GEMINI_API_KEY`, `ADMIN_PASSCODE`, `APP_URL=https://blumoonckenterprise.org`.
5. Add `blumoonckenterprise.org` under **Custom Domains** and point your Cloudflare DNS records (`A` and `CNAME`) with SSL set to **Full (strict)**.

## Deploy Option 2: Cloudflare Pages (Frontend Tools)

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- *(Note: AI-powered tools, user login, contact form storage, and Admin Dashboard require Option 1 Node.js hosting.)*
