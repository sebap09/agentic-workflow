# Agentic Workflow: AI-assisted customer complaint handling

Two LLM agents read customer complaints, look up the order, and suggest next steps for a human to approve.

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?logo=zod&logoColor=white)
![Anthropic SDK](https://img.shields.io/badge/Anthropic_SDK-D97757?logo=anthropic&logoColor=white)

![Demo of the mailbox and backoffice console](docs/demo.gif)

A showcase of how LLM agents can be built into a real back-office process. Incoming customer complaint emails are read and structured by an AI agent. A second agent looks up the order and customer, then proposes three next steps for a human agent to approve.

The repository is a monorepo with a mock e-commerce backend, a workflow backend, and a React backoffice UI. It is included to demonstrate design, not as a deployable product.

## What it demonstrates

- **Structured extraction.** A data-extraction agent turns free-text email into a typed record (order number, urgency, customer details, issue summary). Output is validated with Zod through the Anthropic SDK's structured output support.
- **Tool use.** The assistant agent is given two tools, `fetchOrderDetailsTool` and `fetchCustomerDetailsTool`, and decides which to call. A small loop in the shared client (`packages/shared/src/anthropic-client.ts`) executes tool calls and returns results or errors to the model until it produces a final answer. The loop is capped at 10 iterations, so a model that keeps calling tools cannot run up the API bill. Exceeding the cap throws an error, and the queue item is marked `FAILED`.
- **Business rules in prompts.** Next-step recommendations depend on loyalty tier and order value. These rules live in versioned YAML prompt files (`packages/agentic-workflow/src/prompts/`), not in code.
- **Human in the loop.** The agent never acts on the customer's behalf. It writes suggestions and the complaint moves to `AWAITING_HUMAN_INPUT` for a person to decide.
- **Asynchronous queue with failure handling.** Complaints are queued in SQLite and processed by a background loop. A failed item is marked `FAILED` so it cannot block the queue, and the loop backs off after errors.

## Architecture

### 1. System diagram

![System diagram](docs/system-diagram.png)

### 2. Mailbox streaming

```mermaid
sequenceDiagram
    autonumber
    participant UI as Mailbox (frontend)
    participant Mock as Mock e-commerce (port 4000)
    participant Claude as Anthropic API
    participant WF as Workflow API (port 3000)

    UI->>Mock: GET /streamed-complaint?order=N
    Mock->>Mock: Look up order and customer
    Mock->>Claude: messages.stream(prompt with order data)
    loop For each text_delta event
        Claude-->>Mock: text chunk
        Mock-->>UI: write chunk (delay 80 ms)
        UI->>UI: Append chunk to output
    end
    Claude-->>Mock: message_delta with stop_reason
    alt stop_reason is not end_turn
        Mock->>Mock: Log error and stop the stream
    else stop_reason is end_turn
        Mock-->>UI: res.end()
        UI->>WF: POST complaint (full text)
    end
```

### 3. Post complaint

```mermaid
sequenceDiagram
    autonumber
    participant UI as Mailbox (frontend)
    participant WF as Workflow API (port 3000)
    participant DB as SQLite
    participant Claude as Anthropic API

    UI->>WF: POST /webhooks/v1/complaint (raw complaint text)
    WF->>WF: Validate body with Zod
    alt body invalid
        WF-->>UI: 400 Invalid request body
    else body valid
        WF->>WF: Split subject and body
        WF->>DB: Save email
        WF->>Claude: Extraction agent (structured output)
        Claude-->>WF: order number, urgency, customer, issue summary
        WF->>DB: Save extracted complaint
        WF->>DB: Add to queue with status CREATED
        WF-->>UI: 200 OK
    end
    alt unexpected error
        WF-->>UI: 500 Something went wrong
    end
    Note over WF,DB: Queue worker picks up the item later (see Queue worker)
```

### 4. Queue worker

```mermaid
sequenceDiagram
    autonumber
    participant Worker as Queue worker loop
    participant DB as SQLite
    participant Assistant as Assistant agent
    participant Claude as Anthropic API

    loop Forever
        Worker->>DB: selectFirstItemFromQueue()
        alt Queue is empty
            DB-->>Worker: none
            Worker->>Worker: Sleep 5 s
        else Item found
            DB-->>Worker: queue item
            Worker->>DB: Get complaint email (title, body)
            DB-->>Worker: email
            Worker->>Assistant: suggestNextSteps(complaint text)
            Note over Assistant,Claude: Tool loop (see Assistant agent loop below)
            Assistant->>Claude: Call model with tools and output schema
            Claude-->>Assistant: final structured answer
            Assistant-->>Worker: suggested steps and reasoning
            Worker->>Worker: Validate with Zod
            Worker->>DB: Save assistant output
            Worker->>DB: Update status to AWAITING_HUMAN_INPUT
        end
        opt Any error while processing
            Worker->>DB: Update status to FAILED
            Worker->>Worker: Log error and sleep 5 s (back off)
        end
    end
```

#### Assistant agent loop

```mermaid
flowchart TB
    Start(["Complaint text"]) --> Init["messages = [user: complaint]"]
    Init --> Limit{"Iterations > 10?"}
    Limit -- "yes" --> ErrLimit["Throw: loop limit exceeded<br/>(item marked FAILED)"]
    Limit -- "no" --> Call["Call model with tools<br/>and output schema"]
    Call --> Append["Append assistant response<br/>to messages"]
    Append --> Check{"Response contains<br/>tool_use blocks?"}
    Check -- "no" --> Final["Return parsed output"]
    Check -- "yes" --> Each["For each tool_use block"]
    Each --> Known{"Handler exists?"}
    Known -- "no" --> ErrUnknown["tool_result: is_error<br/>Unknown tool"]
    Known -- "yes" --> Run["Run handler"]
    Run --> Ok{"Succeeded?"}
    Ok -- "yes" --> ResOk["tool_result: JSON output"]
    Ok -- "no" --> ErrRun["tool_result: is_error<br/>error message"]
    ErrUnknown & ResOk & ErrRun --> Collect["Append tool_results<br/>as user message"]
    Collect --> Limit

    Run -. "fetchOrderDetailsTool<br/>fetchCustomerDetailsTool" .-> Mock["Mock e-commerce<br/>(port 4000)"]
```

### 5. Get composed complaints

```mermaid
sequenceDiagram
    autonumber
    participant BO as Backoffice Console (frontend)
    participant WF as Workflow API (port 3000)
    participant DB as SQLite
    participant Mock as Mock e-commerce (port 4000)

    BO->>WF: GET /backoffice/api/v1/composed-complaints
    WF->>DB: List extracted complaints
    DB-->>WF: complaints
    loop For each complaint (sequential)
        WF->>Mock: GET /orders/{orderNumber}
        Mock-->>WF: order details (or error, logged, undefined)
        WF->>Mock: GET /orders/{orderNumber}/customer
        Mock-->>WF: customer details (or error, logged, undefined)
        WF->>DB: Get assistant output by complaint id
        DB-->>WF: suggested steps, reasoning (or none)
        WF->>WF: Compose complaint DTO
    end
    WF-->>BO: 200 JSON array of composed complaints
```

### Packages

| Package | Role |
| --- | --- |
| `packages/agentic-workflow` | Workflow API. Extraction and assistant agents, tools, SQLite queue, background worker. |
| `packages/shared` | Anthropic client wrapper with the tool-use loop, logger, YAML prompt loader. |
| `packages/mock-ecommerce` | Mock store API with orders and customers. Also generates realistic complaint emails with an agent. |
| `packages/frontend` | React backoffice UI: home page, mailbox, and backoffice console. |
| `collection/` | API request collection for the workflow and mock services. |

## Monorepository structure

The repository uses npm workspaces. The root `package.json` declares every folder under `packages/` as a workspace, so a single `npm install` at the root installs dependencies for all of them, and the root scripts delegate to each package.

```
agentic-workflow/
├── packages/
│   ├── agentic-workflow/          # Workflow API (Express, port 3000)
│   │   ├── src/
│   │   │   ├── agents/            # Data-extraction and customer-complaint-assistant agents
│   │   │   ├── tools/             # Tools the assistant can call (search order, search customer by order)
│   │   │   ├── prompts/           # YAML prompt files with agent instructions and business rules
│   │   │   ├── services/          # Workflow orchestration, complaint parsing, DTO mapping
│   │   │   ├── db/                # SQLite access (db.ts), queue service (db-service.ts), types
│   │   │   ├── prompt-loader.ts   # Loads and validates the YAML prompts
│   │   │   └── index.ts           # API routes and background queue worker startup
│   │   ├── test/                  # node:test suites (parser, DTO schema, prompt loader, SQLite queue)
│   │   ├── data/                  # SQLite database file (created at runtime)
│   │   ├── .env.template          # Template for ANTHROPIC_API_KEY, PORT, CORS_ORIGIN, DB_PATH
│   │   └── tsconfig.json
│   │
│   ├── shared/                    # @agentic-workflow/shared, used by the other backend packages
│   │   └── src/
│   │       ├── anthropic-client.ts  # Anthropic SDK wrapper with the tool-use loop
│   │       ├── interfaces.ts        # Types shared across packages
│   │       ├── logger.ts            # Logging helper
│   │       ├── utils.ts             # Small helpers
│   │       └── index.ts             # Public exports of the package
│   │
│   ├── mock-ecommerce/            # Mock store API (port 4000)
│   │   └── src/
│   │       ├── mocking-service/   # Fake orders and customers, served over HTTP
│   │       │   └── data/          # Static sample data for customers and orders
│   │       ├── complaint-service/ # Agent that writes realistic complaint emails (YAML prompts included)
│   │       └── index.ts           # Server entry point
│   │
│   └── frontend/                  # React + Vite backoffice UI (port 5000)
│       ├── src/
│       │   ├── api/               # API client, backoffice and webhook calls, URL config
│       │   ├── home-page.tsx      # Landing page
│       │   ├── mailbox.tsx        # Customer mailbox: submit complaints
│       │   ├── backoffice-console.tsx  # Review complaints and agent suggestions
│       │   ├── navbar.tsx, error-page.tsx, App.tsx, main.tsx
│       │   └── *.css              # Styles, one file per page or component
│       ├── vite.config.ts
│       └── .env.template          # VITE_BACKEND_BASE_URL, VITE_MOCK_ECOMMERCE_URL
│
├── collection/                    # API request collection (OpenCollection format)
│   ├── workflow-service/          # Requests for the workflow API (webhook, backoffice complaints)
│   └── mocking-service/           # Requests for the mock store API (orders, customers, complaints)
│
├── .claude/                       # Claude Code project settings (settings-example.json is a template)
├── package.json                   # Workspace definition and root scripts (dev, mock-ecommerce, frontend)
└── package-lock.json
```

### Where things live

- **Agents and prompts.** Agent code is in `packages/agentic-workflow/src/agents/`, and the instructions and business rules they run with are in YAML files under `src/prompts/`. The mock store has its own prompt files in `packages/mock-ecommerce/src/complaint-service/`. Changing behaviour usually means editing a YAML file, not the TypeScript.
- **Shared code.** Anything used by more than one backend package belongs in `packages/shared`. It is imported by its package name, `@agentic-workflow/shared`, and its `main` entry is `src/index.ts`, so no build step is needed.
- **Persistence.** The workflow API stores complaints and the processing queue in SQLite. Schema and data access are in `packages/agentic-workflow/src/db/`.
- **Environment files.** Each package that needs configuration has a `.env.template`. Copy it to `.env` and fill it in. The `.env` files are git-ignored. The mock store reads variables from the shell instead.
- **Root scripts.** `npm run dev`, `npm run mock-ecommerce`, and `npm run frontend` each start one package through its npm workspace name (`agentic-workflow`, `mock-ecommerce`, `frontend`).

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

### Tests

The workflow API has a small test suite built on Node's built-in `node:test` runner, so it needs no extra dependencies and no API key. The tests run TypeScript directly through `tsx`.

```bash
npm test -w agentic-workflow
```

What is covered:

- **Complaint parsing** (`complaint-parser.ts`): splitting the `Subject:` header from the body, including Markdown bold, CRLF line endings, and missing blank lines.
- **Webhook validation** (`dto-mapper.ts`): the zod schema that accepts or rejects the `new_complaint` payload.
- **Prompt loading** (`prompt-loader.ts`, `loadPromptFromYamlSync`): `{placeholder}` substitution and loading the real YAML prompts.
- **Complaint queue** (`db-service.ts`): a real SQLite database in a temporary directory (via `DB_PATH`). It checks the `CREATED` → `AWAITING_HUMAN_INPUT` transition and storing the assistant output.

What is not covered yet: the tool-use loop in `AnthropicClient.runWithTools` (including the 10-iteration cap), the Express routes in `index.ts`, the agents themselves, and the frontend. The agents call the Anthropic API, so testing them properly needs a mocked client.

## Status and limitations

This is a portfolio project. It is not deployed and is not meant for production use.

- **Limited test coverage.** Unit and queue tests exist for the workflow API (see [Tests](#tests)). The agent tool loop, HTTP routes, and frontend are not tested.
- **No authentication or authorization.** The backoffice is open to anyone who can reach it.
- **No deployment.** It runs only locally, with the three services started by hand.
- **Costs.** Every complaint and every mock email generation calls the Anthropic API and uses a paid API key.
- **Fictional data.** All customers and orders in the mock store are made up.