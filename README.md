# Rede.

**A local-first, open-source personal career workspace for turning opportunities into deliberate next actions.**

> Pronounced *"reed"* — from Old English *rǣd* (counsel, a decision, a plan).

**Rede.** brings job discovery, explainable role matching, manual application tracking, daily tasks, skill-gap planning, and career reading into one calm, editable workspace that runs on your own machine.

The judgment stays with you: **Rede.** does **not** auto-apply to jobs, does **not** scrape your inbox, and does **not** treat a match score as a probability of getting hired.

---

## How Rede. Fits In (Compared to Other Open-Source Projects)

If you want to place **Rede.** alongside familiar tools:

| Inspiration / Reference | What it does well | How **Rede.** applies it |
| --- | --- | --- |
| **[Obsidian](https://obsidian.md/)** / **[Logseq](https://logseq.com/)** | Local-first data ownership — your notes live on your machine, not locked in a vendor cloud. | Your jobs, applications, notes, and tasks live in a local SQLite database (`data/rede.db`), with zero required accounts and a one-line env swap to PostgreSQL. |
| **[Plane](https://github.com/makeplane/plane)** / **[Vikunja](https://vikunja.io/)** | Fast, structured Kanban boards and daily focus views that keep work moving. | **Tasks** and **Applications** live in the same workspace: prep tasks link directly to a job or skill goal and surface on **Today**. |
| **[Twenty](https://github.com/twentyhq/twenty)** | Clean, extensible pipeline CRM with typed APIs and clear stage tracking. | Tracks opportunities across `Saved → Applied → Interview → Offer / Rejected` with follow-up reminders and rating history. |
| **[FastAPI](https://fastapi.tiangolo.com/)** + **[MCP](https://modelcontextprotocol.io/)** | Typed HTTP APIs that AI agents can use safely as tools. | Powered by `fastapi-mcp`, every **Rede.** API route is automatically exposed at `/mcp` so local/CLI agents read and update the exact same state as the browser UI. |

Unlike SaaS career trackers (such as Huntr or Teal), **Rede.** is open-source, self-hosted/local by default, and separates **explainable base scoring** (resume evidence vs. job requirements, with explicit `"Needs checking"` flags for missing facts) from any future personalization layer.

---

## Current Status

The repository contains two complementary parts:

1. **The Real Application (`api/` + `web/`) — Milestone 1 Ready**
   * **Working end-to-end backend & UI** for **Today**, **Opportunities** (paste JD + source URL), **Job Detail**, **Applications** (5-stage pipeline), and **Tasks** (Kanban + `Today` flag + job links).
   * Remaining modules (**Habits**, **Skills**, **News**, **Calendar**, **Profile**, **Settings**) currently render placeholder routes while their slices are built.
2. **The Breadth-First Prototype (`prototype/`) — Complete Visual Reference**
   * A zero-dependency HTML/CSS/JS prototype covering all **11 screens** with synthetic sample data (fictional student *Anika Sharma*, 8 sample jobs) stored in `localStorage`. Kept as a visual and UX reference.

---

## Tech Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| **Backend** | FastAPI + SQLAlchemy 2 (async) | Service-layer architecture (`routers → services → models`) |
| **Database** | SQLite (`aiosqlite`) + Alembic | Single file `data/rede.db`; swap `DATABASE_URL` for PostgreSQL |
| **Agent Interface** | `fastapi-mcp` (`mcp < 2.0`) | Auto-exposes FastAPI endpoints at `/mcp` |
| **Frontend** | React 19 + Vite + TypeScript | Strict TS, `@tanstack/react-query`, `react-router-dom` v7 |
| **Styling & Motion** | Tailwind CSS v4 + Framer Motion | Warm paper-and-ink palette matching `prototype/` |
| **Quality & Tests** | `pytest`, `mypy`, `ruff`, Vitest, ESLint | In-memory async SQLite test harness |

---

## Quick Start (Local Development)

### Prerequisites
* **Python 3.11+** (tested on 3.13)
* **Node.js 20+** and **npm**

### 1. Clone & configure environment
```bash
git clone https://github.com/Space-Xplorer/Rede..git
cd Rede.
cp .env.example .env
```
Edit `.env` and set a random `APP_SECRET_KEY`.

### 2. Set up the backend & database
```bash
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -e ".[dev]"
alembic upgrade head
uvicorn api.main:app --reload
```
The API runs at `http://127.0.0.1:8000` (Swagger docs at `/api/docs`, MCP server at `/mcp`).

### 3. Set up the frontend
In a second terminal:
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` and `/mcp` to `:8000` automatically.

### 4. Run checks & tests
```bash
# Backend tests & typecheck
pytest -v
mypy api collectors

# Frontend build & lint
npm --prefix web run build
npm --prefix web run lint
```

### Optional: Open the static prototype
Open [prototype/index.html](prototype/index.html) directly in your browser (or serve `prototype/` with `python -m http.server 8080`). It makes no network calls and stores edits under `rede-prototype-v1` in `localStorage`.

---

## Project Structure

```text
.
├── api/                     # FastAPI backend (config, database, models, schemas, services, routers)
├── collectors/              # Pluggable job-source collectors (BaseCollector interface)
├── migrations/              # Alembic async migrations
├── tests/                   # Pytest async API tests (jobs, applications, tasks)
├── web/                     # React 19 + Vite + TypeScript + Tailwind v4 frontend
├── prototype/               # 11-screen static HTML/CSS/JS visual reference
├── documentation/           # SRS v0.1 baseline and planning notes
├── .env.example             # Environment variable template
├── alembic.ini              # Alembic configuration
└── pyproject.toml           # Python dependencies and tool config
```

---

## Roadmap

* [x] Breadth-first 11-screen interactive prototype (`prototype/`)
* [x] FastAPI + React + Alembic + MCP application skeleton & initial migration
* [ ] Milestone 1 live smoke test (paste JD → track application → linked Today task)
* [ ] Profile / Resume management + JSON export
* [ ] Explainable base scorer & per-job skill-gap breakdown
* [ ] First live job collector (e.g., Adzuna India index via `BaseCollector`)
* [ ] Habits, Skills, News, and Calendar sync

---

## Documentation & License

* Requirements baseline: [documentation/Rede-SRSv0.1.docx](documentation/Rede-SRSv0.1.docx)
* Planning notes: [documentation/planning/README.md](documentation/planning/README.md)
* Licensed under the [MIT License](LICENSE).
