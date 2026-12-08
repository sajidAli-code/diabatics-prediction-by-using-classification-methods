# Deployment Guide (Vercel + Free FastAPI Hosting)

This guide walks through deploying the full-stack Diabetes Risk Prediction application for free:
- **Frontend (Next.js)** → **Vercel** (Hobby / Free tier)
- **Backend (FastAPI + scikit-learn)** → **Render** (Free Web Service) *or* **Koyeb** (Free Web Service)

> **Why host FastAPI separately from Vercel?**
> `scikit-learn`, `scipy`, and `numpy` together can exceed Vercel's 250 MB uncompressed Python Serverless Function limit. Hosting FastAPI on Render or Koyeb keeps the ML pipeline fast and avoids bundle-size failures while Next.js runs natively on Vercel.

---

## Prerequisites

1. A **GitHub** account.
2. A **Vercel** account ([vercel.com](https://vercel.com), sign in with GitHub).
3. A **Render** account ([render.com](https://render.com), sign in with GitHub) — or **Koyeb** ([koyeb.com](https://www.koyeb.com)).

---

## Step 1: Push Your Code to GitHub

1. Make sure there is **no nested `.git` folder** inside `frontend/` (if `frontend/.git` exists, delete it so the entire project pushes as one repository).
2. From the project root folder, initialize Git and push to a new GitHub repository:

```powershell
git init
git add .
git commit -m "Initial commit: Diabetes Risk Prediction FastAPI + Next.js platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

> Confirm that `backend/artifacts/diabetes_pipeline.joblib` and `backend/artifacts/model_metadata.json` are committed so the deployed backend has the trained model ready on startup.

---

## Step 2: Deploy the FastAPI Backend (Free on Render)

### Option A: Render Free Web Service (Recommended)

1. Log in to [Render](https://dashboard.render.com) and click **New +** → **Web Service**.
2. Connect your GitHub repository.
3. Configure the service settings:
   - **Name**: `diabetes-risk-prediction-api` (or any name you prefer)
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type**: **Free**
4. Under **Environment Variables**, add:
   - `PYTHON_VERSION` = `3.12.10`
   - `ALLOWED_ORIGIN_REGEX` = `https://.*\.vercel\.app`
   - `ALLOWED_ORIGINS` = `http://localhost:3000` *(you will append your exact Vercel URL here in Step 4)*
5. Under **Advanced** → **Health Check Path**, set `/health`.
6. Click **Create Web Service** and wait for the build to finish.
7. Copy your live Render URL, for example:
   `https://diabetes-risk-prediction-api.onrender.com`
8. Verify it in your browser by opening:
   `https://diabetes-risk-prediction-api.onrender.com/health`
   It should return:
   ```json
   {"status":"ok","model_loaded":true}
   ```

> **Note on Render Free Tier**: Free Render services spin down after 15 minutes of inactivity and take ~30–50 seconds to wake up on the first request.

### Option B: Alternative Free Backend — Koyeb

If you want a free backend that can also deploy directly from GitHub:
1. Log in to [Koyeb](https://app.koyeb.com) → **Create Web Service** → **GitHub**.
2. Select your repository and set **Work directory** to `backend`.
3. Choose **Buildpack** (Python) with:
   - **Run command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Port**: `8000` (or `$PORT`)
   - **Instance**: **Free**
4. Add environment variables:
   - `ALLOWED_ORIGIN_REGEX` = `https://.*\.vercel\.app`
   - `ALLOWED_ORIGINS` = `http://localhost:3000`
5. Deploy and copy the `https://<app-name>.koyeb.app` URL.

---

## Step 3: Deploy the Next.js Frontend on Vercel (Free)

1. Log in to [Vercel](https://vercel.com/new) and click **Add New…** → **Project**.
2. Import your GitHub repository.
3. In **Configure Project**:
   - **Framework Preset**: `Next.js` (auto-detected)
   - **Root Directory**: click **Edit** and select `frontend`
   - Leave **Build Command** (`npm run build`) and **Output Directory** as defaults.
4. Expand **Environment Variables** and add:
   - **Name**: `NEXT_PUBLIC_API_URL`
   - **Value**: `https://diabetes-risk-prediction-api.onrender.com` *(your exact Render or Koyeb URL from Step 2, with **no trailing slash**)*
5. Click **Deploy**.
6. Once complete, Vercel gives you a live URL such as:
   `https://diabetes-risk-dashboard.vercel.app`

---

## Step 4: Lock Down Production CORS

1. Copy your live Vercel URL (`https://<your-app>.vercel.app`).
2. In your backend host (**Render** → **Environment**):
   - Update `ALLOWED_ORIGINS` to:
     `https://<your-app>.vercel.app,http://localhost:3000`
   - Keep `ALLOWED_ORIGIN_REGEX` = `https://.*\.vercel\.app` if you want Vercel preview deployments to work too, or remove it if you only want your production domain allowed.
3. Save changes (Render will redeploy automatically in ~1 minute).

---

## Step 5: Post-Deployment Verification Checklist

1. **Backend Health**: Visit `https://<your-backend-url>/health` → confirms `{"status":"ok","model_loaded":true}`.
2. **Backend Docs**: Visit `https://<your-backend-url>/docs` → Swagger UI loads with `/health`, `/model-info`, `/analytics`, and `/predict`.
3. **Frontend Live Status**: Open `https://<your-app>.vercel.app` → top telemetry strip shows **`API Connected`** and **`81.0% · F1 80.1%`**.
4. **Prediction Test**: Click **High-Risk Sample** → **Predict Diabetes Risk** → confirms **`Positive · High Risk`** and probability percentage return cleanly.
5. **Insights Page**: Click **Model & Data Insights** in the header → confirms charts, 9×9 correlation heatmap, ROC curves, and **`Live API`** badge load with zero console/CORS errors.

---

## Troubleshooting

- **`API Unreachable` on Vercel**:
  - If using Render Free Tier, wait ~40 seconds and refresh once while the container wakes from sleep.
  - Double-check `NEXT_PUBLIC_API_URL` in Vercel has **no trailing slash** and uses `https://` (redeploy Vercel after changing `NEXT_PUBLIC_*` env vars, as Next.js inlines them at build time).
- **CORS Error in Browser Console**:
  - Verify `ALLOWED_ORIGINS` on Render/Koyeb matches your exact `https://<your-app>.vercel.app` origin (no trailing slash).
