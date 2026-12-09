# Deployment Guide (Vercel & Render)

## 1. Deploy to Vercel (Recommended for Next.js)
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects **Next.js**:
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
4. Click **Deploy**.

Or deploy directly via CLI:
```bash
npx vercel --prod
```

## 2. Deploy to Render
This repository includes a `render.yaml` Blueprint:
1. Push this repository to GitHub/GitLab.
2. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Connect the repository; Render will use `render.yaml`:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
4. Click **Apply** / **Create Web Service**.
