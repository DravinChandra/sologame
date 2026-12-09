# SOLO SYSTEM — Gemini AI module

This package adds a modular AI layer. It does not replace your existing auth, quest, penalty, research, or avatar code.

## 1. Install server packages

Open a terminal in `solo/server`:

```powershell
npm install @google/genai express-rate-limit
```

This implementation uses Google's official `@google/genai` SDK and the `gemini-2.5-flash` model by default. You can override the model using `GEMINI_MODEL` in `.env`.

## 2. Add your secret to server/.env

```env
GEMINI_API_KEY=PASTE_YOUR_AI_STUDIO_KEY_HERE
GEMINI_MODEL=gemini-2.5-flash
```

Get an API key from Google AI Studio. Do not put this key in `client/.env`, React code, GitHub, or screenshots. Ensure `server/.env` is in `.gitignore`.

Do not share the key in ChatGPT or with anyone. If it has been exposed, revoke it and create another one. Check current usage limits and pricing in Google AI Studio before using the API.

## 3. Copy files

Copy the files in this package into the matching paths in your project:

- `server/src/models/AIConversation.js`
- `server/src/services/aiService.js`
- `server/src/routes/ai.js`
- `client/src/components/AICenter.jsx`
- `client/src/components/ai-center.css`

Create the `services` folder if it does not exist.

## 4. Mount the protected route in server/src/index.js

Add this import beside your other route imports:

```js
import aiRoutes from './routes/ai.js';
```

After `app` is created and after your existing `protect` middleware is imported/available, add:

```js
app.use('/api/ai', protect, aiRoutes);
```

IMPORTANT:
- Use the same `protect` middleware that already protects `/api/quests`, `/api/research`, and other private routes.
- If your app already has a `/api` router, mount `aiRoutes` inside that router with the same auth middleware instead.
- Do not add a second conflicting `/api/ai` mount.
- `protect` must set `req.user` to the authenticated account. The route supports `req.user._id`, `req.user.id`, or `req.user.userId`.

## 5. Add AI tab to client/src/App.jsx

Add this import:

```jsx
import AICenter from './components/AICenter.jsx';
```

Inside your `body` function, add this before the Research / Consequences branches:

```jsx
if (tab === 'AI') {
  return <AICenter d={d} say={say} onRefresh={load} />;
}
```

Add `AI` to your navigation array:

```jsx
{['Dashboard', 'Quests', 'AI', 'Avatar', 'Character', 'Research', 'Consequences'].map((t) => (
```

Keep the rest of your existing App.jsx code.

## 6. Restart both servers

Backend terminal (`solo/server`):

```powershell
npm run dev
```

Frontend terminal (`solo/client`):

```powershell
npm run dev
```

Open SOLO SYSTEM, log in, and select the AI tab.

## 7. API endpoints

All endpoints require your existing bearer-token `protect` middleware:

- `GET /api/ai/history`
- `POST /api/ai/chat` body: `{ "message": "...", "context": { ... } }`
- `POST /api/ai/quests` body: `{ "goal": "...", "availableMinutes": 60, "context": { ... } }`
- `POST /api/ai/analyze` body: `{ "context": { ... } }`

The AI Quest Generator returns suggestions. The user must click **Add to my quests**, which calls your existing `POST /api/quests` endpoint. The AI does not directly award XP or change levels.

## 8. Verify

If AI returns `401`, check that `protect` sets `req.user` and the frontend stores the same bearer token used by your other API calls.

If AI returns `503`, check `GEMINI_API_KEY` in `server/.env`, then restart the backend.

If AI returns `502`, check backend terminal output, model availability, API quota, and Google AI Studio usage.

If the quest add action fails, compare the payload in `AICenter.jsx` with the exact validation/schema in your existing `server/src/routes/quests.js`. In particular, this integration sends `title`, `difficulty`, `attr`, `minutes`, `criteria`, and `deadline`.

## Notes

- Chat history is stored in MongoDB in `AIConversation`.
- The route has a per-process rate limit of 20 AI requests per 15 minutes.
- Context sent to Gemini is deliberately limited to level, XP, streak, attributes and a small list of quest summaries.
- Do not send passwords, API keys, private notes, or other secrets to the AI.
- AI responses are suggestions, not authoritative decisions. Your backend remains the source of truth for XP, levels, penalties and quest completion.
