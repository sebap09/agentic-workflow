# Agentic Workflow: AI-assisted customer complaint handling

A showcase of how LLM agents can be built into a real back-office process. Incoming customer complaint emails are read and structured by an AI agent. A second agent looks up the order and customer, then proposes three next steps for a human agent to approve.

The repository is a monorepo with a mock e-commerce backend, a workflow backend, and a React backoffice UI. It is included to demonstrate design, not as a deployable product.

## What it demonstrates

- **Structured extraction.** A data-extraction agent turns free-text email into a typed record (order number, urgency, customer details, issue summary). Output is validated with Zod through the Anthropic SDK's structured output support.
- **Tool use.** The assistant agent is given two tools, `fetchOrderDetailsTool` and `fetchCustomerDetailsTool`, and decides which to call. A small loop in the shared client (`packages/shared/src/anthropic-client.ts`) executes tool calls and returns results or errors to the model until it produces a final answer.
- **Business rules in prompts.** Next-step recommendations depend on loyalty tier and order value. These rules live in versioned YAML prompt files (`packages/agentic-workflow/src/prompts/`), not in code.
- **Human in the loop.** The agent never acts on the customer's behalf. It writes suggestions and the complaint moves to `AWAITING_HUMAN_INPUT` for a person to decide.
- **Asynchronous queue with failure handling.** Complaints are queued in SQLite and processed by a background loop. A failed item is marked `FAILED` so it cannot block the queue, and the loop backs off after errors.

## Architecture

```
 Mailbox (frontend)                          Backoffice Console (frontend)
        │ POST complaint                               ▲ GET composed complaints
        ▼                                              │
 ┌─────────────────────────────┐              ┌────────┴─────────────────────┐
 │ Workflow API (port 3000)    │◄─────────────│ reads SQLite + order/customer│
 │                             │              └──────────────────────────────┘
 │  1. Save email              │
 │  2. Extraction agent ───────┼──► Anthropic API
 │  3. Save complaint + queue  │
 │                             │
 │  Queue worker (background)  │
 │  4. Assistant agent ────────┼──► Anthropic API
 │     ├─ fetch order  ────────┼──┐
 │     └─ fetch customer ──────┼──┤
 │  5. Save suggestions        │  │
 │     status → AWAITING_HUMAN │  │
 └─────────────────────────────┘  │
                                  ▼
                    ┌──────────────────────────────┐
                    │ Mock e-commerce (port 4000)  │
                    │ orders, customers,           │
                    │ AI-generated complaint emails│
                    └──────────────────────────────┘
```

### Packages

| Package | Role |
| --- | --- |
| `packages/agentic-workflow` | Workflow API. Extraction and assistant agents, tools, SQLite queue, background worker. |
| `packages/shared` | Anthropic client wrapper with the tool-use loop, logger, YAML prompt loader. |
| `packages/mock-ecommerce` | Mock store API with orders and customers. Also generates realistic complaint emails with an agent. |
| `packages/frontend` | React backoffice UI: home page, mailbox, and backoffice console. |
| `collection/` | API request collection for the workflow and mock services. |

## Running it

The project is not set up for production. Running it locally requires an Anthropic API key and Node.js 22 or later (it uses the built-in `node:sqlite` module).

```bash
npm install                                     # installs all workspaces

cp packages/agentic-workflow/.env.template packages/agentic-workflow/.env
cp packages/frontend/.env.template packages/frontend/.env
# set ANTHROPIC_API_KEY in packages/agentic-workflow/.env

npm run dev              # workflow API on http://localhost:3000
npm run mock-ecommerce   # mock store API on http://localhost:4000
npm run frontend         # UI on http://localhost:5000
```

The mock store reads environment variables from the shell and does not load `.env` files. To generate complaints, export `ANTHROPIC_API_KEY` in the shell that runs `npm run mock-ecommerce`.

### Configuration

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | workflow `.env`, shell for mock | none | Anthropic API key |
| `PORT` | workflow, mock | `3000` / `4000` | Port of the API |
| `CORS_ORIGIN` | workflow, mock | `http://localhost:5000` | Frontend origin allowed by CORS |
| `DB_PATH` | workflow | `packages/agentic-workflow/data/app.db` | SQLite file location |
| `VITE_BACKEND_BASE_URL` | frontend `.env` | `http://localhost:3000` | Workflow API URL |
| `VITE_MOCK_ECOMMERCE_URL` | frontend `.env` | `http://localhost:4000` | Mock store URL |

## Project status

- No automated tests yet.
- The app has not been deployed. Authentication and authorization are not implemented; the backoffice is open.
- Customer data in the mock is fictional.