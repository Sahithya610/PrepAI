# PrepAI Developer Workbench

Start the existing FastAPI backend from the repository root using its configured Python environment.

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

In a second terminal, run the following from the repository root.

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000. This origin matches the existing FastAPI CORS configuration. Use Node 24 or a compatible Vite runtime.

## Practice

Try a question on the landing page. Choose Save draft and register or log in. Start the suggested session to keep your draft. You can also create a session from the dashboard and choose a question or write your own. The selected difficulty sets the initial prompt. Other questions in that role are available in the same session.

The API saves sessions and answers and requests AI feedback. The frontend stores the bearer token in session storage. Because the API has no history endpoint, feedback history and drafts live in local storage by user ID. They remain on the device after logout. Avoid sensitive text on shared computers. Clear local history in History or remove site data for all local storage. Deleting a session also deletes its questions on the server.

## Build and check

Run `npm run build` to type-check and generate `dist/`. For another API origin, set `VITE_API_URL` in `frontend/.env.local` and rebuild. Never put secrets in frontend environment variables. The API must allow the deployed site origin. Configure the web host to serve index.html for client-side routes.

With the default dev server running, run `npm test` to check the workflow at desktop and mobile sizes using mocked API responses. The test uses Chrome and defaults to the Windows installation path. Set `CHROME_PATH` for another location.

