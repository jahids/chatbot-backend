# Support Chat Backend (Express + TypeScript + MongoDB)

A minimal, production-style backend that brokers LLM access for a Discord-style mobile chat app. It implements the API and behavior specified in `chatbot-assistant-challenge-rn_v2.md`:

- Real LLM integration (OpenAI) via server-side key
- Session + context persistence in MongoDB
- Robust input validation, timeouts, retries, and clean architecture
- Low-latency confirmation path (server-side ticket generation)

## Folder Structure

```
backend/
  src/
    app.ts
    server.ts
    controllers/
      chatController.ts
    middleware/
      errorHandler.ts
    models/
      Session.ts
    routes/
      chatRoutes.ts
    services/
      contextManager.ts
      inputNormalizer.ts
      llmOrchestrator.ts
      responseFormatter.ts
      ticketGenerator.ts
    setup/
      mongoose.ts
    validation/
      schemas.ts
  package.json
  tsconfig.json
  env.example
  README.md
  postman/
    support-chat.postman_collection.json
```

## Requirements
- Node.js 18+
- MongoDB 6+
- An OpenAI API key

## Environment
Copy `env.example` to `.env` and fill values:

```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/support_chat
OPENAI_API_KEY=sk-...
REQUEST_TIMEOUT_MS=10000
MAX_INPUT_CHARS=2000
```

## Install & Run

```
# install
npm install

# dev
npm run dev

# prod build
npm run build && npm start
```

Server will start on `http://localhost:4000`.

## API

### POST /api/chat/session
Initialize a new chat session.

Response
```json
{ "sessionId": "uuid" }
```

### POST /api/chat/message
Send a user message and receive assistant reply.

Request
```json
{
  "sessionId": "uuid",
  "message": "string",
  "context": { "product": null, "issue": null, "urgency": null, "ticketId": null }
}
```

Success Response
```json
{
  "reply": "assistant text",
  "context": { "product": "Mobile App", "issue": "Crashes on upload", "urgency": "high", "ticketId": null },
  "latencyMs": 742
}
```

Confirming Response
```json
{
  "reply": "I’m creating a ticket for Mobile App: crashes on upload (high). Submit now?",
  "context": { "product": "Mobile App", "issue": "Crashes on upload", "urgency": "high", "ticketId": null, "state": "confirming" }
}
```

Completed Response
```json
{
  "reply": "Ticket #T-3847 submitted. We’ll follow up shortly.",
  "context": { "product": "Mobile App", "issue": "Crashes on upload", "urgency": "high", "ticketId": "T-3847", "state": "complete" }
}
```

Error Response
```json
{ "error": "Upstream LLM timeout", "retryAfterMs": 800 }
```

## Architecture

- Input Normalizer: trims, validates, length-guards input
- Context Manager: merges updates, computes next state (`greeting → collecting_* → confirming → complete`)
- LLM Orchestrator: prompts OpenAI (Responses API) with timeout, returns machine-parseable JSON
- Response Formatter: uses context to craft fallback assistant text
- Ticket Generator: creates `T-####` server-side on confirmation
- Persistence: MongoDB `Session` stores `messages`, `context`, `lastLatencyMs`

Sequence per message:
1. Validate and normalize input (Zod + trims + length checks)
2. If current state is `confirming` and user says yes/no, handle locally (no LLM) for low latency
3. Otherwise call OpenAI with timeout; parse JSON result; merge context
4. Persist messages + updated context; return `reply`, `context`, `latencyMs`

## Guardrails
- Max input size (env `MAX_INPUT_CHARS`)
- OpenAI timeout (env `REQUEST_TIMEOUT_MS`) with 503 + `retryAfterMs` on transient errors
- No API keys in client; keys only in server env
- Basic CORS enabled

## Latency & Logging
- Per-turn `latencyMs` is measured around the LLM call and returned in the response
- Minimal server logs on startup and DB connection

## Postman
Import `postman/support-chat.postman_collection.json` and set the `baseUrl` variable.

## Notes
- Streaming is not required; UI should show optimistic/pending indicators client-side
- Cancellation is client-driven (cancel request when user edits/resends)
- Prompt is designed for short JSON-only responses to simplify parsing and state updates

## What’s Next (Improvements)
- Rate limiting + exponential backoff
- Request-level tracing and structured logging
- E2E tests and contract tests for API
- JWT per-session if auth is needed

