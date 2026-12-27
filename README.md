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

Set the service origin in exactly one source:

- `src/environments/environment.ts`
- `src/environments/environment.development.ts`
- `src/environments/environment.production.ts`

The default origin is `https://www.summonagent.in`. The Settings page can persist a runtime override in local storage.

## Run

```bash
npm install
npm start
```

Open `http://localhost:4200`.

## Build and test

```bash
npm run build
npm test -- --watch=false
```

The production build uses `environment.production.ts`; the development build uses `environment.development.ts`.
