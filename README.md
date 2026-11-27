# ShopEase — AI-Powered E-Commerce & Customer Support System

A full-stack e-commerce and AI-powered customer support application built with React, FastAPI, PostgreSQL, and Anthropic Claude (with a deterministic mock AI fallback). Customers can register, browse the shop, place orders, track live delivery status & estimated delivery dates, raise support tickets, chat with the AI support agent, and request refunds. Admins can manage order delivery dates, update delivery statuses, mark orders as delivered, review refunds, and decide escalated cases.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Prerequisites](#prerequisites)
3. [Environment Variables](#environment-variables)
4. [Quick Start (Docker Compose)](#quick-start-docker-compose)
5. [Local Development (Without Docker)](#local-development-without-docker)
6. [Database Setup, Migrations & Seed Data](#database-setup-migrations--seed-data)
7. [Architecture & Human-Review Flow](#architecture--human-review-flow)
8. [Database Schema & ER Diagram](#database-schema--er-diagram)
9. [API Documentation & Exported Collection](#api-documentation--exported-collection)
10. [AI Support Agent & Business Rules](#ai-support-agent--business-rules)
11. [Automated Tests](#automated-tests)
12. [Project Structure](#project-structure)

---

## Tech Stack

| Layer      | Technology                                                             |
|------------|------------------------------------------------------------------------|
| Frontend   | React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React    |
| Backend    | Python 3.11, FastAPI, SQLAlchemy 2, Pydantic v2, Uvicorn               |
| Database   | PostgreSQL 15                                                          |
| AI / LLM   | Anthropic Claude tool-calling + deterministic mock AI fallback         |
| RAG        | Keyword-based retrieval over `data/return_policy.txt`                  |
| Auth       | JWT (`python-jose`) + bcrypt (`passlib`)                               |
| Testing    | Pytest + FastAPI `TestClient` (SQLite in-memory)                       |
| Deployment | Docker + Docker Compose + Nginx                                        |

---

## Prerequisites

- **Docker & Docker Compose** (recommended)
- **For local development without Docker:**
  - Python **3.11+**
  - Node.js **20+** & npm
  - PostgreSQL **15+**

---

## Environment Variables

Copy `.env.example` to `.env` in the project root (`cp .env.example .env`).

| Variable                      | Required | Default                                                     | Description                                             |
|-------------------------------|----------|-------------------------------------------------------------|---------------------------------------------------------|
| `POSTGRES_DB`                 | Yes      | `supportdb`                                                 | PostgreSQL database name (used by Docker Compose)       |
| `POSTGRES_USER`               | Yes      | `postgres`                                                  | PostgreSQL username                                     |
| `POSTGRES_PASSWORD`           | Yes      | `postgres`                                                  | PostgreSQL password                                     |
| `DATABASE_URL`                | Yes      | `postgresql://postgres:postgres@localhost:5432/supportdb`   | SQLAlchemy database connection URL                      |
| `SECRET_KEY`                  | Yes      | `dev-secret-key-change-in-production`                       | JWT signing secret — change to a strong random string   |
| `ALGORITHM`                   | No       | `HS256`                                                     | JWT signing algorithm                                   |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No       | `60`                                                        | JWT expiration time in minutes                          |
| `ANTHROPIC_API_KEY`           | No       | *(empty)*                                                   | Anthropic API key; leave blank to use mock AI fallback  |
| `ENVIRONMENT`                 | No       | `development`                                               | Runtime environment label                               |
| `LOG_LEVEL`                   | No       | `INFO`                                                      | Application logging level                               |

---

## Quick Start (Docker Compose)

```bash
# 1. Navigate to the project root
cd project

# 2. Create .env from template
cp .env.example .env
# Optional: set ANTHROPIC_API_KEY in .env (leave blank for deterministic mock AI)

# 3. Build and start PostgreSQL, FastAPI backend, and React/Nginx frontend
docker compose up --build -d

# 4. Verify running containers
docker compose ps
```

### Service URLs

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000`
- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Health Check:** `http://localhost:8000/health`

### Useful Docker Commands

```bash
# View logs
docker compose logs -f backend
docker compose logs -f frontend

# Rebuild frontend after React changes
docker compose build frontend && docker compose up -d

# Stop all services
docker compose down

# Stop and wipe database volume (fresh start)
docker compose down -v
```

---

## Local Development (Without Docker)

### 1. Backend

```bash
cd backend

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp ../.env.example .env
# Ensure DATABASE_URL points to your local PostgreSQL instance

# Start FastAPI with hot-reload
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server (proxies /api to http://localhost:8000)
npm run dev
# Available at http://localhost:5173
```

---

## Database Setup, Migrations & Seed Data

### Automatic Schema & Additive Migrations

On backend startup (`backend/app/main.py`), the application automatically:
1. Runs `Base.metadata.create_all(bind=engine)` to create all tables if they do not exist.
2. Runs `ensure_order_delivery_columns()` (`backend/app/core/database.py`) to idempotently add delivery-tracking columns (`estimated_delivery_date`, `delivery_note`, `delivery_date_updated_at`, `delivery_date_updated_by`, `delivered_by`, `delivery_status`, `actual_delivery_date`) to existing `orders` tables without dropping data.

### Seed Data

`backend/app/seed.py` runs automatically on startup (`@app.on_event("startup")`) and seeds the Admin account if no admin exists:

| Role  | Email                | Password   |
|-------|----------------------|------------|
| Admin | `admin@shopease.com` | `admin123` |

Customers register directly via the UI (`/register`) or `POST /api/auth/register` and place orders through the Shop (`/shop`).

To run the seed script manually:

```bash
# Inside Docker
docker compose exec -T backend python -m app.seed

# Local virtualenv
cd backend && python -m app.seed
```

---

## Architecture & Human-Review Flow

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + Vite + Tailwind / Nginx :3000)"]
        CustUI["Customer Portal\nShop · Orders & Timeline · Tickets · AI Chat"]
        AdminUI["Admin Dashboard\nOrders & Delivery · Escalations · Refunds · Tickets"]
    end

    subgraph API["FastAPI Backend (:8000)"]
        Auth["Auth Router (/api/auth)\nJWT + bcrypt + RBAC"]
        Orders["Orders & Admin Orders\n(/api/orders, /api/admin/orders)"]
        Tickets["Tickets & Messages\n(/api/tickets)"]
        Chat["AI Chat Router\n(/api/chat/{ticket_id})"]
        AdminOps["Refunds & Escalations\n(/api/refunds, /api/escalations)"]
    end

    subgraph Agent["VS AI Support Agent (backend/app/ai/agent.py)"]
        Guard["Prompt-Injection & Ownership Guard"]
        LLM["Anthropic Claude (Tool Calling)\nor Deterministic Mock Fallback"]
        T1["get_order_details(order_id)"]
        T2["get_delivery_information(order_id)"]
        T3["search_return_policy(category, query)"]
        T4["process_refund(order_id, amount, reason)"]
        T5["escalate_to_human(ticket_id, summary, priority)"]
    end

    subgraph Data["Storage & Knowledge"]
        PG[("PostgreSQL 15\nusers · orders · order_items\ntickets · messages\nrefunds · escalations")]
        RAG["Local Policy Doc\ndata/return_policy.txt"]
    end

    CustUI -->|HTTPS / JWT| Auth & Orders & Tickets & Chat
    AdminUI -->|HTTPS / JWT + Admin RBAC| Orders & Tickets & AdminOps

    Chat --> Guard --> LLM
    LLM --> T1 & T2 & T3 & T4 & T5

    T1 & T2 --> PG
    T3 --> RAG
    T4 -->|Amount <= ₹5,000 & Eligible\nAuto-Approved| PG
    T4 -->|Amount > ₹5,000\nCreates Escalated Refund| T5
    T5 -->|Creates Escalation + Marks Ticket Escalated| PG

    PG -->|Pending Escalations & Refunds| AdminOps
    AdminOps -->|Human Decision:\nApprove / Reject / Need Info| PG
    Orders -->|Admin Updates EDD / Status /\nMark as Delivered| PG
```

### Human-Review & Delivery Flow Summary

1. **Automated AI Triage:** Customer sends a message to `POST /api/chat/{ticket_id}`. All messages are persisted in `messages`.
2. **Refund Evaluation (`process_refund`):** Backend verifies order ownership, `delivered` status, return window from `data/return_policy.txt`, refundable amount, and idempotency key:
   - **≤ ₹5,000 & eligible:** Automatically approved (`RefundStatus.approved`).
   - **> ₹5,000:** Automatically blocked from auto-approval; creates an `escalated` refund and an `Escalation` record (`escalate_to_human`), updating ticket status to `escalated`.
3. **Human Review:** Admin logs into `/admin` → reviews pending escalations (`POST /api/escalations/{id}/decide`) or refunds (`POST /api/refunds/{id}/review`) with an internal/rejection reason.
4. **Delivery Lifecycle:** Admin sets Estimated Delivery Date, updates `delivery_status` (`pending → processing → shipped → out_for_delivery`), or clicks **Mark Delivered** (`POST /api/admin/orders/{id}/mark-delivered`), which records `actual_delivery_date` and `delivered_by`. Both the customer timeline and AI agent reflect this immediately.

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        enum role "customer | admin"
        datetime created_at
    }

    ORDERS {
        int id PK
        int customer_id FK
        string status
        string delivery_status "pending | processing | shipped | out_for_delivery | delivered"
        datetime delivery_date
        datetime actual_delivery_date
        datetime estimated_delivery_date
        text delivery_note
        datetime delivery_date_updated_at
        int delivery_date_updated_by FK
        int delivered_by FK
        numeric total_amount
        string category
        text description
        datetime created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        string name
        int quantity
        numeric price
        string category
    }

    TICKETS {
        int id PK
        int customer_id FK
        int order_id FK "nullable"
        string subject
        text description
        enum category "refund | delivery | product | payment | other"
        enum status "open | in_progress | resolved | closed | escalated"
        enum priority "low | medium | high | urgent"
        datetime created_at
        datetime updated_at
    }

    MESSAGES {
        int id PK
        int ticket_id FK
        enum sender_type "customer | agent | system"
        int sender_id
        text content
        datetime created_at
    }

    REFUNDS {
        int id PK
        int order_id FK
        int ticket_id FK "nullable"
        numeric amount
        text reason
        enum status "pending | approved | rejected | escalated"
        int requested_by FK
        int reviewed_by FK "nullable"
        string idempotency_key UK
        text rejection_reason
        datetime created_at
        datetime reviewed_at
    }

    ESCALATIONS {
        int id PK
        int ticket_id FK
        text summary
        enum priority "low | medium | high | urgent"
        int assigned_to FK "nullable"
        enum decision "pending | approved | rejected | need_info"
        text internal_note
        int decided_by FK "nullable"
        datetime created_at
        datetime decided_at
    }

    USERS ||--o{ ORDERS : "places (customer_id)"
    USERS ||--o{ ORDERS : "updates EDD (delivery_date_updated_by)"
    USERS ||--o{ ORDERS : "marks delivered (delivered_by)"
    USERS ||--o{ TICKETS : "creates"
    USERS ||--o{ REFUNDS : "requests / reviews"
    USERS ||--o{ ESCALATIONS : "assigned / decides"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ TICKETS : "linked to"
    ORDERS ||--o{ REFUNDS : "has"
    TICKETS ||--o{ MESSAGES : "contains"
    TICKETS ||--o{ REFUNDS : "triggers"
    TICKETS ||--o{ ESCALATIONS : "escalates to"
```

---

## API Documentation & Exported Collection

- **Interactive Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Exported OpenAPI 3.1 Specification:** [docs/openapi.json](docs/openapi.json) (import directly into Postman, Insomnia, Bruno, or Swagger Editor)

### Endpoint Reference

#### Authentication & Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register new customer account, returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user, returns JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current authenticated user profile |

#### Customer Orders & Delivery Tracking
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/orders` | Customer | Place a new order |
| `GET` | `/api/orders` | Customer / Admin | List own orders (all orders for admin) |
| `GET` | `/api/orders/{order_id}` | Owner / Admin | Get order details & items |
| `GET` | `/api/orders/{order_id}/delivery-information` | Owner / Admin | Get `delivery_status`, EDD, `actual_delivery_date`, notes, and `delivered_by_name` |

#### Admin Order & Delivery Management
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/admin/orders` | Admin | List all customer orders with customer info & delivery tracking |
| `PATCH` | `/api/admin/orders/{order_id}/delivery-date` | Admin | Assign or update estimated delivery date (rejects past dates) and delivery note |
| `PATCH` | `/api/admin/orders/{order_id}/delivery-status` | Admin | Update `delivery_status` (`pending`, `processing`, `shipped`, `out_for_delivery`, `delivered`) |
| `POST` | `/api/admin/orders/{order_id}/mark-delivered` | Admin | Mark order as `delivered`, record `actual_delivery_date` & `delivered_by` (409 if already delivered, 403 if active refund) |

#### Tickets, Messages & AI Chat
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/tickets` | Customer | Create a support ticket (optionally linked to an order) |
| `GET` | `/api/tickets` | Customer / Admin | List tickets (supports `status`, `priority`, `search` filters) |
| `GET` | `/api/tickets/{ticket_id}` | Owner / Admin | Get ticket detail |
| `PATCH` | `/api/tickets/{ticket_id}` | Admin | Update ticket status or priority |
| `GET` | `/api/tickets/{ticket_id}/messages` | Owner / Admin | Get persisted conversation history |
| `POST` | `/api/tickets/{ticket_id}/messages` | Owner / Admin | Post a message without invoking AI |
| `POST` | `/api/chat/{ticket_id}` | Owner / Admin | Send message to AI support agent and persist both turns |

#### Refunds & Escalations
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/refunds` | Customer / Admin | List refunds (filtered by ownership for customers) |
| `POST` | `/api/refunds/{refund_id}/review` | Admin | Approve or reject a refund (`rejection_reason` required on reject) |
| `GET` | `/api/escalations` | Admin | List escalated tickets |
| `POST` | `/api/escalations/{escalation_id}/decide` | Admin | Decide escalation (`approved`, `rejected`, `need_info`) |

---

## AI Support Agent & Business Rules

Implemented in `backend/app/ai/agent.py`:

- **Live LLM mode:** Uses Anthropic Claude tool calling when `ANTHROPIC_API_KEY` is configured.
- **Mock fallback mode:** Deterministic rule-enforcing agent when `ANTHROPIC_API_KEY` is blank.

### Agent Tools

| Tool | Purpose |
|------|---------|
| `get_order_details(order_id)` | Retrieves order status, `delivery_status`, `actual_delivery_date`, EDD, items, and amount for the authenticated customer only |
| `get_delivery_information(order_id)` | Retrieves `delivery_status`, `estimated_delivery_date`, `actual_delivery_date`, `delivered_by_name`, and delivery notes |
| `search_return_policy(category, query)` | Keyword RAG search over `data/return_policy.txt` |
| `process_refund(order_id, amount, reason)` | Validates ownership, delivery status, return window, amount, and idempotency before creating a refund |
| `escalate_to_human(ticket_id, summary, priority)` | Creates an `Escalation` record and marks the ticket `escalated` |

### Server-Side Guardrails

- **Ownership isolation:** Queries are scoped to `customer_id`; cross-customer access returns a safe `"Order not found"` error.
- **Missing context:** Asks for `order_id` when multiple orders exist and none is specified.
- **Refund threshold:** Any refund `> ₹5,000` is automatically escalated to human review instead of auto-approved.
- **Idempotency:** Duplicate refund requests for the same order and reason are blocked via SHA-256 `idempotency_key`.
- **Delivery integrity:** AI cannot modify delivery dates or statuses; when `delivery_status == "delivered"`, it reports the `actual_delivery_date` rather than an upcoming EDD.
- **Prompt-injection resistance:** System rules and backend validation cannot be overridden by chat instructions.

---

## Automated Tests

Tests run against an isolated SQLite in-memory database (`backend/tests/conftest.py`), so no external PostgreSQL instance or API key is required.

### Running Tests

```bash
# Via Docker Compose
docker compose exec -T backend pytest -v --tb=short

# Locally (with backend virtualenv activated)
cd backend
pytest -v --tb=short

# Run a specific test class
pytest -v tests/test_all.py::TestMarkDelivered
```

### Test Suite Coverage (50 Tests)

| Test Class | Count | What Is Verified |
|------------|-------|------------------|
| `TestAuth` | 8 | Registration, duplicate email check, login, invalid password, 401 unauthenticated blocking, cross-user ticket/order isolation, admin RBAC |
| `TestTickets` | 7 | Ticket creation, order attachment, cross-user order attachment blocked, message persistence, admin/customer status permissions |
| `TestAgentTools` | 8 | Missing order ID clarification, eligible auto-refund, expired return window rejection, `> ₹5,000` escalation, duplicate idempotency, cross-customer blocking, amount > total rejection, prompt-injection defense |
| `TestRAG` | 4 | Electronics policy retrieval, clothing policy retrieval, ₹5,000 threshold policy retrieval, fallback on empty query |
| `TestAdmin` | 5 | Admin approve/reject refund, rejection reason validation, customer blocked from reviewing, admin escalation decision |
| `TestTicketFilters` | 2 | Filtering tickets by status and searching by subject |
| `TestEstimatedDeliveryDate` | 7 | Admin EDD assignment/update, customer EDD visibility, customer blocked from admin EDD, cross-customer delivery info blocked, invalid/past date rejection, AI EDD responses, AI cross-customer blocking |
| `TestMarkDelivered` | 9 | Admin status update (`shipped`), `mark-delivered` setting `delivery_status`, `actual_delivery_date`, and `delivered_by`, customer 403 blocking, duplicate 409 rejection, customer delivery-info visibility, AI reporting actual delivery date when delivered vs. EDD when processing |

---

## Project Structure

```
project/
├── docker-compose.yml
├── .env.example
├── README.md
├── docs/
│   └── openapi.json                # Exported OpenAPI 3.1 API specification
├── data/
│   └── return_policy.txt           # Policy knowledge base for RAG
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── main.py                 # FastAPI app, routers, startup migrations & seed
│   │   ├── seed.py                 # Admin account seeder
│   │   ├── core/                   # config, database, security
│   │   ├── models/                 # SQLAlchemy ORM models
│   │   ├── schemas/                # Pydantic request/response schemas
│   │   ├── api/                    # FastAPI route handlers
│   │   └── ai/                     # AI agent & RAG retriever
│   └── tests/
│       ├── conftest.py             # Test fixtures & SQLite in-memory DB
│       └── test_all.py             # 50 automated tests
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/                # AuthContext
        ├── components/             # Navbar, shared UI components
        ├── utils/                  # Axios API client
        └── pages/                  # Customer & Admin pages
            └── admin/              # AdminOrdersPage, Refunds, Escalations, Tickets
```
