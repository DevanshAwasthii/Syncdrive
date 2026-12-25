# SyncDrive web app

The React + Vite frontend lives beside the Spring Boot backend. From this directory:

```sh
npm install
npm run dev
```

In development, Vite proxies `/api/v1` to `http://localhost:8080`, matching the backend context path. Set `VITE_API_BASE_URL` when deploying the frontend separately.

The app uses the existing `/auth` and `/files` APIs. Rename, trash listing, version listing/restoration, quota, profile settings, and sync-activity endpoints are not present in the backend; the UI labels these as unavailable instead of mocking responses. The local sync agent is not part of this web app.
