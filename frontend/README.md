# KUI Informatics Club frontend

React, TypeScript and Vite frontend for the KUI Club website and member workspace. The frontend calls the Laravel API; the API reads and writes the MySQL database.

## Run locally

Requirements: Node.js 20+, PHP and Composer, and MySQL with the `kui_club` database imported from `../backend/database/kui_club_db.sql`.

1. Configure `backend/.env` with the local database connection and run `php artisan serve --host=127.0.0.1 --port=8000` from `backend/`.
2. Copy `.env.example` to `.env` in this folder if needed. Set `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`.
3. Run `npm install` and `npm run dev` from `frontend/`.
4. Open the Vite URL, normally `http://127.0.0.1:5173`.

In development, Vite proxies `/api/v1` requests to the origin in `VITE_API_BASE_URL`. The API base path is `/api/v1`; `/api/status` is the backend health endpoint. For a separately hosted production frontend, set `VITE_API_BASE_URL` to the deployed API root and configure the backend's `CORS_ALLOWED_ORIGINS` to include the frontend origin.

## API integration

`src/api/client.ts` provides the shared fetch client, response envelope handling, bearer token attachment, and API errors. `src/api/endpoints.ts` maps frontend operations onto the Laravel routes. The API schema and route definitions are in `../backend/docs/openapi.yaml` and `../backend/routes/api.php`.

The frontend includes public pages and an authenticated `/app` workspace. Protected operations require an access token and are authorized by the backend. Registration, profiles, resources, projects, project ideas, forums, groups, events, notifications, membership, moderation and administration use API operations where provided. Some public showcase and preview interactions still use local sample data; they are not persisted to MySQL.

Create a production build with `npm run build`.
