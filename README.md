# Support Ticket System

A full-stack support ticket management system with AI-powered ticket classification. Users can submit support tickets, browse and filter them, and view aggregated metrics. When a ticket is submitted, an LLM automatically categorizes it and suggests a priority level — the user can then review and override these suggestions.

## Tech Stack

| Layer          | Technology                             |
|----------------|----------------------------------------|
| Backend        | Django 4.2 + Django REST Framework     |
| Frontend       | React 18                               |
| Database       | PostgreSQL 16                          |
| LLM            | Anthropic Claude (claude-sonnet-4-20250514) |
| Infrastructure | Docker + Docker Compose                |
| Web Server     | Gunicorn (backend), nginx (frontend)   |

## Quick Start

### Prerequisites

- **Docker** and **Docker Compose** installed
- An **Anthropic API key** (get one at [console.anthropic.com](https://console.anthropic.com/))

### Run the Application (Production Guidelines)

1. **Configure Environment:**
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set:
   - `DJANGO_SECRET_KEY`: A strong, random string.
   - `POSTGRES_PASSWORD`: Use a complex password.
   - `ANTHROPIC_API_KEY`: Your real key from Anthropic Console.
   - `DJANGO_DEBUG`: Set to `False` for production.

2. **Start with Docker Compose:**
   ```bash
   docker-compose up --build -d
   ```

3. **Security Check (Important):**
   - **Never commit `.env` to version control.**
   - Change common default passwords for the database.
   - Ensure `DEBUG=False` in your final environment.
   - Restrict `DJANGO_ALLOWED_HOSTS` to your actual domains.


The app will be available at:
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000/api/
- **Django Admin:** http://localhost:8000/admin/

> **Note:** The application is fully functional after `docker-compose up`. Migrations run automatically. The LLM feature requires a valid API key — without one, everything else still works; the AI suggestions are simply skipped.

## LLM Choice: Anthropic Claude

### Why Anthropic Claude?

1. **Structured output reliability** — Claude consistently returns well-formed JSON when instructed, which is critical for programmatic parsing of classification results.
2. **Nuanced understanding** — Claude excels at understanding context and nuance in natural language, which leads to more accurate category and priority suggestions.
3. **Safety and predictability** — Anthropic's focus on safety means fewer unexpected/harmful outputs in a customer-facing support context.
4. **Competitive pricing** — Claude Sonnet offers an excellent quality-to-cost ratio for classification tasks that don't require the largest model.

### How the Classification Works

1. The user types a ticket description in the form.
2. On blur (when the user leaves the description field), the frontend calls `POST /api/tickets/classify/` with the description.
3. The backend sends the description to Claude with a carefully crafted system prompt that defines:
   - The four categories with clear definitions (billing, technical, account, general)
   - The four priority levels with guidelines (low, medium, high, critical)
   - The expected JSON response format
4. Claude's response is parsed and validated — invalid values fall back to safe defaults (`general` / `medium`).
5. The frontend pre-fills the category and priority dropdowns with the suggestions.
6. The user can accept or override the suggestions before submitting.

### Prompt Design

The classification prompt (in `backend/tickets/services.py`) uses:
- A **system prompt** that establishes the role and provides clear category/priority definitions
- A **user prompt** that wraps the description and asks for JSON output
- **Fallback validation** — if the LLM returns unexpected values, they're mapped to safe defaults
- **Graceful error handling** — network failures, auth issues, and parse errors all produce user-friendly messages without blocking ticket submission

## Design Decisions

### Backend

- **Database-level constraints**: All field constraints (required, max_length, choices) are enforced via Django model fields, which generate appropriate SQL constraints.
- **DB-level aggregation**: The `/api/tickets/stats/` endpoint uses Django ORM's `aggregate()` and `annotate()` — no Python-level loops over querysets.
- **Clean separation**: LLM logic is isolated in `services.py`, keeping views thin and testable.
- **Graceful degradation**: If the LLM is unreachable, the classify endpoint returns a `503` with a helpful error message; ticket creation always works regardless.

### Frontend

- **Tab-based navigation**: Simple and effective — Submit, Tickets, Dashboard tabs avoid the need for a router while keeping the UI clean.
- **Optimistic UX**: Status changes update the local state immediately, avoiding a full refetch.
- **Debounced classification**: LLM classification fires on description blur (not on every keystroke) to avoid unnecessary API calls.
- **RefreshKey pattern**: A counter incremented on ticket creation causes the ticket list and dashboard to refetch automatically.

### Infrastructure

- **Multi-stage Docker build**: The frontend uses a two-stage build (Node for building, nginx for serving) to keep the final image small.
- **Health checks**: PostgreSQL has a health check; the backend waits for the database to be ready before running migrations.
- **nginx reverse proxy**: The frontend container proxies `/api/` requests to the backend, so there's no CORS hassle in production.
- **Environment variables**: All secrets (API key, DB password, Django secret key) are configurable via environment variables — nothing is hardcoded.

## API Reference

| Method | Endpoint                 | Description                              |
|--------|--------------------------|------------------------------------------|
| POST   | `/api/tickets/`          | Create a new ticket (returns 201)        |
| GET    | `/api/tickets/`          | List tickets (supports filters + search) |
| PATCH  | `/api/tickets/<id>/`     | Update a ticket                          |
| GET    | `/api/tickets/stats/`    | Aggregated statistics                    |
| POST   | `/api/tickets/classify/` | LLM-based category + priority suggestion |

### Query Parameters for Listing

- `?category=billing` — Filter by category
- `?priority=high` — Filter by priority
- `?status=open` — Filter by status
- `?search=payment` — Search in title and description
- `?page=2` — Pagination

All filters can be combined.

## Project Structure

```
clootrack/
├── docker-compose.yml          # Orchestrates all services
├── README.md
├── .env.example                # Template for environment variables
├── .gitignore
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── entrypoint.sh           # Waits for DB, runs migrations, starts Gunicorn
│   ├── core/                   # Django project settings
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── asgi.py
│   └── tickets/                # Main Django app
│       ├── models.py           # Ticket data model
│       ├── serializers.py      # DRF serializers
│       ├── views.py            # API views (list, create, update, stats, classify)
│       ├── services.py         # LLM integration (Anthropic Claude)
│       ├── urls.py             # URL routing
│       ├── admin.py            # Django admin config
│       └── tests.py            # Unit tests
└── frontend/
    ├── Dockerfile              # Multi-stage: Node build → nginx serve
    ├── nginx.conf              # Reverse proxy + static file serving
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── App.js              # Root component with tab navigation
        ├── App.css             # All styles
        ├── api/
        │   └── tickets.js      # Axios API client
        ├── components/
        │   ├── TicketForm.js   # Submit form with LLM auto-suggestions
        │   ├── TicketList.js   # Filtered, paginated ticket list
        │   ├── TicketCard.js   # Individual ticket with inline status editing
        │   ├── TicketFilters.js # Filter dropdowns + search bar
        │   └── StatsDashboard.js # Aggregated metrics with bar charts
        └── utils/
            └── constants.js    # Shared enums, colors, icons
```
