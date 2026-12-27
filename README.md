# Aurora AI Workspace

An Angular standalone frontend for the Ollama integration API. It provides independent Generate, Chat, Vision, and Settings workspaces with dynamic model discovery, streaming and non-streaming responses, and responsive light/dark themes.

## API contract

The application uses:

- `GET /api/ollama/health`
- `GET /api/ollama/models`
- `GET /api/ollama/models/{modelName}`
- `POST /api/ollama/generate`
- `POST /api/ollama/chat`
- `POST /api/ollama/vision`

The documented schemas are supported through typed request interfaces and tolerant response normalization. Returned `thinking`, `reasoning`, or `analysis` fields are rendered only when the API explicitly provides them.

## Configuration

During development, the default API base URL is empty, so requests go to the
current origin. `proxy.conf.json` forwards `/api/**` to
`https://www.summonagent.in`; change its `target` to use another backend and
restart the development server. This avoids browser CORS restrictions when
using `ng serve`, provided the server environment can reach the backend.

The Settings page can persist a runtime base URL override in local storage.
A saved absolute URL bypasses the development proxy and requires the backend
to allow the frontend origin via CORS. Clear the Settings URL and save it to
restore the development default (or remove `local-llm-api-base-url` from
local storage).

Production builds use the base URL in `src/environments/environment.production.ts`.
The development proxy does not run in production: configure CORS on the API
for the deployed frontend origin, or deploy a same-origin reverse proxy and
configure the production base URL accordingly.

## Run

```bash
npm install
npm start
```

Open `http://localhost:4200`.

The `hosted-git-info` dependency is pinned to `lru-cache` 11.2.6 via an
npm override to avoid a WebContainer module-loading error in StackBlitz.
Other dependencies can continue using their own compatible cache versions.

## Build and test

```bash
npm run build
npm test -- --watch=false
```

The production build uses `environment.production.ts`; the development build uses `environment.development.ts`.
