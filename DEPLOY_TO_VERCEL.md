# Deploying ELBSLT to Vercel

Since this is a full-stack application with separate `frontend` and `backend` directories, the best approach is to deploy them as **two separate Vercel projects**.

## 1. Deploying the Backend
1.  Push your code to GitHub/GitLab/Bitbucket.
2.  Go to Vercel Dashboard and click **"Add New..."** -> **"Project"**.
3.  Import your repository.
4.  **Configure Project:**
    *   **Root Directory:** click "Edit" and select `backend`.
    *   **Environment Variables:** Add the following:
        *   `MONGODB_URI`: Your MongoDB connection string.
        *   `JWT_SECRET`: Your secret key.
        *   `NODE_ENV`: `production`
5.  Click **Deploy**.
6.  Once deployed, copy the **Deployment URL** (e.g., `https://elbslt-backend.vercel.app`).

## 2. Deploying the Frontend
1.  Go to Vercel Dashboard and add another **"New Project"**.
2.  Import the **same repository**.
3.  **Configure Project:**
    *   **Root Directory:** click "Edit" and select `frontend`.
    *   **Framework Preset:** It should auto-detect "Vite".
    *   **Environment Variables:**
        *   `VITE_API_URL`: Paste the **Backend Deployment URL** you copied earlier (e.g., `https://elbslt-backend.vercel.app`).
        *   **Important:** Do NOT add a trailing slash `/` or `/api` if your frontend code expects the root.
        *   *Check `src/api/axios.js`:* It defaults to appending `/api` if not present?
        *   Actually, `src/api/axios.js` uses `VITE_API_URL` directly.
            *   If you set `VITE_API_URL` to `https://elbslt-backend.vercel.app/api`, then requests will go to `.../api/...`.
            *   Set `VITE_API_URL` to `https://elbslt-backend.vercel.app` if you want Axios to append? No, let's look at the code:
            *   `baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'`
            *   So set `VITE_API_URL` to `https://elbslt-backend.vercel.app/api`.
4.  Click **Deploy**.

## Troubleshooting
*   **CORS Issues:** If the frontend fails to talk to the backend, check the backend logs. You might need to update the `cors` configuration in `backend/src/server.js` to allow the specific frontend domain.
    *   Currently `app.use(cors())` allows all origins, which is fine for testing but check if Vercel blocks it.
*   **Database:** Ensure your MongoDB Atlas IP Access List allows access from anywhere (`0.0.0.0/0`) since Vercel IPs change dynamicallly.
